---
layout: ../../layouts/Docs.astro
title: Claude Code hook
description: cloakpipe hook runs the gate as a Claude Code PreToolUse hook, so built-in tools such as Bash, Read, Edit, Write and WebFetch are checked against the same manifest, Cedar policy and signed ledger as MCP calls.
---

# Claude Code hook

<span class="badge next">v0.16</span> An MCP gate sees only MCP calls. Most of a coding agent's work is built-in: shell commands, file reads and edits, web fetches. `cloakpipe hook` puts those under the gate, as a Claude Code `PreToolUse` hook. It uses the same manifest format, Cedar policy, counters and signed ledger as `mcp-proxy`.

## Wire it in

In `.claude/settings.json` (the project's) or `~/.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      { "matcher": "*", "hooks": [{ "type": "command",
        "command": "cloakpipe hook --manifest /path/to/cloakpipe.manifest.yaml --mode shadow || exit 2",
        "onFailure": "block" }] }
    ]
  }
}
```

Keep `onFailure` and the `|| exit 2`. By default Claude Code blocks a call only on exit 2 or a printed `deny`: a hook that times out, or a `cloakpipe` that is missing from `PATH` or killed, would let the call through.

Start with `--mode shadow`: every decision is recorded in the signed ledger and nothing is denied. Errors still block, in both modes. Remove the flag to enforce.

## The manifest

Tools are Claude Code's tool names (`Bash`, `Read`, `Edit`, `Write`, `Glob`, `WebFetch`, …), closed by default: any other tool is refused as `undeclared_tool`. The repository's [example](https://github.com/rohansx/cloakpipe/tree/v0.16.0/examples/claude-code-hook) declares seven tools and a Cedar policy that refuses reads and writes of secrets files, trips on dangerous shell commands (`git push --force`, `rm -rf` on an absolute or home path, `curl … | sh`) and caps shell commands at 300 an hour.

Your own history is a better starting point. [`cloakpipe audit`](/docs/audit) exports it and [`cloakpipe infer`](/docs/infer) <span class="badge oss">v0.15</span> drafts from it:

```bash
cloakpipe audit --captures caps/
cloakpipe infer caps/claude-code-builtin/ --release claude-code --out draft.yaml
cloakpipe infer caps/claude-code-builtin/ --diff draft.yaml    # what it would have refused
```

`infer` may mark `Write` as `side_effect: true`. Delete that line: the hook refuses to start with it, because exactly-once tracking needs an outcome and a task context the hook never has.

## What the hook does

Claude Code runs it before every tool call, with the call as JSON on stdin.

- **Refused**: it prints a `deny` decision with the reason, which the model sees, and the call does not run. This holds even with `--dangerously-skip-permissions`.
- **Allowed**: it prints nothing, and Claude Code's own permission rules decide as before. The hook never approves anything for you.
- **Any error** (a manifest that does not load, a ledger that cannot be written): exit 2, which Claude Code treats as a block. It fails closed.
- **Parallel calls** are parallel hook processes. They share one ledger chain, and counting a call is atomic, so a budget such as `Bash_1h` is not overrun.
- **MCP tools** (`mcp__*`) are skipped: put MCP servers behind `cloakpipe mcp-proxy`. `--include-mcp` gates them here too, if the manifest declares them by their full `mcp__server__tool` name.

A refusal looks like this:

```json
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"CloakPipe refused Read: policy_denied (policy no-secret-files)"}}
```

Each decision is a signed ledger entry, so `cloakpipe ledger export` and `cloakpipe verify` work unchanged. See [Evidence & verification](/docs/evidence).

## Limits

- **Shell commands are text.** The `Bash` rules catch the common forms of a dangerous command, not every spelling of it. They are a tripwire, not a sandbox. Claude Code's own sandbox and permission rules still apply.
- **Names, not targets.** A symlink named `notes.txt` that points at `.env` is read. Names are matched case-sensitively, so on a case-insensitive disk `.ENV` also opens `.env` and is not refused.
- **No approvals and no task context.** The hook reads no approval receipts and has no task context, so in enforce mode it refuses every call that needs `approval` or `one_of_context`.
- **A timeout is not a refusal** without `onFailure`. Do not set a short `timeout` on the hook.
- **Claude Code only.** Codex and Cursor have no hook.

## Flags

| Flag | Default | |
|---|---|---|
| `--manifest FILE` | required | The manifest the built-in tools run under. |
| `--mode enforce\|shadow` | `enforce` | `shadow` records what enforce would have decided and lets every call through. |
| `--include-mcp` | off | Also gate `mcp__*` tools. |
| `--state-db FILE` | `$CLOAKPIPE_HOME/state.db` | The Cedar policy's counters. |
| `--ledger-db FILE` | `$CLOAKPIPE_HOME/ledger.db` | The decision ledger. `CLOAKPIPE_HOME` defaults to `~/.cloakpipe`. |
| `--no-ledger` | off | Do not record decisions. Not recommended. |
| `--signing-key FILE` | `$CLOAKPIPE_HOME/gate.key` | The gate key that signs each entry, created on first use. |

## Source

[examples/claude-code-hook](https://github.com/rohansx/cloakpipe/blob/v0.16.0/examples/claude-code-hook/README.md) in the repository.
