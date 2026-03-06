/**
 * Zentrale Konfigurationsdatei für alle Fördergrenzwerte 2025
 * Jährlich zu aktualisieren
 */

export const CONFIG_YEAR = 2025;

// ============================================
// Beitragsbemessungsgrenzen 2025
// ============================================

export const BBG_2025 = {
  renteWest: 96600,
  renteOst: 96600, // 2025 angeglichen
  krankenversicherung: 66150,
  arbeitslosenversicherung: 96600,
};

// ============================================
// Sozialversicherungssätze 2025 (AN-Anteil)
// ============================================

export const SV_RATES_2025 = {
  rente: 0.093,
  arbeitslos: 0.013,
  kranken: 0.073, // inkl. durchschnittl. Zusatzbeitrag
  pflegeOhneKinder: 0.02025,
  pflegeMitKindern: 0.01525,
  pflegeKinderlosUnter23: 0.01525,
};

// ============================================
// Einkommensteuer 2025
// ============================================

export const EST_2025 = {
  grundfreibetrag: 12096,
  grundfreibetragVerheiratet: 24192,
  zone1End: 12096,
  zone2End: 17443,
  zone3End: 68480,
  zone4End: 277825,
  zone2Factor1: 932.30,
  zone2Factor2: 1400,
  zone3Factor1: 176.64,
  zone3Factor2: 2397,
  zone3Constant: 1015.13,
  zone4Rate: 0.42,
  zone4Constant: 10911.92,
  zone5Rate: 0.45,
  zone5Constant: 19246.67,
  soliRate: 0.055,
  soliFreeLimit: 18130,
  soliFreeLimitVerheiratet: 36260,
  kirchensteuerBayernBaWue: 0.08,
  kirchensteuerAndere: 0.09,
};

// ============================================
// Riester-Förderung 2025
// ============================================

export const RIESTER_2025 = {
  grundzulage: 175,
  kinderzulageVor2008: 185,
  kinderzulageAb2008: 300,
  berufseinsteigerBonus: 200,
  berufseinsteigerMaxAlter: 25,
  maxSonderausgaben: 2100,
  minEigenbeitragProzent: 0.04, // 4% des Vorjahresbruttos
  sockelbeitrag: 60,
};

// ============================================
// Rürup/Basisrente 2025
// ============================================

export const RUERUP_2025 = {
  maxAbsetzbarLedig: 29344,
  maxAbsetzbarVerheiratet: 58688,
  absetzbarProzent: 1.0, // 100% seit 2023
  minVertragslaufzeit: 12,
  minRentenalter: 62,
};

// ============================================
// bAV 2025
// ============================================

export const BAV_2025 = {
  steuerfreiProzentBBG: 0.08, // 8% der BBG
  svFreiProzentBBG: 0.04, // 4% der BBG
  get steuerfreiGrenze() { return BBG_2025.renteWest * this.steuerfreiProzentBBG; }, // 7.728€
  get svFreiGrenze() { return BBG_2025.renteWest * this.svFreiProzentBBG; }, // 3.864€
  minAGZuschussProzent: 0.15, // 15% seit 2022

  // §100 EStG Geringverdiener-Förderbetrag
  geringverdienerMaxBrutto: 2575 * 12, // 30.900€/Jahr (2.575€/Monat)
  geringverdienerFoerderProzent: 0.30, // 30% des AG-Beitrags
  geringverdienerMinAGBeitrag: 240, // 240€/Jahr
  geringverdienerMaxAGBeitrag: 960, // 960€/Jahr
  geringverdienerMaxFoerderung: 288, // 30% von 960€
};

// ============================================
// Pflege-Bahr 2025
// ============================================

export const PFLEGE_BAHR_2025 = {
  monatlicheZulage: 5,
  jaehrlicheZulage: 60,
  mindestbeitrag: 10, // €/Monat
};

// ============================================
// VL & Arbeitnehmersparzulage 2025
// ============================================

export const VL_2025 = {
  // Arbeitnehmersparzulage für Aktienfonds
  fondsMaxFoerderVL: 400, // max. förderfähige VL/Jahr
  fondsFoerderProzent: 0.20, // 20%
  fondsMaxZulage: 80, // 20% von 400€
  fondsEinkommensgrenzeLedig: 40000,
  fondsEinkommensgrenzeVerheiratet: 80000,

  // Arbeitnehmersparzulage für Bausparen
  bausparenMaxFoerderVL: 470, // max. förderfähige VL/Jahr
  bausparenFoerderProzent: 0.09, // 9%
  bausparenMaxZulage: 43, // 9% von 470€ (aufgerundet)
  bausparenEinkommensgrenzeLedig: 40000,
  bausparenEinkommensgrenzeVerheiratet: 80000,

  // Max. VL vom Arbeitgeber (typisch)
  typischMaxAGBeitrag: 40, // €/Monat
};

// ============================================
// Wohnungsbauprämie 2025
// ============================================

export const WOHNUNGSBAU_PRAEMIE_2025 = {
  praemieProzent: 0.10, // 10%
  maxSparleistungLedig: 700,
  maxSparleistungVerheiratet: 1400,
  maxPraemieLedig: 70, // 10% von 700€
  maxPraemieVerheiratet: 140, // 10% von 1.400€
  einkommensgrenzeLedig: 35000,
  einkommensgrenzeVerheiratet: 70000,
};

// ============================================
// Wohn-Riester 2025
// ============================================

export const WOHN_RIESTER_2025 = {
  // Gleiche Zulagen wie normale Riester
  ...RIESTER_2025,
  // Wohnförderkonto-Verzinsung
  wohnfoerderkontoZins: 0.02, // 2% fiktive Verzinsung
  // Verwendungszweck
  minSelbstnutzung: 20, // Jahre
};

// ============================================
// KfW/BEG Förderprogramme 2025
// ============================================

export const KFW_BEG_2025 = {
  // KfW 124 - Wohneigentumsprogramm
  kfw124MaxKredit: 100000,
  kfw124Zinsvorteil: 0.01, // ca. 1% unter Markt

  // KfW 261 - Klimafreundlicher Neubau
  kfw261MaxKreditEH40: 150000,
  kfw261MaxKreditEH40NH: 150000,

  // KfW 297 - Klimafreundlicher Neubau Wohngebäude
  kfw297MaxKredit: 150000,

  // BEG Einzelmaßnahmen
  begEMMaxFoerderkosten: 30000,
  begEMMaxZuschussProzent: 0.70, // bis 70% mit allen Boni

  // KfW 159 - Altersgerecht Umbauen
  kfw159MaxKredit: 50000,

  // KfW 455-B - Barrierereduzierung Zuschuss
  kfw455BMaxZuschussEinzel: 2500,
  kfw455BMaxZuschussStandard: 6250,

  // KfW 458 - Heizungsförderung
  kfw458MaxFoerderkosten: 30000,
  kfw458GrundfoerderProzent: 0.30,
  kfw458MaxZuschuss: 23500, // mit allen Boni
};

// ============================================
// §35a EStG - Haushaltsnahe Dienstleistungen
// ============================================

export const PARA_35A_2025 = {
  // Haushaltsnahe Beschäftigungsverhältnisse (Minijob)
  minijobMaxAbzug: 510, // 20% von max. 2.550€
  minijobProzent: 0.20,

  // Haushaltsnahe Dienstleistungen
  dienstleistungenMaxKosten: 20000,
  dienstleistungenProzent: 0.20,
  dienstleistungenMaxAbzug: 4000, // 20% von 20.000€

  // Handwerkerleistungen
  handwerkerMaxKosten: 6000,
  handwerkerProzent: 0.20,
  handwerkerMaxAbzug: 1200, // 20% von 6.000€

  // Gesamt max
  maxAbzugGesamt: 5710, // 510 + 4.000 + 1.200
};

// ============================================
// §35c EStG - Energetische Sanierung
// ============================================

export const PARA_35C_2025 = {
  maxFoerderkosten: 200000,
  foerderProzentGesamt: 0.20, // 20% über 3 Jahre
  maxFoerderung: 40000, // 20% von 200.000€
  verteilung: [0.07, 0.07, 0.06], // 7% + 7% + 6% über 3 Jahre
  maxProJahr: [14000, 14000, 12000],
  minGebaeudealter: 10, // mindestens 10 Jahre alt
  minSelbstnutzung: 'selbstgenutzt',

  // Förderfähige Maßnahmen
  massnahmen: [
    'waermedaemmung_waende',
    'waermedaemmung_dach',
    'waermedaemmung_geschossdecken',
    'fenster_aussentuer',
    'lueftungsanlage',
    'heizungsanlage',
    'digitale_optimierung',
    'energieberatung',
  ],
};

// ============================================
// Sonderausgaben Vorsorgeaufwendungen 2025
// ============================================

export const VORSORGE_SONDERAUSGABEN_2025 = {
  altersvorsorgeMax: RUERUP_2025.maxAbsetzbarLedig,
  altersvorsorgeMaxVerheiratet: RUERUP_2025.maxAbsetzbarVerheiratet,

  // Sonstige Vorsorgeaufwendungen
  sonstigeMaxAngestellt: 1900,
  sonstigeMaxSelbstaendig: 2800,

  // Basis-KV/PV unbegrenzt absetzbar
};

// ============================================
// Kinderfreibeträge 2025
// ============================================

export const KINDER_2025 = {
  kinderfreibetrag: 3306, // pro Elternteil
  beaFreibetrag: 1464, // Betreuung, Erziehung, Ausbildung
  gesamt: 6672, // für beide Eltern zusammen (6.612 + 2.928 / 2)
  kindergeldMonatlich: 255,
  kindergeldJaehrlich: 3060,

  // Alleinerziehenden-Entlastungsbetrag
  alleinerziehendGrundbetrag: 4260,
  alleinerziehendProWeiteresKind: 240,
};

// ============================================
// Export-Helfer
// ============================================

export function getConfig() {
  return {
    year: CONFIG_YEAR,
    bbg: BBG_2025,
    svRates: SV_RATES_2025,
    est: EST_2025,
    riester: RIESTER_2025,
    ruerup: RUERUP_2025,
    bav: BAV_2025,
    pflegeBahr: PFLEGE_BAHR_2025,
    vl: VL_2025,
    wohnungsbau: WOHNUNGSBAU_PRAEMIE_2025,
    wohnRiester: WOHN_RIESTER_2025,
    kfwBeg: KFW_BEG_2025,
    para35a: PARA_35A_2025,
    para35c: PARA_35C_2025,
    vorsorge: VORSORGE_SONDERAUSGABEN_2025,
    kinder: KINDER_2025,
  };
}
