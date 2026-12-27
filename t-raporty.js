'use strict';
/* Asystent treningowy, raporty okresowe i raport kontekstowy dla Claude'a.
   Odpowiedzi powstają z obliczeń na zapisanych danych. Każde zdanie ma etykietę: fakt, obliczenie, obserwacja, hipoteza, rekomendacja albo brak danych. */
const TAGS = { fakt: 'Fakty', licz: 'Obliczenia', obs: 'Obserwacje', hip: 'Hipotezy', rek: 'Rekomendacje', brak: 'Czego brakuje' };
const say2 = () => { const p = Object.fromEntries(Object.keys(TAGS).map(k => [k, []])); return { p, add: (k, t) => { if (t) p[k].push(t); } }; };
const nameOf = id => nm(libById(id).name);
const listText = (l, n = 4) => { const t = l.slice(0, n), more = l.length - t.length; return `${t.length > 1 && !more ? `${t.slice(0, -1).join(', ')} i ${t[t.length - 1]}` : t.join(', ')}${more > 0 ? ` i ${more} więcej` : ''}`; };
const lastDays = n => ({ from: addDays(dayKey(), 1 - n), to: dayKey(), prev: { from: addDays(dayKey(), 1 - 2 * n), to: addDays(dayKey(), -n) } });
const vsText = (a, b, unit = '') => (a === b ? 'tyle samo co wcześniej' : `${a > b ? 'więcej' : 'mniej'} o ${pl(Math.abs(a - b))}${unit} niż wcześniej`);
const trends = r => Object.keys(historyMap()).map(id => ({ id, t: trendOf(id) })).filter(x => !r || historyOf(x.id).some(h => inRange(h.day, r)));
const noLogs = o => { if (logs.some(l => doneSets(l) > 0)) return false; o.add('brak', 'Nie ma jeszcze żadnego zapisanego treningu, więc nie mam czego analizować.'); return true; };
const recordText = x => `${nameOf(x.lib)}: ${setTextFull(x.x.e, x.s)} (${dateText(x.day)})`;
const planState = o => { const a = adherence(); if (!a) { o.add('brak', 'Nie masz aktywnego programu, dlatego nie ma planu, z którym można porównać treningi.'); return null; } return a; };

const TOPICS = {
  postep: ['Czy robię postępy?', /postep|progres|poprawi.*(sie|ogol)|efekt/, o => {
    if (noLogs(o)) return; const r = lastDays(56), t = trends(r), ok = t.filter(x => x.t.state !== 'few'), by = s => ok.filter(x => x.t.state === s), rec = allRecords().filter(x => inRange(x.day, r)), a = volumeIn(r), b = volumeIn(r.prev);
    o.add('fakt', `Zapisane treningi z ostatnich 8 tygodni: ${logsOf(r).length}. Rekordy w tym czasie: ${rec.length}.`);
    if (ok.length) o.add('licz', `Progres: ${by('up').length}, stabilnie: ${by('steady').length}, możliwa stagnacja: ${by('flat').length}, ostatnio niżej: ${by('down').length} z ${plural(ok.length, 'ocenianego ćwiczenia', 'ocenianych ćwiczeń', 'ocenianych ćwiczeń')}.`);
    if (b.sets) o.add('licz', `Serie robocze: ${a.sets}, czyli ${vsText(a.sets, b.sets)} w poprzednich 8 tygodniach.`.replace('wcześniej w', 'w'));
    if (by('up').length) o.add('obs', `Najwyraźniej idą do przodu: ${listText(by('up').map(x => nameOf(x.id)))}.`);
    if (by('flat').length) o.add('rek', `Zajrzyj do: ${listText(by('flat').map(x => nameOf(x.id)), 3)}. Tam warto zmienić bodziec.`);
    const few = t.length - ok.length; if (few) o.add('brak', `${plural(few, 'ćwiczenie ma', 'ćwiczenia mają', 'ćwiczeń ma')} mniej niż trzy porównywalne sesje, dlatego ich nie oceniam.`); if (!ok.length) o.add('brak', 'Do oceny postępu potrzebuję co najmniej trzech sesji tego samego ćwiczenia w tym samym wariancie.');
  }],
  lepsze: ['W których ćwiczeniach poprawiłam wyniki?', /poprawi|lepsz|rekord|najlepsz/, o => {
    if (noLogs(o)) return; const r = lastDays(90), rec = allRecords().filter(x => inRange(x.day, r)), ids = [...new Set(rec.map(x => x.lib))];
    if (!rec.length) { o.add('fakt', 'W ostatnich 90 dniach nie ma nowego rekordu.'); o.add('brak', 'Rekord liczę dopiero wtedy, gdy istnieje wcześniejszy wynik w tym samym wariancie.'); return; }
    ids.slice(0, 6).forEach(id => { const x = rec.find(q => q.lib === id), first = historyOf(id).find(h => h.v === x.v); o.add('fakt', `${recordText(x)}. Pierwszy zapisany wynik w tym wariancie: ${setTextFull(first.e, topSet(first))}.`); });
    if (ids.length > 6) o.add('licz', `Rekordy padły łącznie w ${plural(ids.length, 'ćwiczeniu', 'ćwiczeniach', 'ćwiczeniach')}.`); o.add('obs', 'Porównuję tylko ten sam wariant: ten sam sposób liczenia ciężaru, stron, gumy i tempa.');
  }],
  stoje: ['W których ćwiczeniach stoję w miejscu?', /stoje|stagnac|miejscu|bez zmian|utkn/, o => {
    if (noLogs(o)) return; const f = trends().filter(x => x.t.state === 'flat'), d = trends().filter(x => x.t.state === 'down');
    if (!f.length && !d.length) { o.add('licz', 'Żadne ćwiczenie nie spełnia warunku stagnacji: czterech kolejnych porównywalnych sesji i trzech tygodni bez lepszego wyniku.'); }
    f.slice(0, 5).forEach(x => { o.add('licz', `${nameOf(x.id)}: ${plural(x.t.since, 'sesja', 'sesje', 'sesji')} i ${plural(x.t.days, 'dzień', 'dni', 'dni')} bez lepszego wyniku niż ${setTextFull(x.t.bestAt.e, topSet(x.t.bestAt))}.`); const rc = recommend(x.id); if (rc.target || rc.pain) o.add('rek', `${nameOf(x.id)}. ${rc.title}.`); });
    if (d.length) o.add('obs', `Ostatnie dwie sesje były wyraźnie słabsze w: ${listText(d.map(x => nameOf(x.id)))}.`); if (f.length) o.add('hip', 'Przyczyną może być za mało serii, zbyt duży skok między hantlami, zmęczenie albo sen. Sam dziennik tego nie rozstrzygnie.');
    const few = trends().filter(x => x.t.state === 'few').length; if (few) o.add('brak', `${plural(few, 'ćwiczenie ma', 'ćwiczenia mają', 'ćwiczeń ma')} za mało porównywalnych sesji do oceny.`);
  }],
  partie: ['Które partie trenuję najrzadziej?', /parti|miesn|najrzadz|zaniedb/, o => {
    if (noLogs(o)) return; const r = lastDays(28), st = muscleStats(r), rows = Object.keys(st).map(m => ({ m, ...st[m] })).sort((a, b) => a.main + a.help / 2 - b.main - b.help / 2), low = rows.slice(0, 3), top = rows[rows.length - 1];
    if (!logsOf(r).length) { o.add('brak', 'W ostatnich 4 tygodniach nie ma treningów siłowych, dlatego nie porównuję partii.'); return; }
    low.forEach(x => o.add('licz', `${capital(MUSCLE_NAMES[x.m])}: ${plural(x.main, 'seria główna', 'serie główne', 'serii głównych')} i ${x.help} pomocniczych w 4 tygodnie.${x.last ? ` Ostatnia praca główna: ${dateText(x.last)}.` : ' W zapisach nie ma ani jednej serii głównej.'}`));
    o.add('obs', `Najwięcej pracy mają: ${MUSCLE_NAMES[top.m]} (${top.main} serii głównych).`); o.add('rek', `Jeśli chcesz to wyrównać, wybierz w generatorze obszar, w którym pracują: ${names(low.slice(0, 2).map(x => x.m))}.`); o.add('brak', 'Dziennik pokazuje ilość pracy, a nie stan regeneracji mięśni.');
  }],
  regularnosc: ['Jak wygląda moja regularność?', /regularn|czesto|systematy|przerw|ile (razy|trening)/, o => {
    if (noLogs(o)) return; const r = lastDays(56), a = regularity(r), b = regularity(r.prev), s = breakState();
    o.add('fakt', `W 8 tygodni: ${plural(a.n, 'trening', 'treningi', 'treningów')}, łącznie ${minutesText(a.minutes)}.`); o.add('licz', `To średnio ${pl(a.perWeek)} na tydzień. W poprzednich 8 tygodniach było ${pl(b.perWeek)}.`);
    if (a.median) o.add('licz', `Typowy odstęp między treningami to ${plural(Math.round(a.median), 'dzień', 'dni', 'dni')}, a najdłuższy w tym okresie ${plural(a.longest, 'dzień', 'dni', 'dni')}.`);
    if (s.kind === 'long' || s.kind === 'short') { o.add('fakt', `Od ostatniego zapisanego treningu minęło ${plural(s.gap, 'dzień', 'dni', 'dni')}.`); o.add('brak', `Brak zapisu nie oznacza braku ruchu.${s.moved ? ` W tym czasie są zapisane inne aktywności: ${s.moved}.` : ''}`); }
    else if (a.n >= 8 && a.longest <= 9) o.add('obs', 'Nie było przerwy dłuższej niż 9 dni, więc rytm jest równy.');
  }],
  kondycja: ['Jak zmieniła się moja kondycja?', /kondyc|biezni|bieg|marsz|spacer|tempo|tetno/, o => {
    const l = cardio(); if (l.length < 2) { o.add('brak', l.length ? 'Jest tylko jedna sesja marszu lub biegu, więc nie mam z czym jej porównać.' : 'Nie ma zapisanych marszów ani biegów.'); return; }
    const r = lastDays(28), a = l.filter(w => inRange(walkDay(w), r)), b = l.filter(w => inRange(walkDay(w), r.prev)); o.add('fakt', `Ostatnie 4 tygodnie: ${plural(a.length, 'sesja', 'sesje', 'sesji')}, ${minutesText(sum(a, w => +w.minutes))}${sum(a, w => +w.km || 0) ? `, ${pl(sum(a, w => +w.km || 0))} km` : ''}.`); if (b.length) o.add('licz', `W poprzednich 4 tygodniach: ${minutesText(sum(b, w => +w.minutes))}, czyli teraz ${vsText(sum(a, w => +w.minutes), sum(b, w => +w.minutes), ' min')}.`);
    const c = [...l].reverse().map(compareWalk).find(Boolean); if (c) o.add('obs', c.text); else o.add('brak', 'Nie ma dwóch podobnych sesji z dystansem, dlatego nie porównuję tempa.'); if (!l.some(w => +w.bpm)) o.add('brak', 'Nie ma zapisanego tętna. Bez niego nie sprawdzę, czy to samo tempo kosztuje mniej wysiłku.');
  }],
  pomijane: ['Które treningi najczęściej pomijam?', /pomija|opuszcz|nie robi|odpuszcz/, o => {
    if (noLogs(o)) return; const r = lastDays(90), g = regularity(r), use = planUse().sort((a, b) => (a.last < b.last ? -1 : 1)), a = adherence();
    if (g.skipped.length) o.add('licz', `Pominięte ćwiczenia w zapisanych treningach (90 dni): ${listText(g.skipped.map(([id, n]) => `${nameOf(id)} (${n}×)`), 5)}.`); else o.add('fakt', 'W zapisanych treningach z 90 dni nie ma pominiętych ćwiczeń.');
    const wait = use.filter(x => !x.last || daysBetween(x.last, dayKey()) > 30); if (wait.length) o.add('fakt', `Najdłużej czekają plany: ${listText(wait.map(x => `${x.p.name}${x.last ? ` (ostatnio ${dateText(x.last)})` : ' (bez zapisanego wykonania)'}`))}.`);
    if (a) { const miss = a.weeks.filter(w => !w.now && w.n < w.goal).length; o.add('licz', `Tygodnie programu poniżej celu: ${miss} z ${a.weeks.filter(w => !w.now).length} ostatnich zakończonych.`); } o.add('brak', 'Aplikacja nie zna dat, na które planowałaś treningi. Wie tylko, co zostało zapisane.');
  }],
  plan: ['Czy realizuję swój plan?', /plan|program|realiz|zaloz/, o => {
    const a = planState(o); if (!a) return; o.add('fakt', `Program ${program().name}, tydzień ${season.week} z ${program().weeks.length}. W tym tygodniu: ${weekLogs().length} z ${weekInfo().goal}.`); if (a.p !== null) o.add('licz', `Zrealizowane treningi: ${a.p}% planu.`); else o.add('brak', 'Pierwszy tydzień jeszcze trwa, więc na ocenę całości jest za wcześnie.');
    o.add('licz', `Marsz i bieżnia w tym tygodniu: ${moveMinutes()} z ${moveGoal()} minut.`); if (season.repeat) o.add('obs', 'Bieżący tydzień programu się powtarza, bo poprzedni nie miał pełnej liczby treningów.'); if (a.p !== null && a.p < 60) o.add('rek', 'Zmniejsz liczbę treningów w planie do takiej, którą zrobisz także w słabszym tygodniu.');
  }],
  sprzet: ['Jak wykorzystuję dostępny sprzęt?', /sprzet|hantl|gum|ciezar/, o => {
    if (noLogs(o)) return; const r = lastDays(56), c = {}, kg = {}; logsOf(r).forEach(l => array(l.ex).forEach(e => array(e.sets).filter(isWork).forEach(s => { const m = cfgOf(e).mode, k = m === 'per_item' && !(+s.kg) ? 'none' : m; c[k] = (c[k] || 0) + 1; if (k === 'per_item') kg[+s.kg] = (kg[+s.kg] || 0) + 1; }))); const all = Object.values(c).reduce((a, b) => a + b, 0);
    if (!all) { o.add('brak', 'W ostatnich 8 tygodniach nie ma serii roboczych.'); return; } o.add('licz', `Serie z 8 tygodni: ${Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${KIND[k]} ${Math.round(n / all * 100)}%`).join(', ')}.`);
    if (Object.keys(kg).length) o.add('licz', `Używane ciężary jednego hantla: ${Object.entries(kg).sort((a, b) => a[0] - b[0]).map(([k, n]) => `${pl(+k, 2)} kg (${n} serii)`).join(', ')}.`); const idle = weightList().filter(k => !kg[k] && !kg[k * 2]); if (idle.length) o.add('fakt', `Bez użycia zostały hantle: ${idle.map(k => `${pl(k, 2)} kg`).join(', ')}.`);
    const max = Math.max(...weightList()), cap = trends(r).filter(x => { const h = historyOf(x.id).pop(); return h && h.sets.length && loadKg(h.e, topSet(h)) >= max && measureOf(h.e, topSet(h)) >= 12; }); if (cap.length) { o.add('obs', `Na najcięższym hantlu masz już co najmniej 12 powtórzeń w: ${listText(cap.map(x => nameOf(x.id)))}.`); o.add('rek', 'Tu trudność zwiększą wolniejsze opuszczanie, wersja na jedną stronę albo kolejna seria. Zakup nie jest konieczny.'); }
  }],
  objetosc: ['Jak zmieniła się moja objętość treningowa?', /objetos|tonaz|serii|ile serii/, o => {
    if (noLogs(o)) return; const r = lastDays(28), a = volumeIn(r), b = volumeIn(r.prev); o.add('licz', `Serie robocze w 4 tygodnie: ${a.sets}. Wcześniej: ${b.sets}.`); o.add('licz', `Powtórzenia: ${pl(a.reps, 0)}. Wcześniej: ${pl(b.reps, 0)}.`); if (a.kgSets || b.kgSets) o.add('licz', `Objętość serii z hantlami: ${pl(a.kg, 0)} kg. Wcześniej: ${pl(b.kg, 0)} kg.`);
    const p = Object.entries(a.parts).filter(([, x]) => x.sets).sort((x, y) => y[1].sets - x[1].sets); if (p.length) o.add('licz', `Podział serii: ${p.map(([k, x]) => `${k.toLowerCase()} ${x.sets}`).join(', ')}.`); if (a.other) o.add('brak', `${plural(a.other, 'seria nie ma', 'serie nie mają', 'serii nie ma')} objętości w kilogramach, bo to gumy, masa ciała lub czas. Nie doliczam ich do kilogramów.`);
  }],
  miesiac: ['Jak wyglądał ostatni miesiąc?', /miesiac|ostatnio|podsum/, o => { const m = monthStep(monthKey(dayKey()), +dayKey().slice(8) < 15 ? -1 : 0), r = reportRange('miesiac', m); buildReport('miesiac', r, o); }],
  mocne: ['Jakie są moje najmocniejsze i najsłabsze obszary?', /mocn|slab|silne strony|obszar/, o => {
    if (noLogs(o)) return; const parts = Object.fromEntries(Object.keys(PARTS).map(k => [k, []])), ok = trends(lastDays(90)).filter(x => x.t.state !== 'few'); ok.forEach(x => { const k = Object.keys(PARTS).find(p => PARTS[p].includes(libById(x.id).main[0])); if (k) parts[k].push(x); });
    const rows = Object.entries(parts).filter(([, l]) => l.length >= 2).map(([k, l]) => ({ k, l, up: l.filter(x => x.t.state === 'up').length / l.length })); if (rows.length < 2) { o.add('brak', 'Potrzebuję co najmniej dwóch ocenianych ćwiczeń w dwóch różnych partiach, aby je porównać.'); return; }
    rows.sort((a, b) => b.up - a.up); rows.forEach(x => o.add('licz', `${x.k}: progres w ${x.l.filter(q => q.t.state === 'up').length} z ${plural(x.l.length, 'ocenianego ćwiczenia', 'ocenianych ćwiczeń', 'ocenianych ćwiczeń')}.`)); if (rows[0].up > rows[rows.length - 1].up) o.add('obs', `Najlepiej idzie: ${rows[0].k.toLowerCase()}, a najwolniej: ${rows[rows.length - 1].k.toLowerCase()}.`); o.add('brak', 'Porównuję tempo postępu, a nie siłę różnych partii. Kilogramy z przysiadu i z wyciskania nie są porównywalne.');
  }],
  cykl: ['Co warto zmienić w kolejnym cyklu?', /cykl|kolejn|zmienic|nastepn|dalej/, o => {
    if (noLogs(o)) return; const r = lastDays(84), a = adherence(), b = balance(r), f = trends(r).filter(x => x.t.state === 'flat'), low = b ? Object.keys(b.state).filter(m => b.state[m] === 'high') : [], g = regularity(r), rir = [...logsOf(r)].flatMap(l => array(l.ex).flatMap(e => array(e.sets).filter(isWork).map(rirOf))).filter(x => x !== null);
    o.add('fakt', `Podstawą jest ${plural(g.n, 'trening', 'treningi', 'treningów')} z ostatnich 12 tygodni.`); if (low.length) o.add('rek', `Dodaj pracy na: ${names(low)}. Teraz te partie mają mniej niż połowę celu dla Twojego poziomu.`); if (f.length) o.add('rek', `Wymień lub zmień tempo w: ${listText(f.map(x => nameOf(x.id)), 3)}.`);
    if (a && a.p !== null) o.add('rek', a.p >= 85 ? 'Realizujesz niemal cały plan, więc możesz dołożyć jedną serię w najważniejszych ćwiczeniach.' : a.p < 60 ? 'Zaplanuj mniej treningów, ale takich, które na pewno zrobisz.' : 'Zostaw tę samą liczbę treningów i popracuj nad regularnością.'); if (g.skipped[0] && g.skipped[0][1] >= 3) o.add('rek', `Zastąp ćwiczenie, które często pomijasz: ${nameOf(g.skipped[0][0])}.`);
    if (rir.length >= 10) o.add('licz', `Średni zapas w ocenionych seriach to ${pl(mean(rir))} powtórzenia.`); else o.add('brak', 'Jest za mało ocen zapasu w seriach, aby ocenić, czy trenujesz za lekko, czy za ciężko.'); if (!low.length && !f.length) o.add('obs', 'Nie widzę ani wyraźnie zaniedbanej partii, ani stagnacji. Nie ma powodu zmieniać wszystkiego naraz.');
  }],
  symetria: ['Czy lewa i prawa strona są równe?', /lew|praw|symetr|stron/, o => {
    const l = Object.keys(historyMap()).map(id => ({ id, s: sidesOf(id) })).filter(x => x.s); if (!l.length) { o.add('brak', 'Nie ma serii zapisanych osobno dla lewej i prawej strony. Włączysz to w trakcie treningu, w oknie serii.'); return; }
    l.slice(0, 5).forEach(({ id, s }) => o.add('licz', `${nameOf(id)}: lewa ${pl(s.l)}, prawa ${pl(s.r)}, różnica ${pl(s.diff, 0)}% (serii: ${s.n}).`)); if (l.some(x => x.s.n >= 6 && x.s.diff >= 15)) o.add('rek', 'Zaczynaj serię od słabszej strony i zrób na mocniejszej tyle samo.'); o.add('brak', 'Różnica wyników nie jest rozpoznaniem. Jeśli towarzyszy jej ból, zapytaj fizjoterapeutę.');
  }],
  sen: ['Jak sen i energia łączą się z treningami?', /sen|spie|energi|regener|samopocz|zakwas/, o => {
    const p = recoveryPairs(lastDays(180)); p.filter(x => x.rho !== null).forEach(x => o.add('licz', `${capital(x.name)} i wysiłek: korelacja ${pl(x.rho, 2)} z ${plural(x.n, 'treningu', 'treningów', 'treningów')}.`)); p.filter(x => x.rho !== null && Math.abs(x.rho) >= 0.4).forEach(x => o.add('obs', `W Twoich wpisach ${x.more} łączy się z ${x.rho < 0 ? 'niższym' : 'wyższym'} odczuwanym wysiłkiem. To zależność, a nie dowód przyczyny.`));
    const few = p.filter(x => x.rho === null); if (few.length) o.add('brak', `Za mało par danych (potrzeba ${MIN_PAIRS}): ${few.map(x => `${x.name} (${x.n})`).join(', ')}. Wiarygodna interpretacja nie jest jeszcze możliwa.`);
  }]
};
// Rozpoznanie pytania po słowach kluczowych; najpierw nazwa ćwiczenia, potem temat
function findExercise(text) {
  const t = ` ${normName(text)} `, words0 = t.trim().split(' '), stem = w => (w.length <= 5 ? w : w.slice(0, w.length - 2)), hist = historyMap(), pool = Object.entries(library().byName).filter(([n]) => n.length > 3); let best = null;
  pool.forEach(([n, id]) => { const words = n.split(' ').filter(w => w.length > 3), hit = words.filter(w => words0.some(x => x.startsWith(stem(w)))).length, s = t.includes(` ${n} `) ? 10 + n.length / 10 : words.length && hit === words.length ? 5 + words.length : 0; if (s) { const v = s + (hist[id] ? 2 : 0); if (!best || v > best.v) best = { id, v }; } }); return best && best.id;
}
function answer(text) {
  const t = normName(text), o = say2(), id = findExercise(text);
  if (id) { exerciseAnswer(id, o); return { title: nameOf(id), o: o.p, ex: id }; }
  const hit = Object.entries(TOPICS).map(([k, [, re]]) => ({ k, n: (t.match(new RegExp(re.source, 'g')) || []).length })).filter(x => x.n).sort((a, b) => b.n - a.n)[0];
  if (!hit) return { title: 'Tego nie umiem policzyć w telefonie', o: null, miss: true }; TOPICS[hit.k][2](o); return { title: TOPICS[hit.k][0], o: o.p, topic: hit.k };
}
function exerciseAnswer(id, o) {
  const h = historyOf(id), l = h[h.length - 1]; if (!l) { o.add('brak', 'To ćwiczenie nie ma jeszcze zapisanych serii.'); return; } const t = trendOf(id), r = recommend(id), rec = recordLog(id).pop();
  o.add('fakt', `Ostatnio ${dateText(l.day)}: ${l.sets.length ? setsLine(l) : 'tylko serie w innym wariancie'}. Zapisanych wykonań: ${h.length}.`); if (rec) o.add('fakt', `Najnowszy rekord: ${setTextFull(rec.x.e, rec.s)} (${dateText(rec.day)}).`); if (t.state === 'few') o.add('brak', `Porównywalnych sesji w tym wariancie: ${t.n}. Do oceny trendu potrzeba trzech.`); else o.add('licz', `Trend z ${t.n} porównywalnych sesji: ${TREND[t.state][0].toLowerCase()}.`); o.add('rek', `${r.title}. ${r.text}`); r.missing.forEach(m => o.add('brak', m));
}
const partsHTML = p => Object.entries(TAGS).filter(([k]) => p[k].length).map(([k, t]) => `<section class="ans ${k}"><h3>${t}</h3><ul>${p[k].map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('');
const QUIPS = ['Koksik sprawdził liczby dwa razy. Potem zasnął na kalkulatorze.', 'Dane nie kłamią. Kanapa czasem tak.', 'To była analiza. Głaskanie po głowie jest osobną usługą.', 'Wykres nie ocenia. Ja też nie, bo jem.', 'Liczby są Twoje, sarkazm mój.'];
let askText = '', askOut = null;
function askPage() {
  return `<h1>Zapytaj trenera</h1><p class="soft">Odpowiadam na podstawie Twoich zapisów. Obliczenia powstają w telefonie, bez internetu.</p>
    <form class="askform" data-form="ask"><input id="askq" type="text" value="${esc(askText)}" autocomplete="off" enterkeyhint="search" placeholder="Np. jak mi idzie plank?" aria-label="Pytanie do trenera"><button class="btn" type="submit" data-a="askgo">Pytaj</button></form>
    ${askOut ? `<div id="answer"><h2 class="gap">${esc(askOut.title)}</h2>${askOut.miss ? '<p class="soft">Rozpoznaję pytania o postępy, ćwiczenia, partie, regularność, kondycję, plan, sprzęt, objętość i sen. Szersze pytanie możesz zadać Claude’owi razem z raportem danych.</p><button class="btn line foot" data-a="ctx">Przygotuj raport dla Claude’a</button>' : `${partsHTML(askOut.o)}${settings.jokes ? `<p class="mute quip">${QUIPS[(askOut.title.length + new Date().getDate()) % QUIPS.length]}</p>` : ''}${askOut.ex ? `<button class="btn line foot" data-a="exopen" data-v="${esc(askOut.ex)}">Otwórz historię ćwiczenia</button>` : ''}`}</div>` : ''}
    <h2 class="gap">Częste pytania</h2><div class="asklist">${Object.entries(TOPICS).map(([k, [t]]) => `<button class="askq" data-a="asktopic" data-v="${k}">${t}</button>`).join('')}</div>
    <h2 class="gap">Głębsza rozmowa z Claude’em</h2><p class="soft" style="margin-bottom:12px">Aplikacja nie łączy się sama z modelem AI. Może przygotować tekst z Twoimi danymi, który wkleisz do rozmowy. Sama decydujesz, co się w nim znajdzie.</p><button class="btn line" data-a="ctx">Przygotuj raport dla Claude’a</button>`;
}

// ---------- Raporty ----------
const REPORTS = { tydzien: 'Tydzień', miesiac: 'Miesiąc', cykl: 'Program', rok: 'Rok' };
let rep = { kind: 'tydzien', at: '' };
function reportList(kind) {
  const first = firstDay(), today = dayKey(), out = [];
  if (kind === 'tydzien') for (let k = mondayOf(today); k >= mondayOf(first) && out.length < 60; k = addDays(k, -7)) out.push([k, `${shortDate(k)}–${shortDate(addDays(k, 6))}${k === mondayOf(today) ? ' (trwa)' : ''}`]);
  if (kind === 'miesiac') for (let m = monthKey(today); m >= monthKey(first) && out.length < 60; m = monthStep(m, -1)) out.push([m, `${capital(monthName(m))}${m === monthKey(today) ? ' (trwa)' : ''}`]);
  if (kind === 'rok') for (let y = +today.slice(0, 4); y >= +first.slice(0, 4) && out.length < 30; y--) out.push([String(y), `${y}${y === +today.slice(0, 4) ? ' (trwa)' : ''}`]);
  if (kind === 'cykl') { if (seasonOn()) out.push(['teraz', `${program().name} (trwa)`]); seasons.forEach((s, i) => out.push([String(i), `${programOf(s).name}, ${shortDate(s.start)}–${shortDate(s.end)}`])); }
  return out;
}
function reportRange(kind, at) {
  const today = dayKey(), end = k => (k > today ? today : k);
  if (kind === 'tydzien') return { from: at, to: end(addDays(at, 6)), now: addDays(at, 6) >= today, prev: { from: addDays(at, -7), to: addDays(at, -1) }, title: `Tydzień ${shortDate(at)}–${shortDate(addDays(at, 6))}`, kind };
  if (kind === 'miesiac') return { from: `${at}-01`, to: end(monthLast(at)), now: monthLast(at) >= today, prev: { from: `${monthStep(at, -1)}-01`, to: monthLast(monthStep(at, -1)) }, title: capital(monthName(at)), kind };
  if (kind === 'rok') return { from: `${at}-01-01`, to: end(`${at}-12-31`), now: `${at}-12-31` >= today, prev: { from: `${at - 1}-01-01`, to: `${at - 1}-12-31` }, title: `Rok ${at}`, kind };
  const s = at === 'teraz' ? { ...season, end: today } : seasons[+at], days = daysBetween(s.start, s.end); return { from: s.start, to: s.end, now: at === 'teraz', prev: { from: addDays(s.start, -days - 1), to: addDays(s.start, -1) }, title: programOf(s).name, kind, season: s };
}
function buildReport(kind, r, o) {
  const list = logsOf(r), act = walks.filter(w => inRange(walkDay(w), r)), old = logsOf(r.prev), v = volumeIn(r), pv = volumeIn(r.prev), g = regularity(r), rec = allRecords().filter(x => inRange(x.day, r)), minutes = g.minutes + sum(act, w => +w.minutes || 0), st = muscleStats(r), parts = Object.keys(st).filter(m => st[m].main).sort((a, b) => st[b].main - st[a].main);
  if (!list.length && !act.length) { o.add('brak', 'W tym okresie nie ma zapisanych aktywności. To nie znaczy, że nie było ruchu.'); return; }
  o.add('fakt', `Treningi siłowe: ${list.length}. Inne aktywności: ${act.length}. Łączny czas: ${minutesText(minutes)}.`); if (kind === 'tydzien' && list.length) o.add('fakt', `Wykonane treningi: ${listText([...list].reverse().map(l => `${l.name} (${shortDate(logDay(l))})`), 8)}.`);
  if (parts.length) o.add('fakt', `Partie z największą liczbą serii: ${listText(parts.slice(0, 4).map(m => `${MUSCLE_NAMES[m]} (${st[m].main})`))}.`); if (rec.length) o.add('fakt', `Rekordy (${rec.length}): ${listText(rec.map(recordText), kind === 'tydzien' ? 3 : 5)}.`); else if (list.length) o.add('fakt', 'W tym okresie nie padł nowy rekord.');
  if (old.length && !(r.now && kind !== 'cykl')) { o.add('licz', `Treningi: ${list.length} wobec ${old.length} w poprzednim okresie. Serie robocze: ${v.sets} wobec ${pv.sets}.`); } else if (v.sets) o.add('licz', `Serie robocze: ${v.sets}, powtórzenia: ${pl(v.reps, 0)}.${r.now ? ' Okres jeszcze trwa, dlatego nie porównuję go z poprzednim.' : ''}`);
  if (v.kgSets) o.add('licz', `Objętość serii z hantlami: ${pl(v.kg, 0)} kg.${v.other ? ` Pozostałe serie (${v.other}) nie mają objętości w kilogramach.` : ''}`); if (kind !== 'tydzien' && g.avgMin) o.add('licz', `Średni czas treningu: ${minutesText(Math.round(g.avgMin))}. Najdłuższa przerwa między treningami: ${plural(g.longest, 'dzień', 'dni', 'dni')}.`);
  const km = sum(act, w => +w.km || 0); if (km) o.add('licz', `Dystans: ${pl(km)} km w ${plural(act.filter(w => +w.km).length, 'sesji', 'sesjach', 'sesjach')} z zapisanym dystansem.`); if (kind !== 'tydzien') { const c = act.map(compareWalk).filter(Boolean).pop(); if (c) o.add('obs', c.text); }
  const t = trends(r), flat = t.filter(x => x.t.state === 'flat'), up = t.filter(x => x.t.state === 'up'); if (r.now || kind === 'cykl') { if (up.length) o.add('obs', `Progres widać w: ${listText(up.map(x => nameOf(x.id)))}.`); if (flat.length) o.add('obs', `Możliwa stagnacja: ${listText(flat.map(x => nameOf(x.id)))}.`); }
  if (g.partial) o.add('obs', `Niepełnych treningów: ${g.partial}.${g.skipped.length ? ` Najczęściej pomijane: ${listText(g.skipped.map(([id]) => nameOf(id)), 3)}.` : ''}`);
  if (kind === 'cykl') cycleReport(r, o, list); if (kind === 'rok') { const c = {}; list.forEach(l => array(l.ex).forEach(e => { if (array(e.sets).some(isWork)) c[libId(e)] = (c[libId(e)] || 0) + 1; })); const top = Object.entries(c).sort((a, b) => b[1] - a[1]); if (top.length) o.add('fakt', `Najczęstsze ćwiczenia: ${listText(top.map(([id, n]) => `${nameOf(id)} (${n}×)`), 5)}.`); const m = {}; list.forEach(l => { const k = monthKey(logDay(l)); m[k] = (m[k] || 0) + 1; }); const best = Object.entries(m).sort((a, b) => b[1] - a[1])[0]; if (best) o.add('obs', `Najwięcej treningów: ${monthName(best[0])} (${best[1]}).`); }
  if (kind !== 'tydzien' || r.now) goalsAll().forEach(x => o.add('fakt', `Cel „${x.title}”: ${x.p === null ? 'brak danych' : `${x.p}%`}${x.p === 100 ? ', osiągnięty' : ''}.`));
  if (kind === 'tydzien' && r.now && seasonOn()) o.add('licz', `Założenia tygodnia: ${weekLogs().length} z ${weekInfo().goal} treningów i ${moveMinutes()} z ${moveGoal()} minut marszu (tydzień programu od ${shortDate(season.weekStart)}).`);
  if (r.now || r.to >= addDays(dayKey(), -7)) nextSteps(o, kind); const eff = list.filter(l => effortGiven(l)).length; if (list.length >= 3 && eff < list.length / 2) o.add('brak', `Ocenę wysiłku ma ${plural(eff, 'trening', 'treningi', 'treningów')} z ${list.length}, dlatego nie wyciągam wniosków o obciążeniu.`);
}
function nextSteps(o, kind) {
  const b = balance({ from: addDays(dayKey(), -27), to: dayKey() }), low = b ? Object.keys(b.state).filter(m => b.state[m] === 'high') : [], s = breakState(); if (s.kind === 'long') { o.add('rek', 'Zacznij od treningu sprawdzającego, a dopiero potem wróć do progresji.'); return; }
  if (seasonOn() && kind !== 'rok') o.add('rek', `Następny w programie: ${nextWorkout().name}.`); if (low.length) o.add('rek', `Dołóż jedną lub dwie serie na: ${names(low.slice(0, 2))}.`); if (proposals.length) o.add('rek', `Czeka ${plural(proposals.length, 'propozycja', 'propozycje', 'propozycji')} zmian w planie. Możesz je przejrzeć na ekranie Dziś.`);
}
function cycleReport(r, o, list) {
  const s = r.season, p = programOf(s), rows = Object.keys(historyMap()).map(id => { const h = historyOf(id).filter(x => inRange(x.day, r) && x.sets.length), by = {}; h.forEach(x => (by[x.v] ??= []).push(x)); const l = Object.values(by).sort((a, b) => b.length - a.length)[0]; return l && l.length > 1 ? { id, a: l[0], b: l[l.length - 1] } : null; }).filter(Boolean);
  rows.slice(0, 8).forEach(x => o.add('licz', `${nameOf(x.id)}: ${setTextFull(x.a.e, topSet(x.a))} na początku, ${setTextFull(x.b.e, topSet(x.b))} na końcu.`)); if (!rows.length) o.add('brak', 'Żadne ćwiczenie nie ma dwóch porównywalnych sesji w tym cyklu.'); const planned = sum(p.weeks.slice(0, s.week), w => w.goal); o.add('fakt', `Doszłaś do tygodnia ${s.week} z ${p.weeks.length}. Zaplanowane treningi do tego momentu: ${planned}, zapisane: ${list.filter(l => !l.extra).length}.`);
  const e = [...list].reverse().filter(l => effortGiven(l)).map(l => +l.effort), n = Math.floor(e.length / 2); if (n >= 3) o.add('licz', `Średni wysiłek: ${pl(mean(e.slice(0, n)))} w pierwszej połowie i ${pl(mean(e.slice(-n)))} w drugiej.`); else o.add('brak', 'Jest za mało ocen wysiłku, aby porównać początek i koniec cyklu.');
}
const reportData = () => { const l = reportList(rep.kind); if (!l.length) return null; if (!l.some(([k]) => k === rep.at)) rep.at = l[0][0]; const r = reportRange(rep.kind, rep.at), o = say2(); buildReport(rep.kind, r, o); return { l, r, o: o.p }; };
const REP_TITLES = { tydzien: 'Raport tygodnia', miesiac: 'Raport miesiąca', cykl: 'Raport programu', rok: 'Raport roku' };
function reportPage() {
  const d = reportData(); return `<h1>Raporty</h1><div class="tabs" role="group" aria-label="Rodzaj raportu">${Object.entries(REPORTS).map(([k, t]) => `<button data-a="repkind" data-v="${k}" aria-pressed="${rep.kind === k}">${t}</button>`).join('')}</div>
    ${d ? `<div class="monthpick one"><select data-change="rep" aria-label="Okres raportu">${d.l.map(([k, t]) => `<option value="${esc(k)}" ${k === rep.at ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div><h2 class="gap">${esc(d.r.title)}${d.r.now ? ', w trakcie' : ''}</h2>${partsHTML(d.o)}<button class="btn line foot" data-a="repshare">Udostępnij jako tekst</button>` : '<p class="soft">Nie masz jeszcze programu, z którego można zrobić raport.</p>'}`;
}
const partsText = p => Object.entries(TAGS).filter(([k]) => p[k].length).map(([k, t]) => `${t.toUpperCase()}\n${p[k].map(x => `- ${x}`).join('\n')}`).join('\n\n');

// ---------- Raport kontekstowy ----------
const CTX = { treningi: ['Treningi z 8 tygodni', true], cwiczenia: ['Historia i trendy ćwiczeń', true], kondycja: ['Bieżnia i spacery', true], cele: ['Cele i program', true], samopoczucie: ['Sen, energia, nastrój i zakwasy', false], pomiary: ['Waga i obwód talii', false], notatki: ['Notatki z treningów', false] };
let ctxOn = null;
function contextText(on, question = '') {
  const out = ['# Dane z mojej aplikacji treningowej', '', `Data raportu: ${dayKey()}. Liczby policzyła aplikacja, więc nie przeliczaj ich od nowa.`, 'Odróżniaj fakty, obliczenia, obserwacje, hipotezy i rekomendacje. Brak danych nie oznacza zera. Nie diagnozuj. Jeśli zgłaszam ból, nie proponuj zwiększania obciążenia. Zmiany w planie tylko proponuj.', '', `Sprzęt: hantle ${weightList().map(k => `${pl(k, 2)} kg`).join(', ')}; ${GEAR_LIST.filter(([k]) => k !== 'hantle' && ownGear()[k]).map(([, t]) => t.toLowerCase()).join(', ')}, mata.`, `Poziom w aplikacji: ${LEVELS[lvl()].name}.`], r = lastDays(56), sec = (t, l) => { if (l.length) out.push('', `## ${t}`, ...l); };
  if (question) out.push('', `Moje pytanie: ${question}`);
  if (on.cele) sec('Program i cele', [...(seasonOn() ? [`- Program: ${program().name}, tydzień ${season.week} z ${program().weeks.length}, w tym tygodniu ${weekLogs().length} z ${weekInfo().goal} treningów.`] : ['- Brak aktywnego programu.']), ...goalsAll().map(g => `- Cel: ${g.title}. Postęp: ${g.p === null ? 'brak danych' : `${g.p}%`}${g.deadline ? `, termin ${g.deadline}` : ''}.`)]);
  if (on.treningi) sec('Treningi z ostatnich 8 tygodni', logsOf(r).map(l => { const v = logVolume(l); return `- ${logDay(l)} ${l.name}: ${+l.minutes || '?'} min, ${doneSets(l)} serii roboczych${v ? `, ${pl(v, 0)} kg objętości` : ''}${effortGiven(l) ? `, wysiłek ${l.effort}/10` : ''}${on.notatki && l.notes ? `. Notatka: ${l.notes}` : ''}`; }));
  if (on.cwiczenia) sec('Ćwiczenia (porównywane tylko w tym samym wariancie)', trends(r).map(({ id, t }) => { const h = historyOf(id).filter(x => x.v === t.v && x.sets.length).slice(-4), rc = recommend(id); return `- ${nameOf(id)} [${variantText(t.v)}], ${TREND[t.state][0].toLowerCase()}, sesji: ${t.n}. ${h.map(x => `${x.day}: ${setsLine(x)}${rirOfRun(x) !== null ? ` (zapas ${pl(rirOfRun(x))})` : ''}`).join('; ')}. Propozycja aplikacji: ${rc.title}.`; }));
  if (on.kondycja) sec('Marsz i bieżnia', cardio().filter(w => inRange(walkDay(w), r)).map(w => `- ${walkDay(w)} ${walkTitle(w)}: ${w.minutes} min${+w.km ? `, ${pl(w.km, 2)} km` : ''}${+w.incline ? `, nachylenie ${pl(w.incline)}%` : ''}${+w.bpm ? `, tętno ${w.bpm}` : ''}${+w.rpe ? `, wysiłek ${w.rpe}/10` : ''}`));
  if (on.samopoczucie) sec('Samopoczucie z 28 dni (skala 1–5)', Object.entries(health.checkins).filter(([d]) => inDays(d, 28)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([d, c]) => `- ${d}: ${[c.sleep && `sen ${pl(c.sleep)} h`, c.energy && `energia ${c.energy}`, c.mood && `nastrój ${c.mood}`, c.sore && `zakwasy ${c.sore}`].filter(Boolean).join(', ')}`));
  if (on.pomiary) sec('Pomiary', [...measures].sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-8).map(m => `- ${m.date}: ${[+m.kg && `${pl(m.kg)} kg`, +m.waist && `talia ${pl(m.waist)} cm`].filter(Boolean).join(', ')}`));
  return out.join('\n');
}
function ctxSheet() {
  ctxOn ??= Object.fromEntries(Object.entries(CTX).map(([k, [, on]]) => [k, on])); const top = sheet.open ? sheet.scrollTop : 0, text = contextText(ctxOn, askOut && askOut.miss ? askText : '');
  openSheet(`<h2>Raport dla Claude’a</h2><p class="soft">Zaznacz, co ma się znaleźć w tekście. Potem skopiuj go i wklej do rozmowy z Claude’em. Nic nie wychodzi z telefonu, dopóki sama tego nie wkleisz.</p>${Object.entries(CTX).map(([k, [t]]) => `<button class="toggle" role="switch" aria-checked="${!!ctxOn[k]}" data-a="ctxset" data-v="${k}"><span>${t}</span><i></i></button>`).join('')}<p class="mute">Wyniki badań, leki, cykl, objawy i zdjęcia nigdy nie trafiają do tego raportu.</p><details><summary>Podgląd tekstu</summary><pre class="report" id="ctxtext">${esc(text)}</pre></details><button class="btn" data-a="ctxcopy">Skopiuj tekst</button><button class="btn line" data-a="ctxshare">Udostępnij jako plik</button><p class="err" id="ctxerr" hidden></p>${closeBtn}`); sheet.scrollTop = top;
}
const ASK_ACTIONS = {
  ask: () => { go('ask'); }, asktopic: v => { const o = say2(); TOPICS[v][2](o); askText = ''; askOut = { title: TOPICS[v][0], o: o.p, topic: v }; render(); scrollToAnswer(); }, askgo: () => { askText = val('#askq').slice(0, 200); if (!askText) return; askOut = answer(askText); render(); scrollToAnswer(); },
  reports: v => { if (v) rep = { kind: v, at: '' }; go('report'); }, repkind: v => { rep = { kind: v, at: '' }; render(true); }, repshare: () => { const d = reportData(), text = `${REP_TITLES[rep.kind]}: ${d.r.title}\n\n${partsText(d.o)}`; if (navigator.share) navigator.share({ text }).catch(() => {}); else copyText(text).then(ok => message(ok ? 'Skopiowane' : 'Nie udało się skopiować', ok ? 'Tekst raportu jest w schowku.' : 'Zaznacz tekst na ekranie i skopiuj go ręcznie.')); },
  ctx: () => ctxSheet(), ctxset: v => { ctxOn[v] = !ctxOn[v]; ctxSheet(); }, ctxcopy: async () => { const ok = await copyText(contextText(ctxOn, askOut && askOut.miss ? askText : '')); if (ok) message('Skopiowane', 'Otwórz rozmowę z Claude’em i wklej tekst. Na końcu dopisz swoje pytanie.'); else showErr('#ctxerr', 'Telefon nie pozwolił skopiować tekstu. Rozwiń podgląd i skopiuj go ręcznie.'); }, ctxshare: () => giveFile(`raport-treningowy-${dayKey()}.md`, contextText(ctxOn, askOut && askOut.miss ? askText : ''), 'text/markdown')
};
const scrollToAnswer = () => { const a = document.querySelector('#answer'); if (a) a.scrollIntoView({ block: 'start' }); };
async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }
