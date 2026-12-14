import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSavings, compareUpgradeToFd, getDefaultInputs } from '../src/utils/savingsCalculator.ts';
import type { Category } from '../src/types/ecosync.ts';

const ledCat: Category = {
  id: 'c1',
  slug: 't8-led',
  name: 'T8 to LED 18W',
  archetype: 'power_swap',
  legacyName: 'T8 (36W)',
  upgradeName: 'LED (18W)',
  unitLabel: 'tube',
  specs: { legacyPowerW: 36, upgradePowerW: 18, defaultLoadFactorPct: 100, emissionFactorKgPerKwh: 0.82 },
  userInputSchema: [
    { key: 'quantity', label: 'Quantity', unit: 'tubes', min: 10, max: 5000, step: 10, default: 500 },
    { key: 'runtimeHrs', label: 'Daily Runtime', unit: 'hrs/day', min: 1, max: 24, step: 1, default: 12 },
    { key: 'operatingDaysYr', label: 'Days / Yr', unit: 'days', min: 100, max: 365, step: 5, default: 365 },
    { key: 'electricityRate', label: 'Rate', unit: '₹/kWh', min: 3, max: 20, step: 0.5, default: 8 },
  ],
  unitCost: 350,
  lifespanYears: 5,
  legacyMaintCostYr: 150,
  upgradeMaintCostYr: 50,
  ewasteBreakdown: { totalKg: 0.3, metalsKg: 0.12, plasticsKg: 0.13, hazardousKg: 0.05, hazardTags: ['Mercury'] },
  isActive: true,
};

const hvacCat: Category = {
  id: 'c2',
  slug: 'hvac-inverter',
  name: '2TR AC Upgrade',
  archetype: 'thermal_hvac',
  legacyName: 'Fixed AC',
  upgradeName: 'Inverter AC',
  unitLabel: 'AC',
  specs: { coolingCapacityTR: 2, legacyCOP: 3.1, upgradeCOP: 5.2, defaultLoadFactorPct: 75, emissionFactorKgPerKwh: 0.82 },
  userInputSchema: [
    { key: 'quantity', label: 'Quantity', unit: 'ACs', min: 1, max: 500, step: 1, default: 10 },
    { key: 'runtimeHrs', label: 'Hours', unit: 'hrs/day', min: 1, max: 24, step: 1, default: 10 },
    { key: 'operatingDaysYr', label: 'Days', unit: 'days', min: 60, max: 365, step: 5, default: 240 },
    { key: 'electricityRate', label: 'Rate', unit: '₹/kWh', min: 3, max: 20, step: 0.5, default: 9 },
  ],
  unitCost: 54000,
  lifespanYears: 10,
  legacyMaintCostYr: 4500,
  upgradeMaintCostYr: 2200,
  ewasteBreakdown: { totalKg: 48, metalsKg: 32, plasticsKg: 10, hazardousKg: 6, hazardTags: ['R-22'] },
  isActive: true,
};

const solarCat: Category = {
  id: 'c3',
  slug: 'solar-10kw',
  name: 'Solar 10kW',
  archetype: 'energy_generation',
  legacyName: 'Grid',
  upgradeName: 'Solar PV',
  unitLabel: 'array',
  specs: { systemCapacityKWp: 10, annualYieldPerKWp: 1500, degradationPctYr: 0.5, inverterReplaceYear: 12, inverterReplaceCost: 65000, emissionFactorKgPerKwh: 0.82 },
  userInputSchema: [
    { key: 'quantity', label: 'Arrays', unit: 'arrays', min: 1, max: 50, step: 1, default: 2 },
    { key: 'electricityRate', label: 'Tariff', unit: '₹/kWh', min: 3, max: 20, step: 0.5, default: 9 },
    { key: 'selfConsumptionPct', label: 'Offset', unit: '%', min: 50, max: 100, step: 5, default: 95 },
  ],
  unitCost: 480000,
  lifespanYears: 25,
  legacyMaintCostYr: 0,
  upgradeMaintCostYr: 3000,
  ewasteBreakdown: { totalKg: 185, metalsKg: 110, plasticsKg: 45, hazardousKg: 30, hazardTags: ['PV Silicon'] },
  isActive: true,
};

const fuelCat: Category = {
  id: 'c4',
  slug: 'dg-hybrid',
  name: 'DG to Hybrid',
  archetype: 'fuel_switch',
  legacyName: '15kVA DG',
  upgradeName: 'BESS Hybrid',
  unitLabel: 'unit',
  specs: { fuelUnit: 'L', legacyFuelPerHr: 3.8, upgradeFuelPerHr: 0, fuelEmissionFactorKg: 2.68, upgradeGridKWhPerHr: 4.5, gridEmissionFactorKg: 0.82 },
  userInputSchema: [
    { key: 'quantity', label: 'Units', unit: 'units', min: 1, max: 50, step: 1, default: 2 },
    { key: 'runtimeHrs', label: 'Hours', unit: 'hrs/day', min: 1, max: 16, step: 0.5, default: 4 },
    { key: 'operatingDaysYr', label: 'Days', unit: 'days', min: 30, max: 365, step: 5, default: 300 },
    { key: 'fuelPrice', label: 'Diesel', unit: '₹/L', min: 60, max: 130, step: 1, default: 92 },
    { key: 'electricityRate', label: 'Grid', unit: '₹/kWh', min: 3, max: 20, step: 0.5, default: 8 },
  ],
  unitCost: 320000,
  lifespanYears: 12,
  legacyMaintCostYr: 18000,
  upgradeMaintCostYr: 5000,
  ewasteBreakdown: { totalKg: 420, metalsKg: 340, plasticsKg: 30, hazardousKg: 50, hazardTags: ['Lead-Acid Battery'] },
  isActive: true,
};

const customCat: Category = {
  id: 'c5',
  slug: 'water-aerators',
  name: 'Water Aerators',
  archetype: 'custom_annual',
  legacyName: 'Standard Tap',
  upgradeName: 'Sensor Aerator',
  unitLabel: 'tap',
  specs: { legacyAnnualUnits: 120, upgradeAnnualUnits: 45, customUnitLabel: 'kL', emissionFactorPerUnit: 0.4 },
  userInputSchema: [
    { key: 'quantity', label: 'Taps', unit: 'taps', min: 5, max: 1000, step: 5, default: 50 },
    { key: 'usageMultiplierPct', label: 'Intensity', unit: '%', min: 50, max: 200, step: 10, default: 100 },
    { key: 'resourceRate', label: 'Water Cost', unit: '₹/kL', min: 10, max: 200, step: 5, default: 50 },
  ],
  unitCost: 1200,
  lifespanYears: 6,
  legacyMaintCostYr: 200,
  upgradeMaintCostYr: 100,
  ewasteBreakdown: { totalKg: 0.8, metalsKg: 0.6, plasticsKg: 0.2, hazardousKg: 0, hazardTags: [] },
  isActive: true,
};

test('power_swap computes positive savings, CO2 offset, and e-waste breakdown', () => {
  const res = calculateSavings(ledCat, getDefaultInputs(ledCat));
  assert.ok(res.annualSavings > 0);
  assert.ok(res.co2OffsetTons > 0);
  assert.equal(res.eWasteWeightKg, 150);
  assert.equal(res.eWasteBreakdown.hazardousKg, 25);
  assert.ok(res.breakevenYears !== null && res.breakevenYears < 1);
});

test('thermal_hvac computes COP-based savings accurately', () => {
  const res = calculateSavings(hvacCat, getDefaultInputs(hvacCat));
  assert.ok(res.legacyAnnualEnergyKWh > res.upgradeAnnualEnergyKWh);
  assert.ok(res.annualSavings > 0);
  assert.equal(res.tcoData.length, 11);
});

test('energy_generation applies degradation and inverter replacement at year 12', () => {
  const res = calculateSavings(solarCat, getDefaultInputs(solarCat), 15);
  assert.equal(res.tcoData.length, 16);
  const y11 = res.tcoData[11].upgradeCost;
  const y12 = res.tcoData[12].upgradeCost;
  assert.equal(y12 - y11, 136000);
});

test('fuel_switch computes diesel-to-grid savings and emission reduction', () => {
  const res = calculateSavings(fuelCat, getDefaultInputs(fuelCat));
  assert.ok(res.annualSavings > 0);
  assert.ok(res.co2OffsetTons > 0);
});

test('custom_annual computes custom unit savings cleanly', () => {
  const res = calculateSavings(customCat, getDefaultInputs(customCat));
  assert.ok(res.annualSavings > 0);
  assert.ok(res.co2OffsetTons > 0);
});

test('guards against negative/zero/NaN inputs and negative savings payback', () => {
  const badUpgrade: Category = {
    ...ledCat,
    specs: { legacyPowerW: 10, upgradePowerW: 50, defaultLoadFactorPct: 100 },
    legacyMaintCostYr: 0,
    upgradeMaintCostYr: 500,
  };
  const res = calculateSavings(badUpgrade, { quantity: -5, runtimeHrs: Number.NaN, electricityRate: 8 });
  assert.ok(res.annualSavings < 0);
  assert.equal(res.breakevenYears, null);
  assert.equal(res.eWasteWeightKg, 0.3);
});

test('compareUpgradeToFd accurately evaluates upgrade ROI against a 7% compounded FD', () => {
  const res = calculateSavings(ledCat, getDefaultInputs(ledCat), 5);
  const fd = compareUpgradeToFd(res.capex, res.annualSavings, res.horizonYears, res.horizonSavings);
  assert.equal(fd.fdRatePct, 7);
  assert.equal(fd.beatsFd, true);
  assert.ok(fd.upgradeAnnualRoiPct !== null && fd.upgradeAnnualRoiPct > 100);
  assert.ok(fd.multiplier !== null && fd.multiplier > 1);

  const losingFd = compareUpgradeToFd(100000, 2000, 5, 10000);
  assert.equal(losingFd.beatsFd, false);

  const zeroCapex = compareUpgradeToFd(0, 5000, 5, 25000);
  assert.equal(zeroCapex.upgradeAnnualRoiPct, null);
  assert.equal(zeroCapex.beatsFd, true);
});
