import React, { useEffect, useRef, useState } from 'react';
import { useData } from '../context/DataContext';
import { calculateSavings, getDefaultInputs } from '../utils/savingsCalculator';
import { evaluateBidsWithEcoGuard, type EcoGuardTone } from '../utils/ml';
import { DynamicCalculatorInputs } from '../components/DynamicCalculatorInputs';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { AnalysisReportModal } from '../components/AnalysisReportModal';
import {
  clearPendingAnalysis,
  getPendingAnalysis,
  type PendingAnalysisDraft,
} from '../utils/pendingAnalysis';
import type {
  Bid,
  CalculatorInputs,
  DisposalLog,
  Requirement,
  SavedAnalysis,
} from '../types/ecosync';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  Bookmark,
  BookmarkPlus,
  Briefcase,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Download,
  FileBarChart2,
  Leaf,
  PlusCircle,
  Recycle,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Truck,
  X,
} from 'lucide-react';

export const OrgDashboard: React.FC = () => {
  const {
    currentUser,
    activeCategories,
    requirements,
    bids,
    disposalLogs,
    savedAnalyses,
    recyclers,
    postRequirement,
    cancelRequirement,
    saveAnalysis,
    deleteSavedAnalysis,
    acceptBid,
  } = useData();

  const [activeTab, setActiveTab] = useState<'analyze' | 'procure' | 'dispose' | 'saved'>('analyze');

  const [selectedCatId, setSelectedCatId] = useState<string>(activeCategories[0]?.id || '');
  const selectedCategory =
    activeCategories.find((c) => c.id === selectedCatId) || activeCategories[0];

  const [inputs, setInputs] = useState<CalculatorInputs>(() =>
    selectedCategory ? getDefaultInputs(selectedCategory) : { quantity: 1 }
  );
  const [horizonYears, setHorizonYears] = useState<number>(
    selectedCategory ? Math.min(25, Math.max(5, selectedCategory.lifespanYears)) : 10
  );

  const [postSuccess, setPostSuccess] = useState(false);
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [expandedReqId, setExpandedReqId] = useState<string | null>(
    () =>
      requirements.find(
        (r) => r.orgId === currentUser?.id && bids.some((b) => b.requirementId === r.id)
      )?.id ?? null
  );
  const [bidSortMode, setBidSortMode] = useState<'ecoguard' | 'lowest_price'>('ecoguard');
  const [expandedScoreBidId, setExpandedScoreBidId] = useState<string | null>(null);

  // Explicit Recycler Selection Modal State on Bid Acceptance
  const [pendingAccept, setPendingAccept] = useState<{ req: Requirement; bid: Bid } | null>(null);
  const [selectedRecyclerId, setSelectedRecyclerId] = useState<string>('');

  // Saved Reports & Pending Landing-Page Analysis Draft State
  const skipNextResetRef = useRef(false);
  const [pendingDraft, setPendingDraft] = useState<PendingAnalysisDraft | null>(() =>
    getPendingAnalysis()
  );
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');
  const [saveNotes, setSaveNotes] = useState('');
  const [saveBannerMsg, setSaveBannerMsg] = useState('');
  const [reportTarget, setReportTarget] = useState<
    { type: 'live' } | { type: 'saved'; item: SavedAnalysis } | null
  >(null);

  useEffect(() => {
    if (!selectedCategory) return;
    if (skipNextResetRef.current) {
      skipNextResetRef.current = false;
      return;
    }
    setInputs(getDefaultInputs(selectedCategory));
    setHorizonYears(Math.min(25, Math.max(5, selectedCategory.lifespanYears)));
  }, [selectedCategory]);

  const savings = selectedCategory
    ? calculateSavings(selectedCategory, inputs, horizonYears)
    : null;

  const myRequirements = requirements.filter((r) => r.orgId === currentUser?.id);
  const myDisposals = disposalLogs.filter((d) => d.orgId === currentUser?.id);

  const totalWasteDivertedKg = myDisposals
    .filter((d) => d.status === 'Recycled')
    .reduce((acc, curr) => acc + curr.toxicWasteDivertedKg, 0);

  const completedRequirements = myRequirements.filter((r) => r.status === 'Fulfilled');
  const totalCO2OffsetTons = completedRequirements.reduce(
    (acc, curr) => acc + (curr.projectedMetrics?.co2OffsetTons || 0),
    0
  );

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);

  const handlePostMarketplace = async () => {
    if (!selectedCategory) return;
    setActionError('');
    setSubmitting(true);
    const res = await postRequirement(selectedCategory, inputs);
    setSubmitting(false);
    if (res.error) {
      setActionError(res.error);
      return;
    }
    setPostSuccess(true);
    setTimeout(() => {
      setPostSuccess(false);
      setActiveTab('procure');
    }, 1000);
  };

  const handleOpenSaveModal = () => {
    if (!selectedCategory) return;
    setActionError('');
    setSaveBannerMsg('');
    setSaveTitle(`${selectedCategory.name} Upgrade Analysis`);
    setSaveNotes('');
    setShowSaveModal(true);
  };

  const handleConfirmSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategory) return;
    setActionError('');
    setSubmitting(true);
    const res = await saveAnalysis(saveTitle, selectedCategory, inputs, horizonYears, saveNotes);
    setSubmitting(false);
    if (res.error) {
      setActionError(res.error);
      return;
    }
    setShowSaveModal(false);
    setSaveBannerMsg('Analysis saved to your Saved Reports tab.');
  };

  const handleLoadIntoCalculator = (
    categoryId: string | null,
    categorySlug: string,
    loadedInputs: CalculatorInputs,
    loadedHorizon: number
  ) => {
    const targetCat =
      activeCategories.find((c) => c.id === categoryId) ||
      activeCategories.find((c) => c.slug === categorySlug);
    if (!targetCat) {
      setActionError(
        'That equipment category is currently archived. You can still download its PDF/CSV report or post it directly from Saved Reports.'
      );
      return;
    }
    if (targetCat.id !== selectedCategory?.id) {
      skipNextResetRef.current = true;
      setSelectedCatId(targetCat.id);
    }
    setInputs({ ...loadedInputs });
    setHorizonYears(loadedHorizon);
    setActionError('');
    setActiveTab('analyze');
  };

  const handleSavePendingDraft = async () => {
    if (!pendingDraft) return;
    setActionError('');
    setSubmitting(true);
    const res = await saveAnalysis(
      pendingDraft.title,
      pendingDraft.categorySnapshot,
      pendingDraft.inputValues,
      pendingDraft.horizonYears,
      'Saved from Landing Page Calculator'
    );
    setSubmitting(false);
    if (res.error) {
      setActionError(res.error);
      return;
    }
    handleLoadIntoCalculator(
      pendingDraft.categoryId,
      pendingDraft.categorySnapshot.slug,
      pendingDraft.inputValues,
      pendingDraft.horizonYears
    );
    clearPendingAnalysis();
    setPendingDraft(null);
    setSaveBannerMsg('Landing page analysis saved to your account and loaded in the calculator.');
  };

  const openAcceptModal = (req: Requirement, bid: Bid) => {
    setActionError('');
    setPendingAccept({ req, bid });
    setSelectedRecyclerId(recyclers[0]?.id || '');
  };

  const handleConfirmAcceptBid = async () => {
    if (!pendingAccept || !selectedRecyclerId) return;
    setActionError('');
    setSubmitting(true);
    const res = await acceptBid(
      pendingAccept.req.id,
      pendingAccept.bid.id,
      selectedRecyclerId
    );
    setSubmitting(false);
    if (res.error) {
      setActionError(res.error);
      return;
    }
    setPendingAccept(null);
    setActiveTab('dispose');
  };

  const handleDownloadCertificate = (log: DisposalLog) => {
    const content = `ECOSYNC ESG COMPLIANCE CERTIFICATE
-----------------------------------------
Certificate ID: ${log.certificateCode || `CERT-${log.id.toUpperCase()}`}
Issue Date: ${log.lastUpdated}
Organization: ${log.orgName}
Recycling Partner: ${log.recyclerName} (${log.recyclerVerified ? 'Verified Partner' : 'Standard Account'})
Material Recycled: ${log.categoryName}
Quantity: ${log.quantity} units
Total E-Waste Diverted: ${log.toxicWasteDivertedKg} kg
Material Breakdown: Metals ${log.ewasteBreakdown.metalsKg} kg | Plastics ${log.ewasteBreakdown.plasticsKg} kg | Hazardous ${log.ewasteBreakdown.hazardousKg} kg
Hazard Streams: ${(log.ewasteBreakdown.hazardTags || []).join(', ') || 'None specified'}

Status: Certified Environmentally Recovered & Recycled.
-----------------------------------------
EcoSync Compliance Registry`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `EcoSync_Certificate_${log.certificateCode || log.id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Dashboard Subheader Navigation */}
      <div className="flex flex-wrap justify-between items-center gap-4 border-b border-slate-200 pb-4 bg-white/80 backdrop-blur-sm p-4 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-extrabold text-slate-900">Organization Dashboard</h2>
            {currentUser && <VerifiedBadge isVerified={currentUser.isVerified} />}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Model infrastructure upgrades, compare vendor bids, choose recyclers, and track ESG compliance.
          </p>
        </div>
        <div className="flex flex-wrap bg-slate-100 border border-slate-200 rounded-lg p-1 text-xs shadow-inner">
          <button
            type="button"
            onClick={() => setActiveTab('analyze')}
            className={`px-3.5 py-2 font-bold rounded transition ${
              activeTab === 'analyze'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1. Analyze
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('procure')}
            className={`px-3.5 py-2 font-bold rounded transition ${
              activeTab === 'procure'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2. Procure ({myRequirements.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('dispose')}
            className={`px-3.5 py-2 font-bold rounded transition ${
              activeTab === 'dispose'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            3. Dispose ({myDisposals.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`px-3.5 py-2 font-bold rounded transition inline-flex items-center gap-1.5 ${
              activeTab === 'saved'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bookmark size={13} />
            4. Saved Reports ({savedAnalyses.length})
          </button>
        </div>
      </div>

      {pendingDraft && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-2.5">
            <BookmarkPlus size={18} className="text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-extrabold text-emerald-950">
                Ready to save your calculation from the landing page?
              </p>
              <p className="text-[11px] text-emerald-800 mt-0.5">
                Draft: <strong>{pendingDraft.title}</strong> ({pendingDraft.inputValues.quantity}{' '}
                {pendingDraft.categorySnapshot.unitLabel}, {pendingDraft.horizonYears}-year horizon)
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={submitting}
              onClick={handleSavePendingDraft}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition"
            >
              Save &amp; Load in Calculator
            </button>
            <button
              type="button"
              onClick={() => {
                clearPendingAnalysis();
                setPendingDraft(null);
              }}
              className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 border border-emerald-200 text-slate-600 font-semibold text-xs transition"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {saveBannerMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between gap-2">
          <span>{saveBannerMsg}</span>
          <button
            type="button"
            onClick={() => setSaveBannerMsg('')}
            className="text-emerald-700 hover:text-emerald-950"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold">
          {actionError}
        </div>
      )}

      {/* ANALYZE TAB */}
      {activeTab === 'analyze' && savings && selectedCategory && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
          <div className="space-y-5">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Activity size={18} className="text-emerald-600" />
              Decarbonization &amp; TCO Calculator
            </h3>

            <DynamicCalculatorInputs
              categories={activeCategories}
              selectedCatId={selectedCategory.id}
              onSelectCategory={(id) => setSelectedCatId(id)}
              inputs={inputs}
              onChangeInput={(key, val) => setInputs((prev) => ({ ...prev, [key]: val }))}
              horizonYears={horizonYears}
              onChangeHorizon={setHorizonYears}
              compact
            />

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={handlePostMarketplace}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition shadow"
              >
                <PlusCircle size={16} />
                {submitting ? 'Posting...' : 'Post Requirement to Marketplace'}
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setReportTarget({ type: 'live' })}
                  className="py-2.5 px-3 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Download size={14} className="text-emerald-600" />
                  Download Report (PDF / CSV)
                </button>
                <button
                  type="button"
                  onClick={handleOpenSaveModal}
                  className="py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <BookmarkPlus size={14} className="text-emerald-700" />
                  Save to Account
                </button>
              </div>

              {postSuccess && (
                <p className="text-xs text-center text-emerald-600 font-semibold mt-2">
                  Requirement posted! Routing to Procurement board...
                </p>
              )}
            </div>
          </div>

          {/* Calculations Output */}
          <div className="flex flex-col justify-between space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Annual Return (ROI)
                </span>
                <p
                  className={`text-xl font-bold font-mono mt-1 ${
                    savings.annualSavings >= 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {formatCurrency(savings.annualSavings)}
                </p>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Payback Period
                </span>
                <p className="text-xl font-bold text-slate-900 font-mono mt-1">
                  {savings.breakevenYears === null ? 'No payback' : `${savings.breakevenYears} Yrs`}
                </p>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Carbon Offset
                </span>
                <p className="text-xl font-bold text-teal-600 font-mono mt-1">
                  {savings.co2OffsetTons} Tons
                </p>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Pending E-Waste
                </span>
                <p className="text-xl font-bold text-amber-600 font-mono mt-1">
                  {savings.eWasteWeightKg.toLocaleString()} kg
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-4 border border-slate-200 rounded-lg space-y-2">
              <h4 className="text-xs font-bold text-slate-800">
                {savings.horizonYears}-Year Break-Even Chart Preview
              </h4>
              <div className="h-48 text-[10px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={savings.tcoData}
                    margin={{ top: 5, right: 5, left: 5, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="year" stroke="#64748b" />
                    <YAxis stroke="#64748b" tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0' }}
                      formatter={(val: any) => [formatCurrency(Number(val)), '']}
                    />
                    <Line
                      type="monotone"
                      dataKey="legacyCost"
                      stroke="#f59e0b"
                      name="Legacy Cost"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="upgradeCost"
                      stroke="#10b981"
                      name="Upgrade Cost"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200">
              {savings.formulaSummary}
            </p>
          </div>
        </div>
      )}

      {/* PROCURE TAB */}
      {activeTab === 'procure' && (
        <div className="space-y-6 bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Briefcase size={20} className="text-emerald-600" />
              Active Procurement Requests
            </h3>
            <p className="text-slate-500 text-xs mt-1">
              Review vendor quotations and choose your preferred Recycler when accepting a bid.
            </p>
          </div>

          {myRequirements.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-slate-200 rounded-lg text-slate-400 text-sm">
              No procurement requirements posted. Go to the &quot;Analyze&quot; tab to list one.
            </div>
          ) : (
            <div className="space-y-4">
              {myRequirements.map((req) => {
                const reqBids = bids.filter((b) => b.requirementId === req.id);
                const isExpanded = expandedReqId === req.id;
                const qty = req.inputValues.quantity || 1;
                const ecoGuardReport =
                  reqBids.length > 0 ? evaluateBidsWithEcoGuard(reqBids, req) : null;
                const anomalyCount = ecoGuardReport
                  ? Object.values(ecoGuardReport.byBidId).filter(
                      (ev) => ev.anomalyLevel === 'cheap_trap'
                    ).length
                  : 0;
                const sortedBids = [...reqBids].sort((a, b) => {
                  if (bidSortMode === 'lowest_price') {
                    return a.pricePerUnit - b.pricePerUnit;
                  }
                  const scoreA = ecoGuardReport?.byBidId[a.id]?.totalScore ?? 0;
                  const scoreB = ecoGuardReport?.byBidId[b.id]?.totalScore ?? 0;
                  return scoreB - scoreA;
                });

                const getToneClasses = (tone: EcoGuardTone) => {
                  switch (tone) {
                    case 'emerald':
                      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
                    case 'rose':
                      return 'bg-rose-100 text-rose-800 border-rose-200';
                    case 'amber':
                      return 'bg-amber-100 text-amber-800 border-amber-200';
                    default:
                      return 'bg-blue-100 text-blue-800 border-blue-200';
                  }
                };

                return (
                  <div
                    key={req.id}
                    className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50 shadow-sm"
                  >
                    <div
                      onClick={() => setExpandedReqId(isExpanded ? null : req.id)}
                      className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-slate-50 transition cursor-pointer"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-slate-900">
                            {req.categorySnapshot.name}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded font-bold border ${
                              req.status === 'Open'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : req.status === 'Bidding'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : req.status === 'Cancelled'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {req.status}
                          </span>
                          {anomalyCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-rose-100 text-rose-800 border border-rose-200">
                              <AlertTriangle size={10} />
                              {anomalyCount} EcoGuard Alert
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 font-mono">
                          Qty: {qty.toLocaleString()} {req.categorySnapshot.unitLabel}(s) | Est.
                          E-Waste: {req.projectedMetrics.eWasteWeightKg.toLocaleString()} kg |
                          Posted: {req.datePosted}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        {(req.status === 'Open' || req.status === 'Bidding') && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              cancelRequirement(req.id);
                            }}
                            className="px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 border border-red-200 rounded"
                          >
                            Cancel
                          </button>
                        )}
                        <div className="text-right text-xs">
                          <p className="text-slate-500 font-semibold">Bids Received</p>
                          <p className="font-bold text-slate-800">{reqBids.length} proposals</p>
                        </div>
                        <span className="text-slate-400 text-lg font-mono">
                          {isExpanded ? '−' : '+'}
                        </span>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="p-4 bg-white border-t border-slate-200 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div>
                            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                              <Sparkles size={13} className="text-emerald-600" />
                              EcoGuard Vendor Bid Intelligence
                            </h4>
                            {ecoGuardReport && (
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Market benchmark: ₹
                                {ecoGuardReport.referenceUnitPrice.toLocaleString('en-IN')}/
                                {req.categorySnapshot.unitLabel} (
                                {ecoGuardReport.methodUsed === 'hybrid_mad'
                                  ? 'Robust MAD Median + Catalog Anchor'
                                  : 'Catalog Baseline Anchor'}
                                )
                              </p>
                            )}
                          </div>

                          {reqBids.length > 1 && (
                            <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-0.5 text-[11px] font-bold self-start">
                              <button
                                type="button"
                                onClick={() => setBidSortMode('ecoguard')}
                                className={`px-2.5 py-1 rounded transition ${
                                  bidSortMode === 'ecoguard'
                                    ? 'bg-emerald-600 text-white shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                Best True-Value
                              </button>
                              <button
                                type="button"
                                onClick={() => setBidSortMode('lowest_price')}
                                className={`px-2.5 py-1 rounded transition ${
                                  bidSortMode === 'lowest_price'
                                    ? 'bg-white text-slate-900 shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                Lowest Upfront Price
                              </button>
                            </div>
                          )}
                        </div>

                        {sortedBids.length === 0 ? (
                          <p className="text-xs text-slate-400 italic py-2">
                            No vendor bids submitted yet.
                          </p>
                        ) : (
                          <div className="space-y-3 text-xs">
                            {sortedBids.map((bid) => {
                              const ev = ecoGuardReport?.byBidId[bid.id];
                              const showBreakdown = expandedScoreBidId === bid.id;
                              const isBest = ev?.isOptimalPick;
                              const isTrap = ev?.anomalyLevel === 'cheap_trap';

                              return (
                                <div
                                  key={bid.id}
                                  className={`rounded-xl border p-4 space-y-3 transition ${
                                    isBest
                                      ? 'border-emerald-300 bg-emerald-50/40'
                                      : isTrap
                                      ? 'border-rose-200 bg-rose-50/35'
                                      : 'border-slate-200 bg-slate-50/50'
                                  }`}
                                >
                                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                                    {/* Vendor Info & Badges */}
                                    <div className="space-y-1.5">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-sm text-slate-900 font-bold">
                                          {bid.vendorName}
                                        </span>
                                        <VerifiedBadge isVerified={bid.vendorVerified} compact />
                                        <span className="text-amber-500 font-semibold text-xs">
                                          ★ {bid.rating.toFixed(1)}
                                        </span>
                                        {ev && (
                                          <span
                                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${getToneClasses(
                                              ev.verdictTone
                                            )}`}
                                          >
                                            {ev.isOptimalPick && <Sparkles size={10} />}
                                            {isTrap && <ShieldAlert size={10} />}
                                            {ev.verdictLabel}
                                          </span>
                                        )}
                                      </div>

                                      {bid.vendorNotes && (
                                        <p className="text-[11px] text-slate-600">{bid.vendorNotes}</p>
                                      )}

                                      {ev?.anomalyHeadline && (
                                        <div
                                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                                            isTrap
                                              ? 'bg-rose-100/90 text-rose-900'
                                              : 'bg-amber-100/90 text-amber-900'
                                          }`}
                                        >
                                          <AlertTriangle size={12} className="shrink-0" />
                                          <span>
                                            {ev.anomalyHeadline}: verify warranty &amp; component
                                            quality
                                          </span>
                                        </div>
                                      )}
                                    </div>

                                    {/* Metrics, EcoGuard Score & Action */}
                                    <div className="flex flex-wrap items-center gap-4 lg:justify-end">
                                      <div className="grid grid-cols-3 gap-3 text-left sm:text-right">
                                        <div>
                                          <span className="block text-[10px] text-slate-500 uppercase font-semibold">
                                            Unit Price
                                          </span>
                                          <span className="font-mono font-bold text-slate-900">
                                            ₹{bid.pricePerUnit.toLocaleString('en-IN')}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="block text-[10px] text-slate-500 uppercase font-semibold">
                                            Total Quote
                                          </span>
                                          <span className="font-mono font-bold text-slate-900">
                                            ₹{bid.totalAmount.toLocaleString('en-IN')}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="block text-[10px] text-slate-500 uppercase font-semibold">
                                            Warranty / ETA
                                          </span>
                                          <span className="font-semibold text-slate-700">
                                            {bid.warrantyYears}y · {bid.deliveryTimelineDays}d
                                          </span>
                                        </div>
                                      </div>

                                      {ev && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedScoreBidId(showBreakdown ? null : bid.id)
                                          }
                                          className={`px-3 py-1.5 rounded-xl border text-left transition flex items-center gap-2 ${
                                            ev.totalScore >= 75
                                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                                              : ev.totalScore >= 55
                                              ? 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200'
                                              : 'bg-rose-50 border-rose-200 text-rose-900 hover:bg-rose-100'
                                          }`}
                                          title="Click to inspect EcoGuard scoring breakdown"
                                        >
                                          <div>
                                            <span className="block text-[9px] uppercase font-bold tracking-wider opacity-75">
                                              True-Value
                                            </span>
                                            <span className="font-mono font-extrabold text-sm leading-none">
                                              {ev.totalScore}
                                              <span className="text-[10px] font-normal">/100</span>
                                            </span>
                                          </div>
                                          {showBreakdown ? (
                                            <ChevronUp size={13} />
                                          ) : (
                                            <ChevronDown size={13} />
                                          )}
                                        </button>
                                      )}

                                      <div>
                                        {bid.status === 'Accepted' ? (
                                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg font-bold border border-emerald-200">
                                            Accepted
                                          </span>
                                        ) : bid.status === 'Rejected' ||
                                          req.status === 'Fulfilled' ||
                                          req.status === 'Cancelled' ? (
                                          <span className="text-[11px] text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">
                                            Closed
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => openAcceptModal(req, bid)}
                                            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition shadow-sm"
                                          >
                                            Accept &amp; Pick Recycler
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {ev && showBreakdown && (
                                    <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
                                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                                        <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                                          <span className="text-slate-500 block text-[10px]">
                                            Lifecycle Cost
                                          </span>
                                          <span className="font-mono font-bold text-slate-900">
                                            {ev.breakdown.lifecycleValuePts}/35
                                          </span>
                                        </div>
                                        <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                                          <span className="text-slate-500 block text-[10px]">
                                            Warranty
                                          </span>
                                          <span className="font-mono font-bold text-slate-900">
                                            {ev.breakdown.warrantyPts}/25
                                          </span>
                                        </div>
                                        <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                                          <span className="text-slate-500 block text-[10px]">
                                            Trust &amp; Rating
                                          </span>
                                          <span className="font-mono font-bold text-slate-900">
                                            {ev.breakdown.trustRatingPts}/20
                                          </span>
                                        </div>
                                        <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                                          <span className="text-slate-500 block text-[10px]">
                                            Delivery SLA
                                          </span>
                                          <span className="font-mono font-bold text-slate-900">
                                            {ev.breakdown.deliveryPts}/10
                                          </span>
                                        </div>
                                        <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                                          <span className="text-slate-500 block text-[10px]">
                                            Price Sanity
                                          </span>
                                          <span className="font-mono font-bold text-slate-900">
                                            {ev.breakdown.priceSanityPts}/10
                                          </span>
                                        </div>
                                      </div>

                                      <ul className="text-[11px] text-slate-600 space-y-1 list-disc pl-4">
                                        {ev.reasons.map((reason) => (
                                          <li key={reason}>{reason}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* DISPOSE TAB */}
      {activeTab === 'dispose' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Leaf className="text-emerald-600" size={20} />
                Corporate ESG Performance Card
              </h3>
              <p className="text-slate-500 text-xs mt-1">
                Audit-ready documentation and compliance certificates for infrastructure disposal.
              </p>

              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                    <Trash2 size={20} />
                  </div>
                  <div>
                    <p className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                      Toxic Waste Diverted
                    </p>
                    <p className="text-xl font-black text-slate-900 font-mono mt-0.5">
                      {totalWasteDivertedKg.toLocaleString()} kg
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-emerald-50 text-teal-600 border border-teal-100">
                    <TrendingUp size={20} />
                  </div>
                  <div>
                    <p className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">
                      Annual Carbon Offsets (CO2e)
                    </p>
                    <p className="text-xl font-black text-slate-900 font-mono mt-0.5">
                      {totalCO2OffsetTons.toFixed(2)} Tons
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-4 border border-slate-200 rounded-xl flex flex-col justify-between shadow-inner">
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase">
                  <CheckCircle size={14} className="text-emerald-600" />
                  Circular Loop Integrity
                </p>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  Every fulfilled procurement order automatically routes decommissioned legacy
                  hardware to your chosen Recycler for verified recovery and ESG certification.
                </p>
              </div>
              <div className="text-[10px] text-slate-500 font-mono space-y-1 mt-4 pt-3 border-t border-slate-200">
                <p>Tracked Disposal Tasks: {myDisposals.length}</p>
                <p>
                  Completed Recycling Audits:{' '}
                  {myDisposals.filter((d) => d.status === 'Recycled').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 shadow-sm">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Truck className="text-emerald-600" size={16} />
              Material Disposal &amp; E-Waste Pipeline
            </h4>

            {myDisposals.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-4 text-center border border-dashed border-slate-200 rounded-lg">
                No active disposal cycles. Accept a vendor bid and pick a Recycler to begin.
              </p>
            ) : (
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                      <th className="py-3 px-2">Category</th>
                      <th className="py-3 px-2">Qty Replaced</th>
                      <th className="py-3 px-2">Chosen Recycler</th>
                      <th className="py-3 px-2">Diverted Waste</th>
                      <th className="py-3 px-2">Logistics State</th>
                      <th className="py-3 px-2 text-right">Compliance Doc</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myDisposals.map((log) => (
                      <tr key={log.id} className="border-b border-slate-100 text-slate-700">
                        <td className="py-3.5 px-2 text-slate-900 font-bold">{log.categoryName}</td>
                        <td className="py-3.5 px-2 font-mono">{log.quantity.toLocaleString()}</td>
                        <td className="py-3.5 px-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-slate-800 font-semibold">{log.recyclerName}</span>
                            <VerifiedBadge isVerified={log.recyclerVerified} compact />
                          </div>
                        </td>
                        <td className="py-3.5 px-2 font-mono text-emerald-600 font-bold">
                          {log.toxicWasteDivertedKg} kg
                        </td>
                        <td className="py-3.5 px-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              log.status === 'Dismantling'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : log.status === 'In Transit'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-2 text-right">
                          {log.certificateIssued ? (
                            <button
                              type="button"
                              onClick={() => handleDownloadCertificate(log)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded shadow transition"
                            >
                              <Download size={12} />
                              Certificate
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">
                              Awaiting Recycling ({log.status})
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SAVED REPORTS TAB */}
      {activeTab === 'saved' && (
        <div className="space-y-5 bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileBarChart2 size={20} className="text-emerald-600" />
                Saved Upgrade Analysis Reports
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Reload past facility calculations, download PDF/CSV reports for stakeholders, or
                post directly to the B2B marketplace.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('analyze')}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition"
            >
              <PlusCircle size={14} />
              New Analysis
            </button>
          </div>

          {savedAnalyses.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/70 space-y-3">
              <Bookmark size={28} className="text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-700">No saved reports yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Run an upgrade model in the Analyze tab and click Save to Account to store scenarios
                for budget approvals and future comparisons.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('analyze')}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition"
              >
                Open Calculator
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedAnalyses.map((item) => {
                const metrics = item.projectedMetrics;
                const savedDate = new Date(item.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                });
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-4 hover:border-emerald-300 transition"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-sm text-slate-900">{item.title}</h4>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {item.categorySnapshot.name} · Qty {item.inputValues.quantity}{' '}
                            {item.categorySnapshot.unitLabel} · {item.horizonYears}Y Horizon · Saved{' '}
                            {savedDate}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await deleteSavedAnalysis(item.id);
                            if (res.error) setActionError(res.error);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Delete saved report"
                          aria-label={`Delete ${item.title}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="bg-white p-2 rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-500 block">Annual Savings</span>
                          <span className="font-mono font-bold text-emerald-700">
                            {formatCurrency(metrics.annualSavings)}
                          </span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-500 block">Payback</span>
                          <span className="font-mono font-bold text-slate-900">
                            {metrics.breakevenYears === null
                              ? 'N/A'
                              : `${metrics.breakevenYears} Yrs`}
                          </span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-500 block">CO₂ Offset</span>
                          <span className="font-mono font-bold text-teal-700">
                            {metrics.co2OffsetTons} T/yr
                          </span>
                        </div>
                        <div className="bg-white p-2 rounded-lg border border-slate-200">
                          <span className="text-[10px] text-slate-500 block">E-Waste</span>
                          <span className="font-mono font-bold text-amber-700">
                            {metrics.eWasteWeightKg} kg
                          </span>
                        </div>
                      </div>

                      {item.notes && (
                        <p className="text-[11px] text-slate-600 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                          {item.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() =>
                          handleLoadIntoCalculator(
                            item.categoryId,
                            item.categorySnapshot.slug,
                            item.inputValues,
                            item.horizonYears
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 font-bold text-xs inline-flex items-center gap-1.5 transition"
                      >
                        <RotateCcw size={12} />
                        Open in Calculator
                      </button>

                      <button
                        type="button"
                        onClick={() => setReportTarget({ type: 'saved', item })}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-emerald-700 font-bold text-xs inline-flex items-center gap-1.5 transition"
                      >
                        <Download size={12} />
                        Download Report
                      </button>

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={async () => {
                          setActionError('');
                          setSubmitting(true);
                          const res = await postRequirement(
                            item.categorySnapshot,
                            item.inputValues
                          );
                          setSubmitting(false);
                          if (res.error) {
                            setActionError(res.error);
                            return;
                          }
                          setActiveTab('procure');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs inline-flex items-center gap-1.5 transition ml-auto"
                      >
                        <PlusCircle size={12} />
                        Post to Marketplace
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SAVE ANALYSIS MODAL */}
      {showSaveModal && selectedCategory && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleConfirmSaveReport}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <BookmarkPlus size={18} className="text-emerald-600" />
                  Save Analysis Report
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Store this {selectedCategory.name} calculation snapshot in your Organization
                  account for future comparison and stakeholder exports.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Report Title</label>
                <input
                  type="text"
                  required
                  value={saveTitle}
                  onChange={(e) => setSaveTitle(e.target.value)}
                  placeholder="e.g., Head Office LED Retrofit Q3"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={saveNotes}
                  onChange={(e) => setSaveNotes(e.target.value)}
                  placeholder="Facility location, internal cost center, or budget notes..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="w-1/2 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-bold text-xs shadow"
              >
                {submitting ? 'Saving...' : 'Save Report'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* BRANDED ANALYSIS REPORT PREVIEW / PDF / CSV MODAL */}
      {reportTarget &&
        (() => {
          if (reportTarget.type === 'live' && selectedCategory && savings) {
            return (
              <AnalysisReportModal
                isOpen={true}
                onClose={() => setReportTarget(null)}
                title={`${selectedCategory.name} Upgrade Analysis`}
                category={selectedCategory}
                inputs={inputs}
                horizonYears={horizonYears}
                savings={savings}
                organizationName={currentUser?.name}
                canSaveToAccount={true}
                onSaveToAccount={() => {
                  setReportTarget(null);
                  handleOpenSaveModal();
                }}
              />
            );
          }
          if (reportTarget.type === 'saved') {
            const savedItem = reportTarget.item;
            const computed = calculateSavings(
              savedItem.categorySnapshot,
              savedItem.inputValues,
              savedItem.horizonYears
            );
            return (
              <AnalysisReportModal
                isOpen={true}
                onClose={() => setReportTarget(null)}
                title={savedItem.title}
                category={savedItem.categorySnapshot}
                inputs={savedItem.inputValues}
                horizonYears={savedItem.horizonYears}
                savings={computed}
                organizationName={currentUser?.name}
                notes={savedItem.notes}
                savedAt={savedItem.createdAt}
              />
            );
          }
          return null;
        })()}

      {/* RECYCLER PICKER MODAL ON BID ACCEPTANCE */}
      {pendingAccept && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Recycle size={18} className="text-emerald-600" />
                  Select Recycling Partner
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Confirm bid from <strong>{pendingAccept.bid.vendorName}</strong> (₹
                  {pendingAccept.bid.totalAmount.toLocaleString()}) and route{' '}
                  <strong>{pendingAccept.req.projectedMetrics.eWasteWeightKg} kg</strong> of legacy
                  equipment to a Recycler.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingAccept(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            {recyclers.length === 0 ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                No Recycler accounts are registered yet. At least one Recycler must be registered
                before completing circular procurement.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {recyclers.map((rec) => {
                  const isSelected = selectedRecyclerId === rec.id;
                  return (
                    <label
                      key={rec.id}
                      className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                        isSelected
                          ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-400'
                          : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="recycler"
                          value={rec.id}
                          checked={isSelected}
                          onChange={() => setSelectedRecyclerId(rec.id)}
                          className="mt-1 accent-emerald-600"
                        />
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900">{rec.name}</span>
                            <VerifiedBadge isVerified={rec.isVerified} compact />
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">{rec.email}</p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-amber-500">
                        ★ {rec.rating.toFixed(1)}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingAccept(null)}
                className="w-1/2 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-lg font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting || recyclers.length === 0 || !selectedRecyclerId}
                onClick={handleConfirmAcceptBid}
                className="w-1/2 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg font-bold text-xs shadow"
              >
                {submitting ? 'Confirming...' : 'Confirm Order & Disposal'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
