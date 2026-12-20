# VeriSwarm — Deterministic Multi-Agent Policy Firewall & Time-Travel Replay Orchestrator

**Built for [Zyrelyx Global AI Hackathon 2026](https://zyrelyx-global-ai-hackathon.devpost.com/)**  
**Live Demo:** https://knight9lin.github.io/veriswarm-orchestrator/

## Why Multi-Agent Systems Fail in Production
Most multi-agent demos fail the moment they touch real tools:
1. **Indirect Prompt Injection**: A Research Agent fetches untrusted web/markdown content that hijacks a downstream Executor Agent into exfiltrating `.env` secrets or API keys.
2. **Destructive Side Effects**: A Coder Agent emits `DROP TABLE` or `rm -rf` with zero deterministic pre-execution checks.
3. **Runaway Token/Retry Loops**: A flaky API causes an autonomous agent to burn through $20+ in minutes without a hard budget circuit breaker.
4. **Non-Reproducible Debugging**: When node #3 fails, developers have to restart the entire expensive multi-agent swarm from scratch.

## How VeriSwarm Solves It
- **Sub-Millisecond Deterministic Policy Firewall (`engine/policyFirewall.js`)**: Inspects every outbound tool call (`http.get`, `http.post`, `sql.execute`, `shell.run`) against DLP secret detectors (`AKIA...`, `sk-...`, `.env`), SQL DDL/DML guards, prompt-injection patterns, dangerous shell pipes, and an explicit egress domain allowlist — returning structured `ALLOW / DENY / ESCALATE` verdicts and rule IDs.
- **Checkpoint DAG Orchestrator & Budget Circuit Breaker (`engine/orchestrator.js`)**: Executes multi-agent DAGs (`Planner → Researcher/Coder → Executor → Verifier`) with per-node cost/token accounting and hard pre-execution budget caps.
- **Time-Travel Replay**: Fork directly from any intercepted checkpoint, inject a sanitized tool call or guardrail patch, and replay only downstream nodes — cutting recovery cost by up to 94%.
- **Optional Live BYOK LLM Mode (`engine/liveAdapter.js`)**: Point VeriSwarm at any OpenAI-compatible API endpoint directly from the browser to test live model tool proposals through the exact same firewall.

## Run Automated Tests
```bash
node --test tests/veriswarm.test.mjs
```
