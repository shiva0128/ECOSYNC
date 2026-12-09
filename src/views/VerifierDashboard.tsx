import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { PartnerVerificationRegistry } from '../components/PartnerVerificationRegistry';
import { Clock, ShieldCheck, Users } from 'lucide-react';

export const VerifierDashboard: React.FC = () => {
  const { users, currentUser } = useData();
  const [actionError, setActionError] = useState('');

  const partners = users.filter((u) => u.role !== 'Admin' && u.role !== 'Verifier');
  const verifiedCount = partners.filter((u) => u.isVerified).length;
  const pendingCount = partners.filter((u) => !u.isVerified).length;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap justify-between items-center gap-4 border-b border-slate-200 pb-4 bg-white/85 backdrop-blur-sm p-5 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-extrabold text-slate-900">
              Compliance Verifier Workspace
            </h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              <ShieldCheck size={11} />
              Scoped Delegation ({currentUser?.name})
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Review partner credentials and award Verified Partner badges. Goods catalog and admin
            role controls remain restricted to Platform Admins.
          </p>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold">
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Total Partners</span>
            <Users size={18} className="text-slate-600" />
          </div>
          <p className="text-2xl font-black mt-2 text-slate-900">{partners.length}</p>
        </div>
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Awaiting Review</span>
            <Clock size={18} className="text-amber-600" />
          </div>
          <p className="text-2xl font-black mt-2 text-amber-600">{pendingCount}</p>
        </div>
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-sm">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Verified Partners</span>
            <ShieldCheck size={18} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-black mt-2 text-emerald-600">{verifiedCount}</p>
        </div>
      </div>

      <PartnerVerificationRegistry onError={setActionError} />
    </div>
  );
};
