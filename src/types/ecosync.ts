export type UserRole = 'Admin' | 'Verifier' | 'Organization' | 'Vendor' | 'Recycler';

export type CategoryArchetype =
  | 'power_swap'
  | 'thermal_hvac'
  | 'energy_generation'
  | 'fuel_switch'
  | 'custom_annual';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  verifiedAt?: string | null;
  verifiedBy?: string | null;
  verifiedByName?: string | null;
  verificationNotes?: string | null;
  rating: number;
  createdAt?: string;
}

export interface InputFieldSchema {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  default: number;
  help?: string;
}

export interface EWasteBreakdown {
  totalKg: number;
  metalsKg: number;
  plasticsKg: number;
  hazardousKg: number;
  hazardTags: string[];
}

export interface CategorySpecs {
  // power_swap
  legacyPowerW?: number;
  upgradePowerW?: number;
  defaultLoadFactorPct?: number;
  // thermal_hvac
  coolingCapacityTR?: number;
  legacyCOP?: number;
  upgradeCOP?: number;
  refrigerantLegacy?: string;
  refrigerantUpgrade?: string;
  // energy_generation
  systemCapacityKWp?: number;
  annualYieldPerKWp?: number;
  degradationPctYr?: number;
  inverterReplaceYear?: number;
  inverterReplaceCost?: number;
  // fuel_switch
  fuelUnit?: string;
  legacyFuelPerHr?: number;
  upgradeFuelPerHr?: number;
  fuelEmissionFactorKg?: number;
  upgradeGridKWhPerHr?: number;
  gridEmissionFactorKg?: number;
  // custom_annual
  legacyAnnualUnits?: number;
  upgradeAnnualUnits?: number;
  customUnitLabel?: string;
  emissionFactorPerUnit?: number;
  // shared
  emissionFactorKgPerKwh?: number;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  archetype: CategoryArchetype;
  legacyName: string;
  upgradeName: string;
  unitLabel: string;
  specs: CategorySpecs;
  userInputSchema: InputFieldSchema[];
  unitCost: number;
  lifespanYears: number;
  legacyMaintCostYr: number;
  upgradeMaintCostYr: number;
  ewasteBreakdown: EWasteBreakdown;
  isActive: boolean;
}

export type CalculatorInputs = Record<string, number>;

export interface ProjectedMetrics {
  annualSavings: number;
  breakevenYears: number | null;
  co2OffsetTons: number;
  eWasteWeightKg: number;
  eWasteBreakdown: EWasteBreakdown;
  capex: number;
  fiveYearSavings: number;
}

export interface Requirement {
  id: string;
  orgId: string;
  orgName: string;
  orgVerified: boolean;
  categoryId: string | null;
  categorySnapshot: Category;
  inputValues: CalculatorInputs;
  projectedMetrics: ProjectedMetrics;
  status: 'Open' | 'Bidding' | 'Fulfilled' | 'Cancelled';
  datePosted: string;
}

export interface Bid {
  id: string;
  requirementId: string;
  vendorId: string;
  vendorName: string;
  vendorVerified: boolean;
  pricePerUnit: number;
  totalAmount: number;
  deliveryTimelineDays: number;
  warrantyYears: number;
  vendorNotes?: string | null;
  rating: number;
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Withdrawn';
  dateSubmitted: string;
}

export interface PublicImpactStats {
  eWasteRecycledKg: number;
  co2PreventedTons: number;
  electricityMoneySavedInr: number;
  partnerCount: number;
  completedUpgrades: number;
}

export interface SavedAnalysis {
  id: string;
  orgId: string;
  title: string;
  categoryId: string | null;
  categorySnapshot: Category;
  inputValues: CalculatorInputs;
  projectedMetrics: ProjectedMetrics;
  horizonYears: number;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DisposalLog {
  id: string;
  requirementId: string;
  orgId: string;
  orgName: string;
  recyclerId: string;
  recyclerName: string;
  recyclerVerified: boolean;
  categoryName: string;
  quantity: number;
  ewasteBreakdown: EWasteBreakdown;
  toxicWasteDivertedKg: number;
  status: 'Dismantling' | 'In Transit' | 'Recycled';
  certificateIssued: boolean;
  certificateCode?: string | null;
  lastUpdated: string;
}
