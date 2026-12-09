import React from 'react';
import type { CalculatorInputs, Category } from '../types/ecosync';
import { ARCHETYPE_META } from '../utils/savingsCalculator';
import { Info } from 'lucide-react';

interface DynamicCalculatorInputsProps {
  categories: Category[];
  selectedCatId: string;
  onSelectCategory: (catId: string) => void;
  inputs: CalculatorInputs;
  onChangeInput: (key: string, value: number) => void;
  horizonYears: number;
  onChangeHorizon: (years: number) => void;
  compact?: boolean;
}

export const DynamicCalculatorInputs: React.FC<DynamicCalculatorInputsProps> = ({
  categories,
  selectedCatId,
  onSelectCategory,
  inputs,
  onChangeInput,
  horizonYears,
  onChangeHorizon,
  compact = false,
}) => {
  const selectedCategory = categories.find((c) => c.id === selectedCatId) || categories[0];
  if (!selectedCategory) {
    return (
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
        No active goods categories available. An Admin can add goods in the Admin Panel.
      </div>
    );
  }

  const meta = ARCHETYPE_META[selectedCategory.archetype];

  return (
    <div className="space-y-5">
      {/* Category Selection */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Upgrade Category
          </label>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {meta.shortLabel}
          </span>
        </div>
        <select
          value={selectedCategory.id}
          onChange={(e) => onSelectCategory(e.target.value)}
          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 text-sm font-medium focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
        >
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name} ({ARCHETYPE_META[cat.archetype].shortLabel})
            </option>
          ))}
        </select>
      </div>

      {/* Dynamic Inputs defined by Category Schema */}
      <div className="space-y-4">
        {selectedCategory.userInputSchema.map((field) => {
          const val = inputs[field.key] ?? field.default;
          return (
            <div key={field.key} className="space-y-1.5">
              <div className="flex justify-between items-center gap-2 text-xs">
                <label className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <span>{field.label}</span>
                  {field.help && (
                    <span title={field.help} className="text-slate-400 hover:text-emerald-600 cursor-help">
                      <Info size={12} />
                    </span>
                  )}
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={val}
                    onChange={(e) => {
                      const parsed = parseFloat(e.target.value);
                      if (!Number.isNaN(parsed)) {
                        onChangeInput(field.key, parsed);
                      }
                    }}
                    className="w-20 px-2 py-1 text-right bg-slate-50 border border-slate-300 rounded text-emerald-700 font-mono font-bold text-xs focus:outline-none focus:border-emerald-500"
                  />
                  <span className="text-slate-500 font-mono text-[11px] min-w-[46px]">{field.unit}</span>
                </div>
              </div>
              <input
                type="range"
                min={field.min}
                max={field.max}
                step={field.step}
                value={Math.min(field.max, Math.max(field.min, val))}
                onChange={(e) => onChangeInput(field.key, parseFloat(e.target.value))}
                className="w-full accent-emerald-600 bg-slate-200 h-2 rounded-lg cursor-pointer"
              />
              {!compact && (
                <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                  <span>{field.min.toLocaleString()}</span>
                  <span>{field.max.toLocaleString()} {field.unit}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Analysis Horizon Selector */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
        <span className="font-semibold text-slate-600">Projection Horizon:</span>
        <div className="flex gap-1.5">
          {[5, 10, 15, 25].map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => onChangeHorizon(yr)}
              className={`px-2.5 py-1 rounded font-mono font-bold transition ${
                horizonYears === yr
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {yr}Y
            </button>
          ))}
        </div>
      </div>

      {/* Hardware Lifecycle Summary Card */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2 text-slate-600">
        <div className="flex items-center justify-between font-bold text-slate-700 uppercase tracking-wider text-[10px]">
          <span className="flex items-center gap-1.5">
            <Info size={12} className="text-emerald-600" />
            Comparison Profile
          </span>
          <span className="font-mono text-slate-500">Life: {selectedCategory.lifespanYears} yrs</span>
        </div>
        <p className="leading-relaxed">
          Replacing <span className="text-amber-700 font-semibold">{selectedCategory.legacyName}</span> with{' '}
          <span className="text-emerald-700 font-semibold">{selectedCategory.upgradeName}</span>.
        </p>
        <div className="pt-2 border-t border-slate-200 flex flex-wrap justify-between gap-2 text-[11px] text-slate-500">
          <span>
            Est. Capex:{' '}
            <span className="text-slate-900 font-mono font-bold">
              ₹{selectedCategory.unitCost.toLocaleString()}/{selectedCategory.unitLabel}
            </span>
          </span>
          <span>
            E-Waste:{' '}
            <span className="text-slate-900 font-mono font-bold">
              {selectedCategory.ewasteBreakdown.totalKg} kg/{selectedCategory.unitLabel}
            </span>
          </span>
        </div>
        {selectedCategory.ewasteBreakdown.hazardTags.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {selectedCategory.ewasteBreakdown.hazardTags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-semibold"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
