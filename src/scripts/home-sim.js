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
  // Five plates, one per check, each its own layer. A plate is a slab (floor
  // shadow, extruded edge, glass face) inside three nested groups so that the
  // pointer parallax, the hover lift and the idle float never fight over one
  // transform. The hit area sits on the still outer group, so a lifted plate
  // does not slide out from under the pointer and flicker.
  const STAGES = ['Contract', 'Arguments', 'Approval', 'Side effects', 'Ledger']; // left to right, the way a call travels
  const R = (x, y, extra) => `<rect x="${x}" y="${y}" width="140" height="174" rx="16" ${extra}/>`;
  // The plates face the incoming call: the front one is on the left and
  // carries the mark. Small and close together, like a deck of machined steel.
  const SKEW = 'matrix(.6 .34 0 .85 0 0)', GAP = 25;
  // the CloakPipe mark, as in the nav bar (public/brand/cloakpipe-logo.svg)
  const MARK = '<path d="M29 20 L10 20 L0 30 L0 50 L10 60 L37 60 L47 50 L47 33 L35 33 L35 45 L32 48 L15 48 L12 45 L12 35 L15 32 L29 32 Z"/><path d="M53 40 L72 40 L82 30 L82 10 L72 0 L45 0 L35 10 L35 27 L47 27 L47 15 L50 12 L67 12 L70 15 L70 25 L67 28 L53 28 Z"/>';
  const rivet = (x, y) => `<circle cx="${x}" cy="${y}" r="3.4" fill="url(#rivet)" stroke="#000" stroke-opacity=".55" stroke-width=".6"/>`;
  el('plates').innerHTML = repeat(5, (i) => { // i = 0 is the rear plate on the right, 4 the front plate on the left
    const depth = 13, front = i === 4;
    const edge = (fill, dark) => repeat(depth, (k) => {
      const o = depth - k, y = -90 + o * 0.45;
      return R(-77 - o, y, `fill="${fill}"`) + R(-77 - o, y, `fill="#000" opacity="${dark - k * 0.03}"`);
    });
    return `<g class="plate" data-p="${4 - i}" style="--k:${2 - i}" transform="translate(${590 + (2 - i) * GAP} 160)">
<g class="plate-par"><g class="plate-hov"><g class="plate-bob" style="animation-delay:${-i * 0.9}s">
<ellipse class="plate-floor" cx="-12" cy="92" rx="52" ry="8" fill="#000" opacity=".6" filter="url(#soft)"/>
<ellipse class="plate-bloom" cx="0" cy="0" rx="60" ry="84" fill="var(--signal)" filter="url(#bloom)"/>
<g transform="${SKEW}">
<g>${edge('url(#steel-side)', 0.5)}</g><g class="plate-lit">${edge('var(--signal)', 0.6)}</g>
${R(-77, -90, 'fill="url(#steel)"')}${R(-77, -90, 'class="plate-lit" fill="var(--signal)"')}
${R(-77, -90, 'fill="url(#brush)"')}${R(-77, -90, 'fill="url(#shade)"')}${R(-77, -90, 'fill="url(#sheen)"')}
${R(-77, -90, 'fill="none" stroke="url(#edge)" stroke-width="1.5"')}
<rect class="plate-inner" x="-73" y="-86" width="132" height="166" rx="13" fill="none" stroke="#000" stroke-opacity=".5"/>
<rect class="plate-inner" x="-72" y="-85" width="130" height="164" rx="12" fill="none" stroke="#fff" stroke-opacity=".1"/>
${rivet(-62, -75)}${rivet(48, -75)}${rivet(-62, 69)}${rivet(48, 69)}
${front ? `<g transform="translate(-55 -39) scale(1.17)"><g transform="translate(1 1.6)" fill="#000" opacity=".6">${MARK}</g><g fill="var(--signal)" filter="url(#glow)">${MARK}</g></g>` : repeat(9, (j) => `<path class="plate-tick" d="M-6 ${j * 9 - 39}h${j % 3 ? 18 : 30}" stroke="#9aa6a1" stroke-opacity=".5"/>`)}
${R(-77, -90, `class="plate-dim" fill="#000" opacity="${(4 - i) * 0.07}"`)}
</g></g></g></g>
<g transform="${SKEW}">${R(-77, -90, 'class="plate-hit" fill="transparent"')}</g></g>`;
  });
  // pointer parallax across the stack, and the name of the plate under the pointer
  const stack = el('plates'), fig = el('demo');
  fig.addEventListener('pointermove', (e) => {
    const r = fig.getBoundingClientRect();
    stack.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    stack.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  });
  fig.addEventListener('pointerleave', () => { stack.style.setProperty('--px', 0); stack.style.setProperty('--py', 0); });
  stack.querySelectorAll('.plate').forEach((g) => {
    g.addEventListener('pointerenter', () => { el('plate-name').textContent = STAGES[g.dataset.p]; el('plate-name').classList.add('on'); });
    g.addEventListener('pointerleave', () => el('plate-name').classList.remove('on'));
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
    el('switch').textContent = on ? 'Gate on' : 'Gate off';
    el('switch').setAttribute('aria-checked', on);
    hero.style.setProperty('--signal', invalid ? RED : !on ? GREY : pass ? GREEN : held || retry ? AMBER : RED);
    el('wires').innerHTML = repeat(2, (s) => `<g transform="${s ? 'translate(1180 0) scale(-1 1)' : ''}" stroke="${s && !pass ? '#53605a' : 'var(--signal)'}">${repeat(23, (i) => {
      const y = (i - 11) * 8.7;
      const d = `M126 160 C265 160 269 ${160 + y} 384 ${160 + y} S492 ${160 + y * 0.45} 580 ${160 + y * 0.45}`;
      return `<path d="${d}" opacity="${s && !pass ? 0.22 : 0.32 + Math.cos(i * 0.83) * 0.13}" stroke-width=".9"/>` + ((!s || pass) && i % 3 === 1 ? `<path d="${d}" class="sweep" style="animation-delay:-${i * 0.275}s;animation-direction:${s ? 'reverse' : 'normal'}"/>` : '');
    })}</g>`);
    el('tool').innerHTML = refund ? '<rect x="-20" y="-14" rx="4" width="40" height="28"/><path d="M-20 -5H20M-14 7h10"/>' : '<rect x="-19" y="-14" width="38" height="28" rx="4"/><path d="M-18 -12L0 2 18 -12"/>';
    el('dest').textContent = refund ? 'Payments' : 'Email';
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
      if (w.length === 2) {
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
  const motion = () => { hero.classList.toggle('sim-paused', paused); el('motion').textContent = paused ? 'Play' : 'Pause'; };
  el('motion').onclick = () => { paused = !paused; motion(); };
  el('replay').onclick = () => { paused = false; motion(); choose(mode); };
  el('receipt-close').onclick = () => el('receipt').close();
  motion(); choose(0);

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
