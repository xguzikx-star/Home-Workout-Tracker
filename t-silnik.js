'use strict';
/* Warstwa lokalna: historia ćwiczeń, objętość, rekordy, trendy, przerwy i propozycje progresji.
   Wszystko liczy się z zapisanych treningów, bez internetu i bez losowania. Brak danych to brak danych, a nie zero. */

// ---------- Miary ----------
const measureOf = (e, s) => { const t = cfgOf(e).type; return t === 'time' ? +s.seconds || 0 : t === 'steps' ? +s.steps || 0 : +s.reps || 0; };
const splitSides = s => s.l != null || s.r != null;
// Wszystkie powtórzenia serii: „na stronę” liczy obie strony, „łącznie” już je zawiera
const totalReps = (e, s) => { const c = cfgOf(e); return c.type !== 'reps' ? 0 : splitSides(s) ? (+s.l || 0) + (+s.r || 0) : (+s.reps || 0) * (c.side === 'per_side' ? 2 : 1); };
// Objętość istnieje tylko dla powtórzeń z realnym ciężarem w kilogramach. Dla gum, masy ciała i czasu zwraca null.
function setVolumeKg(e, s) { const c = cfgOf(e), kg = +s.kg || 0; return c.type !== 'reps' || c.mode === 'band' || c.mode === 'none' || !kg || !isWork(s) ? null : kg * c.count * totalReps(e, s); }
const volumeOf = e => { const v = array(e.sets).map(s => setVolumeKg(e, s)).filter(x => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
const logVolume = l => { const v = array(l.ex).map(volumeOf).filter(x => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
const unitShort = (type, n) => (type === 'time' ? `${n} s` : type === 'steps' ? `${n} kroków` : plural(n, 'powtórzenie', 'powtórzenia', 'powtórzeń'));
const loadLabel = (e, kg) => { const c = cfgOf(e); return c.mode === 'band' ? `guma: ${bandOf(e)}` : !kg ? 'bez ciężaru' : c.mode === 'total' ? `${pl(kg, 2)} kg łącznie` : c.count === 2 ? `2 × ${pl(kg, 2)} kg` : `${pl(kg, 2)} kg`; };
const has = (s, m) => array(s.marks).includes(m);
const MARKS = [['zapas', 'Z zapasem'], ['wysilek', 'Z dużym wysiłkiem'], ['technika', 'Technika się pogorszyła'], ['dyskomfort', 'Dyskomfort lub ból'], ['zmiana', 'Inny wariant niż zwykle']];

// ---------- Historia ----------
// {lib: [wykonanie]} od najstarszego. Wykonanie ma tylko serie robocze; rozgrzewka i serie zmienione są osobno.
let histCache = null;
function historyMap() {
  if (histCache && histCache.stamp === dataStamp && histCache.src === logs) return histCache.map;
  const map = {}, list = logs.map((l, i) => ({ l, i, day: logDay(l) })).sort((a, b) => (a.l.date < b.l.date ? -1 : a.l.date > b.l.date ? 1 : b.i - a.i));
  list.forEach(({ l, day }) => array(l.ex).forEach((e, i) => {
    const all = array(e.sets), work = all.filter(isWork), sets = work.filter(s => !has(s, 'zmiana')), lib = libId(e);
    const x = { log: l, day, i, e, lib, v: variantOf(e), sets, changed: work.length - sets.length, warm: all.filter(s => s.warmup).length, planned: all.filter(s => !s.warmup).length, done: work.length };
    if (work.length) (map[lib] ??= []).push(x);
  }));
  histCache = { stamp: dataStamp, src: logs, map }; return map;
}
const historyOf = id => [...(historyMap()[id] || [])];
// Seria lepsza to większy ciężar, a przy tym samym ciężarze więcej powtórzeń lub dłuższy czas
const setRank = (e, s) => loadKg(e, s) * 10000 + measureOf(e, s);
const topSet = x => [...x.sets].sort((a, b) => setRank(x.e, b) - setRank(x.e, a))[0];
const sumWork = x => x.sets.reduce((n, s) => n + measureOf(x.e, s), 0);
const setsLine = x => { const kgs = [...new Set(x.sets.map(s => loadKg(x.e, s)))], t = cfgOf(x.e).type, one = s => (splitSides(s) ? `L${+s.l || 0}/P${+s.r || 0}` : `${measureOf(x.e, s)}`); return kgs.length < 2 ? `${x.sets.map(one).join(', ')}${t === 'time' ? ' s' : t === 'steps' ? ' kroków' : ''} · ${loadLabel(x.e, kgs[0] || 0)}` : x.sets.map(s => `${one(s)} × ${pl(loadKg(x.e, s), 2)} kg`).join(', '); };
// Ostatnie porównywalne wykonanie: to samo ćwiczenie i ten sam wariant
const lastSame = (e, before) => { const v = variantOf(e), l = historyOf(libId(e)).filter(x => x.v === v && x.sets.length && (!before || x.day < before)); return l[l.length - 1] || null; };

// ---------- Rekordy ----------
// Rekord wymaga wcześniejszego wyniku w tym samym wariancie: większy ciężar albo więcej powtórzeń z tym samym ciężarem.
function beats(e, s, old) {
  if (!old.length || has(s, 'zmiana') || !measureOf(e, s)) return '';
  const kg = loadKg(e, s), n = measureOf(e, s), top = Math.max(...old.map(o => o.kg)), same = old.filter(o => o.kg >= kg);
  if (kg > top) return 'ciężar'; const at = old.filter(o => o.kg === kg); return at.length && same.every(o => o.n < n) ? 'wynik' : '';
}
const pointsOf = list => list.flatMap(x => x.sets.map(s => ({ kg: loadKg(x.e, s), n: measureOf(x.e, s), s, x })));
// Wszystkie rekordy w kolejności czasowej, osobno dla każdego wariantu
function recordLog(id) {
  const old = {}, out = [];
  historyOf(id).forEach(x => { const o = (old[x.v] ??= []), best = [...x.sets].sort((a, b) => setRank(x.e, b) - setRank(x.e, a)).find(s => beats(x.e, s, o)); if (best) out.push({ x, s: best, kind: beats(x.e, best, o), day: x.day, v: x.v, lib: id }); o.push(...pointsOf([x])); }); return out;
}
let recCache = null;
function allRecords() { if (recCache && recCache.stamp === dataStamp && recCache.src === logs) return recCache.list; const list = Object.keys(historyMap()).flatMap(recordLog).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)); recCache = { stamp: dataStamp, src: logs, list }; return list; }
const newRecords = ex => ex.map(e => { const old = pointsOf(historyOf(libId(e)).filter(x => x.v === variantOf(e))), s = array(e.sets).filter(isWork).sort((a, b) => setRank(e, b) - setRank(e, a)).find(x => beats(e, x, old)); return s ? { e, s, kind: beats(e, s, old) } : null; }).filter(Boolean);
const setTextFull = (e, s) => `${unitShort(cfgOf(e).type, measureOf(e, s))}${loadKg(e, s) ? `, ${loadLabel(e, loadKg(e, s))}` : cfgOf(e).mode === 'band' ? `, ${loadLabel(e, 0)}` : ''}`;

// ---------- Wysiłek ----------
// Wcześniejsza wersja wpisywała wysiłek sama, na podstawie oceny treningu. Takiej liczby nie traktujemy jak odpowiedzi.
const effortGiven = l => (l.effortSet !== undefined ? !!l.effortSet && +l.effort > 0 : +l.effort > 0 && +l.effort !== FEEL_EFFORT[l.feel]);
// Zapas z serii (RIR albo 10 − RPE). Gdy go nie ma, zostaje ocena treningu, a gdy i jej brakuje – nic.
const rirOf = s => (s.rir != null && s.rir !== '' ? +s.rir : s.rpe != null && s.rpe !== '' && +s.rpe > 0 ? Math.max(0, 10 - +s.rpe) : has(s, 'wysilek') ? 1 : has(s, 'zapas') ? 3 : null);
const rirOfRun = x => { const v = x.sets.map(rirOf).filter(r => r !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const painIn = x => x.sets.some(s => has(s, 'dyskomfort')) || array(x.e.sets).some(s => has(s, 'dyskomfort')) || array(x.log.painEx).includes(x.lib);

// ---------- Trend ----------
// Ocena wymaga co najmniej trzech porównywalnych sesji. „Możliwa stagnacja”: 4 kolejne sesje i 3 tygodnie bez lepszego wyniku.
function trendOf(id, v) {
  const all = historyOf(id).filter(x => x.sets.length), key = v || (all[all.length - 1] || {}).v, list = all.filter(x => x.v === key), n = list.length;
  if (n < 3) return { state: 'few', n, list, v: key };
  let best = { r: 0, w: 0 }, at = 0;
  list.forEach((x, i) => { const r = setRank(x.e, topSet(x)), w = sumWork(x), kg = loadKg(x.e, topSet(x)), up = r > best.r || (kg === best.kg && w > best.w * 1.08); if (up) { at = i; best = { r: Math.max(r, best.r), w: r > best.r && kg !== best.kg ? w : Math.max(w, best.w), kg }; } });
  const since = n - 1 - at, days = daysBetween(list[at].day, list[n - 1].day), lastTwo = list.slice(-2), low = lastTwo.every(x => { const k = loadKg(x.e, topSet(x)); return k <= best.kg && setRank(x.e, topSet(x)) < best.r && (k < best.kg || measureOf(x.e, topSet(x)) <= (best.r - best.kg * 10000) * 0.85); });
  return { state: since >= 4 && days >= 21 ? 'flat' : low && since >= 2 ? 'down' : at > 0 && since <= 2 ? 'up' : 'steady', n, since, days, list, v: key, bestAt: list[at] };
}
const TREND = { up: ['Progres', 'lime'], steady: ['Stabilnie', 'soft'], flat: ['Możliwa stagnacja', 'amber'], down: ['Ostatnio niżej', 'amber'], few: ['Za mało danych', 'mute'] };

// ---------- Progresja ----------
const BANDS = ['lekka', 'średnia', 'mocna'];
const rangeTop = (type, mode, jump) => (type === 'time' ? 45 : type === 'steps' ? 30 : mode === 'band' ? 20 : mode === 'none' ? 15 : jump > 1.5 ? 15 : 12);
const harderOf = c => { const x = EX[BY_NAME[c.name]], next = x && x.next && EX[x.next]; return next ? libByName(next.name) : null; };
/* Zwraca propozycję na następną sesję. Reguły, w kolejności pierwszeństwa:
   1. ból lub dyskomfort – bez zwiększania, 2. przerwa od 21 dni – ponowna ocena, 3. niedokończone serie, gorsza technika
   lub brak zapasu – bez zwiększania, 4. góra zakresu z zapasem – ciężar, guma, wariant albo tempo, 5. w pozostałych przypadkach
   jedno powtórzenie lub 5 sekund więcej, 6. bez oceny wysiłku propozycja jest ostrożna i jest to napisane. */
function recommend(id, v) {
  const c = libById(id), every = historyOf(id), all = every.filter(x => x.sets.length), last = v ? all.filter(x => x.v === v).pop() : all[all.length - 1];
  if (!last) return { kind: 'start', title: 'Zacznij od wygodnego poziomu', text: 'To ćwiczenie nie ma jeszcze porównywalnych wyników. Pierwsza sesja pokaże punkt wyjścia.', basis: [], missing: ['Brak zapisanych serii roboczych w tym wariancie.'], target: null };
  const t = trendOf(id, last.v), cfg = cfgOf(last.e), top = topSet(last), kg = loadKg(last.e, top), at = last.sets.filter(s => loadKg(last.e, s) === kg), low = Math.min(...at.map(s => measureOf(last.e, s))), high = Math.max(...at.map(s => measureOf(last.e, s))), sets = Math.max(1, last.done < last.planned ? last.planned : last.done), rir = rirOfRun(last), eff = effortGiven(last.log) ? +last.log.effort : 0, feel = last.log.feel || '', gap = daysBetween(last.day, dayKey());
  const owned = weightList(), nextKg = cfg.mode === 'per_item' || (cfg.mode === 'none' && c.load === 'per_item') ? owned.find(k => k > kg) : 0, jump = nextKg && kg ? nextKg / kg : 1, lim = rangeTop(cfg.type, cfg.mode, jump), step = cfg.type === 'time' ? 5 : cfg.type === 'steps' ? 2 : 1, unit = cfg.type === 'time' ? 'seconds' : cfg.type === 'steps' ? 'steps' : 'reps';
  const base = { lib: id, v: last.v, unit, sets, n: low, kg, band: cfg.mode === 'band' ? last.e.band || '' : '', tempo: !!last.e.tempo };
  const hardFeel = /ciężko/i.test(feel), noEffort = rir === null && !eff && !feel, spare = rir !== null ? rir >= 1.5 : !hardFeel && !(eff >= 9), cut = last.planned > last.done, tech = last.sets.some(s => has(s, 'technika'));
  const basis = [`${dateText(last.day)}: ${setsLine(last)}.`, t.n > 1 ? `Porównywalne sesje w tym wariancie: ${t.n}.` : 'To jedyna porównywalna sesja w tym wariancie.', ...(rir !== null ? [`Średni zapas: ${pl(rir)} powtórzenia.`] : eff ? [`Wysiłek całego treningu: ${eff} z 10.`] : feel ? [`Ocena treningu: ${feel.toLowerCase()}.`] : [])];
  const missing = [...(rir === null ? ['Nie ma oceny zapasu w seriach (RIR lub RPE), dlatego propozycja jest ostrożniejsza.'] : []), ...(cfg.mode === 'band' && !last.e.band ? ['Nie ma zapisanego oporu gumy.'] : [])];
  const out = (kind, title, text, target) => ({ kind, title, text, target: target && { ...base, ...target }, base, basis, missing, last, trend: t });
  const word = n => unitShort(cfg.type, n), scheme = (s, n) => `${s} × ${cfg.type === 'time' ? `${n} s` : cfg.type === 'steps' ? `${n} kroków` : n}`;
  // Ból sprawdzamy we wszystkich wariantach, bo dotyczy ruchu, a nie sposobu zapisu
  const hurt = every.filter(painIn).pop();
  if (hurt && hurt.day >= addDays(last.day, 0)) return { ...out('pain', 'Nie zwiększaj trudności', `Przy tym ćwiczeniu zapisałaś dyskomfort ${dateText(hurt.day)}. Wybierz zamiennik albo lżejszą wersję w bezbolesnym zakresie. Jeśli ból wraca lub narasta, skonsultuj go z lekarzem albo fizjoterapeutą.`, null), pain: true };
  if (gap >= 21) { const n = Math.max(1, Math.round(low * 0.8 / step) * step); return out('return', `Sprawdź formę: ${scheme(Math.max(1, sets - 1), n)}`, `Od ostatniego wykonania minęło ${plural(gap, 'dzień', 'dni', 'dni')}. Poprzednia progresja może już nie pasować, dlatego zacznij lżej i oceń zapas po każdej serii.`, { sets: Math.max(1, sets - 1), n }); }
  if (cut || tech || !spare) { const why = [cut && `z ${last.planned} zaplanowanych serii powstały ${last.done}`, tech && 'technika się pogorszyła', !spare && (rir !== null ? 'zapas był bardzo mały' : 'trening był ciężki')].filter(Boolean); const easier = !spare && (hardFeel || eff >= 9 || (rir !== null && rir < 0.5)) && low >= 6 && t.state === 'down'; return easier ? out('reduce', `Odpuść trochę: ${scheme(Math.max(1, sets - 1), low)}`, `Ostatnio ${why.join(' i ')}, a wyniki są niższe niż wcześniej. Jedna seria mniej pozwoli wrócić do dobrej jakości.`, { sets: Math.max(1, sets - 1) }) : out('hold', `Powtórz: ${scheme(sets, low)}`, `Ostatnio ${why.join(' i ')}. Najpierw utrwal ten poziom.`, {}); }
  const flat = t.state === 'flat' ? ` Wynik stoi w miejscu od ${plural(t.since, 'sesji', 'sesji', 'sesji')}, więc warto zmienić bodziec.` : '';
  if (low >= lim) {
    if (rir === null && noEffort) return out('hold', `Powtórz: ${scheme(sets, low)}`, 'Wszystkie serie są na górze zakresu, ale nie ma żadnej oceny wysiłku. Powtórz ten poziom i zaznacz zapas, a następna propozycja będzie pewniejsza.', {});
    if (nextKg && (jump <= 1.5 || !kg)) { const n = Math.max(cfg.type === 'reps' ? 6 : step, Math.round(low * (kg ? 0.7 : 0.75))); return out('load', `Zwiększ ciężar: ${scheme(sets, n)}, ${loadLabel(last.e.loadMode === 'none' ? { ...last.e, loadMode: 'per_item', implementCount: c.count } : last.e, nextKg)}`, `Wszystkie serie mają co najmniej ${word(lim)} i został zapas. Zmniejsz liczbę powtórzeń, a potem odbuduj ją z większym ciężarem.${flat}`, { kg: nextKg, n }); }
    if (cfg.mode === 'band' && BANDS.indexOf(last.e.band) >= 0 && BANDS.indexOf(last.e.band) < 2) { const band = BANDS[BANDS.indexOf(last.e.band) + 1], n = Math.max(6, Math.round(low * 0.7)); return out('band', `Weź mocniejszą gumę: ${scheme(sets, n)}, ${band}`, `Robisz co najmniej ${word(lim)} w każdej serii. Oporu gum nie przeliczam na kilogramy, dlatego nowy opór zacznie osobną historię.${flat}`, { band, n }); }
    if (!base.tempo && cfg.type === 'reps') { const n = Math.max(6, Math.round(low * 0.7)); return out('tempo', `Zwolnij opuszczanie: ${scheme(sets, n)}, 3 s w dół`, `${nextKg ? `Następny Twój hantel ma ${pl(nextKg, 2)} kg, czyli to duży skok z ${pl(kg, 2)} kg. ` : kg ? `Masz już swój najcięższy hantel. ` : ''}Wolniejszy ruch zwiększy trudność bez nowego sprzętu.${flat}`, { tempo: true, n }); }
    if (nextKg) { const n = Math.max(5, Math.round(low * 0.5)); return out('load', `Spróbuj ciężaru ${pl(nextKg, 2)} kg: ${scheme(sets, n)}`, `To duży skok z ${pl(kg, 2)} kg, dlatego zacznij od połowy powtórzeń. Jeśli będzie za ciężko, zrób tylko pierwszą serię z nowym ciężarem.${flat}`, { kg: nextKg, n, tempo: false }); }
    const h = harderOf(c); if (h && gearOk(h)) return out('variant', `Czas na trudniejszy wariant: ${nm(h.name)}`, `Obecna wersja jest już na górze zakresu. Nowy wariant ma osobną historię, bo wyniki nie są porównywalne.${flat}`, { swap: h.id, sets, n: cfg.type === 'time' ? 20 : 8 });
    if (sets < 4) return out('sets', `Dodaj serię: ${scheme(sets + 1, low)}`, `Powtórzenia są na górze zakresu, a cięższego sprzętu nie masz na liście. Kolejna seria zwiększy ilość pracy.${flat}`, { sets: sets + 1 });
    return out('hold', `Utrzymaj: ${scheme(sets, low)}`, 'Wykorzystujesz już cały zakres tego ćwiczenia z obecnym sprzętem. Dobrym krokiem będzie zamiana na trudniejszy ruch.', {});
  }
  if (t.state === 'flat') { if (sets < 4) return out('sets', `Dodaj serię: ${scheme(sets + 1, low)}`, `Od ${plural(t.since, 'sesji', 'sesji', 'sesji')} wynik się nie poprawia. Jedna seria więcej to najmniejsza zmiana bodźca. Możesz też wybrać zamiennik.`, { sets: sets + 1 }); return base.tempo ? out('hold', `Powtórz: ${scheme(sets, low)}`, 'Wynik stoi w miejscu mimo czterech serii i wolnego tempa. Rozważ zamiennik na kilka tygodni.', {}) : out('tempo', 'Zwolnij opuszczanie do 3 sekund', 'Wynik stoi w miejscu mimo czterech serii. Zmień tempo na kilka tygodni albo wybierz zamiennik.', { tempo: true }); }
  if (high - low >= (cfg.type === 'time' ? 10 : 3)) return out('even', `Wyrównaj serie: ${scheme(sets, Math.min(high, low + step))}`, `Najlepsza seria ma ${word(high)}, a najsłabsza ${word(low)}. Najpierw podciągnij najsłabszą.`, { n: Math.min(high, low + step) });
  return out('reps', `Dodaj trochę: ${scheme(sets, low + step)}`, `Wszystkie serie są zrobione i nie ma sygnału, aby się wstrzymać. Zwiększ każdą serię o ${cfg.type === 'time' ? '5 sekund' : cfg.type === 'steps' ? '2 kroki' : 'jedno powtórzenie'}.`, { n: low + step });
}

// ---------- Propozycje zmian w planie ----------
// Aplikacja nigdy nie zmienia planu sama. Każda propozycja czeka na zatwierdzenie.
let proposals = array(store.get('hwt3-prop', []));
const saveProps = () => store.set('hwt3-prop', proposals);
function planTarget(p) {
  if (p.easy) return season ? {} : null;
  if (p.slot) { if (!season) return null; const lv = level(p.slot); return { n: lv.reps, kg: lv.kg, sets: lv.sets || planSets(), band: lv.band, tempo: lv.tempo, lib: libByName(lv.e.name).id, exId: lv.id }; }
  const pn = plans.find(x => x.id === p.planId), e = pn && array(pn.ex).find(x => x.id === p.planEx); if (!e) return null; const s = array(e.sets).find(x => !x.warmup) || {}; return { n: measureOf(e, s), kg: loadKg(e, s), sets: array(e.sets).filter(x => !x.warmup).length, band: e.band || '', tempo: !!e.tempo, lib: libId(e), e };
}
function makeProposals(log) {
  const made = [];
  array(log.ex).forEach(e => {
    if (!array(e.sets).some(isWork) || (!e.slot && !e.planEx)) return; const lib = libId(e), r = recommend(lib, variantOf(e)); if (!r.target) return;
    const p = { id: uid(), slot: e.slot || '', planId: log.planId || '', planEx: e.planEx || '', lib, name: e.name, date: dayKey(), kind: r.kind, title: r.title, text: r.text, basis: r.basis, missing: r.missing, to: r.target }, now = planTarget(p); if (!now) return;
    if (p.slot && weekInfo().light && ['reps', 'even', 'load', 'band', 'tempo', 'variant', 'sets'].includes(p.kind)) return;
    if (p.slot && p.to.swap && !Object.values(EX).some(x => libByName(x.name).id === p.to.swap)) return;
    // Propozycja, która nic nie zmienia w planie, nie zajmuje miejsca
    if (!p.to.swap && now.n === p.to.n && now.kg === p.to.kg && now.sets === p.to.sets && !!now.tempo === !!p.to.tempo && (!p.to.band || now.band === p.to.band)) return;
    // Program sam ustala liczbę serii w tygodniu, więc proponujemy ją tylko wtedy, gdy zmiana serii jest istotą porady
    if (p.slot && !['sets', 'reduce', 'return'].includes(p.kind)) p.to = { ...p.to, sets: 0 };
    p.from = { n: now.n, kg: now.kg, sets: now.sets, band: now.band || '', tempo: !!now.tempo }; if (p.slot && !p.to.sets && now.n === p.to.n && now.kg === p.to.kg && !!now.tempo === !!p.to.tempo && !p.to.swap && (!p.to.band || now.band === p.to.band)) return; made.push(p);
  });
  if (log.program && log.feel === 'Ciężko') made.unshift({ id: uid(), easy: true, name: 'Następny trening', date: dayKey(), kind: 'easy', title: 'Zrób lżejszy trening', text: 'Ten trening był za trudny, dlatego następny może mieć po jednej serii mniej.', basis: ['Ocena treningu: za trudno.'], missing: [], to: {}, from: {} });
  const same = (a, b) => (a.easy || b.easy ? !!a.easy === !!b.easy : a.slot ? a.slot === b.slot : a.planId === b.planId && a.planEx === b.planEx);
  proposals = [...proposals.filter(o => !made.some(m => same(o, m)) && daysBetween(o.date, dayKey()) < 45), ...made]; saveProps(); return made;
}
function applyProposal(p) {
  if (p.easy) { season.easier = true; store.set('hwt2-season', season); return true; }
  const to = p.to;
  if (p.slot && season) { const old = season.levels[p.slot] || {}, lv = level(p.slot), swap = to.swap && Object.keys(EX).find(k => libByName(EX[k].name).id === to.swap); season.levels[p.slot] = swap ? { id: swap } : { ...old, id: lv.id, reps: to.n, kg: to.kg, tempo: !!to.tempo, ...(to.band ? { band: to.band } : {}), ...(to.sets ? { sets: to.sets } : {}), up: false }; store.set('hwt2-season', season); return true; }
  const pn = plans.find(x => x.id === p.planId), i = pn ? array(pn.ex).findIndex(x => x.id === p.planEx) : -1; if (i < 0) return false;
  let e = pn.ex[i]; if (to.swap) { const c = libById(to.swap); e = pn.ex[i] = { ...newExercise(c.name), rest: e.rest, id: e.id }; }
  const warm = array(e.sets).filter(s => s.warmup), base = array(e.sets).find(s => !s.warmup) || {}; e.sets = [...warm, ...Array.from({ length: to.sets || 1 }, () => ({ ...base, [to.unit]: to.n, ...(cfgOf(e).mode === 'band' ? {} : { kg: to.kg }), done: false, rir: undefined, marks: undefined }))];
  if (to.kg && e.loadMode === 'none') { const c = libOf(e); e.loadMode = 'per_item'; e.implementCount = c.count; e.equipment = 'dumbbells'; e.gear = 'Hantle'; }
  if (to.band) e.band = to.band; e.tempo = !!to.tempo; store.set('hwt-plans', plans); return true;
}
const changeText = p => { if (p.easy) return 'Jedna seria mniej w każdym ćwiczeniu'; const f = p.from || {}, t = p.to, u = t.unit === 'seconds' ? ' s' : t.unit === 'steps' ? ' kroków' : ''; if (t.swap) return `Nowe ćwiczenie: ${nm(libById(t.swap).name)}`; const out = []; if (t.n !== f.n) out.push(`${t.unit === 'reps' ? 'powtórzenia ' : ''}${f.n}${u} → ${t.n}${u}`); if (t.kg !== f.kg) out.push(`${pl(f.kg, 2)} kg → ${pl(t.kg, 2)} kg`); if (t.sets && t.sets !== f.sets) out.push(`serie ${f.sets} → ${t.sets}`); if (t.band && t.band !== f.band) out.push(`guma ${f.band || 'bez opisu'} → ${t.band}`); if (!!t.tempo !== !!f.tempo) out.push(t.tempo ? 'wolne opuszczanie' : 'zwykłe tempo'); return capital(out.join(', ')); };

// ---------- Przerwy ----------
// kind: plan (zaplanowany odpoczynek), choroba, kontuzja, poza (ćwiczyłam poza aplikacją), wrocilam (przerwa omówiona)
let breaks = array(store.get('hwt3-breaks', []));
const saveBreaks = () => store.set('hwt3-breaks', breaks);
const strengthDays = () => [...new Set(logs.filter(l => doneSets(l) > 0).map(logDay))].sort();
const medianOf = l => { const s = [...l].sort((a, b) => a - b), m = Math.floor(s.length / 2); return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };
function breakState() {
  const d = strengthDays(), today = dayKey(), plan = breaks.find(b => b.kind === 'plan' && b.from <= today && b.to >= today); if (!d.length) return { kind: 'none', gap: 0, usual: 0 };
  const last = d[d.length - 1], gap = daysBetween(last, today), gaps = d.slice(-11).slice(1).map((k, i) => daysBetween(d.slice(-11)[i], k)), usual = gaps.length >= 3 ? medianOf(gaps) : 0, said = breaks.find(b => b.from === last && b.kind !== 'plan'), moved = walks.filter(w => String(w.date).slice(0, 10) > last).length;
  const kind = plan ? 'plan' : gap >= 21 ? 'long' : gap >= Math.max(8, Math.ceil(usual * 2.5)) ? 'short' : 'regular'; return { kind, gap, last, usual, said, moved, plan };
}
const GAP_TEXT = { choroba: 'choroba', kontuzja: 'kontuzja lub ból', poza: 'ćwiczenia poza aplikacją', odpoczynek: 'odpoczynek', wrocilam: 'przerwa', plan: 'zaplanowany odpoczynek' };
// Zakończone przerwy w wybranym okresie
function gapsIn(r) { const d = strengthDays(); return d.slice(1).map((k, i) => ({ from: d[i], to: k, days: daysBetween(d[i], k) })).filter(g => g.days >= 8 && g.to >= r.from && g.from <= r.to).map(g => ({ ...g, why: (breaks.find(b => b.from === g.from) || breaks.find(b => b.kind === 'plan' && b.from <= g.to && b.to >= g.from) || {}).kind || '' })); }

// ---------- Mięśnie ----------
// Główne i pomocnicze liczymy osobno: serie robocze, dni z pracą i ostatnia data
let muscCache = {};
function muscleStats(r) {
  const key = `${r.from}|${r.to}|${dataStamp}|${logs.length}`; if (muscCache.key === key) return muscCache.out;
  const out = Object.fromEntries(Object.keys(MUSCLE_NAMES).map(m => [m, { main: 0, help: 0, days: new Set(), last: '', ex: {} }]));
  logs.forEach(l => { const day = logDay(l), inside = inRange(day, r); if (day > r.to) return; array(l.ex).forEach(e => { const n = array(e.sets).filter(isWork).length; if (!n) return; const [main, help] = musclesOf(e); main.forEach(m => { const o = out[m]; if (!o) return; if (day > o.last) o.last = day; if (inside) { o.main += n; o.days.add(day); const id = libId(e); o.ex[id] = (o.ex[id] || 0) + n; } }); help.forEach(m => { if (inside && out[m]) out[m].help += n; }); }); });
  muscCache = { key, out }; return out;
}

// ---------- Objętość i regularność w okresie ----------
function volumeIn(r) {
  const list = logsOf(r), out = { sets: 0, reps: 0, kg: 0, kgSets: 0, time: 0, other: 0, parts: Object.fromEntries(Object.keys(PARTS).map(k => [k, { sets: 0, kg: 0 }])) };
  list.forEach(l => array(l.ex).forEach(e => { const part = Object.keys(PARTS).find(k => PARTS[k].includes(musclesOf(e)[0][0])); array(e.sets).filter(isWork).forEach(s => { out.sets++; out.reps += totalReps(e, s); const v = setVolumeKg(e, s); if (v !== null) { out.kg += v; out.kgSets++; } else out.other++; if (part) { out.parts[part].sets++; out.parts[part].kg += v || 0; } }); })); return out;
}
function regularity(r) {
  const list = logsOf(r), days = [...new Set(list.map(logDay))].sort(), gaps = days.slice(1).map((k, i) => daysBetween(days[i], k)), min = list.map(l => +l.minutes).filter(m => m > 0), weeks = Math.max(1, (daysBetween(r.from, r.to) + 1) / 7);
  const skipped = {}; list.forEach(l => array(l.ex).forEach(e => { if (!array(e.sets).some(setDone)) { const id = libId(e); skipped[id] = (skipped[id] || 0) + 1; } }));
  return { n: list.length, perWeek: list.length / weeks, longest: gaps.length ? Math.max(...gaps) : 0, median: gaps.length >= 3 ? medianOf(gaps) : 0, avgMin: min.length ? mean(min) : 0, minutes: sum(list, l => +l.minutes || 0), skipped: Object.entries(skipped).sort((a, b) => b[1] - a[1]), partial: list.filter(l => array(l.ex).some(e => array(e.sets).some(s => !setDone(s) && !s.warmup))).length };
}
// Plany bez wykonania. Aplikacja nie zna zaplanowanych dat, dlatego mówi tylko, które plany czekają najdłużej.
const planUse = () => plans.map(p => { const l = logs.filter(x => doneSets(x) > 0 && (x.planId === p.id || (!x.planId && !x.program && x.name === p.name))).map(logDay).sort(); return { p, n: l.length, last: l[l.length - 1] || '' }; });

// ---------- Strony ciała ----------
function sidesOf(id) { const l = historyOf(id).flatMap(x => x.sets.filter(s => s.l != null && s.r != null).map(s => ({ day: x.day, l: +s.l, r: +s.r, kg: loadKg(x.e, s) }))); if (!l.length) return null; const a = mean(l.map(x => x.l)), b = mean(l.map(x => x.r)); return { n: l.length, l: a, r: b, diff: Math.max(a, b) ? Math.abs(a - b) / Math.max(a, b) * 100 : 0, list: l }; }

// ---------- Zależności ----------
const spearman = pairs => { const rank = v => { const s = [...v].map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]), out = []; for (let i = 0; i < s.length;) { let j = i; while (j < s.length && s[j][0] === s[i][0]) j++; for (let k = i; k < j; k++) out[s[k][1]] = (i + j - 1) / 2; i = j; } return out; }, a = rank(pairs.map(p => p[0])), b = rank(pairs.map(p => p[1])), ma = mean(a), mb = mean(b), up = a.reduce((n, x, i) => n + (x - ma) * (b[i] - mb), 0), dn = Math.sqrt(a.reduce((n, x) => n + (x - ma) ** 2, 0) * b.reduce((n, x) => n + (x - mb) ** 2, 0)); return dn ? up / dn : 0; };
const MIN_PAIRS = 10;
// Samopoczucie z dnia treningu zestawione z oceną tego treningu
function recoveryPairs(r) {
  const rows = logsOf(r).filter(l => effortGiven(l)).map(l => { const k = logDay(l), c = object(health.checkins[k]), days = strengthDays().filter(d => d < k); return { effort: +l.effort, sleep: +c.sleep || null, energy: +c.energy || null, mood: +c.mood || null, sore: +c.sore || null, gap: days.length ? daysBetween(days[days.length - 1], k) : null }; });
  return [['sleep', 'długość snu', 'dłuższy sen'], ['energy', 'energia', 'wyższa energia'], ['mood', 'nastrój', 'lepszy nastrój'], ['sore', 'zakwasy', 'mocniejsze zakwasy'], ['gap', 'odstęp od poprzedniego treningu', 'dłuższy odstęp']].map(([k, name, more]) => { const p = rows.filter(x => x[k] !== null).map(x => [x[k], x.effort]); return { k, name, more, n: p.length, rho: p.length >= MIN_PAIRS ? spearman(p) : null }; });
}

// ---------- Kondycja ----------
const walkDay = w => String(w.date).slice(0, 10);
const cardio = () => walks.filter(w => w.kind !== 'Joga' && +w.minutes > 0).sort((a, b) => (walkDay(a) < walkDay(b) ? -1 : 1));
const speedOf = w => (+w.km > 0 && +w.minutes > 0 ? w.km * 60 / w.minutes : 0);
// Podobna sesja: ten sam rodzaj, czas w granicach 15% i nachylenie w granicach 1 punktu
function similarWalks(w) { const kind = x => (isRun(x.mode) || /bieg$/i.test(x.kind || '') ? 'bieg' : x.mode === 'walk' || x.mode === 'custom' || /interwa/i.test(x.kind || '') ? 'interwały' : 'marsz'); return cardio().filter(x => x !== w && walkDay(x) <= walkDay(w) && kind(x) === kind(w) && Math.abs(x.minutes - w.minutes) <= Math.max(2, w.minutes * 0.15) && Math.abs((+x.incline || 0) - (+w.incline || 0)) <= 1); }
function compareWalk(w) {
  const l = similarWalks(w), p = l[l.length - 1]; if (!p) return null; const out = [], v = speedOf(w), pv = speedOf(p);
  if (+w.km && +p.km) { const d = w.km - p.km; out.push(Math.abs(d) < 0.03 ? 'dystans prawie taki sam' : `dystans ${d > 0 ? 'większy' : 'mniejszy'} o ${pl(Math.abs(d), 2)} km`); }
  if (v && pv && Math.abs(v - pv) <= 0.3) { if (+w.bpm && +p.bpm) out.push(`tętno przy zbliżonym tempie ${w.bpm === p.bpm ? 'bez zmian' : `${w.bpm < p.bpm ? 'niższe' : 'wyższe'} o ${Math.abs(w.bpm - p.bpm)}/min`}`); if (+w.rpe && +p.rpe) out.push(`wysiłek ${+w.rpe === +p.rpe ? 'taki sam' : `${+w.rpe < +p.rpe ? 'niższy' : 'wyższy'} o ${Math.abs(w.rpe - p.rpe)}`}`); }
  return out.length ? { p, text: `Wobec podobnej sesji z ${dateText(walkDay(p))}: ${out.join(', ')}.` } : null;
}
