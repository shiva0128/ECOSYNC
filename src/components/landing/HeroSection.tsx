import React from 'react';
import { ArrowRight, Award, Calculator, Sparkles, Store, Zap } from 'lucide-react';

interface HeroSectionProps {
  onLaunchDemo: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onLaunchDemo }) => {
  return (
    <section className="ecosync-mesh-bg py-14 md:py-20 px-4">
      <div className="max-w-5xl mx-auto bg-white/90 backdrop-blur-md border border-white/80 rounded-3xl p-8 md:p-12 shadow-lg space-y-8">
        <div className="text-center max-w-3xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs sm:text-sm font-semibold">
            <span>✨ Upgrade Clean. Recycle Right.</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 leading-[1.12]">
            Upgrade to clean energy hardware.{' '}
            <span className="text-emerald-600 block sm:inline">Recycle the old—in one loop.</span>
          </h1>

          <p className="text-slate-600 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            See how much electricity and money your business will save before you buy, get fair
            quotes from green suppliers, and have your old equipment safely recycled with proof.
          </p>

          <div className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-2">
            <a
              href="#calculator"
              className="w-full sm:w-auto px-7 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 text-sm sm:text-base"
            >
              <Calculator size={18} />
              Calculate My Savings
            </a>
            <button
              type="button"
              onClick={onLaunchDemo}
              className="w-full sm:w-auto px-7 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 text-sm sm:text-base"
            >
              <Sparkles size={18} className="text-lime-300" />
              Explore Interactive Demo
            </button>
          </div>

          <p className="text-xs text-slate-500">
            No signup needed to calculate or explore the interactive demo · Instant open access
            when you join
          </p>
        </div>

        {/* Bottom 3-Step Loop Strip */}
        <div className="pt-6 border-t border-slate-200/80 grid grid-cols-1 md:grid-cols-5 items-center gap-3 text-left">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
              <Zap size={18} />
            </div>
            <div>
              <p className="text-xs font-extrabold text-slate-900">See Future Savings</p>
              <p className="text-[11px] text-slate-500">Power, ₹ &amp; CO₂</p>
            </div>
          </div>

          <div className="hidden md:flex justify-center text-slate-400">
            <ArrowRight size={18} />
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-100 text-blue-700 shrink-0">
              <Store size={18} />
            </div>
            <div>
              <p className="text-xs font-extrabold text-slate-900">Compare Green Quotes</p>
              <p className="text-[11px] text-slate-500">Transparent B2B bids</p>
            </div>
          </div>

          <div className="hidden md:flex justify-center text-slate-400">
            <ArrowRight size={18} />
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0">
              <Award size={18} />
            </div>
            <div>
              <p className="text-xs font-extrabold text-slate-900">Recycle With Proof</p>
              <p className="text-[11px] text-slate-500">Live tracking + ESG certificate</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
