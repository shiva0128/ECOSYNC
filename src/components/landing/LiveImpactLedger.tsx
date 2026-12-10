import React from 'react';
import { useData } from '../../context/DataContext';
import { ArrowRight } from 'lucide-react';

interface LiveImpactLedgerProps {
  onLaunchDemo: () => void;
}

function formatInrCompact(amount: number): string {
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2).replace(/\.00$/, '')}L`;
  }
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export const LiveImpactLedger: React.FC<LiveImpactLedgerProps> = ({ onLaunchDemo }) => {
  const { publicStats } = useData();

  const metrics = [
    {
      label: 'E-Waste Safely Recycled',
      liveValue: publicStats.eWasteRecycledKg,
      goalValue: 10000,
      goalText: '10,000 kg',
      formatLive: (v: number) => `${v.toLocaleString('en-IN')} kg`,
      zeroText: 'Live verified: 0 kg',
    },
    {
      label: 'CO₂ Emissions Prevented',
      liveValue: publicStats.co2PreventedTons,
      goalValue: 500,
      goalText: '500 Tons',
      formatLive: (v: number) => `${v.toFixed(1).replace(/\.0$/, '')} Tons`,
      zeroText: 'Live verified: 0 Tons',
    },
    {
      label: 'Electricity Money Saved',
      liveValue: publicStats.electricityMoneySavedInr,
      goalValue: 5000000,
      goalText: '₹50L',
      formatLive: formatInrCompact,
      zeroText: 'Live verified: ₹0',
    },
    {
      label: 'Active Businesses & Partners',
      liveValue: publicStats.partnerCount,
      goalValue: 50,
      goalText: '50 Partners',
      formatLive: (v: number) => `${v} Partners`,
      zeroText: 'Live verified: 0 Partners',
    },
  ];

  return (
    <section className="bg-slate-50 py-16 px-4 border-t border-slate-200/70">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Bar */}
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-emerald-200 text-emerald-700 text-xs font-bold shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Live Platform Ledger
          </div>
          <span className="text-xs font-semibold text-slate-500">Updated in real time</span>
        </div>

        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            Our Impact Tracker: From First Upgrade to Full Loop
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Every real upgrade completed on EcoSync updates these counters automatically. Here is
            our progress toward our Year-1 mission goals.
          </p>
        </div>

        {/* 4 Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {metrics.map((m) => {
            const hasLive = m.liveValue > 0;
            const pct = Math.min(100, Math.round((m.liveValue / m.goalValue) * 100));

            return (
              <div
                key={m.label}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex flex-col justify-between space-y-4"
              >
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {m.label}
                </p>

                {hasLive ? (
                  <div className="space-y-2.5">
                    <p className="text-2xl sm:text-3xl font-bold text-emerald-700 font-mono">
                      {m.formatLive(m.liveValue)}
                    </p>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono">
                      Goal: {m.goalText} ({pct}%)
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Year-1 Mission Goal
                      </span>
                      <p className="text-2xl sm:text-3xl font-bold text-slate-900 font-mono">
                        {m.goalText}
                      </p>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden" />
                    <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono text-[11px] font-semibold">
                      {m.zeroText}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Launch-Stage Callout */}
        {publicStats.completedUpgrades === 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap justify-between items-center gap-3 text-xs">
            <span className="text-slate-600 font-medium">
              🌱 Just launched! Run a calculation above or join to record our first verified
              circular upgrade.
            </span>
            <button
              type="button"
              onClick={onLaunchDemo}
              className="font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
            >
              Explore Demo Data
              <ArrowRight size={14} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
