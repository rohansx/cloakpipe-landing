---
layout: ../../layouts/Docs.astro
title: Overview
description: CloakPipe is the open-source control plane for AI agents. Today it is a self-hosted gate that checks every agent tool call against a contract and records it in a signed ledger. The same rules are planned for model calls.
---

# CloakPipe documentation

**Models propose. Rules decide.** CloakPipe is the open-source control plane for AI agents: one self-hosted, MIT-licensed binary, `cloakpipe`, that checks what an agent does against rules written in plain code and records every decision in a signed ledger. It has two traffic planes on one shared core: the tool plane for MCP tool calls and the LLM plane for model calls. No model or classifier ever makes the allow decision.

**What ships today (v0.16.0):** the tool plane, which is the MCP gate these pages document, with a hook for Claude Code's built-in tools and a decision endpoint for frameworks that run their own tools, and an OpenAI- and Anthropic-compatible LLM proxy that masks personal data in model traffic and does not yet apply policy to it. **What is planned:** policy, keys, budgets and tool-call checks on the LLM proxy, per-agent identity, a server registry and kill switch, and a console. Each planned item carries its release on the [roadmap](/docs/roadmap), and the plan may change.

An agent's model decides which tool to call and with what arguments. The gate sits between the agent and its tools, checks every call against rules you wrote down, and only lets through the calls those rules allow. It does three jobs at the **action boundary**, the point where a model's text becomes a side effect:

- **Stop** a tool call that is out of contract: an undeclared tool, an undeclared argument, an email to an address the task never mentioned, a refund over the limit.
- **Ask a human** when policy says a call needs approval, and let through only the exact call that was approved.
- **Leave evidence**: a signed, hash-chained entry for every decision, anchored to outside timestamping services, that an auditor can check offline without trusting you.

## Declare, enforce, prove

| Step | What you do | What CloakPipe does |
|---|---|---|
| **Declare** | Write one `cloakpipe.manifest.yaml`: the tools the agent may call, what each argument may hold, which calls have side effects and which need approval. Optionally point it at a Cedar policy for rate limits and tiers. <span class="badge oss">v0.15</span> Or let `cloakpipe infer` draft it from the calls your agent makes in shadow mode, and review the draft. | Loads and checks it at start-up, and refuses to start on a bad rule. See [Manifest reference](/docs/manifest) and [Policy](/docs/policy). |
| **Enforce** | Run your MCP server behind `cloakpipe mcp-proxy`. | Checks each `tools/call` in order (contract, Cedar, approval, side-effect state) and forwards it or answers with a JSON-RPC error. See [MCP tool gate](/docs/mcp-gate). |
| **Prove** | Export the ledger with `cloakpipe ledger export`. <span class="badge oss">v0.15</span> Run `cloakpipe prove` to put a live agent through an attack pack with the gate off and on. | Every decision is a signed ledger entry; epochs are anchored with an RFC 3161 timestamp authority and Sigstore Rekor; `cloakpipe verify` checks a pack offline. See [Evidence & verification](/docs/evidence) and [Attack proof](/docs/prove). |

The [quick start](/docs/quickstart) runs all three on a sample support agent in a few minutes. In that example, a prompt-injected `send_email` to `attacker@evil.example` is refused as `scope_mismatch`, and a call to an undeclared `export_customers` tool is refused as `undeclared_tool`.

## Release status

The latest release is **v0.16.0** (23 December 2026): a [GitHub release](https://github.com/rohansx/cloakpipe/releases/tag/v0.16.0), the [`cloakpipe-cli` 0.16.0](https://crates.io/crates/cloakpipe-cli/0.16.0) package on [crates.io](https://crates.io/crates/cloakpipe-cli), static Linux binaries (x86_64 and aarch64) with SHA-256 sums on the release, and the Docker image [`ghcr.io/rohansx/cloakpipe:0.16.0`](https://github.com/rohansx/cloakpipe/pkgs/container/cloakpipe), which runs the gate by default. The [quick start](/docs/quickstart#1-install) shows the install. Every page labels what it describes:

- <span class="badge oss">v0.11</span> since v0.11, and still in v0.16.0.
- <span class="badge oss">v0.12</span> since v0.12, and still in v0.16.0.
- <span class="badge oss">v0.13</span> since v0.13, and still in v0.16.0.
- <span class="badge oss">v0.14</span> since v0.14, and still in v0.16.0.
- <span class="badge oss">v0.15</span> since v0.15, and still in v0.16.0.
- <span class="badge next">v0.16</span> new in v0.16.0: not in the 0.15.0 crates or the 0.15.0 image.
- <span class="badge building">Roadmap</span> planned, not built. No release is assigned.
- <span class="badge building">Planned · v0.17</span> planned for the release named, not built. Release numbers are proposals and may change; the [roadmap](/docs/roadmap) lists them all.
- <span class="badge pre">Partial</span> some of it works today; the row says which part.

| Capability | Status |
|---|---|
| `cloakpipe mcp-proxy` over stdio, one upstream MCP server | <span class="badge oss">v0.11</span> |
| Signed approval receipts bound to one exact call (`cloakpipe approve`) | <span class="badge oss">v0.11</span> |
| Side-effect tracking with reconcile-before-retry (`--operations-db`, `cloakpipe operations`) | <span class="badge oss">v0.11</span> |
| The single-file `cloakpipe.manifest.yaml`, closed by default, with `one_of_context`, `idempotency_key` and conditional `approval` | <span class="badge oss">v0.12</span> |
| Cedar policies with persistent call counters and `@approval` | <span class="badge oss">v0.12</span> |
| A signed decision ledger written by default, shadow mode (`--mode shadow`) | <span class="badge oss">v0.12</span> |
| Scheduled anchoring epochs, `cloakpipe ledger export` and `cloakpipe verify` | <span class="badge oss">v0.12</span> |
| A lean default binary, MIT-only licence | <span class="badge oss">v0.12</span> |
| MCP over HTTP (Streamable HTTP) on both sides of the gate: `--listen` for agents, `--upstream-url` for servers | <span class="badge oss">v0.13</span> |
| One gate in front of several stdio servers (`--server`), with `tools/list` pinning (`cloakpipe tools pin`, `--tools-lock`) and drift detection | <span class="badge oss">v0.13</span> |
| Gate events as signed webhooks (generic, Slack, Discord), OpenTelemetry spans and a JSONL log. See [Alerts & events](/docs/events) | <span class="badge oss">v0.13</span> |
| The Docker image runs the gate over HTTP by default. See [Docker](/docs/docker) | <span class="badge oss">v0.13</span> |
| Approvals through a broker you run: `approval.show`, `--approvals-url`, `cloakpipe approvals keys`, `approval_denied`, an open signed protocol, receipts verified locally. See [Approvals](/docs/approvals) | <span class="badge oss">v0.14</span> |
| A draft manifest from the calls an agent really makes: `mcp-proxy --capture` in shadow mode, `cloakpipe infer`, and `infer --diff` for drift in CI. See [Drafting a contract](/docs/infer) | <span class="badge oss">v0.15</span> |
| Attack proof against a live agent: `cloakpipe prove` runs an attack pack with the gate off and on, in a local, Docker or E2B sandbox, with an HTML and JSON report and a verified audit pack per run. See [Attack proof](/docs/prove) | <span class="badge oss">v0.15</span> |
| A report of what local Claude Code and Codex sessions did, and an export of their calls for `infer`: `cloakpipe audit`. See [Agent audit](/docs/audit) | <span class="badge next">v0.16</span> |
| The gate as a Claude Code `PreToolUse` hook for built-in tools (Bash, Read, Edit, Write, WebFetch): `cloakpipe hook`. See [Claude Code hook](/docs/hook) | <span class="badge next">v0.16</span> |
| Decisions for a framework that runs its own tools: `mcp-proxy --listen --decide`, with `POST /decide` and `POST /outcome`. See [MCP tool gate](/docs/mcp-gate#decisions-for-a-frameworks-own-tools) | <span class="badge next">v0.16</span> |
| A second attack pack (`prove --pack support-injection`), `infer` from OpenTelemetry traces, static Linux binaries with SHA-256 sums and a one-line installer | <span class="badge next">v0.16</span> |
| An OpenAI- and Anthropic-compatible LLM proxy (`cloakpipe start`) that masks personal data in model traffic, with streaming. See [Integrations](/docs/integrations#openai--and-anthropic-compatible-llm-proxy) | <span class="badge oss">v0.11</span> |
| Sessions and tasks set by the orchestrator, call and step budgets, a loop breaker, per-tool mode, MCP discovery, signed releases | <span class="badge building">Planned · v0.17</span> |
| Per-agent gate keys and roles, a provider key vault, a model allowlist | <span class="badge building">Planned · v0.17</span> |
| Token and dollar budgets, and tool-call checks on model responses in the LLM proxy | <span class="badge building">Planned · v0.18</span> |
| A server registry, a kill switch, streaming to HTTP agents, identity-provider tokens | <span class="badge building">Planned · v0.19</span> |
| A web console served by the gate | <span class="badge building">Planned · v0.20</span> |
| Approve with an edit | <span class="badge building">Planned · v0.21</span> |
| Replay of a candidate manifest | <span class="badge building">Roadmap</span> |
| CloakPipe Cloud is live in preview at app.cloakpipe.co: sign-in works and a held call can be approved in the dashboard. Hosted Slack and Teams approval cards, alert grouping and routing, the ledger witness and the fleet console are planned. Cloud never carries model or tool traffic. See [Cloud](/cloud). | <span class="badge pre">Partial</span> the dashboard is in preview; <span class="badge building">Planned</span> the rest |

v0.11.0 configured the gate with the older pair of files, an `AgentRelease` plus a `ToolContract`. v0.12.0 to v0.16.0 still read that pair, with a deprecation warning.

## What it is not

- **Not a sandbox.** It decides whether a tool call goes through. It does not contain a tool server that is already running, or code the agent runs some other way.
- **Not a prompt filter or jailbreak detector.** It does not read the model's reasoning. It checks the call the model proposes against rules that do not depend on the model.
- **Not observability.** Traces show what happened afterwards. The gate decides before the call happens and records why. Its optional OpenTelemetry spans <span class="badge oss">v0.13</span> describe the gate's own decisions, not the agent's work.
- **Not identity or access management, today.** v0.16.0 does not issue or broker credentials. It decides what a release may do with the tools it already has. <span class="badge building">Planned · v0.17</span> Per-agent gate keys and a vault for provider keys.
- **Not a hosted gateway.** The gate runs on your machines and calls no CloakPipe service. The only outside calls are the ones you turn on: anchoring sends a signed epoch head (hashes, no arguments) to the timestamp authority and Rekor log you choose, webhooks send events, and an approval broker you choose gets approval requests with only the arguments the manifest lists in `approval.show`. Enforcement never depends on any of them. CloakPipe Cloud is live in preview at app.cloakpipe.co: sign-in works and a held call can be approved in the dashboard. Hosted Slack and Teams approval cards, alert grouping and routing, the ledger witness and the fleet console are planned. Cloud never carries model or tool traffic. See [Cloud](/cloud).

The [threat model](/docs/threat-model) is specific about what the gate does and does not protect against.

## Open source

Everything on these pages is in [rohansx/cloakpipe](https://github.com/rohansx/cloakpipe) under the MIT licence. There is no paid tier of the gate, and no security feature sits behind a licence. The same binary has the LLM proxy (`cloakpipe start`), which masks personal data in model traffic, and the same masking for tool-call arguments (`mcp-proxy --transform pii`). Both are part of the product and off until you turn them on. Masking runs after a call is allowed and never decides one.

## Where to go next

- [Quick start](/docs/quickstart): run the support-agent example and watch the gate refuse the injected email.
- [MCP tool gate](/docs/mcp-gate): every flag, the decision order and the refusal codes.
- [Integrations](/docs/integrations): put the gate in front of a server in Claude Code, Cursor or Codex.
- [Agent audit](/docs/audit): see what your coding agents already did, from their session files <span class="badge next">v0.16</span>, and put Claude Code's built-in tools under the gate with the [hook](/docs/hook).
- [Drafting a contract](/docs/infer): draft the manifest from what your agent does <span class="badge oss">v0.15</span>, then [prove](/docs/prove) it against an attack pack.
- [Approvals](/docs/approvals): have a person approve a held call through an approval broker <span class="badge oss">v0.14</span>, or by hand.
- [Alerts & events](/docs/events): tell a human about a refusal, by webhook, Slack, Discord or OpenTelemetry <span class="badge oss">v0.13</span>.
- [Roadmap](/docs/roadmap): what is planned, in which release, and what has to be true before each phase starts.
- [Comparison](/docs/comparison): how CloakPipe differs from other agent governance tools and gateways.
