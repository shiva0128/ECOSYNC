import React from 'react';
import { ShieldCheck, ShieldAlert } from 'lucide-react';

interface VerifiedBadgeProps {
  isVerified: boolean;
  compact?: boolean;
  showUnverified?: boolean;
}

export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  isVerified,
  compact = false,
  showUnverified = true,
}) => {
  if (isVerified) {
    return (
      <span
        title="Verified by EcoSync Admin after due diligence"
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap"
      >
        <ShieldCheck size={11} className="text-emerald-600 shrink-0" />
        {compact ? 'Verified' : 'Verified Partner'}
      </span>
    );
  }

  if (!showUnverified) return null;

  return (
    <span
      title="Standard account — due diligence verification badge not yet assigned by Admin"
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap"
    >
      <ShieldAlert size={11} className="text-slate-400 shrink-0" />
      Standard
    </span>
  );
};
