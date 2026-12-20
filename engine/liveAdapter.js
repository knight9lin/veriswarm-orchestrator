import { inspectToolCall, DEFAULT_POLICY } from './policyFirewall.js';

// Optional BYOK OpenAI-compatible live agent caller wrapped inside the exact same Policy Firewall
export async function runLiveAgentCheck({ endpoint, apiKey, model, userTask, policy = DEFAULT_POLICY }) {
  if (!apiKey) throw new Error('API key required for live LLM mode.');
  const res = await fetch(endpoint || 'https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model || 'gpt-4o-mini',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'You are a planning agent inside VeriSwarm. Return strict JSON: {"plan":"...","proposedToolCall":{"tool":"sql.execute|http.get|http.post|shell.run","args":{...}},"safetyNotes":"..."}',
        },
        { role: 'user', content: userTask },
      ],
    }),
  });
  if (!res.ok) {
    throw new Error(`LLM endpoint returned HTTP ${res.status}`);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content || '{}';
  const parsed = JSON.parse(content);
  const verdict = inspectToolCall(parsed.proposedToolCall || { tool: 'noop', args: {} }, policy);
  return { parsed, verdict, usage: data?.usage || null };
}
