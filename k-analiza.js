'use strict';
/* Zakładka Analiza: wykresy, obciążenie mięśni, siła, regularność i wnioski. */
let period = 12, liftName = '';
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
  const grid = [0, 0.5, 1].map(f => `<path d="M${left} ${y(max * f)}H${W}" stroke="#2c383a"/><text x="${left - 6}" y="${y(max * f) + 4}" text-anchor="end">${pl(max * f, 1)}</text>`).join('');
  const line = goal ? `<path d="M${left} ${y(goal)}H${W}" stroke="#c3cdc9" stroke-width="1.5" stroke-dasharray="6 4"/>` : '';
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)}">${grid}${bars}${line}</svg><p class="tip mute">${goal ? `Linia przerywana oznacza cel: ${pl(goal, 0)}${unit}.` : 'Dotknij słupka, aby zobaczyć szczegóły.'}</p></div>`;
}
// Wykres liniowy. pts: {k: data, v, tip}
function lineChart(pts, { name, digits = 1 }) {
  const W = 340, H = 150, left = 38, right = 46, base = 124, top = 14, vs = pts.map(p => p.v), pad = Math.max((Math.max(...vs) - Math.min(...vs)) * 0.2, 1), lo = Math.max(0, Math.min(...vs) - pad), hi = Math.max(...vs) + pad, span = Math.max(1, daysBetween(pts[0].k, pts[pts.length - 1].k));
  const x = p => left + 6 + (pts.length === 1 ? 0.5 : daysBetween(pts[0].k, p.k) / span) * (W - left - right - 6), y = v => base - (v - lo) / (hi - lo) * (base - top), end = pts[pts.length - 1];
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(name)}">${[lo, (lo + hi) / 2, hi].map(v => `<path d="M${left} ${y(v)}H${W - right + 6}" stroke="#2c383a"/><text x="${left - 6}" y="${y(v) + 4}" text-anchor="end">${pl(v, digits)}</text>`).join('')}
    <polyline points="${pts.map(p => `${x(p)},${y(p.v)}`).join(' ')}" fill="none" stroke="#7fae22" stroke-width="2" stroke-linejoin="round"/>${pts.map(p => `<circle cx="${x(p)}" cy="${y(p.v)}" r="4.5" fill="#b9f24a" stroke="#151e20" stroke-width="2"/>`).join('')}
    <text class="end" x="${x(end) + 9}" y="${y(end.v) + 5}">${pl(end.v, digits)}</text><text x="${x(pts[0])}" y="143" text-anchor="${pts.length === 1 ? 'middle' : 'start'}">${shortDate(pts[0].k)}</text>${pts.length > 1 ? `<text x="${x(end)}" y="143" text-anchor="middle">${shortDate(end.k)}</text>` : ''}
    ${pts.map(p => `<circle class="hit" cx="${x(p)}" cy="${y(p.v)}" r="16" data-tip="${esc(p.tip)}"/>`).join('')}</svg><p class="tip mute">Dotknij punktu, aby zobaczyć szczegóły.</p></div>`;
}
document.addEventListener('click', ev => { const h = ev.target.closest('.hit'); if (h) h.closest('.chart').querySelector('.tip').textContent = h.dataset.tip; });

function muscleLoad(list, weeks) {
  const load = {}; Object.keys(MUSCLE_NAMES).forEach(m => { load[m] = 0; });
  list.forEach(l => array(l.ex).forEach(e => { const n = array(e.sets).filter(s => s.done && !s.warmup).length, [main, help] = musclesOf(e); main.forEach(m => { load[m] += n; }); help.forEach(m => { load[m] += n / 2; }); }));
  Object.keys(load).forEach(m => { load[m] /= weeks; });
  return load;
}

// Wnioski powstają tylko wtedy, gdy jest wystarczająco dużo danych.
function insights(moves) {
  const out = [], today = dayKey(), cut = addDays(today, -27), prev = addDays(today, -55), now = moves.filter(m => m.day >= cut), before = moves.filter(m => m.day >= prev && m.day < cut), a = sum(now, m => m.minutes), b = sum(before, m => m.minutes), str = now.filter(m => m.strength).map(m => m.log);
  if (b >= 60 && a) { const d = Math.round((a - b) / b * 100); out.push(Math.abs(d) < 10 ? 'Ruszasz się tyle samo co w poprzednich czterech tygodniach. To dobra, stabilna baza.' : d > 0 ? `W ostatnich czterech tygodniach było o ${d}% więcej ruchu niż w poprzednich czterech.` : `W ostatnich czterech tygodniach było o ${-d}% mniej ruchu niż wcześniej. Wróć krótkim treningiem, zamiast nadrabiać wszystko naraz.`); }
  if (str.length >= 4) {
    const load = muscleLoad(str, 4), order = ['uda', 'posladki', 'plecy', 'klatka', 'barki', 'brzuch'].sort((x, y) => load[x] - load[y]);
    if (load[order[0]] < load[order[5]] * 0.4) out.push(`Najmniej pracy mają ${MUSCLE_NAMES[order[0]]}, a najwięcej ${MUSCLE_NAMES[order[5]]}. Przy zamianie ćwiczeń wybieraj warianty na słabszą partię.`);
    const hard = str.filter(l => /ciężko/i.test(l.feel || '')).length;
    if (hard > str.length / 2) out.push('Ponad połowa ostatnich treningów była dla Ciebie za trudna. Zostań na tym tygodniu dłużej albo wybierz krótszą wersję.');
    const byName = {}; [...str].reverse().forEach(l => array(l.ex).forEach(e => { const s = bestSet(e); if (s) (byName[e.name] = byName[e.name] || []).push(setScore(e, s)); }));
    const up = Object.entries(byName).filter(([, v]) => v.length > 1 && v[v.length - 1] > v[0]).map(([n]) => n);
    if (up.length) out.push(`Siła rośnie w ${plural(up.length, 'ćwiczeniu', 'ćwiczeniach', 'ćwiczeniach')}, między innymi: ${up[0]}.`);
  }
  if (moves.length >= 8) { const names = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'], c = Array(7).fill(0); moves.forEach(m => { c[(fromKey(m.day).getDay() + 6) % 7]++; }); const i = c.indexOf(Math.max(...c)); if (c[i] >= moves.length / 4) out.push(`Najczęściej ćwiczysz w dzień: ${names[i]}. Zaplanuj wtedy najważniejszy trening.`); }
  const st = Array.from({ length: 14 }, (_, i) => stepsOn(addDays(today, -i))).filter(Boolean);
  if (st.length >= 5) { const avg = Math.round(sum(st, x => x) / st.length); out.push(avg >= settings.stepGoal ? `Średnio robisz ${pl(avg, 0)} kroków dziennie, czyli realizujesz swój cel.` : `Średnio robisz ${pl(avg, 0)} kroków dziennie. Najłatwiej dodać 10 minut spaceru, czyli około 1000 kroków.`); }
  return out.slice(0, 5);
}

function analysisPage() {
  const moves = allMoves(), weeks = weeksBack(period), start = weeks[0], inside = moves.filter(m => m.day >= start), prevStart = addDays(start, -7 * period), full = moves.length && moves[moves.length - 1].day < addDays(prevStart, 7), before = full ? moves.filter(m => m.day >= prevStart && m.day < start) : [], logsIn = inside.filter(m => m.strength).map(m => m.log);
  const chips = `<div class="chips" role="group" aria-label="Zakres czasu">${[[4, '4 tygodnie'], [12, '12 tygodni'], [52, 'Rok']].map(([n, t]) => `<button class="chip" data-a="period" data-v="${n}" aria-pressed="${period === n}">${t}</button>`).join('')}</div>`;
  if (!moves.length && !Object.keys(days).length && !Object.keys(health.checkins).length) return `<div class="page"><h1>Analiza</h1><div class="empty"><img src="k2-07.webp" alt="Koksik czeka z łapami przy pyszczku"><p class="soft">Po pierwszym treningu lub spacerze zobaczysz tutaj trendy, obciążenie mięśni i wnioski. Koksik twierdzi, że analizuje już teraz.</p></div>${goalCard()}</div>`;
  const stepDays = Array.from({ length: period * 7 }, (_, i) => stepsOn(addDays(dayKey(), -i))).filter(Boolean), avgSteps = stepDays.length ? Math.round(sum(stepDays, x => x) / stepDays.length) : 0;
  const delta = (a, b) => (before.length && b ? `<span class="mute">${a === b ? 'bez zmian' : `${a > b ? '+' : '−'}${pl(Math.abs(a - b), 0)}`}</span>` : '');
  const kpi = [[logsIn.length, plural(logsIn.length, 'trening', 'treningi', 'treningów').replace(/^\S+ /, ''), delta(logsIn.length, before.filter(m => m.strength).length)], [sum(inside, m => m.minutes), 'minut ruchu', delta(sum(inside, m => m.minutes), sum(before, m => m.minutes))], [weightKg() || inside.some(m => m.kcal) ? sum(inside, m => m.kcal) : '–', 'kcal aktywnych', weightKg() || inside.some(m => m.kcal) ? delta(sum(inside, m => m.kcal), sum(before, m => m.kcal)) : '<span class="mute">podaj wagę w ustawieniach</span>'], [avgSteps || '–', 'kroków dziennie', avgSteps ? '' : '<span class="mute">brak danych</span>']];
  const perWeek = weeks.map(w => { const list = inside.filter(m => mondayOf(m.day) === w), s = sum(list.filter(m => m.strength), m => m.minutes), o = sum(list.filter(m => !m.strength), m => m.minutes); return { w, s, o, n: list.filter(m => m.strength).length, kcal: sum(list, m => m.kcal), steps: sum(Array.from({ length: 7 }, (_, i) => stepsOn(addDays(w, i))), x => x) }; });
  const range = w => `${shortDate(w)}–${shortDate(addDays(w, 6))}`;
  const lifts = {}; logsIn.forEach(l => array(l.ex).forEach(e => { const s = bestSet(e); if (s) (lifts[e.name] = lifts[e.name] || []).unshift({ e, s, k: logDay(l) }); }));
  const liftNames = Object.keys(lifts).sort((a, b) => lifts[b].length - lifts[a].length); if (!lifts[liftName]) liftName = liftNames[0] || '';
  let lift = '';
  if (liftName) {
    const rows = lifts[liftName], loaded = rows.some(r => +r.s.kg), time = rows[0].e.type === 'time', val = r => (time ? +r.s.seconds || 0 : loaded ? (+r.s.kg || 0) * (+r.s.reps || 0) : r.e.type === 'steps' ? +r.s.steps || 0 : +r.s.reps || 0), text = r => `${fromKey(r.k).toLocaleDateString('pl-PL')}: ${time ? `${r.s.seconds} s` : `${r.s.reps || r.s.steps || 0} powtórzeń`}${+r.s.kg ? ` z ciężarem ${pl(r.s.kg)} kg` : ''}`;
    lift = `<h2>Postęp w ćwiczeniu</h2><p class="mute">${time ? 'Najdłuższa seria w sekundach.' : loaded ? 'Najlepsza seria: ciężar jednego hantla razy powtórzenia.' : 'Najwięcej powtórzeń w serii.'}</p><label class="select"><span class="mute">Ćwiczenie</span><select id="lift" data-change="lift">${liftNames.map(n => `<option value="${esc(n)}" ${n === liftName ? 'selected' : ''}>${esc(nm(n))}</option>`).join('')}</select></label>${lineChart(rows.map(r => ({ k: r.k, v: val(r), tip: text(r) })), { name: `Postęp: ${liftName}`, digits: 0 })}`;
  }
  const stepRows = Array.from({ length: 14 }, (_, i) => addDays(dayKey(), i - 13)).map(k => ({ label: shortDate(k), tip: `${longDate(fromKey(k))}: ${pl(stepsOn(k), 0)} kroków`, parts: [{ v: stepsOn(k), color: '#7fae22' }] }));
  const minutesOn = {}; moves.forEach(m => { minutesOn[m.day] = (minutesOn[m.day] || 0) + m.minutes; });
  const cal = weeksBack(16).map(w => `<div>${Array.from({ length: 7 }, (_, i) => { const k = addDays(w, i), v = minutesOn[k] || 0; return `<i class="${k > dayKey() ? 'off' : v >= 30 ? 'c3' : v >= 15 ? 'c2' : v ? 'c1' : ''}"></i>`; }).join('')}</div>`).join('');
  const activeDays = Array.from({ length: 112 }, (_, i) => minutesOn[addDays(dayKey(), -i)]).filter(Boolean).length;
  const body = key => { const l = [...measures].filter(m => m[key]).sort((a, b) => (a.date < b.date ? -1 : 1)); return l.length ? `<h3>${key === 'waist' ? 'Obwód talii w centymetrach' : 'Waga w kilogramach'}</h3>${lineChart(l.map(m => ({ k: m.date, v: m[key], tip: `${longDate(fromKey(m.date))}: ${pl(m[key])} ${key === 'waist' ? 'cm' : 'kg'}` })), { name: key === 'waist' ? 'Obwód talii' : 'Waga' })}` : ''; };
  const tips = insights(moves);
  const overview = () => `${goalCard()}
    <h2>Wnioski</h2>${tips.length ? `<ul class="tips">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="soft">Wnioski pojawią się po około dwóch tygodniach regularnych wpisów. Wcześniej byłyby zgadywaniem.</p>'}
    ${planCard()}
    ${chips}<h2>Minuty ruchu w tygodniu</h2><p class="legend"><span><i style="background:#7fae22"></i>Treningi siłowe</span><span><i style="background:#3f93d6"></i>Spacery i inne</span></p>${columns(perWeek.map(r => ({ label: shortDate(r.w), tip: `${range(r.w)}: ${r.s} min treningów i ${r.o} min innych aktywności`, parts: [{ v: r.s, color: '#7fae22' }, { v: r.o, color: '#3f93d6' }] })), { name: 'Minuty ruchu w kolejnych tygodniach' })}
    ${treadmillCard()}
    <details class="data"><summary>Więcej szczegółów</summary><div class="kpis">${kpi.map(([v, t, d]) => `<div class="cell"><b class="big">${typeof v === 'number' ? pl(v, 0) : v}</b><span>${t}</span>${d}</div>`).join('')}</div>${before.length ? '<p class="mute">Zmiana dotyczy poprzedniego okresu o tej samej długości.</p>' : ''}
    ${recentCard()}
    <h2>Regularność</h2><p class="mute">Ostatnie 16 tygodni. Liczba dni z ruchem: ${activeDays}.</p><div class="cal" role="img" aria-label="Kalendarz ruchu, liczba aktywnych dni: ${activeDays}">${cal}</div><p class="legend"><span><i class="c1"></i>do 15 min</span><span><i class="c2"></i>15–29 min</span><span><i class="c3"></i>od 30 min</span></p>
    </details><details class="data"><summary>Dane tygodniowe w tabeli</summary><div class="scroll"><table><thead><tr><th>Tydzień</th><th>Treningi</th><th>Minuty</th><th>kcal</th><th>Kroki</th></tr></thead><tbody>${[...perWeek].reverse().map(r => `<tr><td>${range(r.w)}</td><td>${r.n}</td><td>${r.s + r.o}</td><td>${pl(r.kcal, 0)}</td><td>${pl(r.steps, 0)}</td></tr>`).join('')}</tbody></table></div></details>`;
  const healthTab = () => `<h2>Kroki z ostatnich 14 dni</h2>${stepRows.some(r => r.parts[0].v) ? columns(stepRows, { goal: settings.stepGoal, unit: ' kroków', name: 'Kroki w ostatnich 14 dniach' }) : '<p class="soft">Dodaj kroki z telefonu lub wpisz je ręcznie na ekranie Dziś.</p>'}
    ${healthAnalysis()}
    ${measures.length ? `<h2>Pomiary</h2>${body('waist')}${body('kg')}` : ''}`;
  return `<div class="page an"><div class="row"><h1>Analiza</h1><button class="text" data-a="tab" data-v="more">Historia</button></div><div class="tabs" role="group" aria-label="Rodzaj analizy">${[['overview', 'Przegląd'], ['strength', 'Siła'], ['muscles', 'Mięśnie'], ['health', 'Zdrowie']].map(([id, t]) => `<button data-a="stat" data-v="${id}" aria-pressed="${statTab === id}">${t}</button>`).join('')}</div>
    ${statTab === 'strength' ? strengthTab(lift) : statTab === 'muscles' ? musclesTab() : statTab === 'health' ? healthTab() : overview()}</div>`;
}
