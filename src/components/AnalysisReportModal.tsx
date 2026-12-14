import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookmarkPlus, Download, FileSpreadsheet, Printer, X } from 'lucide-react';
import { EcoSyncLogo } from './landing/EcoSyncLogo';
import type { CalculatorInputs, Category } from '../types/ecosync';
import {
  ARCHETYPE_META,
  compareUpgradeToFd,
  type SavingsResults,
} from '../utils/savingsCalculator';

export interface AnalysisReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  category: Category;
  inputs: CalculatorInputs;
  horizonYears: number;
  savings: SavingsResults;
  organizationName?: string;
  notes?: string | null;
  savedAt?: string;
  onSaveToAccount?: () => void;
  canSaveToAccount?: boolean;
  saveButtonLabel?: string;
}

const formatInr = (val: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val);

const formatCompactInr = (val: number) => {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 10_000_000) return `${sign}Rs ${(abs / 10_000_000).toFixed(2)} Cr`;
  if (abs >= 100_000) return `${sign}Rs ${(abs / 100_000).toFixed(2)}L`;
  return `Rs ${Math.round(val).toLocaleString('en-IN')}`;
};

const escapeCsvCell = (value: string | number | null | undefined): string => {
  const text = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
};

interface ReportSheetProps {
  title: string;
  category: Category;
  inputs: CalculatorInputs;
  horizonYears: number;
  savings: SavingsResults;
  organizationName?: string;
  notes?: string | null;
  generatedDate: string;
  isPrintPortal: boolean;
}

const ReportSheet: React.FC<ReportSheetProps> = ({
  title,
  category,
  inputs,
  horizonYears,
  savings,
  organizationName,
  notes,
  generatedDate,
  isPrintPortal,
}) => {
  const fdComparison = compareUpgradeToFd(
    savings.capex,
    savings.annualSavings,
    savings.horizonYears,
    savings.horizonSavings
  );
  const archetypeMeta = ARCHETYPE_META[category.archetype];

  const inputRows = [
    {
      label: 'Quantity',
      key: 'quantity',
      unit: category.unitLabel,
      value: inputs.quantity ?? 1,
    },
    ...category.userInputSchema.map((field) => ({
      label: field.label,
      key: field.key,
      unit: field.unit || '',
      value: inputs[field.key] ?? field.default,
    })),
  ];

  const costChart = (
    <LineChart
      data={savings.tcoData}
      width={isPrintPortal ? 320 : undefined}
      height={isPrintPortal ? 185 : undefined}
      margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
    >
      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
      <XAxis dataKey="year" stroke="#64748b" tick={{ fontSize: 10 }} />
      <YAxis
        stroke="#64748b"
        tick={{ fontSize: 10 }}
        tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
      />
      {!isPrintPortal && (
        <Tooltip
          contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px' }}
          formatter={(val: any) => [formatInr(Number(val)), '']}
        />
      )}
      <Legend wrapperStyle={{ fontSize: '10px' }} />
      <Line
        type="monotone"
        dataKey="legacyCost"
        stroke="#f59e0b"
        strokeWidth={2.2}
        name="Keep Old (Cumulative)"
        dot={{ r: 2.5 }}
        isAnimationActive={false}
      />
      <Line
        type="monotone"
        dataKey="upgradeCost"
        stroke="#059669"
        strokeWidth={2.2}
        name="EcoSync Upgrade"
        dot={{ r: 2.5 }}
        isAnimationActive={false}
      />
    </LineChart>
  );

  const benefitChart = (
    <BarChart
      data={savings.fiveYearBreakdown}
      width={isPrintPortal ? 320 : undefined}
      height={isPrintPortal ? 185 : undefined}
      margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
    >
      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
      <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 10 }} />
      <YAxis
        stroke="#64748b"
        tick={{ fontSize: 10 }}
        tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
      />
      {!isPrintPortal && (
        <Tooltip
          contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px' }}
          formatter={(val: any) => [formatInr(Number(val)), '']}
        />
      )}
      <Legend wrapperStyle={{ fontSize: '10px' }} />
      <Bar
        dataKey="Capital"
        stackId="a"
        fill="#4f46e5"
        name="Purchase Cost"
        isAnimationActive={false}
      />
      <Bar
        dataKey="Maintenance"
        stackId="a"
        fill="#f59e0b"
        name="Maintenance"
        isAnimationActive={false}
      />
      <Bar
        dataKey="Energy"
        stackId="a"
        fill="#059669"
        name="Energy / Fuel"
        isAnimationActive={false}
      />
    </BarChart>
  );

  return (
    <div className="bg-white text-slate-900 space-y-5 p-6 sm:p-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1.5">
          <EcoSyncLogo variant="light" size={28} />
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight pt-1">{title}</h1>
          <p className="text-xs text-slate-600">
            Clean Hardware Upgrade, Financial ROI &amp; Circular E-Waste Impact Analysis
          </p>
        </div>
        <div className="text-left sm:text-right text-xs text-slate-600 space-y-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
          <p>
            <span className="font-semibold text-slate-800">Prepared For:</span>{' '}
            {organizationName || 'Guest Business Assessment'}
          </p>
          <p>
            <span className="font-semibold text-slate-800">Category:</span> {category.name}
          </p>
          <p>
            <span className="font-semibold text-slate-800">Report Date:</span> {generatedDate}
          </p>
          <p>
            <span className="font-semibold text-slate-800">Analysis Horizon:</span> {horizonYears}{' '}
            Years
          </p>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
            Annual Savings
          </p>
          <p className="text-lg font-extrabold text-emerald-700 font-mono mt-1">
            {formatInr(savings.annualSavings)}
          </p>
          <p className="text-[11px] text-emerald-800/80 mt-0.5">per year operating gain</p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Payback Period
          </p>
          <p className="text-lg font-extrabold text-slate-900 font-mono mt-1">
            {savings.breakevenYears === null ? 'No payback' : `${savings.breakevenYears} Years`}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">CapEx: {formatInr(savings.capex)}</p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            {savings.horizonYears}-Year Net Savings
          </p>
          <p className="text-lg font-extrabold text-slate-900 font-mono mt-1">
            {formatInr(savings.horizonSavings)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">After upfront purchase cost</p>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
            CO₂ &amp; E-Waste Impact
          </p>
          <p className="text-lg font-extrabold text-amber-800 font-mono mt-1">
            {savings.co2OffsetTons} Tons/yr
          </p>
          <p className="text-[11px] text-amber-900/80 mt-0.5">
            {savings.eWasteWeightKg.toLocaleString('en-IN')} kg routed to recycler
          </p>
        </div>
      </div>

      {/* Category & Inputs Table */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 p-4 space-y-2.5 bg-slate-50/70">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Equipment Upgrade Scope
          </h3>
          <div className="text-xs space-y-1.5 text-slate-700">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Engineering Model</span>
              <span className="font-semibold text-right">{archetypeMeta.title}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Replacing (Old Gear)</span>
              <span className="font-semibold text-right">{category.legacyName}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Installing (Clean Upgrade)</span>
              <span className="font-semibold text-right text-emerald-700">
                {category.upgradeName}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Rated Hardware Lifespan</span>
              <span className="font-semibold text-right">{category.lifespanYears} Years</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 space-y-2.5 bg-slate-50/70">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Facility Inputs Used
          </h3>
          <div className="text-xs space-y-1.5 text-slate-700">
            {inputRows.map((row) => (
              <div key={row.key} className="flex justify-between gap-3">
                <span className="text-slate-500">{row.label}</span>
                <span className="font-mono font-semibold text-slate-900">
                  {Number(row.value).toLocaleString('en-IN')} {row.unit}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FD Reality Check + E-Waste Material Recovery */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-slate-900 text-white p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
              Bank FD vs. Clean Upgrade Check
            </h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
              {fdComparison.beatsFd
                ? `Outperforms ${fdComparison.fdRatePct}% FD by ${formatCompactInr(
                    savings.horizonSavings - fdComparison.fdHorizonGain
                  )}`
                : 'FD benchmark check'}
            </span>
          </div>
          <div className="text-xs space-y-1.5 pt-1">
            <div className="flex justify-between">
              <span className="text-slate-300">
                {savings.horizonYears}Y Gain at 7.0% p.a. Bank FD:
              </span>
              <span className="font-mono font-bold text-slate-100">
                {formatInr(fdComparison.fdHorizonGain)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">
                {savings.horizonYears}Y Net Gain from Upgrade:
              </span>
              <span className="font-mono font-bold text-lime-300">
                {formatInr(savings.horizonSavings)}
                {fdComparison.upgradeAnnualRoiPct !== null
                  ? ` (${fdComparison.upgradeAnnualRoiPct}%/yr)`
                  : ''}
              </span>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 pt-1 border-t border-slate-800">
            Assumes 7.0% p.a. pre-tax compounded Bank FD on equivalent upfront CapEx vs. net
            utility savings from your live inputs.
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
            Day-0 Circular Recycling Material Ledger
          </h3>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-white rounded-lg p-2 border border-amber-200/80">
              <p className="text-[10px] text-slate-500 font-semibold">Metals</p>
              <p className="text-sm font-bold font-mono text-slate-900">
                {savings.eWasteBreakdown.metalsKg} kg
              </p>
            </div>
            <div className="bg-white rounded-lg p-2 border border-amber-200/80">
              <p className="text-[10px] text-slate-500 font-semibold">Plastics</p>
              <p className="text-sm font-bold font-mono text-slate-900">
                {savings.eWasteBreakdown.plasticsKg} kg
              </p>
            </div>
            <div className="bg-white rounded-lg p-2 border border-amber-200/80">
              <p className="text-[10px] text-slate-500 font-semibold">Hazardous</p>
              <p className="text-sm font-bold font-mono text-rose-700">
                {savings.eWasteBreakdown.hazardousKg} kg
              </p>
            </div>
          </div>
          <p className="text-[11px] text-amber-900/90">
            <span className="font-semibold">Regulated Streams:</span>{' '}
            {savings.eWasteBreakdown.hazardTags.length > 0
              ? savings.eWasteBreakdown.hazardTags.join(', ')
              : 'Standard electrical & metal recovery'}
          </p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 p-3.5 bg-white">
          <h4 className="text-xs font-bold text-slate-800 mb-2">
            {savings.horizonYears}-Year Cost Comparison: Keep Old vs. Upgrade
          </h4>
          {isPrintPortal ? (
            <div className="flex justify-center">{costChart}</div>
          ) : (
            <div className="h-52 w-full">{costChart && <ResponsiveContainer width="100%" height="100%">{costChart}</ResponsiveContainer>}</div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 p-3.5 bg-white">
          <h4 className="text-xs font-bold text-slate-800 mb-2">
            5-Year Cumulative Expense Breakdown
          </h4>
          {isPrintPortal ? (
            <div className="flex justify-center">{benefitChart}</div>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {benefitChart}
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Methodology & Notes */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1.5">
        <p>
          <span className="font-bold text-slate-800">Calculation Summary:</span>{' '}
          {savings.formulaSummary}
        </p>
        {notes && (
          <p>
            <span className="font-bold text-slate-800">Organization Notes:</span> {notes}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 text-[10px] text-slate-400">
        <span>EcoSync Circular Procurement &amp; ESG Impact Report</span>
        <span>Day-0 Recycling Route · Live Modeling Ledger</span>
      </div>
    </div>
  );
};

export const AnalysisReportModal: React.FC<AnalysisReportModalProps> = ({
  isOpen,
  onClose,
  title,
  category,
  inputs,
  horizonYears,
  savings,
  organizationName,
  notes,
  savedAt,
  onSaveToAccount,
  canSaveToAccount,
  saveButtonLabel,
}) => {
  useEffect(() => {
    const handleAfterPrint = () => {
      document.body.classList.remove('ecosync-printing');
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      document.body.classList.remove('ecosync-printing');
    };
  }, []);

  if (!isOpen) return null;

  const reportTitle = title?.trim() || `${category.name} Upgrade Analysis`;
  const generatedDate = savedAt
    ? new Date(savedAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

  const handlePrintPdf = () => {
    document.body.classList.add('ecosync-printing');
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  const handleDownloadCsv = () => {
    const fdComparison = compareUpgradeToFd(
      savings.capex,
      savings.annualSavings,
      savings.horizonYears,
      savings.horizonSavings
    );

    const rows: Array<Array<string | number>> = [
      ['EcoSync Upgrade & Circular Impact Analysis Report'],
      ['Report Title', reportTitle],
      ['Prepared For', organizationName || 'Guest Business Assessment'],
      ['Generated Date', generatedDate],
      ['Category', category.name],
      ['Engineering Model', ARCHETYPE_META[category.archetype].title],
      ['Replacing Legacy Hardware', category.legacyName],
      ['Installing Clean Upgrade', category.upgradeName],
      ['Analysis Horizon (Years)', savings.horizonYears],
      [],
      ['INPUT PARAMETERS', 'Key', 'Value', 'Unit'],
      ['Quantity', 'quantity', inputs.quantity ?? 1, category.unitLabel],
      ...category.userInputSchema.map((field) => [
        field.label,
        field.key,
        inputs[field.key] ?? field.default,
        field.unit || '',
      ]),
      [],
      ['FINANCIAL & ENVIRONMENTAL METRICS', 'Value'],
      ['Upfront Purchase Cost (CapEx INR)', savings.capex],
      ['Annual Savings (INR/yr)', savings.annualSavings],
      [
        'Payback Period (Years)',
        savings.breakevenYears === null ? 'No payback' : savings.breakevenYears,
      ],
      [`${savings.horizonYears}-Year Net Savings (INR)`, savings.horizonSavings],
      ['5-Year Net Savings (INR)', savings.fiveYearSavings],
      ['Annual CO2 Prevented (Tons)', savings.co2OffsetTons],
      ['Total Legacy E-Waste (kg)', savings.eWasteWeightKg],
      ['Recoverable Metals (kg)', savings.eWasteBreakdown.metalsKg],
      ['Recoverable Plastics (kg)', savings.eWasteBreakdown.plasticsKg],
      ['Hazardous Waste Handled Safely (kg)', savings.eWasteBreakdown.hazardousKg],
      ['Hazard Streams', savings.eWasteBreakdown.hazardTags.join(' | ') || 'None'],
      [`7% p.a. Bank FD ${savings.horizonYears}Y Gain (INR)`, fdComparison.fdHorizonGain],
      [
        'Upgrade Annualized ROI (%)',
        fdComparison.upgradeAnnualRoiPct !== null ? fdComparison.upgradeAnnualRoiPct : 'N/A',
      ],
      [],
      [
        'YEAR-BY-YEAR PROJECTION',
        'Keep Old Cumulative Cost (INR)',
        'Upgrade Cumulative Cost (INR)',
        'Cumulative Net Advantage (INR)',
      ],
      ...savings.tcoData.map((row) => [
        row.year,
        row.legacyCost,
        row.upgradeCost,
        row.legacyCost - row.upgradeCost,
      ]),
      [],
      ['5-YEAR EXPENSE BREAKDOWN', 'Purchase Cost (INR)', 'Maintenance (INR)', 'Energy / Fuel (INR)'],
      ...savings.fiveYearBreakdown.map((item) => [
        item.name,
        item.Capital,
        item.Maintenance,
        item.Energy,
      ]),
      [],
      ['Formula Summary', savings.formulaSummary],
    ];

    if (notes) {
      rows.push(['Organization Notes', notes]);
    }

    const csvBody =
      '\uFEFF' + rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')).join('\r\n');
    const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeSlug = reportTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    link.href = url;
    link.download = `EcoSync_Report_${safeSlug || 'analysis'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto flex items-start justify-center"
        role="dialog"
        aria-modal="true"
        aria-label="Analysis Report Preview"
      >
        <div className="max-w-4xl w-full bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-2 sm:my-6">
          {/* Action Toolbar */}
          <div className="sticky top-0 z-10 bg-slate-900 text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <Download size={18} className="text-emerald-400" />
              <div>
                <h2 className="text-sm font-extrabold leading-tight">Analysis Report Preview</h2>
                <p className="text-[11px] text-slate-400">
                  Save as a vector PDF with charts or export raw data to CSV
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canSaveToAccount && onSaveToAccount && (
                <button
                  type="button"
                  onClick={onSaveToAccount}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 font-bold text-xs inline-flex items-center gap-1.5 transition"
                >
                  <BookmarkPlus size={14} />
                  {saveButtonLabel || 'Save to Account'}
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="px-3 py-2 rounded-lg bg-white text-slate-900 hover:bg-slate-100 font-bold text-xs inline-flex items-center gap-1.5 transition"
              >
                <FileSpreadsheet size={14} className="text-emerald-600" />
                Download CSV
              </button>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow transition"
              >
                <Printer size={14} />
                Print / Save PDF
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                aria-label="Close report preview"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="bg-emerald-50 border-b border-emerald-100 px-6 py-2 text-[11px] text-emerald-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>PDF Tip:</strong> Click <strong>Print / Save PDF</strong>, select{' '}
              <em>Save as PDF</em> as your printer, and enable <em>Background graphics</em> for
              full color KPI cards and charts.
            </span>
          </div>

          <ReportSheet
            title={reportTitle}
            category={category}
            inputs={inputs}
            horizonYears={horizonYears}
            savings={savings}
            organizationName={organizationName}
            notes={notes}
            generatedDate={generatedDate}
            isPrintPortal={false}
          />
        </div>
      </div>

      {/* Dedicated clean print portal outside #root */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="ecosync-print-root">
            <ReportSheet
              title={reportTitle}
              category={category}
              inputs={inputs}
              horizonYears={horizonYears}
              savings={savings}
              organizationName={organizationName}
              notes={notes}
              generatedDate={generatedDate}
              isPrintPortal={true}
            />
          </div>,
          document.body
        )}
    </>
  );
};
