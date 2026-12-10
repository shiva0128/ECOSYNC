import React from 'react';
import { ArrowUpRight, Users } from 'lucide-react';
import { COMMUNITY_GOOGLE_FORM_URL } from '../../config/community';

export const CommunityInviteStrip: React.FC = () => {
  return (
    <section className="bg-slate-50 py-8 px-4">
      <div className="max-w-6xl mx-auto bg-emerald-50/70 border border-emerald-200 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
            <Users size={22} />
          </div>
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              Want to connect before your first upgrade? Join the EcoSync Community.
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
              Fill out a 30-second form with your role and we’ll add you to the right peer group
              for Buyers, Vendors, or Recyclers.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start md:items-end gap-1.5 shrink-0 w-full md:w-auto">
          <a
            href={COMMUNITY_GOOGLE_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full md:w-auto px-5 py-3 bg-white text-emerald-700 border border-emerald-300 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 font-bold rounded-xl text-xs sm:text-sm transition inline-flex items-center justify-center gap-2 shadow-2xs"
          >
            Join Our Community
            <ArrowUpRight size={16} />
          </a>
          <span className="text-[11px] text-slate-500">Opens quick Google Form · Zero spam</span>
        </div>
      </div>
    </section>
  );
};
