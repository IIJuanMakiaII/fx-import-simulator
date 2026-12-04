import { calculateCustoms, type CustomsInput } from "./customs";

export const MONTE_CARLO_ITERATIONS = 2_000;

export interface MonteCarloInput {
  customs: CustomsInput;
  spotTrm: number;
  annualDriftPct: number;
  annualVolatilityPct: number;
  days: number;
  seed?: number;
}

export interface Scenario {
  trm: number;
  netMarginPct: number;
  landedCostCop: number;
}

export interface MarginBin {
  range: string;
  midpoint: number;
  count: number;
  lowerBound: number;
  upperBound: number;
}

export interface MonteCarloResult {
  scenarios: Scenario[];
  expectedMarginPct: number;
  lossProbabilityPct: number;
  cashFlowAtRisk95Cop: number;
  marginHistogram: MarginBin[];
}

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function boxMuller(random: () => number): number {
  const u1 = Math.max(random(), Number.EPSILON);
  const u2 = random();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function percentile(values: number[], percentileValue: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * percentileValue;
  const lowerIndex = Math.floor(index);
  const fraction = index - lowerIndex;
  const lower = sorted[lowerIndex] ?? 0;
  const upper = sorted[Math.min(lowerIndex + 1, sorted.length - 1)] ?? lower;
  return lower + (upper - lower) * fraction;
}

function createHistogram(margins: number[], binCount = 18): MarginBin[] {
  const minimum = Math.min(...margins);
  const maximum = Math.max(...margins);
  const spread = maximum - minimum;
  const padding = spread === 0 ? 1 : spread * 0.02;
  const lower = minimum - padding;
  const upper = maximum + padding;
  const width = (upper - lower) / binCount;
  const bins = Array.from({ length: binCount }, (_, index) => {
    const lowerBound = lower + index * width;
    const upperBound = lowerBound + width;
    return {
      range: `${lowerBound.toFixed(1)}%`,
      midpoint: (lowerBound + upperBound) / 2,
      count: 0,
      lowerBound,
      upperBound,
    };
  });

  for (const margin of margins) {
    const index = Math.min(Math.floor((margin - lower) / width), binCount - 1);
    const bin = bins[Math.max(index, 0)];
    if (bin) bin.count += 1;
  }

  return bins;
}

export function simulateMonteCarlo(input: MonteCarloInput): MonteCarloResult {
  if (
    !Number.isFinite(input.spotTrm) ||
    input.spotTrm <= 0 ||
    !Number.isFinite(input.annualDriftPct) ||
    !Number.isFinite(input.annualVolatilityPct) ||
    input.annualVolatilityPct < 0 ||
    !Number.isFinite(input.days) ||
    input.days <= 0
  ) {
    throw new RangeError("Los parámetros del modelo estocástico deben ser válidos.");
  }

  const time = input.days / 360;
  const drift = input.annualDriftPct / 100;
  const volatility = input.annualVolatilityPct / 100;
  const random = createRandom(input.seed ?? 2026);
  const scenarios = Array.from({ length: MONTE_CARLO_ITERATIONS }, () => {
    const z = boxMuller(random);
    const trm =
      input.spotTrm *
      Math.exp(
        (drift - 0.5 * volatility ** 2) * time +
          volatility * Math.sqrt(time) * z,
      );
    const customs = calculateCustoms(input.customs, trm);

    return {
      trm,
      netMarginPct: customs.netMarginPct,
      landedCostCop: customs.landedCostCop,
    };
  });
  const spotCostCop = calculateCustoms(input.customs, input.spotTrm).landedCostCop;
  const margins = scenarios.map((scenario) => scenario.netMarginPct);
  const overcosts = scenarios.map(
    (scenario) => scenario.landedCostCop - spotCostCop,
  );

  return {
    scenarios,
    expectedMarginPct:
      margins.reduce((total, margin) => total + margin, 0) / margins.length,
    lossProbabilityPct:
      (scenarios.filter((scenario) => scenario.netMarginPct < 0).length /
        MONTE_CARLO_ITERATIONS) *
      100,
    cashFlowAtRisk95Cop: Math.max(0, percentile(overcosts, 0.95)),
    marginHistogram: createHistogram(margins),
  };
}
