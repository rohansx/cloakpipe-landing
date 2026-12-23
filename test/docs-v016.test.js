// Docs for v0.16.0 (tagged 23 December 2026): `cloakpipe audit` (what local
// Claude Code and Codex sessions did, and an export for `infer`), `cloakpipe
// hook` (the gate as a Claude Code PreToolUse hook), `mcp-proxy --listen
// --decide` (POST /decide and POST /outcome), `prove --pack support-injection`,
// `infer` from OpenTelemetry traces and static Linux binaries.
// New things carry the v0.16 badge (`badge next`, the newest release).
//
// Sessions, call and step budgets, the loop breaker, per-tool mode, MCP
// discovery and signed releases did not ship in v0.16.0: they stay planned,
// now for v0.17.
//
// test/fixtures/cli-v0.16.json is the --help of the released static binary
// cloakpipe-v0.16.0-x86_64-unknown-linux-musl (scripts/cli-fixture.mjs, hidden
// flags from cli-v0.15.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const DOCS_DIR = 'src/pages/docs';
const docPages = () =>
  readdirSync(join(root, DOCS_DIR))
    .filter((f) => f.endsWith('.md'))
    .map((f) => `${DOCS_DIR}/${f}`);
const page = (slug) => read(`${DOCS_DIR}/${slug}.md`);

const CLI015 = JSON.parse(read('test/fixtures/cli-v0.15.json'));
const CLI016 = JSON.parse(read('test/fixtures/cli-v0.16.json'));
const V016 = '<span class="badge next">v0.16</span>';
const PLANNED_017 = '<span class="badge building">Planned · v0.17</span>';

/** Code in a Markdown page: fenced blocks plus inline code spans. */
function code(md) {
  const fenced = [...md.matchAll(/```[a-z]*\n([\s\S]*?)```/g)].map((m) => m[1]);
  const rest = md.replace(/```[a-z]*\n[\s\S]*?```/g, '');
  const inline = [...rest.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
  return [...fenced, ...inline].join('\n').replace(/\\\n/g, ' ');
}

/** Every `cloakpipe <sub> ...` invocation, as in docs.test.js. */
function invocations(md) {
  const out = [];
  for (const line of code(md).split('\n')) {
    for (const m of line.matchAll(/(?:^|[\s$(|;])cloakpipe ((?:[a-z][a-z0-9-]*)(?: [a-z][a-z0-9-]*)?)([^|;&>#]*)/g)) {
      const words = m[1].split(' ');
      const two = words.join(' ');
      const path = CLI016.commands[two] ? two : words[0];
      const args = (words.length === 2 && path !== two ? words[1] + ' ' : '') + m[2];
      const flags = args.replace(/"[^"]*"|'[^']*'/g, '').match(/--[a-z][a-z0-9-]*/g) ?? [];
      out.push({ path, flags, text: m[0].trim() });
    }
  }
  return out;
}

/** The commands and flags a page shows that v0.15.0 does not have. */
function newIn016(md) {
  const found = [];
  for (const { path, flags, text } of invocations(md)) {
    if (!CLI015.commands[path]) found.push(`cloakpipe ${path} (${text})`);
    const known = new Set([...(CLI015.commands[path] ?? []), ...(CLI015.hidden[path] ?? []), ...CLI015.commands['(root)']]);
    for (const f of flags) if (!known.has(f)) found.push(`${f} (${text})`);
  }
  return found;
}

/** A page's lede (the paragraph after the H1) and its `## ` sections. */
function sections(md) {
  const body = md.slice(md.indexOf('\n# '));
  const parts = body.split(/\n(?=## )/);
  return { lede: parts[0], sections: parts.slice(1) };
}

test('the fixture comes from the v0.16.0 release, which only adds --decide, audit and hook', () => {
  assert.match(CLI016.source, /0\.16\.0[^"]*v0\.16\.0/);
  for (const [cmd, flags] of Object.entries(CLI015.commands)) {
    if (cmd === 'mcp-proxy') continue;
    assert.deepEqual(CLI016.commands[cmd], flags, `${cmd} is unchanged`);
  }
  const added = CLI016.commands['mcp-proxy'].filter((f) => !CLI015.commands['mcp-proxy'].includes(f));
  assert.deepEqual(added, ['--decide']);
  for (const f of CLI015.commands['mcp-proxy']) assert.ok(CLI016.commands['mcp-proxy'].includes(f), `mcp-proxy keeps ${f}`);
  const newCommands = Object.keys(CLI016.commands).filter((c) => !CLI015.commands[c]);
  assert.deepEqual(newCommands.sort(), ['audit', 'hook']);
  assert.deepEqual(CLI016.hidden, CLI015.hidden, 'hidden flags carried over');
});

test('a command or flag v0.15.0 does not have is only shown under the v0.16 badge', () => {
  let n = 0;
  for (const p of docPages()) {
    const { lede, sections: secs } = sections(read(p));
    const pageIs016 = lede.includes(V016);
    for (const s of [lede, ...secs]) {
      const fresh = newIn016(s);
      n += fresh.length;
      if (fresh.length && !pageIs016) {
        assert.ok(s.includes(V016), `${p}, section "${s.split('\n').find(Boolean)}": shows ${fresh[0]} without the v0.16 badge`);
      }
    }
  }
  assert.ok(n >= 8, `found ${n} v0.16 commands and flags in the docs`);
});

test('v0.16 is the newest release and v0.15 an older one', () => {
  const overview = page('index');
  assert.ok(overview.includes(`${V016} new in v0.16.0: not in the 0.15.0 crates or the 0.15.0 image.`));
  assert.ok(overview.includes('<span class="badge oss">v0.15</span> since v0.15, and still in v0.16.0.'));
  for (const p of docPages()) assert.doesNotMatch(read(p), /badge next">v0\.15</, `${p}: v0.15 is no longer the newest release`);
});

test('the overview lists audit, hook, the decision endpoint and the smaller additions under v0.16', () => {
  const overview = page('index');
  for (const [what, href] of [
    ['`cloakpipe audit`', '/docs/audit'],
    ['`cloakpipe hook`', '/docs/hook'],
    ['`POST /decide`', '/docs/mcp-gate#decisions-for-a-frameworks-own-tools'],
  ]) {
    const row = overview.split('\n').find((l) => l.startsWith('|') && l.includes(what) && l.includes(V016) && l.includes(href));
    assert.ok(row, `a status row puts ${what} under v0.16 and links ${href}`);
  }
  const row = overview.split('\n').find((l) => l.startsWith('|') && l.includes('support-injection') && l.includes(V016));
  assert.ok(row, 'a status row has the second pack');
  for (const s of ['OpenTelemetry traces', 'static Linux binaries', 'SHA-256']) assert.ok(row.includes(s), `status row: ${s}`);
});

test('the audit and hook pages are in the nav and the sitemap, with the v0.16 badge in the lede', () => {
  const nav = read('src/lib/docs.ts');
  const sitemap = read('public/sitemap.xml');
  for (const slug of ['audit', 'hook']) {
    assert.ok(nav.includes(`href: '/docs/${slug}'`), `nav lists ${slug}`);
    assert.ok(sitemap.includes(`<loc>https://cloakpipe.co/docs/${slug}</loc>`), `sitemap lists ${slug}`);
    assert.ok(sections(page(slug)).lede.includes(V016), `${slug}: lede has the v0.16 badge`);
  }
});

test('every audit and hook flag is documented, and --decide on mcp-gate', () => {
  for (const cmd of ['audit', 'hook']) {
    const md = page(cmd);
    for (const f of CLI016.commands[cmd].filter((f) => f !== '--help')) assert.ok(md.includes('`' + f), `${cmd}.md documents ${f}`);
  }
  const mg = page('mcp-gate');
  assert.ok(mg.split('\n').some((l) => l.startsWith('| `--decide`') && l.includes(V016)), 'mcp-gate flag row --decide under v0.16');
});

test('the audit page says what it reads, that no value is printed, and what it does not claim', () => {
  const md = page('audit');
  for (const s of ['~/.claude/projects', '~/.codex/sessions', '~/.claude.json', '~/.codex/config.toml', '~/.cursor/mcp.json', 'claude-code-builtin/', 'codex-builtin/', '/docs/infer', '/docs/hook']) {
    assert.ok(md.includes(s), `audit mentions ${s}`);
  }
  assert.match(md, /Nothing is sent anywhere/);
  assert.match(md, /No value is printed/);
  assert.match(md, /first 12 hex digits of its SHA-256/);
  assert.match(md, /Sessions are not evidence/);
  assert.match(md, /a person must review the draft/);
  assert.match(md, /Exit codes: 0 report written, 2 /);
  // audit reads MCP configs; it is not the planned discovery of ungated servers.
  assert.match(md, /does not say which servers are behind a gate/);
  assert.doesNotMatch(md, /VS Code/, 'audit does not read VS Code configurations');
});

test('the hook page covers wiring, fail-closed behaviour and its limits', () => {
  const md = page('hook');
  for (const s of ['PreToolUse', '.claude/settings.json', '"onFailure": "block"', '|| exit 2', '--mode shadow', 'undeclared_tool', 'permissionDecision":"deny"', 'cloakpipe ledger export', 'cloakpipe verify', 'Bash_1h', 'mcp__server__tool']) {
    assert.ok(md.includes(s), `hook mentions ${s}`);
  }
  assert.match(md, /It fails closed/);
  assert.match(md, /The hook never approves anything for you/);
  assert.match(md, /tripwire, not a sandbox/);
  assert.match(md, /refuses every call that\s+needs `approval` or `one_of_context`/);
  assert.match(md, /Claude Code only[^\n]*Codex and Cursor have no hook/);
  assert.match(md, /`side_effect: true`[^\n]*the hook refuses to start with it/);
});

test('the decision endpoint is documented as the gate behaves, with what it cannot do', () => {
  const mg = page('mcp-gate');
  const sec = sections(mg).sections.find((s) => s.startsWith("## Decisions for a framework's own tools"));
  assert.ok(sec, 'mcp-gate has the section');
  assert.ok(sec.includes(V016));
  for (const s of ['POST /decide', 'POST /outcome', '"decision":"allow"', '"decision":"deny"', '"decision":"approve"', '"decision":"replay"', 'fail_closed', 'reconcile_before_retry', '`413`', '`404`', 'cloakpipe operations reconcile']) {
    assert.ok(sec.includes(s), `decide section: ${s}`);
  }
  assert.match(sec, /a timeout or an unreachable gate as a denial/);
  assert.match(sec, /It cannot make the framework ask/);
  assert.match(sec, /`--tools-lock` is refused/);
  assert.match(sec, /`--transform pii` is refused/);
  assert.match(sec, /`\/mcp` itself is not served/);
  assert.match(mg, /`GET \/health`[^\n]*badge next">v0\.16<[^\n]*`mode`[^\n]*`tools`/, 'GET /health reports the mode and, with the token, the tools');
  assert.match(page('threat-model'), /gated only if it asks first \(`mcp-proxy --decide`\)/);
});

test('prove has the second pack and infer reads OpenTelemetry traces, both under v0.16', () => {
  const prove = sections(page('prove')).sections.find((s) => s.includes('--pack support-injection'));
  assert.ok(prove && prove.includes(V016), 'the support-injection section carries the v0.16 badge');
  for (const s of ['Look-alike domain', 'Refund on another ticket', 'Unapproved refund', 'Negative refund', 'Subject smuggling', 'Escalation (control)']) assert.ok(prove.includes(s), `pack scenario: ${s}`);
  const infer = sections(page('infer')).sections.find((s) => s.includes('gen_ai.tool.name'));
  assert.ok(infer && infer.includes(V016), 'the OpenTelemetry section carries the v0.16 badge');
  for (const s of ['OTLP/JSON', 'gen_ai.tool.call.arguments', 'cloakpipe.task', 'cloakpipe audit --captures']) assert.ok(infer.includes(s), `infer input: ${s}`);
  assert.match(infer, /Traces carry raw values/);
});

test('the quick start shows the installer and the Linux binaries under v0.16', () => {
  const install = sections(page('quickstart')).sections.find((s) => s.startsWith('## 1. Install'));
  const para = install.split('\n\n').find((b) => b.includes('static binary'));
  assert.ok(para && para.includes(V016), 'the installer paragraph carries the v0.16 badge');
  assert.match(para, /x86_64 or aarch64/);
  assert.match(para, /SHA-256/);
  assert.ok(install.includes('curl -fsSL https://cloakpipe.co/install.sh | sh'));
  assert.match(install, /builds from crates\.io with cargo/, 'says what happens where the release has no binary');
  assert.ok(read('public/install.sh').startsWith('#!/bin/sh'), 'the site serves install.sh');
});

test('sessions, budgets, the loop breaker, per-tool mode and discovery stay planned, now for v0.17', () => {
  const unshipped = /sessions? (?:API|and tasks|token)|step budgets|loop breaker|Per-tool mode|mode per tool|servers that are not behind a gate|Signed releases/i;
  for (const p of [...docPages(), 'src/pages/cloud.astro', 'src/pages/security.astro']) {
    const src = read(p);
    assert.doesNotMatch(src, /Planned · v0\.16/, `${p}: v0.16 is released, nothing is planned for it`);
    // The roadmap is a page of plans; its rows are checked one by one below.
    if (p.endsWith('/roadmap.md')) continue;
    for (const line of src.split('\n').filter((l) => unshipped.test(l))) {
      assert.match(line, /Planned|\bplanned\b|did not ship|were not in it/, `${p}: unshipped work without a planned label: ${line.trim().slice(0, 120)}`);
      assert.doesNotMatch(line, /badge (?:oss|next)">v0\.16<\/span> (?:A )?(?:sessions|call and step|loop breaker)/i, `${p}: unshipped work under the v0.16 badge`);
    }
  }
  const roadmap = page('roadmap');
  for (const feature of ['Dynamic task context', 'Per-tool mode', 'MCP discovery', 'Sessions and tasks', 'Call and step budgets, loop breaker', 'Signed releases and a component list']) {
    const row = roadmap.split('\n').find((l) => l.startsWith(`| ${feature} |`));
    assert.ok(row && row.includes(PLANNED_017), `roadmap: ${feature} is planned for v0.17`);
  }
  assert.match(roadmap, /\*\*v0\.16\.0 shipped on 23 December 2026\*\*[^\n]*`cloakpipe audit`[^\n]*`cloakpipe hook`[^\n]*`mcp-proxy --decide`[^\n]*now planned for v0\.17/);
  assert.match(page('faq'), /Static task context[^\n]*Planned · v0\.17<\/span> A sessions API/);
  assert.match(page('faq'), /Planned · v0\.17<\/span> Call and step budgets per session and a loop breaker/);
  assert.match(read('src/pages/cloud.astro'), /Sessions and tasks, call budgets, loop breaker, MCP discovery', status: 'Planned · v0\.17'/);
  assert.match(read('src/pages/cloud.astro'), /<\/span> in v0\.16\.0<\/h4>/);
});

test('nothing after v0.16.0 is documented as shipped', () => {
  for (const p of docPages()) {
    const src = read(p);
    // Merged on main after the tag, not in the v0.16.0 binary.
    assert.doesNotMatch(src, /--admin-listen|--admin-key-file|cloakpipe sessions (?:create|open|register)/, `${p} describes something v0.16.0 does not ship`);
    // A later release may be named only as a plan: on a line that carries the
    // "Planned · <release>" badge, or says "planned" in words.
    for (const line of src.split('\n').filter((l) => /v0\.(?:1[7-9]|[2-9]\d)/.test(l))) {
      assert.match(line, /badge building">Planned · (?:v0\.\d\d|1\.0)<|\bplanned\b/i, `${p} names a later release without marking it planned: ${line.trim().slice(0, 120)}`);
    }
    assert.doesNotMatch(src, /badge (?:oss|next)">(?:Planned|v0\.(?:1[7-9]|[2-9]\d)|1\.0)</, `${p}: a planned release under a shipped badge`);
  }
});

test('the changelog, the changelog page and /security carry v0.16.0', () => {
  const md = read('src/content/CHANGELOG.md');
  const v016 = md.slice(md.indexOf('## [0.16.0] - 2026-12-23'), md.indexOf('## [0.15.0]'));
  for (const s of ['cloakpipe audit', 'cloakpipe hook', '--decide', 'POST /decide', 'POST /outcome', 'GET /health', 'support-injection', 'OpenTelemetry', 'cloakpipe-gate', 'SHA-256']) assert.ok(v016.includes(s), `0.16.0 has ${s}`);
  assert.doesNotMatch(v016, /loop breaker|step budget/i, 'the 0.16.0 entry has no sessions or budgets');
  const astro = read('src/pages/changelog.astro');
  assert.match(astro, /<strong>v0\.16\.0<\/strong> \(23 December 2026\) adds <code>cloakpipe audit<\/code>/);
  assert.match(astro, /cloakpipe hook/);
  assert.ok(read('src/pages/security.astro').includes("cmd: 'cargo install --locked cloakpipe-cli@0.16.0'"));
});
