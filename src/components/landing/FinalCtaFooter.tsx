import React from 'react';
import { ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react';
import { EcoSyncLogo } from './EcoSyncLogo';
import { COMMUNITY_GOOGLE_FORM_URL } from '../../config/community';

interface FinalCtaFooterProps {
  onCreateAccount: () => void;
  onLaunchDemo: () => void;
}

export const FinalCtaFooter: React.FC<FinalCtaFooterProps> = ({
  onCreateAccount,
  onLaunchDemo,
}) => {
  return (
    <>
      {/* Final Mesh Bookend CTA */}
      <section className="ecosync-mesh-bg py-16 md:py-20 px-4">
        <div className="max-w-4xl mx-auto bg-white/90 backdrop-blur-md border border-white/80 rounded-3xl p-8 md:p-12 text-center shadow-lg space-y-6">
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight">
            Ready to turn old equipment into savings{' '}
            <span className="text-emerald-600">with zero e-waste?</span>
          </h2>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onCreateAccount}
              className="w-full sm:w-auto px-7 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition inline-flex items-center justify-center gap-2 text-sm sm:text-base"
            >
              Create Free Account
              <ArrowRight size={18} />
            </button>
            <button
              type="button"
              onClick={onLaunchDemo}
              className="w-full sm:w-auto px-7 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-md transition inline-flex items-center justify-center gap-2 text-sm sm:text-base"
            >
              <Sparkles size={17} className="text-lime-300" />
              Explore Interactive Demo
            </button>
          </div>
        </div>
      </section>

      {/* Crisp Minimal Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-2">
            <EcoSyncLogo variant="light" size={30} />
            <p className="text-xs text-slate-500">
              Clean hardware upgrades &amp; verified e-waste recycling in one loop.
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-5 text-xs font-semibold text-slate-600">
            <a href="#how-it-works" className="hover:text-emerald-600 transition">
              How It Works
            </a>
            <a href="#calculator" className="hover:text-emerald-600 transition">
              Calculator
            </a>
            <a href="#roles" className="hover:text-emerald-600 transition">
              For Partners
            </a>
            <a href="#faq" className="hover:text-emerald-600 transition">
              FAQ
            </a>
            <a
              href={COMMUNITY_GOOGLE_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-700 hover:text-emerald-800 font-bold inline-flex items-center gap-1"
            >
              Join Community
              <ArrowUpRight size={13} />
            </a>
          </nav>
        </div>
      </footer>
    </>
  );
};
