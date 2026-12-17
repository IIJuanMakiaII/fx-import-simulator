"use client";

import { useState } from "react";
import type { MarginBin, Scenario } from "@/lib/finance/monteCarlo";
import { numberFormatter } from "./finance-format";

interface MarginHistogramProps {
  bins: MarginBin[];
  scenarios: Scenario[];
  expectedMarginPct: number;
  forwardMarginPct: number;
  lossProbabilityPct: number;
}

const percent = (value: number) => `${numberFormatter.format(value)}%`;

/** Margen en el percentil 5: la cola que corresponde al sobrecosto P95 (CFaR). */
function marginPercentile5(scenarios: Scenario[]): number {
  const sorted = scenarios.map((scenario) => scenario.netMarginPct).sort((a, b) => a - b);
  const index = (sorted.length - 1) * 0.05;
  const lower = Math.floor(index);
  const low = sorted[lower] ?? 0;
  const high = sorted[lower + 1] ?? low;
  return low + (high - low) * (index - lower);
}

export function MarginHistogram({
  bins,
  scenarios,
  expectedMarginPct,
  forwardMarginPct,
  lossProbabilityPct,
}: MarginHistogramProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const p5 = marginPercentile5(scenarios);
  const first = bins[0]?.lowerBound ?? -1;
  const last = bins.at(-1)?.upperBound ?? 1;
  const minimum = Math.min(first, forwardMarginPct);
  const maximum = Math.max(last, forwardMarginPct);
  const span = maximum - minimum || 1;
  const position = (value: number) => ((value - minimum) / span) * 100;
  const showZero = minimum < 0 && maximum > 0;
  const maximumCount = Math.max(...bins.map((bin) => bin.count), 1);
  const step = maximumCount > 200 ? 100 : 50;
  const axisMaximum = Math.ceil(maximumCount / step) * step;
  const countTicks = Array.from({ length: axisMaximum / step + 1 }, (_, i) => i * step);
  const marginTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => minimum + span * ratio);
  const active = activeIndex === null ? undefined : bins[activeIndex];

  const tone = (bin: MarginBin) =>
    bin.midpoint <= p5 ? "tail" : bin.midpoint < 0 ? "loss" : "gain";

  return (
    <figure className="histogram">
      <p className="histogram-readout" aria-live="polite">
        {active
          ? `Margen de ${percent(active.lowerBound)} a ${percent(active.upperBound)}: ${active.count} escenarios`
          : "Escenarios por nivel de margen neto. Pasa sobre una barra para ver el detalle."}
      </p>
      <div
        className="histogram-plot"
        role="img"
        aria-label={`Histograma de márgenes. Esperado ${percent(expectedMarginPct)}, forward ${percent(forwardMarginPct)}, 5% peor por debajo de ${percent(p5)}, probabilidad de pérdida ${percent(lossProbabilityPct)}.`}
        onPointerLeave={() => setActiveIndex(null)}
      >
        {countTicks.map((tick) => (
          <span className="grid-line" key={tick} style={{ bottom: `${(tick / axisMaximum) * 100}%` }}>
            <span>{tick}</span>
          </span>
        ))}
        <div className="plot-area">
          <span className="tail-zone" style={{ width: `${Math.max(position(p5), 0)}%` }} />
          {bins.map((bin, index) => (
            <span
              className={`bin ${index === activeIndex ? "is-active" : ""}`}
              key={bin.lowerBound}
              style={{
                left: `${position(bin.lowerBound)}%`,
                width: `${position(bin.upperBound) - position(bin.lowerBound)}%`,
              }}
              onPointerEnter={() => setActiveIndex(index)}
              onClick={() => setActiveIndex(index)}
            >
              <span className={`bar bar-${tone(bin)}`} style={{ height: `${(bin.count / axisMaximum) * 100}%` }} />
            </span>
          ))}
          {showZero && <span className="marker marker-zero" style={{ left: `${position(0)}%` }} />}
          <span className="marker marker-tail" style={{ left: `${position(p5)}%` }} />
          <span className="marker marker-expected" style={{ left: `${position(expectedMarginPct)}%` }} />
          <span className="marker marker-forward" style={{ left: `${position(forwardMarginPct)}%` }} />
        </div>
      </div>
      <div className="histogram-axis" aria-hidden="true">
        {marginTicks.map((tick, index) => (
          <span key={index} style={{ left: `${position(tick)}%` }}>{percent(tick)}</span>
        ))}
      </div>
      <dl className="histogram-keys">
        <div><dt><i className="key-line marker-expected" />Margen esperado</dt><dd>{percent(expectedMarginPct)}</dd></div>
        <div><dt><i className="key-line marker-forward" />Margen con forward</dt><dd>{percent(forwardMarginPct)}</dd></div>
        <div><dt><i className="key-line marker-tail" />Límite del 5% peor</dt><dd>{percent(p5)}</dd></div>
        <div><dt><i className="key-line marker-zero" />Probabilidad de pérdida</dt><dd>{percent(lossProbabilityPct)}</dd></div>
      </dl>
      <figcaption className="swatches">
        <span><i className="bar-gain" />Margen positivo</span>
        <span><i className="bar-tail" />Cola adversa (5% peor)</span>
        <span><i className="bar-loss" />Margen negativo</span>
      </figcaption>
    </figure>
  );
}
