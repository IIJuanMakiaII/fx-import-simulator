export interface CustomsInput {
  fobUsd: number;
  freightUsd: number;
  insuranceUsd: number;
  tariffPct: number;
  localCostsCop: number;
  units: number;
  sellingPriceUnitCop: number;
  ivaDescontable: boolean;
}

export interface CustomsResult {
  cifUsd: number;
  cifCop: number;
  tariffCop: number;
  ivaBaseCop: number;
  ivaCop: number;
  landedCostCop: number;
  unitCostCop: number;
  netMarginPct: number;
}

function validateInput(input: CustomsInput): void {
  const nonNegativeValues = [
    input.fobUsd,
    input.freightUsd,
    input.insuranceUsd,
    input.tariffPct,
    input.localCostsCop,
  ];

  if (
    nonNegativeValues.some((value) => !Number.isFinite(value) || value < 0) ||
    !Number.isInteger(input.units) ||
    input.units <= 0 ||
    !Number.isFinite(input.sellingPriceUnitCop) ||
    input.sellingPriceUnitCop <= 0
  ) {
    throw new RangeError("Los valores de nacionalización deben ser válidos y no negativos.");
  }
}

export function calculateCustoms(input: CustomsInput, trm: number): CustomsResult {
  validateInput(input);

  if (!Number.isFinite(trm) || trm <= 0) {
    throw new RangeError("La TRM debe ser un valor positivo.");
  }

  const cifUsd = input.fobUsd + input.freightUsd + input.insuranceUsd;
  const cifCop = cifUsd * trm;
  const tariffCop = cifCop * (input.tariffPct / 100);
  const ivaBaseCop = cifCop + tariffCop;
  const ivaCop = ivaBaseCop * 0.19;
  const landedCostCop =
    cifCop + tariffCop + input.localCostsCop + (input.ivaDescontable ? 0 : ivaCop);
  const unitCostCop = landedCostCop / input.units;

  return {
    cifUsd,
    cifCop,
    tariffCop,
    ivaBaseCop,
    ivaCop,
    landedCostCop,
    unitCostCop,
    netMarginPct:
      ((input.sellingPriceUnitCop - unitCostCop) / input.sellingPriceUnitCop) * 100,
  };
}

export function calculateBreakEvenTrm(input: CustomsInput): number | null {
  validateInput(input);

  const cifUsd = input.fobUsd + input.freightUsd + input.insuranceUsd;
  if (cifUsd === 0) return null;

  const tariffFactor = 1 + input.tariffPct / 100;
  const ivaFactor = input.ivaDescontable ? 1 : 1.19;
  const variableCostUsd = cifUsd * tariffFactor * ivaFactor;
  const availableForVariableCost =
    input.sellingPriceUnitCop * input.units - input.localCostsCop;

  const breakEvenTrm = availableForVariableCost / variableCostUsd;

  return breakEvenTrm > 0 ? breakEvenTrm : null;
}
