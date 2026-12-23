---
layout: ../../layouts/Docs.astro
title: Comparison
description: How CloakPipe compares with Microsoft's Agent Governance Toolkit, Pipelock, AI gateways such as Prune, DeepInspect, LiteLLM and agentgateway, and observability tools. Dated, sourced, and clear about what is planned.
---

# Comparison

People ask how CloakPipe relates to two other open-source projects, Microsoft's **Agent Governance Toolkit** and **Pipelock**, and to agent observability tools. They overlap in places but sit at different points and make different trade-offs. This page states what each does, as of October 2026. A second section, added in December 2026, covers [gateways and control planes](#gateways-and-control-planes): Prune, DeepInspect, Runlayer, Agent Control, LiteLLM, agentgateway and AWS AgentCore Policy.

**How we wrote this.** Everything said here about the other projects comes from their own public README files, read on 27 October 2026 and linked under [Sources](#sources). We have not benchmarked or audited them, and we do not say what they lack, only what their docs say they do. Projects move fast: check their docs for the current state, and if we got something wrong, [open an issue](https://github.com/rohansx/cloakpipe/issues) and we will fix it.

## In one paragraph each

**CloakPipe** is, in v0.16.0, a narrow, self-hosted gate for MCP tool calls. It runs as a separate process between an agent host and its MCP servers (stdio or HTTP, one or several), checks each `tools/call` against a manifest (closed tool and argument lists, value rules, arguments bound to an orchestrator-supplied task context), an optional Cedar policy and signed approval receipts, tracks side effects, and writes a signed decision ledger that an auditor verifies offline. One Rust binary, MIT. The same binary has an OpenAI- and Anthropic-compatible LLM proxy that today only swaps personal data for reversible tokens. The plan is to widen both into an open-source control plane for AI agents, with keys, budgets and the same contracts on model calls; none of that is built, and the [roadmap](/docs/roadmap) gives the release for each part.

**Agent Governance Toolkit (AGT)**, from Microsoft, describes itself as "Policy enforcement, identity, sandboxing, and SRE for autonomous AI agents". It is a family of SDKs (Python, TypeScript, .NET, Rust, Go) with adapters for many agent frameworks; its quick start wraps a tool function in process with `govern(my_tool, policy="policy.yaml")`. Its README lists an MCP Security Gateway, identity, execution sandboxing, SRE tooling and compliance mappings. It is MIT-licensed and marked "Public Preview".

**Pipelock** describes itself as an "Open-source AI agent firewall for Verifiable Egress Control". It is a Go binary that sits between agents and the network and, per its README, inspects "HTTP, WebSocket, MCP, and A2A traffic" for "secret exfiltration, prompt injection, SSRF, tool poisoning, and risky tool-call chains", wraps MCP servers over stdio and Streamable HTTP, offers process containment, and emits signed action receipts. Its core is Apache-2.0, with Pro and Enterprise features under the Elastic License 2.0.

## At a glance

| | CloakPipe | Agent Governance Toolkit | Pipelock |
|---|---|---|---|
| **Scope** | tool calls to MCP servers | policy, identity, sandboxing, SRE and compliance across an agent system | network egress and MCP/A2A traffic of an agent |
| **Where it runs** | a separate process in front of your MCP servers, stdio or HTTP | in the agent's process, as SDK middleware or framework adapters; the README notes that "the policy engine and agents share the same process boundary" | a separate proxy / MCP wrapper in front of the network and MCP servers |
| **What decides a call** | per-tool argument contracts, task-context binding, Cedar policy, signed approval receipts | YAML policy rules (the README's diagram also names OPA and Cedar), with `allow`, `deny` and `require_approval` actions | built-in and configured scanners: DLP patterns, injection patterns, URL and SSRF checks, 30 built-in tool-policy rules, tool-chain patterns |
| **Human approval** | signed receipt bound to the exact call's fingerprint, with a `ttl`; <span class="badge oss">v0.14</span> requests can go to an approval broker over an open protocol, with receipts verified locally | `require_approval` with `approvers` in policy | lists human-in-the-loop modes, and an `ask` action for response findings |
| **Evidence** | per-entry Ed25519-signed, hash-chained decision ledger; epochs anchored with RFC 3161 and Sigstore Rekor; offline `cloakpipe verify` of a tar pack | "tamper-evident" decision records; an Audit and Compliance spec covering "Merkle audit" | Ed25519-signed action receipts; a hash-chained flight recorder with signed checkpoints; receipt checkpoints anchored to a local backend or Rekor |
| **Packaging** | one Rust binary (crates.io), container image | Python, npm, NuGet, crates.io and Go packages; a Claude Code plugin | one Go binary, container image, Helm chart |
| **Licence** | MIT | MIT | Apache-2.0 core; ELv2 for Pro and Enterprise features |
| **Status (Dec 2026)** | v0.16.0 released 23 Dec 2026; most features on these docs are new in <span class="badge oss">v0.12</span>, <span class="badge oss">v0.13</span>, <span class="badge oss">v0.14</span>, <span class="badge oss">v0.15</span> or <span class="badge next">v0.16</span> | v4.1.0, "Public Preview" | v3.7.1 |

## Where they differ

**Breadth.** CloakPipe does much less than either project. AGT covers identity, sandboxing, SRE and compliance mappings across an agent system, and its README lists adapters for over a dozen frameworks. Pipelock covers network egress, content scanning for secrets and injection, MCP and A2A, process containment and a kill switch. CloakPipe only decides tool calls to MCP servers: in v0.12.0 over stdio, one server per gate, and in the next release also over Streamable HTTP and with several servers per gate <span class="badge oss">v0.13</span>.

**Where the check runs.** AGT's README says its policy engine runs in the agent's process and recommends running each agent in its own container for OS-level isolation. CloakPipe and Pipelock run as separate processes the agent's traffic passes through. An in-process SDK can see richer context, such as the framework's own objects; a separate process cannot be switched off from inside the agent's process, but sees only what crosses the wire, and only if the agent's traffic is routed through it.

**What a decision is based on.** Pipelock's README centres on scanning content (patterns for secrets and injections, URL checks, tool-chain patterns) and on learned behaviour (its "learn-and-lock" contracts). CloakPipe centres on rules you write per tool and per argument: each argument is declared, typed and bounded, and values such as the recipient of an email can be bound to the task the orchestrator assigned (`one_of_context`), so "email the customer on this ticket" is enforceable even when the email address itself looks harmless. Content scanning and contract checking catch different failures and can be layered.

**Side effects.** CloakPipe tracks side-effecting calls as operations with states (`in_flight`, `done`, `failed`, `unknown`), replays a completed call instead of running it twice, and refuses to retry a call whose outcome is unknown until an operator reconciles it. See [MCP tool gate](/docs/mcp-gate#side-effects-and-reconciliation).

**Evidence.** All three keep signed, tamper-evident records. CloakPipe signs every decision entry, seals entries into numbered epochs that are anchored with both an RFC 3161 timestamp authority and Sigstore Rekor, and verifies a whole pack offline, reporting gaps between epochs. Pipelock's README describes Rekor anchoring of receipt checkpoints, and says that "operator-independent verification against that anchor is still being proven end to end". Read each project's evidence docs for the exact guarantees.

## Gateways and control planes

Added in December 2026, when CloakPipe's direction widened from the MCP gate to both tool calls and model calls. These products overlap with that direction more than with the gate alone.

**How we wrote this section.** We have not tested any of these seven products hands-on. Each row rests on the product's own public pages and on research done for CloakPipe in December 2026; where no public page is linked under [Sources](#sources), the row rests on that research alone. We say what each product is and what it does well, not what it lacks. Prices and licence terms change: check the vendor's own pages, and [open an issue](https://github.com/rohansx/cloakpipe/issues) if a row is wrong.

| Product | What it is | Licence and delivery | What it does well | Where CloakPipe differs |
|---|---|---|---|---|
| **Prune** | A managed LLM gateway: caching, routing, a key vault, spend caps and signed receipts | Closed source, run by the vendor as a service; free to $149 a month | One service to sign up for, with nothing to run. Caching and routing cut model cost, which CloakPipe leaves out on purpose | Keys and prompts stay on your own machines, and tool calls are governed too. Today that means the MCP gate. <span class="badge building">Planned · v0.17</span> a key vault. <span class="badge building">Planned · v0.18</span> spend caps on model calls |
| **DeepInspect** | A unified AI gateway: data-loss prevention, tool rules, an MCP gateway, cost limits and signed audit | Closed source; run by the vendor or on your own machines | Broad coverage of model and tool traffic in one product, with a self-run option | Open code you can read and audit. Arguments bound to the task, approvals bound to the exact call, and side-effect control ship today. <span class="badge building">Planned · v0.18</span> cost limits on model calls |
| **Runlayer** | An enterprise MCP platform: gateway, threat detection, discovery and a catalog | Closed source; sold through a sales team | Discovery and a catalog of MCP servers across a company, with a vendor behind the rollout | No sales cycle, and decisions made by declared rules in place of detection. <span class="badge building">Planned · v0.17</span> MCP discovery. <span class="badge building">Planned · v0.19</span> a server registry |
| **Agent Control** | A control plane from Galileo, now part of Cisco: a decorator in agent code asks a server to check each step, with pattern, list, JSON, SQL and model-based evaluators | Apache-2.0; a Python server with Postgres | Open source, and it reaches any step in agent code, including tools that never cross a wire. Its site uses the same category phrase CloakPipe does, "The Open-Source Control Plane for AI Agents" | A gate in a separate process that a compromised agent cannot skip, with approvals and a signed ledger, ships today. <span class="badge building">Planned · v0.17</span> a key vault. <span class="badge building">Planned · v0.18</span> model budgets and the same in-agent option, a Python SDK |
| **LiteLLM** | The most used open LLM gateway, with an MCP gateway | MIT core; single sign-on and audit logs are in the paid tier | Wide adoption, and an LLM gateway that works today. CloakPipe's LLM proxy does not apply policy yet | No security feature is paid, the binary is small and written in Rust, and evidence is signed. <span class="badge building">Planned · v0.17</span> gate keys. <span class="badge building">Planned · v0.19</span> single sign-on |
| **agentgateway** | A Linux Foundation data plane for LLM, MCP and agent-to-agent traffic | Apache-2.0; budgets are in the vendor's paid edition | An open, foundation-governed data plane that also carries agent-to-agent traffic, which CloakPipe does not | Approvals, side-effect control and a signed ledger ship today. <span class="badge building">Planned · v0.20</span> a decision API, so agentgateway keeps the data path and asks CloakPipe for the decision |
| **AWS AgentCore Policy** | Tool-call policy bundled by a cloud provider | Part of AWS; works only inside AWS | Nothing extra to adopt for a team that already runs its agents in AWS | Portable: the same gate runs on a laptop, in your own data centre or in any cloud |

As far as the December 2026 research found, three capabilities are hard to find elsewhere: arguments bound to the task, approvals bound to the exact call, and reconcile-before-retry for side effects. All three ship in v0.16.0. We have not verified their absence in each product ourselves.

Where the comparison favours them today: Prune, DeepInspect, LiteLLM and agentgateway are LLM gateways now, and CloakPipe's LLM proxy applies no policy yet. Budgets in tokens or dollars, a key vault and policy on the LLM proxy are planned, not built. If you need those now, use one of these products; the planned decision API is meant to let a gateway you already run ask CloakPipe for tool-call decisions.

## Observability tools

Tracing and observability platforms for LLM applications record what an agent did (prompts, tool calls, latencies, costs) and help you debug and evaluate it. They are a different job from a gate: a trace is written after the call happens, while the gate decides before it happens and refuses calls that break the rules. Many teams will want both. If an observability product you use also offers inline blocking, compare it on the points in the table above.

## Choosing

- If you want one toolkit for identity, policy, sandboxing and SRE across many frameworks, and in-process enforcement suits you, read the Agent Governance Toolkit docs.
- If your main risk is an agent leaking secrets or being steered through the network, and you want content scanning and containment, read the Pipelock docs.
- If you need an LLM gateway with spend caps and a key vault today, read the docs of the gateways above: CloakPipe's are planned.
- If you want a small, separate gate that checks every MCP tool call against per-argument rules tied to the task, asks a human for exact calls, refuses unsafe retries, and leaves anchored evidence an auditor can verify offline, that is CloakPipe. Start with the [quick start](/docs/quickstart).

They work at different points, so combining them is possible. We have not tested specific combinations.

## Sources

Read on 27 October 2026:

- Agent Governance Toolkit: [https://github.com/microsoft/agent-governance-toolkit](https://github.com/microsoft/agent-governance-toolkit) (README, latest release v4.1.0), its [documentation site](https://microsoft.github.io/agent-governance-toolkit/) and its [MCP Security Gateway specification](https://github.com/microsoft/agent-governance-toolkit/blob/main/docs/specs/MCP-SECURITY-GATEWAY-1.0.md).
- Pipelock: [https://github.com/pipelab-org/pipelock](https://github.com/pipelab-org/pipelock) (README, latest release v3.7.1; formerly `luckyPipewrench/pipelock`) and its [comparison hub](https://pipelab.org/compare/).
- CloakPipe: [rohansx/cloakpipe](https://github.com/rohansx/cloakpipe) and these docs.

For the gateways and control planes section: research done for CloakPipe in December 2026, and the public pages below. None of these products was tested hands-on.

- Prune: [https://www.withprune.com](https://www.withprune.com), read on 22 December 2026.
- DeepInspect: [https://www.deepinspect.ai](https://www.deepinspect.ai), its [tool governance](https://www.deepinspect.ai/tool-governance) and [MCP gateway](https://www.deepinspect.ai/mcp-gateway) pages, read on 22 December 2026.
- Agent Control: [https://agentcontrol.dev](https://agentcontrol.dev). The row rests on the December 2026 research; the link is its public site.
- Runlayer, LiteLLM, agentgateway and AWS AgentCore Policy: the December 2026 research only. No page of theirs was re-opened for this section, so treat those rows as the least certain.
