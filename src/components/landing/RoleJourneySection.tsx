import React from 'react';
import {
  ArrowRight,
  Building2,
  FlaskConical,
  Recycle,
  ShieldCheck,
  Store,
} from 'lucide-react';
import type { UserRole } from '../../types/ecosync';

interface RoleJourneySectionProps {
  onSignupWithRole: (role: Exclude<UserRole, 'Admin' | 'Verifier'>) => void;
  onLaunchDemo: () => void;
}

export const RoleJourneySection: React.FC<RoleJourneySectionProps> = ({
  onSignupWithRole,
  onLaunchDemo,
}) => {
  const roles: Array<{
    role: Exclude<UserRole, 'Admin' | 'Verifier'>;
    title: string;
    promise: string;
    steps: Array<{ bold: string; rest: string }>;
    cta: string;
    borderTop: string;
    iconBg: string;
    btnClass: string;
    icon: React.ReactNode;
  }> = [
    {
      role: 'Organization',
      title: 'For Organizations (Businesses, Factories, Campuses)',
      promise: 'Slash electricity bills and prove your sustainability impact.',
      steps: [
        { bold: 'Model savings', rest: ' across lighting, fans, cooling, solar, or fuel swaps.' },
        { bold: 'Compare quotes', rest: ' from clean-tech vendors on price, warranty, and delivery.' },
        { bold: 'Pick a recycler', rest: ' when you accept a bid and download your ESG certificate.' },
      ],
      cta: 'Start as a Buyer',
      borderTop: 'border-t-emerald-500',
      iconBg: 'bg-emerald-100 text-emerald-700',
      btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
      icon: <Building2 size={20} />,
    },
    {
      role: 'Vendor',
      title: 'For Vendors (Clean-Tech Hardware Suppliers)',
      promise: 'Win direct B2B hardware contracts with zero middlemen.',
      steps: [
        { bold: 'Browse live upgrade requests', rest: ' backed by real calculated demand.' },
        { bold: 'Submit transparent bids', rest: ' with unit price, delivery days, and warranty.' },
        { bold: 'Earn a Verified Badge', rest: ' to boost buyer trust and win more orders.' },
      ],
      cta: 'Join as a Vendor',
      borderTop: 'border-t-blue-500',
      iconBg: 'bg-blue-100 text-blue-700',
      btnClass: 'bg-blue-600 hover:bg-blue-700 text-white',
      icon: <Store size={20} />,
    },
    {
      role: 'Recycler',
      title: 'For Recyclers (E-Waste & Reverse Logistics Partners)',
      promise: 'Get steady, pre-sorted e-waste pickup jobs automatically.',
      steps: [
        { bold: 'Receive pickup jobs', rest: ' the instant a buyer accepts a hardware upgrade.' },
        { bold: 'Track progress', rest: ' on a simple 3-stage board: Dismantling → In Transit → Recycled.' },
        { bold: 'Issue digital ESG certificates', rest: ' logging exact recovered materials.' },
      ],
      cta: 'Join as a Recycler',
      borderTop: 'border-t-amber-500',
      iconBg: 'bg-amber-100 text-amber-700',
      btnClass: 'bg-amber-600 hover:bg-amber-700 text-white',
      icon: <Recycle size={20} />,
    },
  ];

  return (
    <section id="roles" className="bg-slate-50 pt-20 pb-8 px-4 scroll-mt-16">
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900">
            Built for Every Side of the Clean Upgrade
          </h2>
          <p className="text-slate-600 text-sm sm:text-base">
            Sign up and start immediately, with{' '}
            <strong className="text-emerald-700">zero waiting for approval.</strong> Pick your role
            to see what happens next.
          </p>
        </div>

        {/* 3 Equal-Height Role Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {roles.map((item) => (
            <div
              key={item.role}
              className={`bg-white border border-slate-200 border-t-4 ${item.borderTop} rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-6`}
            >
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className={`p-2.5 rounded-xl shrink-0 ${item.iconBg}`}>{item.icon}</div>
                  <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                    {item.title}
                  </h3>
                </div>

                <p className="text-xs sm:text-sm font-semibold text-slate-700">{item.promise}</p>

                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                    Your 3 Steps
                  </p>
                  <ol className="space-y-2 text-xs text-slate-600">
                    {item.steps.map((s, idx) => (
                      <li key={s.bold} className="flex items-start gap-2 leading-relaxed">
                        <span className="font-mono font-bold text-slate-400 mt-0.5">
                          {idx + 1}.
                        </span>
                        <span>
                          <strong className="text-slate-900">{s.bold}</strong>
                          {s.rest}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSignupWithRole(item.role)}
                className={`w-full py-3 rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 shadow-2xs ${item.btnClass}`}
              >
                {item.cta}
                <ArrowRight size={15} />
              </button>
            </div>
          ))}
        </div>

        {/* Dark Slate Companion Banner */}
        <div className="bg-slate-900 text-white rounded-2xl p-6 md:p-8 shadow-md grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-violet-500/20 border border-violet-400/30 text-violet-300 shrink-0">
              <ShieldCheck size={22} />
            </div>
            <div className="space-y-1">
              <h4 className="font-extrabold text-sm sm:text-base text-white">
                Trust Without Gatekeeping
              </h4>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Open to join, verified to stand out. Anyone can start on Day 1. Our Admin &amp;
                Verifier team reviews partner credentials to award the{' '}
                <strong className="text-white">Verified Partner</strong> badge.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-start sm:items-center justify-between gap-4 pt-4 md:pt-0 md:pl-6 border-t md:border-t-0 md:border-l border-slate-800">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 shrink-0">
                <FlaskConical size={20} />
              </div>
              <div className="space-y-1">
                <h4 className="font-extrabold text-sm text-white">Not Ready to Sign Up?</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Try our Interactive Guest Demo to click through all 5 roles (Buyer, Vendor,
                  Recycler, Verifier, Admin) safely in your browser.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLaunchDemo}
              className="w-full sm:w-auto shrink-0 px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold rounded-xl text-xs transition inline-flex items-center justify-center gap-1.5"
            >
              Launch Demo Sandbox
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
