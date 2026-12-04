import type { MarginBin } from "@/lib/finance/monteCarlo";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { numberFormatter } from "./finance-format";

interface MarginHistogramProps {
  bins: MarginBin[];
  forwardMarginPct: number;
  lossProbabilityPct: number;
}

export function MarginHistogram({
  bins,
  forwardMarginPct,
  lossProbabilityPct,
}: MarginHistogramProps) {
  const maximumCount = Math.max(...bins.map((bin) => bin.count), 1);
  const minimum = bins[0]?.lowerBound ?? -1;
  const maximum = bins.at(-1)?.upperBound ?? 1;

  return (
    <div className="chart-frame">
      <div
        className="histogram-plot"
        role="img"
        aria-label={`Histograma de márgenes: probabilidad de pérdida ${numberFormatter.format(lossProbabilityPct)} por ciento y margen con forward ${numberFormatter.format(forwardMarginPct)} por ciento`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={bins} margin={{ top: 28, right: 15, bottom: 5, left: -12 }}>
            <CartesianGrid stroke="#283637" strokeDasharray="2 5" vertical={false} />
            <XAxis
              type="number"
              dataKey="midpoint"
              domain={[minimum, maximum]}
              tickFormatter={(value) => `${numberFormatter.format(Number(value))}%`}
              tick={{ fill: "#b2c0ba", fontSize: 12 }}
              axisLine={{ stroke: "#60716b" }}
              tickLine={false}
              tickCount={5}
            />
            <YAxis
              type="number"
              domain={[0, maximumCount]}
              tick={{ fill: "#b2c0ba", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
              width={38}
            />
            <Tooltip
              cursor={{ fill: "rgba(151, 175, 164, 0.08)" }}
              contentStyle={{
                border: "1px solid #334155",
                borderRadius: 4,
                background: "#0f172a",
                color: "#f8fafc",
                fontSize: 14,
              }}
              itemStyle={{ color: "#34d399", fontSize: 14 }}
              labelStyle={{ color: "#f8fafc", fontWeight: 600, fontSize: 14 }}
              labelFormatter={(value) => `${numberFormatter.format(Number(value))}% de margen`}
              formatter={(value) => [value, "Escenarios"]}
            />
            {minimum < 0 && maximum > 0 && (
              <ReferenceLine
                x={0}
                stroke="#a76e66"
                strokeDasharray="3 4"
                label={{
                  value: "Equilibrio 0%",
                  position: "insideTopLeft",
                  fill: "#d68d82",
                  fontSize: 12,
                  dy: 0,
                }}
              />
            )}
            <ReferenceLine
              x={forwardMarginPct}
              stroke="#e1b45e"
              strokeDasharray="4 3"
              strokeWidth={2}
              label={{
                value: `Forward ${numberFormatter.format(forwardMarginPct)}%`,
                position: "insideTopRight",
                fill: "#f0ca7d",
                fontSize: 12,
                dy: 16,
              }}
            />
            <Bar dataKey="count" barSize={16} radius={[2, 2, 0, 0]} isAnimationActive>
              {bins.map((bin) => (
                <Cell
                  key={bin.lowerBound}
                  fill={bin.upperBound <= 0 ? "#bc7269" : "#58ad94"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="chart-axis-caption">MARGEN NETO (%) <span>·</span> NÚMERO DE ESCENARIOS</p>
      <div className="chart-legend">
        <span><i className="legend-swatch legend-spot" /> Margen en Spot</span>
        <span><i className="legend-line legend-forward" /> Margen fijo Forward</span>
        {minimum < 0 && maximum > 0 && (
          <span><i className="legend-line legend-zero" /> Equilibrio</span>
        )}
        <span><i className="legend-swatch legend-loss" /> Margen negativo</span>
      </div>
    </div>
  );
}
