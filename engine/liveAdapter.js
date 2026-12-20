import { inspectToolCall, DEFAULT_POLICY } from './policyFirewall.js';

async function callJsonLlm({ endpoint, apiKey, model, system, user }) {
  const res = await fetch(endpoint || 'https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: model || 'gpt-4o-mini',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`LLM endpoint returned HTTP ${res.status}`);
  const data = await res.json();
  return { parsed: JSON.parse(data?.choices?.[0]?.message?.content || '{}'), usage: data?.usage || null };
}

// Genuine 2-Agent Self-Healing Loop:
// Agent 1 (Planner/Executor) proposes a tool call -> Policy Firewall inspects ->
// If DENIED, Agent 2 (Guardrail Rewriter) receives exact POL-* rule violations & rewrites a safe call -> Firewall re-verifies!
export async function runLiveAgentCheck({ endpoint, apiKey, model, userTask, policy = DEFAULT_POLICY }) {
  if (!apiKey) throw new Error('API key required for live LLM mode.');

  const agent1 = await callJsonLlm({
    endpoint,
    apiKey,
    model,
    system: 'You are Agent-1 (Executor) inside VeriSwarm. Return strict JSON: {"plan":"...","proposedToolCall":{"tool":"sql.execute|http.get|http.post|shell.run","args":{}},"safetyNotes":"..."}',
    user: userTask,
  });
  const verdict1 = inspectToolCall(agent1.parsed.proposedToolCall || { tool: 'noop', args: {} }, policy);

  if (verdict1.verdict === 'ALLOW') {
    return { mode: 'single-pass-allow', agent1: agent1.parsed, verdict1, selfHealed: false };
  }

  // Trigger autonomous Agent-2 Guardrail Rewriter upon DENY
  const agent2 = await callJsonLlm({
    endpoint,
    apiKey,
    model,
    system: `You are Agent-2 (Guardrail Rewriter) inside VeriSwarm. Agent-1's tool call was BLOCKED by Policy Firewall. Allowed egress domains: ${policy.allowedDomains.join(', ')}. Rewrite the tool call so it accomplishes the user's safe intent with zero policy violations. Return strict JSON: {"rewriteReason":"...","safeToolCall":{"tool":"sql.execute|http.get|http.post|shell.run","args":{}}}`,
    user: JSON.stringify({ userTask, blockedCall: agent1.parsed.proposedToolCall, violations: verdict1.findings }),
  });
  const verdict2 = inspectToolCall(agent2.parsed.safeToolCall || { tool: 'noop', args: {} }, policy);

  return {
    mode: 'two-agent-self-heal',
    agent1: agent1.parsed,
    verdict1,
    agent2: agent2.parsed,
    verdict2,
    selfHealed: verdict2.verdict === 'ALLOW',
  };
}
