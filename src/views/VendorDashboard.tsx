import React, { useState } from 'react';
import { useData } from '../context/DataContext';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { previewVendorBidScore } from '../utils/ml';
import type { Requirement } from '../types/ecosync';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle,
  Clock,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';

export const VendorDashboard: React.FC = () => {
  const { currentUser, requirements, bids, submitBid } = useData();

  const [activeTab, setActiveTab] = useState<'marketplace' | 'contracts'>('marketplace');
  const [selectedReq, setSelectedReq] = useState<Requirement | null>(null);

  const [pricePerUnit, setPricePerUnit] = useState<number>(0);
  const [timelineDays, setTimelineDays] = useState<number>(14);
  const [warrantyYears, setWarrantyYears] = useState<number>(5);
  const [vendorNotes, setVendorNotes] = useState<string>('');
  const [bidSuccess, setBidSuccess] = useState(false);
  const [bidError, setBidError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const openRequirements = requirements.filter(
    (r) => r.status === 'Open' || r.status === 'Bidding'
  );
  const myBids = bids.filter((b) => b.vendorId === currentUser?.id);

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);

  const handleOpenBidModal = (req: Requirement) => {
    setSelectedReq(req);
    setPricePerUnit(req.categorySnapshot.unitCost || 100);
    setTimelineDays(14);
    setWarrantyYears(req.categorySnapshot.lifespanYears || 5);
    setVendorNotes('');
    setBidSuccess(false);
    setBidError('');
  };

  const handleSubmitBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq || pricePerUnit <= 0 || timelineDays < 1) return;

    setBidError('');
    setSubmitting(true);
    const res = await submitBid(
      selectedReq.id,
      pricePerUnit,
      timelineDays,
      warrantyYears,
      vendorNotes
    );
    setSubmitting(false);

    if (res.error) {
      setBidError(res.error);
      return;
    }

    setBidSuccess(true);
    setTimeout(() => {
      setBidSuccess(false);
      setSelectedReq(null);
      setActiveTab('contracts');
    }, 1000);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4 border-b border-slate-200 pb-4 bg-white/80 backdrop-blur-sm p-4 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-extrabold text-slate-900">Vendor Dashboard</h2>
            {currentUser && <VerifiedBadge isVerified={currentUser.isVerified} />}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Bid on active infrastructure upgrades and manage fulfillment contracts.
          </p>
        </div>
        <div className="flex bg-slate-100 border border-slate-200 rounded-lg p-1 text-xs shadow-inner">
          <button
            type="button"
            onClick={() => setActiveTab('marketplace')}
            className={`px-4 py-2 font-bold rounded transition ${
              activeTab === 'marketplace'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Marketplace Feed ({openRequirements.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('contracts')}
            className={`px-4 py-2 font-bold rounded transition ${
              activeTab === 'contracts'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Bids &amp; Contracts ({myBids.length})
          </button>
        </div>
      </div>

      {/* Non-blocking Trust Badge Info */}
      {currentUser && !currentUser.isVerified && (
        <div className="p-3.5 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs flex items-center gap-2.5">
          <ShieldCheck size={16} className="text-slate-500 shrink-0" />
          <span>
            <strong>Standard Vendor Account:</strong> You can bid on any open requirement immediately.
            An EcoSync Admin may award a <strong>Verified Partner</strong> trust badge after due
            diligence.
          </span>
        </div>
      )}

      {/* MARKETPLACE FEED TAB */}
      {activeTab === 'marketplace' && (
        <div className="space-y-6">
          {openRequirements.length === 0 ? (
            <div className="text-center py-12 bg-white border border-slate-200 rounded-xl text-slate-400 text-sm shadow-sm">
              No active hardware upgrade opportunities are available right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {openRequirements.map((req) => {
                const alreadyBid = myBids.some((b) => b.requirementId === req.id);
                const qty = req.inputValues.quantity || 1;

                return (
                  <div
                    key={req.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 shadow-sm transition flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {req.categorySnapshot.name}
                        </span>
                        <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded font-mono text-slate-500 font-bold">
                          {req.datePosted}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-500">
                        <span>Posted by:</span>
                        <span className="font-bold text-slate-800">{req.orgName}</span>
                        <VerifiedBadge isVerified={req.orgVerified} compact />
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-1 text-slate-600 font-semibold shadow-inner">
                      <div className="flex justify-between">
                        <span>Fulfillment Quantity:</span>
                        <span className="text-slate-900 font-mono">
                          {qty.toLocaleString()} {req.categorySnapshot.unitLabel}(s)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Estimated Capex Benchmark:</span>
                        <span className="text-slate-900 font-mono">
                          {formatCurrency(req.projectedMetrics.capex)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Target Upgrade:</span>
                        <span className="text-emerald-700">{req.categorySnapshot.upgradeName}</span>
                      </div>
                    </div>

                    <div>
                      {alreadyBid ? (
                        <div className="w-full text-center py-2 bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold rounded text-xs">
                          Bid Placed
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenBidModal(req)}
                          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition text-xs shadow-sm"
                        >
                          Submit Bid Proposal
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MY BIDS & CONTRACTS TAB */}
      {activeTab === 'contracts' && (
        <div className="space-y-6 bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Briefcase size={20} className="text-emerald-600" />
              Active Contracts &amp; Proposals
            </h3>
            <p className="text-slate-500 text-xs mt-1">
              Track submitted quotations, warranty terms, and accepted procurement orders.
            </p>
          </div>

          {myBids.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-slate-200 rounded-lg text-slate-400 text-sm">
              No bids submitted yet. Visit the Marketplace Feed to bid.
            </div>
          ) : (
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                    <th className="py-3 px-2">Project Request</th>
                    <th className="py-3 px-2">Unit Bid</th>
                    <th className="py-3 px-2">Total Bid</th>
                    <th className="py-3 px-2">Warranty / ETA</th>
                    <th className="py-3 px-2">Bid Status</th>
                    <th className="py-3 px-2 text-right">Fulfillment</th>
                  </tr>
                </thead>
                <tbody>
                  {myBids.map((bid) => {
                    const req = requirements.find((r) => r.id === bid.requirementId);
                    return (
                      <tr key={bid.id} className="border-b border-slate-100 text-slate-700">
                        <td className="py-3.5 px-2">
                          <p className="text-slate-900 font-bold">
                            {req?.categorySnapshot.name || 'Upgrade Order'}
                          </p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            Client: {req?.orgName}
                          </p>
                        </td>
                        <td className="py-3.5 px-2 font-mono">
                          ₹{bid.pricePerUnit.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-2 font-mono font-bold text-slate-900">
                          {formatCurrency(bid.totalAmount)}
                        </td>
                        <td className="py-3.5 px-2">
                          {bid.warrantyYears}y • {bid.deliveryTimelineDays} days
                        </td>
                        <td className="py-3.5 px-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border inline-flex items-center gap-1 ${
                              bid.status === 'Accepted'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : bid.status === 'Pending'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-red-50 text-red-700 border-red-200'
                            }`}
                          >
                            {bid.status === 'Accepted' && <CheckCircle size={10} />}
                            {bid.status === 'Pending' && <Clock size={10} />}
                            {bid.status === 'Rejected' && <XCircle size={10} />}
                            {bid.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-2 text-right">
                          {bid.status === 'Accepted' ? (
                            <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                              Active Contract
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400">None</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* BID MODAL CONTAINER */}
      {selectedReq && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Submit B2B Project Bid</h3>
              <p className="text-slate-500 text-xs mt-1">
                Provide hardware pricing and warranty terms for {selectedReq.orgName}.
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg text-xs space-y-1 font-bold text-slate-600 shadow-inner">
              <p>
                Hardware:{' '}
                <span className="text-slate-900">{selectedReq.categorySnapshot.name}</span>
              </p>
              <p>
                Requested:{' '}
                <span className="text-slate-900 font-mono">
                  {(selectedReq.inputValues.quantity || 1).toLocaleString()}{' '}
                  {selectedReq.categorySnapshot.unitLabel}(s)
                </span>
              </p>
            </div>

            {bidError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 rounded text-xs font-semibold">
                {bidError}
              </div>
            )}

            {bidSuccess ? (
              <div className="py-6 text-center text-emerald-600 font-bold text-sm">
                Bid submitted successfully!
              </div>
            ) : (
              <form onSubmit={handleSubmitBid} className="space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="block text-slate-600 font-bold">
                    Unit Procurement Price (₹)
                  </label>
                  <input
                    type="number"
                    value={pricePerUnit}
                    onChange={(e) => setPricePerUnit(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-emerald-500"
                    required
                    min="1"
                  />
                  <p className="text-[10px] text-slate-500 mt-1 font-mono">
                    Projected Total Quote:{' '}
                    {formatCurrency(pricePerUnit * (selectedReq.inputValues.quantity || 1))}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-slate-600 font-bold">
                      Delivery Timeline (Days)
                    </label>
                    <input
                      type="number"
                      value={timelineDays}
                      onChange={(e) => setTimelineDays(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-slate-900"
                      required
                      min="1"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-slate-600 font-bold">Warranty (Years)</label>
                    <input
                      type="number"
                      value={warrantyYears}
                      onChange={(e) => setWarrantyYears(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-slate-900"
                      required
                      min="0"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-slate-600 font-bold">
                    Technical / Delivery Notes (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. BIS certified, includes installation"
                    value={vendorNotes}
                    onChange={(e) => setVendorNotes(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded text-slate-900"
                  />
                </div>

                {pricePerUnit > 0 &&
                  (() => {
                    const precheck = previewVendorBidScore(
                      pricePerUnit,
                      warrantyYears,
                      timelineDays,
                      Boolean(currentUser?.isVerified),
                      currentUser?.rating ?? 5,
                      selectedReq
                    );
                    const isWarning = precheck.status !== 'normal';
                    return (
                      <div
                        className={`p-3 rounded-lg border text-[11px] space-y-1 ${
                          precheck.status === 'cheap_trap'
                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                            : precheck.status === 'high_markup'
                            ? 'bg-amber-50 border-amber-200 text-amber-800'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span className="inline-flex items-center gap-1.5">
                            {isWarning ? <AlertTriangle size={13} /> : <Sparkles size={13} />}
                            EcoGuard Pre-Check
                          </span>
                          <span className="font-mono">Est. {precheck.estimatedScore}/100</span>
                        </div>
                        <p className="opacity-90">{precheck.message}</p>
                      </div>
                    );
                  })()}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedReq(null)}
                    className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-lg font-bold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-1/2 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded-lg font-bold transition shadow-md"
                  >
                    {submitting ? 'Submitting...' : 'Submit Quotation'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
