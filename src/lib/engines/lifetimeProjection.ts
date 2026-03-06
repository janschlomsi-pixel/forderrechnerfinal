/**
 * Lifetime Projection Engine
 * Berechnet kumulierten Förderverlust bis Renteneintritt
 * inkl. entgangener Rendite (Zinseszinseffekt)
 */

import type { UserInput } from '../types/userInput';
import type {
  LifetimeProjection,
  YearlyProjectionPoint,
  RiesterResult,
  RuerupResult,
  BAVResult,
  PflegeBahrResult
} from '../types/results';

// ============================================
// Typen für VL, Wohnungsbau, §35a, §35c
// ============================================

export interface VLResult {
  gesamtUngenutzt: number;
  gesamtZulageMax: number;
  fondsUngenutzt: number;
  bausparenUngenutzt: number;
}

export interface WohnungsbauResult {
  ungenutztePraemie: number;
  maxPraemie: number;
}

export interface Para35aResult {
  ungenutzt: number;
  maxMoeglich: number;
}

export interface Para35cResult {
  ungenutzt: number;
  maxProJahr: number;
  eligible: boolean;
}

// ============================================
// Hilfsfunktionen
// ============================================

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Berechnet Endwert einer regelmäßigen Einzahlung mit Zinseszins
 * FV = PMT × ((1 + r)^n - 1) / r
 */
function futureValue(
  monthlyPayment: number,
  annualReturnPercent: number,
  years: number
): number {
  if (years <= 0 || monthlyPayment <= 0) return 0;

  const monthlyRate = annualReturnPercent / 100 / 12;
  const months = years * 12;

  if (monthlyRate === 0) {
    return monthlyPayment * months;
  }

  return monthlyPayment * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
}

/**
 * Berechnet Endwert einer Einmalanlage
 * FV = PV × (1 + r)^n
 */
function futureValueLumpSum(
  presentValue: number,
  annualReturnPercent: number,
  years: number
): number {
  if (years <= 0 || presentValue <= 0) return 0;

  const annualRate = annualReturnPercent / 100;
  return presentValue * Math.pow(1 + annualRate, years);
}

// ============================================
// Projektionsberechnung
// ============================================

export interface ProjectionInput {
  userInput: UserInput;
  riesterResult: RiesterResult;
  ruerupResult: RuerupResult;
  bavResult: BAVResult;
  pflegeBahrResult: PflegeBahrResult;
  // NEU: Alle weiteren Förderungen
  vlResult?: VLResult;
  wohnungsbauResult?: WohnungsbauResult;
  para35aResult?: Para35aResult;
  para35cResult?: Para35cResult;
}

/**
 * Kategorisierung der Förderungen
 */
export interface SubsidyBreakdown {
  // Jährlich wiederkehrende Förderungen (für Lifetime-Projektion relevant)
  recurring: {
    riester: number;
    ruerup: number;
    bav: number;
    pflegeBahr: number;
    vlFonds: number;
    vlBausparen: number;
    wohnungsbauPraemie: number;
    total: number;
  };
  // Einmalige/situative Förderungen (nicht für Lifetime-Projektion)
  oneTime: {
    para35a: number;      // Hängt von tatsächlichen Ausgaben ab
    para35c: number;      // Einmalige Sanierungskosten
    total: number;
  };
  // Gesamtsumme
  grandTotal: number;
}

/**
 * Berechnet jährliche Verluste und Projektionen
 */
export function calculateLifetimeProjection(
  input: ProjectionInput
): LifetimeProjection & { subsidyBreakdown: SubsidyBreakdown } {
  const { userInput, riesterResult, ruerupResult, bavResult, pflegeBahrResult } = input;
  const { vlResult, wohnungsbauResult, para35aResult, para35cResult } = input;

  const currentYear = new Date().getFullYear();
  const age = currentYear - userInput.birthYear;
  const yearsToRetirement = Math.max(0, userInput.retirementAge - age);
  // Feste Rendite 7,5% (MSCI World Durchschnitt) für Lifetime-Projektion
  const returnRate = 7.5;

  // ============================================
  // Kategorisierung der ungenutzten Förderungen
  // ============================================

  const subsidyBreakdown: SubsidyBreakdown = {
    recurring: {
      riester: riesterResult.totalUnusedBenefit,
      ruerup: ruerupResult.unusedTaxBenefit,
      bav: bavResult.unusedBenefit,
      pflegeBahr: pflegeBahrResult.unusedSubsidy,
      vlFonds: vlResult?.fondsUngenutzt ?? 0,
      vlBausparen: vlResult?.bausparenUngenutzt ?? 0,
      wohnungsbauPraemie: wohnungsbauResult?.ungenutztePraemie ?? 0,
      total: 0, // wird unten berechnet
    },
    oneTime: {
      para35a: para35aResult?.ungenutzt ?? 0,
      para35c: para35cResult?.ungenutzt ?? 0,
      total: 0, // wird unten berechnet
    },
    grandTotal: 0, // wird unten berechnet
  };

  // Summen berechnen
  subsidyBreakdown.recurring.total =
    subsidyBreakdown.recurring.riester +
    subsidyBreakdown.recurring.ruerup +
    subsidyBreakdown.recurring.bav +
    subsidyBreakdown.recurring.pflegeBahr +
    subsidyBreakdown.recurring.vlFonds +
    subsidyBreakdown.recurring.vlBausparen +
    subsidyBreakdown.recurring.wohnungsbauPraemie;

  subsidyBreakdown.oneTime.total =
    subsidyBreakdown.oneTime.para35a +
    subsidyBreakdown.oneTime.para35c;

  subsidyBreakdown.grandTotal =
    subsidyBreakdown.recurring.total +
    subsidyBreakdown.oneTime.total;

  // ============================================
  // Jährliche Verluste (NUR wiederkehrende!)
  // ============================================

  // Riester: verlorene Zulagen + Steuervorteile
  const annualRiesterLoss = riesterResult.totalUnusedBenefit;

  // Rürup: verlorene Steuerersparnis
  const annualRuerupLoss = ruerupResult.unusedTaxBenefit;

  // bAV: verlorene Steuer- + SV-Ersparnis + AG-Zuschuss
  const annualBAVLoss = bavResult.unusedBenefit;

  // Pflege-Bahr: verlorene Zulage
  const annualPflegeBahrLoss = pflegeBahrResult.unusedSubsidy;

  // VL: verlorene Sparzulagen
  const annualVLLoss = (vlResult?.fondsUngenutzt ?? 0) + (vlResult?.bausparenUngenutzt ?? 0);

  // Wohnungsbauprämie
  const annualWohnungsbauLoss = wohnungsbauResult?.ungenutztePraemie ?? 0;

  // Gesamt (NUR wiederkehrende Förderungen)
  const annualLostAllowances =
    annualRiesterLoss +
    annualPflegeBahrLoss +
    annualVLLoss +
    annualWohnungsbauLoss;

  const annualLostTaxBenefits = annualRuerupLoss + annualBAVLoss;

  // WICHTIG: Für Lifetime-Projektion nur wiederkehrende Förderungen
  const annualTotalLoss = subsidyBreakdown.recurring.total;

  // ============================================
  // Kumulierte Verluste berechnen
  // ============================================

  // Einfacher kumulierter Verlust (ohne Rendite)
  const cumulativeLostContributions = annualTotalLoss * yearsToRetirement;

  // Mit Zinseszins: Was hätte man mit den verlorenen Förderungen verdienen können?
  const monthlyLoss = annualTotalLoss / 12;
  const cumulativeLostReturns = futureValue(monthlyLoss, returnRate, yearsToRetirement)
    - cumulativeLostContributions;

  const totalLifetimeLoss = cumulativeLostContributions + cumulativeLostReturns;

  // ============================================
  // Szenarien berechnen
  // ============================================

  // Aktuelles Szenario: Bestehende Beiträge
  const currentMonthlyInvestment =
    userInput.existingProvision.riesterMonthlyContribution +
    userInput.existingProvision.ruerupMonthlyContribution +
    userInput.existingProvision.bavMonthlyContribution;

  const currentAccumulatedCapital =
    userInput.existingProvision.riesterAccumulatedCapital +
    userInput.existingProvision.ruerupAccumulatedCapital;

  const projectedValueCurrent =
    futureValueLumpSum(currentAccumulatedCapital, returnRate, yearsToRetirement) +
    futureValue(currentMonthlyInvestment, returnRate, yearsToRetirement);

  // Optimiertes Szenario: Optimale Beiträge
  const optimalMonthlyRiester = riesterResult.optimalContribution / 12;
  const optimalMonthlyRuerup = Math.min(
    ruerupResult.optimalContribution / 12,
    userInput.maxMonthlySavingsCapacity - optimalMonthlyRiester
  );
  const optimalMonthlyBAV = bavResult.optimalContribution / 12;

  const optimalMonthlyInvestment = optimalMonthlyRiester + optimalMonthlyRuerup + optimalMonthlyBAV;

  // Plus Förderungen, die reinvestiert werden könnten
  const monthlySubsidies = (
    riesterResult.totalAllowances +
    ruerupResult.taxSaving +
    bavResult.totalBenefit +
    pflegeBahrResult.annualSubsidy +
    (vlResult?.gesamtZulageMax ?? 0) +
    (wohnungsbauResult?.maxPraemie ?? 0)
  ) / 12;

  const totalOptimalMonthly = optimalMonthlyInvestment + monthlySubsidies * 0.5; // 50% Reinvestition angenommen

  const projectedValueOptimized =
    futureValueLumpSum(currentAccumulatedCapital, returnRate, yearsToRetirement) +
    futureValue(totalOptimalMonthly, returnRate, yearsToRetirement);

  const additionalRetirementCapital = projectedValueOptimized - projectedValueCurrent;

  // ============================================
  // Zeitreihe für Charts erstellen
  // ============================================

  const yearlyProjection: YearlyProjectionPoint[] = [];

  for (let year = 0; year <= yearsToRetirement; year++) {
    const currentValue =
      futureValueLumpSum(currentAccumulatedCapital, returnRate, year) +
      futureValue(currentMonthlyInvestment, returnRate, year);

    const optimizedValue =
      futureValueLumpSum(currentAccumulatedCapital, returnRate, year) +
      futureValue(totalOptimalMonthly, returnRate, year);

    const cumulativeLoss = futureValue(monthlyLoss, returnRate, year);

    yearlyProjection.push({
      year: currentYear + year,
      age: age + year,
      currentScenario: round2(currentValue),
      optimizedScenario: round2(optimizedValue),
      cumulativeLoss: round2(cumulativeLoss),
    });
  }

  return {
    yearsToRetirement,
    annualLostAllowances: round2(annualLostAllowances),
    annualLostTaxBenefits: round2(annualLostTaxBenefits),
    annualTotalLoss: round2(annualTotalLoss),
    cumulativeLostContributions: round2(cumulativeLostContributions),
    cumulativeLostReturns: round2(cumulativeLostReturns),
    totalLifetimeLoss: round2(totalLifetimeLoss),
    projectedValueCurrent: round2(projectedValueCurrent),
    projectedValueOptimized: round2(projectedValueOptimized),
    additionalRetirementCapital: round2(additionalRetirementCapital),
    yearlyProjection,
    subsidyBreakdown,
  };
}
