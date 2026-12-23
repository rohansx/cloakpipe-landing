---
layout: ../../layouts/Docs.astro
title: Roadmap
description: What is planned for CloakPipe after v0.16.0, the release each feature is proposed for, and the condition that has to be met before each phase starts. These are plans and they may change.
---

# Roadmap

**These are plans, not features.** Nothing planned on this page is in v0.16.0, the latest release. Release numbers and dates are proposals and may change, and a phase starts only when the gate before it is met. The rest of these docs describe what ships today; the [overview](/docs#release-status) has the status of every shipped capability.

## Where this is going

CloakPipe is being widened from a gate for MCP tool calls into the open-source control plane for AI agents: one binary with two traffic planes on a shared core.

| Part | What it is | Today, in v0.16.0 |
|---|---|---|
| **Tool plane** | The MCP gate: contracts, approvals, side-effect control, tool pinning | Shipping. See [MCP tool gate](/docs/mcp-gate) |
| **LLM plane** | An OpenAI- and Anthropic-compatible gateway with gate keys, a provider key vault, token and dollar budgets, and checks on the tool calls a model proposes | Partial. The proxy ships and swaps personal data for reversible tokens; it applies no policy, keys or budgets yet |
| **Shared core** | Identity, sessions and tasks, policy, budgets, data protection and one signed ledger for both planes | Partial. Contracts, Cedar policy, call counters and the signed ledger ship; identity, sessions and budgets in tokens or money are planned |

One rule does not change: code decides. No model or classifier makes an allow decision on either plane.

## Four phases, three gates

The plan runs in four phases over twelve months. Each phase starts only when the gate before it is met.

| Phase | Target | What it adds | Gate before the next phase |
|---|---|---|---|
| **1. Harden the tool plane** | 30 days, by January 2027 | A sessions and tasks API, call and step budgets, a loop breaker, MCP discovery, signed releases | Three design partners running it live |
| **2. LLM plane v1** | 90 days, by March 2027 | Gate keys and a provider key vault, token and dollar budgets, a model allowlist, tool-call checks on model responses, a Slack approval app you run yourself | Two planes writing one ledger |
| **3. Team gateway** | 180 days, by June 2027 | A server registry and kill switch, single sign-on, a web console, compliance evidence packs, a Helm chart, a decision API for other gateways | The first paying teams |
| **4. Cloud and 1.0** | 12 months, by December 2027 | The planned Cloud services (see [Cloud](/cloud)), KMS and HSM keys, an external security audit, formats fixed at 1.0 | |

Phase 1 removes the limits that block today's users. Phase 2 puts policy, keys and budgets on the LLM proxy that already ships. Phase 3 adds what a team needs to run a gate centrally. Phase 4 opens the paid Cloud services and fixes formats at 1.0.

If design partners say they only want the tool plane, phase 2 shrinks to the decision API for other gateways and phase 3 moves up.

## Planned releases

<span class="badge next">v0.16</span> **v0.16.0 shipped on 23 December 2026** with a different scope from the one proposed here: `cloakpipe audit`, `cloakpipe hook` for Claude Code's built-in tools, a decision endpoint for frameworks that run their own tools (`mcp-proxy --decide`), a second attack pack, `infer` from OpenTelemetry traces, static Linux binaries with SHA-256 sums, and the decision logic in its own crate, `cloakpipe-gate`. The [overview](/docs#release-status) links the page for each. The sessions API, call and step budgets, the loop breaker, per-tool mode, MCP discovery and signed releases were not in it. They are now planned for v0.17.

| Release | Target | Planned contents |
|---|---|---|
| <span class="badge building">Planned · v0.17</span> | February 2027 | A sessions API with task context the orchestrator can change while the gate runs; shadow or enforce mode per tool; call and step budgets; a loop breaker; discovery of MCP servers that are not behind a gate; signed releases and a component list; a destructive-action attack pack. Gate keys and roles; provider keys in the vault; one command that serves both planes; a model allowlist and request and output caps; ledger entry version 2, which records model calls in the same chain |
| <span class="badge building">Planned · v0.18</span> | March 2027 | Token and dollar budgets with a price table; inspection of the tool calls in model responses; retries and failover; a Python SDK for the decision endpoint; a SQL argument constraint; a reference broker for approvals that you run yourself, with a Slack app |
| <span class="badge building">Planned · v0.19</span> | May 2027 | A server registry in the manifest, with more than one HTTP server behind a gate; streaming to HTTP agents; a kill switch; identity-provider tokens; a metrics endpoint |
| <span class="badge building">Planned · v0.20</span> | June 2027 | A web console; compliance mappings; a Helm chart; an optional Postgres store; a decision API for other gateways; a TypeScript SDK, framework adapters and a contract library |
| <span class="badge building">Planned · v0.21</span> | September 2027 | Per-call timeouts, forwarded idempotency keys and reconcile hooks; approve with an edit; approval quorum; external detector hooks; tool-spend budgets |
| <span class="badge building">Planned · 1.0</span> | December 2027 | KMS and HSM signers; ledger witness support; the two verifier gaps closed; formats frozen at `v1`; legacy code removed; an external security review complete |

## Planned features

Each row is planned and not built. The release is the one it is proposed for.

### Tool plane

| Feature | What it will do | Release |
|---|---|---|
| Dynamic task context | The orchestrator registers a task per session through an API. Today context is read once at start-up | <span class="badge building">Planned · v0.17</span> |
| Per-tool mode | Shadow or enforce for one tool, so a team can enforce tool by tool. Today the mode is set for the whole gate | <span class="badge building">Planned · v0.17</span> |
| MCP discovery | Scans the Claude Code, Cursor, VS Code and Codex configurations on a machine and lists servers that are not behind a gate. Today `cloakpipe audit` <span class="badge next">v0.16</span> lists the servers in the Claude Code, Cursor and Codex configurations and whether each was called. It does not read VS Code and does not say which servers are behind a gate | <span class="badge building">Planned · v0.17</span> |
| Approval cards in Slack, self-run | A reference broker with a Slack app posts a card and returns a signed receipt | <span class="badge building">Planned · v0.18</span> |
| Server registry | Approved MCP servers named in the manifest, including HTTP servers, with a call to an unlisted server refused | <span class="badge building">Planned · v0.19</span> |
| Kill switch | Stops one agent, one server or all traffic at once | <span class="badge building">Planned · v0.19</span> |
| Streaming to HTTP agents | Server-sent event streams and upstream notifications for HTTP hosts | <span class="badge building">Planned · v0.19</span> |
| Approve with an edit, and quorum | An approver changes an argument and signs the edited call; a rule can require two distinct approvers | <span class="badge building">Planned · v0.21</span> |
| Timeouts and automatic reconciliation | Per-call timeouts, and hooks that ask the tool whether an operation happened | <span class="badge building">Planned · v0.21</span> |
| MCP authorization passthrough | Carries OAuth 2.1 flows between host and server through the gate | <span class="badge building">Roadmap</span> no release assigned |

### LLM plane

The proxy itself ships today (`cloakpipe start`). Everything below is what turns it into a governed gateway.

| Feature | What it will do | Release |
|---|---|---|
| Gate keys (virtual keys) | Apps and agents hold a CloakPipe key that can be scoped, capped and revoked | <span class="badge building">Planned · v0.17</span> |
| Provider key vault | Real provider keys stay encrypted in the gate and never reach app code | <span class="badge building">Planned · v0.17</span> |
| Model allowlist and caps | Each key or team may call only the models its policy names, within limits on context size and output tokens | <span class="badge building">Planned · v0.17</span> |
| Token and dollar budgets | Hard caps on model spend per key, agent, task and team, checked before the provider is called | <span class="badge building">Planned · v0.18</span> |
| Tool-call governance on responses | A tool call a model proposes is checked against the same contract before the app sees it | <span class="badge building">Planned · v0.18</span> |
| Retries and failover | A failed provider call retries or moves to a named fallback model | <span class="badge building">Planned · v0.18</span> |

### In-agent option

A check placed inside the agent's own code, for agents that call tools directly and never cross the wire. A compromised agent can skip an in-agent check, so the gate stays the recommended path for anything with side effects. <span class="badge next">v0.16</span> The decision endpoint itself ships: a framework asks `POST /decide` before it runs a tool and reports to `POST /outcome`. See [MCP tool gate](/docs/mcp-gate#decisions-for-a-frameworks-own-tools). The SDKs below are planned wrappers for it.

| Feature | What it will do | Release |
|---|---|---|
| Python SDK | A decorator or one function call that asks the decision endpoint before a tool or model call runs | <span class="badge building">Planned · v0.18</span> |
| SQL argument checks | A contract rule that blocks destructive statements, requires a tenant column and caps row limits | <span class="badge building">Planned · v0.18</span> |
| TypeScript SDK, framework adapters, contract library | The same SDK for Node, ready hooks for common agent frameworks, and reviewed starter contracts for common tools | <span class="badge building">Planned · v0.20</span> |
| Output content checks | Pattern and list checks on what a tool or agent returns | <span class="badge building">Planned · v0.20</span> |
| Steering hints | A refusal carries a short instruction so the agent can correct itself and retry | <span class="badge building">Roadmap</span> no release assigned |

### Shared core

| Feature | What it will do | Release |
|---|---|---|
| Sessions and tasks | One session token links an agent's model calls and tool calls to a task | <span class="badge building">Planned · v0.17</span> |
| Call and step budgets, loop breaker | Stops a session that repeats the same call or passes a step limit | <span class="badge building">Planned · v0.17</span> |
| Agent identity | Each agent or key has its own credential. Today the HTTP listener takes one bearer token | <span class="badge building">Planned · v0.17</span> |
| Single sign-on and groups | Validates tokens from the company identity provider and maps groups to policy | <span class="badge building">Planned · v0.19</span> |
| Tool-spend budgets | Caps on the money a tool moves, such as total refunds per day | <span class="badge building">Planned · v0.21</span> |
| External detector hooks | A third-party detector can add a deny or force an approval, never an allow | <span class="badge building">Planned · v0.21</span> |

### Evidence and operations

| Feature | What it will do | Release |
|---|---|---|
| Signed releases and a component list | Sigstore signatures and a software bill of materials on every release artifact. SHA-256 sums ship today, with the static Linux binaries | <span class="badge building">Planned · v0.17</span> |
| Model-call ledger entries | Each model decision, its cost and its session recorded in the same chain as tool decisions | <span class="badge building">Planned · v0.17</span> |
| Web console | A thin view served by the gate: ledger explorer, approvals inbox, budgets and changed-tool notices | <span class="badge building">Planned · v0.20</span> |
| Compliance mappings | Tags evidence to SOC 2, EU AI Act, ISO 42001 and OWASP agentic risks. Evidence for an audit, not a claim of compliance | <span class="badge building">Planned · v0.20</span> |
| Helm chart and shared state | A Kubernetes install and an optional Postgres store for several gate replicas | <span class="badge building">Planned · v0.20</span> |
| Decision API for other gateways | Another gateway asks CloakPipe for the decision and keeps its own data path | <span class="badge building">Planned · v0.20</span> |
| KMS and HSM signing | Gate and approver keys held outside the host. Keys are files today | <span class="badge building">Planned · 1.0</span> |
| Verifier gaps closed | Timestamp-authority revocation checks and Rekor log-consistency checks | <span class="badge building">Planned · 1.0</span> |

## Cloud

CloakPipe Cloud is live in preview at app.cloakpipe.co: sign-in works and a held call can be approved in the dashboard. Hosted Slack and Teams approval cards, alert grouping and routing, the ledger witness and the fleet console are planned. Cloud never carries model or tool traffic. See [Cloud](/cloud).

The planned Cloud services belong to phase 4. They run as a service, so they have no release number of the binary. Everything that enforces or proves stays in the MIT-licensed binary.

## What stays out

- Semantic caching, prompt compression and cost-based model routing.
- A built-in prompt-injection classifier. External detectors are planned as hooks, and they may only tighten a decision.
- Sandboxing the agent process or filtering its network egress.
- A gateway run by CloakPipe that carries customer traffic.
- Evaluation import and release sign-off, which v0.12 retired.

## How to read this page

- A status of **Shipping** means the feature is in the released binary. **Partial** means some of it works today, and the row says which part. **Planned** means it is not built.
- Planned commands and flags are named in prose here and not as commands, because they do not exist yet. Every command shown, here and on the other pages, exists in v0.16.0.
- When a release ships, its rows move to the pages that document them and take that release's badge.
- [FAQ & limitations](/docs/faq#known-limitations) lists what v0.16.0 does not do, with the planned release for each limit.
