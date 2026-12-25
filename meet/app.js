(() => {
'use strict';
const STEP = 30; // minutes; matches STEP_MIN in Code.gs
const app = document.getElementById('app');
const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
let zone = localZone;

/* ---------- Small helpers ---------- */

function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(x => x != null && x !== false));
  return el;
}
const store = {
  get(k) { try { return localStorage.getItem('meet.' + k) || ''; } catch { return ''; } },
  set(k, v) { try { localStorage.setItem('meet.' + k, v); } catch { /* private browsing */ } }
};
const field = (label, input, hint) => h('label', { class: 'field' }, h('span', {}, label), input, hint && h('small', {}, hint));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const lengthText = m => m < 60 ? `${m} minutes` : m === 60 ? '1 hour' : `${m / 60} hours`;

let toastTimer;
function toast(msg, failed = []) {
  if (failed.length) msg += ` Could not email ${failed.join(', ')}.`;
  const s = document.getElementById('status');
  s.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { s.textContent = ''; }, failed.length ? 30000 : 6000);
}

// Requests that only read are safe to send again when a reply gets lost.
const READS = ['peek', 'view', 'list', 'results'];
async function api(action, body) {
  for (let left = READS.includes(action) ? 2 : 0; ; left--) {
    try { return await send(action, body); } catch (err) {
      if (err.code !== 'network' || left <= 0) throw err;
      await new Promise(done => setTimeout(done, 600));
    }
  }
}
async function send(action, body) {
  if (!window.MEET_API_URL) throw new Error('This page is not connected yet. Add your Apps Script URL to config.js.');
  let out;
  try {
    // Sent as plain text because Apps Script cannot answer a CORS preflight.
    const res = await fetch(window.MEET_API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, key: store.get('key') || undefined, ...body })
    });
    out = await res.json();
    // A reply with no data is the script's greeting (doGet), not an answer to this request.
    if (out.ok && !out.data) throw new Error('No data');
  } catch {
    const e = new Error(READS.includes(action) ? 'No reply from the server. Check your connection, then try again.'
      : 'The server did not confirm this, so it may or may not have gone through. Reload the page to check before trying again.');
    e.code = 'network';
    throw e;
  }
  if (!out.ok) { const e = new Error(out.error); e.code = out.code; throw e; }
  return out.data;
}

async function busy(button, label, fn) {
  const old = button.textContent;
  button.disabled = true; button.textContent = label;
  try { return await fn(); } finally { button.disabled = false; button.textContent = old; }
}

function page(title, intro, back, ...body) {
  document.title = title;
  app.replaceChildren(
    h('header', { class: 'band' }, h('div', { class: 'wrap' },
      back && h('a', { class: 'back', href: back === true ? '#' : back }, back === true ? 'All polls' : 'Back to poll'),
      h('h1', {}, title), ...[].concat(intro || []).filter(Boolean).map(t => h('p', {}, t)))),
    h('div', { class: 'wrap body' }, ...body));
}

function ask({ title, text, content, action, run }) {
  const error = h('p', { class: 'error', role: 'alert' });
  const go = h('button', { class: 'btn primary' }, action);
  const d = h('dialog', { 'aria-label': title },
    h('form', { onsubmit: async e => {
      e.preventDefault(); error.textContent = '';
      try { await busy(go, 'Working…', run); d.close(); } catch (err) { error.textContent = err.message; }
    } },
    h('h2', {}, title), text && h('p', {}, text), content, error,
    h('div', { class: 'row' }, go, h('button', { class: 'btn', type: 'button', onclick: () => d.close() }, 'Cancel'))));
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}

/* ---------- Time ---------- */

const formatters = {};
function fmt(ms, opts, tz = zone) {
  const k = tz + JSON.stringify(opts);
  formatters[k] ||= new Intl.DateTimeFormat('en-US', { ...opts, timeZone: tz });
  return formatters[k].format(ms);
}
function parts(min, tz = zone) {
  const k = 'parts' + tz;
  formatters[k] ||= new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const o = {};
  for (const p of formatters[k].formatToParts(min * 60000)) o[p.type] = p.value;
  return { date: `${o.year}-${o.month}-${o.day}`, tod: +o.hour * 60 + +o.minute };
}
function toEpochMin(date, tod, tz) {
  const [y, m, d] = date.split('-').map(Number);
  const wall = Date.UTC(y, m - 1, d, 0, tod) / 60000;
  let t = wall;
  for (let i = 0; i < 2; i++) {
    const p = parts(t, tz), [py, pm, pd] = p.date.split('-').map(Number);
    t += wall - Date.UTC(py, pm - 1, pd, 0, p.tod) / 60000;
  }
  return t;
}
const clock = tod => {
  const hr = Math.floor(tod / 60) % 24, mm = tod % 60;
  return `${hr % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${hr < 12 ? 'AM' : 'PM'}`;
};
function whenText(start, duration) {
  const a = start * 60000, b = (start + duration) * 60000, t = { hour: 'numeric', minute: '2-digit' };
  return `${fmt(a, { weekday: 'long', month: 'long', day: 'numeric' })}, ${fmt(a, t)} to ${fmt(b, t)}`;
}
function zonePicker(onchange) {
  let all = [];
  try { all = Intl.supportedValuesOf('timeZone'); } catch { /* older browser */ }
  all = [...new Set([zone, localZone, ...all])].sort();
  return field('Time zone', h('select', { onchange: e => { zone = e.target.value; onchange(); } },
    all.map(z => h('option', { value: z, selected: z === zone }, z.replace(/_/g, ' ')))));
}

/* ---------- Grid (shared by guests and organizer) ---------- */

function buildGrid(slots, { cell, day }) {
  const at = new Map(), dates = new Set(), tods = new Set();
  slots.forEach((s, i) => { const p = parts(s); at.set(p.date + p.tod, i); dates.add(p.date); tods.add(p.tod); });
  const cols = [...dates].sort(), rows = [...tods].sort((a, b) => a - b);
  const root = h('div', { class: 'grid', style: `grid-template-columns: max-content repeat(${cols.length}, minmax(64px, 1fr))` }, h('div', { class: 'corner' }));
  cols.forEach((d, c) => {
    const ms = Date.parse(d + 'T12:00Z');
    const label = [fmt(ms, { weekday: 'short' }, 'UTC'), h('span', {}, fmt(ms, { month: 'short', day: 'numeric' }, 'UTC'))];
    const idx = rows.map(t => at.get(d + t)).filter(i => i != null);
    root.append(day ? h('button', { type: 'button', class: 'day', title: 'Mark or clear the whole day', onclick: () => day(idx) }, label) : h('div', { class: 'day' }, label));
  });
  const cells = [];
  rows.forEach((t, r) => {
    const hour = t % 60 === 0 || r === 0;
    root.append(h('div', { class: 'time' }, hour ? clock(t) : ''));
    cols.forEach((d, c) => {
      const i = at.get(d + t);
      if (i == null) { root.append(h('div', { class: 'cell gap' })); return; }
      const el = h('button', { type: 'button', class: 'cell', tabindex: cells.length ? -1 : 0 });
      el.dataset.i = i; el.dataset.r = r; el.dataset.c = c;
      if (hour) el.dataset.hour = 1;
      el.name12 = `${fmt(slots[i] * 60000, { weekday: 'long', month: 'long', day: 'numeric' })}, ${clock(t)}`;
      cells.push(el); root.append(el);
    });
  });
  const paint = () => cells.forEach(el => {
    el.className = 'cell' + (el.dataset.hour ? ' hour' : '');
    cell(el, +el.dataset.i);
  });
  // Arrow keys move between cells, so the grid is a single Tab stop.
  root.addEventListener('keydown', e => {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!step || !e.target.dataset.i) return;
    e.preventDefault();
    let r = +e.target.dataset.r + step[0], c = +e.target.dataset.c + step[1];
    while (r >= 0 && r < rows.length && c >= 0 && c < cols.length) {
      const next = cells.find(x => +x.dataset.r === r && +x.dataset.c === c);
      if (next) { e.target.tabIndex = -1; next.tabIndex = 0; next.focus(); return; }
      r += step[0]; c += step[1];
    }
  });
  paint();
  return { el: h('div', { class: 'scroller' }, root), root, cells, paint };
}

/* Mouse: drag a box. Touch: tap, or press and hold then drag, so swiping still scrolls. */
function enablePainting(grid, avail, brush, changed) {
  let start = null, before, value, hold;
  const cellAt = (x, y) => { const el = document.elementFromPoint(x, y)?.closest('.cell[data-i]'); return el && grid.root.contains(el) ? el : null; };
  const begin = el => { start = el; before = avail.slice(); value = avail[+el.dataset.i] === brush() ? 'n' : brush(); extend(el); };
  const extend = el => {
    const [r1, r2] = [+start.dataset.r, +el.dataset.r].sort((a, b) => a - b), [c1, c2] = [+start.dataset.c, +el.dataset.c].sort((a, b) => a - b);
    grid.cells.forEach(x => {
      const i = +x.dataset.i, inside = +x.dataset.r >= r1 && +x.dataset.r <= r2 && +x.dataset.c >= c1 && +x.dataset.c <= c2;
      avail[i] = inside ? value : before[i];
    });
    grid.paint();
  };
  const end = () => { clearTimeout(hold); if (start) { start = null; changed(); } };

  let touched = 0;
  grid.root.addEventListener('mousedown', e => {
    if (e.button || Date.now() - touched < 800) return;
    const el = e.target.closest('.cell[data-i]');
    if (!el) return;
    begin(el);
    const move = ev => { const c = cellAt(ev.clientX, ev.clientY); if (c && start) extend(c); };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', () => { document.removeEventListener('mousemove', move); end(); }, { once: true });
  });
  // Keyboard clicks have detail 0; pointer clicks were handled above.
  grid.root.addEventListener('click', e => {
    const el = e.target.closest('.cell[data-i]');
    if (el && e.detail === 0) { begin(el); end(); }
  });
  let tapped = null;
  grid.root.addEventListener('touchstart', e => {
    touched = Date.now(); clearTimeout(hold);
    tapped = e.touches.length === 1 ? e.target.closest('.cell[data-i]') : null;
    if (tapped) hold = setTimeout(() => { begin(tapped); tapped = null; navigator.vibrate?.(10); }, 280);
  }, { passive: true });
  grid.root.addEventListener('touchmove', e => {
    if (start) { e.preventDefault(); const c = cellAt(e.touches[0].clientX, e.touches[0].clientY); if (c) extend(c); }
    else { clearTimeout(hold); tapped = null; }
  }, { passive: false });
  grid.root.addEventListener('touchend', () => { touched = Date.now(); clearTimeout(hold); if (tapped) begin(tapped); tapped = null; end(); });
  grid.root.addEventListener('touchcancel', () => { tapped = null; end(); });
  grid.root.addEventListener('contextmenu', e => { if (Date.now() - touched < 1500 || start) e.preventDefault(); });
}

/* ---------- Shared link: anyone can enter an email address and answer ---------- */

async function joinPage(id) {
  const { poll } = await api('peek', { poll: id });
  if (poll.final) return finalPage(poll);
  const email = h('input', { type: 'email', required: true, maxlength: 254, autocomplete: 'email' });
  const name = h('input', { required: true, maxlength: 80, autocomplete: 'name' });
  const error = h('p', { class: 'error', role: 'alert' });
  const go = h('button', { class: 'btn primary' }, 'Continue');
  const earlier = store.get('me.' + id);
  page(poll.title, [`${poll.organizer} is looking for ${lengthText(poll.duration)} that works for everyone.`, poll.note, poll.location && `Where: ${poll.location}`], false,
    earlier && h('div', { class: 'panel' }, h('p', {}, 'You started an answer in this browser.'), h('a', { class: 'btn slim', href: `#poll=${id}&me=${earlier}` }, 'Go back to it')),
    h('form', { class: 'stack', onsubmit: async e => {
      e.preventDefault(); error.textContent = '';
      try {
        const out = await busy(go, 'One moment…', () => api('join', { poll: id, email: email.value, name: name.value }));
        if (out.token) { store.set('me.' + id, out.token); location.hash = `poll=${id}&me=${out.token}`; }
        else page('Check your email', `${email.value.trim()} is already on this poll, so your private link was sent there. If you asked more than once, use the link in the first email.`, false,
          h('button', { class: 'btn', type: 'button', onclick: route }, 'Use a different address'));
      } catch (err) { if (err.code === 'final') route(); else error.textContent = err.message; }
    } },
    field('Your name', name), field('Your email', email, `Used to send you the final time. ${poll.organizer} can see it, but other guests can't.`), error, h('div', {}, go)));
}

/* ---------- Guest page ---------- */

async function guestPage(id, token) {
  const { poll, me, others, counts, invited, answered: replies } = await api('view', { poll: id, token });
  if (poll.final) return finalPage(poll);

  // 'u' marks a time that was added after this person answered.
  const isNew = poll.slots.map((s, i) => me.avail?.[i] === 'u'), timesAdded = isNew.includes(true);
  const avail = me.avail ? [...me.avail].map(a => a === 'u' ? 'n' : a) : poll.slots.map(() => 'n');
  let brush = 'y', showOthers = others > 0, dirty = false, answered = !!me.avail, grid;
  const holder = h('div');
  const save = h('button', { class: 'btn primary', type: 'button' });
  const error = h('p', { class: 'error', role: 'alert' });
  const name = h('input', { value: me.name, maxlength: 80, autocomplete: 'name' });
  name.addEventListener('input', () => { dirty = true; });
  const words = { y: 'free', m: 'free if needed', n: 'not marked' };
  const label = () => { save.textContent = avail.every(a => a === 'n') ? 'None of these work for me' : answered ? 'Update my answer' : 'Send my answer'; };
  const changed = () => { dirty = true; label(); };
  const draw = () => {
    grid = buildGrid(poll.slots, {
      cell(el, i) {
        if (avail[i] !== 'n') el.classList.add(avail[i]);
        el.textContent = [isNew[i] && avail[i] === 'n' && 'New', showOthers && counts[i]].filter(Boolean).join(' · ');
        el.setAttribute('aria-label', `${el.name12}, ${words[avail[i]]}${isNew[i] ? ', new time' : ''}${showOthers ? `, ${plural(counts[i], 'other person', 'other people')} free` : ''}`);
      },
      day(idx) {
        const value = idx.every(i => avail[i] === brush) ? 'n' : brush;
        idx.forEach(i => { avail[i] = value; });
        grid.paint(); changed();
      }
    });
    enablePainting(grid, avail, () => brush, changed);
    holder.replaceChildren(grid.el);
  };
  const option = (v, text) => h('label', {}, h('input', { type: 'radio', name: 'brush', value: v, checked: v === brush, onchange: () => { brush = v; } }), h('span', { class: 'swatch ' + v }), text);

  save.addEventListener('click', async () => {
    error.textContent = '';
    try {
      await busy(save, 'Sending…', () => api('respond', { poll: id, token, rev: poll.rev, name: name.value, avail: avail.join(''), tz: zone }));
      dirty = false; answered = true;
      page('Thanks, your answer is in', [`${poll.organizer} will pick a time for ${poll.title} and email you when it's settled.`], false,
        h('button', { class: 'btn', type: 'button', onclick: route }, 'Change my answer'));
      window.onbeforeunload = null; app.focus(); scrollTo(0, 0);
    } catch (err) {
      if (err.code === 'final') { dirty = false; return route(); }
      if (err.code === 'changed') { dirty = false; await route(); return toast('The times just changed. Please check them and send your answer again.'); }
      error.textContent = err.message;
    } finally { if (!answered || dirty) label(); }
  });

  page(poll.title, [`${poll.organizer} is looking for ${lengthText(poll.duration)} that works for everyone.`, poll.note, poll.location && `Where: ${poll.location}`], false,
    timesAdded && h('div', { class: 'panel' }, h('p', {}, h('strong', {}, 'New times were added since you answered.')), h('p', {}, 'Your earlier answers are still here. Mark the new times that work for you, then send your answer again.')),
    h('h2', {}, 'When are you free?'),
    h('p', {}, matchMedia('(pointer: coarse)').matches
      ? 'Tap the times that work for you. To mark several at once, press and hold, then drag. Tap a date to mark the whole day.'
      : 'Click or drag across the times that work for you. Click a date to mark the whole day.'),
    h('div', { class: 'tools' },
      h('fieldset', { class: 'brushes' }, h('legend', {}, 'Mark times as'), option('y', 'Free'), option('m', 'Free if needed')),
      zonePicker(draw)),
    invited > 0 && h('p', {}, h('strong', {}, `${replies} of ${plural(invited, 'person has', 'people have')} answered.`)),
    others > 0 && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: true, onchange: e => { showOthers = e.target.checked; grid.paint(); } }), 'Show how many other people are free'),
    holder,
    h('div', { class: 'savebar' }, field('Your name', name), save, error));
  draw(); label();
  window.onbeforeunload = e => { if (dirty) e.preventDefault(); };
}

function finalPage(poll) {
  const stamp = m => new Date(m * 60000).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const q = new URLSearchParams({ action: 'TEMPLATE', text: poll.title, dates: `${stamp(poll.final.start)}/${stamp(poll.final.start + poll.duration)}`, details: poll.note, location: poll.location });
  page(poll.title, 'The time is set.', false,
    h('p', { class: 'when' }, whenText(poll.final.start, poll.duration)),
    h('p', { class: 'soft' }, `Shown in ${zone.replace(/_/g, ' ')} time`),
    poll.location && h('p', {}, `Where: ${poll.location}`),
    h('p', {}, h('a', { class: 'btn', href: 'https://calendar.google.com/calendar/render?' + q, target: '_blank', rel: 'noopener' }, 'Add to Google Calendar')));
}

/* ---------- Organizer pages ---------- */

function keyPage(message) {
  const input = h('input', { type: 'password', autocomplete: 'current-password', required: true });
  const error = h('p', { class: 'error', role: 'alert' }, message || '');
  const go = h('button', { class: 'btn primary' }, 'Continue');
  page('Meeting polls', 'If you were invited to a meeting, use the link you were sent instead.', false,
    h('form', { class: 'stack', onsubmit: async e => {
      e.preventDefault(); error.textContent = '';
      const old = store.get('key');
      store.set('key', input.value.trim());
      try { await busy(go, 'Checking…', () => api('list')); route(); }
      catch (err) { store.set('key', old); error.textContent = err.message; }
    } }, field('Organizer key', input, 'The key the setup script printed. This browser will remember it.'), error, h('div', {}, go)));
}

async function homePage() {
  const polls = await api('list');
  page('Meeting polls', null, false,
    h('div', {}, h('a', { class: 'btn primary', href: '#new' }, 'New poll')),
    h('h2', {}, 'Your polls'),
    polls.length ? h('ul', { class: 'list' }, polls.map(p => h('li', {},
      h('div', {}, h('a', { href: '#poll=' + p.id }, p.title)),
      h('span', { class: 'soft' }, p.final ? `Set for ${fmt(p.final.start * 60000, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : p.invited ? `${p.responded} of ${p.invited} answered` : 'No answers yet'))))
      : h('p', {}, 'Nothing here yet. Create a poll, then share its link or have invitations emailed for you.'));
}

function parsePeople(text) {
  const people = [], bad = [];
  text.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean).forEach(s => {
    const m = s.match(/^"?([^"<]*?)"?\s*<([^>]+)>$/);
    const email = (m ? m[2] : s).trim();
    if (/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) people.push({ email, name: m ? m[1].trim() : '' });
    else bad.push(s);
  });
  if (bad.length) throw new Error(`Check ${bad.length === 1 ? 'this address' : 'these addresses'}: ${bad.join(', ')}`);
  return people;
}

// The length, dates and hours part of the form, shared by a new poll and changing an existing one.
function timeFields(tz, now) {
  const today = parts(Math.floor(Date.now() / 60000), tz).date;
  const f = {
    duration: h('select', {}, [30, 45, 60, 90, 120, 180].map(m => h('option', { value: m, selected: m === now.duration }, lengthText(m)))),
    from: h('input', { type: 'date', required: true, value: now.from, min: now.from < today ? now.from : today }),
    to: h('input', { type: 'date', required: true, value: now.to, min: now.to < today ? now.to : today }),
    start: h('select', {}), end: h('select', {}),
    weekends: h('input', { type: 'checkbox', checked: now.weekends })
  };
  for (let t = 0; t <= 1440; t += STEP) {
    if (t < 1440) f.start.append(h('option', { value: t, selected: t === now.start }, clock(t)));
    if (t) f.end.append(h('option', { value: t, selected: t === now.end }, t === 1440 ? 'Midnight' : clock(t)));
  }
  return {
    length: field('Length', f.duration),
    rest: [
      h('div', { class: 'pair' }, field('First day', f.from), field('Last day', f.to)),
      h('div', { class: 'pair' }, field('No earlier than', f.start), field('No later than', f.end)),
      h('p', { class: 'soft small' }, `Times are in ${tz.replace(/_/g, ' ')}. Each person sees them in their own time zone.`),
      h('label', { class: 'check' }, f.weekends, 'Include weekends')],
    read() {
      const a = +f.start.value, b = +f.end.value, duration = +f.duration.value;
      if (f.to.value < f.from.value) throw new Error('The last day is before the first day.');
      if (b - a < duration) throw new Error(`The daily hours need to fit a meeting of ${lengthText(duration)}.`);
      const slots = new Set(), minNow = Date.now() / 60000, last = Date.parse(f.to.value + 'T12:00Z');
      let days = 0;
      for (let ms = Date.parse(f.from.value + 'T12:00Z'); ms <= last; ms += 864e5) {
        const wd = new Date(ms).getUTCDay();
        if (!f.weekends.checked && (wd === 0 || wd === 6)) continue;
        if (++days > 31) throw new Error('Choose 31 days or fewer.');
        for (let t = a; t < b; t += STEP) { const s = toEpochMin(new Date(ms).toISOString().slice(0, 10), t, tz); if (s > minNow) slots.add(s); }
      }
      if (!slots.size) throw new Error('Those dates leave no times to choose from. Check the days and whether weekends are included.');
      return { duration, slots: [...slots].sort((x, y) => x - y) };
    }
  };
}

async function editPage(id) {
  const { poll, people } = await api('results', { poll: id });
  if (poll.final) { location.hash = 'poll=' + id; return; }
  const at = poll.slots.map(s => parts(s, poll.tz)), dates = at.map(p => p.date).sort(), tods = at.map(p => p.tod);
  const times = timeFields(poll.tz, {
    duration: poll.duration, from: dates[0], to: dates[dates.length - 1], start: Math.min(...tods), end: Math.max(...tods) + STEP,
    weekends: dates.some(d => [0, 6].includes(new Date(d + 'T12:00Z').getUTCDay()))
  });
  const others = people.filter(p => p.avail && !p.isOrganizer).length;
  const notify = h('input', { type: 'checkbox', checked: true });
  const error = h('p', { class: 'error', role: 'alert' });
  const go = h('button', { class: 'btn primary' }, 'Save changes');
  page('Change dates and times', poll.title, `#poll=${id}`,
    h('form', { class: 'stack', onsubmit: async e => {
      e.preventDefault(); error.textContent = '';
      try {
        const r = await busy(go, 'Saving…', () => api('reschedule', { poll: id, ...times.read(), notify: others > 0 && notify.checked }));
        toast('Dates and times changed.' + (r.sent ? ` Emailed ${plural(r.sent, 'person', 'people')}.` : ''), r.failed);
        location.hash = 'poll=' + id;
      } catch (err) { error.textContent = err.message; }
    } }, times.length, times.rest,
    h('p', {}, 'Links stay the same. Answers are kept for times you still offer, and deleted for times you take away.'),
    others > 0 && h('label', { class: 'check' }, notify, 'If I add times, email people who already answered and ask them to check the new ones'),
    error, h('div', { class: 'row' }, go, h('a', { class: 'btn', href: `#poll=${id}` }, 'Cancel'))));
}

function newPage() {
  const day = n => parts(Math.floor(Date.now() / 60000) + n * 1440, localZone).date;
  const times = timeFields(localZone, { duration: 60, from: day(1), to: day(7), start: 540, end: 1020, weekends: false });
  const f = {
    title: h('input', { required: true, maxlength: 120 }),
    people: h('textarea', { placeholder: 'ana@example.com\nSam Lee <sam@example.com>' }),
    location: h('input', { maxlength: 300 }), note: h('textarea', { maxlength: 1000 }),
    organizer: h('input', { required: true, maxlength: 80, value: store.get('name'), autocomplete: 'name' }),
    me: h('input', { type: 'checkbox', checked: true })
  };
  const error = h('p', { class: 'error', role: 'alert' });
  const go = h('button', { class: 'btn primary' }, 'Create poll');

  const submit = async e => {
    e.preventDefault(); error.textContent = '';
    try {
      const people = parsePeople(f.people.value), when = times.read();
      store.set('name', f.organizer.value.trim());
      const out = await busy(go, 'Creating…', () => api('create', {
        title: f.title.value, ...when, tz: localZone, people,
        location: f.location.value, note: f.note.value, organizer: f.organizer.value, includeMe: f.me.checked,
        siteUrl: location.origin + location.pathname
      }));
      toast('Poll created.', out.failed);
      location.hash = 'poll=' + out.id;
    } catch (err) {
      error.textContent = err.code === 'network' ? 'No reply from the server. Check your list of polls before trying again, in case this one was created.' : err.message;
    }
  };
  page('New poll', null, true,
    h('form', { class: 'stack', onsubmit: submit },
      field('Meeting name', f.title), times.length, times.rest,
      field('Email invitations to (optional)', f.people, 'Separate addresses with commas or new lines. You also get a link to share with anyone.'),
      field('Where (optional)', f.location, 'An address or a video link.'),
      field('Message (optional)', f.note),
      field('Your name', f.organizer, 'Shown on the invitation.'),
      h('label', { class: 'check' }, f.me, 'I need to mark my own availability too'),
      error, h('div', {}, go)));
}

function rankTimes(poll, people) {
  const index = new Map(poll.slots.map((s, i) => [s, i])), need = Math.ceil(poll.duration / STEP);
  return poll.slots.map(start => {
    const idx = Array.from({ length: need }, (_, k) => index.get(start + k * STEP));
    if (idx.includes(undefined)) return null;
    const w = { start, y: [], m: [], n: [], u: [] };
    people.forEach(p => { const a = idx.map(i => p.avail[i]); w[a.includes('n') ? 'n' : a.includes('u') ? 'u' : a.includes('m') ? 'm' : 'y'].push(p.name); });
    return w;
  }).filter(Boolean);
}

// The main organizer gets here with their key. A co-organizer has a private link for this one poll (host).
async function resultsPage(id, host) {
  const call = (action, body) => api(action, { poll: id, host: host || undefined, ...body });
  // The change is already saved here, so a failed refresh must not look like a failed change.
  const done = async (msg, failed) => {
    try { await resultsPage(id, host); } catch { msg += ' Reload the page to see the change.'; }
    toast(msg, failed);
  };
  const { poll, people, remindedAt, myToken, hosts } = await call('results');
  const answered = people.filter(p => p.avail), waiting = people.filter(p => !p.avail || p.avail.includes('u'));
  const toCheck = answered.filter(p => p.avail.includes('u')).length;
  const windows = rankTimes(poll, answered);
  // Suggest separate alternatives rather than one good stretch shifted by half an hour.
  const best = [];
  windows.filter(w => w.start * 60000 > Date.now() && w.y.length + w.m.length)
    .sort((a, b) => (b.y.length + b.m.length) - (a.y.length + a.m.length) || a.n.length - b.n.length || a.m.length - b.m.length || a.start - b.start)
    .forEach(w => { if (best.length < 5 && best.every(b => Math.abs(b.start - w.start) >= poll.duration)) best.push(w); });
  const body = h('div');

  const who = w => [
    !w.n.length && !w.u.length ? `Everyone who answered can make it (${answered.length})` : `${w.y.length + w.m.length} of ${answered.length} can make it`,
    w.m.length && `If needed: ${w.m.join(', ')}`, w.n.length && `Can't: ${w.n.join(', ')}`, w.u.length && `Haven't marked this time yet: ${w.u.join(', ')}`].filter(Boolean).join('. ') + '.';
  const choose = w => {
    const place = h('input', { value: poll.location, maxlength: 300 });
    ask({
      title: whenText(w.start, poll.duration),
      text: `Everyone on the poll gets an email with this time and a calendar file.${waiting.length ? ` ${plural(waiting.length, 'person has', 'people have')} not answered${toCheck ? ' or checked the new times' : ''} yet.` : ''}`,
      content: field('Where (optional)', place, 'An address or a video link.'), action: poll.final ? 'Change time and email everyone' : 'Set time and email everyone',
      run: async () => { const r = await call('finalize', { start: w.start, location: place.value }); await done('Time set.', r.failed); }
    });
  };
  const draw = () => {
    const detail = h('div', { 'aria-live': 'polite' });
    let picked = null;
    const grid = answered.length && buildGrid(poll.slots, {
      cell(el, i) {
        const n = answered.filter(p => 'ym'.includes(p.avail[i])).length, share = n / answered.length;
        // Skips the middle tones, where neither dark nor light numbers are easy to read.
        el.classList.add('heat'); el.style.setProperty('--heat', `${Math.round(share > .6 ? 40 + share * 60 : share * 70)}%`);
        el.classList.toggle('strong', share > .6); el.classList.toggle('picked', picked === i);
        el.textContent = n || '';
        el.setAttribute('aria-label', `${el.name12}, ${n} of ${answered.length} free`);
      }
    });
    grid && grid.root.addEventListener('click', e => {
      const el = e.target.closest('.cell[data-i]');
      if (!el) return;
      picked = +el.dataset.i; grid.paint();
      const w = windows.find(x => x.start === poll.slots[picked]);
      detail.replaceChildren(h('div', { class: 'panel' }, w
        ? [h('p', { class: 'when' }, whenText(w.start, poll.duration)), h('p', {}, who(w)), h('button', { class: 'btn slim', type: 'button', onclick: () => choose(w) }, 'Choose this time')]
        : h('p', {}, `A meeting of ${lengthText(poll.duration)} starting here would run past the times you offered.`)));
    });
    body.replaceChildren(...[
      poll.final && h('div', { class: 'panel' }, h('p', { class: 'when' }, `Set for ${whenText(poll.final.start, poll.duration)}`), poll.location && h('p', {}, `Where: ${poll.location}`), h('p', { class: 'soft' }, 'Choosing another time below emails everyone the change.')),
      h('h2', {}, 'Best times'),
      best.length && h('p', { class: 'soft small' }, `Shown in ${zone.replace(/_/g, ' ')} time`),
      best.length ? h('ul', { class: 'list' }, best.map(w => h('li', {}, h('div', {}, h('strong', {}, whenText(w.start, poll.duration)), h('br'), who(w)),
        poll.final?.start === w.start ? h('span', { class: 'soft' }, 'Chosen') : h('button', { class: 'btn slim', type: 'button', onclick: () => choose(w), 'aria-label': `Choose ${whenText(w.start, poll.duration)}` }, 'Choose'))))
        : h('p', {}, answered.length ? 'No offered time works for anyone who has answered.' : 'The best times appear here once people answer.'),
      grid && h('h2', {}, 'Everyone\'s availability'),
      grid && h('p', {}, `The number is how many of the ${answered.length} who answered are free. Select a time to see who.`),
      grid && h('div', { class: 'tools' }, zonePicker(draw)), grid && grid.el, detail].filter(Boolean));
  };

  const error = h('p', { class: 'error', role: 'alert' });
  const act = async (button, label, fn) => { error.textContent = ''; try { await busy(button, label, fn); } catch (err) { error.textContent = err.message; } };
  const canRemind = !poll.final && waiting.some(p => !p.isOrganizer && !p.isMe);
  const mine = people.find(p => p.isMe);

  const link = `${location.origin}${location.pathname}#join=${id}`;
  const linkBox = h('input', { value: link, readonly: true, onfocus: e => e.target.select() });
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast('Link copied.'); }
    catch { linkBox.focus(); linkBox.select(); toast('Press Cmd+C or Ctrl+C to copy the link.'); }
  };

  page(poll.title, [`${lengthText(poll.duration)}. ${people.length ? `${answered.length} of ${people.length} answered.${toCheck ? ` ${plural(toCheck, 'person still needs', 'people still need')} to check the new times.` : ''}` : 'No answers yet.'}`, host && `You're a co-organizer. ${poll.organizer} created this poll.`], !host,
    !poll.final && h('div', { class: 'panel share' },
      field('Link to share', linkBox, 'Anyone with this link can enter their email address and answer. They don\'t need an account.'),
      h('button', { class: 'btn primary', type: 'button', onclick: copy }, 'Copy link')),
    (myToken || host) && !poll.final && h('div', { class: 'row', style: 'margin-bottom:32px' }, h('a', { class: 'btn' + (mine?.avail ? '' : ' primary'), href: myToken ? `#poll=${id}&me=${myToken}` : `#join=${id}` }, mine?.avail ? 'Change my availability' : 'Mark my availability')),
    body,
    people.length > 0 && h('h2', {}, 'People'),
    people.length > 0 && h('ul', { class: 'list' }, people.map(p => h('li', {}, h('div', {}, h('strong', {}, p.name + (p.isMe ? ' (you)' : p.isOrganizer ? ' (organizer)' : '')), h('br'), h('span', { class: 'soft' }, p.email)),
      h('span', { class: 'soft' }, !p.avail ? 'Waiting' : p.avail.includes('u') ? 'New times to check' : /[ym]/.test(p.avail) ? 'Answered' : 'No times work'),
      !host && !p.isOrganizer && !poll.final && h('button', { class: 'btn slim', type: 'button', 'aria-label': `Remove ${p.name}`, onclick: () => ask({
        title: `Remove ${p.name}?`, text: 'Their answer is deleted and their link stops working. They are not emailed.', action: 'Remove',
        run: async () => { await call('drop', { email: p.email }); await done(`${p.name} removed.`); } }) }, 'Remove')))),
    h('div', { class: 'row', style: 'margin-top:20px' },
      canRemind && h('button', { class: 'btn', type: 'button', onclick: e => act(e.target, 'Sending…', async () => { const r = await call('remind'); await done(`Reminder sent to ${plural(r.sent, 'person', 'people')}.`, r.failed); }) }, 'Remind people who haven\'t answered'),
      !host && h('button', { class: 'btn', type: 'button', onclick: () => {
        const name = h('input', { required: true, maxlength: 120, value: poll.title });
        ask({ title: 'Rename this poll', text: `Links stay the same and nobody is emailed. Emails${poll.final ? ' and calendar events' : ''} already sent keep the old name.`, content: field('Meeting name', name), action: 'Save name',
          run: async () => { await call('rename', { title: name.value }); await done('Poll renamed.'); } });
        name.select();
      } }, 'Rename poll'),
      !host && !poll.final && h('a', { class: 'btn', href: `#poll=${id}&edit` }, 'Change dates and times'),
      !poll.final && h('button', { class: 'btn', type: 'button', onclick: () => {
        const box = h('textarea', { required: true });
        ask({ title: 'Invite more people', content: field('Email addresses', box, 'Separated by commas or new lines.'), action: 'Send invitations',
          run: async () => { const r = await call('invite', { people: parsePeople(box.value) }); await done(`Invited ${plural(r.sent, 'person', 'people')}.`, r.failed); } });
      } }, 'Invite more people'),
      !host && h('button', { class: 'btn', type: 'button', onclick: () => ask({ title: 'Delete this poll?', text: 'The poll and every answer are removed for good, and the links stop working. Nobody is emailed.', action: 'Delete poll',
        run: async () => { await call('remove'); location.hash = ''; toast('Poll deleted.'); } }) }, 'Delete poll')),
    remindedAt && canRemind && h('p', { class: 'soft small', style: 'margin-top:12px' }, `Last reminder: ${fmt(remindedAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`),
    hosts && h('h2', {}, 'Co-organizers'),
    hosts && h('p', {}, 'Co-organizers can see everyone\'s answers, invite and remind people, and choose the final time for this poll. They can\'t delete it or see your other polls.'),
    hosts?.length > 0 && h('ul', { class: 'list' }, hosts.map(o => h('li', {}, h('div', {}, h('strong', {}, o.name), h('br'), h('span', { class: 'soft' }, o.email)),
      h('button', { class: 'btn slim', type: 'button', 'aria-label': `Remove ${o.name} as co-organizer`, onclick: () => ask({
        title: `Remove ${o.name} as co-organizer?`, text: 'Their organizer link stops working. If they answered the poll, their availability stays. They are not emailed.', action: 'Remove',
        run: async () => { await call('removeHost', { email: o.email }); await done(`${o.name} is no longer a co-organizer.`); } }) }, 'Remove')))),
    hosts && h('div', { class: 'row', style: 'margin-top:20px' }, h('button', { class: 'btn', type: 'button', onclick: () => {
      const box = h('textarea', { required: true });
      ask({ title: 'Add co-organizers', text: 'Each person gets an email with a private link to manage this poll. To resend a link, enter the address again.', content: field('Email addresses', box, 'Separated by commas or new lines.'), action: 'Send organizer links',
        run: async () => { const r = await call('addHosts', { people: parsePeople(box.value) }); await done(`Sent ${plural(r.sent, 'organizer link', 'organizer links')}.`, r.failed); } });
    } }, 'Add co-organizers')),
    error);
  draw();
}

/* ---------- Routing ---------- */

async function route() {
  window.onbeforeunload = null;
  const q = new URLSearchParams(location.hash.slice(1));
  const id = q.get('poll'), me = q.get('me');
  app.replaceChildren(h('p', {}, 'Loading…'));
  scrollTo(0, 0);
  try {
    if (q.get('join')) await joinPage(q.get('join'));
    else if (id && me) await guestPage(id, me);
    else if (id && q.get('host')) await resultsPage(id, q.get('host'));
    else if (!store.get('key')) keyPage();
    else if (id && q.has('edit')) await editPage(id);
    else if (id) await resultsPage(id);
    else if (q.has('new')) newPage();
    else await homePage();
  } catch (err) {
    if (err.code === 'key') return keyPage(err.message);
    page('That didn\'t load', err.message, false, err.code === 'gone' ? '' : h('button', { class: 'btn', type: 'button', onclick: route }, 'Try again'));
  }
}
addEventListener('hashchange', route);
route();
})();
