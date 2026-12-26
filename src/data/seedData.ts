import type {
  Bid,
  Category,
  DisposalLog,
  Requirement,
  SavedAnalysis,
  UserProfile,
} from '../types/ecosync';
import { calculateSavings, getDefaultInputs } from '../utils/savingsCalculator.ts';

export const sandboxUsers: UserProfile[] = [
  { id: 'u1', name: 'EcoSync Governor', email: 'admin@ecosync.com', role: 'Admin', isVerified: true, rating: 5.0 },
  { id: 'u2', name: 'Tata Industrial Corp', email: 'tata@ecosync.com', role: 'Organization', isVerified: true, rating: 4.9 },
  { id: 'u3', name: 'Apex Electronics Retail', email: 'apex@ecosync.com', role: 'Organization', isVerified: false, rating: 4.7 },
  { id: 'u4', name: 'GreenVolt Hardware Solutions', email: 'greenvolt@ecosync.com', role: 'Vendor', isVerified: true, rating: 4.8 },
  { id: 'u5', name: 'BriteLight LED Suppliers', email: 'britelight@ecosync.com', role: 'Vendor', isVerified: false, rating: 4.5 },
  { id: 'u9', name: 'EcoBeam Lighting Systems', email: 'ecobeam@ecosync.com', role: 'Vendor', isVerified: true, rating: 4.7 },
  { id: 'u6', name: 'CleanCycle E-Waste Recyclers', email: 'cleancycle@ecosync.com', role: 'Recycler', isVerified: true, rating: 4.9 },
  { id: 'u7', name: 'EcoMelt Metals & Plastics', email: 'ecomelt@ecosync.com', role: 'Recycler', isVerified: false, rating: 4.6 },
  { id: 'u8', name: 'Priya Sharma (Compliance)', email: 'verifier@ecosync.com', role: 'Verifier', isVerified: true, rating: 5.0 },
];

export const initialCategories: Category[] = [
  {
    id: 't8-led-18w',
    slug: 't8-led-18w',
    name: 'T8 to LED 18W',
    archetype: 'power_swap',
    legacyName: 'T8 Fluorescent Tube (36W)',
    upgradeName: 'LED Tube (18W)',
    unitLabel: 'tube',
    specs: {
      legacyPowerW: 36,
      upgradePowerW: 18,
      defaultLoadFactorPct: 100,
      emissionFactorKgPerKwh: 0.82,
    },
    userInputSchema: [
      { key: 'quantity', label: 'Quantity', unit: 'tubes', min: 10, max: 5000, step: 10, default: 500, help: 'Number of lighting tubes to replace' },
      { key: 'runtimeHrs', label: 'Daily Runtime', unit: 'hrs/day', min: 1, max: 24, step: 1, default: 12 },
      { key: 'operatingDaysYr', label: 'Operating Days / Year', unit: 'days/yr', min: 100, max: 365, step: 5, default: 365 },
      { key: 'electricityRate', label: 'Electricity Tariff', unit: '₹/kWh', min: 3, max: 20, step: 0.5, default: 8 },
    ],
    unitCost: 350,
    lifespanYears: 5,
    legacyMaintCostYr: 150,
    upgradeMaintCostYr: 50,
    ewasteBreakdown: {
      totalKg: 0.3,
      metalsKg: 0.12,
      plasticsKg: 0.13,
      hazardousKg: 0.05,
      hazardTags: ['Mercury Vapor', 'Ballast'],
    },
    isActive: true,
  },
  {
    id: 'fan-bldc-28w',
    slug: 'fan-bldc-28w',
    name: 'Fan 75W to BLDC 28W',
    archetype: 'power_swap',
    legacyName: 'Standard AC Fan (75W)',
    upgradeName: 'BLDC Ceiling Fan (28W)',
    unitLabel: 'fan',
    specs: {
      legacyPowerW: 75,
      upgradePowerW: 28,
      defaultLoadFactorPct: 100,
      emissionFactorKgPerKwh: 0.82,
    },
    userInputSchema: [
      { key: 'quantity', label: 'Quantity', unit: 'fans', min: 10, max: 2000, step: 10, default: 250 },
      { key: 'runtimeHrs', label: 'Daily Runtime', unit: 'hrs/day', min: 1, max: 24, step: 1, default: 14 },
      { key: 'operatingDaysYr', label: 'Operating Days / Year', unit: 'days/yr', min: 100, max: 365, step: 5, default: 330 },
      { key: 'electricityRate', label: 'Electricity Tariff', unit: '₹/kWh', min: 3, max: 20, step: 0.5, default: 8 },
    ],
    unitCost: 2800,
    lifespanYears: 10,
    legacyMaintCostYr: 250,
    upgradeMaintCostYr: 75,
    ewasteBreakdown: {
      totalKg: 12.0,
      metalsKg: 8.5,
      plasticsKg: 2.5,
      hazardousKg: 1.0,
      hazardTags: ['Copper Winding', 'Capacitor'],
    },
    isActive: true,
  },
  {
    id: 'solar-on-grid-10kw',
    slug: 'solar-on-grid-10kw',
    name: 'Solar On-Grid 10kW',
    archetype: 'energy_generation',
    legacyName: 'Grid Power (Baseline)',
    upgradeName: 'Solar PV Array 10kW',
    unitLabel: '10kW array',
    specs: {
      systemCapacityKWp: 10,
      annualYieldPerKWp: 1500,
      degradationPctYr: 0.5,
      inverterReplaceYear: 12,
      inverterReplaceCost: 65000,
      emissionFactorKgPerKwh: 0.82,
    },
    userInputSchema: [
      { key: 'quantity', label: 'Number of 10kW Arrays', unit: 'arrays', min: 1, max: 50, step: 1, default: 2, help: 'Each array adds 10 kWp rooftop capacity' },
      { key: 'electricityRate', label: 'Grid Tariff Offset', unit: '₹/kWh', min: 3, max: 20, step: 0.5, default: 9 },
      { key: 'selfConsumptionPct', label: 'Grid Offset Efficiency', unit: '%', min: 50, max: 100, step: 5, default: 95 },
    ],
    unitCost: 480000,
    lifespanYears: 25,
    legacyMaintCostYr: 0,
    upgradeMaintCostYr: 3000,
    ewasteBreakdown: {
      totalKg: 185.0,
      metalsKg: 110.0,
      plasticsKg: 45.0,
      hazardousKg: 30.0,
      hazardTags: ['PV Silicon', 'Inverter PCB'],
    },
    isActive: true,
  },
  {
    id: 'hvac-split-inverter',
    slug: 'hvac-split-inverter',
    name: '2TR AC (Fixed-Speed to 5-Star Inverter)',
    archetype: 'thermal_hvac',
    legacyName: 'Legacy 2TR Fixed-Speed AC (ISEER 3.1 / R-22)',
    upgradeName: '5-Star Inverter AC (ISEER 5.2 / R-32)',
    unitLabel: 'AC unit',
    specs: {
      coolingCapacityTR: 2.0,
      legacyCOP: 3.1,
      upgradeCOP: 5.2,
      defaultLoadFactorPct: 75,
      refrigerantLegacy: 'R-22',
      refrigerantUpgrade: 'R-32',
      emissionFactorKgPerKwh: 0.82,
    },
    userInputSchema: [
      { key: 'quantity', label: 'Number of AC Units', unit: 'units', min: 1, max: 500, step: 1, default: 25 },
      { key: 'runtimeHrs', label: 'Cooling Hours / Day', unit: 'hrs/day', min: 1, max: 24, step: 1, default: 10 },
      { key: 'operatingDaysYr', label: 'Cooling Days / Year', unit: 'days/yr', min: 60, max: 365, step: 5, default: 240 },
      { key: 'electricityRate', label: 'Electricity Tariff', unit: '₹/kWh', min: 3, max: 20, step: 0.5, default: 9 },
    ],
    unitCost: 54000,
    lifespanYears: 10,
    legacyMaintCostYr: 4500,
    upgradeMaintCostYr: 2200,
    ewasteBreakdown: {
      totalKg: 48.0,
      metalsKg: 32.0,
      plasticsKg: 10.0,
      hazardousKg: 6.0,
      hazardTags: ['R-22 Refrigerant', 'Compressor Oil'],
    },
    isActive: true,
  },
  {
    id: 'dg-to-hybrid-bess',
    slug: 'dg-to-hybrid-bess',
    name: 'Diesel Genset (15kVA) to Solar-BESS Hybrid',
    archetype: 'fuel_switch',
    legacyName: '15kVA Diesel Generator',
    upgradeName: 'LiFePO4 Battery + Solar Hybrid Backup',
    unitLabel: 'backup unit',
    specs: {
      fuelUnit: 'L',
      legacyFuelPerHr: 3.8,
      upgradeFuelPerHr: 0,
      fuelEmissionFactorKg: 2.68,
      upgradeGridKWhPerHr: 4.5,
      gridEmissionFactorKg: 0.82,
    },
    userInputSchema: [
      { key: 'quantity', label: 'Backup Units Replaced', unit: 'units', min: 1, max: 50, step: 1, default: 2 },
      { key: 'runtimeHrs', label: 'Backup Hours / Day', unit: 'hrs/day', min: 1, max: 16, step: 0.5, default: 4 },
      { key: 'operatingDaysYr', label: 'Operating Days / Year', unit: 'days/yr', min: 30, max: 365, step: 5, default: 300 },
      { key: 'fuelPrice', label: 'Diesel Price', unit: '₹/L', min: 60, max: 130, step: 1, default: 92 },
      { key: 'electricityRate', label: 'Grid Charging Tariff', unit: '₹/kWh', min: 3, max: 20, step: 0.5, default: 8 },
    ],
    unitCost: 320000,
    lifespanYears: 12,
    legacyMaintCostYr: 18000,
    upgradeMaintCostYr: 5000,
    ewasteBreakdown: {
      totalKg: 420.0,
      metalsKg: 340.0,
      plasticsKg: 30.0,
      hazardousKg: 50.0,
      hazardTags: ['Waste Engine Oil', 'Lead-Acid Starter Battery'],
    },
    isActive: true,
  },
];

function buildSeedRequirement(
  id: string,
  org: UserProfile,
  cat: Category,
  overrides: Record<string, number>,
  status: Requirement['status'],
  datePosted: string
): Requirement {
  const inputValues = { ...getDefaultInputs(cat), ...overrides };
  const calc = calculateSavings(cat, inputValues);
  return {
    id,
    orgId: org.id,
    orgName: org.name,
    orgVerified: org.isVerified,
    categoryId: cat.id,
    categorySnapshot: cat,
    inputValues,
    projectedMetrics: {
      annualSavings: calc.annualSavings,
      breakevenYears: calc.breakevenYears,
      co2OffsetTons: calc.co2OffsetTons,
      eWasteWeightKg: calc.eWasteWeightKg,
      eWasteBreakdown: calc.eWasteBreakdown,
      capex: calc.capex,
      fiveYearSavings: calc.fiveYearSavings,
    },
    status,
    datePosted,
  };
}

export const initialRequirements: Requirement[] = [
  buildSeedRequirement(
    'r1',
    sandboxUsers[1],
    initialCategories[0],
    { quantity: 1200, runtimeHrs: 12, electricityRate: 9 },
    'Bidding',
    '2026-07-01'
  ),
  buildSeedRequirement(
    'r2',
    sandboxUsers[2],
    initialCategories[1],
    { quantity: 350, runtimeHrs: 18, electricityRate: 8 },
    'Open',
    '2026-07-03'
  ),
];

export const initialBids: Bid[] = [
  {
    id: 'b1',
    requirementId: 'r1',
    vendorId: 'u4',
    vendorName: 'GreenVolt Hardware Solutions',
    vendorVerified: true,
    pricePerUnit: 330,
    totalAmount: 396000,
    deliveryTimelineDays: 14,
    warrantyYears: 5,
    vendorNotes: 'Includes BIS-certified drivers and on-site installation.',
    rating: 4.8,
    status: 'Pending',
    dateSubmitted: '2026-07-02',
  },
  {
    id: 'b2',
    requirementId: 'r1',
    vendorId: 'u5',
    vendorName: 'BriteLight LED Suppliers',
    vendorVerified: false,
    pricePerUnit: 215,
    totalAmount: 258000,
    deliveryTimelineDays: 28,
    warrantyYears: 1,
    vendorNotes: 'Economy uncertified batch, pallet drop only.',
    rating: 4.5,
    status: 'Pending',
    dateSubmitted: '2026-07-02',
  },
  {
    id: 'b3',
    requirementId: 'r1',
    vendorId: 'u9',
    vendorName: 'EcoBeam Lighting Systems',
    vendorVerified: true,
    pricePerUnit: 345,
    totalAmount: 414000,
    deliveryTimelineDays: 10,
    warrantyYears: 5,
    vendorNotes: 'BEE 5-star rated tubes with 4kV surge protection.',
    rating: 4.7,
    status: 'Pending',
    dateSubmitted: '2026-07-03',
  },
];

export const initialDisposalLogs: DisposalLog[] = [];

export const initialSavedAnalyses: SavedAnalysis[] = (() => {
  const cat = initialCategories[0];
  const inputs = { ...getDefaultInputs(cat), quantity: 500, runtimeHrs: 12, electricityRate: 9 };
  const horizonYears = Math.min(25, Math.max(5, cat.lifespanYears));
  const calc = calculateSavings(cat, inputs, horizonYears);
  return [
    {
      id: 'sa_seed_1',
      orgId: 'u2',
      title: 'Pune Plant Bay-2 Tube Lighting Audit',
      categoryId: cat.id,
      categorySnapshot: structuredClone(cat),
      inputValues: inputs,
      projectedMetrics: {
        annualSavings: calc.annualSavings,
        breakevenYears: calc.breakevenYears,
        co2OffsetTons: calc.co2OffsetTons,
        eWasteWeightKg: calc.eWasteWeightKg,
        eWasteBreakdown: calc.eWasteBreakdown,
        capex: calc.capex,
        fiveYearSavings: calc.fiveYearSavings,
      },
      horizonYears,
      notes: 'Baseline energy audit prepared for Q3 capital budget review.',
      createdAt: '2026-07-02T10:15:00.000Z',
      updatedAt: '2026-07-02T10:15:00.000Z',
    },
  ];
})();
