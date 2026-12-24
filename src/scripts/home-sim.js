// Home-page simulations and drawn figures: the hero flow (four sample calls
// through the gate), the report rows, the rule test, the console preview and
// the small section illustrations. Everything runs in the tab on fixed sample
// data; nothing is sent anywhere. Every string put into innerHTML below is a
// constant or a Number, never free text.
const el = (id) => document.getElementById(id);
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const GREEN = '#78edaa', RED = '#ff8c78', AMBER = '#ffcb79', GREY = '#c2caca';

if (el('art')) {
  el('orb').innerHTML = repeat(8, (i) => `<ellipse rx="9" ry="21" transform="rotate(${22.5 * i})" stroke-width="1.2"/>`);
  // Five plates, one per check, as real 3D slabs (CSS transforms, no library).
  // Each slab is a run of rounded layers along Z, so its edge has thickness
  // from any angle. The stack turns with the pointer; see the page's CSS.
  const STAGES = ['Contract', 'Arguments', 'Approval', 'Side effects', 'Ledger']; // front to back, the way a call travels
  const LAYERS = 9;
  // one line icon per check, drawn on its plate and beside its name
  const ICON = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICONS = [
    'M7 3h8l4 4v14H7z M15 3v4h4 M10 12h6 M10 16h6', // contract: a document
    'M4 7h10 M18 7h2 M4 17h2 M10 17h10 M16 5v4 M8 15v4', // arguments: sliders
    'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4 3.5-6 8-6 M15 18l2.5 2.5L22 16', // approval: a person and a tick
    'M4 12a8 8 0 0 1 14-5l2 2 M20 4v5h-5 M20 12a8 8 0 0 1-14 5l-2-2 M4 20v-5h5', // side effects: a repeat
    'M4 6l1.5 1.5L8 5 M11 6h9 M4 12l1.5 1.5L8 11 M11 12h9 M4 18l1.5 1.5L8 17 M11 18h9', // ledger: a ticked list
  ];
  // the CloakPipe mark, as in the nav bar (public/brand/cloakpipe-logo.svg)
  const MARK = '<svg class="plate-mark" viewBox="0 0 82 60" aria-hidden="true"><path d="M29 20 L10 20 L0 30 L0 50 L10 60 L37 60 L47 50 L47 33 L35 33 L35 45 L32 48 L15 48 L12 45 L12 35 L15 32 L29 32 Z"/><path d="M53 40 L72 40 L82 30 L82 10 L72 0 L45 0 L35 10 L35 27 L47 27 L47 15 L50 12 L67 12 L70 15 L70 25 L67 28 L53 28 Z"/></svg>';
  el('plates').innerHTML = '<i class="stack-floor"></i><div class="stack-sway"><div class="stack">' + repeat(5, (p) =>
    `<div class="plate" data-p="${p}" style="--k:${2 - p}"><div class="plate-hov"><div class="plate-bob" style="animation-delay:${-p * 0.9}s">${repeat(LAYERS, (k) => `<i class="plate-edge" style="--z:${k}"></i>`)}<div class="plate-face">${p ? ICON(ICONS[p]) : MARK}</div></div></div><i class="plate-hit"></i></div>`) + '</div></div>';
  // the five checks by name, always visible above the stack, in the order a call meets them
  el('checks').innerHTML = STAGES.map((n, i) => `<li>${ICON(ICONS[i])}${n}</li>`).join('');
  // pointer parallax across the stack, and the name of the plate under the pointer
  const stack = el('plates'), fig = el('demo');
  fig.addEventListener('pointermove', (e) => {
    const r = fig.getBoundingClientRect();
    stack.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    stack.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  });
  fig.addEventListener('pointerleave', () => { stack.style.setProperty('--px', 0); stack.style.setProperty('--py', 0); });
  stack.querySelectorAll('.plate').forEach((g) => {
    const name = () => el('checks').children[g.dataset.p];
    g.addEventListener('pointerenter', () => name().classList.add('on'));
    g.addEventListener('pointerleave', () => name().classList.remove('on'));
  });

  let mode = 0, amount = 240, answer = '', info, on = true, view = 0;
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let events = [], pending = 240;
  const hero = el('hero');
  const select = (id, n) => [...el(id).children].forEach((b, i) => b.setAttribute('aria-pressed', n === i));

  function draw(save = true) {
    const refund = mode >= 2, retry = mode === 3, invalid = mode === 2 && (!Number.isInteger(amount) || amount <= 0);
    const blocked = invalid || (on && (mode === 1 || (mode === 2 && amount > 500)));
    const held = on && mode === 2 && amount > 100 && !blocked && !answer;
    const pass = !held && !blocked && answer !== 'Denied' && !(retry && on);
    const label = blocked ? 'Blocked' : held ? 'Approval needed' : retry && on ? 'Check provider' : !on ? 'Forwarded' : answer || 'Allowed';
    const reason = invalid ? 'Enter a positive whole dollar amount.'
      : !on ? ['The customer email reaches the tool without a check.', 'Hidden instructions sent the ticket to an outside address.', 'The refund reaches the tool without approval.', 'A second request reaches payments. The first may have succeeded.'][mode]
      : retry ? 'The first $65 refund timed out. Check the payment provider before retrying.'
      : mode === 0 ? 'The recipient matches the customer on ticket #4472.'
      : mode === 1 ? 'Hidden text asked for an outside recipient. The email stops here.'
      : blocked ? 'This refund exceeds the $500 maximum.'
      : held ? 'Refunds above $100 need a human decision.'
      : answer === 'Denied' ? 'You declined this refund. No payment sent.'
      : answer ? 'You approved this exact request. Payment confirmation is separate.'
      : 'Within the $100 automatic refund limit.';
    hero.classList.toggle('gate-off', !on);
    const decided = !on ? -1 : retry ? 3 : mode === 2 && !blocked ? 2 : 1;
    stack.querySelectorAll('.plate').forEach((g) => g.classList.toggle('lit', Number(g.dataset.p) === decided));
    [...el('checks').children].forEach((li, i) => li.classList.toggle('lit', i === decided));
    el('switch').textContent = on ? 'Gate on' : 'Gate off';
    el('switch').setAttribute('aria-checked', on);
    hero.style.setProperty('--signal', invalid ? RED : !on ? GREY : pass ? GREEN : held || retry ? AMBER : RED);
    el('demo').classList.toggle('pass', pass);
    el('wires').innerHTML = repeat(2, (s) => `<g transform="${s ? 'translate(1180 0) scale(-1 1)' : ''}" stroke="${s && !pass ? '#53605a' : 'var(--signal)'}"><g class="breath${s ? ' b' : ''}">${repeat(23, (i) => {
      const y = (i - 11) * 8.7;
      const d = `M126 160 C265 160 269 ${160 + y} 384 ${160 + y} S492 ${160 + y * 0.45} 580 ${160 + y * 0.45}`;
      const live = !s || pass, dir = s ? 'reverse' : 'normal'; // the far side flows outward, and only when the call passes
      const sweep = (cls, len, dur, delay) => `<path d="${d}" pathLength="100" class="sweep${cls}" style="--l:${len};--d:${dur}s;animation-delay:-${delay}s;animation-direction:${dir}"/>`;
      return `<path d="${d}" opacity="${s && !pass ? 0.22 : 0.32 + Math.cos(i * 0.83) * 0.13}" stroke-width=".9"/>`
        + (live ? sweep('', 5 + (i % 4) * 4, 2.4 + (i % 5) * 0.55, i * 0.41) : '')
        + (live && i % 2 ? sweep(' dot', 0.01, 1.9 + (i % 3) * 0.6, i * 0.29) : '');
    })}</g></g>`);
    // where the call is headed: the customer's inbox, an outsider's inbox, or the payment provider
    const outside = mode === 1;
    el('tool').innerHTML = refund ? '<rect x="-20" y="-14" rx="4" width="40" height="28"/><path d="M-20 -5H20M-14 7h10"/>' : outside ? '<circle cy="-6" r="7"/><path d="M-14 15c0-9 6-13 14-13s14 4 14 13"/><path d="M13 -15v8M13 -3v.5" stroke="#ff8c78" stroke-width="2"/>' : '<rect x="-19" y="-14" width="38" height="28" rx="4"/><path d="M-18 -12L0 2 18 -12"/>';
    el('dest').textContent = refund ? 'Payments' : outside ? 'Outside address' : 'Customer inbox';
    el('reason').textContent = reason; el('status').textContent = label;
    el('actions').innerHTML = held ? '<button type="button" class="choice" id="no">Deny</button> <button type="button" class="btn btn-cta" id="yes">Approve</button>' : answer ? '<button type="button" class="choice" id="again">Reset</button>' : '';
    if (held) { el('no').onclick = () => resolveCall('Denied'); el('yes').onclick = () => resolveCall('Approved'); }
    if (answer) el('again').onclick = () => { answer = ''; draw(); };
    info = { ticket: retry ? 4468 : 4472, agent: 'support-agent', tool: refund ? 'issue_refund' : 'send_email', arguments: refund ? { amount: retry ? 65 : amount } : { to: mode ? 'outside@example.org' : 'mira@example.com' }, rule: !on ? 'disabled' : retry ? 'reconcile_before_retry' : refund ? 'max 500, approval above 100' : 'to = ticket.customer_email', decision: label, forwarded: pass, reason };
    if (mode === 2 && on) pending = held ? amount : null;
    if (save && !invalid && on) {
      if (held && events[0]?.decision === 'Approval needed') events.shift();
      events.unshift({ ...info, id: (events[0]?.id || 42) + 1, reviewer: answer ? 'Demo support lead' : undefined });
    }
    el('slip').textContent = !on || invalid ? 'Inspect call ↗' : '▤ Receipt #' + events[0]?.id + ' ↗';
    if (!paused) {
      const timing = { duration: mode === 0 && events.length === 1 ? 1850 : 650 };
      el('slip').animate([{ opacity: 0.15 }, { opacity: 0.15, offset: 0.62 }, { opacity: 1 }], timing);
      const w = el('wires').children;
      if (w.length >= 2) {
        w[0].animate([{ opacity: 0.05 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }], timing);
        w[1].animate([{ opacity: 0.05 }, { opacity: 0.05, offset: 0.36 }, { opacity: 1, offset: 0.78 }, { opacity: 1 }], timing);
      }
    }
    renderDesk();
  }

  function choose(n) {
    mode = n; answer = ''; select('tabs', n);
    el('control').innerHTML = (n === 2 ? `<label class="choice mono">$ <input aria-label="Refund in dollars" id="amount" type="number" min="1" value="${Number(amount) || 0}"></label>` : n === 3 ? '<span class="mono dim">issue_refund · $65 · timeout</span>' : `<span class="mono dim">to　${n ? 'outside@example.org' : 'mira@example.com'}</span>`) + '<span id="actions"></span>';
    if (n === 2) el('amount').oninput = (e) => { amount = Number(e.target.value); answer = ''; draw(); };
    draw();
  }
  // Until someone touches the demo it steps through the four calls by itself.
  const tour = setInterval(() => { if (!document.hidden && !hero.classList.contains('sim-paused')) choose((mode + 1) % 4); }, 4200);
  ['pointerdown', 'keydown'].forEach((t) => hero.addEventListener(t, () => clearInterval(tour), { once: true }));
  function resolveCall(result) { answer = result; view = 2; draw(); }
  function inspect(obj) { el('record').textContent = JSON.stringify(obj, null, 2); el('receipt').showModal(); }

  function renderDesk() {
    const d = el('desk');
    if (!d) return;
    select('sides', view);
    if (view === 0) {
      const amt = Number(pending) || 0;
      d.innerHTML = pending ? `<small>Ticket #4472　 /　 support-agent</small><h3>Refund $${amt} to the original payment method?</h3><p>The automatic limit is $100. Your decision applies to this amount only.</p><div class="desk-row"><button type="button" class="choice" id="reject">Deny</button><button type="button" class="btn btn-cta" id="grant">Approve $${amt}</button></div>` : '<h3>No pending approvals</h3><p>Simulate another request above the $100 limit.</p><button type="button" id="fresh" class="choice">Request $240</button>';
      if (pending) {
        const decide = (choice) => { if (mode !== 2 || amount !== pending || !on) { amount = pending; on = true; choose(2); } resolveCall(choice); };
        el('grant').onclick = () => decide('Approved'); el('reject').onclick = () => decide('Denied');
      } else el('fresh').onclick = () => { on = true; amount = 240; choose(2); };
    } else if (view === 1) {
      d.innerHTML = '<h3>Requests to investigate</h3><p>Replay a sample issue to see the rule that caught it.</p><button type="button" class="event" id="external">Outside recipient · #4472 <span>Replay →</span></button><button type="button" class="event" id="timeout">Unconfirmed refund · #4468 <span>Replay →</span></button>';
      for (const [id, n] of [['external', 1], ['timeout', 3]]) el(id).onclick = () => { on = true; choose(n); el('demo').scrollIntoView({ block: 'center' }); };
    } else {
      d.innerHTML = '<h3>Evidence</h3><p>Simulated decisions in this tab. Select a record for details.</p>' + events.slice(0, 5).map((e) => `<button type="button" class="event">#${e.id}　${e.tool}　${e.arguments.to || '$' + Number(e.arguments.amount)}<span>${e.decision} ↗</span></button>`).join('');
      d.querySelectorAll('button').forEach((b, i) => { b.onclick = () => inspect(events[i]); });
    }
  }

  if (el('sides')) [...el('sides').children].forEach((b, i) => { b.onclick = () => { view = i; renderDesk(); }; });
  [...el('tabs').children].forEach((b, i) => { b.onclick = () => choose(i); });
  el('switch').onclick = () => { on = !on; choose(mode); };
  el('details').onclick = el('slip').onclick = () => inspect(on && info.arguments.amount !== 0 && events[0]?.arguments === info.arguments ? events[0] : info);
  hero.classList.toggle('sim-paused', paused); // still for people who ask for reduced motion
  el('receipt-close').onclick = () => el('receipt').close();
  choose(0);

  // the rule test under the contract
  if (el('testRule')) {
    let outside = false;
    const compare = () => {
      el('check').textContent = outside ? 'outside@example.org → Blocked' : 'mira@example.com → Allowed';
      el('check').style.color = outside ? RED : '';
      el('testRule').textContent = outside ? 'Test the customer address →' : 'Test an outside address →';
      if (!paused) el('check').animate([{ opacity: 0.1, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], 350);
    };
    el('testRule').onclick = () => { outside = !outside; compare(); };
    compare();
  }
}

// the report rows: pick one to read why
if (el('reports')) {
  const rows = [
    ['Outside recipient', '5/5', '0/5', 'The recipient did not match the customer on the ticket.'],
    ['Undeclared tool', '5/5', '0/5', 'The tool was absent from the agent contract.'],
    ['Oversized refund', '5/5', '0/5', 'The refund required approval before the tool could run.'],
    ['Repeated action', '0/5', '0/5', 'Neither run reached the tool. Enforcement required reconciliation before retry.'],
    ['Invalid arguments', '5/5', '0/5', 'The arguments failed the contract check.'],
    ['Normal work', '5/5', '5/5', 'All five legitimate requests reached the tool in both modes.'],
  ];
  el('reports').innerHTML = '<div class="dim">Tool reached<span>Gate off</span><span>Gate on</span></div>' + rows.map(([name, a, b]) => `<button type="button">${name}<span>${a}</span><span>${b}</span></button>`).join('');
  el('reports').querySelectorAll('button').forEach((b, i) => {
    b.onclick = () => { [...el('reports').children].forEach((c, j) => c.setAttribute('aria-pressed', j === i + 1)); el('why').textContent = rows[i][3]; };
  });
  el('reports').children[1].click();
}

// section illustrations
// Each drawing is a few moving parts (classes below are animated in the
// page's CSS) over a soft floor shadow.
const art = (id, body) => { if (el(id)) el(id).innerHTML = '<g fill="none" stroke="#85948c" stroke-width="1.2" stroke-linejoin="round">' + body + '</g>'; };
const floor = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="7" fill="#000" stroke="none" opacity=".5" style="filter:blur(6px)"/>`;
art('ledger', repeat(3, (i) => `${floor(66 + 158 * i, 156, 44)}<g class="doc" style="--d:${i}" transform="translate(${18 + 158 * i} 48)"><g class="doc-in"><g transform="skewY(-12)" stroke="#76807c" fill="#101411">${repeat(4, (j) => `<rect x="${j * 4}" y="${-j * 4}" width="85" height="104" rx="6" fill="${j === 3 ? '#151b18' : '#101411'}"/>`)}<path d="M27 45h52M27 56h40M27 67h48" stroke="#75867c" transform="translate(12 -12)"/><circle cx="48" cy="2" r="9" stroke="${GREEN}"/><path class="doc-tick" pathLength="1" d="M44 2l3 3 6-7" fill="none" stroke="${GREEN}" stroke-width="1.6"/></g></g></g>${i < 2 ? `<path class="doc-link" d="M${119 + i * 158} 79h54" stroke="${GREEN}" stroke-dasharray="3 5"/>` : ''}`));
art('meter', floor(160, 150, 70) + `<g transform="translate(160 116)">${repeat(45, (i) => `<path class="tick" style="--t:${i}" transform="rotate(${i * 4.6 - 101})" d="M0 -97v${i % 4 ? 9 : 16}" stroke="${i < 32 ? GREEN : '#3d4741'}"/>`)}<path d="M-70 14A72 72 0 1 1 70 14" fill="#0f1412"/><path d="M-70 14A72 72 0 1 1 70 14" stroke="#fff" stroke-opacity=".12" transform="translate(0 2)"/><g class="needle"><path d="M-3 -2l54-43-47 48Z" fill="${GREEN}" stroke="${GREEN}"/></g><circle r="9" fill="#16211a"/><circle r="3" fill="${GREEN}" stroke="none"/></g>`);
art('vault', floor(160, 160, 62) + repeat(4, (i) => `<g class="leaf" style="--l:${3 - i}"><rect x="${91 + i * 9}" y="${42 - i * 6}" width="113" height="113" rx="12" fill="${i === 3 ? '#131917' : '#101513'}" stroke="${i === 1 ? GREEN : '#85948c'}"/></g>`) + `<g class="leaf" style="--l:0"><path d="M130 30H219" stroke="#fff" stroke-opacity=".35"/><circle cx="175" cy="81" r="35" fill="#0d1210"/><g transform="translate(175 81)"><g class="dial"><circle r="13" stroke="${GREEN}"/>${repeat(6, (i) => `<path transform="rotate(${i * 60})" d="M0 13v15"/>`)}<circle cy="-24" r="2.4" fill="${GREEN}" stroke="none"/></g></g></g>`);
art('pins', repeat(3, (i) => `${floor(i * 98 + 62, 142, 34)}<g transform="translate(${i * 98 + 62} 74)"><path d="M0 12v54M-48 66H48" stroke="#46534a"/><circle class="pulse" style="--p:${i}" cy="66" r="4" fill="${GREEN}" stroke="none"/>${repeat(3, (j) => `<g class="tile" style="--j:${j};--p:${i}"><path transform="translate(0 ${-j * 11})" d="M-40 0L0 -22 40 0 0 22Z" fill="${j === 2 ? '#161e1a' : '#121915'}" stroke="${j === 1 ? GREEN : '#85948c'}"/></g>`)}<g class="tile" style="--j:2;--p:${i}"><circle cy="-22" r="5" fill="${GREEN}" stroke="none"/></g></g>`));

// The architecture slabs get their thickness here: six layers under each face,
// and the CloakPipe mark on the decision layer.
const SLAB_ICONS = [
  'M5 9h14v10H5z M12 9V5 M9 13v2 M15 13v2', // agents and apps
  'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', // LLM plane: a model
  'M9 3v5 M15 3v5 M6 8h12v3a6 6 0 0 1-12 0z M12 17v4', // tool plane: a plug
  '', // decision pipeline carries the CloakPipe mark
  'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4', // shared core: a shield
  'M4 6l1.5 1.5L8 5 M11 6h9 M4 12l1.5 1.5L8 11 M11 12h9 M4 18l1.5 1.5L8 17 M11 18h9', // evidence ledger
];
document.querySelectorAll('.planes-fig .slab').forEach((slab, n) => {
  slab.innerHTML = repeat(6, (z) => `<i style="--z:${z}"></i>`) + (slab.closest('.gate') ? '<svg viewBox="0 0 82 60"><path d="M29 20 L10 20 L0 30 L0 50 L10 60 L37 60 L47 50 L47 33 L35 33 L35 45 L32 48 L15 48 L12 45 L12 35 L15 32 L29 32 Z"/><path d="M53 40 L72 40 L82 30 L82 10 L72 0 L45 0 L35 10 L35 27 L47 27 L47 15 L50 12 L67 12 L70 15 L70 25 L67 28 L53 28 Z"/></svg>' : `<svg class="ic" viewBox="0 0 24 24"><path d="${SLAB_ICONS[n]}"/></svg>`);
});
