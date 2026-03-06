/**
 * Wohnungsbauprämie Engine
 * Berechnet staatliche Wohnungsbauprämie für Bausparer
 * 
 * Rechtliche Grundlage: Wohnungsbau-Prämiengesetz (WoPG)
 */

import type { UserInput } from '../types/userInput';
import { WOHNUNGSBAU_PRAEMIE_2025 } from '../config/foerderungen2025';
import { estimateTaxableIncome } from './taxEngine';

// ============================================
// Typen
// ============================================

export interface WohnungsbauInput {
  hatBausparvertrag: boolean;
  jaehrlicheSparleistung: number;
}

export interface WohnungsbauResult {
  eligible: boolean;
  eligibilityReason: string;

  maxPraemie: number;
  maxSparleistung: number;
  aktuelleSparleistung: number;
  aktuellePraemie: number;
  ungenutztePraemie: number;

  empfehlung?: string;
}

// ============================================
// Hauptberechnung
// ============================================

export function calculateWohnungsbauPraemie(
  userInput: UserInput,
  wohnInput: WohnungsbauInput
): WohnungsbauResult {
  const c = WOHNUNGSBAU_PRAEMIE_2025;

  // Zu versteuerndes Einkommen
  const estimated = estimateTaxableIncome(userInput);
  const zvE = userInput.taxableIncomeOverride ?? estimated.estimatedTaxableIncome;

  const isMarried = userInput.maritalStatus === 'married';
  const einkommensgrenze = isMarried
    ? c.einkommensgrenzeVerheiratet
    : c.einkommensgrenzeLedig;

  // Anspruchsprüfung
  const eligible = zvE <= einkommensgrenze;

  if (!eligible) {
    return {
      eligible: false,
      eligibilityReason: `Einkommen (${Math.round(zvE).toLocaleString('de-DE')}€) über der Grenze (${einkommensgrenze.toLocaleString('de-DE')}€)`,
      maxPraemie: 0,
      maxSparleistung: 0,
      aktuelleSparleistung: 0,
      aktuellePraemie: 0,
      ungenutztePraemie: 0,
    };
  }

  const maxSparleistung = isMarried ? c.maxSparleistungVerheiratet : c.maxSparleistungLedig;
  const maxPraemie = isMarried ? c.maxPraemieVerheiratet : c.maxPraemieLedig;

  // Wenn kein Bausparvertrag
  if (!wohnInput.hatBausparvertrag) {
    return {
      eligible: true,
      eligibilityReason: 'Berechtigt für Wohnungsbauprämie',
      maxPraemie,
      maxSparleistung,
      aktuelleSparleistung: 0,
      aktuellePraemie: 0,
      ungenutztePraemie: maxPraemie,
      empfehlung: `Bausparvertrag abschließen und ${maxSparleistung}€/Jahr sparen für ${maxPraemie}€ Prämie`,
    };
  }

  // Prämie berechnen
  const foerderSpar = Math.min(wohnInput.jaehrlicheSparleistung, maxSparleistung);
  const aktuellePraemie = Math.round(foerderSpar * c.praemieProzent * 100) / 100;
  const ungenutztePraemie = Math.round((maxPraemie - aktuellePraemie) * 100) / 100;

  let empfehlung: string | undefined;
  if (wohnInput.jaehrlicheSparleistung < maxSparleistung) {
    empfehlung = `Sparleistung auf ${maxSparleistung}€/Jahr erhöhen für volle Prämie`;
  }

  return {
    eligible: true,
    eligibilityReason: 'Berechtigt für Wohnungsbauprämie',
    maxPraemie,
    maxSparleistung,
    aktuelleSparleistung: wohnInput.jaehrlicheSparleistung,
    aktuellePraemie,
    ungenutztePraemie: Math.max(0, ungenutztePraemie),
    empfehlung,
  };
}
