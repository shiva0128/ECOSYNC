import React from 'react';
import { RefreshCw, XCircle } from 'lucide-react';

export const VisionMissionSection: React.FC = () => {
  return (
    <section className="bg-slate-50 py-16 md:py-20 px-4">
      <div className="max-w-6xl mx-auto bg-white/95 backdrop-blur-md border border-emerald-100 rounded-3xl p-8 md:p-12 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Column: Story Copy */}
        <div className="lg:col-span-7 space-y-4">
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            Why EcoSync Exists
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 leading-snug">
            Going green shouldn’t be a guessing game—or create a pile of toxic trash.
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Every day, factories, offices, and shops waste lakhs on outdated tube lights, heavy
            fans, old ACs, and diesel generators. Upgrading pays for itself surprisingly fast—yet
            two roadblocks keep businesses stuck:{' '}
            <strong className="text-slate-900">nobody shows the real savings upfront</strong>, and{' '}
            <strong className="text-slate-900">
              replaced equipment too often ends up dumped in landfills.
            </strong>
          </p>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            <strong className="text-slate-900">Our mission is simple:</strong> close the loop. We
            make it effortless for businesses to see their exact savings, buy cleaner equipment at
            fair prices, and automatically pass the old hardware to certified recyclers—turning
            wasted electricity and e-waste into lower bills, cleaner air, and verified impact.
          </p>
        </div>

        {/* Right Column: Two Stacked Contrast Mini-Cards */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-rose-50/70 border border-rose-100 rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-rose-700 font-extrabold text-sm">
              <XCircle size={18} className="shrink-0" />
              The Old Way
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              Guesswork upgrades → Middlemen markups → Old gear dumped as toxic e-waste.
            </p>
          </div>

          <div className="bg-emerald-50/90 border border-emerald-200 rounded-2xl p-5 space-y-2 shadow-sm">
            <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-sm">
              <RefreshCw size={18} className="shrink-0 text-emerald-600" />
              The EcoSync Loop
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              Exact savings forecast → Transparent supplier bids → Certified recycling &amp; ESG
              proof.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
