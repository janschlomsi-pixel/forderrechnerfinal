/**
 * Förder-Scanner Datenmodell für Nutzereingaben
 * Vollständig typisiert für deutschen Förderkontext
 */

export type MaritalStatus = 'single' | 'married' | 'divorced' | 'widowed';
export type TaxClass = 1 | 2 | 3 | 4 | 5 | 6;
export type EmploymentType = 'employee' | 'self_employed' | 'civil_servant' | 'unemployed';
export type HealthInsuranceType = 'gkv' | 'pkv';
export type PensionScheme = 'drv' | 'versorgungswerk' | 'pension' | 'none';

export interface Child {
  birthYear: number;
  receivesKindergeld: boolean;
}

export interface ExistingProvision {
  riesterMonthlyContribution: number;
  riesterAccumulatedCapital: number;
  ruerupMonthlyContribution: number;
  ruerupAccumulatedCapital: number;
  bavMonthlyContribution: number;
  bavEmployerContribution: number;
  hasPflegeBahr: boolean;
  pflegeBahrMonthlyPremium: number;

  // VL & Sparzulagen
  arbeitgeberZahltVL: boolean;
  vlBetragMonatlich: number;
  vlAnlageform: 'fonds' | 'bausparen' | 'keine';

  // Bausparen / Wohnungsbauprämie
  hatBausparvertrag: boolean;
  bausparSparleistungJaehrlich: number;

  // Wohn-Riester
  nutztWohnRiester: boolean;
  wohnRiesterKaufpreis: number;
}

export interface ImmobilienDaten {
  // Allgemein
  hatImmobilie: boolean;
  immobilieGeplant: boolean;
  immobilieSelbstgenutzt: boolean;
  immobilieAlterJahre: number;
  kaufpreis: number;

  // Sanierung / Modernisierung
  sanierungGeplant: boolean;
  sanierungsKosten: number;
  heizungstausch: boolean;
  barrierereduzierung: boolean;

  // §35a Ausgaben
  haushaltsnaheAusgaben: number;
  handwerkerAusgaben: number;

  // KfW/BEG Programmfinder
  kfwZiele: Array<'kauf' | 'neubau' | 'sanierung' | 'heizung' | 'barrierefrei'>;
  energieeffizienz: 'eh40' | 'eh55' | 'eh70' | 'eh85' | 'keine_angabe';
}

export interface UserInput {
  // Personendaten
  birthYear: number;
  retirementAge: number;
  maritalStatus: MaritalStatus;
  taxClass: TaxClass;
  federalState: string;
  churchTaxLiable: boolean;

  // Einkommen
  grossAnnualIncome: number;
  partnerGrossAnnualIncome: number;
  taxableIncomeOverride?: number; // Optional: Direkte Eingabe des zvE

  // Beruf
  employmentType: EmploymentType;
  pensionScheme: PensionScheme;
  hasEmployer: boolean;
  employerOffersBAV: boolean;
  employerBAVSubsidyPercent: number; // Typisch 15% gesetzlich, oft mehr

  // Kinder
  children: Child[];

  // Krankenversicherung
  healthInsuranceType: HealthInsuranceType;
  healthInsuranceMonthlyPremium: number; // Relevant für PKV
  healthInsuranceBasicPremium: number; // Basisabsicherung für Steuer

  // Bestehende Vorsorge
  existingProvision: ExistingProvision;

  // Immobilien
  immobilien: ImmobilienDaten;

  // Sparfähigkeit
  monthlySavingsCapacity: number;
  maxMonthlySavingsCapacity: number;

  // Annahmen
  expectedReturnPercent: number; // Default 6%
}

export const DEFAULT_USER_INPUT: UserInput = {
  birthYear: 2000,
  retirementAge: 67,
  maritalStatus: 'single',
  taxClass: 1,
  federalState: 'Bayern',
  churchTaxLiable: false,

  grossAnnualIncome: 60000,
  partnerGrossAnnualIncome: 0,

  employmentType: 'employee',
  pensionScheme: 'drv',
  hasEmployer: true,
  employerOffersBAV: true,
  employerBAVSubsidyPercent: 15,

  children: [],

  healthInsuranceType: 'gkv',
  healthInsuranceMonthlyPremium: 0,
  healthInsuranceBasicPremium: 0,

  existingProvision: {
    riesterMonthlyContribution: 0,
    riesterAccumulatedCapital: 0,
    ruerupMonthlyContribution: 0,
    ruerupAccumulatedCapital: 0,
    bavMonthlyContribution: 0,
    bavEmployerContribution: 0,
    hasPflegeBahr: false,
    pflegeBahrMonthlyPremium: 0,
    // VL
    arbeitgeberZahltVL: false,
    vlBetragMonatlich: 0,
    vlAnlageform: 'keine',
    // Bausparen
    hatBausparvertrag: false,
    bausparSparleistungJaehrlich: 0,
    // Wohn-Riester
    nutztWohnRiester: false,
    wohnRiesterKaufpreis: 0,
  },

  immobilien: {
    hatImmobilie: false,
    immobilieGeplant: false,
    immobilieSelbstgenutzt: false,
    immobilieAlterJahre: 0,
    kaufpreis: 0,
    sanierungGeplant: false,
    sanierungsKosten: 0,
    heizungstausch: false,
    barrierereduzierung: false,
    haushaltsnaheAusgaben: 0,
    handwerkerAusgaben: 0,
    kfwZiele: [],
    energieeffizienz: 'keine_angabe',
  },

  monthlySavingsCapacity: 300,
  maxMonthlySavingsCapacity: 500,

  expectedReturnPercent: 7.5,
};

export const FEDERAL_STATES = [
  'Baden-Württemberg',
  'Bayern',
  'Berlin',
  'Brandenburg',
  'Bremen',
  'Hamburg',
  'Hessen',
  'Mecklenburg-Vorpommern',
  'Niedersachsen',
  'Nordrhein-Westfalen',
  'Rheinland-Pfalz',
  'Saarland',
  'Sachsen',
  'Sachsen-Anhalt',
  'Schleswig-Holstein',
  'Thüringen',
] as const;
