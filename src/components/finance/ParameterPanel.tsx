"use client";

import { useState } from "react";
import type { CustomsInput } from "@/lib/finance/customs";
import { Icon } from "./Icon";

export interface SimulatorParameters extends CustomsInput {
  days: number;
  annualVolatilityPct: number;
  copRatePct: number;
  usdRatePct: number;
}

export interface ImportCase {
  id: string;
  name: string;
  description: string;
  unitLabel: string;
  unitSingular: string;
  parameters: SimulatorParameters;
}

interface ParameterPanelProps {
  cases: ImportCase[];
  selectedCaseId: string;
  activeCase: ImportCase;
  parameters: SimulatorParameters;
  onSelectCase: (caseId: string) => void;
  onChange: <K extends keyof SimulatorParameters>(
    key: K,
    value: SimulatorParameters[K],
  ) => void;
}

interface NumberFieldProps {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  minimumFractionDigits?: number;
  onChange: (value: number) => void;
}

function formatInputNumber(value: number, minimumFractionDigits = 0): string {
  return new Intl.NumberFormat("es-CO", {
    maximumFractionDigits: 2,
    minimumFractionDigits,
  }).format(value);
}

function parseInputNumber(value: string): number | null {
  const cleaned = value.trim().replace(/\s/g, "");
  if (!cleaned || !/^[+-]?[\d.,]+$/.test(cleaned)) return null;

  let normalized: string;
  if (cleaned.includes(",")) {
    if ((cleaned.match(/,/g) ?? []).length > 1) return null;
    normalized = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (/^[+-]?\d{1,3}(?:\.\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, "");
  } else if (/^[+-]?\d+(?:\.\d{1,2})?$/.test(cleaned)) {
    normalized = cleaned;
  } else {
    return null;
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function NumberField({
  label,
  value,
  prefix,
  suffix,
  minimumFractionDigits = 0,
  onChange,
}: NumberFieldProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <span className="input-shell">
        {prefix && <span className="input-affix">{prefix}</span>}
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label={label}
          value={editing ? draft : formatInputNumber(value, minimumFractionDigits)}
          onFocus={() => {
            setDraft(formatInputNumber(value, minimumFractionDigits));
            setEditing(true);
          }}
          onChange={(event) => {
            const nextDraft = event.currentTarget.value;
            setDraft(nextDraft);
            const parsed = parseInputNumber(nextDraft);
            if (parsed !== null) onChange(parsed);
          }}
          onBlur={() => {
            setEditing(false);
            const parsed = parseInputNumber(draft);
            if (parsed !== null) {
              onChange(parsed);
            }
            setDraft("");
          }}
        />
        {suffix && <span className="input-affix">{suffix}</span>}
      </span>
    </label>
  );
}

function RangeField({
  label,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="range-field">
      <span className="range-heading">
        <span className="field-label">{label}</span>
        <span className="range-value">{value}{suffix}</span>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
      />
      <span className="range-ends">
        <span>{min}{suffix}</span>
        <span>{max}{suffix}</span>
      </span>
    </label>
  );
}

export function ParameterPanel({
  cases,
  selectedCaseId,
  activeCase,
  parameters,
  onSelectCase,
  onChange,
}: ParameterPanelProps) {
  const isCustom = selectedCaseId === "personalizado";
  const selectedCase = isCustom
    ? activeCase
    : cases.find((scenario) => scenario.id === selectedCaseId) ?? activeCase;
  const unitLabel = selectedCase.unitLabel;
  const unitSingular = selectedCase.unitSingular;

  return (
    <aside className="parameter-panel" aria-label="Parámetros de importación">
      <div className="panel-title-row">
        <div>
          <h2>Parámetros</h2>
          <p>Define la operación y el horizonte de riesgo.</p>
        </div>
        <span className="panel-title-icon"><Icon name="activity" /></span>
      </div>

      <label className="field case-field">
        <span className="field-label">Caso de importación</span>
        <span className="select-shell">
          <select
            value={selectedCaseId}
            onChange={(event) => onSelectCase(event.currentTarget.value)}
          >
            {selectedCaseId === "personalizado" && (
              <option value="personalizado">Escenario personalizado</option>
            )}
            {cases.map((scenario) => (
              <option key={scenario.id} value={scenario.id}>
                {scenario.name}
              </option>
            ))}
          </select>
          <Icon name="arrowDown" size={15} />
        </span>
      </label>
      <p className="case-description">
        {isCustom ? `Configuración editada · ${selectedCase.description}` : selectedCase.description}
      </p>

      <div className="parameter-section">
        <h3>Valor de la mercancía</h3>
        <div className="field-grid">
          <NumberField
            label="FOB"
            prefix="USD"
            value={parameters.fobUsd}
            onChange={(value) => onChange("fobUsd", value)}
          />
          <NumberField
            label="Flete"
            prefix="USD"
            value={parameters.freightUsd}
            onChange={(value) => onChange("freightUsd", value)}
          />
          <NumberField
            label="Seguro"
            prefix="USD"
            value={parameters.insuranceUsd}
            onChange={(value) => onChange("insuranceUsd", value)}
          />
          <NumberField
            label="Arancel"
            value={parameters.tariffPct}
            suffix="%"
            onChange={(value) => onChange("tariffPct", value)}
          />
        </div>
      </div>

      <div className="parameter-section">
        <h3>Costos y venta</h3>
        <div className="field-grid">
          <NumberField
            label="Gastos locales"
            prefix="COP"
            value={parameters.localCostsCop}
            onChange={(value) => onChange("localCostsCop", value)}
          />
          <NumberField
            label="Cantidad"
            value={parameters.units}
            suffix={unitLabel}
            onChange={(value) => onChange("units", Math.max(1, Math.round(value)))}
          />
          <NumberField
            label={`Precio por ${unitSingular}`}
            prefix="COP"
            value={parameters.sellingPriceUnitCop}
            onChange={(value) => onChange("sellingPriceUnitCop", value)}
          />
        </div>
        <label className="toggle-row">
          <span>
            <strong>IVA descontable</strong>
            <small>No se incorpora al costo puesto en bodega</small>
          </span>
          <input
            type="checkbox"
            checked={parameters.ivaDescontable}
            onChange={(event) => onChange("ivaDescontable", event.currentTarget.checked)}
          />
        </label>
      </div>

      <div className="parameter-section risk-section">
        <h3>Riesgo de mercado</h3>
        <RangeField
          label="Plazo"
          value={parameters.days}
          min={30}
          max={180}
          suffix=" días"
          onChange={(value) => onChange("days", value)}
        />
        <RangeField
          label="Volatilidad anualizada"
          value={parameters.annualVolatilityPct}
          min={1}
          max={35}
          suffix="%"
          onChange={(value) => onChange("annualVolatilityPct", value)}
        />
      </div>

      <div className="parameter-section rate-section">
        <h3>Tasas para el forward</h3>
        <div className="field-grid">
          <NumberField
            label="Tasa Banrep"
            value={parameters.copRatePct}
            suffix="%"
            minimumFractionDigits={2}
            onChange={(value) => onChange("copRatePct", value)}
          />
          <NumberField
            label="Fed / SOFR"
            value={parameters.usdRatePct}
            suffix="%"
            minimumFractionDigits={2}
            onChange={(value) => onChange("usdRatePct", value)}
          />
        </div>
      </div>
    </aside>
  );
}
