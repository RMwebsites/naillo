import { SERVICES, ART, TRAVEL, SIZES, cleanSel, quote, euro, lines, availability, lisbonMs, lisbonTime, lisbonDate, cleanIg } from './core.js?v=4';

// O servidor só aceita marcações de naillo.pages.dev: as cópias (GitHub, site de teste) mandam para lá.
if (/\.github\.io$|\.naillo\.pages\.dev$/.test(location.hostname)) location.replace('https://naillo.pages.dev/' + (/\/en\//.test(location.pathname) ? 'en/' : '') + location.hash);
// Endereço do servidor de marcações. Vazio = modo de demonstração (nada é gravado), usado na pré-visualização neste PC.
const API = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '' : 'https://naillo-marcacoes.rafael-figueiredo-rafak.workers.dev';
const T = JSON.parse(document.getElementById('i18n').textContent), L = document.documentElement.lang.slice(0, 2);
const $ = s => document.querySelector(s), f = $('#bk'), loc = L === 'en' ? 'en-GB' : 'pt-PT';
let step = 0, days = null, slot = null, shown = 6, message = '';

const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const k in attrs) attrs[k] === true ? e.setAttribute(k, '') : attrs[k] !== false && attrs[k] != null && e.setAttribute(k, attrs[k]); e.append(...kids); return e; };
const row = (name, value, label, price, checked) => el('label', { class: 'row' }, el('input', { type: 'radio', name, value, checked: !!checked }), label, el('i', {}, price || ''));
const chip = (name, value, kids, o = {}) => el('label', { class: 'chip' }, el('input', { type: 'radio', name, value, disabled: !!o.off }), el('span', {}, ...kids));
const dfmt = (d, o) => new Intl.DateTimeFormat(loc, { timeZone: 'UTC', ...o }).format(new Date(d + 'T12:00:00Z'));

for (const s of SERVICES) $('#fs-service').append(row('service', s.id, s[L], typeof s.price === 'object' ? `${s.price.s}€ – ${s.price.l}€` : s.price + '€'));
for (const k in ART) $('#fs-art').append(row('art', k, ART[k][L], ART[k].price ? (ART[k].from ? '' : '+') + ART[k].price + '€' + (ART[k].from ? T.orMore : '') : '', k === 'none'));
for (const k in TRAVEL) $('#travel').append(row('travel', k, TRAVEL[k][L].replace(/^./, c => c.toUpperCase()), TRAVEL[k].price ? '+' + TRAVEL[k].price + '€' : T.free));

const val = n => f.elements[n]?.value;
const sel = () => cleanSel({ service: val('service'), size: val('size'), art: val('art'), hard: f.elements.hard.checked, removal: f.elements.removal.checked, place: val('place'), travel: val('travel') });

function drawSizes() {
  const s = SERVICES.find(x => x.id === val('service')), box = $('#fs-size .chips'), keep = val('size'), sized = s && typeof s.price === 'object';
  $('#fs-size').hidden = !sized; box.replaceChildren();
  if (sized) for (const k in SIZES) { const c = chip('size', k, [SIZES[k][L], el('b', {}, s.price[k] + '€')]); if (k === keep) c.firstChild.checked = true; box.append(c); }
  $('#r-hard').hidden = s?.id !== 'biab';
  $('#fs-art').hidden = $('#fs-more').hidden = s?.id === 'rem';
}
function ready() {
  if (step === 0) return !!sel();
  if (step === 1) return !!slot;
  return true;
}
function refresh() {
  $('#fs-travel').hidden = val('place') !== 'client';
  const s = sel();
  $('#tot').textContent = s ? euro(quote(s), L) : '–';
  $('#sum').textContent = !s ? (val('place') === 'client' && val('service') && !val('travel') ? T.pickTravel : val('service') && !$('#fs-size').hidden && !val('size') ? T.pickSize : T.pick) : slot ? when(slot) : lines(s, L)[0];
  $('#go').disabled = !ready();
  $('#go').textContent = step === 2 ? T.send : T.cont;
  [...$('#steps').children].forEach((b, i) => { i === step ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); b.disabled = i > step && !(i === 1 && s) && !(i === 2 && s && slot); });
}
const when = ms => { const d = lisbonDate(ms), g = o => dfmt(d, o).replace(/\.|-feira/g, ''); return `${g({ weekday: 'long' })}, ${g({ day: 'numeric' })} ${g({ month: 'long' }).slice(0, 3)}, ${lisbonTime(ms)}`; };
function go(n, scroll = true) {
  step = n; $('#err').textContent = '';
  document.querySelectorAll('[data-p]').forEach(p => p.hidden = +p.dataset.p !== n);
  if (n === 1) loadDays();
  refresh();
  if (scroll) $('#bk').scrollIntoView({ block: 'start' });
}

// Demonstração: compromissos inventados, só para se ver o calendário a funcionar.
function demoDays() {
  const now = Date.now(), busy = [];
  availability([], now).forEach((d, i) => { const at = (a, b) => busy.push([lisbonMs(d.date, a), lisbonMs(d.date, b)]);
    if (i % 5 === 1) at(0, 1440); else if (i % 5 === 0) at(630, 750); else if (i % 5 === 3) at(870, 960); });
  return availability(busy, now);
}
async function fetchDays(force) {
  if (days && !force) return days;
  if (!API) return days = demoDays();
  const r = await fetch(API + '/availability', { cache: 'no-store' }); if (!r.ok) throw 0;
  return days = (await r.json()).days;
}
async function loadDays(force) {
  const box = $('#days'); if (!days || force) box.replaceChildren(el('p', { class: 'mon', style: 'text-transform:none' }, T.loading));
  try { await fetchDays(force); } catch { box.replaceChildren(el('p', { style: 'grid-column:1/-1' }, T.loadErr)); return; }
  drawDays();
}
// Só dias com vagas, poucos de cada vez.
function drawDays() {
  const box = $('#days'), open = days.filter(d => d.slots.length); let mon = '';
  if (slot) shown = Math.max(shown, open.findIndex(d => d.date === lisbonDate(slot)) + 1);
  const picked = val('day'); box.replaceChildren(); $('#more').hidden = open.length <= shown;
  if (!open.length) box.append(el('p', { style: 'grid-column:1/-1' }, T.none));
  for (const d of open.slice(0, shown)) {
    const m = dfmt(d.date, { month: 'long' }); if (m !== mon) box.append(el('p', { class: 'mon' }, mon = m));
const c = chip('day', d.date, [el('small', {}, dfmt(d.date, { weekday: 'long' }).replace('-feira', '')), el('b', {}, dfmt(d.date, { day: 'numeric' })), ...(d.holiday || d.extra ? [el('small', {}, d.holiday ? T.hol : T.extra)] : [])]);
    if (slot ? lisbonDate(slot) === d.date : picked === d.date) c.firstChild.checked = true;
    box.append(c);
  }
  drawTimes();
}
$('#more').addEventListener('click', () => { shown += 6; drawDays(); });
function drawTimes() {
  const d = days?.find(x => x.date === val('day')), box = $('#times'); $('#fs-time').hidden = !d; box.replaceChildren(); if (!d) return;
  $('#tl').textContent = T.time + ' ' + dfmt(d.date, { weekday: 'long', day: 'numeric', month: 'long' }) + (d.holiday ? ' (' + d.holiday[L === 'en' ? 1 : 0] + ')' : '');
  for (const t of d.slots) { const c = chip('time', t, [el('b', {}, lisbonTime(t))]); if (t === slot) c.firstChild.checked = true; box.append(c); }
}

const errBox = $('#err');
function fail(m, name) { const i = name && f.elements[name]; if (i) { i.setAttribute('aria-invalid', 'true'); i.closest('.f').append(errBox); } errBox.textContent = m; i?.focus(); }
function clearErr() { errBox.textContent = ''; f.querySelectorAll('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid')); $('#bar').before(errBox); }
f.addEventListener('input', clearErr);
f.elements.ig.addEventListener('change', e => { const h = cleanIg(e.target.value); if (h) e.target.value = h; });
f.addEventListener('change', e => {
  const n = e.target.name;
  if (n === 'service') drawSizes();
  if (n === 'day') { slot = null; drawTimes(); refresh(); $('#fs-time').scrollIntoView({ block: 'nearest' }); return; }
  if (n === 'time') slot = +e.target.value;
  refresh();
});
$('#steps').addEventListener('click', e => { const i = [...$('#steps').children].indexOf(e.target); if (i >= 0 && !e.target.disabled) go(i); });

function compose(s, ig, name, note, ref) {
  const d = dfmt(lisbonDate(slot), { weekday: 'long', day: 'numeric', month: 'long' });
  return [T.m1.replace('{a}', val('article') || 'o/a').replace('{n}', name), '', T.m2.replace('{d}', d).replace('{t}', lisbonTime(slot)), ...lines(s, L).map(x => '• ' + x), '• ' + T.m3 + ' ' + euro(quote(s), L), ...(note ? ['', note] : []), '', '@' + ig + (ref ? ' · ' + T.ref + ' ' + ref : '')].join('\n');
}
f.addEventListener('submit', async e => {
  e.preventDefault(); if (!ready()) return;
  if (step < 2) return go(step + 1);
  const ig = cleanIg(val('ig')), name = val('name').trim(), err = m => fail(m); clearErr();
  if (!ig) return fail(T.eIg, 'ig');
  if (!name) return fail(T.eName, 'name');
  if (!f.elements.ok.checked) return fail(T.eOk);
  const s = sel(), note = val('note').trim(), b = $('#go'); b.disabled = true; b.textContent = T.sending;
  let ref = 'DEMO';
  try {
    if (API) {
      const r = await fetch(API + '/book', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sel: s, start: slot, ig, name, note, lang: L, site: val('site') }) });
      if (r.status === 409) { slot = null; days = null; go(1); err(T.taken); return; }
      if (r.status === 429) { refresh(); err(T.many); return; }
      if (!r.ok) throw 0; ref = (await r.json()).ref;
    }
  } catch { refresh(); err(T.eNet); return; }
  message = compose(s, ig, name, note, ref); $('#msg').textContent = message;
  document.querySelectorAll('[data-p]').forEach(p => p.hidden = true); $('#steps').hidden = $('#bar').hidden = true; $('#steps').style.display = $('#bar').style.display = 'none';
  $('#done').hidden = false; $('#bk').scrollIntoView({ block: 'start' }); $('#done').focus({ preventScroll: true });
});
$('#send').addEventListener('click', async () => {
  let ok = true;
  try { await navigator.clipboard.writeText(message); } catch { const r = document.createRange(); r.selectNodeContents($('#msg')); const g = getSelection(); g.removeAllRanges(); g.addRange(r); ok = document.execCommand('copy'); }
  $('#copied').textContent = ok ? T.copied : T.copyErr;
  // ig.me abre a conversa na app; no computador não é suportado, por isso abre o perfil.
  const phone = /iPhone|iPad|Android/i.test(navigator.userAgent), u = phone ? 'https://ig.me/m/naill.lo' : 'https://www.instagram.com/naill.lo/';
  if (ok) phone ? location.assign(u) : window.open(u, '_blank', 'noopener');
});
$('#again').addEventListener('click', () => { f.reset(); slot = null; days = null; shown = 6; $('#done').hidden = true; $('#copied').textContent = ''; $('#steps').hidden = $('#bar').hidden = false; $('#steps').style.display = $('#bar').style.display = ''; drawSizes(); go(0); });

$('#demo').hidden = !!API;
drawSizes(); refresh();
fetchDays().then(ds => { const d = ds.find(x => x.slots.length); if (d) { $('#next').append(T.next, el('b', {}, when(d.slots[0]))); $('#next').hidden = false; } }).catch(() => {});

// Galeria: dedo, rato, setas ou teclado.
const reel = $('#reel'), thumb = $('#thumb'); let drag = null;
const pos = () => { const m = reel.scrollWidth - reel.clientWidth, x = reel.scrollLeft; $('#prev').disabled = x < 4; $('#nxt').disabled = x > m - 4; const w = Math.max(.12, reel.clientWidth / reel.scrollWidth); thumb.style.width = w * 100 + '%'; thumb.style.transform = `translateX(${(m ? x / m : 0) * (1 / w - 1) * 100}%)`; };
const step1 = d => reel.scrollBy({ left: d * (reel.children[1].offsetLeft - reel.children[0].offsetLeft) * Math.max(1, Math.floor(reel.clientWidth / 620)), behavior: moving ? 'smooth' : 'auto' });
const moving = document.documentElement.classList.contains('m');
$('#prev').addEventListener('click', () => step1(-1)); $('#nxt').addEventListener('click', () => step1(1));
reel.addEventListener('scroll', pos, { passive: true }); addEventListener('resize', pos); reel.addEventListener('dragstart', e => e.preventDefault()); pos();
reel.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) { drag = [e.clientX, reel.scrollLeft]; reel.classList.add('drag'); reel.setPointerCapture(e.pointerId); } });
reel.addEventListener('pointermove', e => { if (drag) reel.scrollLeft = drag[1] - (e.clientX - drag[0]); });
for (const n of ['pointerup', 'pointercancel']) reel.addEventListener(n, () => { drag = null; reel.classList.remove('drag'); });

// Pó de fada: segue o dedo ou o rato e salta quando se escolhe algo. Pára sozinho.
if (moving) {
  const cv = $('#dust'), cx = cv.getContext('2d'), P = []; let on = false, last = 0, lx = 0, ly = 0;
  const size = () => { const r = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * r; cv.height = innerHeight * r; cx.setTransform(r, 0, 0, r, 0, 0); }; size(); addEventListener('resize', size);
  const tint = ['#ffffff', '#fff6cf', '#ffe1f0', '#f0dcff'];
  const add = (x, y, n, v) => { for (let i = 0; i < n && P.length < 90; i++) { const a = Math.random() * 6.28, k = Math.random() * v; P.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k - .3, r: 3 + Math.random() * 6, t: 1, d: .012 + Math.random() * .014, s: Math.random() * 6, c: tint[Math.random() * 4 | 0] }); } if (!on && P.length) { on = true; last = performance.now(); requestAnimationFrame(tick); } };
  function tick(now) {
    const f = Math.min(3, (now - last) / 16.7); last = now; cx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = P.length; i--;) { const p = P[i]; p.t -= p.d * f; if (p.t <= 0) { P.splice(i, 1); continue; } p.x += (p.vx + Math.sin(p.s + p.t * 7) * .35) * f; p.y += p.vy * f; p.vy += .018 * f; p.vx *= .985;
      const r = p.r * Math.sin(Math.min(1, p.t * 1.4) * 1.57), q = r * .2; cx.globalAlpha = Math.min(1, p.t * 1.6); cx.fillStyle = p.c; cx.shadowColor = '#ff7fb2'; cx.shadowBlur = 5; cx.beginPath(); cx.moveTo(p.x, p.y - r); cx.quadraticCurveTo(p.x + q * .4, p.y - q * .4, p.x + r, p.y); cx.quadraticCurveTo(p.x + q * .4, p.y + q * .4, p.x, p.y + r); cx.quadraticCurveTo(p.x - q * .4, p.y + q * .4, p.x - r, p.y); cx.quadraticCurveTo(p.x - q * .4, p.y - q * .4, p.x, p.y - r); cx.fill(); }
    cx.globalAlpha = 1; if (P.length) requestAnimationFrame(tick); else { on = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  addEventListener('pointermove', e => { if (Math.hypot(e.clientX - lx, e.clientY - ly) > 22) { lx = e.clientX; ly = e.clientY; add(lx, ly, 1, .6); } }, { passive: true });
  addEventListener('touchmove', e => { const t = e.touches[0]; if (Math.hypot(t.clientX - lx, t.clientY - ly) > 26) { lx = t.clientX; ly = t.clientY; add(lx, ly, 1, .7); } }, { passive: true });
  addEventListener('pointerdown', e => add(e.clientX, e.clientY, 7, 2.2), { passive: true });
  f.addEventListener('change', e => { const b = e.target.getBoundingClientRect(); if (/radio|checkbox/.test(e.target.type)) add(b.left + b.width / 2, b.top + b.height / 2, 12, 2.8); });
}

const dock = $('#dock'), vis = new Map(), io = new IntersectionObserver(es => { es.forEach(e => vis.set(e.target, e.isIntersecting)); dock.classList.toggle('off', [...vis.values()].some(Boolean)); });
io.observe($('.hero')); io.observe($('#marcar')); io.observe($('footer'));
const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } }), { rootMargin: '0px 0px -8%' });
document.querySelectorAll('.rv').forEach(e => rv.observe(e));
