"use client";

import { useEffect, useMemo, useState } from "react";
import { calculateBreakEvenTrm, calculateCustoms } from "@/lib/finance/customs";
import { calculateForwardHedge } from "@/lib/finance/hedging";
import { simulateMonteCarlo } from "@/lib/finance/monteCarlo";
import { ExecutiveDiagnostic } from "./ExecutiveDiagnostic";
import { Icon } from "./Icon";
import { LandedCostBreakdown } from "./LandedCostBreakdown";
import { MarginHistogram } from "./MarginHistogram";
import { MetricCard } from "./MetricCard";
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

  const selectedCaseName = selectedCaseId === "personalizado"
    ? `Personalizado · ${activeCase.name}`
    : activeCase.name;

  return (
    <main className="app-shell">
      <span
        aria-hidden="true"
        className="design-contract"
        dangerouslySetInnerHTML={{
          __html: "          <!-- THESIS: Decisiones de importación bajo riesgo FX, no un resumen ornamental de indicadores. OWN-WORLD: Carbón azulado, verde de mercado, ámbar de cobertura y tablas de precisión. STORY: El operador compara Spot con un NDF y decide si proteger margen. FIRST VIEWPORT: Parámetros a la izquierda; TRM, cinco métricas y distribución a la derecha. FORM: Terminal operativa de dos columnas, lectura densa y controles directos. -->",
        }}
      />
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark"><Icon name="activity" size={19} /></div>
          <div>
            <p className="brand-name">FX / IMPORTACIONES</p>
            <p className="brand-subtitle">Mesa de riesgo cambiario</p>
          </div>
        </div>
        <div className="topbar-right">
          <div
            className="market-status"
            aria-label={`TRM spot: ${formatTrm(spotTrm)} COP por dólar. ${trmSource}`}
          >
            <span
              className={`status-dot ${trmFallback ? "status-muted" : ""}`}
              title={
                trmFallback
                  ? `Tasa de referencia: ${formatTrm(spotTrm)} COP/USD · ${trmSource}`
                  : trmSource
              }
            />
            <span>USD / COP</span>
            <strong>{formatTrm(spotTrm)}</strong>
            <small>TRM spot</small>
          </div>
          <div className="topbar-divider" />
          <span className="source-status">{trmSource}</span>
          <MethodologyDialog />
          <span className="live-badge"><i /> MODELO ACTIVO</span>
        </div>
      </header>

      <div className="workspace">
        <ParameterPanel
          cases={CASES}
          selectedCaseId={selectedCaseId}
          activeCase={activeCase}
          parameters={parameters}
          onSelectCase={selectCase}
          onChange={updateParameter}
        />

        <section className="analytics" aria-label="Terminal analítica">
          <div className="page-heading">
            <div>
              <div className="breadcrumb">RIESGO DE IMPORTACIÓN <Icon name="chevron" size={12} /> USD/COP</div>
              <h1>Simulador de riesgo cambiario</h1>
              <p>{selectedCaseName} <span>·</span> Proyección estocástica de {parameters.days} días</p>
            </div>
            <div className="run-meta">
              <span><Icon name="clock" size={14} /> Horizonte de análisis</span>
              <strong>{parameters.days} días <small>/ 360</small></strong>
            </div>
          </div>

          {results ? (
            <>
              <div className="metrics-grid">
                <MetricCard
                  label={`Costo puesto en bodega / ${CASES.find((scenario) => scenario.id === selectedCaseId)?.unitLabel ?? "unidad"}`}
                  value={formatCop(results.spotCustoms.unitCostCop)}
                  detail={`Base Spot a ${formatTrm(spotTrm)} COP/USD`}
                  tone="teal"
                />
                <MetricCard
                  label="Margen neto esperado · Spot"
                  value={`${numberFormatter.format(results.simulation.expectedMarginPct)}%`}
                  detail="Promedio de 2.000 escenarios"
                  tone="blue"
                  status={results.simulation.expectedMarginPct >= 0 ? "Spot positivo" : "Spot en pérdida"}
                  statusTone={results.simulation.expectedMarginPct >= 0 ? "positive" : "negative"}
                />
                <MetricCard
                  label="Margen fijo · Forward 100%"
                  value={`${numberFormatter.format(results.forward.fixedNetMarginPct)}%`}
                  detail={`NDF a ${formatTrm(results.forward.forwardRate)} COP/USD`}
                  tone="forward"
                />
                <MetricCard
                  label="Puntos forward (+COP/USD)"
                  value={`${results.forward.forwardPointsCop >= 0 ? "+" : ""}${formatTrm(results.forward.forwardPointsCop)}`}
                  detail={`NDF ${formatTrm(results.forward.forwardRate)} · Spot ${formatTrm(spotTrm)}`}
                  tone="forward"
                  labelTooltip="Diferencia entre la tasa NDF y la TRM Spot. Indica cuántos pesos adicionales por dólar cuesta fijar hoy el tipo de cambio."
                />
                <MetricCard
                  label="TRM de equilibrio"
                  value={results.breakEvenTrm === null ? "N/D" : formatTrm(results.breakEvenTrm)}
                  detail="COP/USD · margen neto igual a 0%"
                  tone="amber"
                  labelTooltip="Nivel de TRM en el que el margen de la operación llega a cero. Si la tasa supera ese punto, la variación cambiaria puede consumir la ganancia."
                  status={
                    results.breakEvenTrm === null
                      ? undefined
                      : `${numberFormatter.format(((results.breakEvenTrm - spotTrm) / spotTrm) * 100)}% vs. Spot`
                  }
                  statusTone={
                    results.breakEvenTrm !== null && results.breakEvenTrm > spotTrm
                      ? "positive"
                      : "caution"
                  }
                />
                <MetricCard
                  label="CFaR 95%"
                  value={formatCop(results.simulation.cashFlowAtRisk95Cop)}
                  detail="Sobrecosto P95 frente al Spot"
                  tone="red"
                  labelTooltip="Sobrecosto en pesos del percentil 95 de los escenarios simulados frente al costo Spot. Es una medida de riesgo, no una pérdida garantizada."
                />
              </div>

              <div className="analysis-grid">
                <section className="data-panel histogram-panel">
                  <div className="section-heading">
                    <div>
                      <h2>Distribución de márgenes</h2>
                      <p>2.000 escenarios · movimiento browniano geométrico</p>
                    </div>
                    <span className="panel-unit">MARGEN NETO · %</span>
                  </div>
                  <div className="chart-summary">
                    <div>
                      <span>Margen esperado</span>
                      <strong>{numberFormatter.format(results.simulation.expectedMarginPct)}%</strong>
                    </div>
                    <div>
                      <span>Probabilidad de pérdida</span>
                      <strong className={results.simulation.lossProbabilityPct > 0 ? "text-caution" : ""}>
                        {numberFormatter.format(results.simulation.lossProbabilityPct)}%
                      </strong>
                    </div>
                  </div>
                  <MarginHistogram
                    bins={results.simulation.marginHistogram}
                    forwardMarginPct={results.forward.fixedNetMarginPct}
                    lossProbabilityPct={results.simulation.lossProbabilityPct}
                  />
                </section>

                <section className="data-panel breakdown-panel">
                  <div className="section-heading">
                    <div>
                      <h2>Composición del costo</h2>
                      <p>Participación sobre el costo nacionalizado Spot</p>
                    </div>
                    <span className="panel-unit">COP · %</span>
                  </div>
                  <LandedCostBreakdown
                    customs={results.spotCustoms}
                    input={parameters}
                    spotTrm={spotTrm}
                  />
                </section>
              </div>

              <SensitivityTable
                customs={parameters}
                spotTrm={spotTrm}
                days={parameters.days}
                annualVolatilityPct={parameters.annualVolatilityPct}
              />

              <ExecutiveDiagnostic
                lossProbabilityPct={results.simulation.lossProbabilityPct}
                cashFlowAtRisk95Cop={results.simulation.cashFlowAtRisk95Cop}
                spotLandedCostCop={results.spotCustoms.landedCostCop}
                forwardRate={results.forward.forwardRate}
                forwardMarginPct={results.forward.fixedNetMarginPct}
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
      </div>
    </main>
  );
}
