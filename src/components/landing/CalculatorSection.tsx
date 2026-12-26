import React, { useEffect, useMemo, useState } from 'react';
import { useData } from '../../context/DataContext';
import {
  calculateSavings,
  compareUpgradeToFd,
  getDefaultInputs,
} from '../../utils/savingsCalculator';
import { runMonteCarloForecast } from '../../utils/ml';
import { DynamicCalculatorInputs } from '../DynamicCalculatorInputs';
import type { CalculatorInputs } from '../../types/ecosync';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BookmarkPlus,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Globe,
  HelpCircle,
  Info,
  Landmark,
  Leaf,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { AnalysisReportModal } from '../AnalysisReportModal';
import { savePendingAnalysis } from '../../utils/pendingAnalysis';

interface CalculatorSectionProps {
  onNavigate: (view: string) => void;
}

export const CalculatorSection: React.FC<CalculatorSectionProps> = ({ onNavigate }) => {
  const { activeCategories, currentUser, saveAnalysis } = useData();

  const [selectedCatId, setSelectedCatId] = useState<string>(activeCategories[0]?.id || '');
  const selectedCategory =
    activeCategories.find((c) => c.id === selectedCatId) || activeCategories[0];

  const [inputs, setInputs] = useState<CalculatorInputs>(() =>
    selectedCategory ? getDefaultInputs(selectedCategory) : { quantity: 1 }
  );
  const [horizonYears, setHorizonYears] = useState<number>(
    selectedCategory ? Math.min(25, Math.max(5, selectedCategory.lifespanYears)) : 10
  );
  const [showFormula, setShowFormula] = useState(false);
  const [scaleMultiplier, setScaleMultiplier] = useState<1 | 1000>(1);
  const [enableMlForecast, setEnableMlForecast] = useState(false);
  const [showMlAssumptions, setShowMlAssumptions] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showSavePrompt, setShowSavePrompt] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');
  const [saveNotes, setSaveNotes] = useState('');
  const [savingAnalysis, setSavingAnalysis] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!selectedCategory) return;
    setInputs(getDefaultInputs(selectedCategory));
    setHorizonYears(Math.min(25, Math.max(5, selectedCategory.lifespanYears)));
    setSaveFeedback(null);
    setShowSavePrompt(false);
  }, [selectedCategory]);

  const handleSaveToAccountClick = () => {
    if (!selectedCategory) return;
    setSaveFeedback(null);

    if (!currentUser) {
      savePendingAnalysis({
        title: `${selectedCategory.name} Upgrade Analysis`,
        categoryId: selectedCategory.id,
        categorySnapshot: selectedCategory,
        inputValues: inputs,
        horizonYears,
        createdAt: new Date().toISOString(),
      });
      onNavigate('auth');
      return;
    }

    if (currentUser.role !== 'Organization') {
      setSaveFeedback({
        type: 'info',
        message:
          'Only Organization accounts can store saved reports. You can still download PDF or CSV reports anytime.',
      });
      return;
    }

    setSaveTitle(`${selectedCategory.name} Upgrade Analysis`);
    setSaveNotes('');
    setShowSavePrompt((prev) => !prev);
  };

  const handleConfirmSaveAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategory) return;
    setSavingAnalysis(true);
    setSaveFeedback(null);
    const res = await saveAnalysis(saveTitle, selectedCategory, inputs, horizonYears, saveNotes);
    setSavingAnalysis(false);
    if (res.error) {
      setSaveFeedback({ type: 'error', message: res.error });
      return;
    }
    setShowSavePrompt(false);
    setSaveFeedback({
      type: 'success',
      message: 'Analysis saved to your Organization account. View it anytime under Saved Reports.',
    });
  };

  const savings = useMemo(
    () => (selectedCategory ? calculateSavings(selectedCategory, inputs, horizonYears) : null),
    [selectedCategory, inputs, horizonYears]
  );

  const mlForecast = useMemo(
    () =>
      enableMlForecast && selectedCategory && savings
        ? runMonteCarloForecast(selectedCategory, inputs, horizonYears, savings)
        : null,
    [enableMlForecast, selectedCategory, inputs, horizonYears, savings]
  );

  const fdComparison = savings
    ? compareUpgradeToFd(
        savings.capex,
        savings.annualSavings,
        savings.horizonYears,
        savings.horizonSavings
      )
    : null;

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);

  const formatCompactInr = (val: number) => {
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';
    if (abs >= 10_000_000) return `${sign}₹${(abs / 10_000_000).toFixed(2)} Cr`;
    if (abs >= 100_000) return `${sign}₹${(abs / 100_000).toFixed(2)}L`;
    return formatCurrency(val);
  };

  // Compute physical energy/fuel unit saved per year honestly from the active archetype
  const getAnnualResourceSaved = () => {
    if (!savings || !selectedCategory) return { value: 0, unit: 'kWh', label: 'Electricity Saved / Yr' };
    if (selectedCategory.archetype === 'fuel_switch') {
      const fuelUnit = selectedCategory.specs.fuelUnit || 'L';
      return {
        value: Math.max(0, savings.legacyAnnualEnergyKWh),
        unit: fuelUnit,
        label: `Fuel Displaced / Yr`,
      };
    }
    if (selectedCategory.archetype === 'custom_annual') {
      const unit = selectedCategory.specs.customUnitLabel || 'units';
      return {
        value: Math.max(0, savings.legacyAnnualEnergyKWh - savings.upgradeAnnualEnergyKWh),
        unit,
        label: `Resource Saved / Yr`,
      };
    }
    return {
      value: Math.max(0, savings.legacyAnnualEnergyKWh - savings.upgradeAnnualEnergyKWh),
      unit: 'kWh',
      label:
        selectedCategory.archetype === 'energy_generation'
          ? 'Clean Grid Offset / Yr'
          : 'Grid Electricity Saved / Yr',
    };
  };

  const resourceSaved = getAnnualResourceSaved();

  // Compute FD vs Upgrade horizontal bar widths cleanly
  const fdMaxBar = fdComparison && savings
    ? Math.max(1, fdComparison.fdHorizonGain, savings.horizonSavings)
    : 1;

  return (
    <section
      id="calculator"
      className="bg-emerald-50/50 border-y border-emerald-100 py-20 px-4 scroll-mt-16"
    >
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Section Framing */}
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-emerald-700 bg-white border border-emerald-200 px-3 py-1 rounded-full">
            Try It Live · No Login Required
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900">
            See Your Future Savings Before You Spend a Rupee
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            Adjust the sliders for your facility to estimate annual electricity savings, how returns
            stack up against a Bank FD, carbon prevented, and e-waste weight.
          </p>
        </div>

        {/* Main Calculator Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Inputs Column */}
            <div className="w-full lg:w-1/2 space-y-5">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                  <Zap className="text-emerald-600" size={20} />
                  Future Savings &amp; Impact Calculator
                </h3>
                <p className="text-slate-500 text-xs sm:text-sm mt-1">
                  Inputs adapt automatically across all 5 upgrade models.
                </p>
              </div>

              <DynamicCalculatorInputs
                categories={activeCategories}
                selectedCatId={selectedCategory?.id || ''}
                onSelectCategory={(id) => setSelectedCatId(id)}
                inputs={inputs}
                onChangeInput={(key, value) =>
                  setInputs((prev) => ({ ...prev, [key]: value }))
                }
                horizonYears={horizonYears}
                onChangeHorizon={setHorizonYears}
              />
            </div>

            {/* Outcomes Column */}
            {savings && selectedCategory && fdComparison && (
              <div className="w-full lg:w-1/2 flex flex-col justify-between space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Annual Savings
                      </span>
                      <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-600">
                        <TrendingUp size={16} />
                      </span>
                    </div>
                    <div className="mt-4">
                      <p
                        className={`text-2xl md:text-3xl font-extrabold font-mono ${
                          savings.annualSavings >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {formatCurrency(savings.annualSavings)}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">Operational savings per year</p>
                    </div>
                  </div>

                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Payback Period
                      </span>
                      <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-600">
                        <Clock size={16} />
                      </span>
                    </div>
                    <div className="mt-4">
                      <p className="text-2xl md:text-3xl font-extrabold text-slate-900 font-mono">
                        {savings.breakevenYears === null
                          ? 'No payback'
                          : `${savings.breakevenYears} Yrs`}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">Time to recover purchase cost</p>
                    </div>
                  </div>

                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        CO₂ Emissions Prevented
                      </span>
                      <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-600">
                        <Leaf size={16} />
                      </span>
                    </div>
                    <div className="mt-4">
                      <p className="text-2xl md:text-3xl font-extrabold text-teal-600 font-mono">
                        {savings.co2OffsetTons} Tons
                      </p>
                      <p className="text-xs text-slate-500 mt-1">Prevented annually (CO₂e)</p>
                    </div>
                  </div>

                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Old E-Waste to Recycle
                      </span>
                      <span className="p-1.5 rounded-lg bg-amber-100 text-amber-600">
                        <Trash2 size={16} />
                      </span>
                    </div>
                    <div className="mt-4">
                      <p className="text-2xl md:text-3xl font-extrabold text-amber-600 font-mono">
                        {savings.eWasteWeightKg.toLocaleString()} kg
                      </p>
                      <p className="text-xs text-slate-500 mt-1">Routed safely on Day 0</p>
                    </div>
                  </div>
                </div>

                {/* Purchase Cost & Net Savings Banner */}
                <div className="p-5 rounded-xl bg-gradient-to-r from-emerald-50/70 to-slate-50 border border-emerald-200/70 shadow-2xs space-y-2">
                  <div className="flex justify-between items-center text-sm font-semibold text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      Upfront Purchase Cost (CapEx):
                      <span
                        title="CapEx is the one-time upfront cost to buy the new energy-saving equipment."
                        className="text-slate-400 hover:text-emerald-700 cursor-help"
                      >
                        <HelpCircle size={14} />
                      </span>
                    </span>
                    <span className="text-slate-900 font-mono font-bold">
                      {formatCurrency(savings.capex)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm font-bold pt-2 border-t border-slate-200">
                    <span className="text-emerald-700">
                      {savings.horizonYears}-Year Cumulative Net Savings:
                    </span>
                    <span className="text-emerald-700 font-mono">
                      {formatCurrency(savings.horizonSavings)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFormula((s) => !s)}
                    className="pt-1 text-xs font-semibold text-slate-500 hover:text-emerald-700 inline-flex items-center gap-1"
                  >
                    {showFormula ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    How we calculated this
                  </button>
                  {showFormula && (
                    <p className="text-xs text-slate-600 bg-white/90 p-3 rounded-lg border border-slate-200 leading-relaxed">
                      {savings.formulaSummary}
                    </p>
                  )}
                </div>

                {/* Flipping "Dead Investment": Live Upgrade vs. 7% Bank FD Comparison */}
                <div className="p-4 sm:p-5 rounded-xl bg-slate-900 text-white space-y-3.5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                      <Landmark size={15} className="text-lime-300" />
                      Smart Investment Check: Upgrade vs. 7% Bank FD
                    </span>
                    {savings.capex === 0 ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-700 text-slate-200">
                        Zero CapEx
                      </span>
                    ) : fdComparison.beatsFd ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500 text-slate-950">
                        {fdComparison.multiplier && fdComparison.multiplier >= 1.1
                          ? `Beats 7% FD by ${fdComparison.multiplier}×`
                          : 'Beats a 7% Bank FD'}
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                        FD returns higher for these inputs
                      </span>
                    )}
                  </div>

                  <div className="space-y-2.5 text-xs">
                    {/* Bar 1: 7% Bank FD */}
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-slate-300">
                        <span>
                          If {formatCompactInr(savings.capex)} stays in a {fdComparison.fdRatePct}%
                          FD ({savings.horizonYears}Y gain)
                        </span>
                        <span className="font-mono font-bold text-slate-200">
                          {formatCompactInr(fdComparison.fdHorizonGain)} ({fdComparison.fdRatePct}
                          %/yr)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-slate-400 rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.max(
                              4,
                              Math.round((Math.max(0, fdComparison.fdHorizonGain) / fdMaxBar) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Bar 2: EcoSync Upgrade */}
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-white">
                        <span className="font-semibold">
                          This EcoSync Upgrade ({savings.horizonYears}Y net savings)
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            savings.horizonSavings >= 0 ? 'text-lime-300' : 'text-rose-300'
                          }`}
                        >
                          {formatCompactInr(savings.horizonSavings)}
                          {fdComparison.upgradeAnnualRoiPct !== null
                            ? ` (${fdComparison.upgradeAnnualRoiPct}%/yr)`
                            : ''}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            savings.horizonSavings >= 0 ? 'bg-emerald-400' : 'bg-rose-400'
                          }`}
                          style={{
                            width: `${
                              savings.horizonSavings > 0
                                ? Math.max(
                                    4,
                                    Math.round((savings.horizonSavings / fdMaxBar) * 100)
                                  )
                                : 4
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400 leading-relaxed border-t border-slate-800 pt-2">
                    Not a dead expense: benchmark assumes a 7.0% p.a. compounded Bank FD (pre-tax)
                    vs. your live calculator inputs net of upfront CapEx and lifecycle maintenance.
                  </p>
                </div>

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentUser && selectedCategory) {
                        savePendingAnalysis({
                          title: `${selectedCategory.name} Upgrade Analysis`,
                          categoryId: selectedCategory.id,
                          categorySnapshot: selectedCategory,
                          inputValues: inputs,
                          horizonYears,
                          createdAt: new Date().toISOString(),
                        });
                      }
                      onNavigate(currentUser ? 'dashboard' : 'auth');
                    }}
                    className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 group text-sm sm:text-base"
                  >
                    {currentUser
                      ? 'Open Dashboard to Post Requirement'
                      : 'Like these numbers? Sign in to get real Vendor quotes'}
                    <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </button>

                  <div
                    className={`grid gap-2.5 ${
                      currentUser?.role === 'Organization'
                        ? 'grid-cols-1 sm:grid-cols-2'
                        : 'grid-cols-1'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setShowReportModal(true)}
                      className="py-2.5 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 transition shadow-2xs"
                    >
                      <Download size={15} className="text-emerald-600" />
                      Download Report (PDF / CSV)
                    </button>

                    {currentUser?.role === 'Organization' && (
                      <button
                        type="button"
                        onClick={handleSaveToAccountClick}
                        className="py-2.5 px-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold text-xs flex items-center justify-center gap-2 transition"
                      >
                        <BookmarkPlus size={15} className="text-emerald-700" />
                        Save Report to Account
                      </button>
                    )}
                  </div>

                  {showSavePrompt && currentUser?.role === 'Organization' && (
                    <form
                      onSubmit={handleConfirmSaveAnalysis}
                      className="p-3.5 rounded-xl bg-slate-50 border border-emerald-200 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-900">
                          Save Analysis Snapshot
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowSavePrompt(false)}
                          className="text-slate-400 hover:text-slate-700"
                          aria-label="Cancel saving analysis"
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <input
                        type="text"
                        required
                        value={saveTitle}
                        onChange={(e) => setSaveTitle(e.target.value)}
                        placeholder="e.g., Main Plant Tube Lighting Audit"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <input
                        type="text"
                        value={saveNotes}
                        onChange={(e) => setSaveNotes(e.target.value)}
                        placeholder="Optional note (building wing, budget cycle, etc.)"
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="submit"
                        disabled={savingAnalysis}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition"
                      >
                        {savingAnalysis ? 'Saving Report...' : 'Confirm & Save to Organization Account'}
                      </button>
                    </form>
                  )}

                  {saveFeedback && (
                    <div
                      className={`p-3 rounded-xl text-xs font-semibold flex items-start gap-2 border ${
                        saveFeedback.type === 'success'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : saveFeedback.type === 'error'
                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}
                    >
                      {saveFeedback.type === 'success' && (
                        <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-emerald-600" />
                      )}
                      <span>{saveFeedback.message}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* National Scale Preview Strip (Idea 1: Small Change at National Scale) */}
        {savings && selectedCategory && (
          <div className="bg-white border border-emerald-200 rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                  <Globe size={20} />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Why This Matters for India’s Energy Demand
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    See how your exact upgrade looks for one facility vs. if 1,000 similar Indian
                    businesses made the same switch.
                  </p>
                </div>
              </div>

              <div className="inline-flex bg-slate-100 border border-slate-200 rounded-xl p-1 text-xs font-bold self-start md:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setScaleMultiplier(1)}
                  className={`px-3 py-1.5 rounded-lg transition inline-flex items-center gap-1.5 ${
                    scaleMultiplier === 1
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Building2 size={13} />
                  Your Facility (1×)
                </button>
                <button
                  type="button"
                  onClick={() => setScaleMultiplier(1000)}
                  className={`px-3 py-1.5 rounded-lg transition inline-flex items-center gap-1.5 ${
                    scaleMultiplier === 1000
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Globe size={13} />
                  1,000 Facilities (Scale)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {resourceSaved.label}
                </span>
                <p className="text-base sm:text-lg font-extrabold text-slate-900 font-mono mt-1">
                  {(resourceSaved.value * scaleMultiplier).toLocaleString('en-IN')}{' '}
                  {resourceSaved.unit}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Annual Bill Savings
                </span>
                <p className="text-base sm:text-lg font-extrabold text-emerald-700 font-mono mt-1">
                  {formatCompactInr(savings.annualSavings * scaleMultiplier)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  CO₂ Prevented / Yr
                </span>
                <p className="text-base sm:text-lg font-extrabold text-teal-700 font-mono mt-1">
                  {(savings.co2OffsetTons * scaleMultiplier).toLocaleString('en-IN', {
                    maximumFractionDigits: 1,
                  })}{' '}
                  Tons
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  E-Waste Routed Safely
                </span>
                <p className="text-base sm:text-lg font-extrabold text-amber-700 font-mono mt-1">
                  {(savings.eWasteWeightKg * scaleMultiplier).toLocaleString('en-IN')} kg
                </p>
              </div>
            </div>

            {scaleMultiplier === 1000 && (
              <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                <strong>Illustrative scale projection (1,000×):</strong> Computed directly from
                your current calculator inputs above to show how small, everyday upgrades compound
                into lower national grid demand and energy import dependence.
              </p>
            )}
          </div>
        )}

        {/* Recharts Visualizations */}
        {savings && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <span>{savings.horizonYears}-Year Cost Comparison: Keep Old vs. Upgrade</span>
                    <span
                      title="TCO (Total Cost of Ownership) adds up purchase cost, electricity/fuel bills, and maintenance over time."
                      className="text-slate-400 hover:text-emerald-600 cursor-help"
                    >
                      <HelpCircle size={15} />
                    </span>
                  </h3>
                  <p className="text-slate-500 text-xs mt-0.5">
                    {enableMlForecast
                      ? 'Probabilistic confidence band across 1,000 energy tariff & usage scenarios.'
                      : 'Cumulative spend including lifecycle replacements: Keep old gear vs. EcoSync upgrade.'}
                  </p>
                </div>

                <div className="inline-flex bg-slate-100 border border-slate-200 rounded-xl p-1 text-[11px] font-bold shrink-0 self-start">
                  <button
                    type="button"
                    onClick={() => setEnableMlForecast(false)}
                    className={`px-2.5 py-1.5 rounded-lg transition ${
                      !enableMlForecast
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Baseline
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnableMlForecast(true)}
                    className={`px-2.5 py-1.5 rounded-lg transition inline-flex items-center gap-1 ${
                      enableMlForecast
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-emerald-700'
                    }`}
                  >
                    <Sparkles size={12} />
                    ML Forecast
                  </button>
                </div>
              </div>

              <div className="h-72 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={enableMlForecast && mlForecast ? mlForecast.series : savings.tcoData}
                    margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="year"
                      stroke="#64748b"
                      label={{ value: 'Years', position: 'insideBottom', offset: -5 }}
                    />
                    <YAxis
                      stroke="#64748b"
                      tickFormatter={(val) => `₹${(val / 100000).toFixed(1)}L`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#cbd5e1',
                        borderRadius: '10px',
                      }}
                      labelFormatter={(label) => `Year ${label}`}
                      formatter={(value: any, name: any) => {
                        if (Array.isArray(value)) {
                          return [
                            `${formatCompactInr(Number(value[0]))} to ${formatCompactInr(
                              Number(value[1])
                            )}`,
                            String(name),
                          ];
                        }
                        return [formatCurrency(Number(value)), String(name)];
                      }}
                    />
                    <Legend verticalAlign="top" height={36} />
                    {enableMlForecast && mlForecast ? (
                      <>
                        <Area
                          type="monotone"
                          dataKey="legacyBand"
                          name="Keep Old Range (P10-P90)"
                          stroke="none"
                          fill="#f59e0b"
                          fillOpacity={0.14}
                          isAnimationActive={false}
                        />
                        <Area
                          type="monotone"
                          dataKey="upgradeBand"
                          name="Upgrade Range (P10-P90)"
                          stroke="none"
                          fill="#10b981"
                          fillOpacity={0.18}
                          isAnimationActive={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="legacyP50"
                          name="Keep Old (Tariff-Adj. P50)"
                          stroke="#f59e0b"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="upgradeP50"
                          name="EcoSync Upgrade (Expected P50)"
                          stroke="#10b981"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                      </>
                    ) : (
                      <>
                        <Line
                          type="monotone"
                          dataKey="legacyCost"
                          name="Keep Old Gear"
                          stroke="#f59e0b"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="upgradeCost"
                          name="EcoSync Upgrade"
                          stroke="#10b981"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                      </>
                    )}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              {enableMlForecast && mlForecast && (
                <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-3.5 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-extrabold text-emerald-900">
                      <Sparkles size={14} className="text-emerald-600 shrink-0" />
                      <span>
                        {mlForecast.fdBeatProbabilityPct}% probability of outperforming a{' '}
                        {mlForecast.fdRatePct}% Bank FD over {mlForecast.horizonYears} years
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowMlAssumptions((prev) => !prev)}
                      className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 inline-flex items-center gap-1"
                    >
                      <Info size={12} />
                      {showMlAssumptions ? 'Hide Math' : 'Assumptions'}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white rounded-lg p-2 border border-emerald-100">
                      <span className="block text-[10px] text-slate-500 font-semibold">
                        Conservative (P10)
                      </span>
                      <span className="font-mono font-bold text-slate-900">
                        {formatCompactInr(mlForecast.conservativeNetSavings)}
                      </span>
                    </div>
                    <div className="bg-white rounded-lg p-2 border border-emerald-200">
                      <span className="block text-[10px] text-emerald-700 font-semibold">
                        Expected (P50)
                      </span>
                      <span className="font-mono font-bold text-emerald-700">
                        {formatCompactInr(mlForecast.expectedNetSavings)}
                      </span>
                    </div>
                    <div className="bg-white rounded-lg p-2 border border-emerald-100">
                      <span className="block text-[10px] text-slate-500 font-semibold">
                        Optimistic (P90)
                      </span>
                      <span className="font-mono font-bold text-slate-900">
                        {formatCompactInr(mlForecast.optimisticNetSavings)}
                      </span>
                    </div>
                  </div>

                  {showMlAssumptions && (
                    <ul className="text-[11px] text-slate-700 space-y-1 pt-1.5 border-t border-emerald-200/80 list-disc pl-4">
                      {mlForecast.assumptions.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 shadow-sm">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  5-Year Cumulative Expense Breakdown
                </h3>
                <p className="text-slate-500 text-xs">
                  Energy/Fuel bills vs. Maintenance vs. Upfront Purchase Cost.
                </p>
              </div>
              <div className="h-72 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={savings.fiveYearBreakdown}
                    margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#64748b" />
                    <YAxis
                      stroke="#64748b"
                      tickFormatter={(val) => `₹${(val / 100000).toFixed(1)}L`}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
                      formatter={(value: any) => [formatCurrency(Number(value)), '']}
                    />
                    <Legend verticalAlign="top" height={36} />
                    <Bar dataKey="Capital" stackId="a" fill="#4f46e5" name="Purchase Cost (CapEx)" />
                    <Bar dataKey="Maintenance" stackId="a" fill="#f59e0b" name="Maintenance Cost" />
                    <Bar dataKey="Energy" stackId="a" fill="#10b981" name="Energy / Fuel Cost" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Corrected Day-0 Hardware Life & E-Waste Recycling Cycle */}
        {savings && selectedCategory && (
          <div className="bg-white border border-slate-200 p-6 md:p-8 rounded-2xl space-y-6 shadow-sm">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Hardware Life &amp; E-Waste Recycling Cycle
              </h3>
              <p className="text-slate-500 text-xs">
                What happens from Day 0 through the {selectedCategory.lifespanYears}-year lifecycle
                of {selectedCategory.upgradeName}.
              </p>
            </div>
            <div className="relative">
              <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-slate-200 -translate-y-1/2 hidden md:block"></div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-5 relative">
                <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 relative z-10 shadow-2xs">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-700 flex items-center justify-center font-bold text-sm mb-3">
                    01
                  </div>
                  <h4 className="font-bold text-emerald-800 text-sm flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold uppercase">
                      Day 0
                    </span>
                    <span>Deployment &amp; Old Hardware Pickup</span>
                  </h4>
                  <p className="text-slate-600 text-xs mt-1 leading-relaxed">
                    Install efficient hardware ({formatCurrency(savings.capex)}) and route old
                    e-waste ({savings.eWasteWeightKg.toLocaleString()} kg) immediately to your
                    selected certified recycler.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 relative z-10 shadow-2xs">
                  <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center font-bold text-sm mb-3">
                    02
                  </div>
                  <h4 className="font-bold text-slate-800 text-sm">
                    Break-Even Point (
                    {savings.breakevenYears === null ? 'N/A' : `Y${savings.breakevenYears}`})
                  </h4>
                  <p className="text-slate-500 text-xs mt-1 leading-relaxed">
                    Cumulative electricity savings fully recover your upfront purchase spend.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 relative z-10 shadow-2xs">
                  <div className="w-8 h-8 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center font-bold text-sm mb-3">
                    03
                  </div>
                  <h4 className="font-bold text-slate-800 text-sm">
                    Operational Run (Mid-Life · Y{Math.ceil(selectedCategory.lifespanYears / 2)})
                  </h4>
                  <p className="text-slate-500 text-xs mt-1 leading-relaxed">
                    Years of lower monthly utility bills and verified{' '}
                    {savings.co2OffsetTons} tons/yr CO₂ emissions prevented.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 relative z-10 shadow-2xs">
                  <div className="w-8 h-8 rounded-full bg-slate-200 border border-slate-300 text-slate-700 flex items-center justify-center font-bold text-sm mb-3">
                    04
                  </div>
                  <h4 className="font-bold text-slate-800 text-sm">
                    End-of-Life Renewal (Y{selectedCategory.lifespanYears})
                  </h4>
                  <p className="text-slate-500 text-xs mt-1 leading-relaxed">
                    Plan the next upgrade cycle and responsibly recycle the deployed hardware.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {savings && selectedCategory && (
        <AnalysisReportModal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          title={`${selectedCategory.name} Upgrade Analysis`}
          category={selectedCategory}
          inputs={inputs}
          horizonYears={horizonYears}
          savings={savings}
          organizationName={currentUser?.name}
          canSaveToAccount={currentUser?.role === 'Organization'}
          onSaveToAccount={() => {
            setShowReportModal(false);
            handleSaveToAccountClick();
          }}
        />
      )}
    </section>
  );
};
