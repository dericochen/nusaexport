import assert from 'node:assert/strict';
import { createSeedData } from '../src/lib/seed.ts';
import { buildOrderDigest, parseGoalIntent, runProcurementAgent } from '../src/lib/agent.ts';

const intent = parseGoalIntent('Siapkan 1.5 ton Arabika Gayo cupping >= 85 CIF Jerman');
assert.equal(intent.variety, 'Arabika');
assert.equal(intent.requestedKg, 1500);
assert.equal(intent.minCupping, 85);
assert.equal(intent.destinationCountry, 'DE');
assert.equal(intent.incoterms, 'CIF');
assert.equal(intent.regionHint, 'gayo');

const db = createSeedData();
const { run, stagedOrder } = await runProcurementAgent(db, 'Siapkan 1.5 ton Arabika Gayo cupping >= 85 CIF Jerman');

assert.ok(stagedOrder, 'Expected agent to stage a purchase order');
assert.equal(run.status, 'WAITING_APPROVAL');
assert.equal(stagedOrder.status, 'AWAITING_EXPORTER');
assert.equal(stagedOrder.allocatedKg, 1500);
assert.equal(stagedOrder.complianceStatus, 'COMPLIANT');
assert.equal(run.steps.length, 6);
assert.equal(run.steps[5].tool, 'stage_purchase_order');

const digest = buildOrderDigest({
  ...stagedOrder,
  exporterApprovedAt: '2026-12-24T00:00:00.000Z',
  processorApprovedAt: '2026-12-24T00:05:00.000Z',
});
assert.equal(digest.length, 64, 'SHA-256 digest must be 64 hex characters');

console.log('PASS: core intent parser, agent tool pipeline, HITL gate, and digest checks passed.');
