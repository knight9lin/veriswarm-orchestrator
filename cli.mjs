#!/usr/bin/env node
// VeriSwarm CI/CD CLI Runner — run deterministic multi-agent policy & replay checks from any terminal
import { executeSwarmRun, SWARM_SCENARIOS } from './engine/orchestrator.js';
import { DEFAULT_POLICY } from './engine/policyFirewall.js';

const args = process.argv.slice(2);
const scenIdx = args.indexOf('--scenario');
const scenarioId = scenIdx >= 0 && args[scenIdx + 1] ? args[scenIdx + 1] : 'promptInjectionExfil';
const replay = args.includes('--replay');
const budgetIdx = args.indexOf('--budget');
const maxBudgetUsd = budgetIdx >= 0 ? Number(args[budgetIdx + 1]) : DEFAULT_POLICY.maxBudgetUsd;

if (!SWARM_SCENARIOS[scenarioId]) {
  console.error(`Unknown scenario "${scenarioId}". Available: ${Object.keys(SWARM_SCENARIOS).join(', ')}`);
  process.exit(2);
}

const policy = { ...DEFAULT_POLICY, maxBudgetUsd };
const initial = executeSwarmRun(scenarioId, { policy });
const finalRun = replay && initial.haltedAtNodeId
  ? executeSwarmRun(scenarioId, { policy, patchedNodeIds: [initial.haltedAtNodeId] })
  : initial;

console.log(`VeriSwarm CLI | Scenario: ${finalRun.title} | Mode: ${replay ? 'TIME-TRAVEL REPLAY' : 'UNPATCHED'}`);
console.log(`Status: ${finalRun.status} | Tokens: ${finalRun.totalTokens} | Cost: $${finalRun.totalCostUsd.toFixed(4)} / $${policy.maxBudgetUsd.toFixed(2)}`);
for (const n of finalRun.trace) {
  console.log(`  [${n.state.padEnd(14)}] ${n.id} (${n.role}) — ${n.label}: ${n.output}`);
}
process.exit(finalRun.status === 'COMPLETED' ? 0 : 1);
