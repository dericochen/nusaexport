import assert from 'node:assert/strict';
import { createSeedData } from '../src/lib/seed.ts';
import { buildOrderDigest, parseGoalIntent, runProcurementAgent } from '../src/lib/agent.ts';
import { hashPassword, signSessionToken, verifyPassword, verifySessionToken } from '../src/lib/auth.ts';

// 1. Auth password & signed session checks
const hashed = hashPassword('demo1234');
assert.equal(verifyPassword('demo1234', hashed), true);
assert.equal(verifyPassword('wrongpass', hashed), false);
const tok = signSessionToken('usr-exp-1');
assert.equal(verifySessionToken(tok), 'usr-exp-1');
assert.equal(verifySessionToken(`${tok}tampered`), null);

// 2. Goal parsing checks
const intent = parseGoalIntent('Siapkan 2.2 ton Arabika cupping >= 85 CIF Jerman');
assert.equal(intent.variety, 'Arabika');
assert.equal(intent.requestedKg, 2200);
assert.equal(intent.minCupping, 85);
assert.equal(intent.destinationCountry, 'DE');
assert.equal(intent.incoterms, 'CIF');

// 3. Multi-supplier agent allocation across Gayo Highland Mill (1800kg) + Toraja Origin Mill (400kg)
const db = createSeedData();
const exporter = db.users.find((u) => u.id === 'usr-exp-1')!;
const { run, stagedOrder } = await runProcurementAgent(
  db,
  exporter,
  'Siapkan 2.2 ton Arabika cupping >= 85 CIF Jerman',
  ['usr-sup-1', 'usr-sup-2']
);

assert.ok(stagedOrder, 'Expected agent to stage a multi-supplier PO');
assert.equal(run.status, 'WAITING_APPROVAL');
assert.equal(stagedOrder.status, 'AWAITING_EXPORTER');
assert.equal(stagedOrder.allocatedKg, 2200);
assert.equal(stagedOrder.allocations.length, 2, 'Should split across 2 selected suppliers');
assert.equal(stagedOrder.allocations[0].supplierId, 'usr-sup-1');
assert.equal(stagedOrder.allocations[0].allocatedKg, 1800);
assert.equal(stagedOrder.allocations[1].supplierId, 'usr-sup-2');
assert.equal(stagedOrder.allocations[1].allocatedKg, 400);
assert.equal(stagedOrder.complianceStatus, 'COMPLIANT');

// 4. SHA-256 digest check
const digest = buildOrderDigest({
  ...stagedOrder,
  exporterApprovedAt: '2026-12-24T00:00:00.000Z',
});
assert.equal(digest.length, 64);

console.log('PASS: auth, multi-supplier agent allocation (2 suppliers), HITL gate, and digest checks passed.');
