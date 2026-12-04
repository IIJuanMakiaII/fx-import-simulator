import type { CustomsInput, CustomsResult } from "@/lib/finance/customs";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCop, numberFormatter } from "./finance-format";

interface LandedCostBreakdownProps {
  customs: CustomsResult;
  input: CustomsInput;
  spotTrm: number;
}

export function LandedCostBreakdown({
  customs,
  input,
  spotTrm,
}: LandedCostBreakdownProps) {
  const parts = [
    { label: "FOB", value: input.fobUsd * spotTrm, color: "#65c8ad" },
    {
      label: "Flete y seguro",
      value: (input.freightUsd + input.insuranceUsd) * spotTrm,
      color: "#58a4bd",
    },
    { label: "Arancel", value: customs.tariffCop, color: "#e1b45e" },
    { label: "Gastos locales", value: input.localCostsCop, color: "#8d94c8" },
    ...(!input.ivaDescontable && customs.ivaCop > 0
      ? [{ label: "IVA no descontable", value: customs.ivaCop, color: "#d47e72" }]
      : []),
  ];
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const share = (value: number) => (total > 0 ? (value / total) * 100 : 0);
  const chartData = [
    {
      name: "Costo nacionalizado",
      fob: share(input.fobUsd * spotTrm),
      freight: share((input.freightUsd + input.insuranceUsd) * spotTrm),
      tariff: share(customs.tariffCop),
      local: share(input.localCostsCop),
      iva: share(input.ivaDescontable ? 0 : customs.ivaCop),
    },
  ];

  return (
    <div className="breakdown-content">
      <div className="stacked-bar" role="img" aria-label="Composición porcentual del costo puesto en bodega">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <XAxis type="number" domain={[0, 100]} hide />
            <YAxis type="category" dataKey="name" hide />
            <Tooltip
              cursor={false}
              contentStyle={{
                border: "1px solid #334155",
                borderRadius: 4,
                background: "#0f172a",
                color: "#f8fafc",
                fontSize: 14,
              }}
              itemStyle={{ color: "#34d399", fontSize: 14 }}
              labelStyle={{ color: "#f8fafc", fontWeight: 600, fontSize: 14 }}
              formatter={(value) => `${numberFormatter.format(Number(value))}%`}
            />
            <Bar dataKey="fob" stackId="landed" fill="#65c8ad" />
            <Bar dataKey="freight" stackId="landed" fill="#58a4bd" />
            <Bar dataKey="tariff" stackId="landed" fill="#e1b45e" />
            <Bar dataKey="local" stackId="landed" fill="#8d94c8" />
            <Bar dataKey="iva" stackId="landed" fill="#d47e72" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="breakdown-list">
        {parts.map((part) => {
          const partShare = share(part.value);
          return (
            <div className="breakdown-row" key={part.label}>
              <span className="breakdown-name">
                <i style={{ backgroundColor: part.color }} />
                {part.label}
              </span>
              <span>{numberFormatter.format(partShare)}%</span>
              <span className="breakdown-amount">{formatCop(part.value)}</span>
            </div>
          );
        })}
      </div>
      <div className="breakdown-total">
        <span>Costo total nacionalizado</span>
        <strong>{formatCop(customs.landedCostCop)}</strong>
      </div>
    </div>
  );
}
