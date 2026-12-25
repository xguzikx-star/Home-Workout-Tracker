'use strict';
/* Równowaga mięśni, rekordy, cele siłowe, wysiłek i pasek trwającego treningu. */
let goals = array(store.get('hwt2-goals', [])), statTab = 'overview';
const saveGoals = () => store.set('hwt2-goals', goals);
const doneOnly = e => array(e.sets).filter(s => s.done && !s.warmup);
const recentLogs = n => logs.filter(l => { const k = logDay(l); return k > addDays(dayKey(), -n) && k <= dayKey() && doneSets(l) > 0; });

// ---------- Wysiłek ----------
// Bez zapisanej liczby wysiłek jest szacowany z oceny treningu
const FEEL_EFFORT = { 'Świetnie': 4, 'W porządku': 6, 'Ciężko': 9, 'Bardzo ciężko': 10 };
const effortOf = l => +l.effort || FEEL_EFFORT[l.feel] || 0;
const effortAvg = n => { const v = recentLogs(n).map(effortOf).filter(Boolean); return v.length ? mean(v) : 0; };

// ---------- Równowaga mięśni ----------
const SMALL = ['biceps', 'triceps', 'przedramiona', 'lydki'];
const weekTarget = () => [0, 3, 4, 6][lvl()];
const STATE = { ok: ['Dobrze', '#b9f24a'], low: ['Trochę za mało', '#e0a030'], high: ['Priorytet', '#d9534f'] };
function balance() {
  const list = recentLogs(30); if (!list.length) return null;
  const first = list.map(logDay).sort()[0], weeks = Math.max(1, Math.min(30, daysBetween(first, dayKey()) + 1) / 7), load = muscleLoad(list, weeks), t = weekTarget(), state = {};
  Object.keys(MUSCLE_NAMES).forEach(m => { const small = SMALL.includes(m), need = small ? t / 2 : t; state[m] = load[m] >= need ? 'ok' : load[m] >= need / 2 || small ? 'low' : 'high'; });
  return { count: list.length, load, state, weeks };
}
const lastWorked = m => { const l = logs.filter(x => array(x.ex).some(e => doneOnly(e).length && musclesOf(e).slice(0, 2).some(g => g.includes(m)))).map(logDay).sort(); return l[l.length - 1] || ''; };
// Zaniedbane: bez pracy od 30 dni, o ile historia jest dłuższa niż 30 dni
function neglected() {
  const all = logs.filter(l => doneSets(l) > 0).map(logDay).sort(); if (!all.length || daysBetween(all[0], dayKey()) < 30) return [];
  return Object.keys(MUSCLE_NAMES).map(m => ({ m, last: lastWorked(m) })).filter(x => !x.last || daysBetween(x.last, dayKey()) > 30);
}
const FIX = { uda: ['Goblet squat', 'Zakroki bez obciążenia'], posladki: ['Glute bridge z miniband', 'Clamshell'], tyl: ['Rumuński martwy ciąg', 'Glute bridge'], lydki: ['Wspięcia na palce', 'Marsz z wysokim unoszeniem kolan'], plecy: ['Wiosłowanie jednorącz', 'Pull-apart z taśmą'], klatka: ['Pompki z rękami na podwyższeniu', 'Wyciskanie hantli na podłodze'], barki: ['Wyciskanie nad głowę siedząc', 'Unoszenie ramion bokiem — stojąc'], biceps: ['Uginanie ramion — jednocześnie', 'Hammer curl — jednocześnie'], triceps: ['Prostowanie ramion nad głową', 'Kickback triceps jednorącz'], przedramiona: ['Suitcase carry z hantlem', 'Hammer curl — jednocześnie'], brzuch: ['Dead bug', 'Plank'], skosy: ['Deska bokiem na kolanach', 'Heel taps'] };
const PARTS = { Nogi: ['uda', 'posladki', 'tyl', 'lydki'], Pchanie: ['klatka', 'barki', 'triceps'], Przyciąganie: ['plecy', 'biceps', 'przedramiona'], Brzuch: ['brzuch', 'skosy'] };
function split() {
  const c = Object.fromEntries(Object.keys(PARTS).map(k => [k, 0]));
  recentLogs(30).forEach(l => array(l.ex).forEach(e => { const m = musclesOf(e)[0][0], p = Object.keys(PARTS).find(k => PARTS[k].includes(m)); if (p) c[p] += doneOnly(e).length; }));
  const all = Object.values(c).reduce((a, b) => a + b, 0); return all ? Object.entries(c).map(([k, v]) => [k, Math.round(v / all * 100)]) : [];
}
function musclesTab() {
  const b = balance(), n = neglected(), s = split();
  if (!b) return '<p class="soft" style="margin-top:18px">W ostatnich 30 dniach nie ma treningów siłowych. Po pierwszym zobaczysz tu mapę mięśni.</p>';
  const order = Object.keys(b.load).sort((x, y) => b.load[y] - b.load[x]), chip = m => `<button class="mchip" data-a="muscle" data-v="${m}">${capital(MUSCLE_NAMES[m])}</button>`, by = k => order.filter(m => b.state[m] === k);
  return `${n.length ? `<section class="coach warn"><span class="lime">Zaniedbane mięśnie</span><h2>Bez pracy od ponad miesiąca</h2><div class="mchips">${n.map(x => chip(x.m)).join('')}</div><p class="mute">Dotknij partii, aby zobaczyć ćwiczenia.</p></section>` : ''}
    <h2>Równowaga mięśni</h2><p class="mute">Ostatnie 30 dni, ${plural(b.count, 'trening', 'treningi', 'treningów')}. ${b.count < 3 ? 'Po trzech treningach obraz będzie bardziej wiarygodny.' : `Na poziomie „${LEVELS[lvl()].name}” celem jest co najmniej ${weekTarget()} serii tygodniowo na dużą partię.`}</p>
    <div class="bigbody">${bodySvg(Object.fromEntries(order.map(m => [m, STATE[b.state[m]][1]])), 'Mapa równowagi mięśni. Dokładne wartości są na liście poniżej.')}<p class="legend">${Object.values(STATE).map(([t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</p></div>
    ${by('high').length || by('low').length ? `<p class="soft" style="margin:12px 0 8px">Warto dołożyć pracy na:</p><div class="mchips">${[...by('high'), ...by('low')].map(chip).join('')}</div>` : '<p class="soft" style="margin-top:12px">Wszystkie partie dostają wystarczająco dużo pracy.</p>'}
    <h2>Podział treningu</h2><p class="mute">Udział serii z ostatnich 30 dni.</p><ul class="split">${s.map(([k, v]) => `<li><span>${k}</span><i><b style="width:${v}%"></b></i><span>${v}%</span></li>`).join('')}</ul>
    <h2>Serie w tygodniu</h2><p class="mute">Mięśnie pomocnicze liczą się za pół serii.</p><ul class="split">${order.map(m => `<li><span>${capital(MUSCLE_NAMES[m])}</span><i><b style="width:${b.load[m] / Math.max(...Object.values(b.load), 1) * 100}%"></b></i><span>${pl(b.load[m])}</span></li>`).join('')}</ul>`;
}

// ---------- Rekordy i cele ----------
// Wzór Epleya; przy ponad 12 powtórzeniach szacunek jest zbyt niepewny
const oneRep = (kg, reps) => (kg > 0 && reps > 0 && reps <= 12 ? (reps === 1 ? kg : kg * (1 + reps / 30)) : 0);
function records() {
  const r = {};
  [...logs].reverse().forEach(l => array(l.ex).forEach(e => { const s = bestSet(e); if (s && setScore(e, s) > 0 && (!r[e.name] || setScore(e, s) > r[e.name].score)) r[e.name] = { name: e.name, e, s, score: setScore(e, s), date: logDay(l) }; }));
  return Object.values(r).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.score - a.score));
}
const resultText = (e, s) => (e.type === 'time' ? `${+s.seconds} s` : e.type === 'steps' ? `${+s.steps} kroków` : +s.kg ? `${pl(s.kg)} kg × ${+s.reps}` : plural(+s.reps, 'powtórzenie', 'powtórzenia', 'powtórzeń'));
// Postęp celu: przy ciężarze porównujemy szacowaną siłę, a bez ciężaru powtórzenia lub czas
function goalNow(g) {
  let best = 0, hit = false;
  logs.forEach(l => { if (logDay(l) < (g.since || '')) return; array(l.ex).filter(e => e.name === g.name).forEach(e => doneOnly(e).forEach(s => { const n = e.type === 'time' ? +s.seconds || 0 : +s.reps || 0, kg = +s.kg || 0; if (g.kg ? kg >= g.kg && n >= g.n : n >= g.n) hit = true; best = Math.max(best, g.kg ? kg * (1 + Math.min(n, 12) / 30) : n); })); });
  return hit ? 100 : Math.min(99, Math.round(best / (g.kg ? g.kg * (1 + Math.min(g.n, 12) / 30) : g.n) * 100)) || 0;
}
const goalText = g => `${g.kg ? `${pl(g.kg)} kg × ` : ''}${g.time ? `${g.n} s` : g.kg ? g.n : plural(g.n, 'powtórzenie', 'powtórzenia', 'powtórzeń')}`;
const ring = (p, size = 74) => `<svg class="pring" width="${size}" height="${size}" viewBox="0 0 74 74" role="img" aria-label="${p} procent"><circle cx="37" cy="37" r="31" fill="none" stroke="#2c383a" stroke-width="7"/><circle cx="37" cy="37" r="31" fill="none" stroke="#b9f24a" stroke-width="7" stroke-linecap="round" stroke-dasharray="${p * 1.948} 195" transform="rotate(-90 37 37)" ${p ? '' : 'opacity="0"'}/><text x="37" y="43" text-anchor="middle">${p}%</text></svg>`;
const goalRow = g => { const p = goalNow(g); return `<li><button data-a="goalopen" data-v="${esc(g.id)}"><span><b>${esc(nm(g.name))}</b><span class="soft">${goalText(g)}</span><span class="${p === 100 ? 'lime' : 'mute'}">${p === 100 ? 'Cel osiągnięty' : 'W drodze do celu'}</span></span>${ring(p)}</button></li>`; };
let recAll = false;
function strengthTab(lift) {
  const r = records(), v7 = effortAvg(7), v30 = effortAvg(30), last = logs.filter(l => doneSets(l) > 0 && effortOf(l)).slice(0, 12).reverse();
  return `<h2>Cele siłowe</h2>${goals.length ? `<ul class="hist goals">${goals.map(goalRow).join('')}</ul>` : '<p class="soft" style="margin-bottom:12px">Wybierz ćwiczenie i wynik, do którego chcesz dojść.</p>'}<button class="btn line foot" data-a="goalnew">Dodaj cel</button>
    ${lift}
    <details class="data"><summary>Rekordy</summary>${r.length ? `<ul class="hist">${r.slice(0, recAll ? 100 : 5).map(x => { const one = x.e.type === 'reps' || !x.e.type ? oneRep(+x.s.kg, +x.s.reps) : 0; return `<li class="rec"><span><b>${esc(nm(x.name))}</b><span class="mute">${fromKey(x.date).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' })}</span></span><span class="res"><b>${resultText(x.e, x.s)}</b>${one ? `<span class="mute">maks. ok. ${pl(one)} kg</span>` : ''}</span></li>`; }).join('')}</ul>${r.length > 5 ? `<button class="btn line" data-a="recall">${recAll ? 'Pokaż mniej' : `Pokaż wszystkie (${r.length})`}</button>` : ''}<p class="mute" style="margin-top:10px">„Maks.” to szacowany ciężar na jedno powtórzenie. Nie musisz go sprawdzać w praktyce.</p>` : '<p class="soft">Rekordy pojawią się po pierwszym treningu.</p>'}</details>
    <h2>Poziom wysiłku</h2>${last.length ? `<div class="three efforts"><div><div class="big">${v7 ? pl(v7) : '–'}</div><div class="soft">średnia z 7 dni</div></div><div><div class="big">${v30 ? pl(v30) : '–'}</div><div class="soft">średnia z 30 dni</div></div><div><div class="big">${recentLogs(30).length}</div><div class="soft">${plural(recentLogs(30).length, 'trening', 'treningi', 'treningów').split(' ')[1]} w 30 dni</div></div></div>${last.length > 1 ? columns(last.map(l => ({ label: shortDate(logDay(l)), tip: `${dateText(logDay(l))}, ${l.name}: wysiłek ${effortOf(l)} z 10${l.effort ? '' : ' (szacunek)'}`, parts: [{ v: effortOf(l), color: '#7fae22' }] })), { name: 'Wysiłek w ostatnich treningach', top: 10 }) : ''}<p class="mute">${v7 >= 8.5 ? 'Ostatni tydzień był bardzo wymagający. Zaplanuj lżejszy trening.' : 'Dla większości treningów dobry zakres to 6–8 z 10.'}</p>` : '<p class="soft">Po treningu ocenisz wysiłek w skali od 1 do 10.</p>'}`;
}

// ---------- Realizacja planu i ostatnie treningi ----------
// Liczymy pełne siedmiodniowe tygodnie programu oraz bieżący, jeśli jego cel jest już zrobiony
function adherence() {
  if (!seasonOn()) return null;
  const out = []; let k = season.start;
  while (k <= dayKey()) { const end = addDays(k, 7), l = logs.filter(x => logDay(x) >= k && logDay(x) < end && mineLog(x) && doneSets(x) > 0), no = (l.find(x => x.week) || {}).week, goal = (program().weeks[no - 1] || weekInfo()).goal; out.push({ k, n: l.length, goal, now: end > dayKey() }); k = end; }
  const full = out.filter(w => !w.now || w.n >= w.goal); return { weeks: out.slice(-8), p: full.length ? Math.round(sum(full, w => Math.min(w.n, w.goal)) / sum(full, w => w.goal) * 100) : null };
}
function planCard() {
  const a = adherence(); if (!a) return '';
  return `<h2>Realizacja planu</h2><div class="adh">${a.p === null ? '' : ring(a.p, 84)}<div><p class="soft">${a.p === null ? `Pierwszy tydzień trwa. Masz ${a.weeks[0].n} z ${a.weeks[0].goal} zaplanowanych treningów.` : `Tyle zaplanowanych treningów programu ${program().name} masz za sobą.`}</p><div class="wks" role="img" aria-label="Treningi w kolejnych tygodniach: ${a.weeks.map(w => `${w.n} z ${w.goal}`).join(', ')}">${a.weeks.map(w => `<span class="${w.n >= w.goal ? 'on' : w.n ? 'part' : ''}">${w.n}/${w.goal}</span>`).join('')}</div></div></div>`;
}
const recentCard = () => { const l = logs.filter(x => doneSets(x) > 0).slice(0, 4); return l.length ? `<h2>Ostatnie treningi</h2><ul class="hist">${l.map(x => { const d = daysBetween(logDay(x), dayKey()); return `<li><button data-a="log" data-v="${esc(x.id)}"><span><b>${esc(x.name)}</b><span class="mute">${d <= 0 ? 'dzisiaj' : d === 1 ? 'wczoraj' : d < 7 ? `${d} dni temu` : dateText(logDay(x))}</span></span><span class="soft">${+x.minutes || 0} min${effortOf(x) ? `<br>wysiłek ${effortOf(x)}/10` : ''}</span></button></li>`; }).join('')}</ul>` : ''; };

// ---------- Pasek trwającego treningu ----------
function miniBar() {
  if (!draft || view) return '';
  return `<div class="mini-bar" id="minibar"><button class="mb-main" data-a="resume" aria-label="Wróć do treningu"><b>${esc(draft.name)}</b><span id="mbstate"></span></button><button class="mb-x" data-a="leave" aria-label="Zakończ lub przerwij trening">×</button><button class="mb-go" data-a="resume" aria-label="Wróć do treningu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6.500l5.500 5.500-5.500 5.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>`;
}
let restRang = 0;
function miniTick() {
  const el = document.querySelector('#mbstate'); if (!el || !draft) return;
  const all = sum(draft.ex, e => e.sets.length), p = Math.round(doneSets(draft) / Math.max(1, all) * 100), ms = (draft.restEnd || 0) - Date.now(), sec = Math.ceil(ms / 1000);
  el.textContent = `${draft.finished ? 'Do zapisania' : !draft.resumeAt ? 'Wstrzymany' : draft.resting && ms > 0 ? `Przerwa ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : 'Czas na serię'}, ${p}% zrobione`;
  if (draft.resumeAt && draft.resting && ms <= 0 && ms > -3000 && restRang !== draft.restEnd) { restRang = draft.restEnd; beep(); }
}
setInterval(miniTick, 500);

const STRENGTH_ACTIONS = {
  stat: v => { statTab = v; render(); }, recall: () => { recAll = !recAll; render(true); },
  hide: () => { if (draft.stage) stopClock(); saveDraft(); view = null; tab = 'home'; render(); },
  effort: (v, b) => { draft.effort = +v; saveDraft(); b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); },
  muscle: v => { const b = balance(), last = lastWorked(v); openSheet(`<h2>${capital(MUSCLE_NAMES[v])}</h2><p class="soft">${b ? `W ostatnich 30 dniach średnio ${pl(b.load[v])} serii tygodniowo. ` : ''}${last ? `Ostatni raz: ${dateText(last)}.` : 'Ta partia nie pojawiła się jeszcze w Twojej historii.'}</p>${FIX[v].map(n => `<div class="pickrow">${artMini(n)}<span><b>${nm(n)}</b><span class="mute">${esc(libItem(n).gear)}</span></span></div>`).join('')}<button class="btn" data-a="musclego" data-v="${v}">Zrób krótki trening tej partii</button>${closeBtn}`); },
  musclego: v => { sheet.close(); begin({ name: `Dodatkowo: ${MUSCLE_NAMES[v]}`, focus: 'Krótki trening uzupełniający', short: true, extra: true, ex: FIX[v].map(newExercise) }); },
  goalnew: () => goalSheet({}), goalopen: v => goalSheet(goals.find(g => g.id === v) || {}),
  goalok: v => { const name = document.querySelector('#gn').value, kg = numberIn('#gk'), n = Math.round(numberIn('#gr')), old = goals.find(g => g.id === v); if (n < 1 || n > 900 || kg < 0 || kg > 300) return showErr('#goerr'); const t = !!newExercise(name).sets[0].seconds, g = { id: v || uid(), name, kg, n, time: t }; goals = old ? goals.map(x => (x === old ? { ...x, ...g } : x)) : [...goals, g]; saveGoals(); sheet.close(); render(true); },
  goaldel: v => { goals = goals.filter(g => g.id !== v); saveGoals(); sheet.close(); render(true); }
};
function goalSheet(g) {
  const known = [...new Set([...(g.name ? [g.name] : []), ...records().map(r => r.name), ...Object.values(EX).map(e => e.name)])].filter(n => LIBRARY.some(l => l[0] === n) || BY_NAME[n]);
  openSheet(`<h2>${g.id ? 'Cel siłowy' : 'Nowy cel siłowy'}</h2><label>Ćwiczenie<select id="gn">${known.map(n => `<option value="${esc(n)}" ${n === g.name ? 'selected' : ''}>${esc(nm(n))}</option>`).join('')}</select></label><div class="two">${field('gk', 'Ciężar w kg (nieobowiązkowo)', g.kg)}${field('gr', 'Powtórzenia lub sekundy', g.n, 'numeric')}</div><p class="mute">Najlepszy cel jest o krok przed Tobą, na przykład o 2 powtórzenia więcej niż teraz.</p><p class="err" id="goerr" hidden>Podaj od 1 do 900 powtórzeń lub sekund i ciężar do 300 kg.</p><button class="btn" data-a="goalok" data-v="${esc(g.id || '')}">Zapisz cel</button>${g.id ? `<button class="btn line" data-a="goaldel" data-v="${esc(g.id)}">Usuń cel</button>` : ''}${closeBtn}`);
}
