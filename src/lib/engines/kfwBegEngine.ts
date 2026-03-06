/**
 * KfW/BEG Förderprogramm-Finder
 * Identifiziert passende Förderprogramme für Immobilien
 * 
 * Hinweis: Keine Kreditberatung, nur Eligibility-Vorauswahl
 */

import { KFW_BEG_2025 } from '../config/foerderungen2025';

// ============================================
// Typen
// ============================================

export type ImmobilienZiel = 'kauf' | 'neubau' | 'sanierung' | 'heizung' | 'barrierefrei';
export type Objekttyp = 'bestand' | 'neubau';
export type Energieeffizienz = 'eh40' | 'eh55' | 'eh70' | 'eh85' | 'keine_angabe';

export interface KfWBegInput {
  ziel: ImmobilienZiel[];
  objekttyp: Objekttyp;
  energieeffizienz?: Energieeffizienz;
  sanierungsMassnahmen?: string[];
  heizungstausch?: boolean;
  barrierereduzierung?: boolean;
  geschaetzteKosten?: number;
}

export interface FoerderProgramm {
  id: string;
  name: string;
  typ: 'kredit' | 'zuschuss';
  maxBetrag: number;
  maxZuschussProzent?: number;
  beschreibung: string;
  voraussetzungen: string[];
  dokumenteBenoetigt: string[];
  hinweis?: string;
}

export interface KfWBegResult {
  passendeProgramme: FoerderProgramm[];
  gesamtFoerderpotenzial: number;
  empfehlung?: string;
  disclaimer: string;
}

// ============================================
// Förderprogramm-Katalog
// ============================================

const FOERDERPROGRAMME: FoerderProgramm[] = [
  {
    id: 'kfw124',
    name: 'KfW 124 - Wohneigentumsprogramm',
    typ: 'kredit',
    maxBetrag: KFW_BEG_2025.kfw124MaxKredit,
    beschreibung: 'Zinsgünstiger Kredit für Kauf oder Bau selbstgenutzter Immobilie',
    voraussetzungen: [
      'Selbstnutzung der Immobilie',
      'Antragstellung vor Kaufvertrag/Baubeginn',
    ],
    dokumenteBenoetigt: [
      'Kaufvertrag (Entwurf)',
      'Einkommensnachweise',
      'Finanzierungsplan',
    ],
  },
  {
    id: 'kfw261',
    name: 'KfW 261 - Klimafreundlicher Neubau',
    typ: 'kredit',
    maxBetrag: KFW_BEG_2025.kfw261MaxKreditEH40,
    beschreibung: 'Kredit für besonders energieeffiziente Neubauten (EH 40)',
    voraussetzungen: [
      'Neubau oder Ersterwerb',
      'Effizienzhaus 40 Standard',
      'Nachhaltigkeitszertifizierung möglich',
    ],
    dokumenteBenoetigt: [
      'Energieberater-Bestätigung',
      'Bauantrag',
      'Kostenaufstellung',
    ],
  },
  {
    id: 'kfw297',
    name: 'KfW 297 - Klimafreundlicher Neubau Wohngebäude',
    typ: 'kredit',
    maxBetrag: KFW_BEG_2025.kfw297MaxKredit,
    beschreibung: 'Kredit für klimafreundliche Neubauten',
    voraussetzungen: [
      'Neubau Wohngebäude',
      'Klimafreundlich ohne fossile Heizung',
      'EH 40 Standard',
    ],
    dokumenteBenoetigt: [
      'Energieberater-Bestätigung',
      'Bauantrag',
      'Kostenaufstellung',
    ],
  },
  {
    id: 'beg_em',
    name: 'BEG Einzelmaßnahmen',
    typ: 'zuschuss',
    maxBetrag: KFW_BEG_2025.begEMMaxFoerderkosten,
    maxZuschussProzent: KFW_BEG_2025.begEMMaxZuschussProzent * 100,
    beschreibung: 'Zuschuss für einzelne energetische Sanierungsmaßnahmen',
    voraussetzungen: [
      'Bestandsgebäude (min. 5 Jahre alt)',
      'Durchführung durch Fachunternehmen',
      'Energieberater empfohlen',
    ],
    dokumenteBenoetigt: [
      'Kostenvoranschläge',
      'Energieberater-Bestätigung',
      'Eigentümernachweis',
    ],
    hinweis: 'Förderquoten: 15-20% Basis + Boni (Effizienzhaus, iSFP, Einkommensbonus)',
  },
  {
    id: 'kfw159',
    name: 'KfW 159 - Altersgerecht Umbauen',
    typ: 'kredit',
    maxBetrag: KFW_BEG_2025.kfw159MaxKredit,
    beschreibung: 'Kredit für barrierefreien Umbau',
    voraussetzungen: [
      'Bestandsgebäude',
      'Barrierereduzierungsmaßnahmen',
    ],
    dokumenteBenoetigt: [
      'Maßnahmenbeschreibung',
      'Kostenvoranschläge',
    ],
  },
  {
    id: 'kfw455b',
    name: 'KfW 455-B - Barrierereduzierung Zuschuss',
    typ: 'zuschuss',
    maxBetrag: KFW_BEG_2025.kfw455BMaxZuschussStandard,
    maxZuschussProzent: 12.5,
    beschreibung: 'Zuschuss für Barrierereduzierung',
    voraussetzungen: [
      'Bestandswohnung',
      'Investition mind. 2.000€',
    ],
    dokumenteBenoetigt: [
      'Rechnungen',
      'Fotos vorher/nachher',
    ],
    hinweis: 'Einzelmaßnahmen bis 2.500€, Standard "Altersgerechtes Haus" bis 6.250€',
  },
  {
    id: 'kfw458',
    name: 'KfW 458 - Heizungsförderung',
    typ: 'zuschuss',
    maxBetrag: KFW_BEG_2025.kfw458MaxZuschuss,
    maxZuschussProzent: 70,
    beschreibung: 'Zuschuss für Heizungstausch (Wärmepumpe, etc.)',
    voraussetzungen: [
      'Bestandsgebäude',
      'Austausch fossiler Heizung',
      'Wärmepumpe, Biomasse, Solarthermie, etc.',
    ],
    dokumenteBenoetigt: [
      'Angebot Fachunternehmen',
      'Eigentümernachweis',
      'Energieberater optional',
    ],
    hinweis: '30% Grundförderung + 20% Klimageschwindigkeitsbonus + 30% Einkommensbonus möglich',
  },
];

// ============================================
// Programmauswahl-Logik
// ============================================

export function findKfWBegProgramme(input: KfWBegInput): KfWBegResult {
  const passendeProgramme: FoerderProgramm[] = [];

  // Kauf/Neubau
  if (input.ziel.includes('kauf') || input.ziel.includes('neubau')) {
    if (input.objekttyp === 'neubau') {
      if (input.energieeffizienz === 'eh40') {
        passendeProgramme.push(FOERDERPROGRAMME.find(p => p.id === 'kfw261')!);
        passendeProgramme.push(FOERDERPROGRAMME.find(p => p.id === 'kfw297')!);
      }
    }
    passendeProgramme.push(FOERDERPROGRAMME.find(p => p.id === 'kfw124')!);
  }

  // Sanierung
  if (input.ziel.includes('sanierung')) {
    passendeProgramme.push(FOERDERPROGRAMME.find(p => p.id === 'beg_em')!);
  }

  // Heizungstausch
  if (input.ziel.includes('heizung') || input.heizungstausch) {
    passendeProgramme.push(FOERDERPROGRAMME.find(p => p.id === 'kfw458')!);
  }

  // Barrierefrei
  if (input.ziel.includes('barrierefrei') || input.barrierereduzierung) {
    passendeProgramme.push(FOERDERPROGRAMME.find(p => p.id === 'kfw159')!);
    passendeProgramme.push(FOERDERPROGRAMME.find(p => p.id === 'kfw455b')!);
  }

  // Duplikate entfernen
  const uniqueProgramme = passendeProgramme.filter(
    (prog, index, self) => index === self.findIndex(p => p.id === prog.id)
  );

  // Gesamtförderpotenzial berechnen
  const zuschussProgramme = uniqueProgramme.filter(p => p.typ === 'zuschuss');
  const kreditProgramme = uniqueProgramme.filter(p => p.typ === 'kredit');

  let gesamtFoerderpotenzial = 0;

  // Zuschüsse addieren
  zuschussProgramme.forEach(p => {
    if (input.geschaetzteKosten && p.maxZuschussProzent) {
      gesamtFoerderpotenzial += Math.min(
        input.geschaetzteKosten * (p.maxZuschussProzent / 100),
        p.maxBetrag
      );
    } else {
      gesamtFoerderpotenzial += p.maxBetrag;
    }
  });

  // Bei Krediten: Zinsvorteil schätzen (ca. 1% unter Markt auf Laufzeit)
  kreditProgramme.forEach(p => {
    const geschaetzterZinsvorteil = p.maxBetrag * 0.01 * 10; // 1% über 10 Jahre
    gesamtFoerderpotenzial += geschaetzterZinsvorteil;
  });

  // Empfehlung
  let empfehlung: string | undefined;
  if (uniqueProgramme.length > 0) {
    empfehlung = 'Energieberater konsultieren für optimale Förderkombination';
  }

  return {
    passendeProgramme: uniqueProgramme,
    gesamtFoerderpotenzial: Math.round(gesamtFoerderpotenzial),
    empfehlung,
    disclaimer: 'Dies ist eine Vorauswahl möglicher Förderprogramme. ' +
      'Die exakten Konditionen und Ihre individuelle Förderfähigkeit müssen im Detail geprüft werden. ' +
      'Diese Übersicht ersetzt keine Finanzierungsberatung.',
  };
}
