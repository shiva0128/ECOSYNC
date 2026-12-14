import type {
  CalculatorInputs,
  Category,
  CategoryArchetype,
  EWasteBreakdown,
} from '../types/ecosync';

export interface SavingsResults {
  legacyAnnualEnergyKWh: number;
  upgradeAnnualEnergyKWh: number;
  legacyAnnualCost: number;
  upgradeAnnualCost: number;
  legacyEnergyCost: number;
  upgradeEnergyCost: number;
  legacyMaintCost: number;
  upgradeMaintCost: number;
  capex: number;
  annualSavings: number;
  breakevenYears: number | null;
  co2OffsetTons: number;
  eWasteWeightKg: number;
  eWasteBreakdown: EWasteBreakdown;
  fiveYearSavings: number;
  horizonYears: number;
  horizonSavings: number;
  tcoData: Array<{ year: number; legacyCost: number; upgradeCost: number }>;
  fiveYearBreakdown: Array<{
    name: string;
    Energy: number;
    Maintenance: number;
    Capital: number;
  }>;
  formulaSummary: string;
}

export const ARCHETYPE_META: Record<
  CategoryArchetype,
  {
    title: string;
    shortLabel: string;
    description: string;
    examples: string;
  }
> = {
  power_swap: {
    title: 'Electrical Load Swap',
    shortLabel: 'Power Swap',
    description: 'Replace high-wattage electrical devices with efficient equivalents.',
    examples: 'T8 to LED, AC Fan to BLDC, IE1 to IE4 Motors',
  },
  thermal_hvac: {
    title: 'Cooling & HVAC Efficiency',
    shortLabel: 'HVAC / Thermal',
    description: 'Compare cooling systems using Tonnage (TR) and COP / ISEER efficiency.',
    examples: 'Fixed-speed AC to Inverter, Old Chillers to VRF',
  },
  energy_generation: {
    title: 'Clean Energy Generation',
    shortLabel: 'Clean Generation',
    description: 'Offset grid electricity with on-site solar or renewable generation.',
    examples: 'Rooftop Solar PV, Hybrid Solar Arrays',
  },
  fuel_switch: {
    title: 'Fuel & Resource Switching',
    shortLabel: 'Fuel Switch',
    description: 'Transition fossil-fuel equipment to clean electric or battery hybrids.',
    examples: 'Diesel Genset to LiFePO4 Hybrid, Oil Boiler to Electric',
  },
  custom_annual: {
    title: 'Custom Annual Resource',
    shortLabel: 'Custom Metric',
    description: 'Flexible annual consumption model for water, air, or specialized gear.',
    examples: 'Low-flow water valves, VFD air compressors',
  },
};

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function safeNum(val: unknown, fallback: number, min = 0, max = 1e9): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return clamp(num, min, max);
}

export function getDefaultInputs(category: Category): CalculatorInputs {
  const defaults: CalculatorInputs = { quantity: 1 };
  for (const field of category.userInputSchema) {
    defaults[field.key] = field.default;
  }
  if (!defaults.quantity || defaults.quantity < 1) {
    defaults.quantity = 1;
  }
  return defaults;
}

export function calculateSavings(
  category: Category,
  rawInputs: CalculatorInputs,
  requestedHorizonYears?: number
): SavingsResults {
  const defaults = getDefaultInputs(category);
  const inputs: CalculatorInputs = { ...defaults, ...rawInputs };
  const specs = category.specs || {};

  const quantity = Math.max(1, Math.round(safeNum(inputs.quantity, defaults.quantity || 1, 1, 1_000_000)));
  const unitCost = safeNum(category.unitCost, 0, 0, 1e9);
  const capex = unitCost * quantity;

  const legacyMaintCost = safeNum(category.legacyMaintCostYr, 0, 0, 1e8) * quantity;
  const upgradeMaintCost = safeNum(category.upgradeMaintCostYr, 0, 0, 1e8) * quantity;

  let legacyAnnualEnergyKWh = 0;
  let upgradeAnnualEnergyKWh = 0;
  let legacyEnergyCost = 0;
  let upgradeEnergyCost = 0;
  let co2OffsetTons = 0;
  let formulaSummary = '';

  const lifespanYears = Math.max(1, Math.round(safeNum(category.lifespanYears, 10, 1, 50)));
  const horizonYears = Math.round(
    clamp(requestedHorizonYears ?? Math.max(5, Math.min(25, lifespanYears)), 3, 25)
  );

  // Generation degradation + inverter parameters (used by energy_generation)
  let degradationFactorYr = 0;
  let inverterReplaceYear = 0;
  let inverterReplaceCostTotal = 0;

  switch (category.archetype) {
    case 'power_swap': {
      const legacyW = safeNum(specs.legacyPowerW, 40, 0, 1e6);
      const upgradeW = safeNum(specs.upgradePowerW, 20, 0, 1e6);
      const loadFactor = safeNum(inputs.loadFactorPct ?? specs.defaultLoadFactorPct, 100, 5, 150) / 100;
      const runtimeHrs = safeNum(inputs.runtimeHrs, 12, 0.5, 24);
      const operatingDays = safeNum(inputs.operatingDaysYr, 365, 1, 365);
      const rate = safeNum(inputs.electricityRate, 8, 0, 100);
      const ef = safeNum(specs.emissionFactorKgPerKwh, 0.82, 0, 5);

      legacyAnnualEnergyKWh = (legacyW * loadFactor * quantity * runtimeHrs * operatingDays) / 1000;
      upgradeAnnualEnergyKWh = (upgradeW * loadFactor * quantity * runtimeHrs * operatingDays) / 1000;
      legacyEnergyCost = legacyAnnualEnergyKWh * rate;
      upgradeEnergyCost = upgradeAnnualEnergyKWh * rate;
      co2OffsetTons = ((legacyAnnualEnergyKWh - upgradeAnnualEnergyKWh) * ef) / 1000;

      formulaSummary = `${quantity.toLocaleString()} units × (${legacyW}W vs ${upgradeW}W) × ${Math.round(loadFactor * 100)}% load × ${runtimeHrs}h/day × ${operatingDays} days @ ₹${rate}/kWh (${ef} kg CO2/kWh).`;
      break;
    }

    case 'thermal_hvac': {
      const tr = safeNum(specs.coolingCapacityTR, 1.5, 0.1, 5000);
      const legacyCOP = safeNum(specs.legacyCOP, 3.0, 0.5, 15);
      const upgradeCOP = safeNum(specs.upgradeCOP, 5.0, 0.5, 15);
      const loadFactor = safeNum(inputs.loadFactorPct ?? specs.defaultLoadFactorPct, 75, 10, 120) / 100;
      const runtimeHrs = safeNum(inputs.runtimeHrs, 10, 0.5, 24);
      const operatingDays = safeNum(inputs.operatingDaysYr, 240, 1, 365);
      const rate = safeNum(inputs.electricityRate, 9, 0, 100);
      const ef = safeNum(specs.emissionFactorKgPerKwh, 0.82, 0, 5);

      // 1 TR = 3.51685 kW thermal cooling load
      const legacyKW = ((tr * 3.51685) / legacyCOP) * loadFactor;
      const upgradeKW = ((tr * 3.51685) / upgradeCOP) * loadFactor;

      legacyAnnualEnergyKWh = legacyKW * quantity * runtimeHrs * operatingDays;
      upgradeAnnualEnergyKWh = upgradeKW * quantity * runtimeHrs * operatingDays;
      legacyEnergyCost = legacyAnnualEnergyKWh * rate;
      upgradeEnergyCost = upgradeAnnualEnergyKWh * rate;
      co2OffsetTons = ((legacyAnnualEnergyKWh - upgradeAnnualEnergyKWh) * ef) / 1000;

      formulaSummary = `${quantity.toLocaleString()} × ${tr} TR units (ISEER/COP ${legacyCOP} → ${upgradeCOP}) at ${Math.round(loadFactor * 100)}% load for ${runtimeHrs}h × ${operatingDays} days @ ₹${rate}/kWh.`;
      break;
    }

    case 'energy_generation': {
      const capKWp = safeNum(specs.systemCapacityKWp, 10, 0.1, 100000);
      const yieldPerKWp = safeNum(specs.annualYieldPerKWp, 1500, 100, 4000);
      const selfPct = safeNum(inputs.selfConsumptionPct, 95, 10, 100) / 100;
      const rate = safeNum(inputs.electricityRate, 9, 0, 100);
      const ef = safeNum(specs.emissionFactorKgPerKwh, 0.82, 0, 5);

      degradationFactorYr = safeNum(specs.degradationPctYr, 0.5, 0, 5) / 100;
      inverterReplaceYear = Math.round(safeNum(specs.inverterReplaceYear, 0, 0, 30));
      inverterReplaceCostTotal = safeNum(specs.inverterReplaceCost, 0, 0, 1e8) * quantity;

      const annualGeneratedKWh = capKWp * yieldPerKWp * quantity * selfPct;
      legacyAnnualEnergyKWh = annualGeneratedKWh;
      upgradeAnnualEnergyKWh = 0;
      legacyEnergyCost = annualGeneratedKWh * rate;
      upgradeEnergyCost = 0;
      co2OffsetTons = (annualGeneratedKWh * ef) / 1000;

      formulaSummary = `${quantity} × ${capKWp} kWp system generating ${yieldPerKWp.toLocaleString()} kWh/kWp/yr (${Math.round(selfPct * 100)}% grid offset, ${(degradationFactorYr * 100).toFixed(1)}%/yr degradation) @ ₹${rate}/kWh.`;
      break;
    }

    case 'fuel_switch': {
      const runtimeHrs = safeNum(inputs.runtimeHrs, 4, 0.5, 24);
      const operatingDays = safeNum(inputs.operatingDaysYr, 300, 1, 365);
      const totalHrs = quantity * runtimeHrs * operatingDays;

      const legacyFuelPerHr = safeNum(specs.legacyFuelPerHr, 3.8, 0, 10000);
      const upgradeFuelPerHr = safeNum(specs.upgradeFuelPerHr, 0, 0, 10000);
      const fuelPrice = safeNum(inputs.fuelPrice, 92, 0, 1000);
      const fuelEF = safeNum(specs.fuelEmissionFactorKg, 2.68, 0, 20);

      const upgradeGridKWhPerHr = safeNum(specs.upgradeGridKWhPerHr, 0, 0, 10000);
      const gridRate = safeNum(inputs.electricityRate, 8, 0, 100);
      const gridEF = safeNum(specs.gridEmissionFactorKg, 0.82, 0, 5);

      const legacyFuelTotal = legacyFuelPerHr * totalHrs;
      const upgradeFuelTotal = upgradeFuelPerHr * totalHrs;
      const upgradeGridKWh = upgradeGridKWhPerHr * totalHrs;

      legacyAnnualEnergyKWh = legacyFuelTotal; // Fuel units when comparing non-grid fuel
      upgradeAnnualEnergyKWh = upgradeGridKWh;
      legacyEnergyCost = legacyFuelTotal * fuelPrice;
      upgradeEnergyCost = upgradeFuelTotal * fuelPrice + upgradeGridKWh * gridRate;

      const legacyCo2Kg = legacyFuelTotal * fuelEF;
      const upgradeCo2Kg = upgradeFuelTotal * fuelEF + upgradeGridKWh * gridEF;
      co2OffsetTons = (legacyCo2Kg - upgradeCo2Kg) / 1000;

      formulaSummary = `${quantity} unit(s) × ${runtimeHrs}h/day × ${operatingDays} days: ${legacyFuelPerHr} ${specs.fuelUnit || 'L'}/hr @ ₹${fuelPrice} vs. ${upgradeGridKWhPerHr} kWh/hr grid @ ₹${gridRate}/kWh.`;
      break;
    }

    case 'custom_annual': {
      const mult = safeNum(inputs.usageMultiplierPct, 100, 10, 500) / 100;
      const rate = safeNum(inputs.resourceRate, 10, 0, 10000);
      const legacyUnits = safeNum(specs.legacyAnnualUnits, 1000, 0, 1e9) * quantity * mult;
      const upgradeUnits = safeNum(specs.upgradeAnnualUnits, 400, 0, 1e9) * quantity * mult;
      const ef = safeNum(specs.emissionFactorPerUnit, 0.5, 0, 100);

      legacyAnnualEnergyKWh = legacyUnits;
      upgradeAnnualEnergyKWh = upgradeUnits;
      legacyEnergyCost = legacyUnits * rate;
      upgradeEnergyCost = upgradeUnits * rate;
      co2OffsetTons = ((legacyUnits - upgradeUnits) * ef) / 1000;

      formulaSummary = `${quantity} unit(s) × ${Math.round(mult * 100)}% usage: ${Math.round(legacyUnits).toLocaleString()} vs ${Math.round(upgradeUnits).toLocaleString()} ${specs.customUnitLabel || 'units'}/yr @ ₹${rate}.`;
      break;
    }
  }

  const legacyAnnualCost = legacyEnergyCost + legacyMaintCost;
  const upgradeAnnualCost = upgradeEnergyCost + upgradeMaintCost;
  const annualSavings = legacyAnnualCost - upgradeAnnualCost;

  let breakevenYears: number | null = null;
  if (capex === 0) {
    breakevenYears = 0;
  } else if (annualSavings > 0) {
    breakevenYears = parseFloat((capex / annualSavings).toFixed(2));
  }

  // Multi-year cumulative TCO with degradation + lifecycle replacement awareness
  const tcoData: Array<{ year: number; legacyCost: number; upgradeCost: number }> = [
    { year: 0, legacyCost: 0, upgradeCost: Math.round(capex) },
  ];

  let cumLegacy = 0;
  let cumUpgrade = capex;
  let fiveYearSavings = 0;
  let fiveYearLegacyEnergy = 0;
  let fiveYearUpgradeEnergy = 0;
  let fiveYearUpgradeCapex = capex;

  for (let year = 1; year <= horizonYears; year++) {
    let yearLegacyEnergy = legacyEnergyCost;
    let yearUpgradeEnergy = upgradeEnergyCost;
    let yearExtraCapex = 0;

    if (category.archetype === 'energy_generation') {
      const deg = Math.pow(1 - degradationFactorYr, year - 1);
      yearLegacyEnergy = legacyEnergyCost * deg;
      if (inverterReplaceYear > 0 && year === inverterReplaceYear) {
        yearExtraCapex += inverterReplaceCostTotal;
      }
    } else if (year < horizonYears && year % lifespanYears === 0) {
      // Mid-horizon replacement purchase when asset reaches end-of-life
      yearExtraCapex += capex;
    }

    cumLegacy += yearLegacyEnergy + legacyMaintCost;
    cumUpgrade += yearUpgradeEnergy + upgradeMaintCost + yearExtraCapex;

    if (year <= 5) {
      fiveYearLegacyEnergy += yearLegacyEnergy;
      fiveYearUpgradeEnergy += yearUpgradeEnergy;
      fiveYearUpgradeCapex += yearExtraCapex;
    }
    if (year === 5) {
      fiveYearSavings = cumLegacy - cumUpgrade;
    }

    tcoData.push({
      year,
      legacyCost: Math.round(cumLegacy),
      upgradeCost: Math.round(cumUpgrade),
    });
  }

  if (horizonYears < 5) {
    fiveYearSavings = cumLegacy - cumUpgrade;
  }

  const horizonSavings = cumLegacy - cumUpgrade;

  const fiveYearBreakdown = [
    {
      name: 'Legacy Setup',
      Capital: 0,
      Maintenance: Math.round(legacyMaintCost * Math.min(5, horizonYears)),
      Energy: Math.round(fiveYearLegacyEnergy),
    },
    {
      name: 'EcoSync Upgrade',
      Capital: Math.round(fiveYearUpgradeCapex),
      Maintenance: Math.round(upgradeMaintCost * Math.min(5, horizonYears)),
      Energy: Math.round(fiveYearUpgradeEnergy),
    },
  ];

  const baseWaste = category.ewasteBreakdown || {
    totalKg: 0,
    metalsKg: 0,
    plasticsKg: 0,
    hazardousKg: 0,
    hazardTags: [],
  };

  const eWasteBreakdown: EWasteBreakdown = {
    totalKg: parseFloat((safeNum(baseWaste.totalKg, 0) * quantity).toFixed(2)),
    metalsKg: parseFloat((safeNum(baseWaste.metalsKg, 0) * quantity).toFixed(2)),
    plasticsKg: parseFloat((safeNum(baseWaste.plasticsKg, 0) * quantity).toFixed(2)),
    hazardousKg: parseFloat((safeNum(baseWaste.hazardousKg, 0) * quantity).toFixed(2)),
    hazardTags: Array.isArray(baseWaste.hazardTags) ? baseWaste.hazardTags : [],
  };

  return {
    legacyAnnualEnergyKWh: Math.round(legacyAnnualEnergyKWh),
    upgradeAnnualEnergyKWh: Math.round(upgradeAnnualEnergyKWh),
    legacyAnnualCost: Math.round(legacyAnnualCost),
    upgradeAnnualCost: Math.round(upgradeAnnualCost),
    legacyEnergyCost: Math.round(legacyEnergyCost),
    upgradeEnergyCost: Math.round(upgradeEnergyCost),
    legacyMaintCost: Math.round(legacyMaintCost),
    upgradeMaintCost: Math.round(upgradeMaintCost),
    capex: Math.round(capex),
    annualSavings: Math.round(annualSavings),
    breakevenYears,
    co2OffsetTons: parseFloat(co2OffsetTons.toFixed(2)),
    eWasteWeightKg: eWasteBreakdown.totalKg,
    eWasteBreakdown,
    fiveYearSavings: Math.round(fiveYearSavings),
    horizonYears,
    horizonSavings: Math.round(horizonSavings),
    tcoData,
    fiveYearBreakdown,
    formulaSummary,
  };
}

export interface FdComparison {
  fdRatePct: number;
  fdAnnualInterest: number;
  fdHorizonGain: number;
  upgradeAnnualRoiPct: number | null;
  beatsFd: boolean;
  multiplier: number | null;
}

/**
 * Compares the upfront purchase cost (CapEx) invested in a compounded Bank FD
 * against the live EcoSync upgrade's operational savings over the selected horizon.
 */
export function compareUpgradeToFd(
  capex: number,
  annualSavings: number,
  horizonYears: number,
  horizonSavings: number,
  fdRate = 0.07
): FdComparison {
  const safeCapex = Math.max(0, Number.isFinite(capex) ? capex : 0);
  const safeAnnual = Number.isFinite(annualSavings) ? annualSavings : 0;
  const safeHorizon = Math.max(1, Math.round(Number.isFinite(horizonYears) ? horizonYears : 5));
  const safeHorizonSavings = Number.isFinite(horizonSavings) ? horizonSavings : 0;
  const safeRate = Math.max(0, Number.isFinite(fdRate) ? fdRate : 0.07);

  const fdAnnualInterest = Math.round(safeCapex * safeRate);
  const fdHorizonGain = Math.round(safeCapex * (Math.pow(1 + safeRate, safeHorizon) - 1));
  const fdRatePct = Number((safeRate * 100).toFixed(1));

  if (safeCapex === 0) {
    return {
      fdRatePct,
      fdAnnualInterest: 0,
      fdHorizonGain: 0,
      upgradeAnnualRoiPct: null,
      beatsFd: safeHorizonSavings > 0,
      multiplier: null,
    };
  }

  const upgradeAnnualRoiPct = Number(((safeAnnual / safeCapex) * 100).toFixed(1));
  const beatsFd = safeHorizonSavings > fdHorizonGain;
  const multiplier =
    fdHorizonGain > 0 && safeHorizonSavings > 0
      ? Number((safeHorizonSavings / fdHorizonGain).toFixed(1))
      : null;

  return {
    fdRatePct,
    fdAnnualInterest,
    fdHorizonGain,
    upgradeAnnualRoiPct,
    beatsFd,
    multiplier,
  };
}
