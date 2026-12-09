import React, { useMemo, useState } from 'react';
import { useData } from '../context/DataContext';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { ARCHETYPE_META, calculateSavings, getDefaultInputs } from '../utils/savingsCalculator';
import type {
  Category,
  CategoryArchetype,
  CategorySpecs,
  InputFieldSchema,
} from '../types/ecosync';
import {
  Archive,
  Award,
  Check,
  Edit3,
  Layers,
  PlusCircle,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';

function buildDefaultSchemaForArchetype(
  archetype: CategoryArchetype,
  unitLabel: string,
  defaultQty: number
): InputFieldSchema[] {
  const pluralUnit = unitLabel.endsWith('s') ? unitLabel : `${unitLabel}s`;
  switch (archetype) {
    case 'power_swap':
      return [
        { key: 'quantity', label: 'Quantity', unit: pluralUnit, min: 1, max: 5000, step: 10, default: defaultQty },
        { key: 'runtimeHrs', label: 'Daily Runtime', unit: 'hrs/day', min: 1, max: 24, step: 1, default: 12 },
        { key: 'operatingDaysYr', label: 'Operating Days / Year', unit: 'days/yr', min: 50, max: 365, step: 5, default: 365 },
        { key: 'electricityRate', label: 'Electricity Tariff', unit: '₹/kWh', min: 3, max: 20, step: 0.5, default: 8 },
      ];
    case 'thermal_hvac':
      return [
        { key: 'quantity', label: 'Number of Units', unit: pluralUnit, min: 1, max: 500, step: 1, default: defaultQty },
        { key: 'runtimeHrs', label: 'Cooling Hours / Day', unit: 'hrs/day', min: 1, max: 24, step: 1, default: 10 },
        { key: 'operatingDaysYr', label: 'Cooling Days / Year', unit: 'days/yr', min: 60, max: 365, step: 5, default: 240 },
        { key: 'electricityRate', label: 'Electricity Tariff', unit: '₹/kWh', min: 3, max: 20, step: 0.5, default: 9 },
      ];
    case 'energy_generation':
      return [
        { key: 'quantity', label: 'Number of Systems', unit: pluralUnit, min: 1, max: 100, step: 1, default: defaultQty },
        { key: 'electricityRate', label: 'Grid Tariff Offset', unit: '₹/kWh', min: 3, max: 20, step: 0.5, default: 9 },
        { key: 'selfConsumptionPct', label: 'Grid Offset Efficiency', unit: '%', min: 50, max: 100, step: 5, default: 95 },
      ];
    case 'fuel_switch':
      return [
        { key: 'quantity', label: 'Units Replaced', unit: pluralUnit, min: 1, max: 100, step: 1, default: defaultQty },
        { key: 'runtimeHrs', label: 'Operating Hours / Day', unit: 'hrs/day', min: 1, max: 24, step: 0.5, default: 4 },
        { key: 'operatingDaysYr', label: 'Operating Days / Year', unit: 'days/yr', min: 30, max: 365, step: 5, default: 300 },
        { key: 'fuelPrice', label: 'Fuel Price', unit: '₹/unit', min: 20, max: 200, step: 1, default: 92 },
        { key: 'electricityRate', label: 'Grid Tariff', unit: '₹/kWh', min: 3, max: 20, step: 0.5, default: 8 },
      ];
    case 'custom_annual':
      return [
        { key: 'quantity', label: 'Quantity', unit: pluralUnit, min: 1, max: 1000, step: 5, default: defaultQty },
        { key: 'usageMultiplierPct', label: 'Usage Intensity', unit: '%', min: 50, max: 200, step: 10, default: 100 },
        { key: 'resourceRate', label: 'Resource Cost', unit: '₹/unit', min: 1, max: 500, step: 1, default: 20 },
      ];
  }
}

export const AdminPanel: React.FC = () => {
  const {
    users,
    categories,
    setPartnerVerification,
    addCategory,
    updateCategory,
    toggleCategoryActive,
    requirements,
    disposalLogs,
  } = useData();

  // Partner Verification Filters
  const [partnerFilter, setPartnerFilter] = useState<'all' | 'unverified' | 'verified'>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState('');

  // Guided Goods Builder State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [archetype, setArchetype] = useState<CategoryArchetype>('power_swap');
  const [catName, setCatName] = useState('');
  const [legacyName, setLegacyName] = useState('');
  const [upgradeName, setUpgradeName] = useState('');
  const [unitLabel, setUnitLabel] = useState('unit');
  const [defaultQty, setDefaultQty] = useState(100);

  // Archetype-specific specs
  const [legacyPowerW, setLegacyPowerW] = useState(60);
  const [upgradePowerW, setUpgradePowerW] = useState(18);
  const [loadFactorPct, setLoadFactorPct] = useState(100);
  const [coolingTR, setCoolingTR] = useState(2.0);
  const [legacyCOP, setLegacyCOP] = useState(3.1);
  const [upgradeCOP, setUpgradeCOP] = useState(5.2);
  const [refrigerantLegacy, setRefrigerantLegacy] = useState('R-22');
  const [refrigerantUpgrade, setRefrigerantUpgrade] = useState('R-32');
  const [systemCapacityKWp, setSystemCapacityKWp] = useState(10);
  const [annualYieldPerKWp, setAnnualYieldPerKWp] = useState(1500);
  const [degradationPctYr, setDegradationPctYr] = useState(0.5);
  const [inverterReplaceYear, setInverterReplaceYear] = useState(12);
  const [inverterReplaceCost, setInverterReplaceCost] = useState(65000);
  const [fuelUnit, setFuelUnit] = useState('L');
  const [legacyFuelPerHr, setLegacyFuelPerHr] = useState(3.8);
  const [upgradeFuelPerHr, setUpgradeFuelPerHr] = useState(0);
  const [fuelEmissionFactorKg, setFuelEmissionFactorKg] = useState(2.68);
  const [upgradeGridKWhPerHr, setUpgradeGridKWhPerHr] = useState(4.5);
  const [customUnitLabel, setCustomUnitLabel] = useState('kL');
  const [legacyAnnualUnits, setLegacyAnnualUnits] = useState(120);
  const [upgradeAnnualUnits, setUpgradeAnnualUnits] = useState(45);
  const [emissionFactorPerUnit, setEmissionFactorPerUnit] = useState(0.5);

  // Financials & E-Waste
  const [unitCost, setUnitCost] = useState(500);
  const [lifespanYears, setLifespanYears] = useState(5);
  const [legacyMaintCostYr, setLegacyMaintCostYr] = useState(150);
  const [upgradeMaintCostYr, setUpgradeMaintCostYr] = useState(50);
  const [metalsKg, setMetalsKg] = useState(0.4);
  const [plasticsKg, setPlasticsKg] = useState(0.2);
  const [hazardousKg, setHazardousKg] = useState(0.1);
  const [hazardTagsInput, setHazardTagsInput] = useState('Copper Winding');
  const [formSuccess, setFormSuccess] = useState('');

  const nonAdminUsers = users.filter((u) => u.role !== 'Admin');
  const verifiedUsers = nonAdminUsers.filter((u) => u.isVerified);
  const unverifiedUsers = nonAdminUsers.filter((u) => !u.isVerified);

  const filteredPartners = nonAdminUsers.filter((u) => {
    if (partnerFilter === 'verified') return u.isVerified;
    if (partnerFilter === 'unverified') return !u.isVerified;
    return true;
  });

  const totalWasteKg = disposalLogs
    .filter((l) => l.status === 'Recycled')
    .reduce((acc, curr) => acc + curr.toxicWasteDivertedKg, 0);

  const draftCategory: Omit<Category, 'id'> = useMemo(() => {
    const specs: CategorySpecs = { emissionFactorKgPerKwh: 0.82 };
    if (archetype === 'power_swap') {
      specs.legacyPowerW = Math.max(0, legacyPowerW);
      specs.upgradePowerW = Math.max(0, upgradePowerW);
      specs.defaultLoadFactorPct = Math.max(5, loadFactorPct);
    } else if (archetype === 'thermal_hvac') {
      specs.coolingCapacityTR = Math.max(0.1, coolingTR);
      specs.legacyCOP = Math.max(0.5, legacyCOP);
      specs.upgradeCOP = Math.max(0.5, upgradeCOP);
      specs.defaultLoadFactorPct = Math.max(10, loadFactorPct);
      specs.refrigerantLegacy = refrigerantLegacy;
      specs.refrigerantUpgrade = refrigerantUpgrade;
    } else if (archetype === 'energy_generation') {
      specs.systemCapacityKWp = Math.max(0.1, systemCapacityKWp);
      specs.annualYieldPerKWp = Math.max(100, annualYieldPerKWp);
      specs.degradationPctYr = Math.max(0, degradationPctYr);
      specs.inverterReplaceYear = Math.max(0, inverterReplaceYear);
      specs.inverterReplaceCost = Math.max(0, inverterReplaceCost);
    } else if (archetype === 'fuel_switch') {
      specs.fuelUnit = fuelUnit || 'L';
      specs.legacyFuelPerHr = Math.max(0, legacyFuelPerHr);
      specs.upgradeFuelPerHr = Math.max(0, upgradeFuelPerHr);
      specs.fuelEmissionFactorKg = Math.max(0, fuelEmissionFactorKg);
      specs.upgradeGridKWhPerHr = Math.max(0, upgradeGridKWhPerHr);
      specs.gridEmissionFactorKg = 0.82;
    } else {
      specs.customUnitLabel = customUnitLabel || 'unit';
      specs.legacyAnnualUnits = Math.max(0, legacyAnnualUnits);
      specs.upgradeAnnualUnits = Math.max(0, upgradeAnnualUnits);
      specs.emissionFactorPerUnit = Math.max(0, emissionFactorPerUnit);
    }

    const totalWaste = Number((Math.max(0, metalsKg) + Math.max(0, plasticsKg) + Math.max(0, hazardousKg)).toFixed(2));
    const tags = hazardTagsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const safeSlug =
      (catName || 'custom-good')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') +
      '-' +
      Math.random().toString(36).substring(2, 6);

    return {
      slug: safeSlug,
      name: catName.trim() || 'Untitled Upgrade Profile',
      archetype,
      legacyName: legacyName.trim() || 'Baseline Equipment',
      upgradeName: upgradeName.trim() || 'High-Efficiency Upgrade',
      unitLabel: unitLabel.trim() || 'unit',
      specs,
      userInputSchema: buildDefaultSchemaForArchetype(archetype, unitLabel.trim() || 'unit', Math.max(1, defaultQty)),
      unitCost: Math.max(0, unitCost),
      lifespanYears: Math.max(1, Math.min(50, lifespanYears)),
      legacyMaintCostYr: Math.max(0, legacyMaintCostYr),
      upgradeMaintCostYr: Math.max(0, upgradeMaintCostYr),
      ewasteBreakdown: {
        totalKg: totalWaste,
        metalsKg: Math.max(0, metalsKg),
        plasticsKg: Math.max(0, plasticsKg),
        hazardousKg: Math.max(0, hazardousKg),
        hazardTags: tags,
      },
      isActive: true,
    };
  }, [
    archetype,
    catName,
    legacyName,
    upgradeName,
    unitLabel,
    defaultQty,
    legacyPowerW,
    upgradePowerW,
    loadFactorPct,
    coolingTR,
    legacyCOP,
    upgradeCOP,
    refrigerantLegacy,
    refrigerantUpgrade,
    systemCapacityKWp,
    annualYieldPerKWp,
    degradationPctYr,
    inverterReplaceYear,
    inverterReplaceCost,
    fuelUnit,
    legacyFuelPerHr,
    upgradeFuelPerHr,
    fuelEmissionFactorKg,
    upgradeGridKWhPerHr,
    customUnitLabel,
    legacyAnnualUnits,
    upgradeAnnualUnits,
    emissionFactorPerUnit,
    unitCost,
    lifespanYears,
    legacyMaintCostYr,
    upgradeMaintCostYr,
    metalsKg,
    plasticsKg,
    hazardousKg,
    hazardTagsInput,
  ]);

  const previewCategory: Category = { id: 'preview', ...draftCategory };
  const previewResult = calculateSavings(previewCategory, getDefaultInputs(previewCategory));

  const resetBuilder = () => {
    setEditingId(null);
    setWizardStep(1);
    setCatName('');
    setLegacyName('');
    setUpgradeName('');
    setUnitLabel('unit');
    setDefaultQty(100);
  };

  const handleLoadForEdit = (cat: Category) => {
    setEditingId(cat.id);
    setArchetype(cat.archetype);
    setCatName(cat.name);
    setLegacyName(cat.legacyName);
    setUpgradeName(cat.upgradeName);
    setUnitLabel(cat.unitLabel);
    setDefaultQty(cat.userInputSchema.find((f) => f.key === 'quantity')?.default || 10);
    setUnitCost(cat.unitCost);
    setLifespanYears(cat.lifespanYears);
    setLegacyMaintCostYr(cat.legacyMaintCostYr);
    setUpgradeMaintCostYr(cat.upgradeMaintCostYr);
    setMetalsKg(cat.ewasteBreakdown.metalsKg);
    setPlasticsKg(cat.ewasteBreakdown.plasticsKg);
    setHazardousKg(cat.ewasteBreakdown.hazardousKg);
    setHazardTagsInput(cat.ewasteBreakdown.hazardTags.join(', '));

    const s = cat.specs;
    if (cat.archetype === 'power_swap') {
      setLegacyPowerW(s.legacyPowerW ?? 40);
      setUpgradePowerW(s.upgradePowerW ?? 18);
      setLoadFactorPct(s.defaultLoadFactorPct ?? 100);
    } else if (cat.archetype === 'thermal_hvac') {
      setCoolingTR(s.coolingCapacityTR ?? 2);
      setLegacyCOP(s.legacyCOP ?? 3.1);
      setUpgradeCOP(s.upgradeCOP ?? 5.2);
      setLoadFactorPct(s.defaultLoadFactorPct ?? 75);
      setRefrigerantLegacy(s.refrigerantLegacy ?? 'R-22');
      setRefrigerantUpgrade(s.refrigerantUpgrade ?? 'R-32');
    } else if (cat.archetype === 'energy_generation') {
      setSystemCapacityKWp(s.systemCapacityKWp ?? 10);
      setAnnualYieldPerKWp(s.annualYieldPerKWp ?? 1500);
      setDegradationPctYr(s.degradationPctYr ?? 0.5);
      setInverterReplaceYear(s.inverterReplaceYear ?? 12);
      setInverterReplaceCost(s.inverterReplaceCost ?? 65000);
    } else if (cat.archetype === 'fuel_switch') {
      setFuelUnit(s.fuelUnit ?? 'L');
      setLegacyFuelPerHr(s.legacyFuelPerHr ?? 3.8);
      setUpgradeFuelPerHr(s.upgradeFuelPerHr ?? 0);
      setFuelEmissionFactorKg(s.fuelEmissionFactorKg ?? 2.68);
      setUpgradeGridKWhPerHr(s.upgradeGridKWhPerHr ?? 4.5);
    } else {
      setCustomUnitLabel(s.customUnitLabel ?? 'unit');
      setLegacyAnnualUnits(s.legacyAnnualUnits ?? 100);
      setUpgradeAnnualUnits(s.upgradeAnnualUnits ?? 40);
      setEmissionFactorPerUnit(s.emissionFactorPerUnit ?? 0.5);
    }
    setWizardStep(2);
  };

  const handleSaveCategory = async () => {
    setActionError('');
    if (!catName.trim() || !upgradeName.trim()) {
      setActionError('Please enter a profile name and upgrade hardware name.');
      return;
    }

    const res = editingId
      ? await updateCategory(editingId, draftCategory)
      : await addCategory(draftCategory);

    if (res.error) {
      setActionError(res.error);
      return;
    }

    setFormSuccess(editingId ? 'Goods profile updated!' : 'New goods profile published to catalog!');
    resetBuilder();
    setTimeout(() => setFormSuccess(''), 3000);
  };

  const handleToggleBadge = async (userId: string, nextVerified: boolean) => {
    setActionError('');
    const res = await setPartnerVerification(userId, nextVerified, noteDrafts[userId]);
    if (res.error) setActionError(res.error);
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold">
          {actionError}
        </div>
      )}

      {/* Overview Stats */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Registered Partners</span>
            <Users size={18} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-black mt-2 text-slate-900">
            {nonAdminUsers.length}{' '}
            <span className="text-xs text-emerald-600 font-semibold">
              ({verifiedUsers.length} Verified)
            </span>
          </p>
          <p className="text-[10px] text-slate-500 mt-2">All partners have instant platform access</p>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Goods Catalog</span>
            <Layers size={18} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-black mt-2 text-slate-900">{categories.length}</p>
          <p className="text-[10px] text-slate-500 mt-2">
            {categories.filter((c) => c.isActive).length} active profiles
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Active Listings</span>
            <ShieldAlert size={18} className="text-amber-600" />
          </div>
          <p className="text-2xl font-black mt-2 text-slate-900">
            {requirements.filter((r) => r.status === 'Open' || r.status === 'Bidding').length}
          </p>
          <p className="text-[10px] text-slate-500 mt-2">Open &amp; active bidding orders</p>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Tonnage Diverted</span>
            <Award size={18} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-black mt-2 text-emerald-600">
            {totalWasteKg.toLocaleString()} kg
          </p>
          <p className="text-[10px] text-slate-500 mt-2">Certified e-waste recycled</p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Due-Diligence & Trust Badge Registry */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Shield className="text-emerald-600" size={20} />
                  Due-Diligence &amp; Trust Badges
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Partners can transact immediately. Assign Verified badges after due diligence.
                </p>
              </div>
              <div className="flex bg-slate-100 p-1 rounded-lg text-[11px] font-bold">
                {(['all', 'unverified', 'verified'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setPartnerFilter(tab)}
                    className={`px-2.5 py-1 rounded capitalize transition ${
                      partnerFilter === tab
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab} (
                    {tab === 'all'
                      ? nonAdminUsers.length
                      : tab === 'verified'
                      ? verifiedUsers.length
                      : unverifiedUsers.length}
                    )
                  </button>
                ))}
              </div>
            </div>

            {filteredPartners.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-slate-200 rounded-lg text-slate-400 text-xs">
                No partners match this filter.
              </div>
            ) : (
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {filteredPartners.map((partner) => (
                  <div
                    key={partner.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap justify-between items-start gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900">{partner.name}</span>
                          <VerifiedBadge isVerified={partner.isVerified} compact />
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {partner.email} • <span className="font-mono font-semibold">{partner.role}</span>
                        </p>
                      </div>

                      {partner.isVerified ? (
                        <button
                          type="button"
                          onClick={() => handleToggleBadge(partner.id, false)}
                          className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 text-slate-600 hover:text-red-700 font-bold transition text-[11px]"
                        >
                          Revoke Badge
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleBadge(partner.id, true)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition text-[11px] inline-flex items-center gap-1 shadow-sm"
                        >
                          <ShieldCheck size={12} />
                          Award Verified Badge
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      placeholder="Optional due-diligence note (e.g. GST & ISO-14001 verified)"
                      value={noteDrafts[partner.id] ?? partner.verificationNotes ?? ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [partner.id]: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-[11px] text-slate-700 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Existing Goods Catalog Management */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Layers className="text-emerald-600" size={18} />
              Published Goods Catalog ({categories.length})
            </h3>
            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1 text-xs">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className={`p-3 rounded-xl border flex flex-wrap justify-between items-center gap-2 ${
                    cat.isActive
                      ? 'bg-slate-50 border-slate-200'
                      : 'bg-slate-100/70 border-slate-200 opacity-70'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{cat.name}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                        {ARCHETYPE_META[cat.archetype].shortLabel}
                      </span>
                      {!cat.isActive && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200 text-slate-600 font-bold">
                          Archived
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Capex: ₹{cat.unitCost.toLocaleString()}/{cat.unitLabel} • Life: {cat.lifespanYears}y • Waste: {cat.ewasteBreakdown.totalKg}kg
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleLoadForEdit(cat)}
                      className="px-2.5 py-1.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold inline-flex items-center gap-1"
                    >
                      <Edit3 size={12} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCategoryActive(cat.id, !cat.isActive)}
                      className="px-2.5 py-1.5 rounded bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 font-semibold inline-flex items-center gap-1"
                    >
                      {cat.isActive ? <Archive size={12} /> : <RotateCcw size={12} />}
                      {cat.isActive ? 'Archive' : 'Restore'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: 3-Step Guided Goods Builder */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 h-fit shadow-sm space-y-5">
          <div className="flex justify-between items-start gap-2">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <PlusCircle className="text-emerald-600" size={20} />
                {editingId ? 'Edit Goods Profile' : 'Guided Goods Builder (Admin Only)'}
              </h3>
              <p className="text-slate-500 text-xs mt-0.5">
                Pick a template, enter engineering specs, and preview before publishing.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetBuilder}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 underline"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {formSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg font-semibold flex items-center gap-2">
              <Check size={14} />
              {formSuccess}
            </div>
          )}

          {/* Stepper Indicator */}
          <div className="grid grid-cols-3 gap-2 text-[11px] font-bold">
            {[
              { step: 1 as const, label: '1. Template' },
              { step: 2 as const, label: '2. Variables & Specs' },
              { step: 3 as const, label: '3. Live Preview' },
            ].map((item) => (
              <button
                key={item.step}
                type="button"
                onClick={() => setWizardStep(item.step)}
                className={`py-2 px-2 rounded-lg border transition text-center ${
                  wizardStep === item.step
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* STEP 1: Choose Template */}
          {wizardStep === 1 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-600">
                Select the comparison model that matches this infrastructure good:
              </p>
              <div className="space-y-2.5">
                {(Object.keys(ARCHETYPE_META) as CategoryArchetype[]).map((key) => {
                  const meta = ARCHETYPE_META[key];
                  const selected = archetype === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setArchetype(key);
                        setWizardStep(2);
                      }}
                      className={`w-full text-left p-3.5 rounded-xl border transition ${
                        selected
                          ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-400'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-sm text-slate-900">{meta.title}</span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-emerald-700">
                          {meta.shortLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{meta.description}</p>
                      <p className="text-[11px] text-slate-400 mt-1">Examples: {meta.examples}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: Variables & Specs */}
          {wizardStep === 2 && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-600">Display Name</label>
                  <input
                    type="text"
                    placeholder="e.g. 5TR VRF HVAC Upgrade"
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-slate-900"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-bold text-slate-600">Unit Label &amp; Default Qty</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="unit / AC"
                      value={unitLabel}
                      onChange={(e) => setUnitLabel(e.target.value)}
                      className="w-1/2 px-2.5 py-2 bg-slate-50 border border-slate-300 rounded text-slate-900"
                    />
                    <input
                      type="number"
                      min={1}
                      value={defaultQty}
                      onChange={(e) => setDefaultQty(Number(e.target.value))}
                      className="w-1/2 px-2.5 py-2 bg-slate-50 border border-slate-300 rounded text-slate-900"
                      title="Default quantity in calculator"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-600">Legacy / Baseline Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Old Fixed-Speed AC"
                    value={legacyName}
                    onChange={(e) => setLegacyName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-bold text-slate-600">New / Upgrade Name</label>
                  <input
                    type="text"
                    placeholder="e.g. 5-Star Inverter AC"
                    value={upgradeName}
                    onChange={(e) => setUpgradeName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-slate-900"
                  />
                </div>
              </div>

              {/* Archetype-Specific Variables */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  {ARCHETYPE_META[archetype].title} Variables
                </p>

                {archetype === 'power_swap' && (
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Legacy (W)</label>
                      <input type="number" min={0} value={legacyPowerW} onChange={(e) => setLegacyPowerW(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Upgrade (W)</label>
                      <input type="number" min={0} value={upgradePowerW} onChange={(e) => setUpgradePowerW(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Load Factor (%)</label>
                      <input type="number" min={10} max={100} value={loadFactorPct} onChange={(e) => setLoadFactorPct(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                  </div>
                )}

                {archetype === 'thermal_hvac' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Capacity (TR)</label>
                        <input type="number" step={0.5} min={0.5} value={coolingTR} onChange={(e) => setCoolingTR(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Legacy COP/ISEER</label>
                        <input type="number" step={0.1} min={0.5} value={legacyCOP} onChange={(e) => setLegacyCOP(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Upgrade COP/ISEER</label>
                        <input type="number" step={0.1} min={0.5} value={upgradeCOP} onChange={(e) => setUpgradeCOP(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Load Factor (%)</label>
                        <input type="number" min={10} max={100} value={loadFactorPct} onChange={(e) => setLoadFactorPct(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Legacy Refrigerant</label>
                        <input type="text" value={refrigerantLegacy} onChange={(e) => setRefrigerantLegacy(e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-semibold mb-1">Upgrade Refrigerant</label>
                        <input type="text" value={refrigerantUpgrade} onChange={(e) => setRefrigerantUpgrade(e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                      </div>
                    </div>
                  </div>
                )}

                {archetype === 'energy_generation' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Capacity (kWp)</label>
                      <input type="number" step={0.5} min={0.5} value={systemCapacityKWp} onChange={(e) => setSystemCapacityKWp(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Yield (kWh/kWp/yr)</label>
                      <input type="number" step={50} min={200} value={annualYieldPerKWp} onChange={(e) => setAnnualYieldPerKWp(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Degradation (%/yr)</label>
                      <input type="number" step={0.1} min={0} value={degradationPctYr} onChange={(e) => setDegradationPctYr(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Inverter Swap (Yr / ₹)</label>
                      <div className="flex gap-1">
                        <input type="number" min={0} value={inverterReplaceYear} onChange={(e) => setInverterReplaceYear(Number(e.target.value))} className="w-1/3 px-2 py-1.5 bg-white border border-slate-300 rounded" />
                        <input type="number" min={0} value={inverterReplaceCost} onChange={(e) => setInverterReplaceCost(Number(e.target.value))} className="w-2/3 px-2 py-1.5 bg-white border border-slate-300 rounded" />
                      </div>
                    </div>
                  </div>
                )}

                {archetype === 'fuel_switch' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Fuel Unit (e.g. L, kg)</label>
                      <input type="text" value={fuelUnit} onChange={(e) => setFuelUnit(e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Fuel CO2 (kg/unit)</label>
                      <input type="number" step={0.01} min={0} value={fuelEmissionFactorKg} onChange={(e) => setFuelEmissionFactorKg(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Legacy Fuel / hr</label>
                      <input type="number" step={0.1} min={0} value={legacyFuelPerHr} onChange={(e) => setLegacyFuelPerHr(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Upgrade Grid (kWh/hr)</label>
                      <input type="number" step={0.1} min={0} value={upgradeGridKWhPerHr} onChange={(e) => setUpgradeGridKWhPerHr(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                  </div>
                )}

                {archetype === 'custom_annual' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Resource Unit (e.g. kL)</label>
                      <input type="text" value={customUnitLabel} onChange={(e) => setCustomUnitLabel(e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">CO2 Factor (kg/unit)</label>
                      <input type="number" step={0.05} min={0} value={emissionFactorPerUnit} onChange={(e) => setEmissionFactorPerUnit(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Legacy Units / Yr</label>
                      <input type="number" min={0} value={legacyAnnualUnits} onChange={(e) => setLegacyAnnualUnits(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                    <div>
                      <label className="block text-slate-600 font-semibold mb-1">Upgrade Units / Yr</label>
                      <input type="number" min={0} value={upgradeAnnualUnits} onChange={(e) => setUpgradeAnnualUnits(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                    </div>
                  </div>
                )}
              </div>

              {/* Capex, Lifespan, Maintenance */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Capex / Unit (₹)</label>
                  <input type="number" min={0} value={unitCost} onChange={(e) => setUnitCost(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Lifespan (Years)</label>
                  <input type="number" min={1} max={50} value={lifespanYears} onChange={(e) => setLifespanYears(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Legacy Maint./Yr (₹)</label>
                  <input type="number" min={0} value={legacyMaintCostYr} onChange={(e) => setLegacyMaintCostYr(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Upgrade Maint./Yr (₹)</label>
                  <input type="number" min={0} value={upgradeMaintCostYr} onChange={(e) => setUpgradeMaintCostYr(Number(e.target.value))} className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded" />
                </div>
              </div>

              {/* E-Waste Breakdown */}
              <div className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  E-Waste Material Breakdown (per legacy unit)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">Metals (kg)</label>
                    <input type="number" step={0.1} min={0} value={metalsKg} onChange={(e) => setMetalsKg(Number(e.target.value))} className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded" />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">Plastics (kg)</label>
                    <input type="number" step={0.1} min={0} value={plasticsKg} onChange={(e) => setPlasticsKg(Number(e.target.value))} className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded" />
                  </div>
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">Hazardous (kg)</label>
                    <input type="number" step={0.05} min={0} value={hazardousKg} onChange={(e) => setHazardousKg(Number(e.target.value))} className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded" />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">Hazard Tags (comma-separated)</label>
                  <input type="text" value={hazardTagsInput} onChange={(e) => setHazardTagsInput(e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded" />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(1)}
                  className="w-1/3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setWizardStep(3)}
                  className="w-2/3 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow"
                >
                  Preview Calculation →
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Live Sanity Check Preview */}
          {wizardStep === 3 && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Sparkles size={14} className="text-emerald-600" />
                    Sanity Check ({defaultQty} {unitLabel}s)
                  </span>
                  <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                    {ARCHETYPE_META[archetype].shortLabel}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 bg-white rounded border border-slate-200">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Annual ROI</span>
                    <p className={`text-base font-black font-mono ${previewResult.annualSavings >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      ₹{previewResult.annualSavings.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-2.5 bg-white rounded border border-slate-200">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Payback</span>
                    <p className="text-base font-black font-mono text-slate-900">
                      {previewResult.breakevenYears === null ? 'No payback' : `${previewResult.breakevenYears} Yrs`}
                    </p>
                  </div>
                  <div className="p-2.5 bg-white rounded border border-slate-200">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">CO2 Offset</span>
                    <p className="text-base font-black font-mono text-teal-600">
                      {previewResult.co2OffsetTons} Tons/yr
                    </p>
                  </div>
                  <div className="p-2.5 bg-white rounded border border-slate-200">
                    <span className="text-[10px] text-slate-500 uppercase font-bold">E-Waste Diverted</span>
                    <p className="text-base font-black font-mono text-amber-600">
                      {previewResult.eWasteWeightKg.toLocaleString()} kg
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-slate-600 bg-white p-2.5 rounded border border-slate-200">
                  {previewResult.formulaSummary}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(2)}
                  className="w-1/3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg"
                >
                  Edit Specs
                </button>
                <button
                  type="button"
                  onClick={handleSaveCategory}
                  className="w-2/3 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow"
                >
                  {editingId ? 'Save Updated Profile' : 'Publish Good to Catalog'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
