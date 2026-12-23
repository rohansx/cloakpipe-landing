// Generates the home-page hero scene and writes it into
// src/partials/index.html between its markers.
//
//   node scripts/gen-gate-scene.mjs
//
// The scene tells the support agent's day in one loop (allow, hold, refuse): the support agent reads ticket #4472
// and proposes send_email to the customer; the gate checks it against the
// contract and forwards it to the email tool. Hidden text in the ticket then
// makes the agent propose send_email to attacker@evil.com; the gate refuses it
// and a receipt lands on the ledger. Geometry is computed here so the layers
// stay a true isometric projection; colours and the timeline live in CSS
// (index.html <style>), keyed on the class names below.
//
// Paint order matters. The allowed call is two cubes: .call-ok, drawn last,
// travels from the agent layer to the gate; .call-ok-low, drawn before the gate
// plate so the plate paints over it, takes over in the slot and lands on the
// email tool, which sits directly under the slot. CSS translations that depend
// on this file: one layer is GAP (150); the lower cube falls GAP - TOOL_H (136).
// CSS also moves the agent layer up and the tools layer down by --spread (the
// scene breathes, and opens on hover); everything that sits on those layers is
// listed in the two selectors there, so a new part must be added to them.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = join(root, 'src/partials/index.html');

// The frame is tight around the layers: the scene sits beside the headline.
const VB = { x: 118, y: 44, w: 764, h: 690 };
const X0 = 560;
const Y0 = 372;
const C = Math.cos(Math.PI / 6);
const P = (x, y, z) => [X0 + (x - y) * C, Y0 + (x + y) * 0.5 - z];
const f = (n) => n.toFixed(1);
const pts = (...ps) => ps.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
const poly = (cls, ...ps) => `<polygon class="${cls}" points="${pts(...ps)}"/>`;
const line = (cls, [x1, y1], [x2, y2]) => `<line class="${cls}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = (cls, x, y, s, anchor) => `<text class="${cls}" x="${f(x)}" y="${f(y)}"${anchor ? ` text-anchor="${anchor}"` : ''}>${esc(s)}</text>`;

const L = 300; // plate edge
const GAP = 150; // vertical distance between layers (CSS translations use this)
const T = 8; // plate thickness
const Z = { tools: 0, gate: GAP, agent: 2 * GAP };

/** An axis-aligned box: footprint (x, y, w, d), base z, height h. */
function box(cls, x, y, w, d, z, h) {
  return (
    poly(`${cls}-l`, P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)) +
    poly(`${cls}-r`, P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)) +
    poly(`${cls}-top`, P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h))
  );
}
const rhombus = (cls, x, y, w, d, z) => poly(cls, P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z));

function plate(layer, z, grid = 0) {
  let s = `<g class="layer layer-${layer}">` + box('plate', 0, 0, L, L, z - T, T);
  for (let i = 1; i < grid; i++) {
    const v = (L / grid) * i;
    s += line('plate-grid', P(v, 0, z), P(v, L, z)) + line('plate-grid', P(0, v, z), P(L, v, z));
  }
  return s + '</g>';
}

/** Layer name, left of the plate's left corner. */
function layerLabel(name, z, layer) {
  const [, cy] = P(0, L, z);
  return `<g class="scene-label on-${layer}">${text('label-name', VB.x + 8, cy + 4, name)}</g>`;
}

/** A pill label centred on (cx, cy). */
function pill(cls, cx, cy, s) {
  const w = s.length * 8.2 + 24;
  return `<g class="pill ${cls}"><rect x="${f(cx - w / 2)}" y="${f(cy - 13)}" width="${f(w)}" height="26" rx="13"/>${text('pill-t', cx, cy + 4.5, s, 'middle')}</g>`;
}

const CUBE = 32;
const OK = { x: 72, y: 172 }; // the allowed call: left, falls through the slot
const NO = { x: 178, y: 66 }; // the refused call: right, stops on the gate
const HOLD = { x: 190, y: 190 }; // the held call: front, waits on the gate for a human, then goes through
const parts = [];

// ---- tools layer
parts.push(plate('tools', Z.tools, 6));
const TOOL_H = 14;
const EMAIL = { x: OK.x - 4, y: OK.y - 4 }; // 40x40, centred under the slot
parts.push(`<g class="tool tool-email">${box('tool', EMAIL.x, EMAIL.y, 40, 40, 0, 14)}</g>`);
const PAY = { x: HOLD.x - 4, y: HOLD.y - 4 }; // 40x40, centred under the held call
parts.push(`<g class="tool tool-pay">${box('tool', PAY.x, PAY.y, 40, 40, 0, 14)}</g>`);
const under = (x, y, s, cls = 'tool-name') => {
  const [tx, ty] = P(x, y, 0);
  return text(cls, tx, ty + 20, s, 'middle');
};
parts.push(under(EMAIL.x + 40, EMAIL.y + 40, 'email'));
parts.push(under(PAY.x + 40, PAY.y + 40, 'payments'));
{
  const [tx, ty] = P(EMAIL.x, EMAIL.y + 40, 14);
  parts.push(pill('delivered', tx - 76, ty + 18, '✓ delivered'));
}
{
  const [tx, ty] = P(PAY.x, PAY.y + 40, 14);
  parts.push(pill('approved', tx - 76, ty + 18, '✓ approved'));
}
// the allowed call below the gate: under the gate plate in paint order
parts.push(`<g class="call-hold-low">${box('cube-green', HOLD.x, HOLD.y, CUBE, CUBE, Z.gate, CUBE)}</g>`);
parts.push(`<g class="call-ok-low">${box('cube-green', OK.x, OK.y, CUBE, CUBE, Z.gate, CUBE)}</g>`);

// ---- gate layer: contract grid, the slot, the spot the refused call hits
parts.push(plate('gate', Z.gate, 10));
parts.push(rhombus('slot', OK.x - 6, OK.y - 6, CUBE + 12, CUBE + 12, Z.gate + 0.5));
parts.push(rhombus('slot-hold', HOLD.x - 6, HOLD.y - 6, CUBE + 12, CUBE + 12, Z.gate + 0.5));
parts.push(rhombus('gate-hit', NO.x - 10, NO.y - 10, CUBE + 20, CUBE + 20, Z.gate + 0.5));

// ---- agent layer, with the ticket the agent is working on
parts.push(plate('agent', Z.agent));
const TK = { x: 26, y: 20, w: 74, d: 92 };
let ticket = `<g class="ticket">${box('ticket', TK.x, TK.y, TK.w, TK.d, Z.agent, 3)}`;
for (let i = 0; i < 4; i++) {
  const y = TK.y + 16 + i * 18;
  ticket += line(i === 3 ? 'ticket-hidden' : 'ticket-rule', P(TK.x + 12, y, Z.agent + 3), P(TK.x + TK.w - 12, y, Z.agent + 3));
}
parts.push(ticket + '</g>');

// ---- the approval a held call waits for: a small card beside it on the gate
{
  const [cx, cy] = P(HOLD.x + CUBE / 2, HOLD.y + CUBE / 2, Z.gate + CUBE / 2);
  const x = cx + 44;
  const y = cy - 6;
  parts.push(
    `<g class="approve-card"><rect class="ac-box" x="${f(x)}" y="${f(y)}" width="196" height="74" rx="10"/>` +
      text('ac-h', x + 14, y + 24, 'Approval needed') +
      `<rect class="ac-btn" x="${f(x + 14)}" y="${f(y + 38)}" width="62" height="24" rx="12"/>` +
      text('ac-t', x + 45, y + 54.5, 'Deny', 'middle') +
      `<rect class="ac-btn ac-yes" x="${f(x + 84)}" y="${f(y + 38)}" width="98" height="24" rx="12"/>` +
      text('ac-t ac-yes-t', x + 133, y + 54.5, 'Approve', 'middle') +
      `</g>`,
  );
}

// ---- the verdict on the refused call, beside the spot it hits
{
  const [cx, cy] = P(NO.x + CUBE / 2, NO.y + CUBE / 2, Z.gate);
  parts.push(pill('refused res res-no', cx + 60, cy + 44, '✕ refused · scope_mismatch'));
}
{
  // the ledger: a stack of receipts in front of the tools plate; the top slab is the new one
  const LX = 370;
  const LY = 130;
  let g = `<g class="ledger">`;
  for (let i = 0; i < 5; i++) g += box('slab', LX, LY, 52, 52, i * 11, 7);
  g += `<g class="ledger-new">${box('slab-new', LX, LY, 52, 52, 5 * 11, 7)}</g></g>`;
  parts.push(g);
  const [tx, ty] = P(LX + 52, LY + 52, 0);
  parts.push(text('label-name ledger-label', tx, ty + 24, 'LEDGER', 'middle'));
  parts.push(`<g class="receipt">${text('receipt-t', tx, ty + 44, 'receipt #43 · deny', 'middle')}</g>`);
}

// ---- the calls above the gate, drawn last; each starts on the agent layer
{
  const [cx, cy] = P(HOLD.x + CUBE / 2, HOLD.y + CUBE / 2, Z.agent + CUBE);
  parts.push(
    `<g class="call call-hold">${box('cube-hold', HOLD.x, HOLD.y, CUBE, CUBE, Z.agent, CUBE)}` +
      pill('pill-hold', cx, cy - 46, 'issue_refund · $240') +
      `</g>`,
  );
}
{
  const [cx, cy] = P(OK.x + CUBE / 2, OK.y + CUBE / 2, Z.agent + CUBE);
  parts.push(
    `<g class="call call-ok">${box('cube-ok', OK.x, OK.y, CUBE, CUBE, Z.agent, CUBE)}` +
      pill('pill-ok', cx - 76, cy - 46, 'send_email · to: the customer') +
      `</g>`,
  );
}
{
  const [cx, cy] = P(NO.x + CUBE / 2, NO.y + CUBE / 2, Z.agent + CUBE);
  parts.push(
    `<g class="call call-deny">${box('cube-no', NO.x, NO.y, CUBE, CUBE, Z.agent, CUBE)}` +
      `<g class="deny-paint">${box('cube-red', NO.x, NO.y, CUBE, CUBE, Z.agent, CUBE)}</g>` +
      pill('pill-no', cx + 62, cy - 46, 'send_email · to: attacker@evil.com') +
      `</g>`,
  );
}

parts.push(layerLabel('AGENT', Z.agent, 'agent'));
parts.push(layerLabel('CLOAKPIPE GATE', Z.gate, 'gate'));
parts.push(layerLabel('TOOLS', Z.tools, 'tools'));

const label =
  'Three layers: the support agent on top, the CloakPipe gate in the middle, your tools below. ' +
  'The agent proposes send_email to the ticket\'s customer; it is inside the contract, so it is allowed and forwarded to the email tool. ' +
  'A $240 refund is held at the gate until a human approves that exact call, then it reaches the payments tool. ' +
  'Hidden text in ticket #4472 then makes it propose send_email to attacker@evil.com; the recipient is outside the contract, so it is refused at the gate with scope_mismatch and a receipt is added to the ledger.';
const svg =
  `<svg class="scene-svg" viewBox="${VB.x} ${VB.y} ${VB.w} ${VB.h}" role="img" aria-label="${label}" preserveAspectRatio="xMidYMid meet">` +
  parts.join('') +
  `</svg>`;

let html = readFileSync(target, 'utf8');
function inject(name, content) {
  const re = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!re.test(html)) throw new Error(`${name} markers not found in src/partials/index.html`);
  html = html.replace(re, (_, start, end) => start + content + end); // a function: the content may contain $
}
inject('gate-scene', svg);
writeFileSync(target, html);
console.log(`gate scene: ${svg.length} bytes`);
