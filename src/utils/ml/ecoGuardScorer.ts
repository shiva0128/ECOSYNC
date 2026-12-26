import type { Bid, Requirement } from '../../types/ecosync';

export type EcoGuardAnomalyLevel = 'normal' | 'cheap_trap' | 'high_markup';
export type EcoGuardTone = 'emerald' | 'blue' | 'amber' | 'rose';

export interface EcoGuardScoreBreakdown {
  lifecycleValuePts: number; // max 35
  warrantyPts: number; // max 25
  trustRatingPts: number; // max 20
  deliveryPts: number; // max 10
  priceSanityPts: number; // max 10
}

export interface EcoGuardBidEvaluation {
  bidId: string;
  totalScore: number; // 0..100
  isOptimalPick: boolean;
  verdictLabel: string;
  verdictTone: EcoGuardTone;
  anomalyLevel: EcoGuardAnomalyLevel;
  anomalyHeadline: string | null;
  priceDeltaPct: number;
  modifiedZScore: number;
  reasons: string[];
  breakdown: EcoGuardScoreBreakdown;
}

export interface EcoGuardEvaluationReport {
  referenceUnitPrice: number;
  poolMedianUnitPrice: number;
  catalogBaselineUnitPrice: number;
  methodUsed: 'hybrid_mad' | 'catalog_anchor';
  bestBidId: string | null;
  byBidId: Record<string, EcoGuardBidEvaluation>;
}

export interface VendorBidPrecheck {
  priceDeltaPct: number;
  status: EcoGuardAnomalyLevel;
  message: string;
  estimatedScore: number;
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

/**
 * Evaluates all vendor bids for a procurement requirement using a hybrid robust outlier
 * model (MAD Modified Z-Score + catalog baseline anchor) and weighted lifecycle criteria.
 */
export function evaluateBidsWithEcoGuard(
  bids: Bid[],
  requirement: Requirement
): EcoGuardEvaluationReport {
  const catalogBaseline = Math.max(0, Number(requirement.categorySnapshot.unitCost) || 0);
  const targetWarranty = Math.max(
    1,
    Math.min(5, Math.round(Number(requirement.categorySnapshot.lifespanYears) || 5))
  );
  const warrantyScaleCap = Math.max(
    targetWarranty,
    Math.min(8, Math.round(Number(requirement.categorySnapshot.lifespanYears) || 5))
  );

  const activePool = bids.filter((b) => b.status !== 'Rejected');
  const scoringPool = activePool.length > 0 ? activePool : bids;
  const unitPrices = scoringPool.map((b) => Number(b.pricePerUnit) || 0).filter((p) => p > 0);
  const poolMedian = computeMedian(unitPrices);

  const methodUsed: 'hybrid_mad' | 'catalog_anchor' =
    unitPrices.length >= 3 ? 'hybrid_mad' : 'catalog_anchor';

  let referenceUnitPrice = poolMedian;
  if (methodUsed === 'hybrid_mad') {
    referenceUnitPrice = catalogBaseline > 0 ? 0.7 * poolMedian + 0.3 * catalogBaseline : poolMedian;
  } else if (catalogBaseline > 0) {
    referenceUnitPrice = catalogBaseline;
  }
  referenceUnitPrice = Math.max(1, referenceUnitPrice);

  const absDeviations = unitPrices.map((p) => Math.abs(p - poolMedian));
  const mad = unitPrices.length >= 3 ? computeMedian(absDeviations) : 0;
  // Minimum 12% dispersion floor prevents narrow bid clusters from triggering false alarms
  const robustScale = Math.max(1.4826 * mad, referenceUnitPrice * 0.12, 1);

  const qty = Math.max(1, Number(requirement.inputValues.quantity) || 1);
  const referenceTotalCost = referenceUnitPrice * qty;

  const evaluations: EcoGuardBidEvaluation[] = bids.map((bid) => {
    const unitPrice = Math.max(0, Number(bid.pricePerUnit) || 0);
    const totalAmount = Math.max(0, Number(bid.totalAmount) || unitPrice * qty);
    const warrantyYears = Math.max(0, Number(bid.warrantyYears) || 0);
    const deliveryDays = Math.max(1, Number(bid.deliveryTimelineDays) || 30);
    const rating = clamp(Number(bid.rating) || 4.0, 0, 5);

    const priceDeltaPct = ((unitPrice - referenceUnitPrice) / referenceUnitPrice) * 100;
    const modifiedZ = (unitPrice - referenceUnitPrice) / robustScale;

    // 1. Price anomaly classification
    let anomalyLevel: EcoGuardAnomalyLevel = 'normal';
    let anomalyHeadline: string | null = null;

    if (priceDeltaPct <= -25 || (modifiedZ <= -1.8 && priceDeltaPct <= -18)) {
      anomalyLevel = 'cheap_trap';
      anomalyHeadline = `Price Anomaly: ${Math.abs(Math.round(priceDeltaPct))}% below market norm`;
    } else if (priceDeltaPct >= 30 || (modifiedZ >= 2.0 && priceDeltaPct >= 22)) {
      anomalyLevel = 'high_markup';
      anomalyHeadline = `Above Market: +${Math.round(priceDeltaPct)}% above benchmark`;
    }

    // 2. Lifecycle cost fit (35 pts): accounts for warranty-gap replacement exposure
    const warrantyGapRatio = Math.max(0, targetWarranty - warrantyYears) / targetWarranty;
    const expectedExposureMultiplier = 1 + warrantyGapRatio * 0.55 + (bid.vendorVerified ? 0 : 0.12);
    const effectiveLifecycleCost = totalAmount * expectedExposureMultiplier;
    // Lower effective cost vs reference gets higher score, capped around 35
    const costRatio = referenceTotalCost > 0 ? effectiveLifecycleCost / referenceTotalCost : 1;
    const lifecycleValuePts = Math.round(clamp(35 * (1.45 - costRatio) / 0.65, 6, 35));

    // 3. Warranty protection (25 pts)
    const warrantyPts = Math.round(clamp(warrantyYears / warrantyScaleCap, 0, 1) * 25);

    // 4. Partner Trust & Rating (20 pts)
    const verifiedBonus = bid.vendorVerified ? 12 : 2;
    const ratingPts = (rating / 5) * 8;
    const trustRatingPts = Math.round(clamp(verifiedBonus + ratingPts, 0, 20));

    // 5. Delivery speed SLA (10 pts)
    const deliveryPts = Math.round(clamp(10 - Math.max(0, deliveryDays - 7) * 0.21, 2, 10));

    // 6. Price sanity check (10 pts)
    let priceSanityPts = 10;
    if (anomalyLevel === 'cheap_trap') {
      priceSanityPts = warrantyYears < targetWarranty ? 1 : 3;
    } else if (anomalyLevel === 'high_markup') {
      priceSanityPts = 4;
    } else if (priceDeltaPct < -18 || priceDeltaPct > 20) {
      priceSanityPts = 7;
    }

    const totalScore = Math.round(
      clamp(lifecycleValuePts + warrantyPts + trustRatingPts + deliveryPts + priceSanityPts, 0, 100)
    );

    const reasons: string[] = [];
    if (anomalyLevel === 'cheap_trap') {
      reasons.push(
        `${Math.abs(Math.round(priceDeltaPct))}% cheaper than market baseline (₹${Math.round(referenceUnitPrice).toLocaleString('en-IN')}/${requirement.categorySnapshot.unitLabel}); verify BIS/component build quality.`
      );
    } else if (anomalyLevel === 'high_markup') {
      reasons.push(
        `Priced ${Math.round(priceDeltaPct)}% above current market benchmark (₹${Math.round(referenceUnitPrice).toLocaleString('en-IN')}).`
      );
    } else {
      reasons.push(
        `Unit price sits within normal market range (${priceDeltaPct >= 0 ? '+' : ''}${Math.round(priceDeltaPct)}% vs. benchmark).`
      );
    }

    if (warrantyYears < targetWarranty) {
      reasons.push(
        `Short ${warrantyYears}-yr warranty leaves a ${targetWarranty - warrantyYears}-yr replacement gap vs. expected ${targetWarranty}-yr cycle.`
      );
    } else {
      reasons.push(`${warrantyYears}-yr warranty protects full operating cycle.`);
    }

    reasons.push(
      bid.vendorVerified
        ? `EcoSync Verified Partner (${rating.toFixed(1)} rating) · ${deliveryDays}-day delivery.`
        : `Unverified partner account (${rating.toFixed(1)} rating) · ${deliveryDays}-day delivery.`
    );

    let verdictLabel = 'Balanced Option';
    let verdictTone: EcoGuardTone = 'blue';
    if (anomalyLevel === 'cheap_trap') {
      verdictLabel = 'Price Anomaly';
      verdictTone = 'rose';
    } else if (anomalyLevel === 'high_markup') {
      verdictLabel = 'High Markup';
      verdictTone = 'amber';
    }

    return {
      bidId: bid.id,
      totalScore,
      isOptimalPick: false,
      verdictLabel,
      verdictTone,
      anomalyLevel,
      anomalyHeadline,
      priceDeltaPct: Math.round(priceDeltaPct),
      modifiedZScore: Number(modifiedZ.toFixed(2)),
      reasons,
      breakdown: {
        lifecycleValuePts,
        warrantyPts,
        trustRatingPts,
        deliveryPts,
        priceSanityPts,
      },
    };
  });

  // Identify top value pick among active normal bids
  const eligible = evaluations.filter((ev) => {
    const bid = bids.find((b) => b.id === ev.bidId);
    return bid && bid.status !== 'Rejected' && ev.anomalyLevel !== 'cheap_trap';
  });
  eligible.sort((a, b) => b.totalScore - a.totalScore);

  let bestBidId: string | null = null;
  if (eligible.length > 0 && eligible[0].totalScore >= 65) {
    bestBidId = eligible[0].bidId;
    eligible[0].isOptimalPick = true;
    eligible[0].verdictLabel = `Optimal ${targetWarranty}-Yr Value`;
    eligible[0].verdictTone = 'emerald';
  }

  const byBidId: Record<string, EcoGuardBidEvaluation> = {};
  for (const ev of evaluations) {
    byBidId[ev.bidId] = ev;
  }

  return {
    referenceUnitPrice: Math.round(referenceUnitPrice),
    poolMedianUnitPrice: Math.round(poolMedian),
    catalogBaselineUnitPrice: Math.round(catalogBaseline),
    methodUsed,
    bestBidId,
    byBidId,
  };
}

/**
 * Lightweight pre-submission sanity check inside VendorDashboard so suppliers understand
 * how buyers' EcoGuard scorer will interpret their price and warranty terms.
 */
export function previewVendorBidScore(
  pricePerUnit: number,
  warrantyYears: number,
  deliveryDays: number,
  isVerified: boolean,
  rating: number,
  requirement: Requirement
): VendorBidPrecheck {
  const syntheticBid: Bid = {
    id: 'preview',
    requirementId: requirement.id,
    vendorId: 'self',
    vendorName: 'Your Bid',
    vendorVerified: isVerified,
    pricePerUnit,
    totalAmount: pricePerUnit * Math.max(1, requirement.inputValues.quantity || 1),
    deliveryTimelineDays: deliveryDays,
    warrantyYears,
    rating,
    status: 'Pending',
    dateSubmitted: '',
  };

  const report = evaluateBidsWithEcoGuard([syntheticBid], requirement);
  const ev = report.byBidId['preview'];

  let message = 'Within catalog market range with solid warranty protection.';
  if (ev.anomalyLevel === 'cheap_trap') {
    message = `Over 25% below catalog baseline (₹${report.catalogBaselineUnitPrice.toLocaleString('en-IN')}): buyers will see an EcoGuard Price Anomaly notice.`;
  } else if (ev.anomalyLevel === 'high_markup') {
    message = `More than 30% above catalog baseline (₹${report.catalogBaselineUnitPrice.toLocaleString('en-IN')}): may rank below peer bids.`;
  } else if (warrantyYears < Math.min(5, requirement.categorySnapshot.lifespanYears)) {
    message = 'Consider extending warranty terms to boost your True-Value lifecycle score.';
  }

  return {
    priceDeltaPct: ev.priceDeltaPct,
    status: ev.anomalyLevel,
    message,
    estimatedScore: ev.totalScore,
  };
}
