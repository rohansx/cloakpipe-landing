---
layout: ../../layouts/Docs.astro
title: FAQ & limitations
description: Common questions about CloakPipe, and an honest list of what v0.16.0 does not do yet, with the planned release for each limit that has one.
---

# FAQ & limitations

## Is CloakPipe open source?

Yes. Everything on these pages is in [rohansx/cloakpipe](https://github.com/rohansx/cloakpipe) under the MIT licence <span class="badge oss">v0.12</span> (v0.11.0 had two crates under Apache-2.0). There is no paid edition of the gate, and no feature on these pages needs an account.

## Do I need an account or a service?

No. Webhook alerts to your own Slack or Discord <span class="badge oss">v0.13</span> go straight from the gate to the URL you give it. <span class="badge oss">v0.14</span> The gate can file approval requests with an approval broker, but only one you configure; enforcement never depends on it. The gate is self-hosted by design: it never needs to send arguments, credentials or results anywhere.

CloakPipe Cloud is live in preview at app.cloakpipe.co: sign-in works and a held call can be approved in the dashboard. Hosted Slack and Teams approval cards, alert grouping and routing, the ledger witness and the fleet console are planned. Cloud never carries model or tool traffic. See [Cloud](/cloud). If your team would use the planned Cloud services, [tell us on the waitlist](/waitlist).

## Why not just tell the model the rules in the prompt?

Because a prompt is input to the same model an attacker is trying to steer. The manifest and policy are checked by code outside the model, on the call it actually proposed, against values (the task context) the model cannot write. A prompt injection can change what the model asks for; it cannot change what the gate allows.

## Does it slow tool calls down?

The contract and Cedar checks are fast: the test suite asserts p99 under 5ms on the example manifest, with 2ms as the target. Each decision also writes and signs a ledger entry in SQLite before the call is forwarded. Anchoring runs on a background thread, off the request path. Tool calls usually take far longer than either.

## What happens when the gate refuses a call?

The agent gets a JSON-RPC error (`-32001`) with a reason such as `scope_mismatch` or `undeclared_tool`, the tool never sees the call, and the refusal is a signed ledger entry. Most hosts pass the error back to the model as a failed tool call. See [MCP tool gate](/docs/mcp-gate#refusals).

## Can I try it without blocking anything?

Yes: `--mode shadow` forwards every call and records what enforce mode would have decided. See [shadow mode](/docs/mcp-gate#shadow-mode).

## Do I have to write Cedar?

No. A manifest without `policy:` is enforced on its own: closed tool and argument lists, value rules, `one_of_context`, side-effect tracking and conditional approval. Add a [Cedar policy](/docs/policy) when you need rate limits, time windows or rules over the task.

## Where did evaluation import and release sign-off go?

CloakPipe used to sign off agent releases from evaluation results. That remains out of scope: it is a different buyer and workflow from control and evidence. The old commands are behind a source-only cargo feature that published binaries do not include, and they will be removed. The old manifest format still works for one more release; see [the legacy format](/docs/manifest#the-legacy-format).

## What about the LLM proxy and PII masking?

Both are part of the product. <span class="badge oss">v0.11</span> `cloakpipe start` is an OpenAI- and Anthropic-compatible proxy with streaming that swaps personal data in model traffic for reversible tokens, and `mcp-proxy --transform pii` does the same for the arguments of allowed tool calls. Both are off until you turn them on, and masking never decides a call. Today the LLM proxy masks and does nothing else. The plan is to put the same rules on it that the MCP gate enforces: <span class="badge building">Planned · v0.17</span> gate keys, a provider key vault and a model allowlist, then <span class="badge building">Planned · v0.18</span> token and dollar budgets and tool-call checks on model responses. See the [roadmap](/docs/roadmap).

## Known limitations

- **One server per gate, stdio only, up to v0.12.0.** <span class="badge oss">v0.13</span> MCP over HTTP on both sides, several stdio servers behind one gate, and `tools/list` pinning with drift detection are in v0.13.0. See [MCP tool gate](/docs/mcp-gate#mcp-over-http). Still to come: <span class="badge building">Planned · v0.19</span> SSE response streams to HTTP agents, and HTTP servers behind `--server`.
- **`tools/list` is not pinned up to v0.12.0.** A server that changes its tool descriptions is not detected there. <span class="badge oss">v0.13</span> `cloakpipe tools pin` and `--tools-lock` hide and refuse a changed tool.
- **Static task context.** `--task-context` is read once at start-up; run one gate per task when tasks change. <span class="badge building">Planned · v0.17</span> A sessions API, so the orchestrator registers many tasks on one gate.
- **Approvals need a broker you run, or `cloakpipe approve` by hand.** Up to v0.13.0, nothing collected the approval or delivered the receipt: a human ran `cloakpipe approve`. <span class="badge oss">v0.14</span> The gate files approval requests with an approval broker (`--approvals-url`) and verifies the receipts it hands back; the protocol is open, so you can run your own. See [Approvals](/docs/approvals). <span class="badge building">Planned · v0.18</span> A reference broker you run yourself, with a Slack app. <span class="badge building">Planned · v0.21</span> Approving with an edit (changing an argument). CloakPipe Cloud is live in preview at app.cloakpipe.co: sign-in works and a held call can be approved in the dashboard. Hosted Slack and Teams approval cards, alert grouping and routing, the ledger witness and the fleet console are planned. Cloud never carries model or tool traffic. See [Cloud](/cloud).
- **No alerts up to v0.12.0.** The ledger and stderr are the record there. <span class="badge oss">v0.13</span> Signed webhooks (Slack, Discord), OpenTelemetry spans and a JSONL event log; see [Alerts & events](/docs/events). Grouping and routing of alerts is a planned Cloud service: see [Cloud](/cloud).
- **The LLM proxy does not gate tool calls.** `cloakpipe start` masks personal data only: no keys, no model rules, no budgets. <span class="badge building">Planned · v0.18</span> Tool-call governance on model responses, where a tool call a model proposes is checked against the same contract before the app sees it. <span class="badge building">Planned · v0.17</span> Gate keys, a provider key vault and a model allowlist come first.
- **Built-in tools are gated in Claude Code only.** `mcp-proxy` sees MCP calls. <span class="badge next">v0.16</span> `cloakpipe hook` checks Claude Code's built-in tools (shell, files, web); see [Claude Code hook](/docs/hook). Codex and Cursor have no hook. A framework that runs its own tools is checked only if it asks the [decision endpoint](/docs/mcp-gate#decisions-for-a-frameworks-own-tools) first.
- **Counters count calls, not amounts.** <span class="badge building">Planned · v0.17</span> Call and step budgets per session and a loop breaker. <span class="badge building">Planned · v0.18</span> Token and dollar budgets on model calls. <span class="badge building">Planned · v0.21</span> Budgets on the money a tool moves, such as refunds per day.
- **One shared bearer token on the HTTP listener.** Every agent that reaches a gate over HTTP presents the same token, so the gate cannot tell agents apart. <span class="badge building">Planned · v0.17</span> Per-agent gate keys and roles. <span class="badge building">Planned · v0.19</span> Tokens from your identity provider.
- **No server registry or kill switch, and discovery is partial.** Servers are named on the command line, and no command stops one agent or one server while the gate keeps running. <span class="badge next">v0.16</span> `cloakpipe audit` lists the MCP servers in the Claude Code, Cursor and Codex configurations on a machine and whether each was called; see [Agent audit](/docs/audit). It does not say which are behind a gate. <span class="badge building">Planned · v0.17</span> Discovery of servers that are not behind a gate. <span class="badge building">Planned · v0.19</span> A registry of approved servers and a kill switch.
- **No console.** The CLI, the ledger and the events are the interface. <span class="badge building">Planned · v0.20</span> A thin web console served by the gate.
- **Keys are files.** <span class="badge building">Planned · 1.0</span> KMS and HSM signing. In-ledger key rotation is <span class="badge building">Roadmap</span>. See [Keys](/docs/keys).
- **Verifier gaps.** TSA revocation (CRL/OCSP) and Rekor log consistency are not checked. <span class="badge building">Planned · 1.0</span> Both checks. See [Evidence & verification](/docs/evidence#what-the-evidence-does-and-does-not-prove).
- **Legacy code is still present.** The old manifest format and the retired evaluation commands (behind a source-only build feature) are still in the repository. <span class="badge building">Planned · 1.0</span> Both are removed.

Release numbers are proposals and may change. The [roadmap](/docs/roadmap) has the full list.

## Still stuck?

Email [rohan@cloakpipe.co](mailto:rohan@cloakpipe.co) or open an issue on [GitHub](https://github.com/rohansx/cloakpipe/issues).
