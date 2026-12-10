import React, { useEffect, useState } from 'react';
import { useData } from '../../context/DataContext';
import { calculateSavings, getDefaultInputs } from '../../utils/savingsCalculator';
import { DynamicCalculatorInputs } from '../DynamicCalculatorInputs';
import type { CalculatorInputs } from '../../types/ecosync';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  HelpCircle,
  Leaf,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';

interface CalculatorSectionProps {
  onNavigate: (view: string) => void;
}

export const CalculatorSection: React.FC<CalculatorSectionProps> = ({ onNavigate }) => {
  const { activeCategories, currentUser } = useData();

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

  useEffect(() => {
    if (!selectedCategory) return;
    setInputs(getDefaultInputs(selectedCategory));
    setHorizonYears(Math.min(25, Math.max(5, selectedCategory.lifespanYears)));
  }, [selectedCategory]);

  const savings = selectedCategory
    ? calculateSavings(selectedCategory, inputs, horizonYears)
    : null;

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);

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
            Adjust the sliders for your facility to estimate annual electricity savings, payback
            period, carbon prevented, and e-waste weight.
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
            {savings && selectedCategory && (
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

                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate(currentUser ? 'dashboard' : 'auth')}
                    className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 group text-sm sm:text-base"
                  >
                    {currentUser
                      ? 'Open Dashboard to Post Requirement'
                      : 'Like these numbers? Sign in to get real Vendor quotes'}
                    <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Recharts Visualizations */}
        {savings && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 shadow-sm">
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
                <p className="text-slate-500 text-xs">
                  Cumulative spend including lifecycle replacements: Keep old gear vs. EcoSync
                  upgrade.
                </p>
              </div>
              <div className="h-72 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={savings.tcoData}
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
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1' }}
                      labelFormatter={(label) => `Year ${label}`}
                      formatter={(value: any) => [formatCurrency(Number(value)), '']}
                    />
                    <Legend verticalAlign="top" height={36} />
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
                  </LineChart>
                </ResponsiveContainer>
              </div>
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
    </section>
  );
};
