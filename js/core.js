// Regras de marcação partilhadas pelo site e pelo servidor (worker). Sem dependências.
export const CFG = { open: 9 * 60, close: 18 * 60, lunch: [13 * 60, 14 * 60], dur: 120, gap: 30, days: 60, noticeH: 24, tz: 'Europe/Lisbon' };

const sized = (a, b, c) => ({ s: a, m: b, l: c });
export const SERVICES = [
  { id: 'gel', pt: 'Extensão c/ gel', en: 'Gel extensions', price: sized(19, 20, 22) },
  { id: 'gelx', pt: 'Gel-X (gel c/ tips)', en: 'Gel-X (gel with tips)', price: sized(19, 20, 22) },
  { id: 'acr', pt: 'Extensão c/ acrílico', en: 'Acrylic extensions', price: sized(24, 25, 27) },
  { id: 'biab', pt: 'BIAB + verniz gel', en: 'BIAB + gel polish', price: sized(13, 14, 15) },
  { id: 'vgel', pt: 'Verniz de gel', en: 'Gel polish', price: 10 },
  { id: 'mani', pt: 'Manicure c/ verniz normal', en: 'Manicure with regular polish', price: 8 },
  { id: 'pedi', pt: 'Pedicure c/ verniz normal', en: 'Pedicure with regular polish', price: 13 },
  { id: 'pedig', pt: 'Pedicure c/ verniz gel', en: 'Pedicure with gel polish', price: 17 },
  { id: 'rem', pt: 'Remoção de gel/acrílico', en: 'Gel/acrylic removal', price: 5 }
];
export const SIZES = { s: { pt: 'Curtas', en: 'Short' }, m: { pt: 'Médias', en: 'Medium' }, l: { pt: 'Grandes', en: 'Long' } };
export const ART = { none: { pt: 'Sem nail art', en: 'No nail art', price: 0 }, simple: { pt: 'Designs simples', en: 'Simple designs', price: 5 }, complex: { pt: 'Designs complexos', en: 'Complex designs', price: 6, from: true } };
export const TRAVEL = { d2: { pt: 'até 2km', en: 'up to 2km', price: 0 }, d5: { pt: '2km – 5km', en: '2km – 5km', price: 1 }, d10: { pt: '5km – 10km', en: '5km – 10km', price: 2 }, d15: { pt: '10km – 15km', en: '10km – 15km', price: 3 }, d20: { pt: '15km – 20km', en: '15km – 20km', price: 4 } };

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/** Valida e limpa a escolha; devolve null se for inválida. */
export function cleanSel(x) {
  const v = SERVICES.find(s => s.id === x?.service); if (!v) return null;
  const sizes = typeof v.price === 'object';
  if (sizes && !has(SIZES, x.size)) return null;
  const art = x.art || 'none'; if (!has(ART, art)) return null;
  const place = x.place === 'client' ? 'client' : 'rita';
  if (place === 'client' && !has(TRAVEL, x.travel)) return null;
  const rem = v.id === 'rem';
  return { service: v.id, size: sizes ? x.size : null, art: rem ? 'none' : art, hard: v.id === 'biab' && !!x.hard, removal: !rem && !!x.removal, place, travel: place === 'client' ? x.travel : null };
}
export function quote(sel) {
  const v = SERVICES.find(s => s.id === sel.service);
  let t = sel.size ? v.price[sel.size] : v.price;
  t += ART[sel.art].price + (sel.hard ? 2 : 0) + (sel.removal ? 5 : 0) + (sel.travel ? TRAVEL[sel.travel].price : 0);
  return { total: t, from: !!ART[sel.art].from };
}
export const euro = (q, l) => (q.from ? (l === 'en' ? 'from ' : 'desde ') : '') + q.total + '€';
export function lines(sel, l) {
  const v = SERVICES.find(s => s.id === sel.service), o = [v[l] + (sel.size ? ', ' + SIZES[sel.size][l].toLowerCase() : '')];
  if (sel.hard) o.push('Hard gel (+2€)');
  if (sel.art !== 'none') o.push('Nail art: ' + ART[sel.art][l].toLowerCase());
  if (sel.removal) o.push(l === 'en' ? 'Removal of another nail tech’s product (+5€)' : 'Remoção de produto de outra nail tech (+5€)');
  o.push(sel.place === 'client' ? (l === 'en' ? 'At my home, ' : 'Em minha casa, ') + TRAVEL[sel.travel][l] : (l === 'en' ? 'At Rita’s, Odivelas' : 'Em casa da Rita, Odivelas'));
  return o;
}

const p2 = n => String(n).padStart(2, '0');
const addDays = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
export function holidays(y) {
  const a = y % 19, b = y / 100 | 0, c = y % 100, d = b >> 2, e = b % 4, f = (b + 8) / 25 | 0, g = (b - f + 1) / 3 | 0, h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, L = (32 + 2 * e + 2 * i - h - k) % 7, m = (a + 11 * h + 22 * L) / 451 | 0, q = h + L - 7 * m + 114;
  const E = `${y}-${p2(q / 31 | 0)}-${p2(q % 31 + 1)}`;
  return { [`${y}-01-01`]: ['Ano Novo', 'New Year’s Day'], [addDays(E, -2)]: ['Sexta-feira Santa', 'Good Friday'], [E]: ['Páscoa', 'Easter'], [`${y}-04-25`]: ['Dia da Liberdade', 'Freedom Day'], [`${y}-05-01`]: ['Dia do Trabalhador', 'Labour Day'], [addDays(E, 60)]: ['Corpo de Deus', 'Corpus Christi'], [`${y}-06-10`]: ['Dia de Portugal', 'Portugal Day'], [`${y}-08-15`]: ['Assunção de Nossa Senhora', 'Assumption Day'], [`${y}-10-05`]: ['Implantação da República', 'Republic Day'], [`${y}-11-01`]: ['Todos os Santos', 'All Saints’ Day'], [`${y}-12-01`]: ['Restauração da Independência', 'Restoration of Independence'], [`${y}-12-08`]: ['Imaculada Conceição', 'Immaculate Conception'], [`${y}-12-25`]: ['Natal', 'Christmas Day'] };
}
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: CFG.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const parts = ms => Object.fromEntries(fmt.formatToParts(new Date(ms)).map(x => [x.type, x.value]));
export const lisbonDate = ms => { const p = parts(ms); return `${p.year}-${p.month}-${p.day}`; };
export const lisbonTime = ms => { const p = parts(ms); return `${p.hour}:${p.minute}`; };
/** Data + minutos desde a meia-noite em Lisboa -> ms UTC (respeita a hora de verão). */
export function lisbonMs(date, min) {
  const [y, m, d] = date.split('-').map(Number), g = Date.UTC(y, m - 1, d, 0, min), p = parts(g);
  return g - (Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute) - g);
}
// Dias (mês-dia) em que a Rita nunca trabalha: Natal, Ano Novo e vésperas.
export const CLOSED = ['12-24', '12-25', '12-31', '01-01'];
// extra: datas (AAAA-MM-DD) em que a Rita também trabalha, vindas do calendário "Férias Rita".
export function workDays(now, c = CFG, extra = new Set()) {
  const o = [], t = lisbonDate(now);
  for (let i = 0; i <= c.days; i++) {
    const d = addDays(t, i), w = new Date(d + 'T12:00:00Z').getUTCDay(), h = holidays(+d.slice(0, 4))[d] || null;
    const normal = w === 0 || w === 6 || h;
    if ((normal || extra.has(d)) && !CLOSED.includes(d.slice(5))) o.push({ date: d, holiday: h, ...(!normal && { extra: true }) });
  }
  return o;
}
// Almoço (c.lunch): nenhuma marcação o pode tocar, mas pode acabar às 13:00 e começar às 14:00, sem intervalo extra.
/** Horas livres de um dia. busy = [[inicioMs, fimMs], ...]; garante c.gap minutos antes e depois de qualquer evento. */
export function freeSlots(date, busy, now, c = CFG) {
  const M = 6e4, end = lisbonMs(date, c.close), q = 15 * M, [l0, l1] = c.lunch.map(x => lisbonMs(date, x)), o = []; let t = lisbonMs(date, c.open);
  while (t + c.dur * M <= end) {
    const hit = busy.filter(([s, e]) => s < t + (c.dur + c.gap) * M && e > t - c.gap * M);
    if (hit.length) { t = Math.max(t + q, Math.ceil((Math.max(...hit.map(b => b[1])) + c.gap * M) / q) * q); continue; }
    if (t < l1 && t + c.dur * M > l0) { t = l1; continue; }
    if (t >= now + c.noticeH * 36e5) o.push(t);
    t += (c.dur + c.gap) * M;
  }
  return o;
}
export const availability = (busy, now, c = CFG, extra) => workDays(now, c, extra).map(d => ({ ...d, slots: freeSlots(d.date, busy, now, c) }));
export const cleanIg = s => { const h = String(s || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, '').toLowerCase(); return /^[a-z0-9._]{1,30}$/.test(h) ? h : null; };
