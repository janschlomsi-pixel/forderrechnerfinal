/**
 * bAV-Engine (Betriebliche Altersvorsorge)
 * Berechnet Entgeltumwandlung, Steuer- und SV-Ersparnis
 * 
 * Rechtliche Grundlage: § 3 Nr. 63 EStG, § 1a BetrAVG
 */

import type { UserInput } from '../types/userInput';
import type { BAVResult } from '../types/results';
import { 
  TAX_CONSTANTS_2025,
  calculateTaxSaving,
  calculateSocialSecuritySaving,
  estimateTaxableIncome
} from './taxEngine';

// ============================================
// Konstanten 2025
// ============================================

const BAV_CONSTANTS = {
  // Beitragsbemessungsgrenze West 2025
  bbgWest: 96600,
  
  // Steuerfreier Anteil: 8% der BBG
  taxFreePercent: 0.08,
  get taxFreeLimit() { return this.bbgWest * this.taxFreePercent; }, // 7.728€
  
  // SV-freier Anteil: 4% der BBG  
  socialSecurityFreePercent: 0.04,
  get socialSecurityFreeLimit() { return this.bbgWest * this.socialSecurityFreePercent; }, // 3.864€
  
  // Arbeitgeberzuschuss seit 2022: mind. 15%
  minEmployerSubsidyPercent: 0.15,
  
  // Durchführungswege
  implementationTypes: ['direktversicherung', 'pensionskasse', 'pensionsfonds', 'unterstuetzungskasse', 'direktzusage'],
};

// ============================================
// Anspruchsprüfung
// ============================================

export interface BAVEligibility {
  eligible: boolean;
  reason: string;
  hasLegalClaim: boolean;
  employerOffersBAV: boolean;
}

/**
 * Prüft bAV-Berechtigung
 * Seit 2002 hat jeder Arbeitnehmer einen Rechtsanspruch auf 
 * Entgeltumwandlung (§ 1a BetrAVG)
 */
export function checkBAVEligibility(input: UserInput): BAVEligibility {
  // Nur für Arbeitnehmer mit Arbeitgeber
  if (!input.hasEmployer) {
    return {
      eligible: false,
      reason: 'Kein Arbeitgeber vorhanden',
      hasLegalClaim: false,
      employerOffersBAV: false,
    };
  }
  
  if (input.employmentType !== 'employee') {
    return {
      eligible: false,
      reason: 'bAV nur für Arbeitnehmer verfügbar',
      hasLegalClaim: false,
      employerOffersBAV: false,
    };
  }
  
  return {
    eligible: true,
    reason: input.employerOffersBAV 
      ? 'Arbeitgeber bietet bAV an' 
      : 'Rechtsanspruch auf Entgeltumwandlung nach § 1a BetrAVG',
    hasLegalClaim: true,
    employerOffersBAV: input.employerOffersBAV,
  };
}

// ============================================
// Beitragsberechnung
// ============================================

/**
 * Berechnet maximale Grenzen für bAV
 */
export interface BAVLimits {
  taxFreeLimit: number;
  socialSecurityFreeLimit: number;
  effectiveTaxFreeLimit: number;
  effectiveSocialSecurityFreeLimit: number;
}

export function calculateBAVLimits(input: UserInput): BAVLimits {
  const taxFreeLimit = BAV_CONSTANTS.taxFreeLimit;
  const socialSecurityFreeLimit = BAV_CONSTANTS.socialSecurityFreeLimit;
  
  // Wenn bereits bAV besteht, reduziert sich der Restrahmen
  const existingContribution = input.existingProvision.bavMonthlyContribution * 12;
  
  return {
    taxFreeLimit,
    socialSecurityFreeLimit,
    effectiveTaxFreeLimit: Math.max(0, taxFreeLimit - existingContribution),
    effectiveSocialSecurityFreeLimit: Math.max(0, socialSecurityFreeLimit - existingContribution),
  };
}

/**
 * Berechnet Arbeitgeberzuschuss
 */
export function calculateEmployerSubsidy(
  employeeContribution: number,
  employerSubsidyPercent: number
): number {
  // Mindestens 15% gesetzlich vorgeschrieben
  const effectivePercent = Math.max(
    BAV_CONSTANTS.minEmployerSubsidyPercent,
    employerSubsidyPercent / 100
  );
  
  return employeeContribution * effectivePercent;
}

/**
 * Berechnet Steuerersparnis durch bAV
 */
export function calculateBAVTaxSaving(
  input: UserInput,
  contributionAmount: number
): number {
  const limits = calculateBAVLimits(input);
  const estimated = estimateTaxableIncome(input);
  const zvE = input.taxableIncomeOverride ?? estimated.estimatedTaxableIncome;
  
  // Nur bis zur steuerfreien Grenze relevant
  const taxFreeContribution = Math.min(contributionAmount, limits.effectiveTaxFreeLimit);
  
  return calculateTaxSaving(
    zvE,
    taxFreeContribution,
    input.maritalStatus,
    input.churchTaxLiable,
    input.federalState
  );
}

/**
 * Berechnet Sozialversicherungsersparnis durch bAV
 */
export function calculateBAVSocialSecuritySaving(
  input: UserInput,
  contributionAmount: number
): number {
  const limits = calculateBAVLimits(input);
  
  // Nur bis zur SV-freien Grenze
  const svFreeContribution = Math.min(contributionAmount, limits.effectiveSocialSecurityFreeLimit);
  
  // Prüfe ob unter BBG (sonst keine SV-Ersparnis)
  if (input.grossAnnualIncome >= TAX_CONSTANTS_2025.bbgRenteWest) {
    return 0;
  }
  
  return calculateSocialSecuritySaving(
    input.grossAnnualIncome,
    svFreeContribution,
    input.children.length > 0
  );
}

// ============================================
// Hauptberechnung
// ============================================

export function calculateBAV(input: UserInput): BAVResult {
  const eligibility = checkBAVEligibility(input);
  
  if (!eligibility.eligible) {
    return {
      eligible: false,
      eligibilityReason: eligibility.reason,
      taxFreeLimit: BAV_CONSTANTS.taxFreeLimit,
      socialSecurityFreeLimit: BAV_CONSTANTS.socialSecurityFreeLimit,
      currentContribution: 0,
      employerContribution: 0,
      optimalContribution: 0,
      taxSaving: 0,
      socialSecuritySaving: 0,
      employerSubsidy: 0,
      totalBenefit: 0,
      unusedBenefit: 0,
    };
  }
  
  const limits = calculateBAVLimits(input);
  const currentContribution = input.existingProvision.bavMonthlyContribution * 12;
  const existingEmployerContribution = input.existingProvision.bavEmployerContribution * 12;
  
  // Optimaler Beitrag: SV-freie Grenze nutzen (4% BBG)
  // da hier der höchste Gesamtvorteil (Steuer + SV)
  const optimalContribution = limits.socialSecurityFreeLimit;
  
  // Berechne Vorteile für optimalen Beitrag
  const taxSaving = calculateBAVTaxSaving(input, optimalContribution);
  const socialSecuritySaving = calculateBAVSocialSecuritySaving(input, optimalContribution);
  const employerSubsidy = calculateEmployerSubsidy(
    optimalContribution,
    input.employerBAVSubsidyPercent
  );
  
  const totalBenefit = taxSaving + socialSecuritySaving + employerSubsidy;
  
  // Aktuelle Vorteile
  const currentTaxSaving = calculateBAVTaxSaving(input, currentContribution);
  const currentSVSaving = calculateBAVSocialSecuritySaving(input, currentContribution);
  const currentTotalBenefit = currentTaxSaving + currentSVSaving + existingEmployerContribution;
  
  const unusedBenefit = Math.max(0, totalBenefit - currentTotalBenefit);
  
  return {
    eligible: true,
    eligibilityReason: eligibility.reason,
    taxFreeLimit: limits.taxFreeLimit,
    socialSecurityFreeLimit: limits.socialSecurityFreeLimit,
    currentContribution,
    employerContribution: existingEmployerContribution,
    optimalContribution,
    taxSaving,
    socialSecuritySaving,
    employerSubsidy,
    totalBenefit,
    unusedBenefit,
  };
}
