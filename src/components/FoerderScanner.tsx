/**
 * Förder-Scanner Hauptkomponente
 * Multi-Step Formular mit Ergebnis-Dashboard
 */

import { useState } from 'react';
import {
  Card,
  Button,
  Input,
  Select,
  Toggle,
  RadioGroup,
  ProgressSteps,
  Alert,
  Badge,
  InputLabel,
  ChevronRightIcon,
  ChevronLeftIcon,
  ChevronDownIcon,
  CheckIcon,
  formatCurrency,
  formatPercent,
} from './ui';
import { cn } from '../utils/cn';
import {
  type UserInput,
  DEFAULT_USER_INPUT,
  FEDERAL_STATES,
  type MaritalStatus,
  type TaxClass,
  type EmploymentType,
  type HealthInsuranceType,
  type PensionScheme,
} from '../lib/types/userInput';
import { performFullScan } from '../lib/engines/scanEngine';
import type { ScanResult, OptimizationRecommendation } from '../lib/types/results';

// ============================================
// Konstanten
// ============================================

const STEPS = [
  { id: 'person', label: 'Person' },
  { id: 'income', label: 'Einkommen' },
  { id: 'employment', label: 'Beruf' },
  { id: 'provision', label: 'Vorsorge' },
  { id: 'savings', label: 'Sparen & VL' },
  { id: 'immobilien', label: 'Immobilien' },
  { id: 'result', label: 'Ergebnis' },
];

const MARITAL_STATUS_OPTIONS = [
  { value: 'single', label: 'Ledig' },
  { value: 'married', label: 'Verheiratet' },
  { value: 'divorced', label: 'Geschieden' },
  { value: 'widowed', label: 'Verwitwet' },
];

const TAX_CLASS_OPTIONS = [
  { value: '1', label: 'Steuerklasse I', description: 'Ledige, Geschiedene, Verwitwete' },
  { value: '2', label: 'Steuerklasse II', description: 'Alleinerziehende' },
  { value: '3', label: 'Steuerklasse III', description: 'Verheiratete (höheres Einkommen)' },
  { value: '4', label: 'Steuerklasse IV', description: 'Verheiratete (gleiches Einkommen)' },
  { value: '5', label: 'Steuerklasse V', description: 'Verheiratete (niedrigeres Einkommen)' },
  { value: '6', label: 'Steuerklasse VI', description: 'Zweitjob' },
];

const EMPLOYMENT_OPTIONS = [
  { value: 'employee', label: 'Angestellt', description: 'Sozialversicherungspflichtig beschäftigt' },
  { value: 'self_employed', label: 'Selbständig', description: 'Freiberufler oder Gewerbetreibender' },
  { value: 'civil_servant', label: 'Beamter', description: 'Im öffentlichen Dienst verbeamtet' },
];

const PENSION_SCHEME_OPTIONS = [
  { value: 'drv', label: 'Gesetzliche Rentenversicherung', description: 'Deutsche Rentenversicherung' },
  { value: 'versorgungswerk', label: 'Versorgungswerk', description: 'Berufsständische Versorgung' },
  { value: 'pension', label: 'Beamtenversorgung (Pension)', description: 'Pensionsanspruch als Beamter' },
  { value: 'none', label: 'Keine', description: 'Keine Pflichtversicherung' },
];

const HEALTH_INSURANCE_OPTIONS = [
  { value: 'gkv', label: 'Gesetzlich (GKV)' },
  { value: 'pkv', label: 'Privat (PKV)' },
];

// ============================================
// Step Components
// ============================================

function StepPerson({
  data,
  onChange
}: {
  data: UserInput;
  onChange: (updates: Partial<UserInput>) => void;
}) {
  const retirementAgeOptions = Array.from({ length: 18 }, (_, i) => ({
    value: String(60 + i),
    label: `${60 + i} Jahre`,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Persönliche Angaben</h2>
        <p className="text-sm text-gray-500">
          Ihre grundlegenden Daten für die Förderberechnung
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <InputLabel required>Geburtsjahr</InputLabel>
          <Input
            type="number"
            value={data.birthYear}
            onChange={(e) => {
              const val = e.target.value;
              if (val === '') return;
              onChange({ birthYear: Number(val) });
            }}
            min={1930}
            max={new Date().getFullYear() - 16}
            placeholder="z.B. 1985"
          />
        </div>

        <div>
          <InputLabel required>Renteneintrittsalter</InputLabel>
          <Select
            value={data.retirementAge}
            onChange={(v) => onChange({ retirementAge: Number(v) })}
            options={retirementAgeOptions}
          />
        </div>

        <div>
          <InputLabel required>Familienstand</InputLabel>
          <Select
            value={data.maritalStatus}
            onChange={(v) => onChange({ maritalStatus: v as MaritalStatus })}
            options={MARITAL_STATUS_OPTIONS}
          />
        </div>

        <div>
          <InputLabel required>Bundesland</InputLabel>
          <Select
            value={data.federalState}
            onChange={(v) => onChange({ federalState: v })}
            options={FEDERAL_STATES.map(s => ({ value: s, label: s }))}
          />
        </div>
      </div>

      <div>
        <InputLabel required>Steuerklasse</InputLabel>
        <RadioGroup
          name="taxClass"
          value={String(data.taxClass)}
          onChange={(v) => onChange({ taxClass: Number(v) as TaxClass })}
          options={TAX_CLASS_OPTIONS}
        />
      </div>

      <div className="flex items-center justify-between py-3 border-t border-b border-gray-100">
        <div>
          <span className="font-medium text-gray-900">Kirchensteuerpflichtig</span>
          <p className="text-sm text-gray-500">8-9% der Einkommensteuer</p>
        </div>
        <Toggle
          checked={data.churchTaxLiable}
          onChange={(v) => onChange({ churchTaxLiable: v })}
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <InputLabel>Kinder</InputLabel>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onChange({
              children: [...data.children, { birthYear: 2021, receivesKindergeld: true }]
            })}
          >
            + Kind hinzufügen
          </Button>
        </div>

        {data.children.length === 0 ? (
          <p className="text-sm text-gray-500 italic">Keine Kinder angegeben</p>
        ) : (
          <div className="space-y-3">
            {data.children.map((child, index) => (
              <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <InputLabel>Geburtsjahr Kind {index + 1}</InputLabel>
                  <Input
                    type="number"
                    value={child.birthYear}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '') return;
                      const newChildren = [...data.children];
                      newChildren[index] = { ...child, birthYear: Number(val) };
                      onChange({ children: newChildren });
                    }}
                    min={1990}
                    max={new Date().getFullYear()}
                    placeholder="z.B. 2021"
                  />
                </div>
                <div className="flex-1">
                  <Toggle
                    checked={child.receivesKindergeld}
                    onChange={(v) => {
                      const newChildren = [...data.children];
                      newChildren[index] = { ...child, receivesKindergeld: v };
                      onChange({ children: newChildren });
                    }}
                    label="Kindergeld"
                  />
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const newChildren = data.children.filter((_, i) => i !== index);
                    onChange({ children: newChildren });
                  }}
                >
                  ✕
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StepIncome({
  data,
  onChange
}: {
  data: UserInput;
  onChange: (updates: Partial<UserInput>) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Einkommenssituation</h2>
        <p className="text-sm text-gray-500">
          Ihr Bruttoeinkommen für die Steuerberechnung
        </p>
      </div>

      <div>
        <InputLabel required>Bruttojahreseinkommen</InputLabel>
        <Input
          type="number"
          value={data.grossAnnualIncome}
          onChange={(e) => onChange({ grossAnnualIncome: Number(e.target.value) })}
          suffix="€/Jahr"
          min={0}
          step={1000}
        />
        <p className="text-xs text-gray-500 mt-1">
          Ihr gesamtes Bruttoeinkommen pro Jahr vor Steuern und Abgaben
        </p>
      </div>

      {data.maritalStatus === 'married' && (
        <div>
          <InputLabel>Bruttojahreseinkommen Partner</InputLabel>
          <Input
            type="number"
            value={data.partnerGrossAnnualIncome}
            onChange={(e) => onChange({ partnerGrossAnnualIncome: Number(e.target.value) })}
            suffix="€/Jahr"
            min={0}
            step={1000}
          />
        </div>
      )}

      <div>
        <InputLabel>Krankenversicherung</InputLabel>
        <RadioGroup
          name="healthInsurance"
          value={data.healthInsuranceType}
          onChange={(v) => onChange({ healthInsuranceType: v as HealthInsuranceType })}
          options={HEALTH_INSURANCE_OPTIONS.map(o => ({ value: o.value, label: o.label }))}
        />
      </div>

      {data.healthInsuranceType === 'pkv' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <InputLabel>PKV-Beitrag (monatlich)</InputLabel>
            <Input
              type="number"
              value={data.healthInsuranceMonthlyPremium}
              onChange={(e) => onChange({ healthInsuranceMonthlyPremium: Number(e.target.value) })}
              suffix="€/Monat"
              min={0}
            />
          </div>
          <div>
            <InputLabel>Davon Basisabsicherung</InputLabel>
            <Input
              type="number"
              value={data.healthInsuranceBasicPremium}
              onChange={(e) => onChange({ healthInsuranceBasicPremium: Number(e.target.value) })}
              suffix="€/Monat"
              min={0}
            />
            <p className="text-xs text-gray-500 mt-1">
              Steuerlich absetzbar (ca. 80% des Gesamtbeitrags)
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-100">
        <div>
          <InputLabel>Monatliche Sparfähigkeit</InputLabel>
          <Input
            type="number"
            value={data.monthlySavingsCapacity}
            onChange={(e) => onChange({ monthlySavingsCapacity: Number(e.target.value) })}
            suffix="€/Monat"
            min={0}
            step={50}
          />
          <p className="text-xs text-gray-500 mt-1">
            Aktuell verfügbares monatliches Sparpotenzial
          </p>
        </div>
        <div>
          <InputLabel>Maximale Sparfähigkeit</InputLabel>
          <Input
            type="number"
            value={data.maxMonthlySavingsCapacity}
            onChange={(e) => onChange({ maxMonthlySavingsCapacity: Number(e.target.value) })}
            suffix="€/Monat"
            min={0}
            step={50}
          />
          <p className="text-xs text-gray-500 mt-1">
            Bei Optimierung möglich
          </p>
        </div>
      </div>
    </div>
  );
}

function StepEmployment({
  data,
  onChange
}: {
  data: UserInput;
  onChange: (updates: Partial<UserInput>) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Berufliche Situation</h2>
        <p className="text-sm text-gray-500">
          Ihr Beschäftigungsverhältnis bestimmt Ihre Förderberechtigungen
        </p>
      </div>

      <div>
        <InputLabel required>Beschäftigungsart</InputLabel>
        <RadioGroup
          name="employment"
          value={data.employmentType}
          onChange={(v) => {
            const empType = v as EmploymentType;
            const updates: Partial<UserInput> = { employmentType: empType };
            if (empType === 'civil_servant') updates.pensionScheme = 'pension';
            onChange(updates);
          }}
          options={EMPLOYMENT_OPTIONS}
        />
      </div>

      {(data.employmentType === 'employee' || data.employmentType === 'self_employed') && (
        <div>
          <InputLabel required>Altersvorsorgesystem</InputLabel>
          <RadioGroup
            name="pensionScheme"
            value={data.pensionScheme}
            onChange={(v) => onChange({ pensionScheme: v as PensionScheme })}
            options={PENSION_SCHEME_OPTIONS.filter(o => o.value !== 'pension')}
          />
        </div>
      )}



      {data.employmentType === 'employee' && (
        <>
          <div className="flex items-center justify-between py-3 border-t border-gray-100">
            <div>
              <span className="font-medium text-gray-900">Arbeitgeber vorhanden</span>
              <p className="text-sm text-gray-500">Für bAV-Berechtigung relevant</p>
            </div>
            <Toggle
              checked={data.hasEmployer}
              onChange={(v) => onChange({ hasEmployer: v })}
            />
          </div>

          {data.hasEmployer && (
            <>
              <div className="flex items-center justify-between py-3 border-b border-gray-100">
                <div>
                  <span className="font-medium text-gray-900">Arbeitgeber bietet bAV an</span>
                  <p className="text-sm text-gray-500">Betriebliche Altersvorsorge verfügbar</p>
                </div>
                <Toggle
                  checked={data.employerOffersBAV}
                  onChange={(v) => onChange({ employerOffersBAV: v })}
                />
              </div>

              {data.employerOffersBAV && (
                <div>
                  <InputLabel>Arbeitgeberzuschuss zur bAV</InputLabel>
                  <Input
                    type="number"
                    value={data.employerBAVSubsidyPercent}
                    onChange={(e) => onChange({ employerBAVSubsidyPercent: Number(e.target.value) })}
                    suffix="%"
                    min={15}
                    max={100}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Mindestens 15% gesetzlich vorgeschrieben seit 2022
                  </p>
                </div>
              )}
            </>
          )}
        </>
      )}


    </div>
  );
}

function StepProvision({
  data,
  onChange
}: {
  data: UserInput;
  onChange: (updates: Partial<UserInput>) => void;
}) {
  const updateProvision = (updates: Partial<UserInput['existingProvision']>) => {
    onChange({ existingProvision: { ...data.existingProvision, ...updates } });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Bestehende Vorsorge</h2>
        <p className="text-sm text-gray-500">
          Ihre aktuellen Altersvorsorge-Produkte
        </p>
      </div>

      {/* Riester */}
      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold">R</span>
          Riester-Rente
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <InputLabel>Monatlicher Beitrag</InputLabel>
            <Input
              type="number"
              value={data.existingProvision.riesterMonthlyContribution}
              onChange={(e) => updateProvision({ riesterMonthlyContribution: Number(e.target.value) })}
              suffix="€/Monat"
              min={0}
            />
          </div>
          <div>
            <InputLabel>Angespartes Kapital</InputLabel>
            <Input
              type="number"
              value={data.existingProvision.riesterAccumulatedCapital}
              onChange={(e) => updateProvision({ riesterAccumulatedCapital: Number(e.target.value) })}
              suffix="€"
              min={0}
            />
          </div>
        </div>
      </Card>

      {/* Rürup */}
      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-sm font-bold">B</span>
          Rürup / Basisrente
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <InputLabel>Monatlicher Beitrag</InputLabel>
            <Input
              type="number"
              value={data.existingProvision.ruerupMonthlyContribution}
              onChange={(e) => updateProvision({ ruerupMonthlyContribution: Number(e.target.value) })}
              suffix="€/Monat"
              min={0}
            />
          </div>
          <div>
            <InputLabel>Angespartes Kapital</InputLabel>
            <Input
              type="number"
              value={data.existingProvision.ruerupAccumulatedCapital}
              onChange={(e) => updateProvision({ ruerupAccumulatedCapital: Number(e.target.value) })}
              suffix="€"
              min={0}
            />
          </div>
        </div>
      </Card>

      {/* bAV */}
      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-sm font-bold">B</span>
          Betriebliche Altersvorsorge (bAV)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <InputLabel>Eigenbeitrag (monatlich)</InputLabel>
            <Input
              type="number"
              value={data.existingProvision.bavMonthlyContribution}
              onChange={(e) => updateProvision({ bavMonthlyContribution: Number(e.target.value) })}
              suffix="€/Monat"
              min={0}
            />
          </div>
          <div>
            <InputLabel>Arbeitgeberzuschuss (monatlich)</InputLabel>
            <Input
              type="number"
              value={data.existingProvision.bavEmployerContribution}
              onChange={(e) => updateProvision({ bavEmployerContribution: Number(e.target.value) })}
              suffix="€/Monat"
              min={0}
            />
          </div>
        </div>
      </Card>

      {/* Pflege-Bahr */}
      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-sm font-bold">P</span>
          Pflege-Bahr
        </h3>
        <div className="flex items-center justify-between">
          <div>
            <span className="font-medium text-gray-900">Pflege-Bahr-Vertrag vorhanden</span>
            <p className="text-sm text-gray-500">Geförderte Pflegezusatzversicherung</p>
          </div>
          <Toggle
            checked={data.existingProvision.hasPflegeBahr}
            onChange={(v) => updateProvision({ hasPflegeBahr: v })}
          />
        </div>
        {data.existingProvision.hasPflegeBahr && (
          <div className="mt-4">
            <InputLabel>Monatliche Prämie</InputLabel>
            <Input
              type="number"
              value={data.existingProvision.pflegeBahrMonthlyPremium}
              onChange={(e) => updateProvision({ pflegeBahrMonthlyPremium: Number(e.target.value) })}
              suffix="€/Monat"
              min={10}
            />
          </div>
        )}
      </Card>
    </div>
  );
}

// ============================================
// Step: Sparen & VL
// ============================================

function StepSparenVL({
  data,
  onChange,
}: {
  data: UserInput;
  onChange: (updates: Partial<UserInput>) => void;
}) {
  const updateProvision = (updates: Partial<UserInput['existingProvision']>) => {
    onChange({ existingProvision: { ...data.existingProvision, ...updates } });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Sparen & Vermögenswirksame Leistungen</h2>
        <p className="text-sm text-gray-500">
          VL, Bausparen und Wohnungsbauprämie – staatliche Sparförderungen
        </p>
      </div>

      {/* VL */}
      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold">V</span>
          Vermögenswirksame Leistungen (VL)
        </h3>
        <div className="flex items-center justify-between mb-4">
          <div>
            <span className="font-medium text-gray-900">Arbeitgeber zahlt VL</span>
            <p className="text-sm text-gray-500">Bis zu 40€/Monat möglich</p>
          </div>
          <Toggle
            checked={data.existingProvision.arbeitgeberZahltVL}
            onChange={(v) => updateProvision({ arbeitgeberZahltVL: v })}
          />
        </div>
        {data.existingProvision.arbeitgeberZahltVL && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <InputLabel>VL-Betrag (monatlich)</InputLabel>
              <Input
                type="number"
                value={data.existingProvision.vlBetragMonatlich}
                onChange={(e) => updateProvision({ vlBetragMonatlich: Number(e.target.value) })}
                suffix="€/Monat"
                min={0}
                max={40}
              />
            </div>
            <div>
              <InputLabel>Anlageform</InputLabel>
              <Select
                value={data.existingProvision.vlAnlageform}
                onChange={(v) => updateProvision({ vlAnlageform: v as 'fonds' | 'bausparen' | 'keine' })}
                options={[
                  { value: 'keine', label: 'Keine / noch nicht angelegt' },
                  { value: 'fonds', label: 'Aktienfonds (20% Zulage)' },
                  { value: 'bausparen', label: 'Bausparvertrag (9% Zulage)' },
                ]}
              />
            </div>
          </div>
        )}
      </Card>

      {/* Bausparen / Wohnungsbauprämie */}
      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center text-sm font-bold">W</span>
          Bausparen & Wohnungsbauprämie
        </h3>
        <div className="flex items-center justify-between mb-4">
          <div>
            <span className="font-medium text-gray-900">Bausparvertrag vorhanden</span>
            <p className="text-sm text-gray-500">10% Wohnungsbauprämie auf Eigenleistung möglich</p>
          </div>
          <Toggle
            checked={data.existingProvision.hatBausparvertrag}
            onChange={(v) => updateProvision({ hatBausparvertrag: v })}
          />
        </div>
        {data.existingProvision.hatBausparvertrag && (
          <div>
            <InputLabel>Jährliche Eigenleistung im Bausparvertrag</InputLabel>
            <Input
              type="number"
              value={data.existingProvision.bausparSparleistungJaehrlich}
              onChange={(e) => updateProvision({ bausparSparleistungJaehrlich: Number(e.target.value) })}
              suffix="€/Jahr"
              min={0}
              step={100}
            />
            <p className="text-xs text-gray-500 mt-1">
              Max. förderfähig: 700€ ledig / 1.400€ verheiratet. Einkommensgrenze: 35.000€ / 70.000€ (zvE)
            </p>
          </div>
        )}
      </Card>

      {/* Wohn-Riester */}
      {(data.immobilien?.immobilieGeplant || data.existingProvision.nutztWohnRiester) && (
        <Card className="p-4 border-blue-200 bg-blue-50">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-blue-200 text-blue-800 flex items-center justify-center text-sm font-bold">R</span>
            Wohn-Riester
          </h3>
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="font-medium text-gray-900">Nutze / plane Wohn-Riester</span>
              <p className="text-sm text-gray-500">Riester-Zulagen für selbstgenutztes Wohneigentum</p>
            </div>
            <Toggle
              checked={data.existingProvision.nutztWohnRiester}
              onChange={(v) => updateProvision({ nutztWohnRiester: v })}
            />
          </div>
          {data.existingProvision.nutztWohnRiester && (
            <div>
              <InputLabel>Kaufpreis / Investitionssumme</InputLabel>
              <Input
                type="number"
                value={data.existingProvision.wohnRiesterKaufpreis}
                onChange={(e) => updateProvision({ wohnRiesterKaufpreis: Number(e.target.value) })}
                suffix="€"
                min={0}
                step={10000}
              />
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

// ============================================
// Step: Immobilien & Wohnen
// ============================================

const KFW_ZIEL_OPTIONS: Array<{ value: 'kauf' | 'neubau' | 'sanierung' | 'heizung' | 'barrierefrei'; label: string }> = [
  { value: 'kauf', label: '🏠 Kauf einer Immobilie' },
  { value: 'neubau', label: '🔨 Neubau' },
  { value: 'sanierung', label: '🔧 Energetische Sanierung' },
  { value: 'heizung', label: '♨️ Heizungstausch' },
  { value: 'barrierefrei', label: '♿ Barrierereduzierung' },
];

function StepImmobilien({
  data,
  onChange,
}: {
  data: UserInput;
  onChange: (updates: Partial<UserInput>) => void;
}) {
  const updateImmobilien = (updates: Partial<UserInput['immobilien']>) => {
    onChange({ immobilien: { ...data.immobilien, ...updates } });
  };

  const toggleKfwZiel = (ziel: 'kauf' | 'neubau' | 'sanierung' | 'heizung' | 'barrierefrei') => {
    const current = data.immobilien.kfwZiele;
    const updated = current.includes(ziel)
      ? current.filter((z) => z !== ziel)
      : [...current, ziel];
    updateImmobilien({ kfwZiele: updated });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Immobilien & Wohnförderungen</h2>
        <p className="text-sm text-gray-500">
          KfW-Programme, §35a Haushaltsnahe Dienste und energetische Förderung
        </p>
      </div>

      {/* Immobilien Basis */}
      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-4">Immobiliensituation</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-medium text-gray-900">Immobilie vorhanden</span>
              <p className="text-sm text-gray-500">Selbst- oder fremdgenutzt</p>
            </div>
            <Toggle
              checked={data.immobilien.hatImmobilie}
              onChange={(v) => updateImmobilien({ hatImmobilie: v })}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <span className="font-medium text-gray-900">Immobilienkauf geplant</span>
              <p className="text-sm text-gray-500">In den nächsten Jahren</p>
            </div>
            <Toggle
              checked={data.immobilien.immobilieGeplant}
              onChange={(v) => updateImmobilien({ immobilieGeplant: v })}
            />
          </div>
          {(data.immobilien.hatImmobilie || data.immobilien.immobilieGeplant) && (
            <div className="flex items-center justify-between">
              <div>
                <span className="font-medium text-gray-900">Selbstgenutzt</span>
                <p className="text-sm text-gray-500">Für §35a, §35c, Wohn-Riester relevant</p>
              </div>
              <Toggle
                checked={data.immobilien.immobilieSelbstgenutzt}
                onChange={(v) => updateImmobilien({ immobilieSelbstgenutzt: v })}
              />
            </div>
          )}
        </div>

        {data.immobilien.hatImmobilie && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-100">
            <div>
              <InputLabel>Alter der Immobilie (Jahre)</InputLabel>
              <Input
                type="number"
                value={data.immobilien.immobilieAlterJahre}
                onChange={(e) => updateImmobilien({ immobilieAlterJahre: Number(e.target.value) })}
                suffix="Jahre"
                min={0}
                max={150}
              />
            </div>
            <div>
              <InputLabel>Kaufpreis / Wert</InputLabel>
              <Input
                type="number"
                value={data.immobilien.kaufpreis}
                onChange={(e) => updateImmobilien({ kaufpreis: Number(e.target.value) })}
                suffix="€"
                min={0}
                step={10000}
              />
            </div>
          </div>
        )}
      </Card>

      {/* §35a Haushaltsnahe Ausgaben */}
      {data.immobilien.immobilieSelbstgenutzt && (
        <Card className="p-4">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-sm font-bold">§</span>
            §35a Haushaltsnahe Dienste & Handwerker
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <InputLabel>Haushaltsnahe Dienstleistungen p.a.</InputLabel>
              <Input
                type="number"
                value={data.immobilien.haushaltsnaheAusgaben}
                onChange={(e) => updateImmobilien({ haushaltsnaheAusgaben: Number(e.target.value) })}
                suffix="€/Jahr"
                min={0}
                step={500}
              />
              <p className="text-xs text-gray-500 mt-1">
                Haushaltshilfe, Gartenpflege, Reinigung etc. – max. Abzug 4.000€ (20% von 20.000€)
              </p>
            </div>
            <div>
              <InputLabel>Handwerkerleistungen p.a.</InputLabel>
              <Input
                type="number"
                value={data.immobilien.handwerkerAusgaben}
                onChange={(e) => updateImmobilien({ handwerkerAusgaben: Number(e.target.value) })}
                suffix="€/Jahr"
                min={0}
                step={500}
              />
              <p className="text-xs text-gray-500 mt-1">
                Reparaturen, Renovierungen etc. – max. Abzug 1.200€ (20% von 6.000€)
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Sanierung & Energetik */}
      {data.immobilien.hatImmobilie && (
        <Card className="p-4">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-yellow-100 text-yellow-700 flex items-center justify-center text-sm font-bold">E</span>
            Sanierung & Energetik (§35c)
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-medium text-gray-900">Energiesanierung geplant</span>
                <p className="text-sm text-gray-500">Bis 40.000€ Steuerbonus über 3 Jahre (§35c)</p>
              </div>
              <Toggle
                checked={data.immobilien.sanierungGeplant}
                onChange={(v) => updateImmobilien({ sanierungGeplant: v })}
              />
            </div>
            {data.immobilien.sanierungGeplant && (
              <div>
                <InputLabel>Geplante Sanierungskosten</InputLabel>
                <Input
                  type="number"
                  value={data.immobilien.sanierungsKosten}
                  onChange={(e) => updateImmobilien({ sanierungsKosten: Number(e.target.value) })}
                  suffix="€"
                  min={0}
                  step={5000}
                />
                <p className="text-xs text-gray-500 mt-1">Max. förderfähig: 200.000€ (20% Steuerbonus = 40.000€)</p>
              </div>
            )}
            <div className="flex items-center justify-between">
              <div>
                <span className="font-medium text-gray-900">Heizungstausch (KfW 458)</span>
                <p className="text-sm text-gray-500">Bis 23.500€ Zuschuss möglich</p>
              </div>
              <Toggle
                checked={data.immobilien.heizungstausch}
                onChange={(v) => updateImmobilien({ heizungstausch: v })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <span className="font-medium text-gray-900">Barrierereduzierung</span>
                <p className="text-sm text-gray-500">KfW 159 Kredit oder KfW 455-B Zuschuss</p>
              </div>
              <Toggle
                checked={data.immobilien.barrierereduzierung}
                onChange={(v) => updateImmobilien({ barrierereduzierung: v })}
              />
            </div>
          </div>
        </Card>
      )}

      {/* KfW Programmfinder */}
      {(data.immobilien.hatImmobilie || data.immobilien.immobilieGeplant) && (
        <Card className="p-4">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-sm font-bold">K</span>
            KfW-Förderziele
          </h3>
          <p className="text-sm text-gray-500 mb-3">
            Wählen Sie Ihre Ziele – der Scanner zeigt passende KfW/BEG-Programme:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {KFW_ZIEL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggleKfwZiel(opt.value)}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors text-left',
                  data.immobilien.kfwZiele.includes(opt.value)
                    ? 'bg-indigo-50 border-indigo-400 text-indigo-800'
                    : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'
                )}
              >
                {data.immobilien.kfwZiele.includes(opt.value) && (
                  <CheckIcon className="w-4 h-4 text-indigo-600 shrink-0" />
                )}
                {opt.label}
              </button>
            ))}
          </div>

          {data.immobilien.kfwZiele.includes('neubau') && (
            <div className="mt-4">
              <InputLabel>Energieeffizienz-Standard</InputLabel>
              <Select
                value={data.immobilien.energieeffizienz}
                onChange={(v) => updateImmobilien({ energieeffizienz: v as UserInput['immobilien']['energieeffizienz'] })}
                options={[
                  { value: 'keine_angabe', label: 'Noch nicht bekannt' },
                  { value: 'eh40', label: 'Effizienzhaus 40 (höchste Förderung)' },
                  { value: 'eh55', label: 'Effizienzhaus 55' },
                  { value: 'eh70', label: 'Effizienzhaus 70' },
                  { value: 'eh85', label: 'Effizienzhaus 85' },
                ]}
              />
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

// ============================================
// Legal Pages (Impressum & Datenschutz)
// ============================================

function LegalModal({ type, onClose }: { type: 'impressum' | 'datenschutz'; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto z-10">
        <button
          onClick={onClose}
          className="sticky top-4 float-right mr-4 w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-700 transition-colors z-10"
        >
          ✕
        </button>
        <div className="p-6 md:p-8">
          {type === 'impressum' ? <ImpressumContent /> : <DatenschutzContent />}
        </div>
      </div>
    </div>
  );
}

function ImpressumContent() {
  return (
    <>
      <h2 className="text-xl font-bold text-gray-900 mb-4">Impressum</h2>
      <h3 className="font-semibold text-gray-800 mt-4 mb-2">Angaben gemäß § 5 DDG</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Jan Schlomski<br />
        Einzelunternehmer<br />
        Frohsinnstraße 11<br />
        63755 Alzenau<br />
        Deutschland
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Telefon: 0152 53180417<br />
        E-Mail: <a href="mailto:jan.schlomski@horbach.de" className="text-blue-600 hover:underline">jan.schlomski@horbach.de</a>
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: wird nicht geführt.<br />
        Handelsregistereintrag: keiner.
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Jan Schlomski<br />
        Frohsinnstraße 11<br />
        63755 Alzenau
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">Tätigkeit</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Über diese Website werden ausschließlich unverbindliche Anfragen zur Kontaktaufnahme entgegengenommen.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Die vom Nutzer übermittelten Daten werden zur weiteren Bearbeitung an selbstständige Finanz- oder Versicherungsexperten weitergeleitet.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Der Betreiber dieser Website tritt nicht als Versicherungsvermittler oder Finanzberater auf. Es erfolgt keine eigene Beratung, keine Vermittlung von Versicherungs- oder Finanzprodukten und keine Produktempfehlung.
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">Haftungshinweis</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Die bereitgestellten Inhalte und Berechnungen stellen unverbindliche Modellrechnungen dar und dienen ausschließlich der allgemeinen Information. Sie ersetzen keine individuelle steuerliche oder rechtliche Beratung.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Trotz sorgfältiger Erstellung wird keine Gewähr für die Richtigkeit, Vollständigkeit und Aktualität der Inhalte übernommen.
      </p>
    </>
  );
}

function DatenschutzContent() {
  return (
    <>
      <h2 className="text-xl font-bold text-gray-900 mb-4">Datenschutzerklärung</h2>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">1. Verantwortlicher</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Jan Schlomski<br />
        Einzelunternehmer<br />
        Frohsinnstraße 11<br />
        63755 Alzenau<br />
        Deutschland<br />
        E-Mail: <a href="mailto:jan.schlomski@horbach.de" className="text-blue-600 hover:underline">jan.schlomski@horbach.de</a><br />
        Telefon: 0152 53180417
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">2. Erhebung und Speicherung personenbezogener Daten</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Personenbezogene Daten werden ausschließlich erhoben, wenn Sie das Kontaktformular („Jetzt Zulagen sichern") aktiv absenden.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Die Nutzung des Rechners selbst erfolgt ohne Speicherung personenbezogener Daten.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">Folgende Daten werden verarbeitet:</p>
      <ul className="text-sm text-gray-700 list-disc list-inside space-y-1 mt-2">
        <li>Vor- und Nachname</li>
        <li>Telefonnummer</li>
        <li>E-Mail-Adresse (optional)</li>
        <li>Alter</li>
        <li>Beruf</li>
        <li>Bruttoeinkommen</li>
        <li>Familienstand</li>
        <li>Anzahl der Kinder</li>
        <li>Angaben zum Vorsorgestatus (Riester, Rürup, bAV)</li>
        <li>Berechnete Förderwerte</li>
        <li>Analyse-Ergebnisse und individuelle Empfehlungen</li>
      </ul>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Pflichtangaben sind zur Durchführung der individuellen Analyse erforderlich. Ohne diese Angaben kann keine persönliche Beratung erfolgen.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Die Daten werden unmittelbar von Ihnen selbst im Rahmen der Eingabe erhoben.
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">3. Zweck und Rechtsgrundlage der Verarbeitung</h3>
      <p className="text-sm text-gray-700 leading-relaxed">Die Verarbeitung erfolgt zu folgenden Zwecken:</p>
      <ul className="text-sm text-gray-700 list-disc list-inside space-y-1 mt-2">
        <li>Durchführung einer individuellen Förderanalyse</li>
        <li>Vorbereitung und Durchführung einer Finanzberatung</li>
        <li>Telefonische Kontaktaufnahme zur persönlichen Beratung</li>
      </ul>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">Rechtsgrundlagen:</p>
      <ul className="text-sm text-gray-700 list-disc list-inside space-y-1 mt-2">
        <li>Art. 6 Abs. 1 lit. a DSGVO (Einwilligung)</li>
        <li>Art. 6 Abs. 1 lit. b DSGVO (Vertragsanbahnung)</li>
      </ul>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Die telefonische Kontaktaufnahme erfolgt ausschließlich auf Grundlage Ihrer ausdrücklichen Einwilligung gemäß Art. 6 Abs. 1 lit. a DSGVO in Verbindung mit § 7 Abs. 2 Nr. 2 UWG.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Die Einwilligung ist freiwillig und kann jederzeit mit Wirkung für die Zukunft widerrufen werden.
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">4. Weitergabe von Daten</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Eine Weitergabe Ihrer personenbezogenen Daten an Dritte erfolgt nicht.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Eine Übermittlung erfolgt ausschließlich an technische Dienstleister (Hosting- und Speicherdienstleister), die im Rahmen einer Auftragsverarbeitung gemäß Art. 28 DSGVO tätig sind.
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">5. Speicherung und Speicherdauer</h3>
      <p className="text-sm text-gray-700 leading-relaxed">Die Speicherung erfolgt:</p>
      <ul className="text-sm text-gray-700 list-disc list-inside space-y-1 mt-2">
        <li>Bei Nichtzustandekommen eines Vertragsverhältnisses: bis zu drei Jahre ab Ende des Jahres der Anfrage zur Wahrung möglicher rechtlicher Ansprüche.</li>
        <li>Bei Zustandekommen eines Vertragsverhältnisses: entsprechend der gesetzlichen Aufbewahrungsfristen (in der Regel 6 bis 10 Jahre).</li>
        <li>Server-Log-Daten werden spätestens nach 14 Tagen gelöscht.</li>
      </ul>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">6. Hosting</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Die Website wird über <strong>Vercel Inc.</strong>, 340 S Lemon Ave #4133, Walnut, CA 91789, USA bereitgestellt.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">Dabei werden technisch notwendige Server-Log-Daten verarbeitet:</p>
      <ul className="text-sm text-gray-700 list-disc list-inside space-y-1 mt-2">
        <li>IP-Adresse</li>
        <li>Browsertyp</li>
        <li>Betriebssystem</li>
        <li>Datum und Uhrzeit des Zugriffs</li>
        <li>Aufgerufene Seiten</li>
      </ul>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einem sicheren und stabilen Betrieb der Website).
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">7. Speicherung in Google Sheets</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Die erfassten Daten werden in Google Sheets gespeichert. Anbieter ist:
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        <strong>Google Ireland Limited</strong><br />
        Gordon House<br />
        Barrow Street<br />
        Dublin 4, Irland
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Eine Verarbeitung kann auch auf Servern der Google LLC, 1600 Amphitheatre Parkway, Mountain View, CA 94043, USA erfolgen.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Die Übermittlung erfolgt auf Grundlage von EU-Standardvertragsklauseln gemäß Art. 46 DSGVO.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Es kann nicht ausgeschlossen werden, dass US-Behörden auf Grundlage nationaler Sicherheitsgesetze Zugriff auf Daten erhalten, ohne dass hiergegen effektive Rechtsbehelfe bestehen.
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">8. Drittlandübermittlung</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Sowohl Google als auch Vercel können Daten in die USA übertragen.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Die Übermittlung erfolgt auf Grundlage von EU-Standardvertragsklauseln gemäß Art. 46 DSGVO.
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">9. Pflicht zur Bereitstellung</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Die Bereitstellung der Daten ist freiwillig.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Ohne die Angabe der erforderlichen Daten kann jedoch keine individuelle Beratung erfolgen.
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">10. Betroffenenrechte</h3>
      <p className="text-sm text-gray-700 leading-relaxed">Sie haben das Recht auf:</p>
      <ul className="text-sm text-gray-700 list-disc list-inside space-y-1 mt-2">
        <li>Auskunft (Art. 15 DSGVO)</li>
        <li>Berichtigung (Art. 16 DSGVO)</li>
        <li>Löschung (Art. 17 DSGVO)</li>
        <li>Einschränkung der Verarbeitung (Art. 18 DSGVO)</li>
        <li>Datenübertragbarkeit (Art. 20 DSGVO)</li>
        <li>Widerspruch (Art. 21 DSGVO)</li>
        <li>Beschwerde bei einer Aufsichtsbehörde (Art. 77 DSGVO)</li>
      </ul>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">Zuständige Aufsichtsbehörde:</p>
      <p className="text-sm text-gray-700 leading-relaxed mt-1">
        Bayerisches Landesamt für Datenschutzaufsicht (BayLDA)<br />
        Promenade 18<br />
        91522 Ansbach<br />
        <a href="https://www.lda.bayern.de" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">www.lda.bayern.de</a>
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">11. Widerruf der Einwilligung</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Eine erteilte Einwilligung kann jederzeit mit Wirkung für die Zukunft per E-Mail an <a href="mailto:jan.schlomski@horbach.de" className="text-blue-600 hover:underline">jan.schlomski@horbach.de</a> widerrufen werden.
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">12. Keine Tracking- oder Marketing-Cookies</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Diese Website verwendet keine Tracking- oder Marketing-Cookies.
      </p>
      <p className="text-sm text-gray-700 leading-relaxed mt-2">
        Es werden keine Analyse- oder Profiling-Tools eingesetzt.
      </p>

      <h3 className="font-semibold text-gray-800 mt-4 mb-2">13. Automatisierte Entscheidungsfindung</h3>
      <p className="text-sm text-gray-700 leading-relaxed">
        Eine automatisierte Entscheidungsfindung im Sinne von Art. 22 DSGVO findet nicht statt.
      </p>

      <p className="text-xs text-gray-400 mt-6">Stand: Februar 2026</p>
    </>
  );
}

// ============================================
// Lead-Gen CTA Component
// ============================================

// Google Apps Script Webhook URL – hier deine URL eintragen
const GOOGLE_SHEETS_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbw7lnoNcxQYsscwspwf-d9xjnEzUAdheTZ8cSILcYk3AUmc37x30cjwMNa2arFhlIdKxA/exec';

function LeadGenCTA({ result, userInput, onShowDatenschutz }: { result: ScanResult; userInput: UserInput; onShowDatenschutz: () => void }) {
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    vorname: '',
    nachname: '',
    telefon: '',
    email: '',
    datenschutz: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.datenschutz || isSubmitting) return;
    setIsSubmitting(true);

    // Empfehlungen als Text
    const topEmpfehlungen = result.recommendations
      .filter(r => r.priority !== 'low')
      .map(r => `${r.title} (${Math.round(r.annualBenefit)} Euro/Jahr)`)
      .join(', ');

    // Vorsorge-Status
    const vorsorgeStatus = [
      userInput.existingProvision.riesterMonthlyContribution > 0 ? 'Riester: Ja' : 'Riester: Nein',
      userInput.existingProvision.ruerupMonthlyContribution > 0 ? 'Ruerup: Ja' : 'Ruerup: Nein',
      userInput.existingProvision.bavMonthlyContribution > 0 ? 'bAV: Ja' : 'bAV: Nein',
    ].join(', ');

    // Beruf-Mapping
    const berufMap: Record<string, string> = {
      employee: 'Angestellt',
      self_employed: 'Selbststaendig',
      civil_servant: 'Beamter',
    };

    const familienstandMap: Record<string, string> = {
      single: 'Ledig',
      married: 'Verheiratet',
    };

    const payload = {
      datum: new Date().toLocaleString('de-DE'),
      vorname: formData.vorname,
      nachname: formData.nachname,
      email: formData.email,
      telefon: formData.telefon,
      alter: result.inputSummary.age,
      beruf: berufMap[userInput.employmentType] || userInput.employmentType,
      bruttoeinkommen: Math.round(result.inputSummary.grossIncome),
      familienstand: familienstandMap[userInput.maritalStatus] || userInput.maritalStatus,
      kinder: userInput.children.length,
      vorsorgeStatus: vorsorgeStatus,
      ungenutzeFoerderung: Math.round(result.summary.totalUnusedSubsidy),
      gesamtverlustBisRente: Math.round(result.lifetimeProjection.totalLifetimeLoss),
      ausnutzungsgrad: Math.round(result.summary.utilizationPercent),
      topEmpfehlungen: topEmpfehlungen,
    };

    try {
      if (GOOGLE_SHEETS_WEBHOOK_URL) {
        await fetch(GOOGLE_SHEETS_WEBHOOK_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
      console.log('Lead submitted:', payload);
    } catch (err) {
      console.error('Webhook error:', err);
    }

    setSubmitted(true);
    setIsSubmitting(false);
  };

  if (submitted && !showModal) {
    return (
      <Card className="p-6 text-center shadow-lg border-2 border-green-100">
        <CheckIcon className="w-14 h-14 text-green-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-gray-900 mb-2">Vielen Dank! Ihr Ergebnis wurde gespeichert.</h3>

        <div className="text-left bg-gray-50 rounded-xl p-5 mt-5">
          <p className="font-bold text-gray-900 mb-3 border-b border-gray-200 pb-2">Nächster Schritt</p>
          <ul className="space-y-3 text-[15px] text-gray-700">
            <li className="flex items-start gap-3">
              <span className="text-lg leading-tight">1️⃣</span>
              <span className="leading-tight pt-0.5">Wir prüfen Ihre Angaben aus dem Förder-Scanner</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-lg leading-tight">2️⃣</span>
              <span className="leading-tight pt-0.5">Ein Experte meldet sich innerhalb von 24 Stunden kurz telefonisch</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-lg leading-tight">3️⃣</span>
              <span className="leading-tight pt-0.5">Sie erfahren, wie viel Förderung Sie sich wirklich sichern können</span>
            </li>
          </ul>
        </div>
      </Card>
    );
  }

  return (
    <>
      <div className="flex flex-col items-center">
        <button
          onClick={() => setShowModal(true)}
          className="w-full py-4 px-6 bg-red-600 hover:bg-red-700 text-white font-black text-xl tracking-wider rounded-xl shadow-lg hover:shadow-xl transition-all transform hover:scale-[1.02] uppercase"
        >
          ERGEBNIS SICHERN
        </button>
        <span className="text-xs text-gray-500 mt-2">kostenlos und unverbindlich</span>
      </div>

      {/* Modal Overlay */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => !submitted && setShowModal(false)}
          />
          {/* Modal Content */}
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto z-10">
            {/* Close Button */}
            {!submitted && (
              <button
                onClick={() => setShowModal(false)}
                className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-700 transition-colors"
              >
                ✕
              </button>
            )}

            {submitted ? (
              <div className="p-8 text-center">
                <CheckIcon className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Vielen Dank! Ihr Ergebnis wurde gespeichert.</h3>

                <div className="text-left bg-gray-50 rounded-xl p-6 mt-6 mb-8">
                  <p className="font-bold text-gray-900 mb-4 border-b border-gray-200 pb-2">Nächster Schritt</p>
                  <ul className="space-y-4 text-base text-gray-700">
                    <li className="flex items-start gap-3">
                      <span className="text-xl leading-snug">1️⃣</span>
                      <span className="leading-snug pt-0.5">Wir prüfen Ihre Angaben aus dem Förder-Scanner</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-xl leading-snug">2️⃣</span>
                      <span className="leading-snug pt-0.5">Ein Experte meldet sich innerhalb von 24 Stunden kurz telefonisch</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="text-xl leading-snug">3️⃣</span>
                      <span className="leading-snug pt-0.5">Sie erfahren, wie viel Förderung Sie sich sichern können</span>
                    </li>
                  </ul>
                </div>

                <button
                  onClick={() => setShowModal(false)}
                  className="px-8 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium rounded-xl transition-colors"
                >
                  Schließen
                </button>
              </div>
            ) : (
              <div className="p-8">
                <h3 className="text-xl font-bold text-gray-900 mb-1">Ergebnis sichern</h3>
                <p className="text-sm text-gray-500 mb-6">
                  Tragen Sie sich kurz ein – wir prüfen, wie viel Förderung Sie sichern können.
                </p>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <InputLabel required>Vorname</InputLabel>
                      <Input
                        type="text"
                        value={formData.vorname}
                        onChange={(e) => setFormData(prev => ({ ...prev, vorname: e.target.value }))}
                        placeholder="Max"
                        required
                      />
                    </div>
                    <div>
                      <InputLabel required>Nachname</InputLabel>
                      <Input
                        type="text"
                        value={formData.nachname}
                        onChange={(e) => setFormData(prev => ({ ...prev, nachname: e.target.value }))}
                        placeholder="Mustermann"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <InputLabel required>Telefonnummer</InputLabel>
                    <Input
                      type="tel"
                      value={formData.telefon}
                      onChange={(e) => setFormData(prev => ({ ...prev, telefon: e.target.value }))}
                      placeholder="+49 123 4567890"
                      required
                    />
                  </div>
                  <div>
                    <InputLabel>E-Mail (optional)</InputLabel>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="max@beispiel.de"
                    />
                  </div>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.datenschutz}
                      onChange={(e) => setFormData(prev => ({ ...prev, datenschutz: e.target.checked }))}
                      className="mt-1 w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                      required
                    />
                    <span className="text-sm text-gray-600">
                      Ich akzeptiere die <button type="button" onClick={onShowDatenschutz} className="text-blue-600 underline hover:text-blue-700">Datenschutzbestimmungen</button>.
                    </span>
                  </label>
                  <button
                    type="submit"
                    disabled={isSubmitting || !formData.datenschutz || !formData.vorname || !formData.nachname || !formData.telefon}
                    className="w-full py-3 px-6 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold text-lg rounded-xl shadow-lg hover:shadow-xl transition-all uppercase tracking-wide"
                  >
                    {isSubmitting ? 'WIRD GESENDET...' : 'FÖRDERUNG JETZT SICHERN'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ============================================
// Result Dashboard
// ============================================

function ResultDashboard({ result, userInput, onShowDatenschutz }: { result: ScanResult; userInput: UserInput; onShowDatenschutz: () => void }) {
  const [activeTab, setActiveTab] = useState<'overview' | 'details' | 'recommendations'>('overview');
  const blur = (px: number) => ({ filter: `blur(${px}px)` });

  return (
    <div className="space-y-6">
      {/* Header mit Zusammenfassung */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 text-center">
          <p className="text-sm text-gray-500">Maximale Förderung</p>
          <p className="text-2xl font-bold text-gray-900">
            {formatCurrency(result.summary.totalMaxSubsidy)}
          </p>
          <p className="text-xs text-gray-500">pro Jahr (alle Kategorien)</p>
        </Card>
        <Card className="p-4 text-center bg-red-50 border-red-200">
          <p className="text-sm text-red-600">Ungenutzte Förderung</p>
          <p className="text-2xl font-bold text-red-600">
            {formatCurrency(result.summary.totalUnusedSubsidy)}
          </p>
          <p className="text-xs text-red-500">pro Jahr (inkl. einmalige)</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-sm text-gray-500">Ausnutzungsgrad</p>
          <p className="text-2xl font-bold text-gray-900">
            {formatPercent(result.summary.utilizationPercent, 0)}
          </p>
          <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#059669] rounded-full"
              style={{ width: `${Math.min(100, result.summary.utilizationPercent)}%` }}
            />
          </div>
        </Card>
      </div>

      {/* Aufschlüsselung: Wiederkehrend vs. Einmalig */}
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">Wiederkehrende Förderungen (jährlich)</p>
            <p className="text-xs text-gray-500 select-none" style={blur(4)}>Riester, Rürup, bAV, VL, Wohnungsbauprämie, Pflege-Bahr</p>
          </div>
          <p className="text-lg font-bold text-red-600">
            {formatCurrency(result.lifetimeProjection.annualTotalLoss)}/Jahr
          </p>
        </div>
        <div className="border-t border-gray-100 mt-3 pt-3 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">Einmalige/situative Förderungen</p>
            <p className="text-xs text-gray-500 select-none" style={blur(4)}>§35a Haushaltsnahe Dienste, §35c Sanierung (abhängig von Ausgaben)</p>
          </div>
          <p className="text-lg font-bold text-amber-600">
            {formatCurrency(result.summary.totalUnusedSubsidy - result.lifetimeProjection.annualTotalLoss)}/Jahr
          </p>
        </div>
      </Card>

      {/* Conversion Alerts */}
      {result.conversionTriggers
        .filter(t => t.triggered && t.type !== 'high_loss' && t.type !== 'no_provision')
        .map((trigger, idx) => (
          <Alert
            key={idx}
            type={trigger.urgency === 'critical' ? 'error' : trigger.urgency === 'important' ? 'warning' : 'info'}
            title={trigger.type === 'low_utilization' ? 'Niedrige Förderausnutzung' : 'Optimierungspotenzial'}
          >
            {trigger.message}
          </Alert>
        ))}

      {/* Lebenszeitverlust */}
      <Card className="p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Lebenszeitverlust bis zur Rente</h3>


        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="text-center">
            <p className="text-sm text-gray-500 mb-1">Jahre bis Rente</p>
            <p className="text-3xl font-bold text-gray-900">{result.lifetimeProjection.yearsToRetirement}</p>
          </div>
          <div className="text-center bg-red-50 rounded-lg p-4">
            <p className="text-sm text-red-600 mb-1">Gesamtverlust bis Rente</p>
            <p className="text-3xl font-bold text-red-600">{formatCurrency(result.lifetimeProjection.totalLifetimeLoss)}</p>
            <p className="text-xs text-red-500">inkl. {result.inputSummary.yearsToRetirement} Jahre × 7,5% Rendite (MSCI World Ø)</p>
          </div>
        </div>

        {/* Mini-Chart */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-500">Vermögensentwicklung</span>
            <div className="flex gap-4 text-xs">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-gray-400" /> Aktuell
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded-full bg-[#059669]" /> Optimiert
              </span>
            </div>
          </div>
          <div className="h-48 relative">
            <svg viewBox="0 0 100 50" className="w-full h-full" preserveAspectRatio="none">
              {/* Current Scenario */}
              <polyline
                fill="none"
                stroke="#9ca3af"
                strokeWidth="0.5"
                points={result.lifetimeProjection.yearlyProjection.map((p, i) => {
                  const x = (i / (result.lifetimeProjection.yearlyProjection.length - 1)) * 100;
                  const maxVal = Math.max(...result.lifetimeProjection.yearlyProjection.map(pp => pp.optimizedScenario));
                  const y = 50 - (p.currentScenario / maxVal) * 45;
                  return `${x},${y}`;
                }).join(' ')}
              />
              {/* Optimized Scenario */}
              <polyline
                fill="none"
                stroke="#059669"
                strokeWidth="0.5"
                points={result.lifetimeProjection.yearlyProjection.map((p, i) => {
                  const x = (i / (result.lifetimeProjection.yearlyProjection.length - 1)) * 100;
                  const maxVal = Math.max(...result.lifetimeProjection.yearlyProjection.map(pp => pp.optimizedScenario));
                  const y = 50 - (p.optimizedScenario / maxVal) * 45;
                  return `${x},${y}`;
                }).join(' ')}
              />
            </svg>
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-1">
            <span>Heute</span>
            <span>Rente ({result.inputSummary.age + result.lifetimeProjection.yearsToRetirement} Jahre)</span>
          </div>
          <div className="mt-4 flex justify-between items-center p-3 bg-green-50 rounded-lg">
            <span className="text-sm text-green-700">Zusätzliches Rentenkapital bei Optimierung:</span>
            <span className="font-bold text-green-700">{formatCurrency(result.lifetimeProjection.additionalRetirementCapital)}</span>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 overflow-x-auto">
        {[
          { id: 'overview', label: 'Übersicht' },
          { id: 'details', label: 'Details' },
          { id: 'recommendations', label: 'Empfehlungen' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={cn(
              'px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap',
              activeTab === tab.id
                ? 'border-[#059669] text-[#059669]'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            {tab.label}
            {tab.id === 'recommendations' && result.recommendations.filter(r => r.priority !== 'low' && r.annualBenefit > 0).length > 0 && (
              <Badge variant="error" size="sm" className="ml-2">
                {result.recommendations.filter(r => r.priority !== 'low' && r.annualBenefit > 0).length}
              </Badge>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Riester */}
          {result.riester.eligible && (
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900 select-none" style={blur(4)}>Riester-Rente</h4>
                <div style={blur(3)} className="select-none">
                  <Badge variant="success">Berechtigt</Badge>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>Grundzulage</span>
                  <span className="font-medium">{formatCurrency(result.riester.basicAllowance)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>Kinderzulagen</span>
                  <span className="font-medium">{formatCurrency(result.riester.childAllowances)}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="text-gray-500">Ungenutzt</span>
                  <span className="font-medium text-red-600">{formatCurrency(result.riester.totalUnusedBenefit)}</span>
                </div>
              </div>
            </Card>
          )}

          {/* Rürup */}
          {result.ruerup.eligible && result.ruerup.unusedTaxBenefit > 0 && (
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900 select-none" style={blur(4)}>Rürup / Basisrente</h4>
                <div style={blur(3)} className="select-none">
                  <Badge variant="success">Empfohlen</Badge>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>Steuerersparnis</span>
                  <span className="font-medium">{formatCurrency(result.ruerup.taxSaving)}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="text-gray-500">Ungenutzt</span>
                  <span className="font-medium text-red-600">{formatCurrency(result.ruerup.unusedTaxBenefit)}</span>
                </div>
              </div>
            </Card>
          )}

          {/* bAV */}
          {result.bav.eligible && (
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900 select-none" style={blur(4)}>Betriebliche Altersvorsorge</h4>
                <div style={blur(3)} className="select-none">
                  <Badge variant="success">Verfügbar</Badge>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>Steuerersparnis</span>
                  <span className="font-medium">{formatCurrency(result.bav.taxSaving)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>SV-Ersparnis</span>
                  <span className="font-medium">{formatCurrency(result.bav.socialSecuritySaving)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>AG-Zuschuss</span>
                  <span className="font-medium">{formatCurrency(result.bav.employerSubsidy)}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="text-gray-500">Ungenutzt</span>
                  <span className="font-medium text-red-600">{formatCurrency(result.bav.unusedBenefit)}</span>
                </div>
              </div>
            </Card>
          )}

          {/* Pflege-Bahr */}
          {result.pflegeBahr.unusedSubsidy > 0 && (
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900 select-none" style={blur(4)}>Pflege-Bahr</h4>
                <div style={blur(3)} className="select-none">
                  <Badge variant={result.pflegeBahr.currentlyUsed ? 'success' : 'warning'}>
                    {result.pflegeBahr.currentlyUsed ? 'Aktiv' : 'Nicht genutzt'}
                  </Badge>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>Jährliche Zulage</span>
                  <span className="font-medium">{formatCurrency(result.pflegeBahr.annualSubsidy)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>Mindestbeitrag</span>
                  <span className="font-medium">{formatCurrency(result.pflegeBahr.minMonthlyPremium)}/Monat</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="text-gray-500">Ungenutzt</span>
                  <span className="font-medium text-red-600">{formatCurrency(result.pflegeBahr.unusedSubsidy)}</span>
                </div>
              </div>
            </Card>
          )}

          {/* VL & Sparzulagen */}
          {result.vlSummary.eligible && result.vlSummary.gesamtUngenutzt > 0 && (
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900 select-none" style={blur(4)}>VL & Sparzulagen</h4>
                <div style={blur(3)} className="select-none">
                  <Badge variant="success">Förderfähig</Badge>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>Max. Arbeitnehmersparzulage</span>
                  <span className="font-medium">{formatCurrency(result.vlSummary.gesamtZulageMax)}/Jahr</span>
                </div>

                <div className="flex justify-between border-t pt-2">
                  <span className="text-gray-500">Ungenutzt</span>
                  <span className="font-medium text-red-600">{formatCurrency(result.vlSummary.gesamtUngenutzt)}</span>
                </div>
              </div>
            </Card>
          )}

          {/* Wohnungsbauprämie */}
          {result.wohnungsbauSummary.eligible && result.wohnungsbauSummary.ungenutztePraemie > 0 && (
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900 select-none" style={blur(4)}>Wohnungsbauprämie</h4>
                <div style={blur(3)} className="select-none">
                  <Badge variant="success">Berechtigt</Badge>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>Max. Prämie</span>
                  <span className="font-medium">{formatCurrency(result.wohnungsbauSummary.maxPraemie)}/Jahr</span>
                </div>

                <div className="flex justify-between border-t pt-2">
                  <span className="text-gray-500">Ungenutzt</span>
                  <span className="font-medium text-red-600">{formatCurrency(result.wohnungsbauSummary.ungenutztePraemie)}</span>
                </div>
              </div>
            </Card>
          )}

          {/* §35a Haushaltsnahe Dienste */}
          {result.para35aSummary.ungenutzt > 0 && (
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900 select-none" style={blur(4)}>§35a Haushaltsnahe Dienste</h4>
                <div style={blur(3)} className="select-none">
                  <Badge variant={result.para35aSummary.gesamtAbzug > 0 ? 'success' : 'default'}>
                    {result.para35aSummary.gesamtAbzug > 0 ? 'Aktiv' : 'Nicht genutzt'}
                  </Badge>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>Max. Steuerrabatt</span>
                  <span className="font-medium">{formatCurrency(result.para35aSummary.maxMoeglich)}/Jahr</span>
                </div>

                <div className="flex justify-between border-t pt-2">
                  <span className="text-gray-500">Ungenutzt</span>
                  <span className="font-medium text-red-600">{formatCurrency(result.para35aSummary.ungenutzt)}</span>
                </div>
              </div>
            </Card>
          )}

          {/* §35c Energetische Sanierung */}
          {result.para35cSummary.eligible && result.para35cSummary.ungenutzt > 0 && (
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900 select-none" style={blur(4)}>§35c Energetische Sanierung</h4>
                <div style={blur(3)} className="select-none">
                  <Badge variant="success">Möglich</Badge>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>Steuerbonus max./Jahr</span>
                  <span className="font-medium">{formatCurrency(result.para35cSummary.maxProJahr)}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="text-gray-500">Ungenutzt</span>
                  <span className="font-medium text-red-600">{formatCurrency(result.para35cSummary.ungenutzt)}</span>
                </div>
              </div>

            </Card>
          )}

          {/* Wohn-Riester */}
          {result.wohnRiester && result.wohnRiester.eligible && (
            <Card className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900 select-none" style={blur(4)}>Wohn-Riester</h4>
                <div style={blur(3)} className="select-none">
                  <Badge variant={result.wohnRiester.eligible ? 'success' : 'warning'}>
                    {result.wohnRiester.eligible ? 'Berechtigt' : 'Nicht berechtigt'}
                  </Badge>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>Gesamtzulagen/Jahr</span>
                  <span className="font-medium">{formatCurrency(result.wohnRiester.gesamtZulagen)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 select-none" style={blur(4)}>Steuerersparnis</span>
                  <span className="font-medium">{formatCurrency(result.wohnRiester.steuerersparnis)}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="text-gray-500">Ungenutzt</span>
                  <span className="font-medium text-red-600">{formatCurrency(result.wohnRiester.gesamtZulagen + result.wohnRiester.steuerersparnis)}</span>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'details' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm md:text-base">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-2 md:px-4 py-2 md:py-3 text-left text-[10px] md:text-xs font-semibold text-gray-500 uppercase">Förderung</th>
                  <th className="px-2 md:px-4 py-2 md:py-3 text-right text-[10px] md:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">Max.</th>
                  <th className="px-2 md:px-4 py-2 md:py-3 text-right text-[10px] md:text-xs font-semibold text-gray-500 uppercase">Genutzt</th>
                  <th className="px-2 md:px-4 py-2 md:py-3 text-right text-[10px] md:text-xs font-semibold text-gray-500 uppercase">Verlust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {result.subsidyDetails.map((detail) => (
                  <tr key={detail.id} className={!detail.eligible ? 'opacity-50' : ''}>
                    <td className="px-2 md:px-4 py-2 md:py-3">
                      <div className="font-medium text-gray-900 select-none text-xs md:text-sm" style={blur(4)}>{detail.name}</div>
                      <div className="text-[10px] md:text-xs text-gray-500 select-none hidden md:block" style={blur(4)}>{detail.description}</div>
                    </td>
                    <td className="px-2 md:px-4 py-2 md:py-3 text-right font-medium text-xs md:text-sm whitespace-nowrap">
                      {formatCurrency(detail.maxAnnualSubsidy)}
                    </td>
                    <td className="px-2 md:px-4 py-2 md:py-3 text-right text-[#059669] font-medium text-xs md:text-sm whitespace-nowrap">
                      {formatCurrency(detail.currentlyUsedSubsidy)}
                    </td>
                    <td className="px-2 md:px-4 py-2 md:py-3 text-right text-red-600 font-medium text-xs md:text-sm whitespace-nowrap">
                      {detail.unusedSubsidy > 0 ? formatCurrency(detail.unusedSubsidy) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50 font-semibold">
                <tr>
                  <td className="px-2 md:px-4 py-2 md:py-3 text-xs md:text-sm">Gesamt</td>
                  <td className="px-2 md:px-4 py-2 md:py-3 text-right text-xs md:text-sm whitespace-nowrap">{formatCurrency(result.summary.totalMaxSubsidy)}</td>
                  <td className="px-2 md:px-4 py-2 md:py-3 text-right text-[#059669] text-xs md:text-sm whitespace-nowrap">{formatCurrency(result.summary.totalUsedSubsidy)}</td>
                  <td className="px-2 md:px-4 py-2 md:py-3 text-right text-red-600 text-xs md:text-sm whitespace-nowrap">{formatCurrency(result.summary.totalUnusedSubsidy)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
      )}

      {activeTab === 'recommendations' && (
        <div className="space-y-4">
          {result.recommendations.length === 0 ? (
            <Card className="p-8 text-center">
              <CheckIcon className="w-12 h-12 text-green-500 mx-auto mb-3" />
              <h4 className="font-semibold text-gray-900">Hervorragend!</h4>
              <p className="text-sm text-gray-500 mt-1">
                Sie nutzen Ihre Fördermöglichkeiten bereits optimal.
              </p>
            </Card>
          ) : (
            result.recommendations.filter(rec => rec.priority !== 'low' && rec.annualBenefit > 0).map((rec) => (
              <RecommendationCard key={rec.id} recommendation={rec} />
            ))
          )}
        </div>
      )}


      {/* Disclaimer */}
      <Alert type="info" title="Rechtlicher Hinweis">
        <p>
          Diese Berechnung ist eine <strong>Modellrechnung</strong> auf Basis Ihrer Angaben und
          aktueller Förderregeln (Stand 2026). Sie ersetzt keine individuelle Steuer- oder
          Finanzberatung. Förderrecht und Steuergesetze können sich ändern.
        </p>
      </Alert>

      {/* CTA Text */}
      <div className="text-center pt-4 pb-2">
        <h3 className="text-xl font-bold text-gray-900 mb-2">Viele Berufstätige lassen jedes Jahr mehrere tausend Euro Förderung ungenutzt.</h3>
        <p className="text-gray-600">Prüfen Sie jetzt, wie viel Ihnen zusteht.</p>
      </div>

      {/* CTA */}
      <LeadGenCTA result={result} userInput={userInput} onShowDatenschutz={onShowDatenschutz} />
    </div>
  );
}

function RecommendationCard({ recommendation }: { recommendation: OptimizationRecommendation }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const blur = (px: number) => ({ filter: `blur(${px}px)` });

  const priorityColors = {
    high: 'border-red-300 bg-red-50',
    medium: 'border-amber-300 bg-amber-50',
    low: 'border-blue-300 bg-blue-50',
  };

  const priorityLabels = {
    high: { label: 'Hohe Priorität', variant: 'error' as const },
    medium: { label: 'Mittlere Priorität', variant: 'warning' as const },
    low: { label: 'Niedrige Priorität', variant: 'info' as const },
  };

  return (
    <Card className={cn('p-4 border-l-4', priorityColors[recommendation.priority])}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant={priorityLabels[recommendation.priority].variant} size="sm">
              {priorityLabels[recommendation.priority].label}
            </Badge>
            <span className="select-none" style={blur(4)}><Badge size="sm">{recommendation.category.toUpperCase()}</Badge></span>
          </div>
          <h4 className="font-semibold text-gray-900 select-none" style={blur(4)}>{recommendation.title}</h4>
          <p className="text-sm text-gray-600 mt-1 select-none" style={blur(4)}>{recommendation.description}</p>

          <div className="grid grid-cols-2 gap-4 mt-4">
            <div>
              <p className="text-xs text-gray-500">Jährlicher Vorteil</p>
              <p className="font-semibold text-[#059669]">{formatCurrency(recommendation.annualBenefit)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Bis zur Rente</p>
              <p className="font-semibold text-[#059669]">{formatCurrency(recommendation.lifetimeBenefit)}</p>
            </div>
          </div>

          {isExpanded && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-sm font-medium text-gray-900 mb-2">Umsetzungsschritte:</p>
              <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
                {recommendation.implementationSteps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronDownIcon className={cn('w-5 h-5 text-gray-500 transition-transform', isExpanded && 'rotate-180')} />
        </button>
      </div>
    </Card>
  );
}

// ============================================
// Main Component
// ============================================

export function FoerderScanner() {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<UserInput>(DEFAULT_USER_INPUT);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [legalModal, setLegalModal] = useState<'impressum' | 'datenschutz' | null>(null);

  const updateFormData = (updates: Partial<UserInput>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const handleNext = () => {
    if (currentStep < STEPS.length - 2) {
      setCurrentStep(currentStep + 1);
    } else if (currentStep === STEPS.length - 2) {
      const scanResult = performFullScan(formData);
      setResult(scanResult);
      setCurrentStep(STEPS.length - 1);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      if (currentStep === STEPS.length - 1) {
        setResult(null);
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleReset = () => {
    setCurrentStep(0);
    setFormData(DEFAULT_USER_INPUT);
    setResult(null);
  };

  return (
    <div className="min-h-screen bg-[#fafbfc]">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#e5e7eb] shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-[#059669] text-white flex items-center justify-center font-bold">
                F
              </span>
              <div>
                <h1 className="font-bold text-lg text-gray-900">Förder-Scanner</h1>
                <p className="text-xs text-gray-500">Staatliche Zulagen & Förderungen, die Ihnen zustehen</p>
              </div>
            </div>
            {currentStep === STEPS.length - 1 && (
              <Button variant="ghost" size="sm" onClick={handleReset}>
                Neu starten
              </Button>
            )}
          </div>

          <ProgressSteps
            steps={STEPS}
            currentStep={currentStep}
            onStepClick={currentStep === STEPS.length - 1 ? undefined : (step) => {
              if (step < currentStep) {
                setCurrentStep(step);
                window.scrollTo({ top: 0, behavior: 'instant' });
              }
            }}
          />
        </div>
      </header>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        <Card className="p-6 md:p-8">
          {currentStep === 0 && <StepPerson data={formData} onChange={updateFormData} />}
          {currentStep === 1 && <StepIncome data={formData} onChange={updateFormData} />}
          {currentStep === 2 && <StepEmployment data={formData} onChange={updateFormData} />}
          {currentStep === 3 && <StepProvision data={formData} onChange={updateFormData} />}
          {currentStep === 4 && <StepSparenVL data={formData} onChange={updateFormData} />}
          {currentStep === 5 && <StepImmobilien data={formData} onChange={updateFormData} />}
          {currentStep === 6 && result && <ResultDashboard result={result} userInput={formData} onShowDatenschutz={() => setLegalModal('datenschutz')} />}

          {/* Navigation */}
          {currentStep < STEPS.length - 1 && (
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-100">
              <Button
                variant="ghost"
                onClick={handleBack}
                disabled={currentStep === 0}
              >
                <ChevronLeftIcon className="w-4 h-4" />
                Zurück
              </Button>
              <Button onClick={handleNext}>
                {currentStep === STEPS.length - 2 ? (
                  <>
                    Analyse starten
                    <CheckIcon className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    Weiter
                    <ChevronRightIcon className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          )}
        </Card>
      </main>

      {/* Footer */}
      <footer className="max-w-4xl mx-auto px-4 py-6 text-center text-xs text-gray-500">
        <p className="space-x-3">
          <button onClick={() => setLegalModal('impressum')} className="text-blue-600 hover:text-blue-800 hover:underline">Impressum</button>
          <span>·</span>
          <button onClick={() => setLegalModal('datenschutz')} className="text-blue-600 hover:text-blue-800 hover:underline">Datenschutz</button>
        </p>
      </footer>

      {/* Legal Modals */}
      {legalModal && <LegalModal type={legalModal} onClose={() => setLegalModal(null)} />}
    </div>
  );
}
