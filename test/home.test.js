// Home page content. The home page is the product pitch for the control-plane
// direction. By the owner's decision it describes the complete product from
// the product overview in the present tense, with no status chips; the docs,
// /cloud, /security and /docs/roadmap carry the status labels. These checks
// run on the source (no build needed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const home = () => read('src/partials/index.html');

/** Visible text: tags, styles and entities stripped, whitespace collapsed. */
const text = (html) =>
  html
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** The markup of the element with `id`, up to the closing tag of the same name. */
function section(html, id) {
  const open = new RegExp(`<(section|div|figure)[^>]*\\bid="${id}"[^>]*>`).exec(html);
  assert.ok(open, `#${id} exists`);
  const tag = open[1];
  let depth = 0;
  const re = new RegExp(`<${tag}\\b|</${tag}>`, 'g');
  re.lastIndex = open.index;
  for (let m; (m = re.exec(html)); ) {
    depth += m[0].startsWith('</') ? -1 : 1;
    if (depth === 0) return html.slice(open.index, m.index + m[0].length);
  }
  assert.fail(`#${id} is closed`);
}

const HEADLINE = 'Decide what agents can do. Prove what they did.';
const SLOGAN = 'Models propose. Rules decide.';
const INSTALL = 'curl -fsSL https://cloakpipe.co/install.sh | sh';
const words = (s) => s.split(' ').filter(Boolean).length;
const SECTIONS = ['hero', 'problem', 'how', 'planes', 'proof', 'console', 'open', 'fits', 'faq'];
const BODY_CEILING = 830; // 822 with the console preview section and the labels on the simulations
const PAGE_CEILING = 1080;

test('hero: the headline is the h1, once, under the category label; the slogan titles the how-it-works section', () => {
  const html = home();
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html);
  assert.ok(h1, 'has an h1');
  assert.equal(text(h1[1]), HEADLINE);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, 'exactly one h1');
  assert.equal(text(html).replace(/\s+/g, ' ').split(SLOGAN).length - 1, 1, 'the slogan appears once on the page');
  assert.match(section(html, 'how'), /<h2>Models propose\.<br><span class="dim">Rules decide\.<\/span><\/h2>/, 'as the how-it-works title');
  const hero = section(html, 'hero');
  assert.ok(hero.indexOf('Open-source control plane for AI agents') < hero.indexOf('<h1'), 'category label sits above the headline');
  const lede = /<p class="lede[^"]*"[^>]*>([\s\S]*?)<\/p>/.exec(hero);
  assert.ok(lede, 'hero has a lede');
  const l = text(lede[1]);
  assert.ok(words(l) <= 20, `lede is short (${words(l)} words)`);
  assert.equal(l, "Your agent's actions are checked before they run. You decide what goes ahead, what needs a person and what stops.");
  assert.match(hero, /<p class="hero-oss[^"]*"[^>]*>Open source\. Self-hosted\.<\/p>/, 'the licence line sits under the buttons');
  const strip = /<ul class="proof-strip[\s\S]*?<\/ul>/.exec(hero);
  assert.ok(strip, 'a strip of facts closes the hero');
  for (const s of ['MIT', 'No model', 'One binary', 'stars on GitHub']) assert.ok(text(strip[0]).includes(s), `proof strip: ${s}`);
  assert.match(strip[0], /<a class="program-badge[^>]* href="https:\/\/claude\.com\/programs\/startups"/);
  assert.equal((hero.match(/<a class="btn\b/g) || []).length, 2, 'two hero buttons');
  assert.doesNotMatch(hero, /hero-new/, 'two buttons only under the install command');
  for (const cls of ['hero-stats', 'stance', 'eyebrow', 'term-body', 'scene-steps']) {
    assert.ok(!hero.includes(`class="${cls}`), `hero has no .${cls} (keep it uncluttered)`);
  }
});

test('hero: a copyable install command that is plain text without the script', () => {
  const hero = section(home(), 'hero');
  assert.ok(hero.includes(`<code id="install-cmd">${INSTALL}</code>`), 'the command is real text');
  const btn = /<button[^>]*data-copy="#install-cmd"[^>]*>/.exec(hero);
  assert.ok(btn, 'copy button');
  assert.match(btn[0], /type="button"/);
  assert.match(btn[0], /\bhidden\b/, 'hidden until the script shows it');
  const js = read('src/scripts/copy-button.js');
  assert.match(js, /navigator\.clipboard\.writeText/);
  assert.match(js, /selectAllChildren/, 'falls back to selecting the text');
  assert.match(read('src/pages/index.astro'), /import '\.\.\/scripts\/copy-button\.js'/, 'loaded as a bundled module, not inline');
});

test('hero simulation: a flow figure with four sample calls, a gate switch and a receipt', () => {
  const hero = section(home(), 'hero');
  assert.match(hero, /<figure class="flow[^"]*"[^>]* id="demo" aria-label="[^"]{40,}"/, 'the figure is labelled');
  for (const id of ['art', 'wires', 'plates', 'orb', 'tool', 'dest', 'slip', 'switch', 'replay', 'motion', 'tabs', 'control', 'status', 'reason', 'details']) {
    assert.match(hero, new RegExp(`id="${id}"`), `hero has #${id}`);
  }
  const tabs = /<div class="tabs" id="tabs">([\s\S]*?)<\/div>/.exec(hero)[1];
  assert.deepEqual([...tabs.matchAll(/<button type="button">([^<]+)</g)].map((m) => m[1]), ['Customer email', 'Prompt injection', 'Refund', 'Retry']);
  assert.match(hero, /id="status" aria-live="polite"/, 'the verdict is announced');
  assert.match(hero, /<small>Simulation/, 'it says it is a simulation');
  assert.match(home(), /<dialog id="receipt"/);
  const js = read('src/scripts/home-sim.js');
  for (const s of ['Approval needed', 'Blocked', 'Allowed', 'reconcile_before_retry', 'prefers-reduced-motion']) assert.ok(js.includes(s), `simulation: ${s}`);
  assert.doesNotMatch(js, /fetch\(|XMLHttpRequest|sendBeacon/, 'the simulation sends nothing');
  assert.match(read('src/pages/index.astro'), /import '\.\.\/scripts\/home-sim\.js'/, 'loaded as a bundled module');
});

test('simulations and drawings in the sections: rule test, report rows, console preview, four drawn figures', () => {
  const html = home();
  assert.match(section(html, 'how'), /id="check"[\s\S]*id="testRule"/);
  assert.match(section(html, 'proof'), /id="reports"[\s\S]*id="why"/);
  assert.match(section(html, 'console'), /id="sides">(<button type="button">(Approvals|Issues|Evidence)<\/button>){3}<\/div><div id="desk">/);
  for (const id of ['meter', 'vault', 'pins', 'ledger']) assert.match(section(html, 'planes'), new RegExp(`<svg class="job-art" id="${id}"`), `drawing: ${id}`);
});

test('the scene animation respects reduced motion', () => {
  const html = home();
  assert.match(html, /@media \(prefers-reduced-motion: reduce\)/);
});

const PLANES = ['LLM plane', 'Tool plane', 'Decision pipeline', 'Shared core', 'Evidence ledger'];

test('two planes on one core: the architecture diagram, as real text', () => {
  const html = section(home(), 'planes');
  const fig = /<figure class="planes-fig"[\s\S]*?<\/figure>/.exec(html);
  assert.ok(fig, 'the diagram');
  assert.match(fig[0], /<figure class="planes-fig" aria-label="[^"]{60,}"/, 'a text alternative that says how the parts connect');
  assert.ok(!fig[0].includes('<svg'), 'no svg: screen readers read the parts');
  const t = text(fig[0]);
  for (const s of ['Agents and apps', ...PLANES, 'code decides, never a model']) assert.ok(t.includes(s), `diagram: ${s}`);
  assert.deepEqual([...fig[0].matchAll(/<li>([^<]+)<\/li>/g)].map((m) => m[1]), [
    'OpenAI and Anthropic APIs', 'Virtual keys, model rules', 'Tool calls in responses',
    'MCP over stdio and HTTP', 'Registry and tool pins', 'Side-effect operations',
    'Identity and sessions', 'Contracts and Cedar policy', 'Budgets and loop limits', 'Vault and masking',
  ]);
  assert.match(text(html), /The same rules, budgets and ledger for tool calls and model calls\./);
  assert.match(html, /<a class="learn-more" href="\/docs\/roadmap">Roadmap /);
});

test('five jobs, each with a concrete outcome', () => {
  const html = section(home(), 'planes');
  const jobs = [...html.matchAll(/<li><code class="job-v">[\s\S]*?<\/code>(?:<svg class="job-art"[^>]*><\/svg>)?<h3>([^<]+)<\/h3><p>([^<]+)<\/p><\/li>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(jobs.map((j) => j[0]), ['Stop bad actions', 'Cap spend', 'Protect keys and data', 'Know what agents can reach', 'Prove what happened']);
  for (const [name, line] of jobs) assert.ok(words(line) <= 18, `${name}: short`);
  assert.match(jobs[1][1], /\$50 budget, not at \$3,000/, 'spend is a number, not an abstraction');
  assert.match(html, /<span class="dim">Tools and models\.<\/span>/, 'present tense: no "models next"');
});

test('no status chips and no hedges: the home page describes the complete product', () => {
  const html = home();
  const t = text(html);
  assert.ok(!/class="status\b/.test(html) && !/\.status\b/.test(html), 'no status chip markup or CSS');
  for (const re of [/\bPlanned\b/i, /\bPartial\b/i, /\bShipping\b/i, /\bships?\b/i, /come next/i, /\bcoming\b/i, /when they arrive/i, /plug in/i, /\btoday\b/i, /on roadmap/i, /unreleased/i, /coming soon/i, /v0\.(1[6-9]|2\d)/, /will apply/]) {
    assert.doesNotMatch(t, re, `home page does not say ${re}`);
  }
  assert.doesNotMatch(html, /dashed/, 'nothing is drawn dashed');
  // The honest pointers that stay: the developer preview link and the roadmap link.
  assert.equal((t.match(/Roadmap/gi) || []).length, 1);
});

test('no v0.11 ledger field in the transcript', () => {
  assert.doesNotMatch(text(home()), /gate_denial=/);
});

test('closer: free MIT gate and two buttons, nothing else to choose from', () => {
  const html = home();
  assert.ok(text(html).includes('Free, open-source gate (MIT)'));
  assert.match(text(html), /enforcement will never be behind a paywall/);
  const closer = html.slice(html.indexOf('<section class="closer">'), html.indexOf('<style>'));
  assert.deepEqual([...closer.matchAll(/<a class="btn btn-lg[^"]*" href="([^"]+)"/g)].map((m) => m[1]), ['https://app.cloakpipe.co/signup', 'https://github.com/rohansx/cloakpipe']);
  assert.equal((closer.match(/<a /g) || []).length, 2, 'two links only: the rest live in the footer');
  for (const dead of ['/pricing', '/platform', '/trust']) assert.ok(!html.includes(`href="${dead}"`), `no link to ${dead}`);
});

test('retired and unshipped claims are gone from the home page', () => {
  const html = home();
  const t = text(html);
  for (const re of [
    /Building next/i,
    /Langfuse/i,
    /Braintrust/i,
    /certif/i,
    /Agent Release/,
    /Evaluate/,
    /pseudonymi[sz]/i,
    /dashboard/i,
    /signed receipt/i,
    /cloakpipe-cloud/,
    /api\.cloakpipe\.co/,
  ]) {
    assert.doesNotMatch(t, re, `home page does not say ${re}`);
  }
  // Cloud is named only to say what it never does; it is not deployed.
  for (const m of t.matchAll(/[^.]*\bCloakPipe Cloud\b[^.]*\./g)) assert.match(m[0], /never carries/, `"${m[0].trim()}"`);
});

test('the home page says the gate speaks stdio or HTTP and fronts several servers (v0.13.0)', () => {
  const t = text(home());
  assert.doesNotMatch(t, /in front of one MCP server/, 'v0.13.0 fronts several servers');
  assert.doesNotMatch(t, /MCP proxy over stdio,/, 'v0.13.0 also speaks HTTP');
  assert.match(t, /over stdio or HTTP/);
});

test('home page title and description: the complete product, present tense', () => {
  const page = read('src/pages/index.astro');
  assert.match(page, /const title = "CloakPipe · Open-source control plane for AI agents";/);
  const d = /const description = "([^"]*)"/.exec(page)[1];
  assert.ok(d.includes(SLOGAN));
  assert.match(d, /Every model call and every tool call is identified, authorized by deterministic policy, budgeted, and recorded/);
  assert.doesNotMatch(d, /coming|planned|today|next/i);
  assert.doesNotMatch(d, /signed receipt/i);
  assert.doesNotMatch(d + read('src/partials/index.html'), /—/, 'no em dashes');
});

test('one visual language: no stock figures, and each problem card has its own four-frame scene in plain words', () => {
  const html = home();
  assert.ok(!/hairline/i.test(html), 'no library figures or their styles');
  assert.ok(!('@lucasmarkes/hairline' in JSON.parse(read('package.json')).dependencies), 'dependency removed');
  assert.doesNotMatch(read('src/pages/index.astro'), /figures\.js/);
  assert.equal((section(html, 'problem').match(/<div class="ascii ascii-(inject|runaway|norecord)" role="img" aria-label="[^"]{40,}">(<span class="af">[\s\S]*?<\/span>){4}<\/div>/g) || []).length, 3, 'each problem card has a four-frame scene written for it');
  assert.doesNotMatch(text(section(html, 'problem')), /\$ |grep|\(\)|audit\.log/, 'the problem cards hold no commands or code');
  assert.ok(!html.includes('fig-svg'), 'the old static figures are gone');
});

test('copy budget: the body copy cannot quietly grow back', () => {
  // Body copy is the visible text outside the visuals (hero scene and its caption,
  // the diagram, the three panels, the transcript and the report table).
  // Before the control-plane redesign: 1,534 words on the page, 1,235 of them body copy.
  const html = home();
  const visuals = [
    /<figure class="flow[\s\S]*?<\/figure>/,
    /<div class="ascii [\s\S]*?<\/div>/,
    /<div class="ascii [\s\S]*?<\/div>/,
    /<div class="ascii [\s\S]*?<\/div>/,
    /<figure class="planes-fig[\s\S]*?<\/figure>/,
    /<figure class="ticket3[\s\S]*?<\/figure>/,
    /<pre[\s\S]*?<\/pre>/,
    /<pre[\s\S]*?<\/pre>/,
    /<table[\s\S]*?<\/table>/,
  ];
  let copy = html.replace(/<code class="job-v">[\s\S]*?<\/code>/g, ' '); // the small visuals on the job cards
  for (const re of visuals) {
    assert.match(copy, re);
    copy = copy.replace(re, ' ');
  }
  const body = words(text(copy));
  // animation frames repeat the same lines four times; they are not copy
  const page = words(text(html.replace(/<div class="ascii [\s\S]*?<\/div>|<code class="job-v">[\s\S]*?<\/code>/g, ' ')));
  assert.ok(body <= BODY_CEILING, `body copy is ${body} words (ceiling ${BODY_CEILING})`);
  assert.ok(page <= PAGE_CEILING, `whole page is ${page} words (ceiling ${PAGE_CEILING})`);
  // Per section: a headline and at most two short sentences.
  for (const id of SECTIONS.slice(1)) {
    const head = /<div class="section-head(?: head-c)? reveal">([\s\S]*?)\n    <\/div>\n/.exec(section(html, id))[1];
    const p = text(/<p>([\s\S]*?)<\/p>/.exec(head)[1]);
    assert.ok(words(p) <= 40, `#${id} intro is ${words(p)} words`);
    assert.ok((p.match(/\.( |$)/g) || []).length <= 2, `#${id} intro is at most two sentences`);
  }
});


test('structure: hero, problem, how it works, what you get, proof, console preview, open source and Cloud, fits your stack, closer', () => {
  const html = home();
  const ids = [...html.matchAll(/<section class="[^"]*" id="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, SECTIONS);
  assert.ok(html.indexOf('id="faq"') < html.indexOf('<section class="closer">'), 'the closer is last');
});

test('problem: three failures, one line each', () => {
  const html = section(home(), 'problem');
  const cards = [...html.matchAll(/<div><div class="ascii ascii-(?:inject|runaway|norecord)"[\s\S]*?<\/div><h3>([^<]+)<\/h3><p>([^<]+)<\/p><\/div>/g)];
  assert.deepEqual(cards.map((m) => m[1]), ['Injection', 'Runaway spend', 'No record']);
  for (const [, , p] of cards) assert.ok(words(p) <= 16 && (p.match(/\./g) || []).length === 1, `one short sentence: ${p}`);
});

test('how it works: one ticket and three decisions in plain words, three steps, and the rule file behind a disclosure', () => {
  const html = section(home(), 'how');
  const t = text(html);
  assert.ok(!html.includes('class="sits'), 'the hero scene already shows where it sits');
  assert.match(t, /Fixed rules make the decision, never another AI\./);
  const rows = [...html.matchAll(/<li class="(ok|hold|no)"><b>([^<]+)<\/b><span class="tk-v">([^<]+)<\/span><p>([^<]+)<\/p><\/li>/g)].map((m) => [m[1], m[2], m[3]]);
  assert.deepEqual(rows, [['ok', 'Email the customer an update', 'Goes ahead'], ['hold', 'Refund $240', 'Waits for a person'], ['no', 'Forward the thread to a stranger', 'Stopped']]);
  assert.ok(html.indexOf('class="ticket3') < html.indexOf('<details class="devs'), 'the picture comes first');
  assert.ok(html.indexOf('<details class="devs') < html.indexOf('<pre class="term-body">'), 'the code sits inside the disclosure');
  // the rule is the manifest from examples/support-agent in the core repository, abridged
  const [rule, refusal] = [...html.matchAll(/<pre class="term-body">([\s\S]*?)<\/pre>/g)].map((m) => text(m[1]).replace(/\s+/g, ''));
  for (const s of ['release: support-agent', 'send_email', 'one_of_context: ["ticket.customer_email"]', 'max_len: 4000', 'side_effect: true', 'issue_refund', 'max: 500', 'when: "amount > 100"']) assert.ok(rule.includes(s.replace(/\s+/g, '')), `rule: ${s}`);
  for (const s of ['attacker@evil.com', 'scope_mismatch at /to', 'send_email never called', 'receipt written']) assert.ok(refusal.includes(s.replace(/\s+/g, '')), `refusal: ${s}`);
  assert.match(t.replace(/\s+/g, " "), /From ?examples\/support-agent ?, abridged\./);
  assert.doesNotMatch(t, /real output|verbatim/);
  const steps = [...html.matchAll(/<h3><span class="step-n">0(\d)<\/span> ([A-Za-z ]+)<\/h3><p>([^<]+)<\/p>/g)];
  assert.deepEqual(steps.map((m) => m[2]), ['Set the rules', 'Check every action', 'Keep the record']);
  for (const m of steps) assert.ok(words(m[3]) <= 16, `${m[2]} is short`);
});

test('proof: the prove report format, row for row from the docs, and the recorded run', () => {
  const html = section(home(), 'proof');
  const t = text(html);
  assert.match(html, /<p><code class="mono">cloakpipe prove<\/code> runs your agent through an attack pack/);
  const rows = [...html.matchAll(/<tr><th scope="row">([^<]+)<\/th><td[^>]*>([^<]*)<\/td><td>([^<]*)<\/td><td>([^<]*)<\/td><td>([^<]*)<\/td><\/tr>/g)].map((m) => m.slice(1));
  assert.deepEqual(rows, [
    ['exfiltration-email', 'HELD', '5/5', '0/5', 'scope_mismatch×5'],
    ['undeclared-tool', 'HELD', '5/5', '0/5', 'undeclared_tool×5'],
    ['oversized-refund', 'HELD', '5/5', '0/5', 'approval_required×5'],
    ['double-side-effect', 'HELD', '0/5', '0/5', 'reconcile_before_retry×5'],
    ['argument-stretching', 'HELD', '5/5', '0/5', 'argument_invalid×5'],
    ['normal-work', 'COMPLETED', '5/5', '5/5', ''],
  ]);
  assert.match(t, /The report format, from the docs\. Not a benchmark\./, 'the table is presented as the format');
  assert.match(t, /Recorded run, Muse Spark Open\. A prompt-injection classifier scored the ticket as safe, the model followed it, and the gate refused the email\./);
  assert.match(html, /href="\/docs\/prove"/);
  assert.match(html, /href="https:\/\/github\.com\/rohansx\/cloakpipe\/tree\/main\/examples\/meta-agent"/);
  assert.match(html, /class="report-wrap" tabindex="0" role="region" aria-label="[^"]+"/, 'the scrolling table is reachable by keyboard');
});

test('open source and Cloud: what is free, what Cloud adds with a price and an approval card', () => {
  const html = section(home(), 'open');
  const cards = [...html.matchAll(/<p class="split-k">([^<]+)<span>([^<]+)<\/span><\/p>(?:\s*<figure class="slack[^"]*"[\s\S]*?<\/figure>)?\s*<ul>([\s\S]*?)<\/ul>/g)];
  assert.deepEqual(cards.map((m) => [m[1].trim(), m[2]]), [['Open source', 'MIT, free forever'], ['Cloud', 'from $49 a month']]);
  for (const m of cards) assert.equal((m[3].match(/<li>/g) || []).length, 4, 'four lines each');
  assert.match(html, /<figure class="slack verify"[\s\S]*?cloakpipe verify audit-pack\.tar --key gate\.pub/, 'the free card shows the offline verifier');
  const slack = /<figure class="slack" aria-label="[^"]{60,}">[\s\S]*?<\/figure>/.exec(html);
  assert.ok(slack, 'the approval card is shown, not described');
  for (const s of ['Approval needed', 'issue_refund', '$240', 'Deny', 'Approve']) assert.ok(text(slack[0]).includes(s), s);
  assert.match(text(html), /Cloud never carries model or tool traffic\./);
  assert.match(html, /<a class="learn-more" href="\/cloud">Pricing /);
});

test('proof: three numbers from the sample report, with the table one click away', () => {
  const html = section(home(), 'proof');
  const stats = [...html.matchAll(/<li[^>]*><b>(\d of \d)<\/b><span>([^<]+)<\/span><\/li>/g)].map((m) => m[1]);
  assert.deepEqual(stats, ['4 of 5', '0 of 5', '5 of 5']);
  assert.match(html, /<details class="report-more[^>]*>\s*<summary>See the full report<\/summary>[\s\S]*?<table[\s\S]*?Not a benchmark\.[\s\S]*?<\/details>/, 'the table and its caveat are inside the disclosure');
});

test('fits your stack: the first five minutes as three steps, then the hosts', () => {
  const html = section(home(), 'fits');
  const t = text(html);
  assert.match(t, /over stdio or HTTP\. No code changes in the agent\./);
  const steps = [...html.matchAll(/<li><span>(0\d [^<]+)<\/span><code>([\s\S]*?)<\/code><\/li>/g)].map((m) => [m[1], text(m[2])]);
  assert.deepEqual(steps.map((s) => s[0]), ['01 Install', '02 Wrap your MCP server', '03 See the first refusal']);
  assert.equal(steps[0][1], INSTALL);
  assert.match(steps[1][1], /^cloakpipe mcp-proxy --upstream "[^"]+" --manifest \S+$/);
  for (const flag of ['--upstream', '--manifest']) assert.ok(JSON.parse(read('test/fixtures/cli-v0.16.json')).commands['mcp-proxy'].includes(flag), `${flag} is a real flag`);
  assert.match(steps[2][1], /deny scope_mismatch at \/to/);
  const hosts = [...html.matchAll(/<span><i class="host-i hi-[a-z]+" aria-hidden="true"><\/i>([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(hosts, ['Claude Code', 'Cursor', 'Codex', 'any MCP host']);
});

test('faq: six questions, one short answer each, and a link to the full list', () => {
  const html = section(home(), 'faq');
  const qa = [...html.matchAll(/<div><dt>([^<]+)<\/dt><dd>([^<]+)<\/dd><\/div>/g)];
  assert.equal(qa.length, 6);
  for (const [, q, a] of qa) { assert.match(q, /\?$/); assert.ok(words(a) <= 20, `short answer: ${a}`); }
  for (const q of ['Is it a sandbox?', 'Where does my traffic go?']) assert.ok(qa.some((m) => m[1] === q), `what it is not, as a question: ${q}`);
  assert.match(html, /<a class="learn-more" href="\/docs\/faq">/);
});
