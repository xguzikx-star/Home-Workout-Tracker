'use strict';
/* Zakładka Analiza: wykresy, obciążenie mięśni, siła, regularność i wnioski. */
let rangeSel = ''; // '' to bieżący miesiąc, 'RRRR-MM' wybrany miesiąc, 'w1' bieżący tydzień, 'w12' i 'y' dłuższe okresy
const pl = (n, d = 1) => (+n || 0).toLocaleString('pl-PL', { maximumFractionDigits: d });
const mondayOf = k => addDays(k, -((fromKey(k).getDay() + 6) % 7));
const shortDate = k => fromKey(k).toLocaleDateString('pl-PL', { day: 'numeric', month: 'numeric' });
const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);
const weeksBack = n => { const now = mondayOf(dayKey()); return Array.from({ length: n }, (_, i) => addDays(now, -7 * (n - 1 - i))); };
const niceMax = v => { const p = 10 ** Math.floor(Math.log10(Math.max(1, v))); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(x => x * p).find(x => x >= v) || v; };

// Wykres słupkowy. rows: {label, tip, parts: [{v, color}]}; dotknięcie słupka pokazuje dokładne wartości pod wykresem.
function columns(rows, { goal, unit = '', name, top: cap }) {
  const W = 340, H = 150, left = 46, base = 124, top = 10, max = cap || niceMax(Math.max(goal || 0, ...rows.map(r => sum(r.parts, p => p.v)), 1)), slot = (W - left) / rows.length, bw = Math.min(24, slot * 0.68), y = v => base - v / max * (base - top), every = Math.ceil(rows.length / 6);
  const bars = rows.map((r, i) => {
    const x = left + slot * i + (slot - bw) / 2; let at = 0; const shown = r.parts.filter(p => p.v > 0);
    const marks = shown.map((p, k) => { const y0 = y(at), y1 = y(at + p.v), gap = k ? 2 : 0, h = Math.max(1, y0 - y1 - gap), rr = k === shown.length - 1 ? Math.min(4, h, bw / 2) : 0; at += p.v; return `<path d="M${x} ${y0 - gap}V${y0 - gap - h + rr}Q${x} ${y0 - gap - h} ${x + rr} ${y0 - gap - h}H${x + bw - rr}Q${x + bw} ${y0 - gap - h} ${x + bw} ${y0 - gap - h + rr}V${y0 - gap}Z" fill="${p.color}"/>`; }).join('');
    return `${marks}<rect class="hit" x="${left + slot * i}" y="0" width="${slot}" height="${H}" data-tip="${esc(r.tip)}"/>${(rows.length - 1 - i) % every ? '' : `<text x="${i === rows.length - 1 ? W : x + bw / 2}" y="143" text-anchor="${i === rows.length - 1 ? 'end' : 'middle'}">${r.label}</text>`}`;
  }).join('');
  const grid = [0, 0.5, 1].map(f => `<path d="M${left} ${y(max * f)}H${W}" stroke="rgba(255,255,255,.16)"/><text x="${left - 6}" y="${y(max * f) + 4}" text-anchor="end">${pl(max * f, 1)}</text>`).join('');
  const line = goal ? `<path d="M${left} ${y(goal)}H${W}" stroke="#ead9dc" stroke-width="1.5" stroke-dasharray="6 4"/>` : '';
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)}">${grid}${bars}${line}</svg><p class="tip mute">${goal ? `Linia przerywana oznacza cel: ${pl(goal, 0)}${unit}.` : 'Dotknij słupka, aby zobaczyć szczegóły.'}</p></div>`;
}
// Wykres liniowy. pts: {k: data, v, tip}
function lineChart(pts, { name, digits = 1 }) {
  const W = 340, H = 150, left = 38, right = 46, base = 124, top = 14, vs = pts.map(p => p.v), pad = Math.max((Math.max(...vs) - Math.min(...vs)) * 0.2, 1), lo = Math.max(0, Math.min(...vs) - pad), hi = Math.max(...vs) + pad, span = Math.max(1, daysBetween(pts[0].k, pts[pts.length - 1].k));
  const x = p => left + 6 + (pts.length === 1 ? 0.5 : daysBetween(pts[0].k, p.k) / span) * (W - left - right - 6), y = v => base - (v - lo) / (hi - lo) * (base - top), end = pts[pts.length - 1];
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)}">${[lo, (lo + hi) / 2, hi].map(v => `<path d="M${left} ${y(v)}H${W - right + 6}" stroke="rgba(255,255,255,.16)"/><text x="${left - 6}" y="${y(v) + 4}" text-anchor="end">${pl(v, digits)}</text>`).join('')}
    <polyline points="${pts.map(p => `${x(p)},${y(p.v)}`).join(' ')}" fill="none" stroke="#2fae9b" stroke-width="2" stroke-linejoin="round"/>${pts.map(p => `<circle cx="${x(p)}" cy="${y(p.v)}" r="4.5" fill="#86dcca" stroke="#20151d" stroke-width="2"/>`).join('')}
    <text class="end" x="${x(end) + 9}" y="${y(end.v) + 5}">${pl(end.v, digits)}</text><text x="${x(pts[0])}" y="143" text-anchor="${pts.length === 1 ? 'middle' : 'start'}">${shortDate(pts[0].k)}</text>${pts.length > 1 ? `<text x="${x(end)}" y="143" text-anchor="middle">${shortDate(end.k)}</text>` : ''}
    ${pts.map(p => `<circle class="hit" cx="${x(p)}" cy="${y(p.v)}" r="16" data-tip="${esc(p.tip)}"/>`).join('')}</svg><p class="tip mute">Dotknij punktu, aby zobaczyć szczegóły.</p></div>`;
}
document.addEventListener('click', ev => { const h = ev.target.closest('.hit'); if (h) h.closest('.chart').querySelector('.tip').textContent = h.dataset.tip; });

function muscleLoad(list, weeks) {
  const load = {}; Object.keys(MUSCLE_NAMES).forEach(m => { load[m] = 0; });
  list.forEach(l => array(l.ex).forEach(e => { const n = array(e.sets).filter(isWork).length, [main, help] = musclesOf(e); main.forEach(m => { load[m] += n; }); help.forEach(m => { load[m] += n / 2; }); }));
  Object.keys(load).forEach(m => { load[m] /= weeks; });
  return load;
}

// ---------- Okres analizy ----------
const MONTH_IN = ['w styczniu', 'w lutym', 'w marcu', 'w kwietniu', 'w maju', 'w czerwcu', 'w lipcu', 'w sierpniu', 'we wrześniu', 'w październiku', 'w listopadzie', 'w grudniu'], MONTH_OF = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const monthKey = k => String(k).slice(0, 7), monthStep = (m, n) => { const [y, q] = m.split('-').map(Number); return monthKey(dayKey(new Date(y, q - 1 + n, 1))); }, monthLast = m => addDays(`${monthStep(m, 1)}-01`, -1);
const monthName = m => fromKey(`${m}-01`).toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' });
const inRange = (k, r) => k >= r.from && k <= r.to, logsOf = r => logs.filter(l => doneSets(l) > 0 && inRange(logDay(l), r));
// Trwający miesiąc porównujemy z tą samą liczbą dni poprzedniego, żeby porównanie było uczciwe
function range() {
  const today = dayKey();
  if (rangeSel === 'w1') { const from = mondayOf(today), n = daysBetween(from, today) + 1; return { kind: 'w1', from, to: today, last: addDays(from, 6), now: true, at: 'w tym tygodniu', days: n, prev: { from: addDays(from, -7), to: addDays(from, n - 8) }, than: 'poprzedniego tygodnia', note: 'Tydzień jeszcze trwa, dlatego porównuję go z takim samym początkiem poprzedniego.' }; }
  if (rangeSel === 'w12' || rangeSel === 'y') { const from = rangeSel === 'w12' ? addDays(mondayOf(today), -77) : `${monthStep(monthKey(today), -11)}-01`, n = daysBetween(from, today) + 1; return { kind: rangeSel, from, to: today, now: true, at: rangeSel === 'w12' ? 'w ostatnich 12 tygodniach' : 'w ostatnich 12 miesiącach', days: n, prev: { from: addDays(from, -n), to: addDays(from, -1) }, than: 'poprzedniego okresu', note: 'Zmiana dotyczy poprzedniego okresu o tej samej długości.' }; }
  const m = rangeSel || monthKey(today), last = monthLast(m), now = m === monthKey(today), to = now ? today : last, q = +m.slice(5) - 1, p = monthStep(m, -1), pq = +p.slice(5) - 1, n = daysBetween(`${m}-01`, to) + 1, pTo = now && to < last ? addDays(`${p}-01`, n - 1) : monthLast(p);
  return { kind: 'm', m, from: `${m}-01`, to, last, now, at: `${MONTH_IN[q]} ${m.slice(0, 4)}`, days: n, prev: { from: `${p}-01`, to: pTo < monthLast(p) ? pTo : monthLast(p) }, than: MONTH_OF[pq], note: now && to < last ? `Miesiąc jeszcze trwa, dlatego porównuję go z takim samym początkiem ${MONTH_OF[pq]}.` : `Zmiana dotyczy ${MONTH_OF[pq]}.` };
}
const firstDay = () => [...allMoves().map(m => m.day), ...Object.keys(days), ...Object.keys(health.checkins), ...measures.map(m => m.date)].filter(k => /^\d{4}-\d{2}-\d{2}/.test(k) && k <= dayKey()).sort()[0] || dayKey();
function rangePicker(r) {
  const now = monthKey(dayKey()), first = monthKey(firstDay()), months = []; for (let m = now; m >= first && months.length < 120; m = monthStep(m, -1)) months.push(m);
  if (r.kind === 'm' && !months.includes(r.m)) months.push(r.m);
  const arrow = (n, label, off) => `<button class="round small" data-a="monthstep" data-v="${n}" aria-label="${label}" ${off ? 'disabled' : ''}>${n < 0 ? '‹' : '›'}</button>`;
  return `<div class="monthpick">${arrow(-1, 'Poprzedni miesiąc', r.kind === 'm' && r.m <= first)}<select data-change="range" aria-label="Okres analizy"><optgroup label="Teraz"><option value="w1" ${r.kind === 'w1' ? 'selected' : ''}>Bieżący tydzień</option></optgroup><optgroup label="Miesiąc">${months.map(m => `<option value="${m}" ${r.m === m ? 'selected' : ''}>${capital(monthName(m))}</option>`).join('')}</optgroup><optgroup label="Dłuższy okres"><option value="w12" ${r.kind === 'w12' ? 'selected' : ''}>Ostatnie 12 tygodni</option><option value="y" ${r.kind === 'y' ? 'selected' : ''}>Ostatnie 12 miesięcy</option></optgroup></select>${arrow(1, 'Następny miesiąc', r.kind !== 'm' || r.m >= now)}</div>`;
}
// Dzieli okres na dni, tygodnie (przycięte do okresu) albo miesiące
function slices(r, by) {
  const out = []; let k = r.from; const stop = r.last || r.to;
  while (k <= stop) { const end = by === 'day' ? k : by === 'week' ? addDays(mondayOf(k), 6) : monthLast(monthKey(k)), to = end < stop ? end : stop; out.push({ from: k, to, label: by === 'month' ? fromKey(k).toLocaleDateString('pl-PL', { month: 'short' }).replace('.', '') : by === 'day' ? String(+k.slice(8)) : shortDate(k), full: by === 'month' ? capital(monthName(monthKey(k))) : k === to ? dateText(k) : `${shortDate(k)}–${shortDate(to)}` }); k = addDays(to, 1); }
  return out;
}
const daysIn = s => Array.from({ length: Math.max(0, daysBetween(s.from, s.to < dayKey() ? s.to : dayKey()) + 1) }, (_, i) => addDays(s.from, i));
// Średnia dzienna z dni, w których jest wpis
const dailyAvg = (s, get) => { const v = daysIn(s).map(get).filter(Boolean); return v.length ? mean(v) : 0; };

// Wnioski powstają tylko wtedy, gdy jest wystarczająco dużo danych.
function insights(moves, r) {
  const out = [], now = moves.filter(m => inRange(m.day, r)), before = moves.filter(m => inRange(m.day, r.prev)), a = sum(now, m => m.minutes), b = sum(before, m => m.minutes), str = now.filter(m => m.strength).map(m => m.log), At = capital(r.at);
  if (b >= 60 && a && r.days >= 7) { const d = Math.round((a - b) / b * 100); out.push(Math.abs(d) < 10 ? `${At} było podobnie dużo ruchu jak w tym samym czasie ${r.kind === 'm' ? r.than : 'wcześniej'}.` : `${At} było o ${Math.abs(d)}% ${d > 0 ? 'więcej' : 'mniej'} ruchu niż ${r.kind === 'm' ? `w tym samym czasie ${r.than}` : 'w poprzednim okresie'}.${d < 0 && r.now ? ' Wróć krótkim treningiem, zamiast nadrabiać wszystko naraz.' : ''}`); }
  if (str.length >= 4) {
    const load = muscleLoad(str, Math.max(1, r.days / 7)), order = ['uda', 'posladki', 'plecy', 'klatka', 'barki', 'brzuch'].sort((x, y) => load[x] - load[y]);
    if (load[order[0]] < load[order[5]] * 0.4) out.push(`Najmniej pracy przypadło na: ${MUSCLE_NAMES[order[0]]}, a najwięcej na: ${MUSCLE_NAMES[order[5]]}.${r.now ? ' Przy zamianie ćwiczeń wybieraj warianty na słabszą partię.' : ''}`);
    if (str.filter(l => /ciężko/i.test(l.feel || '')).length > str.length / 2) out.push(`Ponad połowa treningów była za trudna.${r.now ? ' Zostań na tym tygodniu dłużej albo wybierz krótszą wersję.' : ''}`);
    const byName = {}; [...str].reverse().forEach(l => array(l.ex).forEach(e => { const s = bestSet(e); if (s) (byName[`${libId(e)}~${variantOf(e)}`] ??= []).push(setScore(e, s)); }));
    const up = Object.entries(byName).filter(([, v]) => v.length > 1 && v[v.length - 1] > v[0]).map(([n]) => n); if (up.length) out.push(`Siła wzrosła w ${plural(up.length, 'ćwiczeniu', 'ćwiczeniach', 'ćwiczeniach')}, między innymi: ${nameOf(up[0].split('~')[0])}.`);
  }
  if (now.length >= 8) { const n7 = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'], c = Array(7).fill(0); now.forEach(m => { c[(fromKey(m.day).getDay() + 6) % 7]++; }); const i = c.indexOf(Math.max(...c)); if (c[i] >= now.length / 4) out.push(`Najwięcej aktywności wypadło w dzień: ${n7[i]}.`); }
  const st = daysIn(r).map(stepsOn).filter(Boolean); if (st.length >= 5) { const avg = Math.round(mean(st)); out.push(avg >= settings.stepGoal ? `Średnia to ${pl(avg, 0)} kroków dziennie, czyli cel został osiągnięty.` : `Średnia to ${pl(avg, 0)} kroków dziennie.${r.now ? ' Najłatwiej dodać 10 minut spaceru, czyli około 1000 kroków.' : ''}`); }
  return out.slice(0, 5);
}
// Miesiąc jako zwykły kalendarz, dłuższy okres jako kolejne tygodnie
function moveCalendar(r, minutesOn) {
  const cls = k => { const v = minutesOn[k] || 0; return k > dayKey() ? 'off' : v >= 30 ? 'c3' : v >= 15 ? 'c2' : v ? 'c1' : ''; }, active = daysIn(r).filter(k => minutesOn[k]).length, label = `Kalendarz ruchu, liczba aktywnych dni: ${active}`;
  if (r.kind === 'm' || r.kind === 'w1') return `<div class="monthcal" role="img" aria-label="${label}">${['pn', 'wt', 'śr', 'cz', 'pt', 'so', 'nd'].map(d => `<b>${d}</b>`).join('')}${'<span class="none"></span>'.repeat((fromKey(r.from).getDay() + 6) % 7)}${slices(r, 'day').map(d => `<span class="${cls(d.from)}">${d.label}</span>`).join('')}</div>`;
  const list = []; for (let w = mondayOf(r.from); w <= r.to; w = addDays(w, 7)) list.push(w);
  return `<div class="cal" style="grid-template-columns:repeat(${list.length},1fr);gap:${list.length > 20 ? 2 : 4}px" role="img" aria-label="${label}">${list.map(w => `<div>${Array.from({ length: 7 }, (_, i) => `<i class="${cls(addDays(w, i))}"></i>`).join('')}</div>`).join('')}</div>`;
}

function analysisPage() {
  const moves = allMoves(), r = range();
  if (!moves.length && !Object.keys(days).length && !Object.keys(health.checkins).length) return `<div class="page"><h1>Analiza</h1><div class="empty"><img src="k2-07.webp" alt="Koksik czeka z łapami przy pyszczku"><p class="soft">Po pierwszym treningu lub spacerze zobaczysz tutaj trendy, obciążenie mięśni i wnioski. Koksik twierdzi, że analizuje już teraz.</p></div>${aimsBlock()}${goalCard()}</div>`;
  const inside = moves.filter(m => inRange(m.day, r)), older = moves.some(m => m.day <= r.prev.to), before = older ? moves.filter(m => inRange(m.day, r.prev)) : [], logsIn = inside.filter(m => m.strength).map(m => m.log), minutesOn = {}; moves.forEach(m => { minutesOn[m.day] = (minutesOn[m.day] || 0) + m.minutes; });
  const seen = {}; logsIn.forEach(l => array(l.ex).forEach(e => { if (array(e.sets).some(isWork)) seen[libId(e)] = (seen[libId(e)] || 0) + 1; }));
  const lift = Object.keys(seen).length ? `<h2>Postępy w ćwiczeniach</h2><p class="mute">Trend porównuje ten sam wariant wykonania. Dotknij ćwiczenia, aby zobaczyć historię.</p>${Object.entries(seen).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, n]) => `<button class="pickrow" data-a="exopen" data-v="${esc(id)}">${artMini(libById(id).name)}<span><b>${esc(nameOf(id))}</b><span class="mute">${plural(n, 'trening', 'treningi', 'treningów')} w okresie</span></span><span class="tr">${trendChip(trendOf(id))}</span></button>`).join('')}<button class="btn line foot" data-a="lib">Wszystkie ćwiczenia</button>` : '';
  const overview = () => {
    const kcalOk = weightKg() || inside.some(m => m.kcal), avg = Math.round(dailyAvg(r, stepsOn)), avgB = Math.round(dailyAvg(r.prev, stepsOn)), act = (list => new Set(list.map(m => m.day)).size), delta = (a, b, ok = older) => (ok ? `<span class="mute">${a === b ? 'bez zmian' : `${a > b ? '+' : '−'}${pl(Math.abs(a - b), 0)} wobec ${r.than}`}</span>` : ''), st = list => list.filter(m => m.strength), aer = list => sum(list.filter(m => !m.strength && m.walk.kind !== 'Joga'), m => m.minutes);
    const word = (n, ...w) => plural(n, ...w).replace(/^\S+ /, ''), kpi = [[st(inside).length, word(st(inside).length, 'trening siłowy', 'treningi siłowe', 'treningów siłowych'), delta(st(inside).length, st(before).length)], [aer(inside), 'minut marszu i bieżni', delta(aer(inside), aer(before))], [act(inside), word(act(inside), 'dzień z ruchem', 'dni z ruchem', 'dni z ruchem'), delta(act(inside), act(before))], [avg || '–', 'kroków dziennie', avg ? delta(avg, avgB, !!avgB) : '<span class="mute">brak danych</span>'], [kcalOk ? sum(inside, m => m.kcal) : '–', 'kcal aktywnych', kcalOk ? delta(sum(inside, m => m.kcal), sum(before, m => m.kcal)) : '<span class="mute">podaj wagę w ustawieniach</span>'], [sum(inside, m => m.minutes), 'minut ruchu razem', delta(sum(inside, m => m.minutes), sum(before, m => m.minutes))]];
    const by = r.kind === 'y' ? 'month' : 'week', part = slices(r, by).map(s => { const l = inside.filter(m => inRange(m.day, s)); return { ...s, s: sum(l.filter(m => m.strength), m => m.minutes), o: sum(l.filter(m => !m.strength), m => m.minutes), n: l.filter(m => m.strength).length, kcal: sum(l, m => m.kcal), steps: sum(daysIn(s), stepsOn) }; }), tips = insights(moves, r);
    const extra = r.now ? `${aimsBlock()}\n${goalCard()}\n${planCard()}` : '';
    if (!inside.length && !avg) return `<p class="soft" style="margin:18px 0">${capital(r.at)} nie ma wpisów o ruchu.</p>${extra}`;
    return `<div class="kpis">${kpi.map(([v, t, d]) => `<div class="cell"><b class="big">${typeof v === 'number' ? pl(v, 0) : v}</b><span>${t}</span>${d}</div>`).join('')}</div>${older ? `<p class="mute">${r.note}</p>` : ''}
    <h2>Wnioski</h2>${tips.length ? `<ul class="tips">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : `<p class="soft">${r.now ? 'Wnioski pojawią się, gdy wpisów będzie więcej. Teraz byłyby zgadywaniem.' : 'W tym okresie jest za mało wpisów, aby wyciągać wnioski.'}</p>`}
    <h2>Minuty ruchu</h2><p class="legend"><span><i style="background:#2fae9b"></i>Treningi siłowe</span><span><i style="background:#8e86e0"></i>Spacery, bieżnia i inne</span></p>${columns(part.map(x => ({ label: x.label, tip: `${x.full}: ${x.s} min treningów i ${x.o} min innych aktywności`, parts: [{ v: x.s, color: '#2fae9b' }, { v: x.o, color: '#8e86e0' }] })), { name: `Minuty ruchu ${r.at}` })}
    <h2>Kalendarz ruchu</h2>${moveCalendar(r, minutesOn)}<p class="legend"><span><i class="c1"></i>do 15 min</span><span><i class="c2"></i>15–29 min</span><span><i class="c3"></i>od 30 min</span></p>
    ${regularBlock(r)}${treadmillCard(r)}${extra}
    ${logsIn.length ? `<details class="data"><summary>Lista treningów (${logsIn.length})</summary>${logList(logsIn)}</details>` : ''}<details class="data"><summary>Dane w tabeli</summary><div class="scroll"><table><thead><tr><th>${by === 'month' ? 'Miesiąc' : 'Dni'}</th><th>Treningi</th><th>Minuty</th><th>kcal</th><th>Kroki</th></tr></thead><tbody>${part.filter(x => x.from <= dayKey()).reverse().map(x => `<tr><td>${x.full}</td><td>${x.n}</td><td>${x.s + x.o}</td><td>${pl(x.kcal, 0)}</td><td>${pl(x.steps, 0)}</td></tr>`).join('')}</tbody></table></div></details>`;
  };
  return `<div class="page an"><div class="row"><h1>Analiza</h1><button class="text" data-a="tab" data-v="more">Historia</button></div><div class="two askrow"><button class="btn line" data-a="ask">Zapytaj trenera</button><button class="btn line" data-a="reports">Raporty</button></div>${rangePicker(r)}<div class="tabs" role="group" aria-label="Rodzaj analizy">${[['overview', 'Przegląd'], ['strength', 'Siła'], ['muscles', 'Mięśnie'], ['health', 'Zdrowie']].map(([id, t]) => `<button data-a="stat" data-v="${id}" aria-pressed="${statTab === id}">${t}</button>`).join('')}</div>
    ${statTab === 'strength' ? strengthTab(lift, r) : statTab === 'muscles' ? musclesTab(r) : statTab === 'health' ? healthAnalysis(r) : overview()}</div>`;
}
