import React, { useEffect, useState } from 'react';
import { useData } from '../context/DataContext';
import { calculateSavings, getDefaultInputs } from '../utils/savingsCalculator';
import { DynamicCalculatorInputs } from '../components/DynamicCalculatorInputs';
import type { CalculatorInputs } from '../types/ecosync';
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
  Activity,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  FlaskConical,
  Leaf,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';

interface LandingPageProps {
  onNavigate: (view: string) => void;
  onEnterDemo: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate, onEnterDemo }) => {
  const { activeCategories, currentUser, isDemoMode, enterDemoMode } = useData();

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

  const handleLaunchDemo = () => {
    enterDemoMode('Organization');
    onEnterDemo();
  };

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="text-center py-8 px-6 max-w-4xl mx-auto space-y-6 bg-white/75 backdrop-blur-sm rounded-3xl border border-white/80 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold">
          <Activity size={14} className="animate-pulse" />
          Real-Time B2B Circular Procurement
        </div>
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 leading-tight">
          Synchronize Infrastructure Upgrades with{' '}
          <span className="text-emerald-600">Circular Logistics</span>
        </h1>
        <p className="text-slate-600 text-lg md:text-xl max-w-2xl mx-auto">
          Model multi-year Total Cost of Ownership (TCO), list hardware upgrades in the B2B
          marketplace, and route legacy equipment into verified e-waste recycling streams.
        </p>
        <div className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate(currentUser ? 'dashboard' : 'auth')}
            className="w-full sm:w-auto px-7 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg shadow-lg transition duration-300 flex items-center justify-center gap-2 group"
          >
            {currentUser ? 'Go to My Dashboard' : 'Sign In / Get Started'}
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </button>
          {!isDemoMode && (
            <button
              type="button"
              onClick={handleLaunchDemo}
              className="w-full sm:w-auto px-7 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg shadow transition duration-300 flex items-center justify-center gap-2"
            >
              <FlaskConical size={16} className="text-amber-400" />
              Explore Interactive Demo
            </button>
          )}
          <a
            href="#calculator"
            className="w-full sm:w-auto px-7 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg border border-slate-200 transition duration-300 text-center"
          >
            Try Free TCO Calculator
          </a>
        </div>
      </section>

      {/* Platform Live Stats Ribbon */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-white border border-slate-200 p-6 rounded-2xl max-w-6xl mx-auto shadow-sm">
        <div className="text-center">
          <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">
            Toxic Waste Diverted
          </p>
          <p className="text-emerald-600 text-2xl font-black mt-1">42,850+ kg</p>
        </div>
        <div className="text-center border-l border-slate-200">
          <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">
            Carbon Offsets (CO2e)
          </p>
          <p className="text-teal-600 text-2xl font-black mt-1">1,240+ Tons</p>
        </div>
        <div className="text-center md:border-l border-slate-200">
          <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">
            Total TCO Saved
          </p>
          <p className="text-slate-900 text-2xl font-black mt-1">₹8.4M+</p>
        </div>
        <div className="text-center border-l border-slate-200">
          <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">
            Active B2B Partners
          </p>
          <p className="text-emerald-600 text-2xl font-black mt-1">120+ Companies</p>
        </div>
      </section>

      {/* Calculator Section */}
      <section
        id="calculator"
        className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 max-w-6xl mx-auto shadow-sm scroll-mt-6"
      >
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Inputs Column */}
          <div className="w-full lg:w-1/2 space-y-5">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
                <Zap className="text-emerald-600" size={22} />
                Infrastructure Upgrade Calculator
              </h2>
              <p className="text-slate-500 text-sm mt-1">
                Inputs adapt automatically to each infrastructure category.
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

          {/* Savings Outcome Cards */}
          {savings && selectedCategory && (
            <div className="w-full lg:w-1/2 flex flex-col justify-between space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Annual ROI Savings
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
                    <p className="text-xs text-slate-500 mt-1">Break-even ROI point</p>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      CO2 Emissions Reduced
                    </span>
                    <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-600">
                      <Leaf size={16} />
                    </span>
                  </div>
                  <div className="mt-4">
                    <p className="text-2xl md:text-3xl font-extrabold text-teal-600 font-mono">
                      {savings.co2OffsetTons} Tons
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Offset annually (CO2e)</p>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                  <div className="flex justify-between items-start">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Pending E-Waste Load
                    </span>
                    <span className="p-1.5 rounded-lg bg-amber-100 text-amber-600">
                      <Trash2 size={16} />
                    </span>
                  </div>
                  <div className="mt-4">
                    <p className="text-2xl md:text-3xl font-extrabold text-amber-600 font-mono">
                      {savings.eWasteWeightKg.toLocaleString()} kg
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Hardware routed to recyclers</p>
                  </div>
                </div>
              </div>

              {/* Capital & Horizon Savings Banner */}
              <div className="p-5 rounded-xl bg-gradient-to-r from-emerald-50/60 to-slate-50 border border-emerald-200/70 shadow-sm space-y-2">
                <div className="flex justify-between items-center text-sm font-semibold text-slate-600">
                  <span>Total Upfront Capital Cost (Capex):</span>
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
                  <p className="text-xs text-slate-600 bg-white/80 p-3 rounded-lg border border-slate-200 leading-relaxed">
                    {savings.formulaSummary}
                  </p>
                )}
              </div>

              {/* CTA Form Trigger */}
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate(currentUser ? 'dashboard' : 'auth')}
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg shadow-md transition duration-300 flex items-center justify-center gap-2 group text-base"
                >
                  {currentUser
                    ? 'Open Dashboard to Post Requirement'
                    : 'Sign in to post this requirement to the marketplace'}
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Visual Analytics / Recharts */}
      {savings && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
          <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 shadow-sm">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {savings.horizonYears}-Year TCO Break-Even Projection
              </h3>
              <p className="text-slate-500 text-xs">
                Cumulative expenditure including lifecycle replacements: Legacy vs. EcoSync upgrade.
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
                    name="Legacy Setup"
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
                Energy/Fuel (OpEx) vs. Maintenance (OpEx) vs. Capital (CapEx).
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
                  <Bar dataKey="Capital" stackId="a" fill="#4f46e5" name="Capital Expense (CapEx)" />
                  <Bar dataKey="Maintenance" stackId="a" fill="#f59e0b" name="Maintenance Cost" />
                  <Bar dataKey="Energy" stackId="a" fill="#10b981" name="Energy / Fuel Cost" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      )}

      {/* Replacement Cycle Timeline */}
      {savings && selectedCategory && (
        <section className="bg-white border border-slate-200 p-6 md:p-8 rounded-2xl max-w-6xl mx-auto space-y-6 shadow-sm">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Hardware Life &amp; E-Waste Recycling Cycle
            </h3>
            <p className="text-slate-500 text-xs">
              Lifecycle milestones triggered by deploying {selectedCategory.upgradeName}.
            </p>
          </div>
          <div className="relative">
            <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-slate-200 -translate-y-1/2 hidden md:block"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 relative z-10 shadow-sm">
                <div className="w-8 h-8 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center font-bold text-sm mb-3">
                  01
                </div>
                <h4 className="font-bold text-slate-800 text-sm">Deployment (Y0)</h4>
                <p className="text-slate-500 text-xs mt-1">
                  Procure efficient hardware. Upfront Capex: {formatCurrency(savings.capex)}.
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 relative z-10 shadow-sm">
                <div className="w-8 h-8 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center font-bold text-sm mb-3">
                  02
                </div>
                <h4 className="font-bold text-slate-800 text-sm">
                  ROI Break-Even (
                  {savings.breakevenYears === null ? 'N/A' : `Y${savings.breakevenYears}`})
                </h4>
                <p className="text-slate-500 text-xs mt-1">
                  Cumulative operational savings offset initial procurement spend.
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 relative z-10 shadow-sm">
                <div className="w-8 h-8 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center font-bold text-sm mb-3">
                  03
                </div>
                <h4 className="font-bold text-slate-800 text-sm">
                  Operational Run (Y{Math.ceil(selectedCategory.lifespanYears / 2)})
                </h4>
                <p className="text-slate-500 text-xs mt-1">
                  Mid-life efficiency run saving {savings.co2OffsetTons} tons CO2e/year.
                </p>
              </div>

              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 relative z-10 shadow-sm">
                <div className="w-8 h-8 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-700 flex items-center justify-center font-bold text-sm mb-3">
                  04
                </div>
                <h4 className="font-bold text-emerald-700 text-sm">
                  E-Waste Logistics (Y{selectedCategory.lifespanYears})
                </h4>
                <p className="text-slate-600 text-xs mt-1">
                  Legacy load ({savings.eWasteWeightKg.toLocaleString()} kg) routed to recyclers.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
