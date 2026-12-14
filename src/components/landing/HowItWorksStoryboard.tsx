import React, { useState } from 'react';
import {
  Award,
  Calculator,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';

type PresetKey = 'led' | 'fan' | 'ac';

const PRESETS: Record<
  PresetKey,
  { label: string; steps: [string, string, string, string] }
> = {
  led: {
    label: '500 LED Tubes',
    steps: [
      '500 T8 tubes → ₹3.65L/yr saved',
      '3 vendors bid ₹320–₹350/tube',
      '150 kg old tubes assigned to GreenCycle',
      'Mercury & glass recovered · Cert #ES-402',
    ],
  },
  fan: {
    label: '50 BLDC Fans',
    steps: [
      '50 AC fans → ₹1.18L/yr saved',
      '4 vendors bid ₹2,400–₹2,750/fan',
      '225 kg old fans assigned to EcoLoop',
      'Copper & steel recovered · Cert #ES-418',
    ],
  },
  ac: {
    label: '20 Inverter ACs',
    steps: [
      '20 old ACs → ₹4.80L/yr saved',
      '3 vendors bid with 5-yr warranty',
      '900 kg old units assigned to ReTech',
      'Refrigerant safely recovered · Cert #ES-429',
    ],
  },
};

export const HowItWorksStoryboard: React.FC = () => {
  const [activePreset, setActivePreset] = useState<PresetKey>('led');
  const preset = PRESETS[activePreset];

  const cards = [
    {
      step: 'Step 1',
      role: 'ORGANIZATION',
      badgeClasses: 'bg-emerald-100 text-emerald-800',
      borderAccent: 'border-t-emerald-500',
      icon: <Calculator size={18} className="text-emerald-700" />,
      title: 'Test Savings & Post',
      copy: 'Pick an upgrade (LEDs, BLDC fans, Inverter ACs, Solar, or Fuel Swap) and post what you need to the marketplace.',
      example: preset.steps[0],
    },
    {
      step: 'Step 2',
      role: 'VENDORS',
      badgeClasses: 'bg-blue-100 text-blue-800',
      borderAccent: 'border-t-blue-500',
      icon: <Store size={18} className="text-blue-700" />,
      title: 'Compete With Fair Bids',
      copy: 'Clean-tech suppliers browse your requirement and submit transparent quotes with unit price, warranty, and delivery timeline.',
      example: preset.steps[1],
    },
    {
      step: 'Step 3',
      role: 'ORG + RECYCLER',
      badgeClasses: 'bg-amber-100 text-amber-800',
      borderAccent: 'border-t-amber-500',
      icon: <Truck size={18} className="text-amber-700" />,
      title: 'Accept & Trigger Pickup',
      copy: (
        <>
          Buyer accepts the best bid and selects a Recycling Partner right away,{' '}
          <strong className="text-slate-800">automatically creating a verified disposal job.</strong>
        </>
      ),
      example: preset.steps[2],
    },
    {
      step: 'Step 4',
      role: 'RECYCLER',
      badgeClasses: 'bg-amber-100 text-amber-800',
      borderAccent: 'border-t-amber-500',
      icon: <Award size={18} className="text-amber-700" />,
      title: 'Recycle & Certify',
      copy: 'Recycler tracks progress live and issues a digital ESG Compliance Certificate logging exact materials recovered.',
      example: preset.steps[3],
      showKanban: true,
    },
  ];

  return (
    <section id="how-it-works" className="bg-white py-20 px-4 scroll-mt-16">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900">
            One Smooth Relay: From Idea to Recycled
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            Watch how one small, everyday hardware swap sets off a chain reaction across Buyers,
            Clean-Tech Vendors, Recyclers, and Trust Verifiers.
          </p>
        </div>

        {/* Interactive "Trace One Upgrade" Switcher */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1">
            Trace One Upgrade:
          </span>
          {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setActivePreset(key)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold border transition ${
                activePreset === key
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {PRESETS[key].label}
            </button>
          ))}
        </div>

        {/* 4 Connected Relay Cards */}
        <div className="flex flex-col lg:flex-row items-stretch gap-3">
          {cards.map((card, idx) => (
            <React.Fragment key={card.step}>
              <div
                className={`flex-1 bg-slate-50/70 border border-slate-200 border-t-4 ${card.borderAccent} rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-sm`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                      {card.step}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${card.badgeClasses}`}
                    >
                      {card.role}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-white border border-slate-200 shadow-2xs shrink-0">
                      {card.icon}
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900">{card.title}</h3>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{card.copy}</p>

                  {card.showKanban && (
                    <div className="flex items-center justify-between gap-1 pt-1 text-[9.5px] xl:text-[10px] font-bold whitespace-nowrap">
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 whitespace-nowrap">
                        Dismantling
                      </span>
                      <span className="text-slate-400 shrink-0">→</span>
                      <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 whitespace-nowrap">
                        In Transit
                      </span>
                      <span className="text-slate-400 shrink-0">→</span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 whitespace-nowrap">
                        Recycled ✓
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-200/80">
                  <p className="text-[11px] font-mono font-semibold text-slate-700 bg-white px-2.5 py-2 rounded-lg border border-slate-200/80">
                    {card.example}
                  </p>
                </div>
              </div>

              {idx < cards.length - 1 && (
                <div className="flex items-center justify-center text-emerald-500 py-1 lg:py-0">
                  <ChevronRight size={22} className="hidden lg:block animate-pulse" />
                  <ChevronDown size={22} className="lg:hidden" />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Horizontal Trust Foundation Bar */}
        <div className="bg-violet-50/80 border border-violet-200 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="p-3 rounded-xl bg-white border border-violet-200 text-violet-700 shrink-0 shadow-2xs">
            <ShieldCheck size={24} />
          </div>
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-violet-100 text-violet-800 uppercase tracking-wider">
              Backed by Admin &amp; Verifiers
            </span>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              <strong className="text-violet-950">Open signup for everyone, with zero bottlenecks.</strong>{' '}
              Admin maintains accurate engineering data, while Verifiers review partner credentials
              and award <strong className="text-slate-900">Verified Partner</strong> badges so
              trustworthy businesses stand out.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
