import React from 'react';
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Globe,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
  XCircle,
  Zap,
} from 'lucide-react';

export const VisionMissionSection: React.FC = () => {
  return (
    <section className="bg-slate-50 py-16 md:py-20 px-4">
      <div className="max-w-6xl mx-auto bg-white/95 backdrop-blur-md border border-emerald-100 rounded-3xl p-8 md:p-12 shadow-sm space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Story Copy */}
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              Why EcoSync Exists
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 leading-tight">
              Going green shouldn’t feel like a dead expense,{' '}
              <span className="text-rose-700">or create a pile of toxic trash.</span>
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Every day, factories, offices, and shops waste lakhs on outdated tube lights, heavy
              fans, old ACs, and diesel generators. Because India still imports a large share of
              its coal, oil, and gas, all that wasted power adds up to a{' '}
              <strong className="text-slate-900">national energy burden</strong>. Yet{' '}
              <strong className="text-slate-900">two roadblocks</strong> keep businesses stuck:{' '}
              <strong className="text-slate-900">nobody shows the real returns upfront</strong>, and{' '}
              <strong className="text-slate-900">
                replaced equipment too often ends up dumped in landfills.
              </strong>
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              <strong className="text-slate-900">Our mission is simple:</strong> turn one small,
              ignored upgrade into a win-win chain reaction. We show how saving electricity can{' '}
              <strong className="text-emerald-700">beat safe investments like a Bank FD</strong>,
              connect buyers to transparent green suppliers, and route old gear to certified
              recyclers for <strong className="text-emerald-700">verified impact.</strong>
            </p>
          </div>

          {/* Right Column: High-Impact Old Way vs. EcoSync Loop Comparison */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            {/* Card 1: The Old Way */}
            <div className="bg-rose-50/75 border border-rose-200/80 border-l-4 border-l-rose-500 rounded-2xl p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-rose-800 font-extrabold text-sm sm:text-base">
                  <XCircle size={19} className="text-rose-600 shrink-0" />
                  <span>The Old Way</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-700 border border-rose-200">
                  Linear · Broken
                </span>
              </div>

              <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                <li className="flex items-center gap-2.5 bg-white/70 px-3 py-2 rounded-xl border border-rose-100">
                  <X size={15} className="text-rose-500 shrink-0" />
                  <span>
                    <strong className="text-slate-900">Treated as a dead expense</strong> · No clear
                    ROI or FD comparison
                  </span>
                </li>
                <li className="flex items-center gap-2.5 bg-white/70 px-3 py-2 rounded-xl border border-rose-100">
                  <X size={15} className="text-rose-500 shrink-0" />
                  <span>
                    <strong className="text-slate-900">Middlemen markups</strong> · Opaque quotes
                    &amp; slow procurement
                  </span>
                </li>
                <li className="flex items-center gap-2.5 bg-white/70 px-3 py-2 rounded-xl border border-rose-100">
                  <Trash2 size={15} className="text-rose-600 shrink-0" />
                  <span>
                    <strong className="text-rose-800">Old gear dumped</strong> while wasted power
                    strains India’s grid
                  </span>
                </li>
              </ul>
            </div>

            {/* Center Transformation Connector */}
            <div className="relative flex items-center justify-center my-2.5">
              <div className="absolute inset-x-6 h-px bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
              <span className="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-slate-900 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                <span>Switch to EcoSync</span>
                <ArrowDown size={12} className="text-lime-300" />
              </span>
            </div>

            {/* Card 2: The EcoSync Loop */}
            <div className="bg-gradient-to-br from-emerald-50 via-white to-lime-50/70 border border-emerald-300 border-l-4 border-l-emerald-600 rounded-2xl p-5 space-y-3.5 shadow-md ring-1 ring-emerald-500/10">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-sm sm:text-base">
                  <RefreshCw size={19} className="text-emerald-600 shrink-0" />
                  <span>The EcoSync Loop</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-600 text-white shadow-2xs">
                  Circular · Verified
                </span>
              </div>

              <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                <li className="flex items-center gap-2.5 bg-white/90 px-3 py-2 rounded-xl border border-emerald-200/80">
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                  <span>
                    <strong className="text-slate-900">Returns that can beat an FD</strong> · See
                    ₹, payback &amp; CO₂ upfront
                  </span>
                </li>
                <li className="flex items-center gap-2.5 bg-white/90 px-3 py-2 rounded-xl border border-emerald-200/80">
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                  <span>
                    <strong className="text-slate-900">Transparent supplier bids</strong> · Direct
                    quotes with Verified Badges
                  </span>
                </li>
                <li className="flex items-center gap-2.5 bg-white/90 px-3 py-2 rounded-xl border border-emerald-200/80">
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                  <span>
                    <strong className="text-emerald-800">Certified recycling &amp; ESG proof</strong>{' '}
                    · Lower grid load + certificate
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Compact Bottom 3-Step Ripple Strip */}
        <div className="pt-6 border-t border-slate-100">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            <div className="flex-1 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0">
                <Zap size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900">1. One Neglected Swap</p>
                <p className="text-[11px] text-slate-500">
                  Everyday lights, fans, ACs, or gensets people overlook
                </p>
              </div>
            </div>

            <div className="shrink-0 flex items-center justify-center">
              <span className="w-7 h-7 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                <ArrowRight size={14} className="hidden md:block" />
                <ArrowDown size={14} className="md:hidden" />
              </span>
            </div>

            <div className="flex-1 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-100 text-blue-700 shrink-0">
                <Sparkles size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900">
                  2. Sparks a Circular Ecosystem
                </p>
                <p className="text-[11px] text-slate-500">
                  Unites Buyers, green Vendors &amp; Certified Recyclers
                </p>
              </div>
            </div>

            <div className="shrink-0 flex items-center justify-center">
              <span className="w-7 h-7 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                <ArrowRight size={14} className="hidden md:block" />
                <ArrowDown size={14} className="md:hidden" />
              </span>
            </div>

            <div className="flex-1 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                <Globe size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-emerald-900">
                  3. Relieves National Demand
                </p>
                <p className="text-[11px] text-emerald-800/80">
                  Scales into lower grid stress &amp; energy imports for India
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
