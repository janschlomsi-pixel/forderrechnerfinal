/**
 * Wohn-Riester Engine
 * Berechnet Riester-Förderung für selbstgenutzte Immobilien
 * 
 * Rechtliche Grundlage: § 82, 92a, 92b EStG
 */

import type { UserInput } from '../types/userInput';
import { WOHN_RIESTER_2025 } from '../config/foerderungen2025';
import { checkRiesterEligibility, calculateRiesterAllowances, calculateMinOwnContribution } from './riesterEngine';
import { calculateTaxSaving, estimateTaxableIncome } from './taxEngine';

// ============================================
// Typen
// ============================================

export interface WohnRiesterInput {
  nutztWohnRiester: boolean;
  immobilieGeplant: boolean;
  immobilieSelbstgenutzt: boolean;
  kaufpreis?: number;
  entnommenerBetrag?: number;
  wohnfoerderkontoStand?: number;
}

export interface WohnRiesterResult {
  eligible: boolean;
  eligibilityReason: string;

  // Zulagen (gleich wie normale Riester)
  grundzulage: number;
  kinderzulagen: number;
  gesamtZulagen: number;

  // Für Immobilienfinanzierung
  maxEntnahmeBetrag: number;
  empfohleneEntnahme: number;

  // Wohnförderkonto
  wohnfoerderkontoAktuell: number;
  wohnfoerderkontoPrognose: number; // Bei Rentenbeginn
  nachgelagerteBesteuerung: number; // Geschätzte Steuerlast

  // Steuerliche Vorteile
  sonderausgabenAbzug: number;
  steuerersparnis: number;

  // Vergleich zu normalem Riester
  vorteileWohnRiester: string[];
  nachteileWohnRiester: string[];

  empfehlung?: string;
}

// ============================================
// Hauptberechnung
// ============================================

export function calculateWohnRiester(
  userInput: UserInput,
  wohnInput: WohnRiesterInput
): WohnRiesterResult {
  const c = WOHN_RIESTER_2025;

  // Riester-Berechtigung prüfen
  const eligibility = checkRiesterEligibility(userInput);

  if (!eligibility.eligible) {
    return {
      eligible: false,
      eligibilityReason: eligibility.reason,
      grundzulage: 0,
      kinderzulagen: 0,
      gesamtZulagen: 0,
      maxEntnahmeBetrag: 0,
      empfohleneEntnahme: 0,
      wohnfoerderkontoAktuell: 0,
      wohnfoerderkontoPrognose: 0,
      nachgelagerteBesteuerung: 0,
      sonderausgabenAbzug: 0,
      steuerersparnis: 0,
      vorteileWohnRiester: [],
      nachteileWohnRiester: [],
    };
  }

  // Zulagen berechnen (gleich wie normale Riester)
  const allowances = calculateRiesterAllowances(userInput);

  // Mindesteigenbeitrag
  const minOwn = calculateMinOwnContribution(
    userInput.grossAnnualIncome,
    allowances.totalAllowances
  );

  // Steuerersparnis
  const estimated = estimateTaxableIncome(userInput);
  const zvE = userInput.taxableIncomeOverride ?? estimated.estimatedTaxableIncome;
  const sonderausgabenAbzug = c.maxSonderausgaben;
  const steuerersparnis = calculateTaxSaving(
    zvE,
    sonderausgabenAbzug,
    userInput.maritalStatus,
    userInput.churchTaxLiable,
    userInput.federalState
  );

  // Wohnförderkonto-Berechnung
  const currentYear = new Date().getFullYear();
  const age = currentYear - userInput.birthYear;
  const yearsToRetirement = Math.max(0, userInput.retirementAge - age);

  const wohnfoerderkontoAktuell = wohnInput.wohnfoerderkontoStand ?? 0;

  // Prognose: Jährliche "fiktive" Zuführung + 2% Verzinsung
  const jaehrlicheZufuehrung = wohnInput.nutztWohnRiester
    ? (minOwn + allowances.totalAllowances)
    : 0;

  let wohnfoerderkontoPrognose = wohnfoerderkontoAktuell;
  for (let i = 0; i < yearsToRetirement; i++) {
    wohnfoerderkontoPrognose = wohnfoerderkontoPrognose * (1 + c.wohnfoerderkontoZins) + jaehrlicheZufuehrung;
  }

  // Nachgelagerte Besteuerung: Ca. 25-35% Durchschnittssteuersatz im Alter
  const durchschnittsSteuersatzRente = 0.25;
  const nachgelagerteBesteuerung = Math.round(wohnfoerderkontoPrognose * durchschnittsSteuersatzRente);

  // Vorteile und Nachteile
  const vorteileWohnRiester = [
    'Riester-Zulagen für Immobilienfinanzierung nutzbar',
    'Entnahme aus Riester-Vertrag für Immobilienkauf möglich',
    'Sonderausgabenabzug wie bei klassischer Riester',
    'Tilgung kann als Riester-Beitrag gelten',
  ];

  const nachteileWohnRiester = [
    'Nachgelagerte Besteuerung über Wohnförderkonto',
    'Immobilie muss selbstgenutzt werden (mind. 20 Jahre)',
    'Bei Verkauf/Vermietung: Rückzahlung oder Steuernachzahlung',
    'Weniger flexibel als klassische Riester-Rente',
  ];

  // Empfehlung
  let empfehlung: string | undefined;
  if (!wohnInput.nutztWohnRiester && wohnInput.immobilieGeplant && wohnInput.immobilieSelbstgenutzt) {
    empfehlung = 'Wohn-Riester prüfen: Zulagen und Steuervorteile für Ihre Immobilienfinanzierung nutzen';
  } else if (wohnInput.nutztWohnRiester && !wohnInput.immobilieSelbstgenutzt) {
    empfehlung = 'Achtung: Wohn-Riester nur für selbstgenutzte Immobilien förderfähig';
  }

  return {
    eligible: true,
    eligibilityReason: eligibility.reason,
    grundzulage: allowances.basicAllowance,
    kinderzulagen: allowances.childAllowances,
    gesamtZulagen: allowances.totalAllowances,
    maxEntnahmeBetrag: c.maxSonderausgaben * yearsToRetirement, // Vereinfacht
    empfohleneEntnahme: wohnInput.kaufpreis 
      ? Math.min(wohnInput.kaufpreis * 0.2, c.maxSonderausgaben * yearsToRetirement)
      : 0,
    wohnfoerderkontoAktuell,
    wohnfoerderkontoPrognose: Math.round(wohnfoerderkontoPrognose),
    nachgelagerteBesteuerung,
    sonderausgabenAbzug,
    steuerersparnis: Math.round(steuerersparnis),
    vorteileWohnRiester,
    nachteileWohnRiester,
    empfehlung,
  };
}
