/**
 * Riester-Engine
 * Berechnet Riester-Zulagen, Mindesteigenbeitrag, Günstigerprüfung
 * 
 * Rechtliche Grundlage: § 79ff. EStG
 */

import type { UserInput, Child } from '../types/userInput';
import type { RiesterResult } from '../types/results';
import { 
  calculateTaxSaving,
  estimateTaxableIncome 
} from './taxEngine';

// ============================================
// Konstanten
// ============================================

const RIESTER_CONSTANTS = {
  basicAllowance: 175,
  childAllowanceBefore2008: 185,
  childAllowanceAfter2008: 300,
  maxDeductibleContribution: 2100,
  minContributionPercent: 0.04, // 4% des Vorjahresbruttos
  minContributionAbsolute: 60, // Sockelbeitrag
  
  // Berufseinsteiger-Bonus (bis 25 Jahre)
  starterBonus: 200,
  starterBonusMaxAge: 25,
};

// ============================================
// Anspruchsprüfung
// ============================================

export interface RiesterEligibility {
  eligible: boolean;
  reason: string;
  directlyEligible: boolean;
  derivativelyEligible: boolean;
}

/**
 * Prüft Riester-Berechtigung
 * 
 * Unmittelbar förderberechtigt:
 * - Rentenversicherungspflichtige Arbeitnehmer
 * - Beamte
 * - Bezieher von ALG I/II
 * - Kindererziehende (3 Jahre nach Geburt)
 * - Pflichtversicherte in Versorgungswerken
 * 
 * Mittelbar berechtigt:
 * - Ehepartner von unmittelbar Berechtigten
 */
export function checkRiesterEligibility(input: UserInput): RiesterEligibility {
  let directlyEligible = false;
  let derivativelyEligible = false;
  let reason = '';
  
  // Unmittelbar förderberechtigt
  if (input.employmentType === 'employee' && input.pensionScheme === 'drv') {
    directlyEligible = true;
    reason = 'Rentenversicherungspflichtig beschäftigt';
  } else if (input.employmentType === 'civil_servant') {
    directlyEligible = true;
    reason = 'Beamter mit Anspruch auf Beamtenversorgung';
  } else if (input.employmentType === 'employee' && input.pensionScheme === 'versorgungswerk') {
    directlyEligible = true;
    reason = 'Pflichtmitglied berufsständisches Versorgungswerk';
  }
  
  // Mittelbar über Ehepartner
  if (!directlyEligible && input.maritalStatus === 'married') {
    // Annahme: Ehepartner ist förderberechtigt wenn Partner Einkommen hat
    if (input.partnerGrossAnnualIncome > 0) {
      derivativelyEligible = true;
      reason = 'Mittelbar förderberechtigt über Ehepartner';
    }
  }
  
  // Nicht förderberechtigt
  if (!directlyEligible && !derivativelyEligible) {
    if (input.employmentType === 'self_employed') {
      reason = 'Selbständig ohne Rentenversicherungspflicht - keine Riester-Berechtigung';
    } else if (input.pensionScheme === 'none') {
      reason = 'Keine Rentenversicherungspflicht - keine Riester-Berechtigung';
    } else {
      reason = 'Keine Förderberechtigungskriterien erfüllt';
    }
  }
  
  return {
    eligible: directlyEligible || derivativelyEligible,
    reason,
    directlyEligible,
    derivativelyEligible,
  };
}

// ============================================
// Zulagenberechnung
// ============================================

/**
 * Berechnet Kinderzulage für ein Kind
 */
function calculateChildAllowance(child: Child): number {
  if (!child.receivesKindergeld) return 0;
  
  const birthYear = child.birthYear;
  return birthYear >= 2008 
    ? RIESTER_CONSTANTS.childAllowanceAfter2008 
    : RIESTER_CONSTANTS.childAllowanceBefore2008;
}

/**
 * Berechnet alle Riester-Zulagen
 */
export interface RiesterAllowances {
  basicAllowance: number;
  childAllowances: number;
  childAllowanceDetails: { birthYear: number; amount: number }[];
  starterBonus: number;
  totalAllowances: number;
}

export function calculateRiesterAllowances(input: UserInput): RiesterAllowances {
  const currentYear = new Date().getFullYear();
  const age = currentYear - input.birthYear;
  
  // Grundzulage
  const basicAllowance = RIESTER_CONSTANTS.basicAllowance;
  
  // Kinderzulagen
  const childAllowanceDetails = input.children
    .filter(c => c.receivesKindergeld)
    .map(child => ({
      birthYear: child.birthYear,
      amount: calculateChildAllowance(child),
    }));
  
  const childAllowances = childAllowanceDetails.reduce((sum, c) => sum + c.amount, 0);
  
  // Berufseinsteiger-Bonus (einmalig im ersten Förderjahr, max. 25 Jahre)
  // Vereinfachung: Prüfen ob unter 25
  const starterBonus = age <= RIESTER_CONSTANTS.starterBonusMaxAge ? RIESTER_CONSTANTS.starterBonus : 0;
  
  const totalAllowances = basicAllowance + childAllowances + starterBonus;
  
  return {
    basicAllowance,
    childAllowances,
    childAllowanceDetails,
    starterBonus,
    totalAllowances,
  };
}

// ============================================
// Beitragsberechnung
// ============================================

/**
 * Berechnet Mindesteigenbeitrag für volle Zulage
 */
export function calculateMinOwnContribution(
  grossIncomeLastYear: number,
  totalAllowances: number
): number {
  // 4% des Vorjahresbruttos
  const percentBased = grossIncomeLastYear * RIESTER_CONSTANTS.minContributionPercent;
  
  // Abzüglich der Zulagen
  const minContribution = percentBased - totalAllowances;
  
  // Aber mindestens Sockelbeitrag
  return Math.max(RIESTER_CONSTANTS.minContributionAbsolute, minContribution);
}

/**
 * Berechnet optimalen Gesamtbeitrag (Eigenbeitrag + Zulagen)
 */
export function calculateOptimalContribution(
  grossIncomeLastYear: number,
  totalAllowances: number
): number {
  const minOwn = calculateMinOwnContribution(grossIncomeLastYear, totalAllowances);
  
  // Optimal: Mindesteigenbeitrag + Zulagen, maximal 2.100€
  return Math.min(
    minOwn + totalAllowances,
    RIESTER_CONSTANTS.maxDeductibleContribution
  );
}

// ============================================
// Günstigerprüfung
// ============================================

export interface GuenstigerpruefungResult {
  allowancesBenefit: number;
  taxDeductionBenefit: number;
  allowancesBetter: boolean;
  effectiveBenefit: number;
}

/**
 * Führt Günstigerprüfung durch
 * Vergleicht: Zulagen vs. Sonderausgabenabzug
 */
export function performGuenstigerpruefung(
  input: UserInput,
  totalContribution: number,
  totalAllowances: number
): GuenstigerpruefungResult {
  const estimated = estimateTaxableIncome(input);
  const zvE = input.taxableIncomeOverride ?? estimated.estimatedTaxableIncome;
  
  // Variante 1: Nur Zulagen (kein zusätzlicher Sonderausgabenabzug)
  const allowancesBenefit = totalAllowances;
  
  // Variante 2: Sonderausgabenabzug des Gesamtbeitrags (max. 2.100€)
  const deductibleAmount = Math.min(totalContribution, RIESTER_CONSTANTS.maxDeductibleContribution);
  const taxDeductionBenefit = calculateTaxSaving(
    zvE,
    deductibleAmount,
    input.maritalStatus,
    input.churchTaxLiable,
    input.federalState
  );
  
  // Finanzamt nimmt das Günstigere, aber bei Sonderausgabenabzug
  // werden die Zulagen verrechnet (Steuerersparnis - Zulagen)
  const netTaxBenefit = Math.max(0, taxDeductionBenefit - totalAllowances);
  
  // Effektiver Vorteil
  const allowancesBetter = allowancesBenefit >= (allowancesBenefit + netTaxBenefit);
  const effectiveBenefit = totalAllowances + netTaxBenefit;
  
  return {
    allowancesBenefit,
    taxDeductionBenefit,
    allowancesBetter,
    effectiveBenefit,
  };
}

// ============================================
// Hauptberechnung
// ============================================

export function calculateRiester(input: UserInput): RiesterResult {
  // Prüfe Berechtigung
  const eligibility = checkRiesterEligibility(input);
  
  if (!eligibility.eligible) {
    return {
      eligible: false,
      eligibilityReason: eligibility.reason,
      basicAllowance: 0,
      childAllowances: 0,
      totalAllowances: 0,
      minOwnContribution: 0,
      maxDeductibleContribution: RIESTER_CONSTANTS.maxDeductibleContribution,
      optimalContribution: 0,
      currentContribution: 0,
      taxDeduction: 0,
      allowancesBetter: true,
      effectiveBenefit: 0,
      unusedAllowances: 0,
      unusedTaxBenefit: 0,
      totalUnusedBenefit: 0,
    };
  }
  
  // Berechne Zulagen
  const allowances = calculateRiesterAllowances(input);
  
  // Berechne Beiträge
  const grossIncomeLastYear = input.grossAnnualIncome; // Vereinfachung
  const minOwnContribution = calculateMinOwnContribution(
    grossIncomeLastYear,
    allowances.totalAllowances
  );
  
  const optimalContribution = calculateOptimalContribution(
    grossIncomeLastYear,
    allowances.totalAllowances
  );
  
  // Aktueller Beitrag
  const currentContribution = input.existingProvision.riesterMonthlyContribution * 12;
  
  // Günstigerprüfung für optimalen Beitrag
  const guenstiger = performGuenstigerpruefung(
    input,
    optimalContribution,
    allowances.totalAllowances
  );
  
  // Berechne ungenutzte Förderung
  let unusedAllowances = 0;
  let unusedTaxBenefit = 0;
  
  if (currentContribution === 0) {
    // Keine Nutzung -> voller Verlust
    unusedAllowances = allowances.totalAllowances;
    unusedTaxBenefit = Math.max(0, guenstiger.taxDeductionBenefit - allowances.totalAllowances);
  } else if (currentContribution < minOwnContribution) {
    // Teilweise Nutzung -> anteilige Zulagen
    const utilizationRatio = currentContribution / minOwnContribution;
    const receivedAllowances = allowances.totalAllowances * utilizationRatio;
    unusedAllowances = allowances.totalAllowances - receivedAllowances;
  }
  
  return {
    eligible: true,
    eligibilityReason: eligibility.reason,
    basicAllowance: allowances.basicAllowance,
    childAllowances: allowances.childAllowances,
    totalAllowances: allowances.totalAllowances,
    minOwnContribution,
    maxDeductibleContribution: RIESTER_CONSTANTS.maxDeductibleContribution,
    optimalContribution,
    currentContribution,
    taxDeduction: guenstiger.taxDeductionBenefit,
    allowancesBetter: guenstiger.allowancesBetter,
    effectiveBenefit: guenstiger.effectiveBenefit,
    unusedAllowances,
    unusedTaxBenefit,
    totalUnusedBenefit: unusedAllowances + unusedTaxBenefit,
  };
}
