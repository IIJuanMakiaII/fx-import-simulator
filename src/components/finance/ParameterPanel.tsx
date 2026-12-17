"use client";

import { useState } from "react";
import type { CustomsInput } from "@/lib/finance/customs";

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
  strategy: string;
  strategyTone: "spot" | "partial" | "full" | "inviable";
  unitLabel: string;
  unitSingular: string;
  parameters: SimulatorParameters;
}

interface ParameterPanelProps {
  isCustom: boolean;
  activeCase: ImportCase;
  parameters: SimulatorParameters;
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
          className="tabular-nums"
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
            if (parsed !== null) onChange(parsed);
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
        <span className="range-value tabular-nums">
          {value}
          {suffix}
        </span>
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
    </label>
  );
}

export function ParameterPanel({
  isCustom,
  activeCase,
  parameters,
  onChange,
}: ParameterPanelProps) {
  const [, subheading = "", route = ""] = activeCase.name.split(" · ");

  return (
    <aside className="parameter-panel" id="parametros" aria-label="Parámetros de importación">
      <div className="case-summary">
        <h2>{route}</h2>
        <p className="case-code">{subheading}</p>
        <p>
          {isCustom && <strong>Cifras editadas. </strong>}
          {activeCase.description}
        </p>
      </div>

      <fieldset className="parameter-group">
        <legend>Mercancía en USD</legend>
        <div className="field-grid">
          <NumberField label="FOB" prefix="USD" value={parameters.fobUsd} onChange={(value) => onChange("fobUsd", value)} />
          <NumberField label="Flete" prefix="USD" value={parameters.freightUsd} onChange={(value) => onChange("freightUsd", value)} />
          <NumberField label="Seguro" prefix="USD" value={parameters.insuranceUsd} onChange={(value) => onChange("insuranceUsd", value)} />
          <NumberField label="Arancel" suffix="%" value={parameters.tariffPct} onChange={(value) => onChange("tariffPct", value)} />
        </div>
      </fieldset>

      <fieldset className="parameter-group">
        <legend>Nacionalización y venta</legend>
        <div className="field-grid">
          <NumberField
            label={`Cantidad (${activeCase.unitLabel})`}
            value={parameters.units}
            onChange={(value) => onChange("units", Math.max(1, Math.round(value)))}
          />
          <NumberField
            label={`Precio por ${activeCase.unitSingular}`}
            prefix="COP"
            value={parameters.sellingPriceUnitCop}
            onChange={(value) => onChange("sellingPriceUnitCop", value)}
          />
          <NumberField label="Gastos locales" prefix="COP" value={parameters.localCostsCop} onChange={(value) => onChange("localCostsCop", value)} />
          <label className="toggle-field">
            <input
              type="checkbox"
              role="switch"
              checked={parameters.ivaDescontable}
              onChange={(event) => onChange("ivaDescontable", event.currentTarget.checked)}
            />
            <span>IVA descontable</span>
          </label>
        </div>
      </fieldset>

      <fieldset className="parameter-group">
        <legend>Riesgo y tasas</legend>
        <RangeField label="Plazo" value={parameters.days} min={30} max={360} suffix=" días" onChange={(value) => onChange("days", value)} />
        <RangeField label="Volatilidad anualizada" value={parameters.annualVolatilityPct} min={1} max={35} suffix="%" onChange={(value) => onChange("annualVolatilityPct", value)} />
        <div className="field-grid">
          <NumberField label="Tasa Banrep" suffix="%" minimumFractionDigits={2} value={parameters.copRatePct} onChange={(value) => onChange("copRatePct", value)} />
          <NumberField label="Fed / SOFR" suffix="%" minimumFractionDigits={2} value={parameters.usdRatePct} onChange={(value) => onChange("usdRatePct", value)} />
        </div>
      </fieldset>
    </aside>
  );
}
