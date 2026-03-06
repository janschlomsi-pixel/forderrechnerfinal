/**
 * §35a & §35c EStG Engine
 * Berechnet Steuerermäßigungen für haushaltsnahe Dienste und energetische Sanierung
 * 
 * Rechtliche Grundlage: § 35a, § 35c EStG
 */

import { PARA_35A_2025, PARA_35C_2025 } from '../config/foerderungen2025';

// ============================================
// Typen
// ============================================

export interface Para35aInput {
  // Haushaltsnahe Beschäftigungsverhältnisse (Minijob)
  minijobAusgaben?: number;

  // Haushaltsnahe Dienstleistungen
  dienstleistungenAusgaben?: number; // Reinigung, Gartenpflege, Pflegedienst, etc.

  // Handwerkerleistungen (nur Arbeitskosten!)
  handwerkerAusgaben?: number; // Reparatur, Renovierung, Wartung, etc.
}

export interface Para35cInput {
  hatSelbstgenutzteImmobilie: boolean;
  immobilieAlterJahre?: number;
  geplanteEnergiesanierung: boolean;
  sanierungsKosten?: number;
  sanierungsMassnahmen?: string[];
  sanierungsJahr?: number; // 1, 2 oder 3 im Förderzeitraum
}

export interface Para35aResult {
  minijobAbzug: number;
  dienstleistungenAbzug: number;
  handwerkerAbzug: number;
  gesamtAbzug: number;
  maxMoeglich: number;
  ungenutzt: number;
  empfehlung?: string;
}

export interface Para35cResult {
  eligible: boolean;
  eligibilityReason: string;
  maxFoerderungGesamt: number;
  foerderungImJahr: number;
  maxProJahr: number;
  aktuellerAbzug: number;
  ungenutzt: number;
  verteilung: { jahr: number; betrag: number }[];
  empfehlung?: string;
}

export interface SteuerImmobilienResult {
  para35a: Para35aResult;
  para35c: Para35cResult;
  gesamtSteuerermaeßigung: number;
  gesamtUngenutzt: number;
}

// ============================================
// §35a Berechnung
// ============================================

export function calculatePara35a(input: Para35aInput): Para35aResult {
  const c = PARA_35A_2025;

  // Minijob
  const minijobAbzug = Math.min(
    (input.minijobAusgaben ?? 0) * c.minijobProzent,
    c.minijobMaxAbzug
  );

  // Haushaltsnahe Dienstleistungen
  const dienstleistungenAbzug = Math.min(
    (input.dienstleistungenAusgaben ?? 0) * c.dienstleistungenProzent,
    c.dienstleistungenMaxAbzug
  );

  // Handwerkerleistungen
  const handwerkerAbzug = Math.min(
    (input.handwerkerAusgaben ?? 0) * c.handwerkerProzent,
    c.handwerkerMaxAbzug
  );

  const gesamtAbzug = minijobAbzug + dienstleistungenAbzug + handwerkerAbzug;
  const maxMoeglich = c.maxAbzugGesamt;
  const ungenutzt = maxMoeglich - gesamtAbzug;

  // Empfehlungen
  let empfehlung: string | undefined;

  if (gesamtAbzug === 0) {
    empfehlung = 'Belege für Handwerker und Haushaltshilfen sammeln - bis zu 5.710€ Steuerermäßigung möglich';
  } else if (handwerkerAbzug < c.handwerkerMaxAbzug) {
    empfehlung = `Noch ${c.handwerkerMaxAbzug - handwerkerAbzug}€ Steuerabzug für Handwerkerleistungen möglich`;
  }

  return {
    minijobAbzug: Math.round(minijobAbzug * 100) / 100,
    dienstleistungenAbzug: Math.round(dienstleistungenAbzug * 100) / 100,
    handwerkerAbzug: Math.round(handwerkerAbzug * 100) / 100,
    gesamtAbzug: Math.round(gesamtAbzug * 100) / 100,
    maxMoeglich,
    ungenutzt: Math.round(Math.max(0, ungenutzt) * 100) / 100,
    empfehlung,
  };
}

// ============================================
// §35c Berechnung
// ============================================

export function calculatePara35c(input: Para35cInput): Para35cResult {
  const c = PARA_35C_2025;

  // Eligibility Check
  if (!input.hatSelbstgenutzteImmobilie) {
    return {
      eligible: false,
      eligibilityReason: '§35c nur für selbstgenutzte Immobilien',
      maxFoerderungGesamt: 0,
      foerderungImJahr: 0,
      maxProJahr: 0,
      aktuellerAbzug: 0,
      ungenutzt: 0,
      verteilung: [],
    };
  }

  if ((input.immobilieAlterJahre ?? 0) < c.minGebaeudealter) {
    return {
      eligible: false,
      eligibilityReason: `Gebäude muss mindestens ${c.minGebaeudealter} Jahre alt sein`,
      maxFoerderungGesamt: 0,
      foerderungImJahr: 0,
      maxProJahr: 0,
      aktuellerAbzug: 0,
      ungenutzt: 0,
      verteilung: [],
    };
  }

  if (!input.geplanteEnergiesanierung) {
    return {
      eligible: true,
      eligibilityReason: 'Berechtigt für §35c bei energetischer Sanierung',
      maxFoerderungGesamt: c.maxFoerderung,
      foerderungImJahr: 0,
      maxProJahr: c.maxProJahr[0],
      aktuellerAbzug: 0,
      ungenutzt: c.maxFoerderung,
      verteilung: [],
      empfehlung: 'Bei energetischer Sanierung §35c prüfen - bis zu 40.000€ Steuerermäßigung über 3 Jahre',
    };
  }

  // Förderung berechnen
  const foerderKosten = Math.min(input.sanierungsKosten ?? 0, c.maxFoerderkosten);
  const gesamtFoerderung = foerderKosten * c.foerderProzentGesamt;

  // Verteilung über 3 Jahre
  const verteilung = c.verteilung.map((prozent, index) => ({
    jahr: index + 1,
    betrag: Math.round(foerderKosten * prozent),
  }));

  // Aktueller Abzug je nach Jahr
  const sanierungsJahr = input.sanierungsJahr ?? 1;
  const aktuellerAbzug = sanierungsJahr <= 3
    ? verteilung[sanierungsJahr - 1]?.betrag ?? 0
    : 0;

  // Max im aktuellen Jahr
  const maxProJahr = c.maxProJahr[Math.min(sanierungsJahr - 1, 2)] ?? 0;

  return {
    eligible: true,
    eligibilityReason: 'Berechtigt für §35c Energetische Sanierung',
    maxFoerderungGesamt: Math.round(gesamtFoerderung),
    foerderungImJahr: Math.min(aktuellerAbzug, maxProJahr),
    maxProJahr,
    aktuellerAbzug,
    ungenutzt: Math.max(0, maxProJahr - aktuellerAbzug),
    verteilung,
    empfehlung: input.sanierungsKosten && input.sanierungsKosten < c.maxFoerderkosten
      ? 'Weitere energetische Maßnahmen können zusätzlich gefördert werden'
      : undefined,
  };
}

// ============================================
// Kombinierte Berechnung
// ============================================

export function calculateSteuerImmobilien(
  para35aInput: Para35aInput,
  para35cInput: Para35cInput
): SteuerImmobilienResult {
  const para35a = calculatePara35a(para35aInput);
  const para35c = calculatePara35c(para35cInput);

  // Hinweis: §35a und §35c schließen sich für dieselbe Maßnahme aus!
  // Hier vereinfacht: Beide separat berechnet

  return {
    para35a,
    para35c,
    gesamtSteuerermaeßigung: para35a.gesamtAbzug + para35c.foerderungImJahr,
    gesamtUngenutzt: para35a.ungenutzt + para35c.ungenutzt,
  };
}
