// Content checks for the Cloud and Security pages. They read the page sources
// (no build needed) and pin the claims that must stay true.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

const cloud = read('src/pages/cloud.astro');
const security = read('src/pages/security.astro');
const PAGES = { cloud, security };

// From SECURITY.md in the core repository: the only disclosure channel.
const ADVISORIES = 'https://github.com/rohansx/cloakpipe/security/advisories/new';

test('both pages have a title and a real description', () => {
  assert.ok(cloud.includes("'Cloud and pricing · CloakPipe'"));
  assert.ok(security.includes("'Security · CloakPipe'"));
  for (const [name, src] of Object.entries(PAGES)) {
    const desc = src.match(/const description =\s*'([^']+)'/);
    assert.ok(desc && desc[1].length >= 80, `${name} description`);
    assert.match(src, /<Base title=\{title\} description=\{description\}/, `${name} passes them to the layout`);
    assert.equal(src.match(/<h1[\s>]/g).length, 1, `${name} has one h1`);
  }
});

test('/cloud says Cloud never carries traffic, prices the paid plans, names the MIT pledge', () => {
  assert.ok(cloud.includes('CloakPipe Cloud never carries model or tool traffic'));
  const priced = cloud.split('\n').filter((l) => /\$\d/.test(l));
  assert.ok(priced.length >= 3, 'three paid plans carry a price');
  for (const line of priced) assert.doesNotMatch(line, /planned/i, `price no longer labelled planned: ${line.trim()}`);
  assert.doesNotMatch(cloud, /Not on sale|no checkout/i);
  assert.match(cloud, /The MIT pledge/);
  assert.ok(cloud.includes('No security feature behind a licence.'));
  assert.ok(cloud.includes('Free, MIT'));
  for (const href of ['/waitlist', 'https://app.cloakpipe.co/login', '/docs/quickstart']) {
    assert.ok(cloud.includes(`href="${href}"`), `links ${href}`);
  }
});

test('/security has the six sections in order and one fact strip', () => {
  const ids = [...security.matchAll(/<section class="section cs" id="([a-z-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['holds', 'model', 'supply-chain', 'verify', 'review', 'report']);
  for (const h of [
    'What it holds',
    'What the gate can and cannot stop',
    'How a release is built',
    'Verify it yourself',
    'What a security review will ask',
    'Report a vulnerability',
  ]) {
    assert.ok(security.includes(`<h2>${h}</h2>`), h);
  }
  assert.equal(security.match(/^  \{ h: '[^']+\?', p: /gm).length, 6, 'six review cards');
  assert.equal(security.match(/class="cs-facts"/g).length, 1);
});

test('/security admits what the gate sees and holds, and what is not there yet', () => {
  const flat = security.replace(/\s+/g, ' ');
  for (const said of [
    'reads every tool call',
    'Every tool-call argument and every result, in full.',
    'completed results of side-effecting calls',
    'The upstream headers and listener token you give it.',
    'No third party has reviewed',
    'Nothing is signed with cosign and no SBOM is published.',
    'The v0.15.0 release has no binary attached.',
    'crates.io publishing uses a stored token today.',
    'The release workflow does not run CI again',
    'pinned by version tag, not by commit hash',
    'it catches a damaged download, not a replaced release',
    'Injected text in a result is not detected.',
    'It is not a claim of compliance.',
    'CloakPipe Cloud never carries model or tool traffic.',
    'A Rekor entry is public and permanent.',
    'RFC 3161 timestamp and a Sigstore Rekor entry',
    'The gate fails closed.',
    'No security feature is behind a licence',
  ]) {
    assert.ok(flat.includes(said), said);
  }
  // v0.16.0 shipped without signatures, so signing carries no version.
  assert.match(security, /Sigstore signatures[^\n]*status: 'Planned',/);
  assert.match(security, /External security review[^\n]*status: 'Planned · 1\.0'/);
  assert.match(security, /SHA-256 checksums', status: 'Shipping', note: 'From v0\.16\.0\./);
});

test('/security build steps match the release workflow, and its commands exist', () => {
  for (const step of [
    'ghcr.io/rohansx/cloakpipe',
    'cargo build --release --locked',
    'x86_64 and aarch64',
    'sha256sum writes a .sha256 file',
    'cargo publish --workspace --locked',
  ]) {
    assert.ok(security.includes(step), step);
  }
  assert.ok(security.includes("cmd: 'cargo install --locked cloakpipe-cli@0.16.0'"));
  assert.match(security, /V=v0\.16\.0; F=cloakpipe-\$V-x86_64-unknown-linux-musl\.tar\.gz/);
  assert.ok(security.includes('sha256sum -c $F.sha256'));
  assert.ok(security.includes('cloakpipe verify audit-pack.tar --key <gate public key'));

  // Every cloakpipe command and flag in a code block is in the v0.16.0 CLI.
  const cli = JSON.parse(read('test/fixtures/cli-v0.16.json')).commands;
  const lines = [...security.matchAll(/cmd: (['`])([^'`]+)\1/g)].flatMap((m) => m[2].split('\\n'));
  const ours = lines.filter((l) => l.startsWith('cloakpipe '));
  assert.equal(ours.length, 2);
  for (const line of ours) {
    const words = line.replace(/<[^>]*>/g, '').split(/\s+/).slice(1);
    const two = words.slice(0, 2).join(' ');
    const cmd = cli[two] ? two : words[0];
    assert.ok(cli[cmd], `cloakpipe ${cmd}`);
    for (const flag of words.filter((w) => w.startsWith('--'))) assert.ok(cli[cmd].includes(flag), `${cmd} ${flag}`);
  }
});

test('/security has the disclosure contact and links the docs', () => {
  assert.ok(security.includes(ADVISORIES));
  assert.doesNotMatch(security, /mailto:/, 'SECURITY.md gives no email address');
  assert.doesNotMatch(security, /bounty/i, 'SECURITY.md offers none');
  assert.ok(security.includes('href="/docs/threat-model"'));
  assert.ok(security.includes('href="/docs/keys"'));
  assert.ok(security.includes('href="/docs/evidence"'));
  assert.ok(security.includes('href="/cloud"'));
});

test('pages only name cloakpipe commands that exist in v0.16.0', () => {
  const cli = Object.keys(JSON.parse(read('test/fixtures/cli-v0.16.json')).commands);
  for (const [name, src] of Object.entries(PAGES)) {
    for (const [, cmd] of src.matchAll(/<code>cloakpipe ([a-z-]+(?: [a-z-]+)?)<\/code>/g)) {
      assert.ok(cli.includes(cmd), `${name}: cloakpipe ${cmd}`);
    }
  }
});

test('house rules: no em dash, no banned words, no redirect links, known statuses only', () => {
  for (const [name, src] of Object.entries(PAGES)) {
    assert.doesNotMatch(src, /—|&mdash;/, `${name}: no em dashes`);
    assert.doesNotMatch(src, /unreleased/i, `${name}: never "Unreleased"`);
    assert.doesNotMatch(src, /cloakpipe-cloud/, `${name}: no private repository`);
    assert.doesNotMatch(src, /href="\/(pricing|platform|trust)\b/, `${name}: no links to redirects`);
    for (const [, status] of src.matchAll(/status: '([^']+)'/g)) {
      assert.match(status, /^(Shipping|Partial|Planned|Planned · (v0\.\d\d|1\.0))$/, `${name}: status ${status}`);
    }
  }
});
