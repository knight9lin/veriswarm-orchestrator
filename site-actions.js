import { inspectToolCall, DEFAULT_POLICY } from './engine/policyFirewall.js';
import { auditAgentManifest } from './engine/agenticAudit.js';
import { executeSwarmRun } from './engine/orchestrator.js';

export const siteActions = {
  inspect_tool_call(input) {
    return inspectToolCall(input, DEFAULT_POLICY);
  },
  audit_peer_manifest(manifestObj) {
    return auditAgentManifest(manifestObj);
  },
  run_checkpoint_replay({ scenarioId = 'promptInjectionExfil', patchedNodeIds = [] } = {}) {
    return executeSwarmRun(scenarioId, { policy: DEFAULT_POLICY, patchedNodeIds });
  },
};
