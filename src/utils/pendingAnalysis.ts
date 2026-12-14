import type { Category, CalculatorInputs } from '../types/ecosync';

const PENDING_ANALYSIS_KEY = 'ecosync_pending_analysis_v1';

export interface PendingAnalysisDraft {
  title: string;
  categoryId: string;
  categorySnapshot: Category;
  inputValues: CalculatorInputs;
  horizonYears: number;
  createdAt: string;
}

export function savePendingAnalysis(draft: PendingAnalysisDraft): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(PENDING_ANALYSIS_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function getPendingAnalysis(): PendingAnalysisDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_ANALYSIS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingAnalysisDraft>;
    if (!parsed || !parsed.categoryId || !parsed.categorySnapshot || !parsed.inputValues) {
      return null;
    }
    return {
      title: parsed.title || `${parsed.categorySnapshot.name} Analysis`,
      categoryId: parsed.categoryId,
      categorySnapshot: parsed.categorySnapshot,
      inputValues: parsed.inputValues,
      horizonYears: typeof parsed.horizonYears === 'number' ? parsed.horizonYears : 5,
      createdAt: parsed.createdAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function clearPendingAnalysis(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(PENDING_ANALYSIS_KEY);
  } catch {
    // Ignore storage errors
  }
}
