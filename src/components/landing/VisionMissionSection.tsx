import React from 'react';
import {
  ArrowDown,
  CheckCircle2,
  RefreshCw,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';

export const VisionMissionSection: React.FC = () => {
  return (
    <section className="bg-slate-50 py-16 md:py-20 px-4">
      <div className="max-w-6xl mx-auto bg-white/95 backdrop-blur-md border border-emerald-100 rounded-3xl p-8 md:p-12 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Column: Story Copy */}
        <div className="lg:col-span-6 space-y-5">
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            Why EcoSync Exists
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 leading-tight">
            Going green shouldn’t be a guessing game,{' '}
            <span className="text-rose-700">or create a pile of toxic trash.</span>
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Every day, factories, offices, and shops waste lakhs on outdated tube lights, heavy
            fans, old ACs, and diesel generators. Upgrading pays for itself surprisingly fast. Yet{' '}
            <strong className="text-slate-900">two roadblocks</strong> keep businesses stuck:{' '}
            <strong className="text-slate-900">nobody shows the real savings upfront</strong>, and{' '}
            <strong className="text-slate-900">
              replaced equipment too often ends up dumped in landfills.
            </strong>
          </p>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            <strong className="text-slate-900">Our mission is simple:</strong> close the loop. We
            make it effortless for businesses to see their exact savings, buy cleaner equipment at
            fair prices, and automatically pass the old hardware to certified recyclers. That turns
            wasted electricity and e-waste into{' '}
            <strong className="text-emerald-700">
              lower bills, cleaner air, and verified impact.
            </strong>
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
                  <strong className="text-slate-900">Guesswork upgrades</strong> · No clear ₹ or
                  CO₂ math upfront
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
                  <strong className="text-rose-800">Old gear dumped</strong> as toxic e-waste in
                  landfills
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
                  <strong className="text-slate-900">Exact savings forecast</strong> · See ₹,
                  payback &amp; CO₂ before buying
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
                  · Tracked pickup + certificate
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
