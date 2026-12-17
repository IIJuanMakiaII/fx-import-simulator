"use client";

import { useEffect, useMemo, useState } from "react";
import { calculateBreakEvenTrm, calculateCustoms } from "@/lib/finance/customs";
import { calculateForwardHedge } from "@/lib/finance/hedging";
import { simulateMonteCarlo } from "@/lib/finance/monteCarlo";
import { CustomsCascade } from "./CustomsCascade";
import { ExecutiveDiagnostic } from "./ExecutiveDiagnostic";
import { Icon } from "./Icon";
import { LandedCostBreakdown } from "./LandedCostBreakdown";
import { MarginHistogram } from "./MarginHistogram";
import { ParameterPanel, type ImportCase, type SimulatorParameters } from "./ParameterPanel";
import { MethodologyDialog } from "./MethodologyNotes";
import { SensitivityTable } from "./SensitivityTable";
import { formatCop, formatTrm, numberFormatter } from "./finance-format";

const CASES: ImportCase[] = [
  {
    id: "computo-847130",
    name: "Spot sin cobertura · Subpartida 8471.30 · Equipos Cómputo (Miami → Bogotá Aéreo)",
    description: "El precio de venta deja una ganancia amplia. Como el pago es pronto y el modelo supone poca variación del dólar, no hace falta fijar su precio por adelantado.",
    strategy: "Spot 100%",
    strategyTone: "spot",
    unitLabel: "equipos",
    unitSingular: "equipo",
    parameters: {
      fobUsd: 48_000,
      freightUsd: 1_650,
      insuranceUsd: 240,
      tariffPct: 0,
      localCostsCop: 4_200_000,
      units: 60,
      sellingPriceUnitCop: 4_300_000,
      ivaDescontable: true,
      days: 30,
      annualVolatilityPct: 2,
      copRatePct: 9.5,
      usdRatePct: 4.5,
    },
  },
  {
    id: "autopartes-870899",
    name: "Forward 50% / Spot 50% · Subpartida 8708.99 · Autopartes (Ningbo → Buenaventura)",
    description: "Si el dólar sube, la compra cuesta más. Fijar hoy el precio para la mitad limita ese aumento; la otra mitad podría costar menos si el dólar baja.",
    strategy: "Forward 50/50",
    strategyTone: "partial",
    unitLabel: "unidades",
    unitSingular: "unidad",
    parameters: {
      fobUsd: 34_500,
      freightUsd: 2_850,
      insuranceUsd: 190,
      tariffPct: 10,
      localCostsCop: 7_850_000,
      units: 450,
      sellingPriceUnitCop: 580_000,
      ivaDescontable: true,
      days: 90,
      annualVolatilityPct: 14,
      copRatePct: 9.5,
      usdRatePct: 4.5,
    },
  },
  {
    id: "calzado-640399",
    name: "Forward 100% · Subpartida 6403.99 · Calzado Técnico (Guayaquil → Ipiales / Bogotá)",
    description: "El dólar podría subir lo suficiente para eliminar la ganancia. Fijar hoy el precio para toda la compra evita esa incertidumbre, pero no permite ahorrar si el dólar baja.",
    strategy: "Forward 100%",
    strategyTone: "full",
    unitLabel: "pares",
    unitSingular: "par",
    parameters: {
      fobUsd: 41_000,
      freightUsd: 2_450,
      insuranceUsd: 220,
      tariffPct: 15,
      localCostsCop: 6_800_000,
      units: 1_400,
      sellingPriceUnitCop: 165_000,
      ivaDescontable: false,
      days: 150,
      annualVolatilityPct: 18,
      copRatePct: 9.5,
      usdRatePct: 4.5,
    },
  },
  {
    id: "polietileno-390110",
    name: "Inviable · Subpartida 3901.10 · Polietileno Industrial (Houston → Cartagena)",
    description: "Aun fijando hoy el precio del dólar, la venta no alcanzaría para cubrir el costo de la compra. Renegocia el precio de venta o los costos antes de importar.",
    strategy: "Inviable",
    strategyTone: "inviable",
    unitLabel: "toneladas",
    unitSingular: "tonelada",
    parameters: {
      fobUsd: 52_000,
      freightUsd: 3_400,
      insuranceUsd: 310,
      tariffPct: 5,
      localCostsCop: 9_600_000,
      units: 25,
      sellingPriceUnitCop: 8_500_000,
      ivaDescontable: true,
      days: 120,
      annualVolatilityPct: 16,
      copRatePct: 9.5,
      usdRatePct: 4.5,
    },
  },
];
const DEFAULT_CASE = CASES[0];
const HORIZONS = [30, 60, 90, 180, 360];

interface TrmResponse {
  trm: number;
  vigenciaDesde: string | null;
  fuente: string;
  fallback: boolean;
}

const BROWSER_TRM_ENDPOINT =
  "https://www.datos.gov.co/resource/32sa-8pi3.json?$limit=1&$order=vigenciadesde%20DESC";

function isTrmResponse(value: unknown): value is TrmResponse {
  if (typeof value !== "object" || value === null) return false;

  const data = value as Record<string, unknown>;
  return (
    typeof data.trm === "number" &&
    Number.isFinite(data.trm) &&
    data.trm > 0 &&
    (typeof data.vigenciaDesde === "string" || data.vigenciaDesde === null) &&
    typeof data.fuente === "string" &&
    typeof data.fallback === "boolean"
  );
}

function isValidOperation(parameters: SimulatorParameters): boolean {
  return (
    Number.isFinite(parameters.fobUsd) &&
    parameters.fobUsd >= 0 &&
    Number.isFinite(parameters.freightUsd) &&
    parameters.freightUsd >= 0 &&
    Number.isFinite(parameters.insuranceUsd) &&
    parameters.insuranceUsd >= 0 &&
    Number.isFinite(parameters.tariffPct) &&
    parameters.tariffPct >= 0 &&
    Number.isFinite(parameters.localCostsCop) &&
    parameters.localCostsCop >= 0 &&
    Number.isInteger(parameters.units) &&
    parameters.units > 0 &&
    Number.isFinite(parameters.sellingPriceUnitCop) &&
    parameters.sellingPriceUnitCop > 0 &&
    Number.isFinite(parameters.days) &&
    parameters.days > 0 &&
    Number.isFinite(parameters.annualVolatilityPct) &&
    parameters.annualVolatilityPct >= 0 &&
    Number.isFinite(parameters.copRatePct) &&
    parameters.copRatePct >= 0 &&
    Number.isFinite(parameters.usdRatePct) &&
    parameters.usdRatePct >= 0
  );
}

export function Simulator() {
  const [selectedCaseId, setSelectedCaseId] = useState(DEFAULT_CASE.id);
  const [activeCase, setActiveCase] = useState(DEFAULT_CASE);
  const [parameters, setParameters] = useState<SimulatorParameters>(DEFAULT_CASE.parameters);
  const [spotTrm, setSpotTrm] = useState(4_250);
  const [trmSource, setTrmSource] = useState("Consultando fuente oficial");
  const [trmFallback, setTrmFallback] = useState(true);

  useEffect(() => {
    let active = true;
    let appliedPriority = -1;
    const controller = new AbortController();

    function applyTrm(data: TrmResponse, priority: number) {
      if (!active || priority < appliedPriority) return;
      appliedPriority = priority;

      setSpotTrm(data.trm);
      const effectiveDate =
        data.vigenciaDesde && !Number.isNaN(Date.parse(data.vigenciaDesde))
          ? new Intl.DateTimeFormat("es-CO", { timeZone: "UTC" }).format(
              new Date(data.vigenciaDesde),
            )
          : null;
      setTrmSource(
        effectiveDate
          ? `${data.fuente} · vigencia ${effectiveDate}`
          : data.fuente,
      );
      setTrmFallback(data.fallback);
    }

    fetch("/api/trm", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("No fue posible consultar la TRM.");
        const data: unknown = await response.json();
        if (!isTrmResponse(data)) throw new Error("La respuesta de TRM no es válida.");
        return data;
      })
      .then((data) => applyTrm(data, data.fallback ? 0 : 1))
      .catch(() => {
        applyTrm(
          {
            trm: 4_250,
            vigenciaDesde: null,
            fuente: "Respaldo fijo · sin conexión",
            fallback: true,
          },
          0,
        );
      });

    fetch(BROWSER_TRM_ENDPOINT, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("No fue posible consultar la TRM oficial.");
        const records: unknown = await response.json();
        if (!Array.isArray(records)) throw new Error("La fuente oficial no entregó registros.");

        const latest = records[0] as Record<string, unknown> | undefined;
        const trm = Number(latest?.valor);
        if (!Number.isFinite(trm) || trm <= 0) {
          throw new Error("La fuente oficial no entregó un valor TRM válido.");
        }

        applyTrm(
          {
            trm,
            vigenciaDesde:
              typeof latest?.vigenciadesde === "string"
                ? latest.vigenciadesde
                : null,
            fuente: "Datos Abiertos Colombia · consulta directa",
            fallback: false,
          },
          2,
        );
      })
      .catch(() => undefined);

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const results = useMemo(() => {
    if (!isValidOperation(parameters)) return null;

    try {
      const spotCustoms = calculateCustoms(parameters, spotTrm);
      const forward = calculateForwardHedge({
        customs: parameters,
        spotTrm,
        days: parameters.days,
        copRatePct: parameters.copRatePct,
        usdRatePct: parameters.usdRatePct,
      });
      const simulation = simulateMonteCarlo({
        customs: parameters,
        spotTrm,
        annualDriftPct: parameters.copRatePct - parameters.usdRatePct,
        annualVolatilityPct: parameters.annualVolatilityPct,
        days: parameters.days,
      });

      return {
        spotCustoms,
        forward,
        simulation,
        breakEvenTrm: calculateBreakEvenTrm(parameters),
      };
    } catch {
      return null;
    }
  }, [parameters, spotTrm]);

  function updateParameter<K extends keyof SimulatorParameters>(
    key: K,
    value: SimulatorParameters[K],
  ) {
    setParameters((current) => ({ ...current, [key]: value }));
    setSelectedCaseId("personalizado");
  }

  function selectCase(caseId: string) {
    const scenario = CASES.find((item) => item.id === caseId);
    if (!scenario) return;
    setSelectedCaseId(caseId);
    setActiveCase(scenario);
    setParameters(scenario.parameters);
  }

  const isCustom = selectedCaseId === "personalizado";
  const horizons = HORIZONS.includes(parameters.days)
    ? HORIZONS
    : [...HORIZONS, parameters.days].sort((a, b) => a - b);
  const percent = (value: number) => `${numberFormatter.format(value)}%`;

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <h1>Riesgo cambiario</h1>
          <p>Importaciones USD/COP</p>
        </div>

        <label className="header-field case-field">
          <span>Escenario de importación</span>
          <select value={selectedCaseId} onChange={(event) => selectCase(event.currentTarget.value)}>
            {isCustom && <option value="personalizado">Personalizado, base {activeCase.name.split(" · ")[2]}</option>}
            {CASES.map((scenario) => {
              const [strategy, , route] = scenario.name.split(" · ");
              return <option key={scenario.id} value={scenario.id}>{strategy}: {route}</option>;
            })}
          </select>
        </label>

        <div className="header-field horizon-field">
          <span id="horizon-label">Horizonte en días</span>
          <div className="segmented" role="group" aria-labelledby="horizon-label">
            {horizons.map((days) => (
              <button
                type="button"
                key={days}
                aria-pressed={parameters.days === days}
                onClick={() => updateParameter("days", days)}
              >
                {days}
              </button>
            ))}
          </div>
        </div>

        <div className="trm-badge">
          <span className={`status-dot ${trmFallback ? "status-muted" : ""}`} aria-hidden="true" />
          <div>
            <p>TRM spot <strong>{formatTrm(spotTrm)}</strong></p>
            <small>{trmSource}</small>
          </div>
        </div>

        <MethodologyDialog />
      </header>

      <div className="workspace">
        <section className="analytics" aria-label="Resultados">
          <a className="button mobile-jump" href="#parametros">Editar parámetros</a>
          {results ? (
            <>
              <div className="kpis">
                <article className="kpi kpi-risk">
                  <h2>CFaR 95%</h2>
                  <strong>{formatCop(results.simulation.cashFlowAtRisk95Cop)}</strong>
                  <p>
                    Sobrecosto frente al spot que solo se supera en 5% de los escenarios a {parameters.days} días
                    {results.spotCustoms.landedCostCop > 0 && `, ${percent((results.simulation.cashFlowAtRisk95Cop / results.spotCustoms.landedCostCop) * 100)} del costo actual`}.
                  </p>
                </article>
                <article className={`kpi ${results.simulation.expectedMarginPct >= 0 ? "kpi-gain" : "kpi-loss"}`}>
                  <h2>Margen neto esperado</h2>
                  <strong>{percent(results.simulation.expectedMarginPct)}</strong>
                  <p>
                    {results.simulation.expectedMarginPct >= 0 ? "Ganancia" : "Pérdida"} promedio en spot, 2.000 escenarios
                  </p>
                </article>
                <article className="kpi">
                  <h2>TRM de equilibrio</h2>
                  <strong>{results.breakEvenTrm === null ? "N/D" : formatTrm(results.breakEvenTrm)}</strong>
                  <p>
                    {results.breakEvenTrm === null
                      ? "Ninguna TRM positiva lleva el margen a 0%"
                      : `${percent(((results.breakEvenTrm - spotTrm) / spotTrm) * 100)} frente al spot. Margen 0%`}
                  </p>
                </article>
                <article className="kpi">
                  <h2>Costo puesto en bodega</h2>
                  <strong>{formatCop(results.spotCustoms.landedCostCop)}</strong>
                  <p>{formatCop(results.spotCustoms.unitCostCop)} por {activeCase.unitSingular}</p>
                </article>
              </div>

              <div className="forward-strip">
                <dl>
                  <div>
                    <dt>Forward NDF 100%</dt>
                    <dd className="mono">{formatTrm(results.forward.forwardRate)}</dd>
                  </div>
                  <div>
                    <dt title="Tasa NDF menos TRM spot">Puntos forward</dt>
                    <dd className="mono">{results.forward.forwardPointsCop >= 0 ? "+" : ""}{formatTrm(results.forward.forwardPointsCop)}</dd>
                  </div>
                  <div>
                    <dt>Margen fijo con forward</dt>
                    <dd className={results.forward.fixedNetMarginPct >= 0 ? "" : "text-caution"}>{percent(results.forward.fixedNetMarginPct)}</dd>
                  </div>
                </dl>
                <CustomsCascade
                  customs={results.spotCustoms}
                  input={parameters}
                  spotTrm={spotTrm}
                  unitSingular={activeCase.unitSingular}
                />
              </div>

              <ExecutiveDiagnostic
                lossProbabilityPct={results.simulation.lossProbabilityPct}
                cashFlowAtRisk95Cop={results.simulation.cashFlowAtRisk95Cop}
                spotLandedCostCop={results.spotCustoms.landedCostCop}
                forwardRate={results.forward.forwardRate}
                forwardMarginPct={results.forward.fixedNetMarginPct}
              />

              <section className="panel" aria-labelledby="histogram-title">
                <div className="section-heading">
                  <h2 id="histogram-title">Distribución de márgenes</h2>
                  <p>2.000 escenarios de TRM, movimiento browniano geométrico</p>
                </div>
                <MarginHistogram
                  bins={results.simulation.marginHistogram}
                  scenarios={results.simulation.scenarios}
                  expectedMarginPct={results.simulation.expectedMarginPct}
                  forwardMarginPct={results.forward.fixedNetMarginPct}
                  lossProbabilityPct={results.simulation.lossProbabilityPct}
                />
              </section>

              <section className="panel" aria-labelledby="cost-title">
                <div className="section-heading">
                  <h2 id="cost-title">Composición del costo nacionalizado</h2>
                  <p>Liquidado a TRM spot</p>
                </div>
                <LandedCostBreakdown customs={results.spotCustoms} input={parameters} spotTrm={spotTrm} />
              </section>

              <SensitivityTable
                customs={parameters}
                spotTrm={spotTrm}
                days={parameters.days}
                annualVolatilityPct={parameters.annualVolatilityPct}
              />
            </>
          ) : (
            <div className="validation-message" role="alert">
              <Icon name="warning" />
              <div>
                <strong>Parámetros incompletos o inválidos</strong>
                <p>Verifica que las unidades, el precio de venta y las tasas tengan valores válidos.</p>
              </div>
            </div>
          )}
        </section>

        <ParameterPanel
          isCustom={isCustom}
          activeCase={activeCase}
          parameters={parameters}
          onChange={updateParameter}
        />
      </div>
    </main>
  );
}
