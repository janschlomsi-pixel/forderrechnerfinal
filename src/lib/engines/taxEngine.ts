/**
 * Steuer-Engine für Deutschland 2025
 * Implementiert Einkommensteuer-Tarif, Soli, Kirchensteuer
 * 
 * Formeln basieren auf § 32a EStG 2025
 */

import type { UserInput, MaritalStatus } from '../types/userInput';

// ============================================
// Konstanten 2025
// ============================================

export const TAX_CONSTANTS_2025 = {
  // Grundfreibetrag
  basicAllowance: 12096,
  basicAllowanceMarried: 24192,
  
  // Einkommensteuer-Zonen
  zone1End: 12096,
  zone2End: 17443,
  zone3End: 68480,
  zone4End: 277825,
  
  // Tarifformeln Zone 2 (linear-progressiv)
  zone2Factor1: 932.30,
  zone2Factor2: 1400,
  
  // Tarifformeln Zone 3 (linear-progressiv)
  zone3Factor1: 176.64,
  zone3Factor2: 2397,
  zone3Constant: 1015.13,
  
  // Spitzensteuersätze
  zone4Rate: 0.42,
  zone4Constant: 10911.92,
  zone5Rate: 0.45,
  zone5Constant: 19246.67,
  
  // Solidaritätszuschlag
  soliRate: 0.055,
  soliFreeLimit: 18130,
  soliFreeLimitMarried: 36260,
  soliMitigationFactor: 0.119,
  
  // Kirchensteuer nach Bundesland
  churchTaxRateBaWueBayern: 0.08,
  churchTaxRateOther: 0.09,
  
  // Beitragsbemessungsgrenzen
  bbgRenteWest: 96600,
  bbgRenteOst: 96600, // 2025 angeglichen
  bbgKrankenversicherung: 66150,
  
  // Sozialversicherungssätze (AN-Anteil)
  rvRate: 0.093, // Rentenversicherung
  avRate: 0.013, // Arbeitslosenversicherung
  kvRate: 0.073, // Krankenversicherung (durchschnittlich mit Zusatzbeitrag)
  pvRate: 0.02025, // Pflegeversicherung (kinderlos ab 23)
  pvRateWithChildren: 0.01525, // mit Kindern
  pvRateChildlessUnder23: 0.01525,
  
  // Werbungskostenpauschale
  employeeAllowance: 1230,
  
  // Sonderausgaben-Pauschbetrag
  specialExpensesFlatRate: 36,
  specialExpensesFlatRateMarried: 72,
  
  // Altersvorsorge-Höchstbetrag
  pensionMaxDeduction: 29344, // 2025
  pensionMaxDeductionMarried: 58688,
  
  // Riester
  riesterMaxDeduction: 2100,
  riesterBasicAllowance: 175,
  riesterChildAllowanceBefore2008: 185,
  riesterChildAllowanceAfter2008: 300,
  riesterMinOwnContributionPercent: 0.04, // 4% des Vorjahresbruttos
  riesterMinOwnContributionAbsolute: 60, // Sockelbetrag
  
  // bAV
  bavTaxFreePercent: 0.08, // 8% der BBG
  bavSocialSecurityFreePercent: 0.04, // 4% der BBG
  bavMinEmployerSubsidy: 0.15, // 15% gesetzlich seit 2022
};

// ============================================
// Hilfsfunktionen
// ============================================

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

// ============================================
// Einkommensteuer-Berechnung
// ============================================

/**
 * Berechnet Einkommensteuer für Alleinstehende nach § 32a EStG 2025
 */
export function calculateIncomeTaxSingle(zvE: number): number {
  const x = Math.floor(Math.max(0, zvE));
  const c = TAX_CONSTANTS_2025;
  
  if (x <= c.zone1End) {
    return 0;
  }
  
  if (x <= c.zone2End) {
    const y = (x - c.zone1End) / 10000;
    return Math.floor((c.zone2Factor1 * y + c.zone2Factor2) * y);
  }
  
  if (x <= c.zone3End) {
    const z = (x - c.zone2End) / 10000;
    return Math.floor((c.zone3Factor1 * z + c.zone3Factor2) * z + c.zone3Constant);
  }
  
  if (x <= c.zone4End) {
    return Math.floor(c.zone4Rate * x - c.zone4Constant);
  }
  
  return Math.floor(c.zone5Rate * x - c.zone5Constant);
}

/**
 * Berechnet Einkommensteuer mit Splitting für Verheiratete
 */
export function calculateIncomeTax(zvE: number, maritalStatus: MaritalStatus): number {
  if (maritalStatus === 'married') {
    const halfZvE = Math.max(0, zvE) / 2;
    return calculateIncomeTaxSingle(halfZvE) * 2;
  }
  return calculateIncomeTaxSingle(zvE);
}

/**
 * Berechnet Solidaritätszuschlag
 */
export function calculateSolidarityTax(incomeTax: number, maritalStatus: MaritalStatus): number {
  const c = TAX_CONSTANTS_2025;
  const freeLimit = maritalStatus === 'married' ? c.soliFreeLimitMarried : c.soliFreeLimit;
  
  if (incomeTax <= freeLimit) {
    return 0;
  }
  
  const fullSoli = incomeTax * c.soliRate;
  const mitigation = (incomeTax - freeLimit) * c.soliMitigationFactor;
  
  return Math.max(0, Math.min(fullSoli, mitigation));
}

/**
 * Ermittelt Kirchensteuersatz nach Bundesland
 */
export function getChurchTaxRate(federalState: string): number {
  const c = TAX_CONSTANTS_2025;
  return (federalState === 'Baden-Württemberg' || federalState === 'Bayern')
    ? c.churchTaxRateBaWueBayern
    : c.churchTaxRateOther;
}

/**
 * Berechnet Kirchensteuer
 */
export function calculateChurchTax(
  incomeTax: number,
  churchTaxLiable: boolean,
  federalState: string
): number {
  if (!churchTaxLiable) return 0;
  return incomeTax * getChurchTaxRate(federalState);
}

/**
 * Berechnet Gesamtsteuer (ESt + Soli + KiSt)
 */
export interface TotalTaxResult {
  incomeTax: number;
  solidarityTax: number;
  churchTax: number;
  totalTax: number;
}

export function calculateTotalTax(
  zvE: number,
  maritalStatus: MaritalStatus,
  churchTaxLiable: boolean,
  federalState: string
): TotalTaxResult {
  const incomeTax = calculateIncomeTax(zvE, maritalStatus);
  const solidarityTax = calculateSolidarityTax(incomeTax, maritalStatus);
  const churchTax = calculateChurchTax(incomeTax, churchTaxLiable, federalState);
  
  return {
    incomeTax,
    solidarityTax,
    churchTax,
    totalTax: incomeTax + solidarityTax + churchTax,
  };
}

/**
 * Berechnet Grenzsteuersatz (marginal rate)
 */
export function calculateMarginalTaxRate(
  zvE: number,
  maritalStatus: MaritalStatus,
  includeChurchTax: boolean = false,
  federalState: string = 'Bayern'
): number {
  const delta = 100;
  const tax1 = calculateTotalTax(zvE, maritalStatus, includeChurchTax, federalState).totalTax;
  const tax2 = calculateTotalTax(zvE + delta, maritalStatus, includeChurchTax, federalState).totalTax;
  
  return clamp((tax2 - tax1) / delta, 0, 0.55);
}

/**
 * Berechnet Durchschnittssteuersatz (effective rate)
 */
export function calculateEffectiveTaxRate(
  zvE: number,
  maritalStatus: MaritalStatus,
  includeChurchTax: boolean = false,
  federalState: string = 'Bayern'
): number {
  if (zvE <= 0) return 0;
  const totalTax = calculateTotalTax(zvE, maritalStatus, includeChurchTax, federalState).totalTax;
  return totalTax / zvE;
}

// ============================================
// Zu versteuerndes Einkommen schätzen
// ============================================

export interface EstimatedTaxableIncomeResult {
  grossIncome: number;
  employeeAllowance: number;
  socialSecurityDeductions: number;
  pensionDeductions: number;
  healthInsuranceDeductions: number;
  specialExpenses: number;
  childAllowances: number;
  estimatedTaxableIncome: number;
}

/**
 * Schätzt zu versteuerndes Einkommen aus Bruttoeinkommen
 */
export function estimateTaxableIncome(input: UserInput): EstimatedTaxableIncomeResult {
  const c = TAX_CONSTANTS_2025;
  const gross = Math.max(0, input.grossAnnualIncome);
  
  // Werbungskostenpauschale für Angestellte
  const employeeAllowance = input.employmentType === 'employee' ? c.employeeAllowance : 0;
  
  // Sozialversicherungsbeiträge (AN-Anteil)
  let socialSecurityDeductions = 0;
  
  if (input.employmentType === 'employee') {
    const cappedGrossRV = Math.min(gross, c.bbgRenteWest);
    const cappedGrossKV = Math.min(gross, c.bbgKrankenversicherung);
    
    // Rentenversicherung
    if (input.pensionScheme === 'drv') {
      socialSecurityDeductions += cappedGrossRV * c.rvRate;
    }
    
    // Arbeitslosenversicherung
    socialSecurityDeductions += cappedGrossRV * c.avRate;
    
    // Kranken- und Pflegeversicherung
    if (input.healthInsuranceType === 'gkv') {
      socialSecurityDeductions += cappedGrossKV * c.kvRate;
      const pvRate = input.children.length > 0 ? c.pvRateWithChildren : c.pvRate;
      socialSecurityDeductions += cappedGrossKV * pvRate;
    }
  }
  
  // Altersvorsorgeaufwendungen (für Rürup/Basisrente zusätzlich)
  let pensionDeductions = 0;
  const existingRuerup = input.existingProvision.ruerupMonthlyContribution * 12;
  pensionDeductions += existingRuerup;
  
  // Krankenversicherungsbeiträge (Basisabsicherung) als Sonderausgaben
  let healthInsuranceDeductions = 0;
  if (input.healthInsuranceType === 'pkv') {
    healthInsuranceDeductions = input.healthInsuranceBasicPremium * 12;
  }
  
  // Sonderausgaben-Pauschbetrag
  const specialExpenses = input.maritalStatus === 'married' 
    ? c.specialExpensesFlatRateMarried 
    : c.specialExpensesFlatRate;
  
  // Kinderfreibeträge (vereinfacht - in Realität Günstigerprüfung mit Kindergeld)
  const childAllowancePerChild = 6672; // 2025: Kinderfreibetrag + BEA-Freibetrag
  const childAllowances = input.children.filter(c => c.receivesKindergeld).length 
    * childAllowancePerChild 
    * (input.maritalStatus === 'single' ? 0.5 : 1);
  
  // Alleinerziehenden-Entlastungsbetrag
  let singleParentAllowance = 0;
  if (input.maritalStatus === 'single' && input.children.length > 0) {
    singleParentAllowance = 4260 + Math.max(0, input.children.length - 1) * 240;
  }
  
  const estimatedTaxableIncome = Math.max(
    0,
    gross
      - employeeAllowance
      - socialSecurityDeductions
      - pensionDeductions
      - healthInsuranceDeductions
      - specialExpenses
      - childAllowances
      - singleParentAllowance
  );
  
  return {
    grossIncome: gross,
    employeeAllowance,
    socialSecurityDeductions: round2(socialSecurityDeductions),
    pensionDeductions: round2(pensionDeductions),
    healthInsuranceDeductions: round2(healthInsuranceDeductions),
    specialExpenses,
    childAllowances: round2(childAllowances),
    estimatedTaxableIncome: round2(estimatedTaxableIncome),
  };
}

/**
 * Berechnet Steuerersparnis durch Abzug
 */
export function calculateTaxSaving(
  currentZvE: number,
  deductionAmount: number,
  maritalStatus: MaritalStatus,
  churchTaxLiable: boolean,
  federalState: string
): number {
  const taxBefore = calculateTotalTax(currentZvE, maritalStatus, churchTaxLiable, federalState).totalTax;
  const newZvE = Math.max(0, currentZvE - deductionAmount);
  const taxAfter = calculateTotalTax(newZvE, maritalStatus, churchTaxLiable, federalState).totalTax;
  
  return Math.max(0, taxBefore - taxAfter);
}

/**
 * Berechnet Sozialversicherungsersparnis (für bAV)
 */
export function calculateSocialSecuritySaving(
  grossIncome: number,
  contributionAmount: number,
  hasChildren: boolean
): number {
  const c = TAX_CONSTANTS_2025;
  
  // Begrenzung auf BBG
  const effectiveContribution = Math.min(
    contributionAmount,
    c.bbgRenteWest * c.bavSocialSecurityFreePercent
  );
  
  // Nur wenn unter BBG
  if (grossIncome >= c.bbgRenteWest) {
    return 0;
  }
  
  const effectiveGrossReduction = Math.min(effectiveContribution, c.bbgRenteWest - grossIncome);
  
  // Berechne SV-Ersparnis
  const rvSaving = effectiveGrossReduction * c.rvRate;
  const avSaving = effectiveGrossReduction * c.avRate;
  const kvSaving = effectiveGrossReduction * c.kvRate;
  const pvRate = hasChildren ? c.pvRateWithChildren : c.pvRate;
  const pvSaving = effectiveGrossReduction * pvRate;
  
  return round2(rvSaving + avSaving + kvSaving + pvSaving);
}

/**
 * Vollständige Steueranalyse für einen Nutzer
 */
export interface TaxAnalysis {
  grossIncome: number;
  estimatedTaxableIncome: number;
  actualTaxableIncome: number;
  incomeTax: number;
  solidarityTax: number;
  churchTax: number;
  totalTax: number;
  marginalTaxRate: number;
  effectiveTaxRate: number;
  netIncome: number;
}

export function analyzeTax(input: UserInput): TaxAnalysis {
  const estimated = estimateTaxableIncome(input);
  const zvE = input.taxableIncomeOverride ?? estimated.estimatedTaxableIncome;
  
  const taxResult = calculateTotalTax(
    zvE,
    input.maritalStatus,
    input.churchTaxLiable,
    input.federalState
  );
  
  const marginalRate = calculateMarginalTaxRate(
    zvE,
    input.maritalStatus,
    input.churchTaxLiable,
    input.federalState
  );
  
  const effectiveRate = calculateEffectiveTaxRate(
    zvE,
    input.maritalStatus,
    input.churchTaxLiable,
    input.federalState
  );
  
  // Vereinfachte Netto-Berechnung
  const socialSecurityRate = input.employmentType === 'employee' ? 0.20 : 0;
  const socialSecurity = input.grossAnnualIncome * socialSecurityRate;
  const netIncome = input.grossAnnualIncome - taxResult.totalTax - socialSecurity;
  
  return {
    grossIncome: input.grossAnnualIncome,
    estimatedTaxableIncome: estimated.estimatedTaxableIncome,
    actualTaxableIncome: zvE,
    incomeTax: taxResult.incomeTax,
    solidarityTax: taxResult.solidarityTax,
    churchTax: taxResult.churchTax,
    totalTax: taxResult.totalTax,
    marginalTaxRate: round2(marginalRate * 100),
    effectiveTaxRate: round2(effectiveRate * 100),
    netIncome: round2(netIncome),
  };
}
