/**
 * Pflege-Bahr Engine
 * Berechnet staatliche Förderung für Pflegezusatzversicherung
 * 
 * Rechtliche Grundlage: § 127 SGB XI
 */

import type { UserInput } from '../types/userInput';
import type { PflegeBahrResult } from '../types/results';

// ============================================
// Konstanten
// ============================================

const PFLEGE_BAHR_CONSTANTS = {
  // Staatliche Zulage
  monthlySubsidy: 5,
  annualSubsidy: 60,
  
  // Mindestbeitrag für Förderung
  minMonthlyPremium: 10,
  
  // Mindestleistung je Pflegegrad (pro Monat)
  minBenefitPflegegrad1: 60,
  minBenefitPflegegrad2: 120,
  minBenefitPflegegrad3: 180,
  minBenefitPflegegrad4: 240,
  minBenefitPflegegrad5: 600,
};

// ============================================
// Anspruchsprüfung
// ============================================

export interface PflegeBahrEligibility {
  eligible: boolean;
  reason: string;
}

/**
 * Prüft Pflege-Bahr-Berechtigung
 * Berechtigt sind alle Personen, die:
 * - In der sozialen oder privaten Pflegeversicherung versichert sind
 * - Keine Pflegebedürftigkeit vorliegt
 */
export function checkPflegeBahrEligibility(_input: UserInput): PflegeBahrEligibility {
  // Grundsätzlich für alle Versicherten verfügbar
  // In der Realität würde man Gesundheitsprüfung berücksichtigen
  
  return {
    eligible: true,
    reason: 'Als Versicherter der Pflegeversicherung haben Sie Anspruch auf Pflege-Bahr-Förderung',
  };
}

// ============================================
// Hauptberechnung
// ============================================

export function calculatePflegeBahr(input: UserInput): PflegeBahrResult {
  const eligibility = checkPflegeBahrEligibility(input);
  
  const currentlyUsed = input.existingProvision.hasPflegeBahr;
  const currentPremium = input.existingProvision.pflegeBahrMonthlyPremium;
  
  // Prüfe ob Mindestbeitrag erfüllt
  const meetsMinimum = currentPremium >= PFLEGE_BAHR_CONSTANTS.minMonthlyPremium;
  
  return {
    eligible: eligibility.eligible,
    eligibilityReason: eligibility.reason,
    monthlySubsidy: PFLEGE_BAHR_CONSTANTS.monthlySubsidy,
    annualSubsidy: PFLEGE_BAHR_CONSTANTS.annualSubsidy,
    currentlyUsed: currentlyUsed && meetsMinimum,
    unusedSubsidy: (!currentlyUsed || !meetsMinimum) 
      ? PFLEGE_BAHR_CONSTANTS.annualSubsidy 
      : 0,
    minMonthlyPremium: PFLEGE_BAHR_CONSTANTS.minMonthlyPremium,
  };
}
