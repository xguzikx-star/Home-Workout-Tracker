'use strict';
/* Ekrany i działanie aplikacji. Dane i obliczenia: k-dane.js, rysunki: k-rysunki.js, wykresy: k-analiza.js. */
const app = document.querySelector('#app'), sheet = document.querySelector('#sheet');
const PREVIEW = !!document.body.dataset.preview;
let histN = 8, tab = 'home', view = null, feel = 1, tick = null, stopwatch = null, wake = null, audio = null, editing = null, walk = store.get('hwt2-walk', null), today0 = dayKey();
const pips = (n, goal) => `<span class="pips" aria-hidden="true">${Array.from({ length: goal }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const nav = () => `<nav aria-label="Główne menu"><div>${[['home', 'Dziś'], ['plan', 'Trening'], ['habits', 'Nawyki'], ['health', 'Zdrowie'], ['stats', 'Analiza']].map(([id, t]) => `<button data-a="tab" data-v="${id}" ${tab === id ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</div></nav>`;
const seasonOn = () => !!season && season.start <= dayKey();
const numberIn = id => { const el = document.querySelector(id); return el ? +el.value.trim().replace(/\s/g, '').replace(',', '.') || 0 : 0; };
const field = (id, label, value = '', mode = 'decimal') => `<label>${label}<input id="${id}" type="text" inputmode="${mode}" autocomplete="off" value="${esc(typeof value === 'number' && value % 1 ? String(value).replace('.', ',') : value || '')}"></label>`;
const saveLogs = () => store.set('hwt-v2-logs', logs), saveWalks = () => store.set('hwt-treadmill', walks);

function render(keep) {
  rollWeek();
  clearInterval(tick); tick = null; stopStopwatch();
  const opened = keep ? [...app.querySelectorAll('details')].map((d, i) => (d.open ? i : -1)).filter(i => i >= 0) : [];
  const y = window.scrollY, screens = { warm: () => guided(WARM), cool: () => guided(COOL), work, rest, finish };
  if (screens[view] && draft) screens[view]();
  else if (view === 'walk' && walk) walkScreen();
  else if (view === 'tm' && tmRun) tmScreen();
  else if (view === 'edit' && editing) editPage();
  else { view = null; app.innerHTML = { home, plan: planPage, stats: analysisPage, more: morePage, habits: habitsPage, health: healthPage }[tab]() + (tmBar() || miniBar()) + nav(); miniTick(); tmTick(); if (tab === 'health' && healthTabId === 'body') drawPhotos(); }
  opened.forEach(i => { const d = app.querySelectorAll('details')[i]; if (d) d.open = true; }); // lista zostaje rozwinięta po zmianie
  window.scrollTo(0, keep ? y : 0);
}

// ---------- Dziś ----------
function dayCard() {
  const s = stepsOn(dayKey()), k = kcalOn(dayKey());
  return `<div class="two daily"><button class="cell" data-a="steps"><small>Kroki dziś</small><b>${pl(s, 0)}</b><div class="meter" aria-hidden="true"><i style="width:${Math.min(100, s / settings.stepGoal * 100)}%"></i></div><small>Cel: ${pl(settings.stepGoal, 0)}</small></button><button class="cell" data-a="${weightKg() || k ? 'steps' : 'settings'}"><small>Kalorie aktywne</small><b>${weightKg() || k ? pl(k, 0) : 'Podaj wagę'}</b><small>${weightKg() || k ? (days[dayKey()] && days[dayKey()].kcal ? 'z zegarka' : 'szacunek') : 'do szacowania'}</small></button></div>`;
}
const lengthText = plan => minutesGen(estimate(plan.ex) + (plan.short ? 1 : settings.warm ? Math.round((seconds(WARM) + seconds(COOL)) / 60) : 0));
const minutesGen = n => plural(n, 'minutę', 'minuty', 'minut');
function home() {
  const t = new Date().toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' }), date = `<span class="mute">${capital(t)}</span>`, gear = '<button class="gear" data-a="tab" data-v="more" aria-label="Historia, kopia i ustawienia"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="15" cy="7" r="2.500" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="17" r="2.500" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>';
  const resume = draft ? '<button class="btn" data-a="resume">Wróć do treningu</button>' : walk ? '<button class="btn" data-a="walkview">Wróć do spaceru</button>' : tmRun ? '<button class="btn" data-a="tmview">Wróć na bieżnię</button>' : tmDone ? '<button class="btn" data-a="tmsum">Zapisz sesję z bieżni</button>' : '';
  if (!seasonOn()) {
    const y = new Date().getFullYear() + 1, waiting = !!season;
    return `<div class="page"><div class="row">${date}${gear}</div><img class="hero" src="k2-11.webp" alt="Koksik wygląda zza drzwi"><h1 style="margin-top:18px">${waiting ? `Start ${longDate(fromKey(season.start))}` : 'Zaczynamy od nowa'}</h1>
      <p class="soft" style="margin:12px 0 22px">${waiting ? 'Koksik już czeka i udaje, że mu nie zależy. Możesz też zacząć wcześniej.' : 'Zaczniesz od 12 tygodni spokojnego powrotu do formy. Dotychczasowa historia zostaje w aplikacji.'}</p>
      <div class="stack">${resume || `<button class="btn" data-a="season" data-v="${dayKey()}">Zacznij sezon dziś</button>`}${waiting ? '' : `<button class="btn line" data-a="season" data-v="${y}-01-01">Zacznę 1 stycznia</button>`}</div>${waiting ? `<h2 class="gap">Dzisiaj</h2>${dayCard()}<button class="btn line" data-a="addmove">Dodaj ruch</button>` : ''}${habits.length ? habitsToday() : ''}</div>`;
  }
  if (programDone() && !draft) return `<div class="page"><div class="row">${date}${gear}</div><img class="hero" src="k2-10.webp" alt="Koksik w okularach przeciwsłonecznych"><h1 style="margin-top:18px">Program ukończony</h1><p class="soft" style="margin:12px 0 20px">${program().name} za Tobą: ${plural(seasonLogs().length, 'trening', 'treningi', 'treningów')}. Wybierz, co dalej. Wypracowane ciężary i powtórzenia przejdą do nowego programu.</p><div class="stack">${walk ? resume : ''}<button class="btn" data-a="programs">Wybierz następny program</button><button class="btn line" data-a="energy">Zrób jeszcze jeden trening</button></div><h2 class="gap">Dzisiejszy ruch</h2>${dayCard()}<button class="btn line" data-a="addmove">Dodaj ruch</button>${habitsToday()}</div>`;
  const w = weekInfo(), n = weekLogs().length, plan = programWorkout('full'), done = n >= w.goal, trained = logs.some(l => logDay(l) === dayKey() && doneSets(l) > 0), back = longBreak();
  const title = trained ? 'Na dziś wystarczy' : done ? 'Cel tygodnia zrobiony' : back ? 'Dobrze, że wracasz' : season.week === 1 && !seasonLogs().length ? 'Nowy sezon, ten sam Koksik' : 'Pora się ruszyć';
  const text = trained ? 'Trening jest zapisany. Odpocznij albo wybierz się na spacer.' : done ? 'Możesz odpocząć. Każdy kolejny trening w tym tygodniu jest dodatkowy.' : back ? 'Dzisiejszy trening ma o jedną serię mniej, żeby łatwiej było zacząć.' : `${season.repeat ? `Powtarzamy tydzień ${season.week}. ` : ''}Trening${settings.warm ? ' z rozgrzewką' : ''} zajmie około ${lengthText(plan)}.`;
  const visit = nextVisits()[0], soon = visit && daysBetween(dayKey(), visit.date) <= 7;
  return `<div class="page"><div class="row">${date}${gear}</div>
    <div class="top"><h1>${title}</h1><img src="${trained ? 'k2-04' : 'k2-02'}.webp" alt="${trained ? 'Koksik odpoczywa z ręcznikiem' : 'Koksik siedzi na pufie z kubkiem'}"></div><p class="soft" style="margin:10px 0 14px"><span class="lime">Tydzień ${season.week} z ${program().weeks.length}${season.cycle > 1 ? `, cykl ${season.cycle}` : ''}</span>. ${text}</p>
    ${draft ? '' : coachCard() + bleedLine()}
    <div class="stack" style="margin-bottom:14px">${resume || `<button class="btn ${trained ? 'line' : ''}" data-a="energy">${trained ? 'Zrób dodatkowy trening' : 'Zacznij trening'}</button>`}</div>
    ${draft ? '' : `<details class="exs todayex"><summary><span><span class="mute">${trained ? 'Następny trening' : 'Dziś trenujesz'}</span><br><b>${plan.name}</b></span></summary><div class="today slim">${bodyMap(focusMap(plan.program))}<p class="soft key">Główne partie: ${names(findWorkout(plan.program).focus)}. Dotknij ćwiczenia, aby zmienić ciężar lub wariant.</p></div>${moveList(plan.ex)}<button class="levelrow" data-a="level"><span>Poziom: <b>${LEVELS[lvl()].name}</b></span><span class="lime">Zmień</span></button></details>`}
    <h2 class="gap">Ruch</h2>${dayCard()}<div class="two foot"><button class="btn line" data-a="tm">Bieżnia</button><button class="btn line" data-a="addmove">Dodaj ruch</button></div>
    <div class="row"><span>Marsz i bieżnia w tym tygodniu</span><span class="soft">${moveMinutes()} z ${moveGoal()} min</span></div><div class="meter" aria-hidden="true"><i style="width:${Math.min(100, moveMinutes() / moveGoal() * 100)}%"></i></div>
    <div class="goal row"><span>Treningi siłowe</span><span>${n} z ${w.goal} ${pips(n, w.goal)}</span></div>
    ${soon ? `<button class="visit" data-a="visit" data-v="${esc(visit.id)}"><span><b>${esc(visit.name)}</b><span class="mute">${visitText(visit)}</span></span><span class="lime">Przygotuj się</span></button>` : ''}${habitsToday()}</div>`;
}
const bandText = e => (e.band ? ` · guma ${e.band}` : '');
// ---------- Obciążenie: jedno okno dla ćwiczenia z planu (slot) i dla trwającego treningu ----------
let loadTmp = null;
function openLoad(slot) {
  if (slot) { const lv = level(slot), e = buildWorkout([slot], planSets())[0]; loadTmp = { slot, exId: e.exId, kg: lv.kg, reps: lv.reps, band: e.band, tempo: lv.tempo, sets: e.sets.length, live: false, locked: false }; }
  else { const e = cur(), s = e.sets[draft.s]; loadTmp = { slot: e.slot, exId: idOf(e), name: e.name, kg: +s.kg || 0, reps: s[unit(e)] || 0, band: e.band, tempo: !!e.tempo, sets: e.sets.length, live: true, locked: !e.slot || e.sets.some(x => x.done), min: Math.max(draft.s + 1, e.sets.filter(x => x.done).length) }; }
  drawLoad();
}
function drawLoad() {
  loadTmp.sets0 ??= loadTmp.sets;
  const t = loadTmp, e = EX[t.exId] || { kg: 1, name: t.name }, easier = Object.keys(EX).find(k => EX[k].next === t.exId), step = (k, label, n) => `<div class="stepper"><span>${label}</span><button class="round small" data-a="loadset" data-v="${k}|-1" aria-label="Mniej: ${label}">−</button><b>${n}</b><button class="round small" data-a="loadset" data-v="${k}|1" aria-label="Więcej: ${label}">+</button></div>`;
  if (t.live) t.sets = Math.max(t.min, t.sets);
  const top = sheet.open && t.drawn ? sheet.scrollTop : 0; t.drawn = true;
  const list = [...new Set([...kgOptions(e), t.kg])].sort((a, b) => a - b).filter(k => k || e.load);
  openSheet(`<h2>${esc(nm((t.kg && e.loaded) || e.name))}</h2>
    ${t.locked || !(easier || e.next) ? '' : `<div class="stack">${easier ? `<button class="btn line" data-a="loadset" data-v="ex|${easier}">Łatwiej: ${nm(EX[easier].name)}</button>` : ''}${e.next ? `<button class="btn line" data-a="loadset" data-v="ex|${e.next}">Trudniej: ${nm(EX[e.next].name)}</button>` : ''}</div>`}
    ${e.kg || e.load ? `<h3>${e.pair || e.loaded ? 'Ciężar jednego z dwóch hantli' : 'Ciężar'}</h3><div class="opts">${list.map(k => `<button class="pick" data-a="loadset" data-v="kg|${k}" aria-pressed="${k === t.kg}">${kgText(e, k)}</button>`).join('')}</div><div class="own">${field('kgown', 'Inny ciężar w kilogramach')}<button class="btn line" data-a="loadown">Dodaj</button></div><p class="err" id="kgerr" hidden>Wpisz ciężar od 0,5 do 100 kg.</p>${/^mostek/.test(t.exId) && t.kg ? '<p class="mute">Połóż hantel na biodrach i przytrzymuj go dłońmi.</p>' : ''}` : ''}
    ${t.band ? `<h3>Opór gumy</h3><div class="opts">${['lekka', 'średnia', 'mocna'].map(b => `<button class="pick" data-a="loadset" data-v="band|${b}" aria-pressed="${b === t.band}">${capital(b)}</button>`).join('')}</div>` : ''}
    <div>${step('reps', e.time ? 'Sekundy' : 'Powtórzenia', t.reps)}${step('sets', 'Serie', t.sets)}</div>
    ${e.time ? '' : `<button class="toggle" role="switch" aria-checked="${t.tempo}" data-a="loadset" data-v="tempo"><span>Wolne opuszczanie przez 3 sekundy</span><i></i></button>`}
    <button class="btn" data-a="loadok">${t.live ? 'Zastosuj' : 'Zapisz w planie'}</button>${closeBtn}`);
  sheet.scrollTop = top;
}
function saveLoad() {
  const t = loadTmp;
  if (t.slot) { season.levels[t.slot] = { ...(season.levels[t.slot] || {}), id: t.exId, kg: t.kg, reps: t.reps, tempo: t.tempo, sets: (t.live && draft.short) || t.sets === t.sets0 ? season.levels[t.slot]?.sets || 0 : t.sets, up: false, ...(t.band ? { band: t.band } : {}) }; store.set('hwt2-season', season); }
  if (t.live) {
    const e = cur();
    if (t.slot && t.exId !== e.exId) draft.ex[draft.i] = makeExercise(t.slot, t.sets);
    else {
      const u = unit(e), last = e.sets[e.sets.length - 1], x = EX[t.exId];
      e.sets = Array.from({ length: t.sets }, (_, i) => e.sets[i] || { ...last, done: false }); e.sets.slice(draft.s).forEach(s => { if (!s.done) { s.kg = t.kg; s[u] = t.reps; } });
      e.tempo = t.tempo; e.up = false; if (t.band) e.band = t.band;
      if (t.kg) { e.equipment = 'dumbbells'; e.loadMode = 'per_item'; e.gear = 'Hantle'; if (x && x.loaded) { e.name = x.loaded; e.implementCount = 2; } } else if (x && x.load) { e.name = x.name; e.gear = x.gear; e.loadMode = 'none'; }
    }
    saveDraft();
  }
  sheet.close(); render(true);
}
const setText = e => { const s = e.sets[0] || {}; return `${e.sets.length} × ${e.type === 'time' ? `${s.seconds || 0} s` : e.type === 'steps' ? `${s.steps || 0} kroków` : s.reps || 0}${+s.kg ? ` · ${pl(s.kg)} kg` : bandText(e)}`; };
const moveList = ex => `<ul class="moves">${ex.map(e => { const inside = `${artMini(e.name)}<span class="mv"><b>${esc(nm(e.name))}</b><span class="mute">${capital(names(musclesOf(e)[0])) || esc(e.group || '')}</span><span class="soft">${setText(e)}</span></span>`; return `<li>${e.slot ? `<button data-a="load" data-v="${e.slot}">${inside}<span class="lime">Zmień</span></button>` : `<div>${inside}</div>`}</li>`; }).join('')}</ul>`;

// ---------- Treningi ----------
function planPage() {
  const on = seasonOn(), p = program(), done = on && programDone();
  const weeks = p.weeks.map((w, i) => {
    const no = i + 1, now = on && !done && season.week === no, stage = w.stage.split(' ')[0], first = !i || p.weeks[i - 1].stage.split(' ')[0] !== stage;
    return `${first ? `<h3 style="margin:22px 0 4px">${stage}</h3><p class="mute" style="margin-bottom:10px">${p.stages[stage]}</p>` : ''}<div class="week ${now ? 'now' : on && (done || no < season.week) ? 'past' : ''}"><span class="no">${no}</span><div><b style="font-weight:600">${w.light ? 'Lżejszy tydzień' : `Tydzień ${no}`}</b><div class="mute">Marsz: ${w.walkGoal} × ${w.walkMin} min</div></div><span class="soft">${w.extra ? `${w.goal}–${w.goal + 1} treningi` : plural(w.goal, 'trening', 'treningi', 'treningów')}</span></div>`;
  }).join('');
  return `<div class="page"><h1>Trening</h1>
    ${on ? `<h2 class="gap" style="margin-bottom:4px">${p.name}</h2><p class="soft" style="margin-bottom:12px">${p.about}</p>${p.workouts.slice(0, weekInfo().pool).map(w => { const ex = buildWorkout(w.ex, planSets()); return `<details><summary>${w.name}</summary><div class="today slim">${bodyMap(focusMap(w.id))}<p class="soft">Główne partie: ${names(w.focus)}.</p></div>${moveList(ex)}<button class="btn line foot" data-a="energy" data-v="${w.id}">Zacznij ten trening</button></details>`; }).join('')}<div class="two foot"><button class="btn line" data-a="level">Poziom: ${LEVELS[lvl()].name}</button><button class="btn line" data-a="programs">Zmień program</button></div>` : ''}
    <h2 class="gap">Twoje treningi</h2>${plans.length ? plans.map((x, i) => { const ex = array(x.ex).filter(e => Array.isArray(e.sets)); return `<details><summary>${esc(x.name)}</summary>${moveList(ex)}<div class="two foot"><button class="btn line" data-a="edit" data-v="${i}">Edytuj</button><button class="btn" data-a="own" data-v="${i}">Zacznij</button></div></details>`; }).join('') : '<p class="soft" style="margin-bottom:12px">Ułóż własny trening z ponad 140 ćwiczeń.</p>'}<button class="btn line foot" data-a="edit" data-v="new">Ułóż nowy trening</button>
    <h2 class="gap">Przebieg programu</h2><p class="soft">Jeśli nie zrobisz wszystkich treningów, tydzień się powtórzy. Niczego nie tracisz.</p>${weeks}
    ${on ? `<div class="two" style="margin-top:16px"><button class="btn line" data-a="week" data-v="-1" ${season.week < 2 ? 'disabled' : ''}>Cofnij tydzień</button><button class="btn line" data-a="week" data-v="1" ${season.week >= p.weeks.length ? 'disabled' : ''}>Przejdź dalej</button></div>` : ''}
    ${seasons.length ? `<h2 class="gap">Wcześniejsze programy</h2><ul class="list">${seasons.map(x => `<li><span>${programOf(x).name}<br><span class="mute">${fromKey(x.start).toLocaleDateString('pl-PL')} – ${fromKey(x.end).toLocaleDateString('pl-PL')}</span></span><span>${x.done ? 'ukończony' : `do tygodnia ${x.week}`}<br>${plural(x.workouts, 'trening', 'treningi', 'treningów')}</span></li>`).join('')}</ul>` : ''}</div>`;
}
const libItem = name => { const l = LIBRARY.find(x => x[0] === name), id = BY_NAME[name], e = EX[id]; return { name, group: e ? e.group : l[1], gear: e ? e.gear : l[2], id }; };
function newExercise(name) {
  const it = libItem(name), e = EX[it.id], time = e ? !!e.time : /Mobilność|Rozciąganie/.test(it.group) || /plank|wall sit|hold|deska|marsz|zwis/i.test(name);
  return { id: uid(), name, group: it.group, gear: it.gear, type: time ? 'time' : 'reps', rest: 60, note: '', equipment: it.gear === 'Hantle' ? 'dumbbells' : /taśma|guma|band/i.test(it.gear) ? 'band' : 'bodyweight', loadMode: it.gear === 'Hantle' ? 'per_item' : 'none', implementCount: 1, sideMode: e && e.side ? 'per_side' : 'together', sets: Array.from({ length: 2 }, () => ({ reps: time ? 0 : 8, seconds: time ? (e && e.time) || 30 : 0, steps: 0, kg: it.gear === 'Hantle' ? 2 : 0, done: false })) };
}
function editPage() {
  app.innerHTML = `<div class="page full"><div class="row"><button class="text plain" data-a="editcancel">Anuluj</button>${editing.index === 'new' ? '' : '<button class="text plain" data-a="editdelete">Usuń trening</button>'}</div><h1 style="font-size:40px;margin:8px 0 16px">${editing.index === 'new' ? 'Nowy trening' : 'Edycja treningu'}</h1>
    <div class="form">${field('ename', 'Nazwa treningu', editing.name, 'text')}</div>
    <div class="edit">${editing.ex.map((e, i) => { const s = e.sets[0] || {}, u = unit(e); return `<section><div class="row"><b>${esc(nm(e.name))}</b><span class="tools"><button data-a="exup" data-v="${i}" aria-label="Przesuń wyżej: ${esc(nm(e.name))}" ${i ? '' : 'disabled'}>↑</button><button data-a="exdel" data-v="${i}" aria-label="Usuń: ${esc(nm(e.name))}">×</button></span></div><div class="three form">${field(`es${i}`, 'Serie', e.sets.length, 'numeric')}${field(`er${i}`, u === 'seconds' ? 'Sekundy' : u === 'steps' ? 'Kroki' : 'Powtórzenia', s[u], 'numeric')}${field(`ek${i}`, 'Ciężar (kg)', s.kg)}</div></section>`; }).join('') || '<p class="soft">Dodaj pierwsze ćwiczenie z biblioteki.</p>'}</div>
    <div class="stack"><button class="btn line" data-a="library">Dodaj ćwiczenie</button><p class="err" id="eerr" hidden></p><button class="btn" data-a="editsave">Zapisz trening</button></div></div>`;
}
function syncEdit() {
  editing.name = document.querySelector('#ename').value;
  editing.ex.forEach((e, i) => { const n = Math.max(1, Math.min(10, Math.round(numberIn(`#es${i}`)) || 1)), v = Math.max(1, Math.min(900, Math.round(numberIn(`#er${i}`)) || 1)), kg = Math.max(0, Math.min(300, numberIn(`#ek${i}`))), base = e.sets[0] || {}; e.sets = Array.from({ length: n }, (_, k) => ({ ...(e.sets[k] || base), [unit(e)]: v, kg, done: false })); });
}
function libraryList(q = '') {
  const t = q.trim().toLowerCase(), all = [...new Set([...Object.values(EX).map(e => e.name), ...LIBRARY.map(l => l[0])])].map(libItem).filter(x => !t || `${nm(x.name)} ${x.name} ${x.group} ${x.gear}`.toLowerCase().includes(t)).sort((a, b) => !!b.id - !!a.id || nm(a.name).localeCompare(nm(b.name), 'pl'));
  return all.map(x => `<button class="pickrow" data-a="libadd" data-v="${esc(x.name)}">${artMini(x.name)}<span><b>${esc(nm(x.name))}</b><span class="mute">${esc(x.group)}, ${esc(x.gear.toLowerCase())}</span></span></button>`).join('') || '<p class="soft">Nie ma takiego ćwiczenia.</p>';
}

// ---------- Trening ----------
const cur = () => draft.ex[draft.i];
const saveDraft = () => store.set('hwt2-draft', draft);
const unit = e => (e.type === 'time' ? 'seconds' : e.type === 'steps' ? 'steps' : 'reps');
const unitName = e => (e.type === 'time' ? 'sekund' : e.type === 'steps' ? 'kroków' : 'powtórzeń') + (e.sideMode === 'per_side' ? ' na stronę' : '');
// Czas treningu liczy się tylko wtedy, gdy ćwiczysz: pauza i zamknięta aplikacja go zatrzymują.
// beat to ostatni moment, w którym aplikacja była widoczna podczas treningu.
const GAP = 10 * 60000;
function stopClock(at = Date.now()) { if (draft && draft.resumeAt) { draft.spent = (draft.spent || 0) + Math.max(0, at - draft.resumeAt); draft.resumeAt = 0; } }
function startClock() { if (draft && !draft.finished) { stopClock(); draft.resumeAt = draft.beat = Date.now(); } }
function finishDraft() { stopClock(); draft.finished = Date.now(); view = 'finish'; }
function beat() { if (!draft || !draft.resumeAt || document.visibilityState !== 'visible') return; const now = Date.now(); if (now - draft.beat > GAP) { stopClock(draft.beat); draft.resumeAt = now; } draft.beat = now; saveDraft(); }
setInterval(beat, 10000);
if (draft) { if (draft.spent === undefined) { draft.spent = 0; draft.resumeAt = 0; } stopClock(draft.beat); store.set('hwt2-draft', draft); }
function begin(w) {
  if (!w.ex.length) return;
  if (draft) { message('Masz już rozpoczęty trening', 'Wróć do niego na ekranie Dziś i najpierw go zakończ.'); return; }
  draft = { ...w, i: 0, s: 0, g: 0, started: Date.now(), spent: 0, resumeAt: Date.now(), beat: Date.now() }; feel = 1;
  view = settings.warm ? 'warm' : 'work'; if (view === 'warm') startGuided(WARM);
  saveDraft(); keepAwake(); render();
}
const guideList = list => (list === WARM && draft.short ? list.slice(0, 2) : list);
const startGuided = list => { draft.stage = list === WARM ? 'warm' : 'cool'; draft.restEnd = Date.now() + guideList(list)[draft.g].sec * 1000; };
function guided(list) {
  const items = guideList(list), g = items[draft.g], warm = list === WARM;
  app.innerHTML = `<div class="page full"><div class="row"><span class="acts2"><button class="text plain" data-a="leave">Przerwij</button><button class="text plain" data-a="hide">Schowaj</button></span><span class="soft">${warm ? 'Rozgrzewka' : 'Wyciszenie'}, ${draft.g + 1} z ${items.length}</span></div><div class="steps" aria-hidden="true">${items.map((_, i) => `<i class="${i < draft.g ? 'on' : i === draft.g ? 'now' : ''}"></i>`).join('')}</div>
    <h1 style="margin-top:24px;font-size:42px">${g.name}</h1><p class="soft" style="margin-top:8px">${g.tip}</p>
    <div class="stagebox">${artPair(g.name) || '<img class="calm" src="k2-12.webp" alt="Koksik odpoczywa">'}</div><div class="big clock" id="left" role="timer"></div>
    <div class="stack"><button class="btn" data-a="gnext">Dalej</button><button class="text plain mid" data-a="gskip">${warm ? 'Pomiń rozgrzewkę' : 'Zakończ bez wyciszenia'}</button></div></div>`;
  countdown(() => guidedNext(list));
}
function guidedNext(list, all) {
  if (!all && draft.g < guideList(list).length - 1) { draft.g++; startGuided(list); }
  else { draft.g = 0; draft.stage = ''; if (list === WARM) view = 'work'; else finishDraft(); }
  saveDraft(); render();
}
function countdown(end, each) {
  const step = () => {
    const ms = draft.restEnd - Date.now();
    if (ms <= 0) { clearInterval(tick); tick = null; if (ms > -3000) beep(); end(); return; }
    const sec = Math.ceil(ms / 1000), el = document.querySelector('#left'); if (el) el.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    if (each) each(ms);
  };
  tick = setInterval(step, 250); step();
}
function work() {
  draft.resting = false;
  const e = cur(), s = e.sets[draft.s], u = unit(e), lv = EX[e.exId], up = e.up && draft.s === 0 ? upgrade(e) : null, id = idOf(e), m = musclesOf(e);
  app.innerHTML = `<div class="page full"><div class="row"><span class="acts2"><button class="text plain" data-a="leave">Przerwij</button><button class="text plain" data-a="hide">Schowaj</button></span><span class="soft">Ćwiczenie ${draft.i + 1} z ${draft.ex.length}</span></div>
    <div class="steps" aria-hidden="true">${draft.ex.map((x, i) => `<i class="${i < draft.i ? 'on' : i === draft.i ? 'now' : ''}"></i>`).join('')}</div>
    <h1 class="exname">${esc(nm(e.name))}</h1>
    <div class="row acts"><button class="text" data-a="how">Technika</button>${SWAP[id] || !draft.program ? '<button class="text" data-a="swap">Zamień</button>' : ''}<button class="text plain" data-a="skip">Pomiń</button></div>
    ${artPair(e.name)}${m[0].length ? `<div class="work">${bodyMap(m)}<div><b>${capital(names(m[0]))}</b><p class="soft">${m[2]}</p></div></div>` : ''}
    ${up ? `<div class="hint">Możesz spróbować trudniejszej wersji. <button class="text" data-a="up">${up.label}</button></div>` : ''}
    ${e.tempo ? '<p class="tempo">Opuszczaj przez 3 sekundy, wracaj spokojnie.</p>' : ''}
    <div class="count"><button class="round" data-a="less" aria-label="Mniej">−</button><div aria-live="polite"><div class="big" id="num">${s[u] || 0}</div><div class="soft">${unitName(e)}</div></div><button class="round" data-a="more" aria-label="Więcej">+</button></div>
    ${e.type === 'time' ? '<button class="btn line" data-a="watch" style="margin-bottom:10px">Uruchom stoper</button>' : ''}
    <div class="two"><div class="cell"><small>Seria</small><b>${draft.s + 1} z ${e.sets.length}</b></div><button class="cell change" data-a="load"><small>Zmień obciążenie</small><b>${+s.kg ? kgText(lv || {}, +s.kg) : e.band ? `Guma ${e.band}` : lv && lv.load ? 'Dodaj ciężar' : 'Trudność'}</b></button></div>
    <button class="btn" data-a="set" style="margin-top:12px">Seria zrobiona</button></div>`;
}
// Kolejność utrudniania: cięższy hantel, trudniejszy wariant, a na końcu wolniejsze opuszczanie
function upgrade(e) {
  const lv = EX[e.exId]; if (!lv) return null;
  const kg = (lv.kg || lv.load) && kgOptions(lv).find(k => k > (+e.sets[0].kg || 0));
  return kg ? { kg, label: `Zmień na ${kgText(lv, kg)}` } : lv.next ? { next: lv.next, label: `Zmień na: ${nm(EX[lv.next].name)}` } : !e.tempo && e.type === 'reps' ? { tempo: true, label: 'Zwolnij opuszczanie do 3 sekund' } : null;
}
function advance() {
  if (draft.s < cur().sets.length - 1) draft.s++;
  else if (draft.i < draft.ex.length - 1) { draft.i++; draft.s = 0; }
  else { if (settings.warm && !draft.short && doneSets(draft)) { draft.g = 0; view = 'cool'; startGuided(COOL); } else finishDraft(); saveDraft(); return false; }
  return true;
}
function completeSet() {
  cur().sets[draft.s].done = true;
  const pause = +cur().rest || REST;
  if (advance()) { draft.restEnd = Date.now() + pause * 1000; draft.restLen = pause; draft.resting = true; view = 'rest'; saveDraft(); }
  render();
}
function rest() {
  const e = cur(), s = e.sets[draft.s], c = 2 * Math.PI * 123, last = draft.i === draft.ex.length - 1 && draft.s === e.sets.length - 1, seed = draft.started / 1000 + draft.i * 3 + draft.s;
  app.innerHTML = `<div class="page full"><div class="row"><span class="acts2"><button class="text plain" data-a="leave">Przerwij</button><button class="text plain" data-a="hide">Schowaj</button></span><span class="soft">Ćwiczenie ${draft.i + 1} z ${draft.ex.length}</span></div>
    <div class="ring"><svg viewBox="0 0 270 270" aria-hidden="true"><circle cx="135" cy="135" r="123" fill="none" stroke="#2c383a" stroke-width="14"/><circle id="arc" cx="135" cy="135" r="123" fill="none" stroke="#b9f24a" stroke-width="14" stroke-linecap="round" stroke-dasharray="${c}" transform="rotate(-90 135 135)"/></svg><div><span class="soft">Przerwa</span><span class="big" id="left" role="timer"></span><button class="text" data-a="plus">Dodaj 15 s</button></div></div>
    ${settings.jokes ? `<div class="says"><img src="k2-${last ? '08' : ['12', '09', '01', '05'][(draft.i + draft.s) % 4]}.webp" alt=""><p>${joke(last ? 'last' : 'rest', seed)}</p></div>` : ''}
    <div class="next">${artMini(e.name)}<div><p class="mute">${draft.s ? `Za chwilę seria ${draft.s + 1}` : 'Następne ćwiczenie'}</p><h2>${esc(nm(e.name))}</h2><p class="soft">${s[unit(e)] || 0} ${unitName(e)}${+s.kg ? `, ${pl(s.kg)} kg` : ''}</p></div></div>
    <button class="btn" data-a="go">Zaczynam teraz</button></div>`;
  countdown(() => { view = 'work'; render(); }, ms => { document.querySelector('#arc').style.strokeDashoffset = c * (1 - Math.min(1, ms / (draft.restLen * 1000))); });
}
const NOTES = () => { const light = season && weekInfo().light; return ['Następnym razem dodamy po dwa powtórzenia i zaproponujemy trudniejszą wersję.', light ? 'To lżejszy tydzień, więc poziom się nie zmieni.' : 'Następnym razem spróbujesz zrobić o jedno powtórzenie więcej.', 'Następny trening będzie lżejszy o jedną serię.']; };
const elapsed = () => Math.max(1, Math.round(((draft.spent || 0) + (draft.resumeAt ? Date.now() - draft.resumeAt : 0)) / 60000));
function finish() {
  const sets = doneSets(draft);
  if (!sets) { dropDraft(); render(); return; }
  const on = seasonOn(), first = on && !seasonLogs().length, records = recordsIn(draft.ex), kcal = draft.kcal || estimateKcal(3.5, elapsed()), worked = musclesAll(draft.ex.filter(e => e.sets.some(s => s.done)))[0];
  app.innerHTML = `<div class="done"><h1>${first ? 'Pierwszy trening sezonu zrobiony' : records.length ? 'Nowy rekord' : draft.short ? 'Krótki trening też się liczy' : 'Trening zrobiony'}</h1><div class="cheer"><img src="k2-03.webp" alt="Koksik cieszy się z uniesionymi łapami">${settings.jokes ? `<p>${joke(records.length ? 'record' : 'end', draft.started / 1000)}</p>` : ''}</div></div>
    <div class="sum"><div class="four"><div><div class="big">${elapsed()}</div><div class="soft">min</div></div><div><div class="big">${sets}</div><div class="soft">${plural(sets, 'seria', 'serie', 'serii').split(' ')[1]}</div></div><div><div class="big">${kcal || '–'}</div><div class="soft">kcal</div></div><div>${on ? `<div class="big">${weekLogs().length + (draft.extra ? 0 : 1)}/${weekInfo().goal}</div><div class="soft">tydzień</div>` : ''}</div></div>
    <button class="text" data-a="watchdata">${draft.kcal ? 'Zmień dane z zegarka' : kcal ? 'Kalorie to szacunek. Wpisz dane z zegarka' : 'Wpisz kalorie z zegarka'}</button>
    ${records.length ? `<p class="soft">Rekord: ${esc(records.slice(0, 3).join(', '))}.</p>` : worked.length ? `<p class="soft">Pracowały: ${names(worked)}.</p>` : ''}
    <h3 style="margin-top:14px">Jak było?</h3><div class="three" style="margin-top:10px">${['Za łatwo', 'W sam raz', 'Za trudno'].map((t, i) => `<button class="pick" data-a="feel" data-v="${i}" aria-pressed="${feel === i}">${t}</button>`).join('')}</div>
    <h3 style="margin-top:14px">Wysiłek od 1 do 10</h3><div class="ten" role="group" aria-label="Wysiłek od 1 do 10">${Array.from({ length: 10 }, (_, i) => `<button class="pick" data-a="effort" data-v="${i + 1}" aria-pressed="${(draft.effort || [4, 6, 9][feel]) === i + 1}">${i + 1}</button>`).join('')}</div>
    ${goals.filter(g => goalNow(g) < 100 && draft.ex.some(e => e.name === g.name && doneOnly(e).some(s => (s[unit(e)] || 0) >= g.n && (+s.kg || 0) >= (g.kg || 0)))).map(g => `<p class="lime" style="margin-top:12px">Cel osiągnięty: ${esc(nm(g.name))}, ${goalText(g)}.</p>`).join('')}
    <p class="soft" style="margin:10px 0 14px;min-height:44px;font-size:16px">${draft.program ? NOTES()[feel] : ''}</p><button class="btn" data-a="save">Zapisz trening</button></div>`;
}
function dropDraft() { draft = null; store.del('hwt2-draft'); view = null; tab = 'home'; releaseWake(); }
function saveWorkout() {
  const min = elapsed(), log = { id: uid(), date: new Date().toISOString(), name: draft.name, focus: draft.focus || '', minutes: min, kcal: draft.kcal || estimateKcal(3.5, min), kcalSource: draft.kcal ? 'watch' : 'estimate', bpm: draft.bpm || 0, feel: ['Świetnie', 'W porządku', 'Ciężko'][feel], effort: draft.effort || [4, 6, 9][feel], pain: 0, notes: draft.notes || '', ex: draft.ex.map(({ slot, exId, up, tempo, ...e }) => (tempo ? { ...e, tempo } : e)) };
  if (seasonOn()) { log.week = season.week; log.season = season.id; }
  if (draft.energy) log.energy = draft.energy;
  if (draft.program) log.program = draft.program;
  if (draft.extra) log.extra = true;
  if (!store.set('hwt-v2-logs', [log, ...logs])) { message('Nie udało się zapisać', 'Telefon odmówił zapisu danych. Nie zamykaj aplikacji i zwolnij trochę miejsca w pamięci.'); return; }
  logs.unshift(log);
  if (draft.program && season) {
    const light = weekInfo().light;
    season.easier = feel === 2;
    draft.ex.forEach(e => {
      const u = unit(e), all = e.sets.every(s => s.done), some = e.sets.filter(s => s.done); if (!some.length) return;
      const time = e.type === 'time', low = Math.max(1, Math.min(...some.map(s => s[u]))), top = Math.max(time ? 40 : TOP, low), plus = feel === 0 ? 2 : feel === 1 && all && !light ? 1 : 0;
      season.levels[e.slot] = { ...(season.levels[e.slot] || {}), id: e.exId, tempo: !!e.tempo, ...(e.band ? { band: e.band } : {}), reps: Math.min(top, low + plus * (time ? 5 : 1)), kg: some[some.length - 1].kg, up: all && !draft.short && !time && (low >= TOP || feel === 0) && feel !== 2 };
    });
    store.set('hwt2-season', season);
  }
  dropDraft(); render();
}

// ---------- Spacer z licznikiem ----------
let motionOn = false, base = 9.8, lastStep = 0, high = false;
function onMotion(ev) {
  const a = ev.accelerationIncludingGravity; if (!a || a.x === null || !walk || walk.paused) return;
  const m = Math.hypot(a.x, a.y, a.z), now = Date.now(); base += (m - base) * 0.02; walk.sensor = true;
  if (!high && m - base > 1.1 && now - lastStep > 280) { high = true; lastStep = now; walk.steps++; const el = document.querySelector('#wsteps'); if (el) el.textContent = pl(walk.steps, 0); if (walk.steps % 20 === 0) store.set('hwt2-walk', walk); } else if (high && m - base < 0.2) high = false;
}
async function startWalk() {
  walk = { started: Date.now(), steps: 0, sensor: false }; store.set('hwt2-walk', walk); view = 'walk'; keepAwake(); render(); listenMotion();
}
async function listenMotion() {
  if (motionOn || !window.DeviceMotionEvent) return;
  try { if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') return; window.addEventListener('devicemotion', onMotion); motionOn = true; } catch { /* bez czujnika zostaje sam czas */ }
}
function walkScreen() {
  app.innerHTML = `<div class="page full"><div class="row"><button class="text plain" data-a="walkhide">Wróć do aplikacji</button><span class="soft">Spacer</span></div><div class="stagebox"><img class="calm" src="k2-10.webp" alt="Koksik w okularach przeciwsłonecznych"></div><div class="big clock" id="wtime" role="timer"></div>
    <div class="two"><div class="cell"><small>Kroki</small><b id="wsteps">${pl(walk.steps, 0)}</b></div><div class="cell"><small>Kalorie, szacunek</small><b id="wkcal"></b></div></div><p class="mute" style="margin:14px 0 18px">Kroki liczą się tylko przy włączonym ekranie, gdy masz telefon przy sobie. Czas mierzy się zawsze. Na końcu możesz poprawić wynik.</p><button class="btn" data-a="walkend">Zakończ spacer</button></div>`;
  const step = () => { const s = Math.floor((Date.now() - walk.started) / 1000), el = document.querySelector('#wtime'); if (!el) return; el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; document.querySelector('#wkcal').textContent = weightKg() ? estimateKcal(KINDS.Spacer, s / 60) : '–'; };
  tick = setInterval(step, 500); step();
}
function activitySheet(v = {}, title = 'Dodaj aktywność') {
  openSheet(`<h2>${title}</h2>${v.info ? `<p class="soft">${v.info}</p>` : v.id ? '' : '<button class="btn line" data-a="shot" data-v="activity">Odczytaj ze zrzutu z zegarka</button>'}<label>Rodzaj<select id="akind">${Object.keys(KINDS).map(k => `<option ${k === (v.kind || 'Spacer') ? 'selected' : ''}>${k}</option>`).join('')}${v.kind && !KINDS[v.kind] ? `<option selected>${esc(v.kind)}</option>` : ''}</select></label><div class="two">${field('amin', 'Czas (min)', v.minutes || (v.id ? '' : seasonOn() ? weekInfo().walkMin : 20), 'numeric')}${field('akm', 'Dystans (km)', v.km)}${field('asteps', 'Kroki', v.steps, 'numeric')}${field('akcal', 'Kalorie z zegarka', v.kcal, 'numeric')}${field('abpm', 'Średnie tętno', v.bpm, 'numeric')}<label>Data<input id="adate" type="date" max="${dayKey()}" value="${v.date || dayKey()}"></label></div><p class="mute">Wystarczy czas. Bez danych z zegarka aplikacja oszacuje kalorie.</p><p class="err" id="aerr" hidden>Podaj czas od 1 do 600 minut i datę nie późniejszą niż dzisiaj.</p><button class="btn" data-a="activityok" data-v="${v.id || ''}">Zapisz</button>${v.id ? `<button class="btn line" data-a="walkdel" data-v="${v.id}">Usuń wpis</button>` : ''}${closeBtn}`);
}

// ---------- Więcej ----------
function morePage() {
  const every = allMoves(), list = every.slice(0, histN), last = [...measures].sort((a, b) => (a.date < b.date ? 1 : -1));
  return `<div class="page"><h1>Historia i ustawienia</h1>
    <h2 class="gap">Historia</h2>${list.length ? `<ul class="hist">${list.map(m => `<li><button data-a="${m.log ? 'log' : 'activityedit'}" data-v="${esc((m.log || m.walk).id)}"><span><b>${esc(m.log ? m.log.name : walkTitle(m.walk))}</b><span class="mute">${fromKey(m.day).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' })}</span></span><span class="soft">${m.minutes} min${m.kcal ? `<br>${m.kcal} kcal` : ''}</span></button></li>`).join('')}</ul>${every.length > histN ? `<button class="btn line" data-a="older">Pokaż starsze wpisy (${every.length - histN})</button>` : ''}` : '<p class="soft">Tutaj pojawią się Twoje treningi i spacery.</p>'}
    <h2 class="gap">Pomiary</h2><p class="mute" style="margin-bottom:12px">Mierz się co dwa tygodnie, rano i w tym samym miejscu. Pojedynczy wynik niewiele mówi, liczy się kierunek.</p>${last.length ? `<ul class="list">${last.slice(0, 6).map(m => `<li><span>${longDate(fromKey(m.date))}</span><span>${[m.waist && `${pl(m.waist)} cm`, m.kg && `${pl(m.kg)} kg`].filter(Boolean).join(', ')}</span></li>`).join('')}</ul>` : ''}<button class="btn line" data-a="measure">Dodaj pomiar</button>${last.length ? '<button class="text plain" data-a="unmeasure">Usuń ostatni pomiar</button>' : ''}
    <h2 class="gap">Ustawienia</h2><div class="stack"><button class="btn line" data-a="settings">Waga i cel kroków</button><button class="btn line" data-a="weights">Twoje hantle: ${settings.weights.map(k => pl(k, 2)).join('; ')} kg</button></div>${[['warm', 'Rozgrzewka i wyciszenie'], ['sound', 'Dźwięk na koniec przerwy'], ['jokes', 'Komentarze Koksika']].map(([k, t]) => `<button class="toggle" role="switch" aria-checked="${!!settings[k]}" data-a="toggle" data-v="${k}"><span>${t}</span><i></i></button>`).join('')}
    <h2 class="gap">Kopia i dane</h2><p class="mute" style="margin-bottom:14px">Dane są zapisane tylko w tym telefonie. Zapisuj kopię co kilka tygodni.</p><div class="stack"><button class="btn line" data-a="export">Zapisz kopię</button><button class="btn line" data-a="import">Wczytaj kopię</button><button class="btn line" data-a="csv">Eksport do Excela (CSV)</button>${PREVIEW ? '' : '<a class="btn line" href="klasyczna.html">Otwórz wersję klasyczną</a>'}</div>
    <p class="mute" style="margin-top:28px">Aplikacja liczy kalorie aktywne, czyli bez energii zużywanej w spoczynku. Gdy nie ma danych z zegarka, szacuje je na podstawie masy ciała, czasu i rodzaju ruchu, a na bieżni także prędkości i nachylenia. Rzeczywisty wynik może się wyraźnie różnić. Aplikacja nie zastępuje porady lekarza ani fizjoterapeuty.</p><p class="mute" style="margin-top:14px">Rysunki ćwiczeń: <a href="https://github.com/bryllim/workout-guide">Workout Guide, Bryl Lim</a>, na podstawie <a href="https://github.com/everkinetic/data">Everkinetic</a>, licencja <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Rysunki zostały wykadrowane i wyrównane. Sylwetka: <a href="https://github.com/HichamELBSI/react-native-body-highlighter">react-native-body-highlighter</a>, licencja MIT.</p></div>`;
}
function logSheet(id) {
  const l = logs.find(x => String(x.id) === id); if (!l) return;
  openSheet(`<h2>${esc(l.name)}</h2><p class="mute">${new Date(l.date).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' })}, ${minutesText(+l.minutes || 0)}</p><ul class="list">${array(l.ex).map(e => `<li><span>${esc(nm(e.name))}</span><span>${array(e.sets).filter(s => s.done).map(s => (e.type === 'time' ? `${s.seconds} s` : e.type === 'steps' ? s.steps : s.reps) + (+s.kg ? ` × ${pl(s.kg)} kg` : '')).join(', ') || 'pominięte'}</span></li>`).join('')}</ul><div class="two">${field('lk', 'Kalorie', l.kcal || '', 'numeric')}${field('lb', 'Średnie tętno', l.bpm || '', 'numeric')}</div>${field('ln', 'Notatka', l.notes || '', 'text')}<button class="btn" data-a="logok" data-v="${esc(id)}">Zapisz zmiany</button><button class="btn line" data-a="logdel" data-v="${esc(id)}">Usuń trening</button>${closeBtn}`);
}

// ---------- Stoper, dźwięk, ekran ----------
function stopStopwatch() { clearInterval(stopwatch); stopwatch = null; }
function runStopwatch(btn) {
  const e = cur(), total = e.sets[draft.s].seconds, num = document.querySelector('#num');
  if (stopwatch) { stopStopwatch(); num.textContent = total; btn.textContent = 'Uruchom stoper'; return; }
  const end = Date.now() + total * 1000; btn.textContent = 'Zatrzymaj stoper';
  stopwatch = setInterval(() => { const left = Math.ceil((end - Date.now()) / 1000);
    if (left <= 0) { stopStopwatch(); beep(); num.textContent = total; btn.textContent = e.sideMode === 'per_side' ? 'Uruchom dla drugiej strony' : 'Uruchom stoper'; } else num.textContent = left; }, 200);
}
function unlockAudio() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch { /* bez dźwięku */ } }
function beep() { if (!settings.sound) return; try { [0, .22].forEach(t => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 780; g.gain.value = .12; o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .13); }); if (navigator.vibrate) navigator.vibrate([120, 80, 120]); } catch { /* bez dźwięku */ } }
async function keepAwake() { try { wake = await navigator.wakeLock.request('screen'); } catch { wake = null; } }
function releaseWake() { try { wake && wake.release(); } catch { /* już zwolniona */ } wake = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') { if (walk) store.set('hwt2-walk', walk); return; } if (view || tmRun || (draft && draft.resumeAt)) { beat(); keepAwake(); if (!view) miniTick(); } else if (dayKey() !== today0 && !sheet.open) { today0 = dayKey(); render(true); } });

// ---------- Okna, kopia, eksport ----------
function openSheet(html) { sheet.innerHTML = `<div class="sheet">${html}</div>`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
const closeBtn = '<button class="btn line" data-a="close">Zamknij</button>';
function message(title, text) { openSheet(`<h2>${title}</h2><p class="soft">${text}</p>${closeBtn}`); }
const ask = (title, text, action, v, yes) => openSheet(`<h2>${title}</h2><p class="soft">${text}</p><button class="btn" data-a="${action}" data-v="${esc(v)}">${yes}</button><button class="btn line" data-a="close">Nie, wróć</button>`);
sheet.addEventListener('click', ev => { if (ev.target === sheet) sheet.close(); });
function giveFile(name, text, type) {
  if (PREVIEW) { message('Zapis pliku w wersji testowej', 'Zapisywanie plików będzie działać dopiero w docelowej aplikacji.'); return; }
  const file = new File([text], name, { type }), save = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).catch(err => { if (err.name !== 'AbortError') save(); }); else save();
}
function exportData() {
  giveFile(`treningi-backup-${dayKey()}.json`, JSON.stringify({ version: 5, exportedAt: new Date().toISOString(), plans, logs, weights: store.get('hwt-weights', []), favorites: store.get('hwt-favorites', []), recentExercises: store.get('hwt-recent-exercises', []), ownedGear: store.get('hwt-owned-gear', undefined), exerciseProfiles: store.get('hwt-exercise-profiles', {}), treadmillSessions: walks, season, seasons, health, habits, habitLog, goals, measures, days, settings }, null, 2), 'application/json');
}
function exportCSV() {
  const q = v => `"${String(v ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`, dec = v => String(v || '').replace('.', ',');
  const rows = [['data', 'rodzaj', 'nazwa', 'minuty', 'kcal', 'tetno', 'kroki', 'km', 'cwiczenie', 'seria', 'powtorzenia', 'sekundy', 'kg']];
  allMoves().forEach(m => { if (m.walk) rows.push([m.day, 'aktywność', m.walk.kind, m.minutes, m.kcal, m.walk.bpm, m.walk.steps, dec(m.walk.km)]); else array(m.log.ex).forEach(e => array(e.sets).forEach((s, i) => { if (s.done) rows.push([m.day, 'trening', m.log.name, m.minutes, m.kcal, m.log.bpm, '', '', e.name, i + 1, s.reps, s.seconds, dec(s.kg)]); })); });
  giveFile(`treningi-${dayKey()}.csv`, '\ufeff' + rows.map(r => Array.from({ length: 13 }, (_, i) => q(r[i])).join(';')).join('\n'), 'text/csv');
}
let pending = null;
function importData() {
  const input = document.createElement('input'); input.type = 'file'; input.accept = '.json,application/json';
  input.onchange = async () => {
    try { const d = JSON.parse(await input.files[0].text()); if (!Array.isArray(d.logs) || !Array.isArray(d.plans)) throw Error(); pending = d;
      ask('Wczytać tę kopię?', `Kopia zawiera ${plural(d.logs.length, 'trening', 'treningi', 'treningów')}. Zastąpi dane w aplikacji, w której masz teraz ${plural(logs.length, 'trening', 'treningi', 'treningów')}.`, 'importok', '', 'Wczytaj i zastąp');
    } catch { message('Nie udało się wczytać pliku', 'Wybierz plik JSON zapisany w tej aplikacji.'); }
  };
  input.click();
}
function applyImport() {
  const d = pending; pending = null; if (!d) return;
  const put = [['hwt-plans', d.plans], ['hwt-v2-logs', d.logs], ['hwt-treadmill', array(d.treadmillSessions)], ['hwt-weights', array(d.weights)], ['hwt-favorites', array(d.favorites)], ['hwt-recent-exercises', array(d.recentExercises)], ['hwt-exercise-profiles', d.exerciseProfiles || {}]];
  if (Array.isArray(d.ownedGear)) put.push(['hwt-owned-gear', d.ownedGear]);
  if (d.season && d.season.start && d.season.weekStart && programOf(d.season).weeks[d.season.week - 1]) { season = { ...d.season, levels: d.season.levels || {} }; put.push(['hwt2-season', season]); }
  if (Array.isArray(d.seasons)) { seasons = d.seasons; put.push(['hwt2-seasons', seasons]); }
  if (Array.isArray(d.goals)) { goals = d.goals.filter(g => g && g.id && g.name && +g.n > 0); put.push(['hwt2-goals', goals]); }
  if (d.health) { health = cleanHealth(d.health); put.push(['hwt2-health', health]); }
  if (Array.isArray(d.habits)) { habits = d.habits.filter(h => h && h.id && h.name).map(h => ({ ...h, goal: +h.goal || 1, per: +h.per || 7 })); habitLog = object(d.habitLog); put.push(['hwt2-habits', habits], ['hwt2-habitlog', habitLog]); }
  if (Array.isArray(d.measures)) { measures = d.measures; put.push(['hwt2-measures', measures]); }
  if (d.days && typeof d.days === 'object') { days = d.days; put.push(['hwt2-days', days]); }
  if (d.settings && typeof d.settings === 'object') { settings = { ...settings, ...d.settings, stepGoal: +d.settings.stepGoal || 6000, weights: array(d.settings.weights).filter(k => +k > 0).length ? array(d.settings.weights).filter(k => +k > 0) : settings.weights }; put.push(['hwt2-settings', settings]); }
  const ok = put.map(([k, v]) => store.set(k, v)).every(Boolean);
  plans = d.plans; logs = d.logs; walks = array(d.treadmillSessions); sheet.close(); render();
  if (!ok) message('Zapis jest niepełny', 'W pamięci telefonu zabrakło miejsca. Zachowaj plik kopii.');
}
const HEALTH_HELP = `<details><summary>Jak pobierać dane z aplikacji Zdrowie</summary><p class="soft">Strona internetowa nie może czytać danych z aplikacji Zdrowie bezpośrednio. Możesz jednak raz przygotować skrót w aplikacji Skróty na iPhonie:</p><ol><li>Dodaj wyszukiwanie próbek zdrowia dla kroków z dzisiejszego dnia i oblicz ich sumę.</li><li>To samo zrób dla energii aktywnej, jeśli masz zegarek.</li><li>Ułóż tekst w postaci: kroki 6543 kcal 320.</li><li>Dodaj kopiowanie tego tekstu do schowka.</li></ol><p class="soft">Po uruchomieniu skrótu wróć tutaj i wybierz przycisk Wklej ze schowka.</p></details>`;

// ---------- Akcje ----------
const changeNum = dir => { const e = cur(), u = unit(e), by = u === 'reps' ? 1 : 5; stopStopwatch(); const v = Math.max(1, Math.min(u === 'steps' ? 500 : u === 'seconds' ? 900 : 60, (e.sets[draft.s][u] || 0) + dir * by)); e.sets.slice(draft.s).forEach(s => { s[u] = v; }); document.querySelector('#num').textContent = v; const b = document.querySelector('[data-a=watch]'); if (b) b.textContent = 'Uruchom stoper'; saveDraft(); };
const saveSeason = () => store.set('hwt2-season', season);
const showErr = (id, text) => { const e = document.querySelector(id); if (text) e.textContent = text; e.hidden = false; };
const A = {
  tab: v => { tab = v; render(); }, monthstep: v => { const r = range(), m = r.kind === 'm' ? monthStep(r.m, +v) : monthKey(dayKey()); if (m <= monthKey(dayKey())) rangeSel = m === monthKey(dayKey()) ? '' : m; render(true); },
  season: v => { beginSeason(v); render(); A.level(); },
  energy: v => { if (draft) { begin({ ex: [1] }); return; } const n = m => minutesText(estimate(programWorkout(m, v).ex) + (settings.warm ? (m === 'short' ? 1 : Math.round((seconds(WARM) + seconds(COOL)) / 60)) : 0)), tip = coach(), row = (m, t, d) => `<button class="choice" data-a="go2" data-v="${m}${v ? `|${v}` : ''}" aria-pressed="${!tip.ask && tip.mode === m}"><b>${t}${!tip.ask && tip.mode === m ? ' (propozycja trenera)' : ''}</b><span class="mute">${d}, około ${n(m)}</span></button>`; openSheet(`<h2>Ile masz dziś energii?</h2>${tip.mode === 'rest' && !tip.ask ? `<p class="note">${esc(tip.text)}</p>` : ''}${settings.why && object(health.checkins[dayKey()]).energy <= 2 ? `<p class="soft">Twój powód: ${esc(settings.why)}</p>` : ''}${row('full', 'Dużo', season.easier || longBreak() ? 'Trening z planu, lżejszy o jedną serię' : 'Pełny trening')}${planSets() > 1 && !season.easier && !longBreak() ? row('mid', 'Średnio', 'Jedna seria mniej') : ''}${row('short', 'Mało energii lub czasu', 'Cztery ćwiczenia po jednej serii')}<button class="btn line" data-a="restday">Dziś odpoczywam</button>${closeBtn}`); },
  go2: v => { const [m, id] = v.split('|'); sheet.close(); begin(programWorkout(m, id)); },
  restday: () => message('Odpoczynek też jest częścią planu', 'Jeśli w tym tygodniu zabraknie treningu, tydzień po prostu się powtórzy. Gdy masz ochotę na lekki ruch, wystarczy krótki spacer.'),
  addmove: () => openSheet(`<h2>Dodaj ruch</h2>${walk || tmRun ? '' : '<button class="choice" data-a="tm"><b>Bieżnia</b><span class="mute">Kroki, marsz, interwały lub bieg</span></button><button class="choice" data-a="walkgo"><b>Ruszam na spacer</b><span class="mute">Włącz licznik czasu i kroków</span></button>'}<button class="choice" data-a="activity"><b>Wpisz ręcznie</b><span class="mute">Spacer, bieg, bieżnia, rower lub joga</span></button><button class="choice" data-a="shot" data-v="activity"><b>Odczytaj zrzut z zegarka</b><span class="mute">Czas, dystans, kroki, kalorie i tętno</span></button><button class="choice" data-a="steps"><b>Wpisz kroki z całego dnia</b><span class="mute">Suma z telefonu lub zegarka</span></button>${closeBtn}`),
  walkgo: () => { sheet.close(); startWalk(); },
  programs: () => { const now = seasonOn() && (season.program || 'powrot'); openSheet(`<h2>Wybierz program</h2><p class="soft">Nowy program zaczyna się od pierwszego tygodnia. Historia, ciężary i powtórzenia zostają.</p>${Object.entries(PROGRAMS).map(([id, p]) => `<button class="choice" data-a="programask" data-v="${id}"><b>${p.name}${id === now ? ' (teraz)' : ''}</b><span class="mute">${p.time}. ${p.about}</span></button>`).join('')}${closeBtn}`); },
  programask: v => ask(`Zacząć program ${PROGRAMS[v].name}?`, programDone() ? 'Obecny program trafi do ukończonych.' : `Obecny program zatrzyma się na tygodniu ${season.week} i trafi do listy wcześniejszych programów.`, 'programok', v, 'Zacznij od dziś'),
  programok: v => { beginSeason(dayKey(), v); sheet.close(); tab = 'home'; render(); },
  own: v => { const p = plans[+v], ex = structuredClone(array(p.ex)).filter(e => Array.isArray(e.sets) && e.sets.length); ex.forEach(e => { e.type = e.type || 'reps'; e.exId = BY_NAME[e.name]; e.sets.forEach(s => { s.done = false; }); }); begin({ name: p.name, focus: p.focus || '', ex }); },
  resume: () => { if (!draft.resumeAt) startClock(); view = draft.finished ? 'finish' : draft.stage || (draft.resting && draft.restEnd > Date.now() ? 'rest' : 'work'); if (draft.stage && !draft.finished) startGuided(draft.stage === 'warm' ? WARM : COOL); keepAwake(); render(); },
  week: v => { season.week = Math.max(1, Math.min(program().weeks.length, season.week + +v)); season.repeat = false; season.done = false; saveSeason(); render(true); },
  gnext: () => guidedNext(view === 'warm' ? WARM : COOL), gskip: () => guidedNext(view === 'warm' ? WARM : COOL, true),
  less: () => changeNum(-1), more: () => changeNum(1), watch: (v, b) => runStopwatch(b),
  load: v => openLoad(v), loadset: v => { const [k, x] = v.split('|'); if (k === 'kg') loadTmp.kg = +x; else if (k === 'band') loadTmp.band = x; else if (k === 'tempo') loadTmp.tempo = !loadTmp.tempo; else if (k === 'ex') { const e = EX[x]; Object.assign(loadTmp, { exId: x, kg: e.kg ? weightList()[0] : 0, reps: e.time || e.base || 8, tempo: false }); } else { const by = k === 'reps' && EX[loadTmp.exId]?.time ? 5 : 1, [lo, hi] = k === 'sets' ? [1, 8] : [1, 300]; loadTmp[k] = Math.max(lo, Math.min(hi, loadTmp[k] + x * by)); } drawLoad(); },
  loadown: () => { const k = Math.round(numberIn('#kgown') * 100) / 100; if (!(k >= 0.5 && k <= 100)) return showErr('#kgerr'); if (!settings.weights.includes(k)) { settings.weights = [...settings.weights, k].sort((a, b) => a - b); store.set('hwt2-settings', settings); } loadTmp.kg = k; drawLoad(); },
  loadok: () => saveLoad(),
  level: () => openSheet(`<h2>Jak trudno ma być?</h2><p class="soft">Poziom ustawia warianty, ciężary, powtórzenia i serie. Każde ćwiczenie możesz potem zmienić osobno.</p>${Object.entries(LEVELS).map(([n, l]) => `<button class="choice" data-a="levelok" data-v="${n}" aria-pressed="${lvl() === +n}"><b>${l.name}${lvl() === +n ? ' (teraz)' : ''}</b><span class="mute">${l.about}</span></button>`).join('')}${season && Object.keys(season.levels).length ? '<p class="mute">Zmiana poziomu ustawi od nowa Twoje ciężary i warianty w programie. Historia zostanie.</p>' : ''}${closeBtn}`),
  levelok: v => { const changed = lvl() !== +v; settings.level = +v; store.set('hwt2-settings', settings); if (season && changed) { season.levels = {}; season.easier = false; saveSeason(); } sheet.close(); render(true); if (!weightKg() && season && !seasonLogs().length) A.settings(); },
  weights: () => openSheet(`<h2>Twoje hantle</h2><p class="soft">Wpisz ciężary pojedynczych hantli. Aplikacja będzie proponować kolejny ciężar z tej listy.</p>${field('gl', 'Ciężary w kilogramach, oddzielone średnikiem', settings.weights.map(k => pl(k, 2)).join('; '), 'text')}<p class="err" id="glerr" hidden>Wpisz co najmniej jeden ciężar od 0,5 do 100 kg, na przykład: 2; 5; 7,5.</p><button class="btn" data-a="weightsok">Zapisz</button>${closeBtn}`),
  weightsok: () => { const list = document.querySelector('#gl').value.split(/[;\s]+/).filter(Boolean).map(x => +x.replace(',', '.')); if (!list.length || list.some(k => !(k >= 0.5 && k <= 100))) return showErr('#glerr'); settings.weights = [...new Set(list)].sort((a, b) => a - b); store.set('hwt2-settings', settings); sheet.close(); render(true); },
  up: () => { const e = cur(), u = upgrade(e); if (!u) return; if (u.kg || u.tempo) { e.sets.forEach(s => { if (u.kg) s.kg = u.kg; s.reps = 8; }); e.tempo = !!u.tempo; e.up = false; } else { season.levels[e.slot] = { id: u.next }; draft.ex[draft.i] = makeExercise(e.slot, e.sets.length); } saveDraft(); render(true); },
  how: () => { const e = cur(), lv = EX[idOf(e)]; openSheet(`<h2>${esc(nm(e.name))}</h2>${artPair(e.name)}${artNote(e.name) ? `<p class="note">${artNote(e.name)}</p>` : ''}<ol>${(lv ? lv.how : ['Ustaw ciało stabilnie i wykonuj ruch bez szarpania.', 'Utrzymuj kontrolę oraz swobodny oddech.']).map(t => `<li>${t}</li>`).join('')}</ol><p class="soft">${e.type === 'time' ? 'Zakończ, gdy zaczynasz tracić pozycję.' : `Zakończ serię, gdy masz jeszcze siłę na ${LEVELS[lvl()].reserve} powtórzenia.`}</p><p class="mute">Przerwij ćwiczenie, jeśli poczujesz ból, zawroty głowy lub inne niepokojące objawy.</p>${closeBtn}`); },
  swap: () => { const e = cur(), id = idOf(e), used = draft.ex.map(idOf), g = e.group, list = [...new Set([...(SWAP[id] || []), ...(e.slot ? [e.slot] : [])])].filter(x => x !== id && !used.includes(x)), all = list.length ? list : Object.keys(EX).filter(x => EX[x].group === g && x !== id && !used.includes(x)); openSheet(`<h2>Zamień ćwiczenie</h2><p class="soft">${draft.program ? 'Wybrane ćwiczenie zostanie także w kolejnych treningach. Możesz do niego wrócić w ten sam sposób.' : 'Zamiana dotyczy tylko dzisiejszego treningu.'}</p>${all.map(x => `<button class="pickrow" data-a="swapok" data-v="${x}">${artMini(EX[x].name)}<span><b>${nm(EX[x].name)}</b><span class="mute">${capital(names(MUSCLES[x][0]))}</span></span></button>`).join('') || '<p class="soft">Nie ma teraz podobnego ćwiczenia, którego nie wykonujesz w tym treningu.</p>'}${closeBtn}`); },
  swapok: v => { const e = cur(), n = e.sets.length; if (e.slot) { season.levels[e.slot] = { id: v }; saveSeason(); draft.ex[draft.i] = makeExercise(e.slot, n); } else { const x = newExercise(EX[v].name); x.exId = v; x.sets = Array.from({ length: n }, () => ({ ...x.sets[0] })); draft.ex[draft.i] = x; } draft.s = 0; saveDraft(); sheet.close(); render(); },
  set: completeSet, skip: () => { draft.s = cur().sets.length - 1; if (advance()) saveDraft(); render(); },
  plus: () => { draft.restEnd += 15000; draft.restLen = Math.max(draft.restLen, (draft.restEnd - Date.now()) / 1000); saveDraft(); }, go: () => { view = 'work'; render(); },
  leave: () => openSheet(`<h2>Chcesz przerwać trening?</h2><button class="btn" data-a="pause">Wrócę do niego później</button>${doneSets(draft) ? '<button class="btn line" data-a="end">Zakończ i zapisz to, co zrobiłam</button>' : ''}<button class="btn line" data-a="drop">Usuń ten trening</button><button class="btn line" data-a="close">Ćwiczę dalej</button>`),
  pause: () => { sheet.close(); stopClock(); saveDraft(); view = null; tab = 'home'; releaseWake(); render(); }, end: () => { sheet.close(); finishDraft(); saveDraft(); render(); }, drop: () => { sheet.close(); dropDraft(); render(); },
  feel: v => { feel = +v; draft.effort = 0; const y = window.scrollY; finish(); window.scrollTo(0, y); }, save: saveWorkout,
  watchdata: (v, b, found = {}) => openSheet(`<h2>Dane z zegarka</h2><button class="btn line" data-a="shot" data-v="workout">Odczytaj ze zrzutu ekranu</button><div class="two">${field('dk', 'Kalorie aktywne', found.kcal || draft.kcal, 'numeric')}${field('db', 'Średnie tętno', found.bpm || draft.bpm, 'numeric')}</div>${field('dn', 'Notatka', draft.notes, 'text')}<p class="err" id="derr" hidden>Kalorie mogą wynosić najwyżej 5000, a tętno od 30 do 240.</p><button class="btn" data-a="watchok">Zapisz dane</button>${closeBtn}`),
  watchok: () => { const k = Math.round(numberIn('#dk')), b = Math.round(numberIn('#db')); if (k < 0 || k > 5000 || (b && (b < 30 || b > 240))) return showErr('#derr'); draft.kcal = k; draft.bpm = b; draft.notes = document.querySelector('#dn').value.slice(0, 300); saveDraft(); sheet.close(); finish(); },
  walkstart: startWalk, walkview: () => { view = 'walk'; keepAwake(); render(); listenMotion(); }, walkhide: () => { store.set('hwt2-walk', walk); view = null; releaseWake(); render(); },
  walkend: () => { const m = Math.max(1, Math.min(600, Math.round((Date.now() - walk.started) / 60000))), steps = walk.steps; walk = null; store.del('hwt2-walk'); window.removeEventListener('devicemotion', onMotion); motionOn = false; view = null; tab = 'home'; releaseWake(); render(); activitySheet({ kind: 'Spacer', minutes: m, steps }, 'Zapisz spacer'); },
  activity: () => activitySheet(), activityedit: v => { const w = walks.find(x => String(x.id) === v); if (w) activitySheet({ ...w, date: String(w.date).slice(0, 10) }, 'Edytuj aktywność'); },
  activityok: v => { const m = Math.round(numberIn('#amin')), date = document.querySelector('#adate').value; if (!(m >= 1 && m <= 600) || !date || date > dayKey()) return showErr('#aerr'); const km = Math.max(0, numberIn('#akm')), old = walks.find(x => String(x.id) === v), w = { incline: 0, effort: '', note: '', ...(old || {}), id: old ? old.id : uid(), date, kind: document.querySelector('#akind').value, minutes: m, km, steps: Math.max(0, Math.round(numberIn('#asteps'))), speed: km ? +(km * 60 / m).toFixed(1) : 0, kcal: Math.max(0, Math.round(numberIn('#akcal'))), bpm: Math.max(0, Math.round(numberIn('#abpm'))) }; if (old && w.steps !== old.steps) delete w.stepsEst; walks = old ? walks.map(x => (x === old ? w : x)) : [...walks, w]; saveWalks(); sheet.close(); render(true); },
  walkdel: v => { walks = walks.filter(x => String(x.id) !== v); saveWalks(); sheet.close(); render(true); },
  shot: v => pickShot(v),
  steps: (v, b, found) => { const d = { ...(days[dayKey()] || {}), ...(found || {}) }; openSheet(`<h2>Kroki i kalorie z całego dnia</h2><div class="two">${field('ss', 'Kroki dziś', d.steps || stepsOn(dayKey()), 'numeric')}${field('sk', 'Kalorie aktywne z zegarka', d.kcal, 'numeric')}</div><p class="mute">Wpisz sumę z całego dnia. Zastąpi ona kroki zapisane przy spacerach.</p><button class="btn line" data-a="shot" data-v="day">Odczytaj ze zrzutu ekranu</button><button class="btn" data-a="stepsok">Zapisz</button><button class="btn line" data-a="paste">Wklej ze schowka</button><p class="err" id="serr" hidden></p>${HEALTH_HELP}${closeBtn}`); },
  stepsok: () => { const s = Math.round(numberIn('#ss')), k = Math.round(numberIn('#sk')); if (s < 0 || s > 150000 || k < 0 || k > 10000) return showErr('#serr', 'Sprawdź liczby. Kroki mogą wynosić najwyżej 150 000, a kalorie 10 000.'); if (s || k) days[dayKey()] = { steps: s, kcal: k }; else delete days[dayKey()]; store.set('hwt2-days', days); sheet.close(); render(true); },
  paste: async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch { return showErr('#serr', 'Telefon nie pozwolił odczytać schowka. Wpisz liczby ręcznie.'); } const found = parseHealth(t); if (!found.length) return showErr('#serr', 'W schowku nie ma danych w postaci: kroki 6543 kcal 320.'); found.forEach(f => { const o = days[f.date] || {}; days[f.date] = { steps: f.steps || o.steps || 0, kcal: f.kcal || o.kcal || 0 }; }); store.set('hwt2-days', days); sheet.close(); render(true); },
  settings: () => openSheet(`<h2>Waga i cel kroków</h2>${field('gw', 'Waga w kilogramach (nieobowiązkowo)', weightKg() ? pl(weightKg()) : '')}<p class="mute">Waga służy tylko do szacowania kalorii i zostaje w Twoim telefonie.</p>${field('gs', 'Dzienny cel kroków', settings.stepGoal, 'numeric')}<p class="err" id="gerr" hidden>Wpisz wagę od 30 do 250 kg i cel od 1000 do 50 000 kroków.</p><button class="btn" data-a="settingsok">Zapisz</button>${closeBtn}`),
  settingsok: () => { const kg = numberIn('#gw'), g = Math.round(numberIn('#gs')); if ((kg && (kg < 30 || kg > 250)) || g < 1000 || g > 50000) return showErr('#gerr'); settings.stepGoal = g; store.set('hwt2-settings', settings); if (kg && kg !== weightKg()) addMeasure({ kg }); sheet.close(); render(true); },
  toggle: v => { settings[v] = !settings[v]; store.set('hwt2-settings', settings); render(true); },
  measure: () => openSheet(`<h2>Dodaj pomiar</h2>${field('mw', 'Obwód talii w centymetrach')}${field('mk', 'Waga w kilogramach (nieobowiązkowo)')}<p class="err" id="merr" hidden>Wpisz talię od 40 do 200 cm lub wagę od 30 do 250 kg.</p><button class="btn" data-a="measureok">Zapisz pomiar</button>${closeBtn}`),
  measureok: () => { const waist = numberIn('#mw'), kg = numberIn('#mk'); if ((!waist && !kg) || (waist && (waist < 40 || waist > 200)) || (kg && (kg < 30 || kg > 250))) return showErr('#merr'); addMeasure({ ...(waist && { waist }), ...(kg && { kg }) }); sheet.close(); render(true); },
  unmeasure: () => { measures = [...measures].sort((a, b) => (a.date < b.date ? -1 : 1)).slice(0, -1); store.set('hwt2-measures', measures); render(true); },
  older: () => { histN += 30; render(true); }, log: logSheet, logok: v => { const l = logs.find(x => String(x.id) === v), k = Math.max(0, Math.min(5000, Math.round(numberIn('#lk')))); if (k !== (+l.kcal || 0)) { l.kcal = k; l.kcalSource = 'watch'; } l.bpm = Math.max(0, Math.min(240, Math.round(numberIn('#lb')))); l.notes = document.querySelector('#ln').value.slice(0, 300); saveLogs(); sheet.close(); render(true); },
  logdel: v => ask('Usunąć ten trening?', 'Tej zmiany nie można cofnąć.', 'logdelok', v, 'Usuń trening'), logdelok: v => { logs = logs.filter(x => String(x.id) !== v); saveLogs(); sheet.close(); render(true); },
  edit: v => { const p = v === 'new' ? { id: uid(), name: '', focus: 'Własny trening', minutes: 0, ex: [] } : structuredClone(plans[+v]); editing = { ...p, ex: array(p.ex).filter(e => Array.isArray(e.sets)), index: v }; view = 'edit'; render(); },
  editcancel: () => { editing = null; view = null; render(); }, editdelete: () => ask('Usunąć ten trening z listy?', 'Historia wykonanych treningów zostanie.', 'editdeleteok', '', 'Usuń'), editdeleteok: () => { plans.splice(+editing.index, 1); store.set('hwt-plans', plans); sheet.close(); A.editcancel(); },
  editsave: () => { syncEdit(); if (!editing.name.trim() || !editing.ex.length) return showErr('#eerr', !editing.name.trim() ? 'Nadaj treningowi nazwę.' : 'Dodaj co najmniej jedno ćwiczenie.'); const { index, ...p } = editing; p.name = p.name.trim().slice(0, 60); p.minutes = estimate(p.ex); if (index === 'new') plans.push(p); else plans[+index] = p; store.set('hwt-plans', plans); A.editcancel(); },
  exup: v => { syncEdit(); const i = +v; [editing.ex[i - 1], editing.ex[i]] = [editing.ex[i], editing.ex[i - 1]]; render(true); }, exdel: v => { syncEdit(); editing.ex.splice(+v, 1); render(true); },
  library: () => { syncEdit(); openSheet(`<h2>Biblioteka ćwiczeń</h2><label>Szukaj po nazwie, partii lub sprzęcie<input id="lq" type="search" data-input="lib" autocomplete="off"></label><div id="llist">${libraryList()}</div>${closeBtn}`); }, libadd: v => { editing.ex.push(newExercise(v)); sheet.close(); render(true); },
  export: exportData, csv: exportCSV, import: importData, importok: applyImport, close: () => sheet.close()
};
function addMeasure(m) {
  const same = measures.find(x => x.date === dayKey()) || {};
  measures = [...measures.filter(x => x.date !== dayKey()), { waist: 0, kg: 0, ...same, date: dayKey(), ...m }]; store.set('hwt2-measures', measures);
  if (m.kg) store.set('hwt-weights', [{ date: new Date().toISOString(), value: m.kg }, ...array(store.get('hwt-weights', []))]);
}
Object.assign(A, TM_ACTIONS, HEALTH_ACTIONS, STRENGTH_ACTIONS, LAB_ACTIONS, BODY_ACTIONS);
document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; unlockAudio(); A[b.dataset.a]?.(b.dataset.v, b); });
document.addEventListener('input', ev => { if (ev.target.dataset.input === 'lib') document.querySelector('#llist').innerHTML = libraryList(ev.target.value); });
document.addEventListener('change', ev => { if (ev.target.dataset.change === 'range') { const v = ev.target.value; rangeSel = v === monthKey(dayKey()) ? '' : v; render(true); return; } if (ev.target.dataset.change === 'lift') { liftName = ev.target.value; render(true); } });
render();
if ('serviceWorker' in navigator && !PREVIEW && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
