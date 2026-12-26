import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateBidsWithEcoGuard,
  previewVendorBidScore,
  runMonteCarloForecast,
} from '../src/utils/ml/index.ts';
import { initialBids, initialCategories, initialRequirements } from '../src/data/seedData.ts';
import { getDefaultInputs } from '../src/utils/savingsCalculator.ts';
import type { Bid, Category, Requirement } from '../src/types/ecosync.ts';

test('Monte Carlo forecast is deterministic across repeated runs and respects P10 <= P50 <= P90', () => {
  const led = initialCategories[0];
  const inputs = { ...getDefaultInputs(led), quantity: 500, runtimeHrs: 12, electricityRate: 9 };

  const run1 = runMonteCarloForecast(led, inputs, 5);
  const run2 = runMonteCarloForecast(led, inputs, 5);

  assert.equal(run1.scenarioCount, 1000);
  assert.equal(run1.series.length, 6); // Years 0..5
  assert.deepEqual(run1, run2);

  assert.ok(run1.conservativeNetSavings <= run1.expectedNetSavings);
  assert.ok(run1.expectedNetSavings <= run1.optimisticNetSavings);
  assert.ok(run1.fdBeatProbabilityPct >= 90 && run1.fdBeatProbabilityPct <= 100);
  assert.ok(run1.positiveSavingsProbabilityPct >= 95);

  for (const pt of run1.series) {
    assert.ok(pt.legacyBand[0] <= pt.legacyP50 && pt.legacyP50 <= pt.legacyBand[1]);
    assert.ok(pt.upgradeBand[0] <= pt.upgradeP50 && pt.upgradeP50 <= pt.upgradeBand[1]);
  }
});

test('Monte Carlo supports all 5 category archetypes cleanly', () => {
  for (const cat of initialCategories) {
    const inputs = getDefaultInputs(cat);
    const forecast = runMonteCarloForecast(cat as Category, inputs, 5);
    assert.equal(forecast.series.length, 6, `Expected 6 points for ${cat.archetype}`);
    assert.ok(
      Number.isFinite(forecast.expectedNetSavings),
      `Expected finite P50 net savings for ${cat.archetype}`
    );
    assert.ok(
      forecast.fdBeatProbabilityPct >= 0 && forecast.fdBeatProbabilityPct <= 100,
      `Expected bounded FD probability for ${cat.archetype}`
    );
  }
});

test('EcoGuard detects cheap trap Price Anomaly and ranks Verified Optimal Value #1 in Demo bids', () => {
  const req1 = initialRequirements[0] as Requirement;
  const r1Bids = initialBids.filter((b) => b.requirementId === req1.id) as Bid[];

  assert.equal(r1Bids.length, 3);
  const report = evaluateBidsWithEcoGuard(r1Bids, req1);

  assert.equal(report.methodUsed, 'hybrid_mad');
  assert.equal(report.bestBidId, 'b1');

  const greenVolt = report.byBidId['b1'];
  const briteLight = report.byBidId['b2'];
  const ecoBeam = report.byBidId['b3'];

  assert.equal(greenVolt.isOptimalPick, true);
  assert.equal(greenVolt.anomalyLevel, 'normal');
  assert.ok(greenVolt.totalScore >= 80);

  assert.equal(briteLight.anomalyLevel, 'cheap_trap');
  assert.equal(briteLight.verdictLabel, 'Price Anomaly');
  assert.ok(briteLight.totalScore < greenVolt.totalScore);
  assert.ok(briteLight.totalScore < ecoBeam.totalScore);
});

test('EcoGuard falls back safely to catalog anchor when N < 3 and flags high markup', () => {
  const req = initialRequirements[1]; // BLDC fans, unitCost = 2800
  const unitCost = req.categorySnapshot.unitCost;
  const singleHighBid: Bid = {
    id: 'b_high',
    requirementId: req.id,
    vendorId: 'v_test',
    vendorName: 'Overpriced Supplier',
    vendorVerified: false,
    pricePerUnit: Math.round(unitCost * 1.45),
    totalAmount: Math.round(unitCost * 1.45) * req.inputValues.quantity,
    deliveryTimelineDays: 30,
    warrantyYears: 2,
    rating: 4.0,
    status: 'Pending',
    dateSubmitted: '2026-07-04',
  };

  const report = evaluateBidsWithEcoGuard([singleHighBid], req);
  assert.equal(report.methodUsed, 'catalog_anchor');
  assert.equal(report.byBidId['b_high'].anomalyLevel, 'high_markup');

  const precheckTrap = previewVendorBidScore(
    Math.round(unitCost * 0.6),
    1,
    25,
    false,
    4.5,
    req
  );
  assert.equal(precheckTrap.status, 'cheap_trap');
});
