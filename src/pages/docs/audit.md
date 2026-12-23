---
layout: ../../layouts/Docs.astro
title: Agent audit
description: cloakpipe audit reads the Claude Code and Codex session files on your machine and reports what the agents did, MCP calls against built-in tools, servers, secret files touched, and exports the calls for cloakpipe infer.
---

# Agent audit

<span class="badge next">v0.16</span> Few teams know which tools their agents call, or with what arguments. Coding agents already keep that record: a transcript of each session, with every tool call, on the developer's disk. `cloakpipe audit` reads those transcripts on your machine and reports what the agents did. Its export turns that history into a draft contract and a backtest with `cloakpipe infer` <span class="badge oss">v0.15</span>.

```bash
cloakpipe audit                                   # the report
cloakpipe audit --since 30 --json > audit.json    # last 30 days, for a script

cloakpipe audit --captures ./captures/            # also export the calls
cloakpipe infer ./captures/github/ --out github.manifest.draft.yaml   # draft
cloakpipe infer ./captures/github/ --diff github.manifest.yaml        # backtest
```

It needs no running gate, no manifest and no account. Nothing is sent anywhere.

## What it reads

| Agent | Sessions | Configured MCP servers |
|---|---|---|
| Claude Code | `~/.claude/projects/**/*.jsonl` (`--claude-dir`) | `~/.claude.json`, global and per project |
| Codex | `~/.codex/sessions/**/*.jsonl` (`--codex-dir`) | `~/.codex/config.toml` |
| Cursor | not read: it keeps no local transcript | `~/.cursor/mcp.json` |

Other programs write these files, and they are not a stable interface. The reader skips lines it does not know instead of failing. Claude Code deletes local sessions after 30 days by default, so history is usually about a month.

## The report

- **Tool calls, MCP against built-in.** An MCP gate sees only MCP calls. Built-in tools (shell, file reads and edits, web fetches) go around it. The share tells you how much of the agents' activity a gate in front of MCP servers would cover.
- **MCP servers called**: calls, distinct tools, calls to tools whose name suggests a side effect (`send`, `create`, `delete`, `refund`, …), sessions, and the config file that declares each server.
- **MCP servers configured**: every server in the files above, its transport, whether it was ever called, and credential-looking `env` or header names whose value is written in the config file itself.
- **Built-in tools**, and shell commands with side effects: `git push` (and `--force`), recursive deletes, HTTP writes, publishes, infrastructure changes, database writes, `ssh`, `sudo`.
- **Secret files touched**: calls whose arguments name `.env`, SSH keys, cloud credentials, registry tokens or key files.
- **Credentials in transcripts**: values with a recognisable format (AWS, GitHub, Anthropic, OpenAI, Slack, Stripe keys and others, and private keys) found in tool output or in arguments the agent sent. Session files keep these verbatim. Rotate them.

**No value is printed.** A credential appears as its kind and a fingerprint, the first 12 hex digits of its SHA-256. Arguments appear only as counts. A configured server is shown by its host, or its program and package, without the rest of its URL or command line. `--json` has the same content.

The report lists configured servers and whether each was called. It does not say which servers are behind a gate.

## Draft and backtest from history

`--captures DIR` writes each session's calls in the format of `mcp-proxy --capture`, one directory per MCP server (`DIR/<server>/capture-*.jsonl`, owner-only). Built-in calls go to `claude-code-builtin/` and `codex-builtin/`. [`cloakpipe infer`](/docs/infer) <span class="badge oss">v0.15</span> reads it unchanged:

- `cloakpipe infer DIR/<server>/ --out draft.yaml` drafts that server's contract from weeks of real calls, with the same outlier exclusion, minimum support and self-check as a shadow capture.
- `cloakpipe infer DIR/<server>/ --diff contract.yaml` replays the history against a contract and lists every past call it would have refused. Run it before you switch a contract from shadow to enforce.

The files hold raw arguments, so any credential an agent sent is in them verbatim. `--capture-shapes` stores each string as its shape only, as with the proxy. Delete the directory when you are done.

## Limits

- **A draft from history approves the past.** If an agent once did something wrong, the inferred contract may allow it. `infer` excludes outliers and lists them, but a person must review the draft.
- **Sessions are not evidence.** They are unsigned and editable. Use them to draft and test. Only the gate's signed ledger proves what was allowed.
- **No task context.** Coding agents have no orchestrator writing one, so drafts from coding sessions have no `one_of_context` bindings.
- **Built-in calls need the hook.** `mcp-proxy` checks MCP calls only. [`cloakpipe hook`](/docs/hook) checks Claude Code's built-in calls. Codex and Cursor have no hook.

## Flags

| Flag | Default | |
|---|---|---|
| `--claude-dir DIR` | `~/.claude/projects` | Claude Code sessions. |
| `--codex-dir DIR` | `~/.codex/sessions` | Codex sessions. |
| `--since DAYS` | all | Only sessions modified in the last `DAYS` days. |
| `--top N` | 10 | Rows per table. |
| `--json` | off | Print the report as JSON. |
| `--captures DIR` | off | Also write every tool call in capture format. |
| `--capture-shapes` | off | With `--captures`: store each string as its shape only. |

Exit codes: 0 report written, 2 usage error or no session files found.

## Source

[docs/AUDIT.md](https://github.com/rohansx/cloakpipe/blob/v0.16.0/docs/AUDIT.md) in the repository.
