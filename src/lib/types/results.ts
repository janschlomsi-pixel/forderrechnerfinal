/**
 * Ergebnis-Typen für Förder-Scanner
 */

export interface SubsidyDetail {
  id: string;
  name: string;
  category: 'riester' | 'ruerup' | 'bav' | 'pflege' | 'steuer' | 'vl' | 'wohnen' | 'kfw';
  eligible: boolean;
  eligibilityReason?: string;
  maxAnnualSubsidy: number;
  currentlyUsedSubsidy: number;
  unusedSubsidy: number;
  optimizedSubsidy: number;
  requiredContribution: number;
  currentContribution: number;
  optimizedContribution: number;
  description: string;
  recommendation?: string;
}

export interface RiesterResult {
  eligible: boolean;
  eligibilityReason: string;

  // Zulagen
  basicAllowance: number; // Grundzulage 175€
  childAllowances: number; // Kinderzulagen
  totalAllowances: number;

  // Beiträge
  minOwnContribution: number; // Mindesteigenbeitrag
  maxDeductibleContribution: number; // Max 2.100€
  optimalContribution: number;
  currentContribution: number;

  // Steuereffekt
  taxDeduction: number;
  allowancesBetter: boolean; // Günstigerprüfung
  effectiveBenefit: number;

  // Verlust
  unusedAllowances: number;
  unusedTaxBenefit: number;
  totalUnusedBenefit: number;
}

export interface RuerupResult {
  eligible: boolean;
  eligibilityReason: string;

  maxDeductibleContribution: number; // 2025: 29.344€ ledig
  currentContribution: number;
  optimalContribution: number;

  taxSaving: number;
  effectiveTaxRate: number;

  unusedTaxBenefit: number;
}

export interface BAVResult {
  eligible: boolean;
  eligibilityReason: string;

  // Grenzen 2025
  taxFreeLimit: number; // 8% BBG = 7.728€
  socialSecurityFreeLimit: number; // 4% BBG = 3.864€

  currentContribution: number;
  employerContribution: number;
  optimalContribution: number;

  taxSaving: number;
  socialSecuritySaving: number;
  employerSubsidy: number;

  totalBenefit: number;
  unusedBenefit: number;
}

export interface PflegeBahrResult {
  eligible: boolean;
  eligibilityReason: string;

  monthlySubsidy: number; // 5€/Monat = 60€/Jahr
  annualSubsidy: number;

  currentlyUsed: boolean;
  unusedSubsidy: number;

  minMonthlyPremium: number; // 10€
}

export interface TaxBenefitsResult {
  // Sonderausgaben Altersvorsorge
  pensionContributionsDeductible: number;
  actualPensionDeduction: number;

  // Kranken- und Pflegeversicherung
  healthInsuranceDeductible: number;
  actualHealthDeduction: number;

  // Vorsorgeaufwendungen gesamt
  totalProvisionExpenses: number;
  actualProvisionDeduction: number;

  unusedDeductions: number;
}

export interface LifetimeProjection {
  yearsToRetirement: number;

  // Jährlicher Verlust
  annualLostAllowances: number;
  annualLostTaxBenefits: number;
  annualTotalLoss: number;

  // Kumulierter Verlust bis Rente
  cumulativeLostContributions: number;
  cumulativeLostReturns: number; // Entgangene Rendite
  totalLifetimeLoss: number;

  // Mit optimaler Nutzung
  projectedValueCurrent: number;
  projectedValueOptimized: number;
  additionalRetirementCapital: number;

  // Zeitreihe für Charts
  yearlyProjection: YearlyProjectionPoint[];
}

export interface YearlyProjectionPoint {
  year: number;
  age: number;
  currentScenario: number;
  optimizedScenario: number;
  cumulativeLoss: number;
}

export interface OptimizationRecommendation {
  id: string;
  priority: 'high' | 'medium' | 'low';
  category: 'riester' | 'ruerup' | 'bav' | 'pflege' | 'steuer' | 'vl' | 'wohnen' | 'kfw';
  title: string;
  description: string;
  actionRequired: string;
  monthlyInvestment: number;
  annualBenefit: number;
  lifetimeBenefit: number;
  implementationSteps: string[];
}

export interface ConversionTrigger {
  type: 'high_loss' | 'no_provision' | 'low_utilization' | 'optimization_potential';
  triggered: boolean;
  message: string;
  urgency: 'critical' | 'important' | 'advisory';
  threshold?: number;
  actualValue?: number;
}

export interface ScanResult {
  // Eingabedaten
  inputSummary: {
    age: number;
    yearsToRetirement: number;
    grossIncome: number;
    taxableIncome: number;
    marginalTaxRate: number;
    effectiveTaxRate: number;
  };

  // Einzelne Förderungen
  riester: RiesterResult;
  ruerup: RuerupResult;
  bav: BAVResult;
  pflegeBahr: PflegeBahrResult;
  taxBenefits: TaxBenefitsResult;

  // Erweiterung: VL, Wohnungsbau, KfW, Wohn-Riester
  vlSummary: {
    eligible: boolean;
    gesamtZulageMax: number;
    gesamtZulageAktuell: number;
    gesamtUngenutzt: number;
    empfehlung?: string;
  };
  wohnungsbauSummary: {
    eligible: boolean;
    maxPraemie: number;
    aktuellePraemie: number;
    ungenutztePraemie: number;
  };
  para35aSummary: {
    maxMoeglich: number;
    gesamtAbzug: number;
    ungenutzt: number;
  };
  para35cSummary: {
    eligible: boolean;
    maxProJahr: number;
    ungenutzt: number;
  };
  kfwBeg: {
    passendeProgramme: Array<{
      id: string;
      name: string;
      typ: 'kredit' | 'zuschuss';
      maxBetrag: number;
      maxZuschussProzent?: number;
      beschreibung: string;
      voraussetzungen: string[];
      dokumenteBenoetigt: string[];
      hinweis?: string;
    }>;
    gesamtFoerderpotenzial: number;
    empfehlung?: string;
    disclaimer: string;
  } | null;
  wohnRiester: {
    eligible: boolean;
    gesamtZulagen: number;
    steuerersparnis: number;
    empfehlung?: string;
    vorteileWohnRiester: string[];
    nachteileWohnRiester: string[];
  } | null;

  // Zusammenfassung
  summary: {
    totalMaxSubsidy: number;
    totalUsedSubsidy: number;
    totalUnusedSubsidy: number;
    utilizationPercent: number;
  };

  // Details Tabelle
  subsidyDetails: SubsidyDetail[];

  // Lebenszeitverlust
  lifetimeProjection: LifetimeProjection;

  // Empfehlungen
  recommendations: OptimizationRecommendation[];

  // Conversion Trigger
  conversionTriggers: ConversionTrigger[];

  // Berechnet am
  calculatedAt: Date;
}
