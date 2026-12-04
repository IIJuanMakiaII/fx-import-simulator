import { calculateCustoms, type CustomsInput } from "./customs";

export interface HedgingInput {
  customs: CustomsInput;
  spotTrm: number;
  days: number;
  copRatePct: number;
  usdRatePct: number;
}

export interface HedgingResult {
  forwardRate: number;
  forwardPointsCop: number;
  fixedNetMarginPct: number;
}

export function calculateForwardHedge(input: HedgingInput): HedgingResult {
  if (
    !Number.isFinite(input.spotTrm) ||
    input.spotTrm <= 0 ||
    !Number.isFinite(input.days) ||
    input.days <= 0 ||
    !Number.isFinite(input.copRatePct) ||
    !Number.isFinite(input.usdRatePct) ||
    1 + (input.copRatePct / 100) * (input.days / 360) <= 0 ||
    1 + (input.usdRatePct / 100) * (input.days / 360) <= 0
  ) {
    throw new RangeError("Los parámetros del forward deben ser válidos.");
  }

  const time = input.days / 360;
  const forwardRate =
    input.spotTrm *
    (1 + (input.copRatePct / 100) * time) /
    (1 + (input.usdRatePct / 100) * time);
  const forwardCustoms = calculateCustoms(input.customs, forwardRate);

  return {
    forwardRate,
    forwardPointsCop: forwardRate - input.spotTrm,
    fixedNetMarginPct: forwardCustoms.netMarginPct,
  };
}
