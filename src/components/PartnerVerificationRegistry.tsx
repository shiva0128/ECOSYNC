import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { VerifiedBadge } from './VerifiedBadge';
import { Shield, ShieldCheck } from 'lucide-react';

interface PartnerVerificationRegistryProps {
  onError?: (msg: string) => void;
}

export const PartnerVerificationRegistry: React.FC<PartnerVerificationRegistryProps> = ({
  onError,
}) => {
  const { users, currentUser, setPartnerVerification } = useData();
  const [partnerFilter, setPartnerFilter] = useState<'all' | 'unverified' | 'verified'>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const partners = users.filter((u) => u.role !== 'Admin' && u.role !== 'Verifier');
  const verifiedPartners = partners.filter((u) => u.isVerified);
  const unverifiedPartners = partners.filter((u) => !u.isVerified);

  const filteredPartners = partners.filter((u) => {
    if (partnerFilter === 'verified') return u.isVerified;
    if (partnerFilter === 'unverified') return !u.isVerified;
    return true;
  });

  const handleToggleBadge = async (userId: string, nextVerified: boolean) => {
    onError?.('');
    const res = await setPartnerVerification(userId, nextVerified, noteDrafts[userId]);
    if (res.error) onError?.(res.error);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <div>
          <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Shield className="text-emerald-600" size={20} />
            Due-Diligence &amp; Trust Badges
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Partners can transact immediately. Award or revoke Verified badges after due diligence.
          </p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg text-[11px] font-bold">
          {(['all', 'unverified', 'verified'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setPartnerFilter(tab)}
              className={`px-2.5 py-1 rounded capitalize transition ${
                partnerFilter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab} (
              {tab === 'all'
                ? partners.length
                : tab === 'verified'
                ? verifiedPartners.length
                : unverifiedPartners.length}
              )
            </button>
          ))}
        </div>
      </div>

      {filteredPartners.length === 0 ? (
        <div className="text-center py-8 border border-dashed border-slate-200 rounded-lg text-slate-400 text-xs">
          No partners match this filter.
        </div>
      ) : (
        <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
          {filteredPartners.map((partner) => (
            <div
              key={partner.id}
              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2 text-xs"
            >
              <div className="flex flex-wrap justify-between items-start gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900">{partner.name}</span>
                    <VerifiedBadge isVerified={partner.isVerified} compact />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {partner.email} •{' '}
                    <span className="font-mono font-semibold">{partner.role}</span>
                  </p>
                  {partner.isVerified && (partner.verifiedByName || partner.verifiedAt) && (
                    <p className="text-[10px] text-emerald-700 mt-0.5">
                      Verified{partner.verifiedByName ? ` by ${partner.verifiedByName}` : ''}
                      {partner.verifiedAt
                        ? ` on ${String(partner.verifiedAt).split('T')[0]}`
                        : ''}
                    </p>
                  )}
                </div>

                {partner.isVerified ? (
                  <button
                    type="button"
                    onClick={() => handleToggleBadge(partner.id, false)}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 text-slate-600 hover:text-red-700 font-bold transition text-[11px]"
                  >
                    Revoke Badge
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleToggleBadge(partner.id, true)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition text-[11px] inline-flex items-center gap-1 shadow-sm"
                  >
                    <ShieldCheck size={12} />
                    Award Verified Badge
                  </button>
                )}
              </div>

              <input
                type="text"
                placeholder={`Due-diligence note by ${currentUser?.name || 'Reviewer'} (e.g. GST & ISO-14001 verified)`}
                value={noteDrafts[partner.id] ?? partner.verificationNotes ?? ''}
                onChange={(e) =>
                  setNoteDrafts((prev) => ({ ...prev, [partner.id]: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded text-[11px] text-slate-700 focus:outline-none focus:border-emerald-500"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
