import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { ArrowRight, Award, CheckCircle, ShieldCheck, Trash2, Truck } from 'lucide-react';

export const RecyclerDashboard: React.FC = () => {
  const { currentUser, disposalLogs, updateDisposalStatus, issueCertificate } = useData();
  const [actionError, setActionError] = useState('');

  const myLogs = disposalLogs.filter((log) => log.recyclerId === currentUser?.id);

  const dismantlingLogs = myLogs.filter((l) => l.status === 'Dismantling');
  const transitLogs = myLogs.filter((l) => l.status === 'In Transit');
  const recycledLogs = myLogs.filter((l) => l.status === 'Recycled');

  const totalDivertedWaste = recycledLogs.reduce(
    (acc, curr) => acc + curr.toxicWasteDivertedKg,
    0
  );

  const handleStatusMove = async (logId: string, status: 'In Transit' | 'Recycled') => {
    setActionError('');
    const res = await updateDisposalStatus(logId, status);
    if (res.error) setActionError(res.error);
  };

  const handleIssueCert = async (logId: string) => {
    setActionError('');
    const res = await issueCertificate(logId);
    if (res.error) setActionError(res.error);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-start gap-4 border-b border-slate-200 pb-4 bg-white/80 backdrop-blur-sm p-4 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-extrabold text-slate-900">Recycler Dashboard</h2>
            {currentUser && <VerifiedBadge isVerified={currentUser.isVerified} />}
          </div>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            Process assigned e-waste materials and issue digital ESG certificates.
          </p>
        </div>
        <div className="bg-white border border-slate-200 px-4 py-2 rounded-lg text-right text-xs shadow-sm">
          <span className="text-slate-500 font-bold">Total Certified Recycled</span>
          <p className="text-emerald-600 font-black text-lg font-mono">
            {totalDivertedWaste.toLocaleString()} kg
          </p>
        </div>
      </div>

      {/* Non-blocking Trust Badge Notice */}
      {currentUser && !currentUser.isVerified && (
        <div className="p-3.5 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs flex items-center gap-2.5">
          <ShieldCheck size={16} className="text-slate-500 shrink-0" />
          <span>
            <strong>Standard Recycler Account:</strong> You can process assigned disposal manifests
            immediately. Organizations see your <strong>Verified Partner</strong> badge once an
            Admin completes due diligence.
          </span>
        </div>
      )}

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold">
          {actionError}
        </div>
      )}

      {/* Kanban Board Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Dismantling */}
        <div className="bg-white/85 border border-slate-200 rounded-xl p-4 flex flex-col space-y-4 shadow-sm">
          <div className="flex justify-between items-center border-b border-slate-200 pb-2">
            <span className="text-xs font-bold text-amber-600 uppercase flex items-center gap-1.5">
              <Trash2 size={14} />
              1. Dismantling ({dismantlingLogs.length})
            </span>
          </div>

          <div className="flex-1 space-y-3 min-h-[280px] overflow-y-auto max-h-[500px] pr-1">
            {dismantlingLogs.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-8">
                No jobs in dismantling.
              </p>
            ) : (
              dismantlingLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs space-y-3 shadow-sm"
                >
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900">{log.categoryName}</p>
                    <p className="text-[10px] text-slate-500">Client: {log.orgName}</p>
                  </div>
                  <div className="flex justify-between font-mono text-[10px] text-slate-600 border-t border-slate-200 pt-2 font-semibold">
                    <span>Qty: {log.quantity}</span>
                    <span>Load: {log.toxicWasteDivertedKg} kg</span>
                  </div>
                  {(log.ewasteBreakdown?.hazardTags?.length || 0) > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {log.ewasteBreakdown.hazardTags.map((tag) => (
                        <span
                          key={tag}
                          className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-semibold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => handleStatusMove(log.id, 'In Transit')}
                    className="w-full py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold transition flex items-center justify-center gap-1 text-[11px] shadow-sm"
                  >
                    Ship Material
                    <ArrowRight size={12} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 2: In Transit */}
        <div className="bg-white/85 border border-slate-200 rounded-xl p-4 flex flex-col space-y-4 shadow-sm">
          <div className="flex justify-between items-center border-b border-slate-200 pb-2">
            <span className="text-xs font-bold text-blue-600 uppercase flex items-center gap-1.5">
              <Truck size={14} />
              2. In Transit ({transitLogs.length})
            </span>
          </div>

          <div className="flex-1 space-y-3 min-h-[280px] overflow-y-auto max-h-[500px] pr-1">
            {transitLogs.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-8">
                No jobs in transit.
              </p>
            ) : (
              transitLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs space-y-3 shadow-sm"
                >
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900">{log.categoryName}</p>
                    <p className="text-[10px] text-slate-500">Client: {log.orgName}</p>
                  </div>
                  <div className="flex justify-between font-mono text-[10px] text-slate-600 border-t border-slate-200 pt-2 font-semibold">
                    <span>Qty: {log.quantity}</span>
                    <span>Load: {log.toxicWasteDivertedKg} kg</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleStatusMove(log.id, 'Recycled')}
                    className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold transition flex items-center justify-center gap-1 text-[11px] shadow-sm"
                  >
                    Confirm Recycled
                    <CheckCircle size={12} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 3: Recycled & Certificate */}
        <div className="bg-white/85 border border-slate-200 rounded-xl p-4 flex flex-col space-y-4 shadow-sm">
          <div className="flex justify-between items-center border-b border-slate-200 pb-2">
            <span className="text-xs font-bold text-emerald-700 uppercase flex items-center gap-1.5">
              <Award size={14} />
              3. Recycled ({recycledLogs.length})
            </span>
          </div>

          <div className="flex-1 space-y-3 min-h-[280px] overflow-y-auto max-h-[500px] pr-1">
            {recycledLogs.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-8">
                No items fully recycled yet.
              </p>
            ) : (
              recycledLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs space-y-3 shadow-sm"
                >
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900">{log.categoryName}</p>
                    <p className="text-[10px] text-slate-500">Client: {log.orgName}</p>
                  </div>
                  <div className="flex justify-between font-mono text-[10px] text-slate-600 border-t border-slate-200 pt-2 font-semibold">
                    <span>Qty: {log.quantity}</span>
                    <span>Load: {log.toxicWasteDivertedKg} kg</span>
                  </div>

                  {log.certificateIssued ? (
                    <div className="w-full text-center py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold rounded text-[11px]">
                      Issued ({log.certificateCode || 'CERT'})
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleIssueCert(log.id)}
                      className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold transition flex items-center justify-center gap-1 text-[11px] shadow-sm"
                    >
                      Issue ESG Certificate
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
