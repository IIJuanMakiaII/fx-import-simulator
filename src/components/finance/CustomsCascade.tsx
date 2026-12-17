"use client";

import type { CustomsInput, CustomsResult } from "@/lib/finance/customs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatCop, formatTrm, numberFormatter } from "./finance-format";

interface CustomsCascadeProps {
  customs: CustomsResult;
  input: CustomsInput;
  spotTrm: number;
  unitSingular: string;
}

interface Step {
  label: string;
  rule: string;
  usd?: number;
  cop: number;
  kind?: "subtotal" | "total" | "excluded";
}

const usdFormatter = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });

export function CustomsCascade({ customs, input, spotTrm, unitSingular }: CustomsCascadeProps) {
  const steps: Step[] = [
    { label: "FOB", rule: "Valor de la mercancía", usd: input.fobUsd, cop: input.fobUsd * spotTrm },
    { label: "Flete internacional", rule: "Se suma al FOB", usd: input.freightUsd, cop: input.freightUsd * spotTrm },
    { label: "Seguro", rule: "Se suma al FOB", usd: input.insuranceUsd, cop: input.insuranceUsd * spotTrm },
    { label: "CIF", rule: "FOB + flete + seguro", usd: customs.cifUsd, cop: customs.cifCop, kind: "subtotal" },
    { label: "Arancel", rule: `CIF × ${numberFormatter.format(input.tariffPct)}%`, cop: customs.tariffCop },
    { label: "Base gravable del IVA", rule: "CIF + arancel", cop: customs.ivaBaseCop, kind: "subtotal" },
    {
      label: "IVA",
      rule: input.ivaDescontable
        ? "Base × 19%. Descontable: no entra al costo"
        : "Base × 19%. No descontable: entra al costo",
      cop: customs.ivaCop,
      kind: input.ivaDescontable ? "excluded" : undefined,
    },
    { label: "Gastos locales", rule: "Valor ingresado", cop: input.localCostsCop },
    {
      label: "Costo puesto en bodega",
      rule: input.ivaDescontable ? "CIF + arancel + gastos" : "CIF + arancel + gastos + IVA",
      cop: customs.landedCostCop,
      kind: "subtotal",
    },
    {
      label: `Costo por ${unitSingular}`,
      rule: `Costo en bodega ÷ ${numberFormatter.format(input.units)}`,
      cop: customs.unitCostCop,
      kind: "total",
    },
  ];

  return (
    <Dialog>
      <DialogTrigger type="button" className="button button-primary">
        Ver cascada aduanera detallada
      </DialogTrigger>
      <DialogContent className="sheet-dialog">
        <DialogHeader>
          <DialogTitle className="sheet-title">Cascada aduanera</DialogTitle>
          <DialogDescription className="sheet-description">
            Liquidación a TRM spot de {formatTrm(spotTrm)} COP/USD. Estimación indicativa, no es una declaración ante la DIAN.
          </DialogDescription>
        </DialogHeader>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Pasos de la liquidación">
          <table className="cascade-table">
            <thead>
              <tr>
                <th scope="col">Concepto</th>
                <th scope="col">USD</th>
                <th scope="col">COP</th>
              </tr>
            </thead>
            <tbody>
              {steps.map((step) => (
                <tr className={step.kind ? `cascade-${step.kind}` : undefined} key={step.label}>
                  <th scope="row">{step.label}<small>{step.rule}</small></th>
                  <td>{step.usd === undefined ? "" : usdFormatter.format(step.usd)}</td>
                  <td>{formatCop(step.cop)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="sheet-footnote">
          Margen neto a TRM spot: <strong>{numberFormatter.format(customs.netMarginPct)}%</strong> con un precio de venta de {formatCop(input.sellingPriceUnitCop)} por {unitSingular}.
        </p>
      </DialogContent>
    </Dialog>
  );
}
