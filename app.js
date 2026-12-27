const VARIANTS = {
  a: ['A · Stacked cards', 'Closest to the ticket screenshot. Each card adds the story, a breakdown to expand and one action. Easiest to scan, but the longest section.'],
  b: ['B · Written briefing', 'Reads like a short monthly note, with key actions beside it. Most personal, but amounts are harder to find at a glance.'],
  c: ['C · List and detail', 'Every insight on one short list, full evidence for the chosen one. Most compact, but only one story is visible at a time.'],
  d: ['D · What changed', 'Leads with the categories that moved up or down. Best for monitoring, but weaker in the first month and for steady costs.'],
};
const state = { v: VARIANTS[location.hash.slice(1)] ? location.hash.slice(1) : 'a', month: '2026-11', glance: '2026-11', sel: 'loan', open: new Set(), drawer: null };
const $ = id => document.getElementById(id);
const select = (id, value, ids) => `<label class="month-control"><span>Period</span><select id="${id}" data-k="${id}">${ids.map(k => `<option value="${k}" ${k === value ? 'selected' : ''}>${PERIODS[k].label}</option>`).join('')}</select></label>`;
const heading = i => `<h3>${i.title}: ${whole(i.cents)}</h3>`;
const pill = (i, r) => i.delta === null || i.delta === undefined || !r.was ? '' : `<span class="delta ${i.delta > 0 ? 'up' : i.delta < 0 ? '' : 'flat'}">${r.p.focus ? `${r.p.focusLabel}: ` : ''}${moreLess(i.delta)}${i.delta ? ' than' : ' from'} ${r.p.prevLabel}</span>`;
const actionLine = i => `<p class="action"><strong>Action to consider</strong> ${i.action}</p>`;
const cta = (i, r) => i.review
  ? `<button type="button" class="btn primary small" data-open="${i.key}|Needs review|cur" data-k="cta-${i.id}">Review transactions</button>`
  : `<button type="button" class="btn small" data-open="${i.key}|${i.title}|cur" data-k="cta-${i.id}">View transactions</button>`;
const actions = r => `<section class="key-actions" aria-label="Key actions"><div class="ka-head"><h3>Key actions</h3><button type="button" class="btn small" id="copy" data-k="copy">Copy notes</button></div><ul>${r.insights.map(i => `<li>${i.action}</li>`).join('')}</ul></section>`;

const LAYOUT = {
  a: r => `<div class="cards">${r.insights.map(i => `<article class="card ${i.tone}">
      <div class="card-head">${heading(i)}${pill(i, r)}</div><p class="story">${i.story}</p>${actionLine(i)}
      <div class="card-foot">${cta(i, r)}${i.detail ? `<button type="button" class="btn small" data-toggle="${i.id}" data-k="tg-${i.id}" aria-expanded="${state.open.has(i.id)}">${state.open.has(i.id) ? 'Hide breakdown' : 'See breakdown'}</button>` : ''}</div>
      ${i.detail && state.open.has(i.id) ? `<div class="detail">${i.detail}</div>` : ''}</article>`).join('')}</div>${actions(r)}`,
  b: r => `<div class="brief"><div class="letter"><p class="lead">You spent ${amt('all:', 'Money out', money(r.now.out))} in ${r.p.name}${r.was && !r.p.focus ? `, ${moreLess(r.now.out - r.was.out)}${r.now.out === r.was.out ? ' from' : ' than'} ${r.p.prevName}` : ''}.</p>
      ${r.insights.map(i => `<section><h3>${i.title}</h3><p>${i.story}</p>${i.detail ? `<details data-id="${i.id}" ${state.open.has(i.id) ? 'open' : ''}><summary data-k="sum-${i.id}">See breakdown</summary><div class="detail">${i.detail}</div></details>` : ''}${i.review ? cta(i, r) : ''}</section>`).join('')}</div>${actions(r)}</div>`,
  c: r => { const cur = r.insights.find(i => i.id === state.sel) ?? r.insights[0];
    return `<div class="split" style="--n:${r.insights.length + 1}">${r.insights.map(i => `<button type="button" class="pick ${i.tone}" data-pick="${i.id}" data-k="pick-${i.id}" aria-expanded="${i === cur}" aria-controls="pane"><span><b>${i.title}</b><small>${i.short}</small></span><strong>${whole(i.cents)}</strong></button>${i === cur ? `<article class="pane" id="pane">${heading(i)}${pill(i, r)}<p class="story">${i.story}</p>${i.detail ? `<div class="detail">${i.detail}</div>` : ''}${actionLine(i)}${cta(i, r)}</article>` : ''}`).join('')}</div>${actions(r)}`; },
  d: r => {
    const changed = !!r.was, names = [...new Set([...r.f.cats, ...(r.was?.cats ?? [])].map(c => c.name))];
    let rows = names.map(name => ({ name, now: r.f.of(name), d: changed ? r.delta(name) : r.f.of(name) })).filter(x => x.d).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    const rest = rows.slice(6); rows = rows.slice(0, 6);
    const max = Math.abs(rows[0]?.d ?? 1), total = changed ? r.f.out - r.was.out : r.f.out;
    const why = name => { const own = r.f.tx.filter(t => catOf(t) === name && t.cents < 0).sort((a, b) => a.cents - b.cents);
      if (name === 'Uncategorised') return `${plural(own.length, 'transaction')} to review`;
      if (name === 'Grocery') return r.insights.find(i => i.id === 'grocery')?.short ?? '';
      return own.length ? `Largest: ${own[0].description}, ${money(-own[0].cents)}` : 'No transactions in this period'; };
    const steady = r.insights.filter(i => ['loan', 'grocery', 'non', 'review'].includes(i.id));
    return `<div class="moves"><h3>${changed ? `${r.p.focusLabel ?? r.p.label} compared with ${r.p.prevLabel}` : `Where ${r.p.name} went`}</h3>
      <p class="hint">${changed ? `In total you spent ${moreLess(total)}. Select a category to see its transactions in both periods.` : `There are no transactions before ${r.p.label}, so this shows amounts, not changes.`}</p>
      <ul class="${changed ? '' : 'plain'}">${rows.map(x => `<li><button type="button" data-open="cat:${x.name}|${x.name}|focus" data-k="mv-${x.name}"><span class="who"><b>${x.name}</b><small>${why(x.name)}</small></span><span class="track"><i class="${x.name === 'Uncategorised' ? 'rev' : changed && x.d < 0 ? 'down' : 'up'}" style="--w:${Math.abs(x.d) / max}"></i></span><span class="num">${changed ? (x.d > 0 ? '+' : '') : ''}${whole(x.d)}</span></button></li>`).join('')}</ul>
      ${rest.length ? `<p class="hint">${plural(rest.length, 'smaller category').replace('categorys', 'categories')}: ${changed && sum(rest, x => x.d) > 0 ? '+' : ''}${whole(sum(rest, x => x.d))} together.</p>` : ''}</div>
      <div class="behind"><h3>Behind the numbers</h3>${steady.map(i => `<details data-id="${i.id}" ${state.open.has(i.id) ? 'open' : ''}><summary data-k="sum-${i.id}"><span><b>${i.title}</b><small>${i.short}</small></span><strong>${whole(i.cents)}</strong></summary><div class="detail"><p>${i.story}</p>${i.detail}${cta(i, r)}</div></details>`).join('')}</div>${actions(r)}`;
  },
};

function render() {
  const key = document.activeElement?.dataset?.k;
  $('variants').innerHTML = Object.entries(VARIANTS).map(([k, [name]]) => `<button type="button" data-v="${k}" data-k="v-${k}" aria-pressed="${k === state.v}">${name}</button>`).join('');
  $('variant-note').textContent = VARIANTS[state.v][1];

  const g = build(state.glance), left = g.now.income - g.now.out;
  $('glance').innerHTML = `<header class="report-toolbar"><div><span class="eyebrow">Monthly glance</span><h2>${g.p.label}</h2></div>${select('glance-month', state.glance, ['2026-12', '2026-11', '2026-10'])}</header>
    <div class="money-grid">${[['Money in', g.now.income], ['Money out', g.now.out], ['Left', left]].map(([l, c]) => `<div class="money-item"><span>${l}</span><strong>${whole(c)}</strong></div>`).join('')}</div>`;

  const r = build(state.month);
  $('wso').className = `panel wso v-${state.v}`;
  $('wso').innerHTML = `<header class="report-toolbar"><div><h2>What stands out</h2><p>${r.insights.length} things worth noticing in ${r.p.name}.</p></div>${select('month', state.month, Object.keys(PERIODS).sort((a, b) => a === 'range' ? 1 : b === 'range' ? -1 : b.localeCompare(a)))}</header>
    ${LAYOUT[state.v](r)}
    <p class="foot">${r.was ? `Compares ${r.p.focusLabel ?? r.p.label} with ${r.p.prevLabel}. ` : ''}Shares use categories with net spending, the same as the Spending table. Refunds reduce spending, and Excluded transfers are not counted.</p>`;

  const cols = ['2026-10', '2026-11', '2026-12'].map(m => [m, totals(PERIODS[m].cur)]);
  const rowsFor = group => [...new Set(cols.flatMap(([, t]) => t.cats.filter(c => c.group === group).map(c => c.name)))].sort();
  const tr = (cls, label, f, pad = 14) => { const v = cols.map(([, t]) => f(t)); return `<tr class="${cls}"><th scope="row" style="padding-left:${pad}px">${label}</th>${v.map(c => `<td>${whole(c)}</td>`).join('')}<td>${whole(v.reduce((a, b) => a + b, 0))}</td></tr>`; };
  $('table').innerHTML = `<p class="eyebrow">Spending details</p><h2>Spending table</h2><div class="scroll" tabindex="0" role="region" aria-label="Scroll monthly spending table"><table class="big"><thead><tr><th scope="col">Category</th><th scope="col">Oct 2026</th><th scope="col">Nov 2026</th><th scope="col">Dec 2026*</th><th scope="col">Total</th></tr></thead><tbody>
    ${tr('headline', 'Money in', t => t.income)}${tr('headline', 'Money out', t => t.out)}${['Essential', 'Non-essential', 'Needs review'].map(gr => tr(gr === 'Needs review' ? 'subtotal review' : 'subtotal', gr, t => sum(t.cats.filter(c => c.group === gr), c => c.cents), 28) + rowsFor(gr).map(n => tr(gr === 'Needs review' ? 'review' : '', n, t => t.of(n), 42)).join('')).join('')}${tr('headline', 'Left after spending', t => t.income - t.out)}</tbody></table></div><p class="foot">* 1–20 December only.</p>`;
  if (key) document.querySelector(`[data-k="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}

function renderDrawer() {
  const d = state.drawer, p = PERIODS[state.month];
  const sides = [...(p.focus ? [['cur', p.label, p.cur], ['focus', p.focusLabel, p.focus]] : [['cur', p.label, p.cur]]), ...(p.prev ? [['prev', p.prevLabel, p.prev]] : [])];
  const side = sides.find(s => s[0] === d.side) ?? sides[0];
  const tx = TX.filter(t => inRange(side[2])(t) && (matches(d.key)(t) || (d.keep.has(t.id) && d.key === 'cat:Uncategorised'))).sort((a, b) => b.date.localeCompare(a.date));
  const counted = tx.filter(matches(d.key));
  const review = d.key === 'cat:Uncategorised';
  $('drawer').innerHTML = `<header><div><p>${side[1]}</p><h2 id="drawer-title">${d.label}</h2></div><button type="button" class="btn primary" data-close aria-label="Close transaction details">✕</button></header>
    <div class="content">${sides.length > 1 ? `<div class="seg" role="group" aria-label="Period">${sides.map(s => `<button type="button" data-side="${s[0]}" data-k="side-${s[0]}" aria-pressed="${s === side}">${s[1]}</button>`).join('')}</div>` : ''}
    <section class="total"><span>${review ? 'To review' : 'Total spending'}</span><strong>${money(-sum(counted, t => t.cents))}</strong><span>${plural(counted.length, 'transaction')}</span></section>
    <div class="scroll"><table class="tx"><thead><tr><th scope="col">Date</th><th scope="col">Description / Category</th><th scope="col">Amount</th></tr></thead><tbody>${tx.map(t => `<tr><td>${t.date}</td><td>${t.description}<small>${catOf(t)} / ${t.sub ?? 'Not specified'}</small>${review ? `<select data-tx="${t.id}" data-k="tx-${t.id}" aria-label="Category for ${t.description}"><option value="">Choose a category</option>${Object.entries(SUBS).filter(([, v]) => v[1] !== 'Income').map(([s, v]) => `<option ${t.sub === s ? 'selected' : ''} value="${s}">${v[0]} / ${s}</option>`).join('')}</select>` : ''}</td><td>${money(-t.cents, 2)}</td></tr>`).join('') || '<tr><td colspan="3">No transactions in this period.</td></tr>'}</tbody></table></div></div>`;
}
let origin = null, timer;
// A popover, so it also shows above the open drawer.
const toast = text => { const t = $('toast'); if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); t.textContent = text; clearTimeout(timer); timer = setTimeout(() => t.hidePopover(), 2600); };

document.addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (e.target === $('drawer')) return $('drawer').close();
  if (!b) return;
  const d = b.dataset;
  if (d.v) { state.v = d.v; history.replaceState(null, '', '#' + d.v); render(); }
  else if (d.toggle) { state.open.has(d.toggle) ? state.open.delete(d.toggle) : state.open.add(d.toggle); render(); }
  else if (d.pick) { state.sel = d.pick; render(); }
  else if (d.open) { const [key, label, side] = d.open.split('|'); origin = d.k; state.drawer = { key, label, side, keep: new Set(TX.filter(t => !t.sub).map(t => t.id)) }; renderDrawer(); $('drawer').showModal(); }
  else if (d.side) { state.drawer.side = d.side; renderDrawer(); $('drawer').querySelector(`[data-side="${d.side}"]`).focus(); }
  else if ('close' in d) $('drawer').close();
  else if (d.soon) toast(d.soon);
  else if (b.id === 'copy') {
    const r = build(state.month), text = `What stands out, ${r.p.label}\n${r.insights.map(i => '- ' + i.action).join('\n')}`;
    try { await navigator.clipboard.writeText(text); toast('Key actions copied.'); } catch { toast('Could not copy. Select the text and copy it instead.'); }
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'month') { state.month = e.target.value; render(); }
  else if (e.target.id === 'glance-month') { state.glance = e.target.value; render(); }
  else if (e.target.dataset.tx) {
    const k = e.target.dataset.k;
    TX.find(t => t.id === Number(e.target.dataset.tx)).sub = e.target.value || null;
    renderDrawer(); render(); $('drawer').querySelector(`[data-k="${k}"]`)?.focus();
    toast('Category changed. The figures are updated.');
  }
});
document.addEventListener('toggle', e => { const id = e.target.dataset?.id; if (id) e.target.open ? state.open.add(id) : state.open.delete(id); }, true);
$('drawer').addEventListener('close', () => { state.drawer = null; (document.querySelector(`[data-k="${CSS.escape(origin ?? '')}"]`) ?? $('month'))?.focus({ preventScroll: true }); });
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VARIANTS[v]) { state.v = v; render(); } });
render();
