'use strict';
/* „Ułóż mi trening na dziś”. Generator nie losuje: buduje strukturę sesji ze wzorców ruchu,
   a ćwiczenia wybiera według punktów za potrzeby mięśni, historię, cele i preferencje. */
const GEN_AREAS = {
  auto: ['Dopasuj do historii', null],
  cale: ['Całe ciało', [['przysiad', 'wykrok'], ['przyciaganiePoziome', 'przyciaganiePionowe', 'lopatki'], ['zawias', 'most'], ['pchaniePoziome', 'pchaniePionowe'], ['stabilizacja', 'bokTulowia', 'zgieciaBrzucha'], ['biceps', 'triceps', 'lydki', 'barkIzolacja'], ['biodro'], ['pchaniePionowe', 'lopatki']]],
  dol: ['Nogi i pośladki', [['przysiad'], ['zawias'], ['wykrok'], ['most'], ['biodro'], ['lydki'], ['stabilizacja', 'bokTulowia'], ['biodro']]],
  posladki: ['Pośladki', [['most'], ['zawias'], ['wykrok'], ['biodro'], ['biodro'], ['most'], ['przysiad'], ['biodro']]],
  gora: ['Góra ciała', [['przyciaganiePoziome'], ['pchaniePoziome'], ['pchaniePionowe'], ['lopatki', 'przyciaganiePionowe'], ['biceps'], ['triceps'], ['barkIzolacja'], ['stabilizacja']]],
  plecy: ['Plecy i biceps', [['przyciaganiePoziome'], ['przyciaganiePionowe', 'przyciaganiePoziome'], ['lopatki'], ['biceps'], ['zawias'], ['biceps'], ['stabilizacja']]],
  pchanie: ['Klatka, barki i triceps', [['pchaniePoziome'], ['pchaniePionowe'], ['pchaniePoziome'], ['barkIzolacja'], ['triceps'], ['lopatki'], ['stabilizacja']]],
  brzuch: ['Brzuch i stabilizacja', [['stabilizacja'], ['bokTulowia'], ['zgieciaBrzucha'], ['noszenie', 'bokTulowia'], ['stabilizacja'], ['zgieciaBrzucha'], ['most']]]
};
const GEN_KINDS = { sila: 'Siłowy', obwod: 'Obwód na kondycję', mobilnosc: 'Mobilność i rozciąganie' };
const GEN_TIMES = [10, 20, 30, 45, 60];
const GEN_NAMES = {
  auto: ['Koksik ułożył, Ty wykonujesz', 'Trening z rozsądku'], cale: ['Wszystko po trochu, nic po łebkach', 'Remont generalny'], dol: ['Schody będą pamiętać', 'Nogi w ogień: ciąg dalszy'], posladki: ['Operacja Dupa: aneks', 'Krzesło zatęskni'],
  gora: ['Góra problemów, góra siły', 'Od pasa w górę'], plecy: ['Biurko kontra plecy', 'Wszystko do siebie'], pchanie: ['Odepchnij świat', 'Bicki bez bicepsa'], brzuch: ['Centrum dowodzenia', 'Tułów trzyma fason'], obwod: ['Zadyszka kontrolowana', 'Krótkie przerwy, długie spojrzenia'], mobilnosc: ['Smarowanie zawiasów', 'Rdza schodzi powoli']
};
let gen = null, genShown = [];
const genStart = () => { const c = object(health.checkins[dayKey()]), g = object0(settings.gen); return { min: 30, area: 'auto', kind: 'sila', energy: c.energy || 0, tired: c.sore || 0, power: 2, ...g, ...(c.energy ? { energy: c.energy } : { energy: 0 }), ...(c.sore ? { tired: c.sore } : { tired: 0 }), gear: { ...ownGear() }, limits: [...limitsOn()], skip: [], ex: null }; };

// Potrzeba partii: ile serii brakuje do celu z ostatnich 7 dni i ile dni minęło od ostatniej pracy
function muscleNeed() {
  const st = muscleStats({ from: addDays(dayKey(), -6), to: dayKey() }), t = weekTarget();
  return Object.fromEntries(Object.keys(MUSCLE_NAMES).map(m => { const goal = SMALL.includes(m) ? t / 2 : t, got = st[m].main + st[m].help / 2, last = lastWorked(m), rest = last ? daysBetween(last, dayKey()) : 99; return [m, { got, goal, rest, need: Math.max(0, Math.min(1, (goal - got) / goal)) }]; }));
}
function autoArea(need) {
  const parts = { dol: ['uda', 'posladki', 'tyl'], plecy: ['plecy', 'biceps'], pchanie: ['klatka', 'barki', 'triceps'], brzuch: ['brzuch', 'skosy'] }, score = Object.entries(parts).map(([k, m]) => ({ k, need: mean(m.map(x => need[x].need)), fresh: Math.min(...m.map(x => need[x].rest)) })), tired = score.filter(x => x.fresh <= 1).map(x => x.k), open = score.filter(x => x.fresh > 1);
  // Gdy żadna duża partia nie pracowała w ostatnich dwóch dniach, najlepsze jest całe ciało
  if (!tired.length) return ['cale', 'Żadna duża partia nie pracowała wczoraj ani dziś, dlatego proponuję całe ciało.'];
  if (!open.length) return ['mobilnosc', 'Wszystkie duże partie pracowały wczoraj lub dziś, dlatego proponuję mobilność.'];
  const best = open.sort((a, b) => b.need - a.need)[0].k; return [best === 'plecy' && open.some(x => x.k === 'pchanie') ? 'gora' : best, `Wczoraj lub dziś pracowały inne partie, a tutaj brakuje najwięcej serii.`];
}
// Punkty dla ćwiczenia. Zapisujemy też powody, aby pokazać je przy propozycji.
function genScore(c, g, need, ctx) {
  let s = 0; const why = [], h = historyOf(c.id), last = h[h.length - 1], main = c.main, n = main.length ? Math.max(...main.map(m => need[m].need)) : 0, rest = main.length ? Math.min(...main.map(m => need[m].rest)) : 99;
  s += n * 5; if (n > 0.5) why.push([3, `w ostatnich 7 dniach mało pracowały: ${names(main.filter(m => need[m].need > 0.5))}`]);
  if (rest <= 1) { s -= 5; } if (last && daysBetween(last.day, dayKey()) <= 2) s -= 3;
  if (h.length) { s += Math.min(3, 1 + h.length / 4); why.push([1, 'znasz ten ruch i mamy wcześniejsze wyniki']); }
  if (ctx.fav.includes(c.id)) { s += 3; why.push([4, 'to jedno z ulubionych ćwiczeń']); }
  if (ctx.goals.includes(c.id)) { s += 4; why.push([5, 'prowadzi do zapisanego celu']); }
  if (ctx.program.includes(c.id)) { s += 1.5; why.push([2, 'należy do Twojego programu']); }
  const skip = ctx.skipped[c.id] || 0; if (skip >= 2) { s -= skip; }
  if (h.length && trendOf(c.id).state === 'flat') { s -= 1.5; }
  const want = g.power === 1 || g.energy === 1 || g.energy === 2 || g.tired >= 4 || lvl() === 1 ? 1 : lvl() === 3 && g.power === 3 ? 3 : 2; s -= Math.abs(c.level - want) * 1.5; if (c.level > want + 1 && !h.length) s -= 6;
  if (ctx.area === 'posladki' && !main.includes('posladki')) s -= 5; if (c.flags.includes('J') && !h.length) s -= 6;
  if (g.kind === 'obwod' && c.pattern === 'tetno') s += 2; if (c.load === 'per_item' && g.kind === 'sila') s += 1;
  return { s, why: why.sort((a, b) => b[0] - a[0]).map(x => x[1]) };
}
const genPain = id => historyOf(id).some(x => painIn(x) && daysBetween(x.day, dayKey()) <= 21);
function generate(g, hide = []) {
  const need = muscleNeed(), auto = g.area === 'auto' ? autoArea(need) : [g.area, ''], kind = auto[0] === 'mobilnosc' ? 'mobilnosc' : g.kind, area = kind === 'mobilnosc' ? 'cale' : auto[0], L = Object.values(library().items);
  const ctx = { area, fav: favorites(), goals: goals.map(x => libByName(x.name).id), program: seasonOn() ? program().workouts.flatMap(w => w.ex.map(s => libByName(level(s).e.name).id)) : [], skipped: Object.fromEntries(regularity({ from: addDays(dayKey(), -60), to: dayKey() }).skipped) };
  const out = c => c.unknown || !gearOk(c, g.gear) || avoided().includes(c.id) || g.skip.includes(c.id) || c.flags.some(f => g.limits.includes(f)) || genPain(c.id);
  const low = g.energy === 1 || g.energy === 2 || g.tired >= 4 || breakState().kind === 'long', total = g.min * 60 - (settings.warm && g.min > 15 ? seconds(WARM) + seconds(COOL) : 0), pause = kind === 'obwod' ? 25 : g.power === 3 ? 75 : 60;
  const slots = kind === 'mobilnosc' ? Array.from({ length: 8 }, (_, i) => (i % 2 ? ['rozciaganie'] : ['mobilnosc'])) : kind === 'obwod' ? [['tetno'], ...GEN_AREAS[area][1]] : GEN_AREAS[area][1];
  const wantSets = kind === 'mobilnosc' ? 1 : Math.max(1, (g.min <= 10 ? 1 : g.min <= 20 ? 2 : 3) + (g.power === 3 && g.min >= 45 && !low ? 1 : 0) - (low && g.min > 20 ? 1 : 0)), picked = [];
  let left = total;
  for (const pats of slots) {
    if (picked.length >= 8) break;
    const list = L.filter(c => pats.includes(c.pattern) && !picked.some(p => p.c.id === c.id) && !out(c)).map(c => ({ c, ...genScore(c, g, need, ctx) }));
    // Kolejna propozycja omija ćwiczenia pokazane przed chwilą; o wyborze decydują punkty, a przy remisie nazwa
    list.forEach(x => { if (hide.includes(x.c.id)) x.s -= 8; if (picked.some(p => p.c.pattern === x.c.pattern && p.c.main[0] === x.c.main[0])) x.s -= 1; });
    const best = list.sort((a, b) => b.s - a.s || (a.c.name < b.c.name ? -1 : 1))[0]; if (!best) continue;
    const e = genExercise(best.c, wantSets, { low, pause, power: g.power, kind }), cost = estimateSec([e]); if (picked.length >= 2 && cost > left + 40) continue; left -= cost; picked.push({ ...best, e });
  }
  const ex = picked.map(p => ({ ...p.e, why: p.why.slice(0, 2) })), seed = daysBetween('2026-01-01', dayKey()) + hide.length, pool = GEN_NAMES[kind === 'sila' ? (g.area === 'auto' && auto[0] === 'cale' ? 'auto' : area) : kind] || GEN_NAMES.auto;
  const notes = [auto[1], low ? (breakState().kind === 'long' ? 'Po dłuższej przerwie trening jest lżejszy i służy sprawdzeniu formy.' : 'Przy małej energii lub dużym zmęczeniu trening ma mniej serii i nie zwiększa trudności.') : ''].filter(Boolean);
  if (seasonOn() && kind === 'sila' && weekLogs().length < weekInfo().goal) notes.push(g.min <= 15 ? `Krótki trening jest dodatkowy. Następny w programie: ${nextWorkout().name}.` : `Trening zaliczy się do celu tygodnia, a kolejność programu zostaje bez zmian. Następny w programie: ${nextWorkout().name}.`);
  return { name: settings.jokes ? pool[Math.abs(seed) % pool.length] : `${kind === 'sila' ? GEN_AREAS[area][0] : GEN_KINDS[kind]}, ${g.min} minut`, ex, notes, kind, area };
}
const estimateSec = ex => ex.reduce((t, e) => t + e.sets.reduce((s, x) => s + (x.seconds || (x.steps ? x.steps * 1.5 : (x.reps || 0) * (e.tempo ? 4.5 : 3))) * (e.sideMode === 'per_side' ? 2 : 1) + (e.rest ?? REST), 0) + 15, 0);
// Parametry biorą się z historii: przy pełnej energii z propozycji progresji, a przy małej z ostatniego wykonania
function genExercise(c, sets, { low = false, pause = 60, power = 2, kind = 'sila' } = {}) {
  const e = newExercise(c.name); e.lib = c.id; e.rest = kind === 'mobilnosc' ? 10 : pause; const r = recommend(c.id), l = r.last; let from = '';
  let n = e.type === 'time' ? e.sets[0].seconds : e.type === 'steps' ? 15 : low || power === 1 ? 8 : 10, kg = e.sets[0].kg, u = e.type === 'time' ? 'seconds' : e.type === 'steps' ? 'steps' : 'reps';
  if (l) { const b = r.base, t = !low && power > 1 && r.target && !r.target.swap ? r.target : b; Object.assign(e, { type: l.e.type || e.type, sideMode: cfgOf(l.e).side, tempo: !!t.tempo }); if (cfgOf(l.e).mode === 'per_item' || cfgOf(l.e).mode === 'total') Object.assign(e, { loadMode: cfgOf(l.e).mode, implementCount: cfgOf(l.e).count }); if (t.band) e.band = t.band; if (kg && !t.kg) { e.loadMode = 'none'; } u = b.unit; n = low && r.kind === 'return' && r.target ? r.target.n : low ? Math.max(1, Math.round(b.n * 0.9)) : t.n; kg = t.kg; from = `Ostatnio ${dateText(l.day)}: ${setsLine(l)}.${t !== b ? ` ${r.title}.` : ''}`; }
  e.sets = Array.from({ length: sets }, () => ({ reps: 0, seconds: 0, steps: 0, [u]: n, kg: cfgOf(e).mode === 'band' ? 0 : kg, done: false })); e.from = from || 'Pierwszy raz, dlatego parametry są ostrożne.'; return e;
}
function genPage() {
  const g = gen ??= genStart(), chip = (k, v, t, on) => `<button class="chip" data-a="genset" data-v="${k}|${v}" aria-pressed="${on}">${t}</button>`;
  if (g.ex) return genResult();
  const five = (k, name, lo, hi) => `<div class="scale"><h3>${name}</h3><div class="five" role="group" aria-label="${name}">${[1, 2, 3, 4, 5].map(n => `<button class="pick" data-a="genset" data-v="${k}|${n}" aria-pressed="${g[k] === n}">${n}</button>`).join('')}</div><div class="row mute"><span>${lo}</span><span>${hi}</span></div></div>`;
  return `<h1>Ułóż mi trening</h1><p class="soft">Wybierz czas i naciśnij przycisk. Resztę mogę ustalić na podstawie historii.</p>
    <h3>Ile masz czasu?</h3><div class="chips wrap">${GEN_TIMES.map(m => chip('min', m, `${m} min`, g.min === m)).join('')}</div>
    <h3>Co ćwiczymy?</h3><div class="chips wrap">${Object.entries(GEN_AREAS).map(([k, [t]]) => chip('area', k, t, g.area === k)).join('')}</div>
    <h3>Rodzaj treningu</h3><div class="chips wrap">${Object.entries(GEN_KINDS).map(([k, t]) => chip('kind', k, t, g.kind === k)).join('')}</div>
    <h3>Intensywność</h3><div class="chips wrap">${[[1, 'Spokojna'], [2, 'Średnia'], [3, 'Mocna']].map(([k, t]) => chip('power', k, t, g.power === k)).join('')}</div>
    ${five('energy', 'Energia', 'bardzo mało', 'bardzo dużo')}${five('tired', 'Zmęczenie lub zakwasy', 'brak', 'bardzo duże')}
    <details><summary>Sprzęt na dziś</summary><div class="chips wrap">${GEAR_LIST.map(([k, t]) => chip('gear', k, t, !!g.gear[k])).join('')}</div></details>
    <details><summary>Ograniczenia${g.limits.length ? ` (${g.limits.length})` : ''}</summary><p class="mute">Filtr usuwa ruchy danego typu. Nie ocenia, co jest bezpieczne przy konkretnym urazie. To pytanie do lekarza lub fizjoterapeuty.</p><div class="chips wrap">${LIMITS.map(([k, t]) => chip('limits', k, t, g.limits.includes(k))).join('')}</div></details>
    <details><summary>Ćwiczenia do pominięcia${avoided().length ? ` (${avoided().length})` : ''}</summary>${avoided().length ? `<div class="mchips">${avoided().map(id => `<button class="mchip" data-a="unavoid" data-v="${esc(id)}">${esc(nm(libById(id).name))} ×</button>`).join('')}</div>` : '<p class="mute">Lista jest pusta. Ćwiczenie dodasz na jego stronie albo przy wymianie w gotowej propozycji.</p>'}<button class="btn line foot" data-a="avoidadd">Dodaj ćwiczenie do pominięcia</button></details>
    <button class="btn stickybtn" data-a="gengo">Ułóż trening</button>`;
}
function genResult() {
  const g = gen, map = musclesAll(g.ex), min = Math.max(1, Math.round((estimateSec(g.ex) + (settings.warm && g.min > 15 ? seconds(WARM) + seconds(COOL) : 0)) / 60));
  if (!g.ex.length) return `<h1>Nie mam z czego ułożyć</h1><p class="soft">Przy wybranym sprzęcie i ograniczeniach nie zostało żadne ćwiczenie. Zmień filtry i spróbuj ponownie.</p><button class="btn" data-a="genback">Zmień ustawienia</button>`;
  return `<h1 class="genname">${esc(g.name)}</h1><p class="soft">${plural(g.ex.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń')}, ${plural(sum(g.ex, e => e.sets.length), 'seria', 'serie', 'serii')}, około ${minutesGen(min)}${settings.warm && g.min > 15 ? ' z rozgrzewką' : ''}.</p>
    ${map[0].length ? `<div class="today slim">${bodyMap(map)}<p class="soft">Główne partie: ${names(map[0])}.</p></div>` : ''}${g.notes.map(t => `<p class="mute">${esc(t)}</p>`).join('')}
    <ul class="moves gen">${g.ex.map((e, i) => `<li><button data-a="genedit" data-v="${i}">${artMini(e.name)}<span class="mv"><b>${esc(nm(e.name))}</b><span class="soft">${setText(e)}</span><span class="mute">${esc(capital(array(e.why)[0] || '') || e.from)}</span></span><span class="lime">Zmień</span></button></li>`).join('')}</ul>
    <button class="btn" data-a="genrun">Zacznij</button><div class="two foot"><button class="btn line" data-a="genshort">Skróć</button><button class="btn line" data-a="genmore">Dodaj ćwiczenie</button><button class="btn line" data-a="gennew">Inna propozycja</button><button class="btn line" data-a="gensave">Zapisz szablon</button></div><button class="text plain mid" data-a="genback">Zmień ustawienia</button>`;
}
function genEditSheet(i) {
  const e = gen.ex[i], s = e.sets[0], u = unit(e), step = (k, label, n) => `<div class="stepper"><span>${label}</span><button class="round small" data-a="genstep" data-v="${i}|${k}|-1" aria-label="Mniej: ${label}">−</button><b>${n}</b><button class="round small" data-a="genstep" data-v="${i}|${k}|1" aria-label="Więcej: ${label}">+</button></div>`, band = cfgOf(e).mode === 'band', c = libOf(e), top = sheet.open ? sheet.scrollTop : 0;
  openSheet(`<h2>${esc(nm(e.name))}</h2><p class="soft">${esc(e.from || '')}</p>${array(e.why).length ? `<p class="mute">Dlaczego: ${esc(e.why.join(', '))}.</p>` : ''}${step('sets', 'Serie', e.sets.length)}${step('n', u === 'seconds' ? 'Sekundy' : u === 'steps' ? 'Kroki' : 'Powtórzenia', s[u])}
    ${band ? `<h3>Opór gumy</h3><div class="opts">${BANDS.map(b => `<button class="pick" data-a="genband" data-v="${i}|${b}" aria-pressed="${b === e.band}">${capital(b)}</button>`).join('')}</div>` : c.load === 'per_item' || +s.kg ? `<h3>${cfgOf(e).count === 2 ? 'Ciężar jednego z dwóch hantli' : 'Ciężar'}</h3><div class="opts">${[...new Set([...weightList(), ...(+s.kg ? [+s.kg] : [])])].sort((a, b) => a - b).map(k => `<button class="pick" data-a="genkg" data-v="${i}|${k}" aria-pressed="${k === +s.kg}">${pl(k, 2)} kg</button>`).join('')}</div>` : ''}
    <button class="btn" data-a="close">Gotowe</button><button class="btn line" data-a="genswap" data-v="${i}">Zamień ćwiczenie</button><div class="two"><button class="btn line" data-a="genup" data-v="${i}" ${i ? '' : 'disabled'}>Przesuń wyżej</button><button class="btn line" data-a="gendel" data-v="${i}">Usuń</button></div>`); sheet.scrollTop = top;
}
const subRow = (x, action) => { const l = historyOf(x.id).pop(); return `<button class="pickrow" data-a="${action}" data-v="${esc(x.id)}">${artMini(x.name)}<span><b>${esc(nm(x.name))}</b><span class="mute">${esc(patternName(x).toLowerCase())}, ${esc(x.gear.toLowerCase())}, ${LEVEL_TEXT[x.level] || 'średnie'}${l ? `. Ostatnio ${dateText(l.day)}` : ''}</span></span></button>`; };
function subList(id, action, opts) { const s = substitutes(id, opts); return `${s.similar.length ? `<h3>Podobny cel i ruch</h3>${s.similar.map(x => subRow(x, action)).join('')}` : '<p class="soft">Nie ma zamiennika z tym samym ruchem dla Twojego sprzętu i filtrów.</p>'}${s.other.length ? `<h3>Ta sama partia, inny ruch</h3><p class="mute">Te ćwiczenia pracują nad tymi samymi mięśniami, ale nie zastępują wzorca ruchu.</p>${s.other.map(x => subRow(x, action)).join('')}` : ''}`; }
const genOpts = () => ({ gear: gen.gear, limits: gen.limits, skip: gen.ex.map(libId) });
let genSwapAt = -1;
const GEN_ACTIONS = {
  gen: () => { if (draft) return message('Masz już rozpoczęty trening', 'Najpierw go zakończ albo usuń.'); const a = tmAlarm(); if (a) return message('Dziś bez treningu', `Zapisałaś objaw: ${a.name.toLowerCase()}. Zanim wrócisz do ćwiczeń, skontaktuj się z lekarzem. Jeśli objaw jest nagły, silny lub narasta, zadzwoń pod 112.`); gen = genStart(); genShown = []; go('gen'); },
  genset: v => { const [k, x] = v.split('|'); if (k === 'gear') gen.gear[x] = !gen.gear[x]; else if (k === 'limits') gen.limits = gen.limits.includes(x) ? gen.limits.filter(y => y !== x) : [...gen.limits, x]; else gen[k] = ['area', 'kind'].includes(k) ? x : gen[k] === +x && ['energy', 'tired'].includes(k) ? 0 : +x; render(true); },
  gengo: () => { settings.gen = { min: gen.min, area: gen.area, kind: gen.kind, power: gen.power }; settings.limits = gen.limits; store.set('hwt2-settings', settings); const w = generate(gen); Object.assign(gen, w, { kind: gen.kind, area: gen.area, done: w.kind }); genShown = w.ex.map(libId); render(); },
  gennew: () => { const w = generate(gen, genShown); if (w.ex.every(e => genShown.includes(libId(e)))) genShown = []; genShown = [...genShown, ...w.ex.map(libId)]; Object.assign(gen, { name: w.name, ex: w.ex, notes: w.notes }); render(); },
  genback: () => { gen.ex = null; render(); }, genedit: v => genEditSheet(+v), gendel: v => { gen.ex.splice(+v, 1); sheet.close(); render(true); }, genup: v => { const i = +v; [gen.ex[i - 1], gen.ex[i]] = [gen.ex[i], gen.ex[i - 1]]; sheet.close(); render(true); },
  genstep: v => { const [i, k, d] = v.split('|'), e = gen.ex[+i], u = unit(e); if (k === 'sets') { const n = Math.max(1, Math.min(8, e.sets.length + +d)); e.sets = Array.from({ length: n }, (_, j) => e.sets[j] || { ...e.sets[0] }); } else { const n = Math.max(1, Math.min(300, e.sets[0][u] + +d * (u === 'seconds' ? 5 : 1))); e.sets.forEach(s => { s[u] = n; }); } render(true); genEditSheet(+i); },
  genkg: v => { const [i, k] = v.split('|'), e = gen.ex[+i]; e.sets.forEach(s => { s.kg = +k; }); if (e.loadMode === 'none') { const c = libOf(e); e.loadMode = 'per_item'; e.implementCount = c.count; } render(true); genEditSheet(+i); }, genband: v => { const [i, b] = v.split('|'); gen.ex[+i].band = b; render(true); genEditSheet(+i); },
  genswap: v => { genSwapAt = +v; const e = gen.ex[genSwapAt]; openSheet(`<h2>Zamień: ${esc(nm(e.name))}</h2>${subList(libId(e), 'genswapok', genOpts())}<button class="btn line" data-a="genavoid" data-v="${esc(libId(e))}">Nie proponuj tego ćwiczenia</button>${closeBtn}`); },
  genswapok: v => { const old = gen.ex[genSwapAt], add = genSwapAt < 0, n = add ? Math.max(1, gen.ex[0] ? gen.ex[0].sets.length : 2) : old.sets.length, e = genExercise(libById(v), n, { low: gen.energy === 1 || gen.energy === 2 || gen.tired >= 4, pause: add ? 60 : old.rest, power: gen.power, kind: gen.done }); e.why = ['to Twój wybór']; if (add) gen.ex.push(e); else gen.ex[genSwapAt] = e; sheet.close(); render(true); },
  genavoid: v => { setAvoid(v, true); const s = substitutes(v, genOpts()), x = [...s.similar, ...s.other][0]; if (x) GEN_ACTIONS.genswapok(x.id); else { gen.ex.splice(genSwapAt, 1); sheet.close(); render(true); } },
  // Skracanie: najpierw po jednej serii od końca, potem ostatnie ćwiczenia. Najważniejsze ruchy zostają.
  genshort: () => { const target = estimateSec(gen.ex) * 0.75, ex = gen.ex; for (let guard = 0; guard < 40 && estimateSec(ex) > target; guard++) { const i = [...ex.keys()].reverse().find(j => ex[j].sets.length > 2 || (ex[j].sets.length > 1 && ex.length <= 3)); if (i !== undefined) ex[i].sets.pop(); else if (ex.length > 2) ex.pop(); else break; } render(true); },
  genmore: () => { genSwapAt = -1; pickExercise('Dodaj ćwiczenie', 'genswapok', x => gearOk(x, gen.gear) && !gen.ex.some(e => libId(e) === x.id)); },
  gensave: () => { openSheet(`<h2>Zapisz jako szablon</h2><p class="soft">Szablon pojawi się w zakładce Trening, w Twoich treningach.</p>${field('gname', 'Nazwa treningu', gen.name, 'text')}<p class="err" id="gnerr" hidden>Nadaj treningowi nazwę.</p><button class="btn" data-a="gensaveok">Zapisz</button>${closeBtn}`); },
  gensaveok: () => { const name = val('#gname').slice(0, 60); if (!name) return showErr('#gnerr'); plans.push({ id: uid(), name, focus: 'Z generatora', minutes: Math.round(estimateSec(gen.ex) / 60), ex: gen.ex.map(({ why, from, ...e }) => ({ ...structuredClone(e), id: uid() })) }); store.set('hwt-plans', plans); message('Szablon zapisany', `Trening „${esc(name)}” znajdziesz w zakładce Trening.`); },
  genrun: () => { const ex = structuredClone(gen.ex).map(({ why, from, ...e }) => e); begin({ name: gen.name, focus: 'Ułożony na dziś', generated: true, extra: gen.min <= 15 || gen.done === 'mobilnosc', short: gen.min <= 15, ex }); },
  unavoid: v => { setAvoid(v, false); render(true); }, avoidadd: () => pickExercise('Czego nie proponować?', 'avoidok', x => !avoided().includes(x.id)), avoidok: v => { setAvoid(v, true); sheet.close(); render(true); }
};
function setAvoid(id, on) { settings.avoid = on ? [...new Set([...avoided(), id])] : avoided().filter(x => x !== id); store.set('hwt2-settings', settings); }
