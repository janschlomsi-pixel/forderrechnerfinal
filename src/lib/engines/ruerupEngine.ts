/**
 * Rürup/Basisrente-Engine
 * Berechnet steuerliche Absetzbarkeit und Höchstbeiträge
 * 
 * Rechtliche Grundlage: § 10 Abs. 1 Nr. 2 EStG
 */

import type { UserInput } from '../types/userInput';
import type { RuerupResult } from '../types/results';
import { 
  TAX_CONSTANTS_2025,
  calculateTaxSaving,
  estimateTaxableIncome,
  calculateMarginalTaxRate
} from './taxEngine';

// ============================================
// Konstanten 2025
// ============================================

const RUERUP_CONSTANTS = {
  // Höchstbetrag 2025 (= BBG West * 2 * RV-Satz)
  maxDeductibleSingle: 29344,
  maxDeductibleMarried: 58688,
  
  // Absetzbarkeit 2025: 100% (seit 2023)
  deductibilityPercent: 1.0,
  
  // Mindestvertragslaufzeit bis Rentenbeginn: 12 Jahre
  minContractDuration: 12,
  
  // Mindestalter bei Rentenbeginn
  minRetirementAge: 62,
};

// ============================================
// Anspruchsprüfung
// ============================================

export interface RuerupEligibility {
  eligible: boolean;
  reason: string;
  recommendedForProfile: boolean;
}

/**
 * Prüft Rürup-Berechtigung
 * Rürup steht grundsätzlich jedem offen, ist aber besonders 
 * vorteilhaft für:
 * - Selbständige ohne Rentenversicherungspflicht
 * - Gutverdiener mit hohem Grenzsteuersatz
 * - Personen ohne Riester-Berechtigung
 */
export function checkRuerupEligibility(input: UserInput): RuerupEligibility {
  // Grundsätzlich für jeden zugänglich
  let eligible = true;
  let reason = 'Rürup-Rente ist für jeden abschließbar';
  let recommendedForProfile = false;
  
  // Besonders empfohlen für:
  if (input.employmentType === 'self_employed') {
    recommendedForProfile = true;
    reason = 'Als Selbständiger ist Rürup besonders vorteilhaft (Hauptaltersvorsorge)';
  } else if (input.pensionScheme === 'none') {
    recommendedForProfile = true;
    reason = 'Ohne gesetzliche Rentenversicherung ist Rürup sehr empfehlenswert';
  }
  
  // Prüfe Grenzsteuersatz
  const estimated = estimateTaxableIncome(input);
  const zvE = input.taxableIncomeOverride ?? estimated.estimatedTaxableIncome;
  const marginalRate = calculateMarginalTaxRate(
    zvE, 
    input.maritalStatus, 
    input.churchTaxLiable, 
    input.federalState
  );
  
  if (marginalRate >= 0.35) {
    recommendedForProfile = true;
    if (input.employmentType !== 'self_employed') {
      reason = 'Mit hohem Grenzsteuersatz (>' + (marginalRate * 100).toFixed(0) + '%) ist Rürup als Ergänzung vorteilhaft';
    }
  }
  
  // Jahre bis Rente prüfen
  const currentYear = new Date().getFullYear();
  const age = currentYear - input.birthYear;
  const yearsToRetirement = input.retirementAge - age;
  
  if (yearsToRetirement < RUERUP_CONSTANTS.minContractDuration) {
    eligible = false;
    reason = `Mindestlaufzeit von ${RUERUP_CONSTANTS.minContractDuration} Jahren nicht erfüllbar (nur ${yearsToRetirement} Jahre bis Rente)`;
  }
  
  if (input.retirementAge < RUERUP_CONSTANTS.minRetirementAge) {
    eligible = false;
    reason = `Rentenbeginn muss mindestens mit ${RUERUP_CONSTANTS.minRetirementAge} Jahren sein`;
  }
  
  return {
    eligible,
    reason,
    recommendedForProfile,
  };
}

// ============================================
// Beitragsberechnung
// ============================================

/**
 * Ermittelt den maximalen absetzbaren Beitrag
 */
export function getMaxDeductibleContribution(input: UserInput): number {
  const base = input.maritalStatus === 'married'
    ? RUERUP_CONSTANTS.maxDeductibleMarried
    : RUERUP_CONSTANTS.maxDeductibleSingle;
  
  // Abzüglich bereits gezahlter Beiträge zur gesetzlichen RV/Versorgungswerk
  // Vereinfachung: AN-Anteil RV = ca. 9.3% des Brutto bis BBG
  let existingPensionContributions = 0;
  
  if (input.pensionScheme === 'drv' && input.employmentType === 'employee') {
    const cappedGross = Math.min(input.grossAnnualIncome, TAX_CONSTANTS_2025.bbgRenteWest);
    existingPensionContributions = cappedGross * TAX_CONSTANTS_2025.rvRate * 2; // AN + AG Anteil
  } else if (input.pensionScheme === 'versorgungswerk') {
    const cappedGross = Math.min(input.grossAnnualIncome, TAX_CONSTANTS_2025.bbgRenteWest);
    existingPensionContributions = cappedGross * 0.18; // Typisch 18% Gesamtbeitrag
  }
  
  return Math.max(0, base - existingPensionContributions);
}

/**
 * Berechnet Steuerersparnis für einen Rürup-Beitrag
 */
export function calculateRuerupTaxSaving(
  input: UserInput,
  contributionAmount: number
): number {
  const estimated = estimateTaxableIncome(input);
  const zvE = input.taxableIncomeOverride ?? estimated.estimatedTaxableIncome;
  
  // 100% absetzbar seit 2023
  const deductibleAmount = contributionAmount * RUERUP_CONSTANTS.deductibilityPercent;
  
  return calculateTaxSaving(
    zvE,
    deductibleAmount,
    input.maritalStatus,
    input.churchTaxLiable,
    input.federalState
  );
}

/**
 * Berechnet effektiven Steuervorteil in Prozent
 */
export function calculateEffectiveTaxRate(
  input: UserInput,
  contributionAmount: number
): number {
  if (contributionAmount <= 0) return 0;
  
  const taxSaving = calculateRuerupTaxSaving(input, contributionAmount);
  return taxSaving / contributionAmount;
}

// ============================================
// Hauptberechnung
// ============================================

export function calculateRuerup(input: UserInput): RuerupResult {
  const eligibility = checkRuerupEligibility(input);
  
  const maxDeductible = getMaxDeductibleContribution(input);
  const currentContribution = input.existingProvision.ruerupMonthlyContribution * 12;
  
  // Optimaler Beitrag: Basierend auf Sparfähigkeit und steuerlicher Wirkung
  const maxMonthlySavings = input.maxMonthlySavingsCapacity;
  const yearlyCapacity = maxMonthlySavings * 12;
  
  // Optimaler Beitrag = min(verfügbar, max. absetzbar)
  const optimalContribution = Math.min(yearlyCapacity, maxDeductible);
  
  // Steuerersparnis berechnen
  const taxSavingCurrent = calculateRuerupTaxSaving(input, currentContribution);
  const taxSavingOptimal = calculateRuerupTaxSaving(input, optimalContribution);
  
  const effectiveRate = calculateEffectiveTaxRate(input, optimalContribution);
  
  // Ungenutzte Förderung
  const unusedTaxBenefit = taxSavingOptimal - taxSavingCurrent;
  
  return {
    eligible: eligibility.eligible,
    eligibilityReason: eligibility.reason,
    maxDeductibleContribution: maxDeductible,
    currentContribution,
    optimalContribution,
    taxSaving: taxSavingOptimal,
    effectiveTaxRate: effectiveRate,
    unusedTaxBenefit: Math.max(0, unusedTaxBenefit),
  };
}
