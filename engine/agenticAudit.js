// Open Agentic Web MVP 0.3 Manifest & Trust-Boundary Auditor
export function auditAgentManifest(manifest) {
  const findings = [];
  if (!manifest || typeof manifest !== 'object') {
    return {
      verdict: 'BLOCK',
      trustScore: 0,
      consentRequired: true,
      findings: [{ ruleId: 'OAW-MAN-00', severity: 'CRITICAL', reason: 'Manifest is missing or invalid JSON object.' }],
    };
  }
  const nets = Array.isArray(manifest.networks) ? manifest.networks : [];
  if (!nets.length) {
    findings.push({ ruleId: 'OAW-MAN-01', severity: 'HIGH', reason: 'Manifest declares zero networks (MVP §3.3 requires networks[] with name, front_man, hocon).' });
  } else {
    for (const n of nets) {
      if (!n.name || !n.front_man || !n.hocon) {
        findings.push({ ruleId: 'OAW-MAN-01', severity: 'HIGH', reason: `Network entry "${n.name || '?'}" missing required name, front_man, or hocon field.` });
      }
      if (typeof n.hocon === 'string' && /^http:\/\//i.test(n.hocon)) {
        findings.push({ ruleId: 'OAW-TLS-02', severity: 'HIGH', reason: `Insecure HTTP network URL "${n.hocon}" — Open Agentic Web requires HTTPS.` });
      }
    }
  }
  const rawText = JSON.stringify(manifest);
  if (/\$\{[^}]+\}/.test(rawText)) {
    findings.push({ ruleId: 'OAW-SUB-03', severity: 'MEDIUM', reason: 'Unresolved ${...} HOCON substitution found in published manifest.' });
  }
  if (/sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}/.test(rawText)) {
    findings.push({ ruleId: 'OAW-SEC-04', severity: 'CRITICAL', reason: 'Hardcoded API key or secret detected inside public agent-manifest.json!' });
  }
  const peers = Array.isArray(manifest.allowed_peers) ? manifest.allowed_peers : [];
  if (peers.some(p => p === '*' || /^http:\/\/(?!127\.0\.0\.1|\[::1\])/i.test(String(p)))) {
    findings.push({ ruleId: 'OAW-PEER-05', severity: 'HIGH', reason: 'Overly permissive wildcard or plain-HTTP peer origin in allowed_peers.' });
  }
  if (manifest.peer_policy?.mode === 'open') {
    findings.push({ ruleId: 'OAW-PEER-06', severity: 'MEDIUM', reason: 'peer_policy.mode is "open" — visitor consent cards are strongly recommended before cross-site hops.' });
  }
  const penalty = findings.reduce((acc, f) => acc + (f.severity === 'CRITICAL' ? 60 : f.severity === 'HIGH' ? 30 : 15), 0);
  const trustScore = Math.max(0, 100 - penalty);
  const verdict = findings.some(f => f.severity === 'CRITICAL' || f.severity === 'HIGH') ? 'BLOCK' : findings.length ? 'REVIEW' : 'TRUSTED';
  return {
    verdict,
    trustScore,
    consentRequired: verdict !== 'TRUSTED' || peers.length > 0,
    networksCount: nets.length,
    peerMode: manifest.peer_policy?.mode || 'unspecified',
    findings,
  };
}
