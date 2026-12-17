import type { CustomsInput, CustomsResult } from "@/lib/finance/customs";
import { formatCop, numberFormatter } from "./finance-format";

interface LandedCostBreakdownProps {
  customs: CustomsResult;
  input: CustomsInput;
  spotTrm: number;
}

export function LandedCostBreakdown({ customs, input, spotTrm }: LandedCostBreakdownProps) {
  const parts = [
    { key: "fob", label: "FOB", value: input.fobUsd * spotTrm },
    { key: "freight", label: "Flete y seguro", value: (input.freightUsd + input.insuranceUsd) * spotTrm },
    { key: "tariff", label: "Arancel", value: customs.tariffCop },
    { key: "local", label: "Gastos locales", value: input.localCostsCop },
    ...(!input.ivaDescontable && customs.ivaCop > 0
      ? [{ key: "iva", label: "IVA no descontable", value: customs.ivaCop }]
      : []),
  ];
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const share = (value: number) => (total > 0 ? (value / total) * 100 : 0);

  return (
    <div>
      <div className="cost-bar" role="img" aria-label="Composición porcentual del costo puesto en bodega">
        {parts.map((part) => (
          <span
            className={`cost-${part.key}`}
            key={part.key}
            style={{ width: `${share(part.value)}%` }}
            title={`${part.label}: ${numberFormatter.format(share(part.value))}%`}
          >
            {share(part.value) >= 7 && `${numberFormatter.format(share(part.value))}%`}
          </span>
        ))}
      </div>
      <table className="cost-table">
        <tbody>
          {parts.map((part) => (
            <tr key={part.key}>
              <th scope="row"><i className={`cost-${part.key}`} />{part.label}</th>
              <td>{numberFormatter.format(share(part.value))}%</td>
              <td>{formatCop(part.value)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Costo nacionalizado</th>
            <td>100%</td>
            <td>{formatCop(customs.landedCostCop)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
