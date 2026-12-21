# Open Agentic Web Challenge — Devpost Submission (`VeriSwarm`)

- **Hackathon URL**: https://cognizant-agenticweb.devpost.com/
- **Deadline**: January 11, 2027, 16:00 UTC (`2027-01-12 00:00 GMT+8` 北京时间)
- **Prize Pool**: $10,000 Cash ($5,000 1st / $3,000 2nd / $2,000 3rd) + Mozilla Otari Credits
- **Project Name**: `VeriSwarm`
- **Tagline (<= 60 chars)**: `Browser trust firewall & replay guard for open agentic sites.`
- **Live Site URL**: `https://knight9lin.github.io/veriswarm-orchestrator/`
- **Published Manifest URL**: `https://knight9lin.github.io/veriswarm-orchestrator/agent-manifest.json`
- **GitHub Repo (MIT License)**: `https://github.com/knight9lin/veriswarm-orchestrator`
- **Built With Tags**: `javascript`, `open-agentic-web`, `agent-manifest`, `html5`, `css3`, `nodejs`, `security`, `llm`

---

## Devpost Story (Plain, Grounded Engineering Write-Up)

### Why I built VeriSwarm
The Open Agentic Web lets a visitor's browser load agent networks from any public site using plain HTTPS, CORS, and a portable `agent-manifest.json`. That open design solves lock-in, but it immediately raises a practical security question: what stops an untrusted peer site or a poisoned page result from tricking a visitor's local agent into leaking API keys, ignoring domain allowlists, running destructive commands, or burning through the visitor's BYOK budget in a retry loop?

VeriSwarm is a browser-native trust boundary and checkpoint replay debugger built specifically around the Open Agentic Web MVP 0.3 specification.

### What it does
1. **Conforming Open Agentic Website**: Publishes a machine-readable `agent-manifest.json`, resolved `veriswarm_firewall.network.json` (3 cooperating agents: `trust_auditor_front`, `policy_inspector_agent`, and `replay_patch_agent` with explicit `sly_data` upstream allow rules), `links.json`, and browser-local `site-actions.js`.
2. **Manifest & Peer-Policy Auditor (`engine/agenticAudit.js`)**: Checks published manifests for missing MVP §3.3 network fields, plain-HTTP URLs, unresolved `${...}` substitutions, hardcoded keys, and overly open `peer_policy` / wildcard `allowed_peers`.
3. **Deterministic Pre-Execution Policy Firewall (`engine/policyFirewall.js`)**: Inspects candidate tool calls in under 1 millisecond before execution — blocking prompt-injection overrides (`POL-INJ-01`), credential/secret DLP leaks (`POL-SEC-02`), destructive SQL (`POL-SQL-03`), piped shell execution (`POL-SH-04`), and non-allowlisted egress domains (`POL-NET-05`).
4. **Budget Circuit Breaker & Time-Travel Checkpoint Replay**: Halts runaway retry loops before they exceed the visitor's dollar cap, then lets developers patch the halted node and replay strictly from that checkpoint without re-paying for upstream steps.
5. **Browser BYOK Live LLM Mode**: Visitors can plug in their own OpenAI-compatible or Mozilla Otari endpoint and key (held only in browser memory, never sent to a third-party server) to test real LLM tool proposals through the firewall live.

### How it was built and verified
- Built with zero runtime dependencies (modular ES JavaScript, HTML5, CSS3) so the entire runtime runs directly inside any browser on static GitHub Pages hosting with CORS enabled.
- Verified with automated `node --test` unit tests (`tests/veriswarm.test.mjs`, 5/5 passing) covering prompt injection, secret exfiltration, SQL/shell blocking, budget circuit breaking, time-travel replay recovery, and Open Agentic Web `agent-manifest.json` conformance checks.
- Also ships with a standalone terminal verifier (`node cli.mjs --scenario promptInjectionExfil --replay`) for CI pipelines.
