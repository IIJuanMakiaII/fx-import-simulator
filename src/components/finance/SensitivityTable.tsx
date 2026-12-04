import { calculateCustoms, type CustomsInput } from "@/lib/finance/customs";
import { numberFormatter } from "./finance-format";

interface SensitivityTableProps {
  customs: CustomsInput;
  spotTrm: number;
  days: number;
  annualVolatilityPct: number;
}

const trmStressLevels = [-1, 0, 1, 2, 3];
const costShocks = [
  { label: "Base", percentage: 0 },
  { label: "Flete / gastos +15%", percentage: 15 },
  { label: "Flete / gastos +30%", percentage: 30 },
];

function marginTone(marginPct: number): string {
  if (marginPct < 0) return "sensitivity-loss";
  if (marginPct < 10) return "sensitivity-tight";
  return "sensitivity-healthy";
}

export function SensitivityTable({
  customs,
  spotTrm,
  days,
  annualVolatilityPct,
}: SensitivityTableProps) {
  const horizonVolatility =
    (annualVolatilityPct / 100) * Math.sqrt(days / 360);
  const rows = trmStressLevels.map((standardDeviations) => {
    const trm = spotTrm * Math.exp(standardDeviations * horizonVolatility);
    const shiftPct = ((trm - spotTrm) / spotTrm) * 100;
    const margins = costShocks.map(({ percentage }) => {
      const costMultiplier = 1 + percentage / 100;
      return calculateCustoms(
        {
          ...customs,
          freightUsd: customs.freightUsd * costMultiplier,
          localCostsCop: customs.localCostsCop * costMultiplier,
        },
        trm,
      ).netMarginPct;
    });

    const label = standardDeviations === 0
      ? "Spot actual"
      : `Spot ${shiftPct > 0 ? "+" : ""}${numberFormatter.format(shiftPct)}%`;

    return { standardDeviations, label, trm, margins };
  });

  return (
    <section className="sensitivity-panel" aria-labelledby="sensitivity-title">
      <div className="section-heading">
        <div>
          <h2 id="sensitivity-title">Sensibilidad del margen neto</h2>
          <p>
            La TRM de estrés cambia con el plazo ({days} días) y la volatilidad ({annualVolatilityPct}%); también se prueba un alza de 15% y 30% en flete y gastos.
          </p>
        </div>
        <span className="panel-unit">TRM × COSTOS</span>
      </div>
      <div className="sensitivity-scroll">
        <table className="sensitivity-table">
          <thead>
            <tr>
              <th scope="col">TRM de liquidación</th>
              {costShocks.map((shock) => (
                <th scope="col" key={shock.label}>{shock.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ standardDeviations, label, trm, margins }) => (
              <tr key={standardDeviations}>
                <th scope="row">
                  <span>{label}</span>
                  <small>{numberFormatter.format(trm)} COP/USD</small>
                </th>
                {margins.map((margin, index) => (
                  <td
                    className={marginTone(margin)}
                    key={costShocks[index]?.label}
                    aria-label={`${numberFormatter.format(margin)} por ciento`}
                  >
                    {numberFormatter.format(margin)}%
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sensitivity-legend" aria-label="Convención de colores">
        <span><i className="sensitivity-swatch sensitivity-healthy" /> Margen ≥ 10%</span>
        <span><i className="sensitivity-swatch sensitivity-tight" /> Margen entre 0% y 10%</span>
        <span><i className="sensitivity-swatch sensitivity-loss" /> Pérdida &lt; 0%</span>
      </div>
    </section>
  );
}
