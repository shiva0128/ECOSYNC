import type { CalculatorInputs, Category } from '../../types/ecosync';
import { calculateSavings, type SavingsResults } from '../savingsCalculator.ts';

export interface MonteCarloPoint {
  year: number;
  // Exact deterministic baseline (kept untouched)
  legacyCost: number;
  upgradeCost: number;
  // Probabilistic P50 expected trajectories
  legacyP50: number;
  upgradeP50: number;
  // Shaded P10-P90 confidence intervals for Recharts range Area
  legacyBand: [number, number];
  upgradeBand: [number, number];
  // Net savings distribution at this year
  netSavingsP10: number;
  netSavingsP50: number;
  netSavingsP90: number;
}

export interface MonteCarloForecastResult {
  scenarioCount: number;
  horizonYears: number;
  series: MonteCarloPoint[];
  conservativeNetSavings: number; // P10
  expectedNetSavings: number; // P50
  optimisticNetSavings: number; // P90
  fdRatePct: number;
  fdHorizonGain: number;
  fdBeatProbabilityPct: number;
  positiveSavingsProbabilityPct: number;
  assumptions: string[];
}

interface ScenarioSample {
  tariffInflation: number;
  runtimeMultiplier: number;
  upgradeDriftYr: number;
  maintMultiplier: number;
}

const SCENARIO_COUNT = 1000;

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

// Fast deterministic PRNG (Mulberry32) so 1,000 scenarios never jitter on slider drags
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleNormal(rng: () => number, mean: number, stdDev: number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return mean + z * stdDev;
}

// Precompute 1,000 reproducible Indian energy scenarios once at module load (< 1ms)
const FIXED_SCENARIOS: ScenarioSample[] = (() => {
  const rng = createSeededRng(0xec051ac);
  const samples: ScenarioSample[] = [];
  for (let i = 0; i < SCENARIO_COUNT; i++) {
    samples.push({
      tariffInflation: clamp(sampleNormal(rng, 0.055, 0.0085), 0.04, 0.07),
      runtimeMultiplier: clamp(sampleNormal(rng, 1.0, 0.05), 0.88, 1.12),
      upgradeDriftYr: clamp(sampleNormal(rng, 0.01, 0.003), 0.005, 0.015),
      maintMultiplier: clamp(sampleNormal(rng, 1.0, 0.05), 0.88, 1.12),
    });
  }
  return samples;
})();

function getQuantile(sortedValues: number[], q: number): number {
  if (sortedValues.length === 0) return 0;
  const idx = clamp(Math.floor(q * (sortedValues.length - 1)), 0, sortedValues.length - 1);
  return Math.round(sortedValues[idx]);
}

/**
 * Runs a fast, client-side 1,000-scenario Monte Carlo simulation on top of EcoSync's
 * deterministic savings model, quantifying P10/P50/P90 confidence bands and the
 * probability of outperforming a compounded 7% Bank FD over the selected horizon.
 */
export function runMonteCarloForecast(
  category: Category,
  rawInputs: CalculatorInputs,
  requestedHorizonYears?: number,
  precomputedBase?: SavingsResults,
  fdRate = 0.07
): MonteCarloForecastResult {
  const base =
    precomputedBase ?? calculateSavings(category, rawInputs, requestedHorizonYears);
  const horizonYears = base.horizonYears;
  const lifespanYears = Math.max(1, Math.round(Number(category.lifespanYears) || 10));
  const capex = Math.max(0, base.capex);

  const specs = category.specs || {};
  const quantity = Math.max(1, Math.round(Number(rawInputs.quantity) || 1));
  const solarDegYr = clamp((Number(specs.degradationPctYr ?? 0.5) || 0.5) / 100, 0, 0.05);
  const inverterReplaceYear = Math.round(Number(specs.inverterReplaceYear ?? 0) || 0);
  const inverterReplaceCostTotal = Math.max(0, Number(specs.inverterReplaceCost ?? 0) || 0) * quantity;

  // Store per-year scenario distributions
  const legacyDistByYear: number[][] = Array.from({ length: horizonYears + 1 }, () => []);
  const upgradeDistByYear: number[][] = Array.from({ length: horizonYears + 1 }, () => []);
  const netDistByYear: number[][] = Array.from({ length: horizonYears + 1 }, () => []);

  for (let sIdx = 0; sIdx < FIXED_SCENARIOS.length; sIdx++) {
    const s = FIXED_SCENARIOS[sIdx];
    let cumLegacy = 0;
    let cumUpgrade = capex;

    legacyDistByYear[0].push(0);
    upgradeDistByYear[0].push(capex);
    netDistByYear[0].push(-capex);

    for (let year = 1; year <= horizonYears; year++) {
      const tariffFactor = Math.pow(1 + s.tariffInflation, year - 1);
      let yearLegacyEnergy = base.legacyEnergyCost * s.runtimeMultiplier * tariffFactor;
      let yearUpgradeEnergy = base.upgradeEnergyCost * s.runtimeMultiplier * tariffFactor;
      let yearExtraCapex = 0;

      if (category.archetype === 'energy_generation') {
        const panelDeg = Math.pow(1 - solarDegYr, year - 1);
        const weatherSoilingDrift = Math.pow(1 - s.upgradeDriftYr * 0.4, year - 1);
        yearLegacyEnergy =
          base.legacyEnergyCost * s.runtimeMultiplier * tariffFactor * panelDeg * weatherSoilingDrift;
        yearUpgradeEnergy = 0;
        if (inverterReplaceYear > 0 && year === inverterReplaceYear) {
          yearExtraCapex += inverterReplaceCostTotal;
        }
      } else {
        const efficiencyDrift = Math.pow(1 + s.upgradeDriftYr, year - 1);
        yearUpgradeEnergy =
          base.upgradeEnergyCost * s.runtimeMultiplier * tariffFactor * efficiencyDrift;
        if (year < horizonYears && year % lifespanYears === 0) {
          yearExtraCapex += capex;
        }
      }

      const yearLegacyMaint = base.legacyMaintCost * s.maintMultiplier;
      const yearUpgradeMaint = base.upgradeMaintCost * s.maintMultiplier;

      cumLegacy += yearLegacyEnergy + yearLegacyMaint;
      cumUpgrade += yearUpgradeEnergy + yearUpgradeMaint + yearExtraCapex;

      legacyDistByYear[year].push(cumLegacy);
      upgradeDistByYear[year].push(cumUpgrade);
      netDistByYear[year].push(cumLegacy - cumUpgrade);
    }
  }

  const series: MonteCarloPoint[] = [];
  for (let year = 0; year <= horizonYears; year++) {
    const sortedLegacy = [...legacyDistByYear[year]].sort((a, b) => a - b);
    const sortedUpgrade = [...upgradeDistByYear[year]].sort((a, b) => a - b);
    const sortedNet = [...netDistByYear[year]].sort((a, b) => a - b);

    const baseRow = base.tcoData[year] ?? {
      year,
      legacyCost: 0,
      upgradeCost: capex,
    };

    const legacyP10 = getQuantile(sortedLegacy, 0.1);
    const legacyP50 = getQuantile(sortedLegacy, 0.5);
    const legacyP90 = getQuantile(sortedLegacy, 0.9);

    const upgradeP10 = getQuantile(sortedUpgrade, 0.1);
    const upgradeP50 = getQuantile(sortedUpgrade, 0.5);
    const upgradeP90 = getQuantile(sortedUpgrade, 0.9);

    series.push({
      year,
      legacyCost: baseRow.legacyCost,
      upgradeCost: baseRow.upgradeCost,
      legacyP50,
      upgradeP50,
      legacyBand: [legacyP10, legacyP90],
      upgradeBand: [upgradeP10, upgradeP90],
      netSavingsP10: getQuantile(sortedNet, 0.1),
      netSavingsP50: getQuantile(sortedNet, 0.5),
      netSavingsP90: getQuantile(sortedNet, 0.9),
    });
  }

  const finalNets = netDistByYear[horizonYears] || [];
  const fdHorizonGain = Math.round(capex * (Math.pow(1 + fdRate, horizonYears) - 1));
  const fdBeatCount = finalNets.filter((net) => net > fdHorizonGain).length;
  const positiveCount = finalNets.filter((net) => net > 0).length;
  const finalPoint = series[series.length - 1];

  return {
    scenarioCount: SCENARIO_COUNT,
    horizonYears,
    series,
    conservativeNetSavings: finalPoint?.netSavingsP10 ?? 0,
    expectedNetSavings: finalPoint?.netSavingsP50 ?? 0,
    optimisticNetSavings: finalPoint?.netSavingsP90 ?? 0,
    fdRatePct: Number((fdRate * 100).toFixed(1)),
    fdHorizonGain,
    fdBeatProbabilityPct: Number(((fdBeatCount / SCENARIO_COUNT) * 100).toFixed(1)),
    positiveSavingsProbabilityPct: Number(((positiveCount / SCENARIO_COUNT) * 100).toFixed(1)),
    assumptions: [
      '1,000 fixed-seed Monte Carlo trials (reproducible across slider adjustments)',
      'Commercial tariff / fuel inflation: 4.0% to 7.0% per year (mean 5.5%/yr)',
      'Daily operating hours variance: +/-10% around your selected schedule',
      'Hardware efficiency drift: 0.5% to 1.5% per year + +/-10% maintenance variance',
    ],
  };
}
