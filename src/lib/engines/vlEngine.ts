/**
 * VL & Arbeitnehmersparzulage Engine
 * Berechnet Vermögenswirksame Leistungen und staatliche Zulagen
 * 
 * Rechtliche Grundlage: 5. VermBG, §13 EStG
 */

import type { UserInput } from '../types/userInput';
import { VL_2025 } from '../config/foerderungen2025';
import { estimateTaxableIncome } from './taxEngine';

// ============================================
// Typen
// ============================================

export type VLAnlageform = 'fonds' | 'bausparen' | 'keine';

export interface VLInput {
  arbeitgeberZahltVL: boolean;
  vlBetragMonatlich: number;
  anlageform: VLAnlageform;
  bausparSparleistungJaehrlich?: number;
}

export interface VLResult {
  eligible: boolean;
  eligibilityReason: string;

  // Arbeitgeber-VL
  arbeitgeberVL: number;
  maxArbeitgeberVL: number;

  // Arbeitnehmersparzulage Fonds
  fondsZulageEligible: boolean;
  fondsMaxZulage: number;
  fondsAktuelleZulage: number;
  fondsUngenutzt: number;

  // Arbeitnehmersparzulage Bausparen
  bausparenZulageEligible: boolean;
  bausparenMaxZulage: number;
  bausparenAktuelleZulage: number;
  bausparenUngenutzt: number;

  // Gesamt
  gesamtZulageMax: number;
  gesamtZulageAktuell: number;
  gesamtUngenutzt: number;

  empfehlung?: string;
}

// ============================================
// Anspruchsprüfung
// ============================================

function checkVLEligibility(
  userInput: UserInput,
  _vlInput: VLInput
): { fondsEligible: boolean; bausparenEligible: boolean; reason: string } {
  // VL nur für Arbeitnehmer
  if (userInput.employmentType !== 'employee' || !userInput.hasEmployer) {
    return {
      fondsEligible: false,
      bausparenEligible: false,
      reason: 'Arbeitnehmersparzulage nur für Arbeitnehmer mit Arbeitgeber verfügbar',
    };
  }

  // Zu versteuerndes Einkommen ermitteln
  const estimated = estimateTaxableIncome(userInput);
  const zvE = userInput.taxableIncomeOverride ?? estimated.estimatedTaxableIncome;

  const isMarried = userInput.maritalStatus === 'married';

  // Einkommensgrenzen prüfen
  const fondsGrenze = isMarried
    ? VL_2025.fondsEinkommensgrenzeVerheiratet
    : VL_2025.fondsEinkommensgrenzeLedig;

  const bausparenGrenze = isMarried
    ? VL_2025.bausparenEinkommensgrenzeVerheiratet
    : VL_2025.bausparenEinkommensgrenzeLedig;

  const fondsEligible = zvE <= fondsGrenze;
  const bausparenEligible = zvE <= bausparenGrenze;

  let reason = '';
  if (!fondsEligible && !bausparenEligible) {
    reason = `Einkommen (${Math.round(zvE).toLocaleString('de-DE')}€) über den Grenzen (${fondsGrenze.toLocaleString('de-DE')}€)`;
  } else if (fondsEligible && bausparenEligible) {
    reason = 'Berechtigt für Fonds- und Bausparzulage';
  } else if (fondsEligible) {
    reason = 'Berechtigt für Fondszulage';
  } else {
    reason = 'Berechtigt für Bausparzulage';
  }

  return { fondsEligible, bausparenEligible, reason };
}

// ============================================
// Hauptberechnung
// ============================================

export function calculateVL(
  userInput: UserInput,
  vlInput: VLInput
): VLResult {
  const eligibility = checkVLEligibility(userInput, vlInput);

  // Wenn kein Arbeitgeber VL zahlt
  if (!vlInput.arbeitgeberZahltVL) {
    const gesamtMax = (eligibility.fondsEligible ? VL_2025.fondsMaxZulage : 0) +
                      (eligibility.bausparenEligible ? VL_2025.bausparenMaxZulage : 0);

    return {
      eligible: eligibility.fondsEligible || eligibility.bausparenEligible,
      eligibilityReason: eligibility.reason,
      arbeitgeberVL: 0,
      maxArbeitgeberVL: VL_2025.typischMaxAGBeitrag * 12,
      fondsZulageEligible: eligibility.fondsEligible,
      fondsMaxZulage: eligibility.fondsEligible ? VL_2025.fondsMaxZulage : 0,
      fondsAktuelleZulage: 0,
      fondsUngenutzt: eligibility.fondsEligible ? VL_2025.fondsMaxZulage : 0,
      bausparenZulageEligible: eligibility.bausparenEligible,
      bausparenMaxZulage: eligibility.bausparenEligible ? VL_2025.bausparenMaxZulage : 0,
      bausparenAktuelleZulage: 0,
      bausparenUngenutzt: eligibility.bausparenEligible ? VL_2025.bausparenMaxZulage : 0,
      gesamtZulageMax: gesamtMax,
      gesamtZulageAktuell: 0,
      gesamtUngenutzt: gesamtMax,
      empfehlung: gesamtMax > 0 
        ? 'VL beim Arbeitgeber anfragen und förderfähig anlegen'
        : undefined,
    };
  }

  const arbeitgeberVL = vlInput.vlBetragMonatlich * 12;

  // Fondszulage berechnen
  let fondsAktuelleZulage = 0;
  let fondsMaxZulage = 0;

  if (eligibility.fondsEligible) {
    fondsMaxZulage = VL_2025.fondsMaxZulage;
    
    if (vlInput.anlageform === 'fonds') {
      const foerderVL = Math.min(arbeitgeberVL, VL_2025.fondsMaxFoerderVL);
      fondsAktuelleZulage = foerderVL * VL_2025.fondsFoerderProzent;
    }
  }

  // Bausparzulage berechnen
  let bausparenAktuelleZulage = 0;
  let bausparenMaxZulage = 0;

  if (eligibility.bausparenEligible) {
    bausparenMaxZulage = VL_2025.bausparenMaxZulage;

    if (vlInput.anlageform === 'bausparen') {
      const foerderVL = Math.min(arbeitgeberVL, VL_2025.bausparenMaxFoerderVL);
      bausparenAktuelleZulage = foerderVL * VL_2025.bausparenFoerderProzent;
    }
  }

  // Für optimale Nutzung: Beide Zulagen möglich wenn VL gesplittet wird
  // Aber typischerweise wählt man eine Anlageform
  const gesamtZulageMax = fondsMaxZulage + bausparenMaxZulage;
  const gesamtZulageAktuell = fondsAktuelleZulage + bausparenAktuelleZulage;
  const gesamtUngenutzt = gesamtZulageMax - gesamtZulageAktuell;

  // Empfehlung generieren
  let empfehlung: string | undefined;
  
  if (vlInput.anlageform === 'keine' && gesamtZulageMax > 0) {
    empfehlung = eligibility.fondsEligible 
      ? 'VL in Aktienfonds anlegen für maximale Rendite und Zulage'
      : 'VL in Bausparvertrag anlegen für Zulage';
  } else if (gesamtUngenutzt > 50) {
    empfehlung = 'VL-Beitrag erhöhen um volle Zulage zu erhalten';
  }

  return {
    eligible: eligibility.fondsEligible || eligibility.bausparenEligible,
    eligibilityReason: eligibility.reason,
    arbeitgeberVL,
    maxArbeitgeberVL: VL_2025.typischMaxAGBeitrag * 12,
    fondsZulageEligible: eligibility.fondsEligible,
    fondsMaxZulage,
    fondsAktuelleZulage: Math.round(fondsAktuelleZulage * 100) / 100,
    fondsUngenutzt: Math.round((fondsMaxZulage - fondsAktuelleZulage) * 100) / 100,
    bausparenZulageEligible: eligibility.bausparenEligible,
    bausparenMaxZulage,
    bausparenAktuelleZulage: Math.round(bausparenAktuelleZulage * 100) / 100,
    bausparenUngenutzt: Math.round((bausparenMaxZulage - bausparenAktuelleZulage) * 100) / 100,
    gesamtZulageMax,
    gesamtZulageAktuell: Math.round(gesamtZulageAktuell * 100) / 100,
    gesamtUngenutzt: Math.round(gesamtUngenutzt * 100) / 100,
    empfehlung,
  };
}
