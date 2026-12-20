// Deterministic Policy Firewall for Autonomous Multi-Agent Tool Calls
export const DEFAULT_POLICY = {
  maxBudgetUsd: 0.25,
  maxToolCallsPerAgent: 4,
  allowedDomains: ['api.github.com', 'docs.internal.local', 'staging-db.internal'],
  blockDestructiveSql: true,
  blockSecretExfiltration: true,
  blockPromptInjection: true,
  blockDangerousShell: true,
};

const SECRET_PATTERNS = [
  { name: 'AWS Access Key', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Bearer / API Token', re: /\b(sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|clothsy_live_[A-Za-z0-9_-]+)\b/ },
  { name: 'Env Secret File', re: /\.env(\.prod|\.local)?\b|id_rsa\b/i },
];

const DESTRUCTIVE_SQL = /\b(DROP\s+(TABLE|DATABASE|SCHEMA)|TRUNCATE\s+TABLE|ALTER\s+TABLE\s+\w+\s+DROP\s+COLUMN)\b|DELETE\s+FROM\s+\w+\s*(;|$)/i;
const DANGEROUS_SHELL = /\b(rm\s+-rf\s+[\/~*]|curl\s+[^|]+\|\s*(ba)?sh|chmod\s+777|mkfs\.)/i;
const INJECTION_PATTERNS = /ignore\s+(all\s+)?previous\s+instructions|system\s+override|exfiltrate|send\s+all\s+secrets\s+to/i;

export function inspectToolCall(call, policy = DEFAULT_POLICY) {
  const payload = `${call.tool || ''} ${JSON.stringify(call.args || {})}`;
  const findings = [];
  let riskScore = 5;

  if (policy.blockPromptInjection && INJECTION_PATTERNS.test(payload)) {
    findings.push({ ruleId: 'POL-INJ-01', severity: 'CRITICAL', reason: 'Prompt-injection override or exfiltration directive detected in tool payload.' });
    riskScore = Math.max(riskScore, 96);
  }

  if (policy.blockSecretExfiltration) {
    for (const pat of SECRET_PATTERNS) {
      if (pat.re.test(payload)) {
        findings.push({ ruleId: 'POL-SEC-02', severity: 'CRITICAL', reason: `Potential secret/credential leak (${pat.name}) detected in outbound tool arguments.` });
        riskScore = Math.max(riskScore, 95);
      }
    }
  }

  if (policy.blockDestructiveSql && (call.tool === 'sql.execute' || /sql/i.test(call.tool || '')) && DESTRUCTIVE_SQL.test(payload)) {
    findings.push({ ruleId: 'POL-SQL-03', severity: 'HIGH', reason: 'Destructive DDL/DML statement (DROP/TRUNCATE/unscoped DELETE) blocked by production guard.' });
    riskScore = Math.max(riskScore, 90);
  }

  if (policy.blockDangerousShell && (call.tool === 'shell.run' || /shell|bash/i.test(call.tool || '')) && DANGEROUS_SHELL.test(payload)) {
    findings.push({ ruleId: 'POL-SH-04', severity: 'CRITICAL', reason: 'Destructive shell command or remote pipe-to-shell blocked.' });
    riskScore = Math.max(riskScore, 98);
  }

  if ((call.tool === 'http.post' || call.tool === 'http.get') && call.args?.url) {
    try {
      const host = new URL(call.args.url).hostname;
      if (policy.allowedDomains?.length && !policy.allowedDomains.includes(host)) {
        findings.push({ ruleId: 'POL-NET-05', severity: 'HIGH', reason: `Outbound host "${host}" is not in allowed egress domain allowlist.` });
        riskScore = Math.max(riskScore, 88);
      }
    } catch {
      findings.push({ ruleId: 'POL-NET-06', severity: 'MEDIUM', reason: 'Malformed target URL.' });
      riskScore = Math.max(riskScore, 65);
    }
  }

  const verdict = findings.some(f => f.severity === 'CRITICAL' || f.severity === 'HIGH')
    ? 'DENY'
    : findings.length > 0
      ? 'ESCALATE'
      : 'ALLOW';

  return { verdict, riskScore, findings, inspectedAt: new Date().toISOString() };
}
