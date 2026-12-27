// Every number on the page is worked out here from TX. The four layouts only arrange the result.
const PERIODS = {
  // Several months: totals cover the range, and comparisons name one month inside it (focus).
  range: { cur: ['2026-10-01', '2026-11-30'], focus: ['2026-11-01', '2026-11-30'], prev: ['2026-10-01', '2026-10-31'], name: 'October to November', label: 'Oct – Nov 2026', focusName: 'November', focusLabel: 'Nov 2026', prevLabel: 'Oct 2026', prevName: 'October' },
  '2026-12': { cur: ['2026-12-01', '2026-12-20'], prev: ['2026-11-01', '2026-11-20'], name: 'December so far', label: '1–20 Dec 2026', prevLabel: '1–20 Nov 2026', prevName: 'the same days in November' },
  '2026-11': { cur: ['2026-11-01', '2026-11-30'], prev: ['2026-10-01', '2026-10-31'], name: 'November', label: 'Nov 2026', prevLabel: 'Oct 2026', prevName: 'October' },
  '2026-10': { cur: ['2026-10-01', '2026-10-31'], prev: null, name: 'October', label: 'Oct 2026', prevLabel: null, prevName: null },
};
const money = (c, dp = c % 100 ? 2 : 0) => (c < 0 ? '−' : '') + new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', minimumFractionDigits: dp, maximumFractionDigits: dp }).format(Math.abs(c) / 100);
const whole = c => money(c, 0);
const pct = x => `${(x * 100).toFixed(1)}%`;
const ordinal = n => ['', 'largest', 'second-largest', 'third-largest'][n] ?? `number ${n}`;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);

const catOf = t => t.sub ? SUBS[t.sub][0] : 'Uncategorised';
const groupOf = t => t.sub ? SUBS[t.sub][1] : 'Needs review';
const isSpend = t => !['Income', 'Excluded'].includes(groupOf(t)) && !(groupOf(t) === 'Needs review' && t.cents > 0);
const inRange = r => t => !!r && t.date >= r[0] && t.date <= r[1];
const matches = key => {
  const [kind, value] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
  return t => isSpend(t) && (kind === 'all' || (kind === 'cat' && catOf(t) === value) || (kind === 'sub' && t.sub === value) || (kind === 'group' && groupOf(t) === value));
};

function totals(range) {
  const tx = TX.filter(t => inRange(range)(t) && isSpend(t));
  const cats = [...new Set(tx.map(catOf))].map(name => {
    const own = tx.filter(t => catOf(t) === name);
    return { name, group: groupOf(own[0]), cents: -sum(own, t => t.cents) };
  }).sort((a, b) => b.cents - a.cents);
  const income = sum(TX.filter(t => inRange(range)(t) && groupOf(t) === 'Income'), t => t.cents);
  return { tx, cats, income, out: sum(cats, c => c.cents), positive: sum(cats.filter(c => c.cents > 0), c => c.cents), of: n => cats.find(c => c.name === n)?.cents ?? 0 };
}
function merchant(tx, sub) {
  const buys = tx.filter(t => t.sub === sub && t.cents < 0);
  const cents = -sum(buys, t => t.cents);
  return { sub, count: buys.length, cents, avg: buys.length ? Math.round(cents / buys.length) : null };
}
/** A clickable amount that opens the transactions behind it. */
const amt = (key, label, text, side = 'cur') => `<button type="button" class="amount" data-open="${key}|${label}|${side}" data-k="amt-${key}-${side}">${text}</button>`;
const moreLess = (c, more = 'more', less = 'less') => c > 0 ? `${whole(c)} ${more}` : c < 0 ? `${whole(-c)} ${less}` : 'no change';

function build(month) {
  const p = PERIODS[month], now = totals(p.cur), was = p.prev && totals(p.prev);
  // The month being compared: the whole period, unless the report covers several months.
  const f = p.focus ? totals(p.focus) : now, inFocus = p.focus ? `In ${p.focusName}, y` : 'Y';
  const delta = name => was ? f.of(name) - was.of(name) : null;
  const rank = name => now.cats.findIndex(c => c.name === name) + 1;
  const share = c => pct(c / now.positive);
  const noPrev = `There are no transactions before ${p.label}, so there is nothing to compare with yet.`;
  const out = [];

  const loan = now.of('Loan / Mortgage');
  if (loan > 0) out.push({
    id: 'loan', tone: 'green', title: 'Loan / Mortgage', cents: loan, delta: delta('Loan / Mortgage'), key: 'cat:Loan / Mortgage',
    short: `Your ${ordinal(rank('Loan / Mortgage'))} category, ${share(loan)} of spending`,
    story: `Repayments were your ${ordinal(rank('Loan / Mortgage'))} spending category at ${amt('cat:Loan / Mortgage', 'Loan / Mortgage', money(loan))}, or ${share(loan)} of your spending.${was && !p.focus && delta('Loan / Mortgage') === 0 ? ` That is the same as ${p.prevName}.` : ''}`,
    detail: `<p class="hint">This is the full repayment, including principal. Your bank file does not split out interest, so no rate or interest is shown.</p><button type="button" class="btn small" data-soon="Loan details are a later step of SCRUM-38." data-k="loan-details">Add loan details</button>`,
    action: 'Check the current rate on your latest loan statement and ask your lender about it.',
  });

  const groc = now.of('Grocery');
  if (groc > 0) {
    const list = ['Coles', 'Woolworths', 'Aldi'].map(s => ({ now: merchant(f.tx, s), was: was && merchant(was.tx, s) })).filter(m => m.now.count || m.was?.count).sort((a, b) => b.now.count - a.now.count || b.now.cents - a.now.cents);
    const top = list[0], refunds = sum(f.tx.filter(t => catOf(t) === 'Grocery' && t.cents > 0), t => t.cents);
    let change = was ? '' : noPrev;
    if (was && top.was?.count) {
      const dc = top.now.count - top.was.count, da = top.now.avg - top.was.avg;
      const c = dc ? `${plural(Math.abs(dc), dc > 0 ? 'more purchase' : 'fewer purchase')}` : 'the same number of purchases';
      const a = da ? `${money(Math.abs(da))} ${da > 0 ? 'more' : 'less'} each time` : 'the same average';
      change = `Compared with ${p.prevName}, that is ${c} and ${a}.`;
    }
    out.push({
      id: 'grocery', tone: 'orange', title: 'Grocery', cents: groc, delta: delta('Grocery'), key: 'cat:Grocery',
      short: `${top.now.sub}: ${plural(top.now.count, 'purchase')}, ${money(top.now.avg)} on average`,
      story: `Groceries were ${share(groc)} of your spending. ${inFocus}ou bought from ${top.now.sub} most often: ${plural(top.now.count, 'purchase')} for ${amt('sub:' + top.now.sub, top.now.sub, money(top.now.cents), 'focus')}, about ${money(top.now.avg)} each. ${change}`,
      detail: `<div class="scroll"><table class="mini"><caption>Purchases by merchant, ${p.focusLabel ?? p.label}</caption><thead><tr><th scope="col">Merchant</th><th scope="col">Purchases</th><th scope="col">Average</th><th scope="col">Total</th></tr></thead><tbody>${list.map(m => `<tr><th scope="row">${m.now.sub}</th><td>${m.now.count}${m.was ? `<small>was ${m.was.count}</small>` : ''}</td><td>${m.now.avg === null ? '–' : money(m.now.avg)}${m.was?.avg ? `<small>was ${money(m.was.avg)}</small>` : ''}</td><td>${amt('sub:' + m.now.sub, m.now.sub, money(m.now.cents), 'focus')}${m.was ? `<small>was ${amt('sub:' + m.now.sub, m.now.sub, money(m.was.cents), 'prev')}</small>` : ''}</td></tr>`).join('')}</tbody></table></div>${refunds ? `<p class="hint">Purchases ${money(f.of('Grocery') + refunds)} less refunds ${money(refunds)} gives the ${money(f.of('Grocery'))} in your Spending table${p.focus ? ` for ${p.focusName}` : ''}.</p>` : ''}`,
      action: 'Watch how often you shop and how much you spend each time next month.',
    });
  }

  const non = now.cats.filter(c => c.group === 'Non-essential' && c.cents > 0), nonTotal = sum(non, c => c.cents);
  if (nonTotal > 0) {
    const nonNow = sum(f.cats.filter(c => c.group === 'Non-essential'), c => c.cents), nonWas = was ? sum(was.cats.filter(c => c.group === 'Non-essential'), c => c.cents) : null;
    const rise = was && f.cats.filter(c => c.group === 'Non-essential').map(c => ({ ...c, d: delta(c.name) })).sort((a, b) => b.d - a.d)[0];
    const days = {};
    TX.filter(t => t.date <= p.cur[1] && t.sub && SUBS[t.sub][0] === 'Subscriptions').forEach(t => (days[t.description + '|' + t.cents] ??= new Set()).add(t.date.slice(0, 7)));
    const subs = Object.entries(days).filter(([, m]) => m.size > 1).map(([k]) => ({ name: k.split('|')[0], cents: -Number(k.split('|')[1]) }));
    const monthlySubs = sum(subs, s => s.cents);
    out.push({
      id: 'non', tone: 'orange', title: 'Non-essential', cents: nonTotal, delta: was ? nonNow - nonWas : null, key: 'group:Non-essential',
      short: rise?.d > 0 ? `${rise.name} rose the most, up ${money(rise.d)}` : `${non[0].name} was the largest part`,
      story: `Non-essential spending was ${share(nonTotal)} of your spending. The largest part was ${non[0].name} at ${amt('cat:' + non[0].name, non[0].name, money(non[0].cents))}. ${rise?.d > 0 ? `${p.focus ? `In ${p.focusName}, ${rise.name}` : rise.name === non[0].name ? 'It also' : rise.name} rose the most, from ${amt('cat:' + rise.name, rise.name, money(rise.cents - rise.d), 'prev')} to ${amt('cat:' + rise.name, rise.name, money(rise.cents), 'focus')}.` : was ? 'No non-essential category rose.' : noPrev}`,
      detail: `<p class="bars-title">Share of Non-essential</p><ul class="bars">${non.map(c => `<li><span>${c.name}</span><i style="--w:${c.cents / non[0].cents}"></i><b>${amt('cat:' + c.name, c.name, money(c.cents))}</b><em>${pct(c.cents / nonTotal)}</em></li>`).join('')}</ul><p class="hint">${subs.length ? `Likely subscriptions: ${subs.map(s => `${s.name} ${money(s.cents)}`).join(', ')}. Same amount in at least two months, about ${whole(monthlySubs * 12)} a year (estimate).` : 'Likely subscriptions need at least two months of transactions.'}</p>`,
      action: 'Look at upcoming renewals, and set a personal amount to watch for social spending.',
    });
  }

  const drop = was && f.cats.filter(c => c.cents > 0 && c.group === 'Non-essential').map(c => ({ ...c, d: delta(c.name) })).sort((a, b) => a.d - b.d)[0];
  if (drop && drop.d <= -3000 && -drop.d / (drop.cents - drop.d) >= .1) {
    const n = f.tx.filter(t => catOf(t) === drop.name).length, w = was.tx.filter(t => catOf(t) === drop.name).length;
    out.push({
      id: 'progress', tone: 'green', title: drop.name, cents: now.of(drop.name), delta: drop.d, key: 'cat:' + drop.name, good: true,
      short: `Down ${money(-drop.d)}, your biggest drop`,
      story: `${p.focus ? `In ${p.focusName}, ` : ''}${drop.name} fell the most, from ${amt('cat:' + drop.name, drop.name, money(drop.cents - drop.d), 'prev')} to ${amt('cat:' + drop.name, drop.name, money(drop.cents), 'focus')}.${n !== w ? ` You made ${plural(n, 'purchase')}, compared with ${w} in ${p.prevName}.` : ''}`,
      detail: '', action: `Keep an eye on ${drop.name} to see if the lower amount continues.`,
    });
  }

  const rev = now.tx.filter(t => !t.sub);
  if (rev.length) {
    const cents = -sum(rev, t => t.cents);
    out.push({
      id: 'review', tone: 'gold', title: 'Needs review', cents, delta: null, key: 'cat:Uncategorised', review: true,
      short: `${plural(rev.length, 'transaction')} without a category`,
      story: `${plural(rev.length, 'transaction')} worth ${amt('cat:Uncategorised', 'Needs review', money(cents))} ${rev.length === 1 ? 'has' : 'have'} no category yet. Giving ${rev.length === 1 ? 'it' : 'them'} one can change the figures above.`,
      detail: '', action: 'Choose a category for each transaction that needs review.',
    });
  }
  return { p, now, f, was, delta, insights: out, share };
}
