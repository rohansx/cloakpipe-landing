// Content checks for the architecture page, /how-it-works. They read the page
// source (no build needed) and pin the anchors the navigation links to, the
// length, and that every refusal reason it names is one the docs define.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const page = read('src/pages/how-it-works.astro');
// The markup between the layout tags: no frontmatter, no styles.
const body = page.slice(page.indexOf('<Base'), page.indexOf('</Base>'));
// What a reader sees: tags (and so aria-labels and the icon path) removed.
const visible = body.replace(/<[^>]+>/g, ' ').replace(/\{`|`\}/g, ' ');

test('the page has its title, a real description and one h1', () => {
  assert.ok(page.includes("'How CloakPipe works · CloakPipe'"));
  const desc = page.match(/const description =\s*'([^']+)'/);
  assert.ok(desc && desc[1].length >= 80, 'description');
  assert.match(page, /<Base title=\{title\} description=\{description\}/);
  assert.equal(body.match(/<h1[\s>]/g).length, 1, 'one h1');
  assert.match(body, /<h1>How CloakPipe works<\/h1>/);
});

test('the anchors the navigation links to exist, once each', () => {
  for (const id of ['planes', 'model-gateway', 'budgets', 'approvals', 'ledger']) {
    assert.equal(body.split(`id="${id}"`).length - 1, 1, `id="${id}"`);
  }
  const planes = body.slice(body.indexOf('id="planes"'), body.indexOf('id="approvals"'));
  for (const id of ['model-gateway', 'budgets']) assert.ok(planes.includes(`id="${id}"`), `${id} is inside #planes`);
  assert.match(planes, /<figure[^>]*aria-label="[^"]{200,}"/, 'the diagram has a text alternative');
  assert.doesNotMatch(planes, /<img|<svg/, 'the diagram is HTML and CSS');
});

test('no status chips and no status words: the page describes the product in the present tense', () => {
  assert.doesNotMatch(page, /class="[^"]*\b(status|badge|cs-st)\b/, 'no status chips');
  assert.doesNotMatch(visible, /\bplanned\b|unreleased|coming soon|roadmap|\bv0\.\d+/i);
  assert.doesNotMatch(page, /—|&mdash;/, 'no em dashes');
});

test('500 to 700 words of visible copy', () => {
  const words = visible.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
  assert.ok(words >= 500 && words <= 700, `500-700 words, got ${words}`);
});

test('every refusal reason on the page is one the docs define', () => {
  const docs = read('src/pages/docs/mcp-gate.md') + read('src/pages/docs/approvals.md');
  const reasons = [...body.matchAll(/<code>([a-z]+(?:_[a-z]+)+)<\/code>/g)].map((m) => m[1]);
  assert.ok(reasons.length >= 8, `the path names its refusals, got ${reasons.length}`);
  for (const r of reasons) assert.ok(docs.includes('`' + r + '`'), `${r} is in the docs`);
  // The order of the stages is the order the gate docs give.
  const order = ['undeclared_tool', 'scope_mismatch', 'policy_denied', 'approval_required', 'reconcile_before_retry', 'fail_closed'];
  const at = order.map((r) => body.indexOf(`<code>${r}</code>`));
  assert.deepEqual(at, [...at].sort((a, b) => a - b), 'contract, Cedar, approval, side effects, record');
  assert.ok(at.every((i) => i >= 0));
});

test('only real commands, and the links the page promises', () => {
  const cli = Object.keys(JSON.parse(read('test/fixtures/cli-v0.16.json')).commands);
  for (const [, cmd] of body.matchAll(/cloakpipe ([a-z-]+(?: [a-z-]+)?)<\/code>/g)) assert.ok(cli.includes(cmd), `cloakpipe ${cmd}`);
  for (const href of ['/docs/quickstart', '/security']) assert.ok(body.includes(`href="${href}"`), `links ${href}`);
  assert.match(body, /class="btn btn-lg btn-cta" href="https:\/\/app\.cloakpipe\.co\/signup">Get started/);
  assert.match(body, /class="btn btn-lg btn-gh" href=\{GITHUB\}/);
  assert.ok(page.includes("const GITHUB = 'https://github.com/rohansx/cloakpipe'"));
});
