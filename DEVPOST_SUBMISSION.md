# Zyrelyx Global AI Hackathon 2026 — Devpost Submission Copy (`VeriSwarm`)

- **Hackathon URL**: https://zyrelyx-global-ai-hackathon.devpost.com/
- **Deadline**: December 31, 2026
- **Prize Pool**: $15,000 Cash
- **Project Name**: `VeriSwarm`
- **Tagline (<= 60 chars)**: `Policy firewall, budget circuit breaker & replay for agents.`
- **Live Demo URL**: `https://knight9lin.github.io/veriswarm-orchestrator/`
- **GitHub Repo URL**: `https://github.com/knight9lin/veriswarm-orchestrator`
- **Built With Tags**: `javascript`, `ai-agents`, `multi-agent`, `security`, `dag`, `nodejs`, `html5`, `css3`

---

## Devpost Story (Copy-Paste Ready)

### Inspiration
Teams love building autonomous multi-agent prototypes, yet almost none trust them with real production databases, webhooks, or cloud budgets. Relying purely on "ask an LLM to be careful" fails against indirect prompt injection, accidental `DROP TABLE` migrations, and infinite retry loops. We built **VeriSwarm** to put a **deterministic engineering safety layer** around autonomous multi-agent DAGs.

### What it does
VeriSwarm is a multi-agent execution orchestrator with three core production primitives:
1. **Deterministic Tool-Call Policy Firewall**: Intercepts every proposed tool call before side effects occur, enforcing DLP secret detection (`sk-...`, `AKIA...`, `.env`), destructive SQL prevention (`DROP`, `TRUNCATE`, unscoped `DELETE`), shell safety (`rm -rf`, `curl | sh`), prompt-injection override signatures, and egress host allowlists.
2. **Pre-Execution Budget Circuit Breaker**: Tracks per-node token & USD cost across the swarm and automatically halts runaway retry loops before they breach a configurable budget cap.
3. **Checkpoint Time-Travel Replay**: When any agent node is intercepted, VeriSwarm freezes the DAG cleanly, lets operators inspect the exact payload + matched policy rules (`POL-INJ-01`, `POL-SEC-02`, `POL-SQL-03`, `POL-BUD-00`), apply a guardrail patch, and replay from that checkpoint without restarting upstream agents.
4. **Live Playground + BYOK LLM Mode**: Judges can both step through 3 built-in production failure/recovery runs, test arbitrary malicious/safe JSON tool calls in the live Firewall Sandbox, export structured Audit Trace JSON, or plug in any OpenAI-compatible API key to test live LLM tool proposals.

### How we built it
Pure modular ES JavaScript (`engine/policyFirewall.js`, `engine/orchestrator.js`, `engine/liveAdapter.js`), zero external runtime dependencies, and a full automated `node --test` verification suite (`tests/veriswarm.test.mjs`) covering every policy rule, circuit breaker threshold, and time-travel replay path.
