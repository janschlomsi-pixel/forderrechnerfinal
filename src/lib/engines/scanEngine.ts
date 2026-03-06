/**
 * Haupt-Scan-Engine
 * Orchestriert alle Berechnungsmodule und erstellt Gesamtergebnis
 */

import type { UserInput } from '../types/userInput';
import type {
  ScanResult,
  SubsidyDetail,
  OptimizationRecommendation,
  ConversionTrigger
} from '../types/results';
import { analyzeTax, estimateTaxableIncome } from './taxEngine';
import { calculateRiester } from './riesterEngine';
import { calculateRuerup } from './ruerupEngine';
import { calculateBAV } from './bavEngine';
import { calculatePflegeBahr } from './pflegeBahrEngine';
import { calculateLifetimeProjection } from './lifetimeProjection';
import { calculateVL } from './vlEngine';
import { calculateWohnungsbauPraemie } from './wohnungsbauEngine';
import { calculatePara35a, calculatePara35c } from './steuerImmobilienEngine';
import { findKfWBegProgramme } from './kfwBegEngine';
import { calculateWohnRiester } from './wohnRiesterEngine';

// ============================================
// Hilfsfunktionen
// ============================================

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

// ============================================
// Details erstellen
// ============================================

function createSubsidyDetails(
  riester: ReturnType<typeof calculateRiester>,
  ruerup: ReturnType<typeof calculateRuerup>,
  bav: ReturnType<typeof calculateBAV>,
  pflegeBahr: ReturnType<typeof calculatePflegeBahr>,
  vl: ReturnType<typeof calculateVL>,
  wohnungsbau: ReturnType<typeof calculateWohnungsbauPraemie>,
  para35a: ReturnType<typeof calculatePara35a>,
  para35c: ReturnType<typeof calculatePara35c>
): SubsidyDetail[] {
  const details: SubsidyDetail[] = [];

  // Riester Grundzulage
  details.push({
    id: 'riester_grundzulage',
    name: 'Riester Grundzulage',
    category: 'riester',
    eligible: riester.eligible,
    eligibilityReason: riester.eligibilityReason,
    maxAnnualSubsidy: riester.basicAllowance,
    currentlyUsedSubsidy: riester.currentContribution > 0 ? riester.basicAllowance : 0,
    unusedSubsidy: riester.currentContribution > 0 ? 0 : riester.basicAllowance,
    optimizedSubsidy: riester.basicAllowance,
    requiredContribution: riester.minOwnContribution,
    currentContribution: riester.currentContribution,
    optimizedContribution: riester.optimalContribution,
    description: 'Jährliche Grundzulage für Riester-Sparer',
    recommendation: riester.currentContribution === 0
      ? 'Riester-Vertrag abschließen und Mindesteigenbeitrag einzahlen'
      : undefined,
  });

  // Riester Kinderzulagen
  if (riester.childAllowances > 0) {
    details.push({
      id: 'riester_kinderzulage',
      name: 'Riester Kinderzulagen',
      category: 'riester',
      eligible: riester.eligible,
      eligibilityReason: 'Für jedes kindergeldberechtigte Kind',
      maxAnnualSubsidy: riester.childAllowances,
      currentlyUsedSubsidy: riester.currentContribution > 0 ? riester.childAllowances : 0,
      unusedSubsidy: riester.currentContribution > 0 ? 0 : riester.childAllowances,
      optimizedSubsidy: riester.childAllowances,
      requiredContribution: riester.minOwnContribution,
      currentContribution: riester.currentContribution,
      optimizedContribution: riester.optimalContribution,
      description: '185€ (vor 2008) bzw. 300€ (ab 2008) je Kind',
    });
  }

  // Riester Steuerersparnis
  if (riester.eligible && riester.taxDeduction > riester.totalAllowances) {
    details.push({
      id: 'riester_steuer',
      name: 'Riester Sonderausgabenabzug',
      category: 'riester',
      eligible: riester.eligible,
      maxAnnualSubsidy: riester.taxDeduction - riester.totalAllowances,
      currentlyUsedSubsidy: 0,
      unusedSubsidy: riester.taxDeduction - riester.totalAllowances,
      optimizedSubsidy: riester.taxDeduction - riester.totalAllowances,
      requiredContribution: riester.maxDeductibleContribution,
      currentContribution: riester.currentContribution,
      optimizedContribution: riester.optimalContribution,
      description: 'Zusätzliche Steuerersparnis über Günstigerprüfung',
    });
  }

  // Rürup Steuerersparnis
  details.push({
    id: 'ruerup_steuer',
    name: 'Rürup Steuerersparnis',
    category: 'ruerup',
    eligible: ruerup.eligible,
    eligibilityReason: ruerup.eligibilityReason,
    maxAnnualSubsidy: ruerup.taxSaving,
    currentlyUsedSubsidy: ruerup.currentContribution > 0
      ? ruerup.taxSaving * (ruerup.currentContribution / ruerup.optimalContribution)
      : 0,
    unusedSubsidy: ruerup.unusedTaxBenefit,
    optimizedSubsidy: ruerup.taxSaving,
    requiredContribution: ruerup.optimalContribution,
    currentContribution: ruerup.currentContribution,
    optimizedContribution: ruerup.optimalContribution,
    description: `Bis zu ${round2(ruerup.effectiveTaxRate * 100)}% Steuerersparnis auf Beiträge`,
    recommendation: ruerup.unusedTaxBenefit > 500
      ? 'Rürup-Beitrag erhöhen für maximale Steuerersparnis'
      : undefined,
  });

  // bAV Steuerersparnis
  details.push({
    id: 'bav_steuer',
    name: 'bAV Steuerersparnis',
    category: 'bav',
    eligible: bav.eligible,
    eligibilityReason: bav.eligibilityReason,
    maxAnnualSubsidy: bav.taxSaving,
    currentlyUsedSubsidy: bav.currentContribution > 0
      ? bav.taxSaving * Math.min(1, bav.currentContribution / bav.optimalContribution)
      : 0,
    unusedSubsidy: bav.unusedBenefit > 0 ? bav.taxSaving * (bav.unusedBenefit / bav.totalBenefit) : 0,
    optimizedSubsidy: bav.taxSaving,
    requiredContribution: bav.optimalContribution,
    currentContribution: bav.currentContribution,
    optimizedContribution: bav.optimalContribution,
    description: 'Steuerfreie Entgeltumwandlung bis 8% der BBG',
  });

  // bAV SV-Ersparnis
  if (bav.socialSecuritySaving > 0) {
    details.push({
      id: 'bav_sv',
      name: 'bAV Sozialversicherungsersparnis',
      category: 'bav',
      eligible: bav.eligible,
      maxAnnualSubsidy: bav.socialSecuritySaving,
      currentlyUsedSubsidy: bav.currentContribution > 0
        ? bav.socialSecuritySaving * Math.min(1, bav.currentContribution / bav.optimalContribution)
        : 0,
      unusedSubsidy: bav.unusedBenefit > 0 ? bav.socialSecuritySaving * (bav.unusedBenefit / bav.totalBenefit) : 0,
      optimizedSubsidy: bav.socialSecuritySaving,
      requiredContribution: bav.socialSecurityFreeLimit,
      currentContribution: bav.currentContribution,
      optimizedContribution: bav.optimalContribution,
      description: 'SV-freie Entgeltumwandlung bis 4% der BBG',
    });
  }

  // bAV Arbeitgeberzuschuss
  if (bav.employerSubsidy > 0) {
    details.push({
      id: 'bav_ag',
      name: 'bAV Arbeitgeberzuschuss',
      category: 'bav',
      eligible: bav.eligible,
      maxAnnualSubsidy: bav.employerSubsidy,
      currentlyUsedSubsidy: bav.employerContribution,
      unusedSubsidy: Math.max(0, bav.employerSubsidy - bav.employerContribution),
      optimizedSubsidy: bav.employerSubsidy,
      requiredContribution: bav.optimalContribution,
      currentContribution: bav.currentContribution,
      optimizedContribution: bav.optimalContribution,
      description: 'Mindestens 15% gesetzlicher Arbeitgeberzuschuss',
      recommendation: bav.employerContribution === 0
        ? 'Arbeitgeberzuschuss aktiv einfordern'
        : undefined,
    });
  }

  // Pflege-Bahr
  details.push({
    id: 'pflege_bahr',
    name: 'Pflege-Bahr Zulage',
    category: 'pflege',
    eligible: pflegeBahr.eligible,
    eligibilityReason: pflegeBahr.eligibilityReason,
    maxAnnualSubsidy: pflegeBahr.annualSubsidy,
    currentlyUsedSubsidy: pflegeBahr.currentlyUsed ? pflegeBahr.annualSubsidy : 0,
    unusedSubsidy: pflegeBahr.unusedSubsidy,
    optimizedSubsidy: pflegeBahr.annualSubsidy,
    requiredContribution: pflegeBahr.minMonthlyPremium * 12,
    currentContribution: 0,
    optimizedContribution: pflegeBahr.minMonthlyPremium * 12,
    description: '5€ monatliche staatliche Zulage für Pflegezusatzversicherung',
    recommendation: !pflegeBahr.currentlyUsed
      ? 'Pflege-Bahr-Vertrag mit mind. 10€/Monat abschließen'
      : undefined,
  });

  // VL Arbeitnehmersparzulage Fonds
  if (vl.fondsZulageEligible) {
    details.push({
      id: 'vl_fonds',
      name: 'VL Arbeitnehmersparzulage (Fonds)',
      category: 'steuer',
      eligible: vl.fondsZulageEligible,
      eligibilityReason: vl.eligibilityReason,
      maxAnnualSubsidy: vl.fondsMaxZulage,
      currentlyUsedSubsidy: vl.fondsAktuelleZulage,
      unusedSubsidy: vl.fondsUngenutzt,
      optimizedSubsidy: vl.fondsMaxZulage,
      requiredContribution: 400,
      currentContribution: vl.arbeitgeberVL,
      optimizedContribution: 400,
      description: '20% Zulage auf bis zu 400€ VL in Aktienfonds',
      recommendation: vl.fondsUngenutzt > 0 ? vl.empfehlung : undefined,
    });
  }

  // VL Arbeitnehmersparzulage Bausparen
  if (vl.bausparenZulageEligible) {
    details.push({
      id: 'vl_bausparen',
      name: 'VL Arbeitnehmersparzulage (Bausparen)',
      category: 'steuer',
      eligible: vl.bausparenZulageEligible,
      eligibilityReason: vl.eligibilityReason,
      maxAnnualSubsidy: vl.bausparenMaxZulage,
      currentlyUsedSubsidy: vl.bausparenAktuelleZulage,
      unusedSubsidy: vl.bausparenUngenutzt,
      optimizedSubsidy: vl.bausparenMaxZulage,
      requiredContribution: 470,
      currentContribution: vl.arbeitgeberVL,
      optimizedContribution: 470,
      description: '9% Zulage auf bis zu 470€ VL in Bausparen',
    });
  }

  // Wohnungsbauprämie
  if (wohnungsbau.eligible) {
    details.push({
      id: 'wohnungsbau_praemie',
      name: 'Wohnungsbauprämie',
      category: 'steuer',
      eligible: wohnungsbau.eligible,
      eligibilityReason: wohnungsbau.eligibilityReason,
      maxAnnualSubsidy: wohnungsbau.maxPraemie,
      currentlyUsedSubsidy: wohnungsbau.aktuellePraemie,
      unusedSubsidy: wohnungsbau.ungenutztePraemie,
      optimizedSubsidy: wohnungsbau.maxPraemie,
      requiredContribution: wohnungsbau.maxSparleistung,
      currentContribution: wohnungsbau.aktuelleSparleistung,
      optimizedContribution: wohnungsbau.maxSparleistung,
      description: '10% Prämie auf Bausparbeiträge',
      recommendation: wohnungsbau.empfehlung,
    });
  }

  // §35a Haushaltsnahe Dienstleistungen
  details.push({
    id: 'para35a',
    name: '§35a Haushaltsnahe Dienste/Handwerker',
    category: 'steuer',
    eligible: true,
    eligibilityReason: 'Für jeden Steuerpflichtigen verfügbar',
    maxAnnualSubsidy: para35a.maxMoeglich,
    currentlyUsedSubsidy: para35a.gesamtAbzug,
    unusedSubsidy: para35a.ungenutzt,
    optimizedSubsidy: para35a.maxMoeglich,
    requiredContribution: 0,
    currentContribution: (para35a.dienstleistungenAbzug / 0.2) + (para35a.handwerkerAbzug / 0.2),
    optimizedContribution: 0,
    description: 'Steuerermäßigung für Haushaltshilfe, Handwerker etc.',
    recommendation: para35a.empfehlung,
  });

  // §35c Energetische Sanierung
  if (para35c.eligible) {
    details.push({
      id: 'para35c',
      name: '§35c Energetische Sanierung',
      category: 'steuer',
      eligible: para35c.eligible,
      eligibilityReason: para35c.eligibilityReason,
      maxAnnualSubsidy: para35c.maxProJahr,
      currentlyUsedSubsidy: para35c.aktuellerAbzug,
      unusedSubsidy: para35c.ungenutzt,
      optimizedSubsidy: para35c.maxProJahr,
      requiredContribution: 0,
      currentContribution: 0,
      optimizedContribution: 0,
      description: 'Bis zu 40.000€ Steuerermäßigung über 3 Jahre',
      recommendation: para35c.empfehlung,
    });
  }

  return details;
}

// ============================================
// Empfehlungen erstellen
// ============================================

function createRecommendations(
  riester: ReturnType<typeof calculateRiester>,
  ruerup: ReturnType<typeof calculateRuerup>,
  bav: ReturnType<typeof calculateBAV>,
  pflegeBahr: ReturnType<typeof calculatePflegeBahr>,
  vl: ReturnType<typeof calculateVL>,
  _wohnungsbau: ReturnType<typeof calculateWohnungsbauPraemie>,
  para35a: ReturnType<typeof calculatePara35a>,
  yearsToRetirement: number,
  _returnPercent: number
): OptimizationRecommendation[] {
  const recommendations: OptimizationRecommendation[] = [];
  // Feste 7,5% fuer Lifetime-Berechnung (MSCI World Durchschnitt)
  const projRate = 7.5;

  // Riester Empfehlung
  if (riester.eligible && riester.totalUnusedBenefit > 100) {
    const lifetimeBenefit = riester.totalUnusedBenefit * yearsToRetirement *
      Math.pow(1 + projRate / 100, yearsToRetirement / 2);

    recommendations.push({
      id: 'riester_optimize',
      priority: 'high',
      category: 'riester',
      title: 'Riester-Foerderung vollstaendig nutzen',
      description: `Sie verschenken jaehrlich ${Math.round(riester.totalUnusedBenefit)} Euro an Riester-Foerderung.`,
      actionRequired: riester.currentContribution === 0
        ? 'Riester-Vertrag abschliessen'
        : 'Riester-Beitrag erhoehen',
      monthlyInvestment: Math.round((riester.optimalContribution - riester.currentContribution) / 12),
      annualBenefit: Math.round(riester.totalUnusedBenefit),
      lifetimeBenefit: Math.round(lifetimeBenefit),
      implementationSteps: [
        'Riester-faehigen Vertrag auswaehlen (Rentenversicherung, Fondssparplan, Banksparplan)',
        `Mindesteigenbeitrag von ${Math.round(riester.minOwnContribution)} Euro/Jahr einzahlen`,
        'Zulagenantrag beim Anbieter stellen (Dauerzulagenantrag)',
        'Jaehrlich Beitrag pruefen und ggf. anpassen',
      ],
    });
  }

  // bAV Empfehlung
  if (bav.eligible && bav.unusedBenefit > 500) {
    const lifetimeBenefit = bav.unusedBenefit * yearsToRetirement *
      Math.pow(1 + projRate / 100, yearsToRetirement / 2);

    recommendations.push({
      id: 'bav_optimize',
      priority: 'high',
      category: 'bav',
      title: 'Betriebliche Altersvorsorge optimieren',
      description: `Ungenutzte jaehrliche Foerderung: ${Math.round(bav.unusedBenefit)} Euro (Steuer + SV + AG-Zuschuss)`,
      actionRequired: bav.currentContribution === 0
        ? 'bAV beim Arbeitgeber einrichten'
        : 'bAV-Beitrag auf 4% BBG erhoehen',
      monthlyInvestment: Math.round((bav.optimalContribution - bav.currentContribution) / 12),
      annualBenefit: Math.round(bav.unusedBenefit),
      lifetimeBenefit: Math.round(lifetimeBenefit),
      implementationSteps: [
        'Arbeitgeber auf Entgeltumwandlung ansprechen',
        'Verfuegbare Durchfuehrungswege pruefen (Direktversicherung ueblich)',
        'Arbeitgeberzuschuss (mind. 15%) einfordern',
        `Optimalen Beitrag von ${Math.round(bav.socialSecurityFreeLimit / 12)} Euro/Monat vereinbaren`,
      ],
    });
  }

  // Ruerup Empfehlung
  if (ruerup.eligible && ruerup.unusedTaxBenefit > 500) {
    const lifetimeBenefit = ruerup.unusedTaxBenefit * yearsToRetirement *
      Math.pow(1 + projRate / 100, yearsToRetirement / 2);

    recommendations.push({
      id: 'ruerup_optimize',
      priority: 'high',
      category: 'ruerup',
      title: 'Ruerup-Steuervorteile maximieren',
      description: `Ungenutzte jaehrliche Steuerersparnis: ${Math.round(ruerup.unusedTaxBenefit)} Euro`,
      actionRequired: ruerup.currentContribution === 0
        ? 'Ruerup-Vertrag abschliessen'
        : 'Ruerup-Beitrag erhoehen',
      monthlyInvestment: Math.round((ruerup.optimalContribution - ruerup.currentContribution) / 12),
      annualBenefit: Math.round(ruerup.unusedTaxBenefit),
      lifetimeBenefit: Math.round(lifetimeBenefit),
      implementationSteps: [
        'Ruerup-Rentenversicherung mit flexiblen Beitraegen waehlen',
        'Beitrag auf steuerlich optimale Hoehe anpassen',
        'Jaehrliche Sonderzahlungen vor Jahresende pruefen',
        'Beitraege in Steuererklaerung als Sonderausgaben angeben',
      ],
    });
  }

  // VL & Sparzulagen Empfehlung
  if (vl.gesamtUngenutzt > 0) {
    const lifetimeBenefit = vl.gesamtUngenutzt * yearsToRetirement *
      Math.pow(1 + projRate / 100, yearsToRetirement / 2);

    recommendations.push({
      id: 'vl_optimize',
      priority: 'medium',
      category: 'vl',
      title: 'Vermoegenswirksame Leistungen aktivieren',
      description: `Ungenutzte Arbeitnehmersparzulage: ${Math.round(vl.gesamtUngenutzt)} Euro/Jahr`,
      actionRequired: 'VL beim Arbeitgeber anfragen und Sparvertrag abschliessen',
      monthlyInvestment: 40,
      annualBenefit: Math.round(vl.gesamtUngenutzt),
      lifetimeBenefit: Math.round(lifetimeBenefit),
      implementationSteps: [
        'Arbeitgeber nach VL-Zuschuss fragen',
        'VL-faehigen Fondssparplan oder Bausparvertrag abschliessen',
        'Arbeitnehmersparzulage ueber Steuererklaerung beantragen',
        'Nach 7 Jahren Sperrfrist ueber Wiederanlage entscheiden',
      ],
    });
  }

  // Paragraph 35a Haushaltsnahe Dienste Empfehlung
  if (para35a.ungenutzt > 500) {
    const lifetimeBenefit = para35a.ungenutzt * yearsToRetirement;

    recommendations.push({
      id: 'para35a_optimize',
      priority: 'medium',
      category: 'steuer',
      title: 'Haushaltsnahe Dienste steuerlich nutzen',
      description: `Ungenutzte Steuermaessigung: ${Math.round(para35a.ungenutzt)} Euro/Jahr`,
      actionRequired: 'Rechnungen fuer Haushaltshilfe und Handwerker sammeln',
      monthlyInvestment: 0,
      annualBenefit: Math.round(para35a.ungenutzt),
      lifetimeBenefit: Math.round(lifetimeBenefit),
      implementationSteps: [
        'Alle Rechnungen fuer Handwerker, Reinigung, Gartenpflege etc. sammeln',
        'Zahlungen per Ueberweisung (keine Barzahlung!) nachweisen',
        'In Steuererklaerung Anlage Haushaltsnahe Aufwendungen ausfuellen',
        'Bis zu 5.710 Euro/Jahr Steuermaessigung sichern',
      ],
    });
  }

  // Pflege-Bahr Empfehlung
  if (pflegeBahr.eligible && !pflegeBahr.currentlyUsed) {
    const lifetimeBenefit = pflegeBahr.annualSubsidy * yearsToRetirement *
      Math.pow(1 + projRate / 100, yearsToRetirement / 2);

    recommendations.push({
      id: 'pflege_bahr_optimize',
      priority: 'medium',
      category: 'pflege',
      title: 'Pflege-Bahr-Foerderung nutzen',
      description: `Staatliche Zulage von ${Math.round(pflegeBahr.annualSubsidy)} Euro/Jahr fuer Pflegezusatzversicherung`,
      actionRequired: 'Pflege-Bahr-Vertrag abschliessen',
      monthlyInvestment: pflegeBahr.minMonthlyPremium,
      annualBenefit: Math.round(pflegeBahr.annualSubsidy),
      lifetimeBenefit: Math.round(lifetimeBenefit),
      implementationSteps: [
        'Pflege-Bahr-gefoerderten Tarif waehlen',
        'Mindestbeitrag 10 Euro/Monat vereinbaren',
        'Gesundheitsfragen beachten (kein Gesundheits-Check bei Pflege-Bahr)',
      ],
    });
  }

  // Nach Prioritaet sortieren und auf 3 high + 2 medium begrenzen
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  recommendations.sort((a, b) => {
    const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
    if (pDiff !== 0) return pDiff;
    return b.annualBenefit - a.annualBenefit;
  });

  let highCount = 0;
  let mediumCount = 0;
  const filtered = recommendations.filter(r => {
    if (r.priority === 'high' && highCount < 3) { highCount++; return true; }
    if (r.priority === 'medium' && mediumCount < 2) { mediumCount++; return true; }
    if (r.priority === 'high' && mediumCount < 2) { r.priority = 'medium'; mediumCount++; return true; }
    return false;
  });

  return filtered;
}

// ============================================
// Conversion Triggers erstellen
// ============================================

function createConversionTriggers(
  totalUnused: number,
  utilizationPercent: number,
  hasAnyProvision: boolean,
  lifetimeLoss: number
): ConversionTrigger[] {
  const triggers: ConversionTrigger[] = [];

  // Hoher Förderverlust
  const highLossThreshold = 1000;
  triggers.push({
    type: 'high_loss',
    triggered: totalUnused > highLossThreshold,
    message: totalUnused > highLossThreshold
      ? `Sie verschenken jährlich ${Math.round(totalUnused)}€ an staatlicher Förderung!`
      : 'Ihr jährlicher Förderverlust ist im normalen Rahmen.',
    urgency: totalUnused > 2000 ? 'critical' : 'important',
    threshold: highLossThreshold,
    actualValue: totalUnused,
  });

  // Keine Altersvorsorge
  triggers.push({
    type: 'no_provision',
    triggered: !hasAnyProvision,
    message: !hasAnyProvision
      ? 'Achtung: Sie haben aktuell keine private Altersvorsorge!'
      : 'Sie haben bereits Altersvorsorge-Produkte.',
    urgency: 'critical',
  });

  // Niedrige Ausnutzung
  const lowUtilizationThreshold = 60;
  triggers.push({
    type: 'low_utilization',
    triggered: utilizationPercent < lowUtilizationThreshold,
    message: utilizationPercent < lowUtilizationThreshold
      ? `Sie nutzen nur ${Math.round(utilizationPercent)}% Ihrer möglichen Förderung.`
      : `Gute Förderausnutzung: ${Math.round(utilizationPercent)}%`,
    urgency: utilizationPercent < 30 ? 'critical' : 'important',
    threshold: lowUtilizationThreshold,
    actualValue: utilizationPercent,
  });

  // Optimierungspotenzial
  const optimizationThreshold = 50000;
  triggers.push({
    type: 'optimization_potential',
    triggered: lifetimeLoss > optimizationThreshold,
    message: lifetimeLoss > optimizationThreshold
      ? `Bis zur Rente entgehen Ihnen ${Math.round(lifetimeLoss).toLocaleString('de-DE')}€.`
      : 'Ihr Optimierungspotenzial ist überschaubar.',
    urgency: lifetimeLoss > 100000 ? 'critical' : 'advisory',
    threshold: optimizationThreshold,
    actualValue: lifetimeLoss,
  });

  return triggers;
}

// ============================================
// Hauptfunktion
// ============================================

export function performFullScan(input: UserInput): ScanResult {
  // Steueranalyse
  const taxAnalysis = analyzeTax(input);
  const estimated = estimateTaxableIncome(input);

  // Einzelne Förderungen berechnen
  const riester = calculateRiester(input);
  const ruerup = calculateRuerup(input);
  const bav = calculateBAV(input);
  const pflegeBahr = calculatePflegeBahr(input);

  // VL & Sparzulagen
  const vl = calculateVL(input, {
    arbeitgeberZahltVL: input.existingProvision.arbeitgeberZahltVL,
    vlBetragMonatlich: input.existingProvision.vlBetragMonatlich,
    anlageform: input.existingProvision.vlAnlageform,
  });

  // Wohnungsbauprämie
  const wohnungsbau = calculateWohnungsbauPraemie(input, {
    hatBausparvertrag: input.existingProvision.hatBausparvertrag,
    jaehrlicheSparleistung: input.existingProvision.bausparSparleistungJaehrlich,
  });

  // §35a & §35c
  const para35a = calculatePara35a({
    dienstleistungenAusgaben: input.immobilien.haushaltsnaheAusgaben,
    handwerkerAusgaben: input.immobilien.handwerkerAusgaben,
  });

  const para35c = calculatePara35c({
    hatSelbstgenutzteImmobilie: input.immobilien.hatImmobilie && input.immobilien.immobilieSelbstgenutzt,
    immobilieAlterJahre: input.immobilien.immobilieAlterJahre,
    geplanteEnergiesanierung: input.immobilien.sanierungGeplant,
    sanierungsKosten: input.immobilien.sanierungsKosten,
  });

  // KfW/BEG Programmfinder
  const hatImmobilienInteresse = input.immobilien.hatImmobilie || input.immobilien.immobilieGeplant;
  const kfwBegResult = hatImmobilienInteresse && input.immobilien.kfwZiele.length > 0
    ? findKfWBegProgramme({
      ziel: input.immobilien.kfwZiele,
      objekttyp: input.immobilien.immobilieGeplant && !input.immobilien.hatImmobilie ? 'neubau' : 'bestand',
      energieeffizienz: input.immobilien.energieeffizienz,
      heizungstausch: input.immobilien.heizungstausch,
      barrierereduzierung: input.immobilien.barrierereduzierung,
      geschaetzteKosten: input.immobilien.sanierungsKosten || input.immobilien.kaufpreis,
      sanierungsMassnahmen: input.immobilien.sanierungGeplant ? ['allgemein'] : [],
    })
    : null;

  // Wohn-Riester
  const riesterEligibleForWohn = input.immobilien.immobilieGeplant || input.existingProvision.nutztWohnRiester;
  const wohnRiesterResult = riesterEligibleForWohn
    ? calculateWohnRiester(input, {
      nutztWohnRiester: input.existingProvision.nutztWohnRiester,
      immobilieGeplant: input.immobilien.immobilieGeplant,
      immobilieSelbstgenutzt: input.immobilien.immobilieSelbstgenutzt,
      kaufpreis: input.existingProvision.wohnRiesterKaufpreis || input.immobilien.kaufpreis,
    })
    : null;

  // Lebenszeitprojektion - ALLE Förderungen übergeben
  const lifetimeProjection = calculateLifetimeProjection({
    userInput: input,
    riesterResult: riester,
    ruerupResult: ruerup,
    bavResult: bav,
    pflegeBahrResult: pflegeBahr,
    // NEU: Alle weiteren Förderungen für konsistente Berechnung
    vlResult: {
      gesamtUngenutzt: vl.gesamtUngenutzt,
      gesamtZulageMax: vl.gesamtZulageMax,
      fondsUngenutzt: vl.fondsUngenutzt,
      bausparenUngenutzt: vl.bausparenUngenutzt,
    },
    wohnungsbauResult: {
      ungenutztePraemie: wohnungsbau.ungenutztePraemie,
      maxPraemie: wohnungsbau.maxPraemie,
    },
    para35aResult: {
      ungenutzt: para35a.ungenutzt,
      maxMoeglich: para35a.maxMoeglich,
    },
    para35cResult: {
      ungenutzt: para35c.ungenutzt,
      maxProJahr: para35c.maxProJahr,
      eligible: para35c.eligible,
    },
  });

  // Zusammenfassung berechnen
  const totalMaxSubsidy =
    riester.totalAllowances +
    (riester.taxDeduction > riester.totalAllowances ? riester.taxDeduction - riester.totalAllowances : 0) +
    ruerup.taxSaving +
    bav.totalBenefit +
    pflegeBahr.annualSubsidy +
    vl.gesamtZulageMax +
    wohnungsbau.maxPraemie +
    para35a.maxMoeglich +
    (para35c.eligible ? para35c.maxProJahr : 0);

  const totalUnusedSubsidy =
    riester.totalUnusedBenefit +
    ruerup.unusedTaxBenefit +
    bav.unusedBenefit +
    pflegeBahr.unusedSubsidy +
    vl.gesamtUngenutzt +
    wohnungsbau.ungenutztePraemie +
    para35a.ungenutzt +
    para35c.ungenutzt;

  const totalUsedSubsidy = totalMaxSubsidy - totalUnusedSubsidy;
  const utilizationPercent = totalMaxSubsidy > 0
    ? (totalUsedSubsidy / totalMaxSubsidy) * 100
    : 0;

  // Details erstellen
  const subsidyDetails = createSubsidyDetails(riester, ruerup, bav, pflegeBahr, vl, wohnungsbau, para35a, para35c);

  // Empfehlungen
  const recommendations = createRecommendations(
    riester,
    ruerup,
    bav,
    pflegeBahr,
    vl,
    wohnungsbau,
    para35a,
    lifetimeProjection.yearsToRetirement,
    input.expectedReturnPercent
  );

  // Conversion Triggers
  const hasAnyProvision =
    input.existingProvision.riesterMonthlyContribution > 0 ||
    input.existingProvision.ruerupMonthlyContribution > 0 ||
    input.existingProvision.bavMonthlyContribution > 0;

  const conversionTriggers = createConversionTriggers(
    totalUnusedSubsidy,
    utilizationPercent,
    hasAnyProvision,
    lifetimeProjection.totalLifetimeLoss
  );

  // Alter berechnen
  const currentYear = new Date().getFullYear();
  const age = currentYear - input.birthYear;

  return {
    inputSummary: {
      age,
      yearsToRetirement: lifetimeProjection.yearsToRetirement,
      grossIncome: input.grossAnnualIncome,
      taxableIncome: input.taxableIncomeOverride ?? estimated.estimatedTaxableIncome,
      marginalTaxRate: taxAnalysis.marginalTaxRate,
      effectiveTaxRate: taxAnalysis.effectiveTaxRate,
    },
    riester,
    ruerup,
    bav,
    pflegeBahr,
    taxBenefits: {
      pensionContributionsDeductible: ruerup.maxDeductibleContribution,
      actualPensionDeduction: ruerup.currentContribution,
      healthInsuranceDeductible: input.healthInsuranceBasicPremium * 12,
      actualHealthDeduction: input.healthInsuranceBasicPremium * 12,
      totalProvisionExpenses: ruerup.maxDeductibleContribution + bav.taxFreeLimit,
      actualProvisionDeduction: ruerup.currentContribution + bav.currentContribution,
      unusedDeductions: ruerup.unusedTaxBenefit,
    },
    vlSummary: {
      eligible: vl.eligible,
      gesamtZulageMax: vl.gesamtZulageMax,
      gesamtZulageAktuell: vl.gesamtZulageAktuell,
      gesamtUngenutzt: vl.gesamtUngenutzt,
      empfehlung: vl.empfehlung,
    },
    wohnungsbauSummary: {
      eligible: wohnungsbau.eligible,
      maxPraemie: wohnungsbau.maxPraemie,
      aktuellePraemie: wohnungsbau.aktuellePraemie,
      ungenutztePraemie: wohnungsbau.ungenutztePraemie,
    },
    para35aSummary: {
      maxMoeglich: para35a.maxMoeglich,
      gesamtAbzug: para35a.gesamtAbzug,
      ungenutzt: para35a.ungenutzt,
    },
    para35cSummary: {
      eligible: para35c.eligible,
      maxProJahr: para35c.maxProJahr,
      ungenutzt: para35c.ungenutzt,
    },
    kfwBeg: kfwBegResult
      ? {
        passendeProgramme: kfwBegResult.passendeProgramme,
        gesamtFoerderpotenzial: kfwBegResult.gesamtFoerderpotenzial,
        empfehlung: kfwBegResult.empfehlung,
        disclaimer: kfwBegResult.disclaimer,
      }
      : null,
    wohnRiester: wohnRiesterResult
      ? {
        eligible: wohnRiesterResult.eligible,
        gesamtZulagen: wohnRiesterResult.gesamtZulagen,
        steuerersparnis: wohnRiesterResult.steuerersparnis,
        empfehlung: wohnRiesterResult.empfehlung,
        vorteileWohnRiester: wohnRiesterResult.vorteileWohnRiester,
        nachteileWohnRiester: wohnRiesterResult.nachteileWohnRiester,
      }
      : null,
    summary: {
      totalMaxSubsidy: round2(totalMaxSubsidy),
      totalUsedSubsidy: round2(totalUsedSubsidy),
      totalUnusedSubsidy: round2(totalUnusedSubsidy),
      utilizationPercent: round2(utilizationPercent),
    },
    subsidyDetails,
    lifetimeProjection,
    recommendations,
    conversionTriggers,
    calculatedAt: new Date(),
  };
}
