'use strict';
/* Bieżnia: cel kroków, spokojny marsz, interwały marszowe, marszobieg i bieg.
   Czas liczymy z zegara, więc zablokowanie ekranu go nie zatrzymuje. Dystans, kroki i kalorie są szacunkiem do poprawienia. */
const TM = { steps: ['Cel kroków', 'Podajesz liczbę kroków, a aplikacja wylicza czas.'], steady: ['Spokojny marsz', 'Stałe tempo, przy którym swobodnie rozmawiasz.'], walk: ['Interwały marszowe', 'Szybszy marsz na zmianę ze spokojnym.'], runwalk: ['Marszobieg', 'Krótkie odcinki biegu przeplatane marszem.'], run: ['Bieg ciągły', 'Jeden odcinek spokojnego biegu.'] };
// [odcinek szybszy w sekundach, odcinek spokojny, liczba powtórzeń]
const TM_WALK = [[60, 120, 5], [60, 90, 6], [90, 90, 6], [120, 90, 6], [120, 60, 7], [180, 60, 6]];
const TM_RUN = [[30, 120, 6], [60, 120, 6], [60, 90, 8], [90, 90, 7], [120, 90, 6], [180, 90, 5], [300, 120, 3], [480, 120, 2], [600, 60, 2]];
const TM_COLORS = { warm: '#4f7a94', easy: '#6f9130', steady: '#b9f24a', fast: '#e0a030', run: '#e0703a', cool: '#4f7a94' };
const TM_NAMES = { warm: 'Rozgrzewka', easy: 'Spokojny marsz', steady: 'Marsz', fast: 'Szybki marsz', run: 'Bieg', cool: 'Wyciszenie' };
const TM_CUES = { warm: 'Zacznij wolno i rozluźnij ramiona.', easy: 'Uspokój oddech.', steady: 'Powinnaś móc swobodnie rozmawiać.', fast: 'Oddychasz szybciej, ale mówisz krótkimi zdaniami.', run: 'Biegnij lekko, krótkim krokiem. Powinnaś móc powiedzieć krótkie zdanie.', cool: 'Zwalniaj stopniowo, nie zatrzymuj się nagle.' };
const isRun = m => m === 'runwalk' || m === 'run';
const tmSet = () => ({ min: 20, runMin: 15, steps: 3000, easy: 4, steady: 4.5, fast: 5.5, run: 7, incSteady: 0, incFast: 1, walkStep: 0, runStep: 0, ...object(settings.tm) });
const saveTm = x => { settings.tm = { ...object(settings.tm), ...x }; store.set('hwt2-settings', settings); };
let tmRun = store.get('hwt2-bieznia', null), tmCfg = null, tmDone = store.get('hwt2-bieznia-koniec', null);
const keepDone = d => { tmDone = d; if (d) store.set('hwt2-bieznia-koniec', d); else store.del('hwt2-bieznia-koniec'); };
const clockText = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const walkTitle = w => (w.mode && TM[w.mode] ? `Bieżnia: ${TM[w.mode][0].toLowerCase()}` : w.kind || 'Spacer');
// Wzory ACSM na zużycie tlenu przy marszu i biegu, przeliczone na MET
const tmMet = (k, v, inc) => { const s = v * 1000 / 60, g = inc / 100, run = k === 'run' || v >= 7.5; return ((run ? 0.2 * s + 0.9 * s * g : 0.1 * s + 1.8 * s * g) + 3.5) / 3.5; };
// Kroki na kilometr z własnych wpisów z zegarka, a gdy ich nie ma, wartość typowa
function stepsPerKm() { const l = walks.filter(w => +w.km >= 0.5 && +w.steps > 300 && !w.stepsEst && !isRun(w.mode) && w.kind !== 'Bieg').map(w => w.steps / w.km).filter(x => x > 900 && x < 2200).sort((a, b) => a - b); return l.length ? { n: l[Math.floor(l.length / 2)], own: true } : { n: 1350, own: false }; }
const tmTotals = list => { const sec = sum(list, p => p.sec), km = sum(list, p => p.v * p.sec / 3600), spk = stepsPerKm().n; return { sec, km, steps: Math.round(sum(list, p => p.v * p.sec / 3600 * (p.k === 'run' ? 1050 : spk)) / 50) * 50, met: sec ? sum(list, p => tmMet(p.k, p.v, p.inc) * p.sec) / sec : 0, inc: sec ? sum(list, p => p.inc * p.sec) / sec : 0 }; };

function tmPhases(c) {
  const p = (k, sec, v, inc = 0) => ({ k, sec: Math.round(sec), v, inc }), warm = c.mode === 'steady' || c.mode === 'steps' ? 180 : 300, start = p('warm', warm, c.easy), end = p('cool', warm === 180 ? 120 : 240, Math.min(c.easy, 3.5));
  if (c.mode === 'steady') return [start, p('steady', Math.max(60, c.min * 60 - start.sec - end.sec), c.steady, c.incSteady), end];
  if (c.mode === 'steps') { const left = c.steps / stepsPerKm().n - (start.sec * start.v + end.sec * end.v) / 3600; return [start, p('steady', Math.min(9000, Math.max(60, Math.ceil(left / c.steady * 60) * 60)), c.steady, c.incSteady), end]; }
  if (c.mode === 'run') return [start, p('run', c.runMin * 60, c.run), end];
  const [hard, soft, n] = (c.mode === 'walk' ? TM_WALK : TM_RUN)[c.mode === 'walk' ? c.walkStep : c.runStep], out = [start];
  for (let i = 0; i < n; i++) { out.push(c.mode === 'walk' ? p('fast', hard, c.fast, c.incFast) : p('run', hard, c.run)); if (i < n - 1) out.push(p('easy', soft, c.easy)); }
  return [...out, end];
}
const partText = s => (s < 60 ? `${s} s` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s / 60} min`);
const strip = (list, now = -1) => `<div class="tmstrip" aria-hidden="true">${list.map((p, i) => `<i style="flex:${p.sec};background:${TM_COLORS[p.k]}${now >= 0 && i !== now ? `;opacity:${i < now ? 0.25 : 0.65}` : ''}"></i>`).join('')}</div>`;
const tmAlarm = () => health.symptoms.find(s => s.date === dayKey() && isAlarm(s));
function tmSuggest() {
  const past = walks.filter(w => w.mode).map(w => ({ m: w.mode, d: daysBetween(String(w.date).slice(0, 10), dayKey()) })), hard = past.some(x => ['walk', 'runwalk', 'run'].includes(x.m) && x.d <= 1);
  if (coach().mode === 'rest' && health.checkins[dayKey()]) return ['steady', 'Dziś lepszy będzie spokojny marsz, bo potrzebujesz lżejszego dnia.'];
  if (past.filter(x => x.d < 60 && ['steady', 'steps'].includes(x.m)).length < 2) return ['steady', 'Zacznij od dwóch spokojnych marszów. Potem przyjdzie czas na interwały.'];
  return hard ? ['steady', 'Po szybszym treningu zrób dzień spokojnego marszu.'] : ['walk', 'Masz za sobą spokojne marsze, więc możesz zrobić interwały.'];
}
function tmChoose() {
  if (draft) return message('Masz rozpoczęty trening', 'Najpierw go zapisz albo przerwij, a potem włącz bieżnię.');
  if (tmDone) return tmSummary();
  if (walk) return message('Trwa spacer', 'Najpierw go zakończ, a potem włącz bieżnię.');
  const alarm = tmAlarm(); if (alarm) return message('Dziś bez bieżni', `Zapisałaś objaw: ${alarm.name.toLowerCase()}. Zanim wrócisz do ćwiczeń, skontaktuj się z lekarzem. Jeśli objaw jest nagły, silny lub narasta, zadzwoń pod 112.`);
  const [best, why] = tmSuggest(), t = tmSet(), extra = { walk: ` Poziom ${t.walkStep + 1} z ${TM_WALK.length}.`, runwalk: settings.runOk ? ` Poziom ${t.runStep + 1} z ${TM_RUN.length}.` : ' Najpierw krótkie pytanie o zdrowie.' };
  openSheet(`<h2>Bieżnia</h2><p class="soft">${why}</p>${Object.entries(TM).map(([k, [n, d]]) => `<button class="choice" data-a="tmmode" data-v="${k}" aria-pressed="${k === best}"><b>${n}${k === best ? ' · proponowane' : ''}</b><span class="mute">${d}${extra[k] || ''}</span></button>`).join('')}<button class="btn line" data-a="shot" data-v="activity">Mam zrzut z zegarka</button>${closeBtn}`);
}
function runGate(mode) {
  openSheet(`<h2>Zanim zaczniesz biegać</h2><p class="soft">Bieg obciąża kości i stawy mocniej niż marsz. Najpierw zapytaj lekarza, jeśli dotyczy Cię któryś z punktów:</p><ul class="tips"><li>Od ponad trzech miesięcy nie masz krwawienia i nie znasz przyczyny lub jesteś w trakcie diagnostyki.</li><li>Masz małą gęstość kości albo miałaś złamanie przeciążeniowe.</li><li>Chorujesz na serce, masz ból w klatce, omdlenia lub zawroty głowy.</li><li>Jesteś w ciąży lub możesz być w ciąży.</li><li>Boli Cię staw, ścięgno albo kręgosłup.</li></ul>${bleedLate() ? '<p class="warnline">W kalendarzu masz przerwę dłuższą niż 90 dni. Do rozmowy z lekarzem wybierz interwały marszowe.</p>' : ''}<button class="btn" data-a="tmmode" data-v="walk">Wybieram interwały marszowe</button><button class="btn line" data-a="runok" data-v="${mode}">Nic z listy mnie nie dotyczy lub mam zgodę lekarza</button>${closeBtn}`);
}
function drawTm() {
  const c = tmCfg, list = tmPhases(c), t = tmTotals(list), spk = stepsPerKm(), row = (k, label, text) => `<div class="stepper"><span>${label}</span><button class="round small" data-a="tmstep" data-v="${k}|-1" aria-label="Mniej: ${label}">−</button><b>${text}</b><button class="round small" data-a="tmstep" data-v="${k}|1" aria-label="Więcej: ${label}">+</button></div>`, kmh = v => pl(v), inter = c.mode === 'walk' ? TM_WALK[c.walkStep] : c.mode === 'runwalk' ? TM_RUN[c.runStep] : null, top = sheet.open ? sheet.scrollTop : 0;
  const ran = isRun(c.mode) && walks.some(w => (isRun(w.mode) || w.kind === 'Bieg') && daysBetween(String(w.date).slice(0, 10), dayKey()) <= 1);
  openSheet(`<h2>${TM[c.mode][0]}</h2>${inter ? `<p class="soft">${plural(inter[2], 'odcinek', 'odcinki', 'odcinków')} po ${partText(inter[0])} ${c.mode === 'walk' ? 'szybszego marszu' : 'biegu'}, a między nimi ${partText(inter[1])} spokojnego marszu.</p>` : `<p class="soft">${TM[c.mode][1]}</p>`}${ran ? '<p class="warnline">Wczoraj lub dziś był już bieg. Zrób co najmniej dzień przerwy od biegania.</p>' : ''}${strip(list)}
    <div class="three tmsum"><div><b>${Math.round(t.sec / 60)} min</b><span class="mute">razem</span></div><div><b>${pl(t.km)} km</b><span class="mute">szacunek</span></div><div><b>${pl(t.steps, 0)}</b><span class="mute">kroków</span></div></div>
    <p class="mute">Przypnij klips bezpieczeństwa. Przerwij przy bólu w klatce, zawrotach głowy, duszności lub ostrym bólu.</p>
    <button class="btn" data-a="tmgo">Start</button><h3 style="margin-top:18px">Ustawienia</h3>
    ${c.mode === 'steps' ? row('steps', 'Kroki', pl(c.steps, 0)) : ''}${c.mode === 'steady' ? row('min', 'Czas', `${c.min} min`) : ''}${c.mode === 'run' ? row('runMin', 'Czas biegu', `${c.runMin} min`) : ''}${inter ? row(c.mode === 'walk' ? 'walkStep' : 'runStep', 'Poziom', (c.mode === 'walk' ? c.walkStep : c.runStep) + 1) : ''}
    ${['steps', 'steady'].includes(c.mode) ? row('steady', 'Prędkość, km/h', kmh(c.steady)) + row('incSteady', 'Nachylenie, %', c.incSteady) : ''}${c.mode === 'walk' ? row('fast', 'Szybki marsz, km/h', kmh(c.fast)) + row('incFast', 'Nachylenie, %', c.incFast) : ''}${isRun(c.mode) ? row('run', 'Bieg, km/h', kmh(c.run)) : ''}${row('easy', 'Spokojny marsz, km/h', kmh(c.easy))}
    <p class="mute">Dobierz prędkość do siebie. ${TM_CUES[c.mode === 'walk' ? 'fast' : isRun(c.mode) ? 'run' : 'steady']} ${spk.own ? 'Kroki wyliczam na podstawie Twoich wcześniejszych wpisów.' : 'Kroki wyliczam z typowej długości kroku. Po pierwszym wpisie z zegarka szacunek się poprawi.'}</p>
    <button class="toggle" role="switch" aria-checked="${!!settings.voice}" data-a="tmvoice"><span>Komunikaty głosowe</span><i></i></button>${closeBtn}`); sheet.scrollTop = top;
}
const saveRun = () => (tmRun ? store.set('hwt2-bieznia', tmRun) : store.del('hwt2-bieznia'));
function say(text) { if (!settings.voice) return; try { const u = new SpeechSynthesisUtterance(text); u.lang = 'pl-PL'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* brak głosu */ } }
const sayPhase = p => say(`${TM_NAMES[p.k]}. ${pl(p.v)} kilometra na godzinę${p.inc ? `, nachylenie ${p.inc} procent` : ''}. ${partText(p.sec).replace(/ min/g, ' minut').replace(/ s$/, ' sekund')}.`);
// Odcinki zapisujemy z rzeczywistą prędkością, także po zmianie w trakcie i po przerwie
const tmLog = until => { const p = tmRun.phases[tmRun.i], sec = (until - tmRun.from) / 1000; if (sec > 0) tmRun.log.push({ k: p.k, sec, v: p.v, inc: p.inc }); tmRun.from = until; };
function tmStart() {
  saveTm(tmCfg); const { mode } = tmCfg, phases = tmPhases(tmCfg), now = Date.now();
  tmRun = { mode, step: mode === 'walk' ? tmCfg.walkStep : tmCfg.runStep, phases, i: 0, from: now, end: now + phases[0].sec * 1000, left: 0, paused: false, log: [], started: now }; saveRun(); sheet.close(); view = 'tm'; keepAwake(); render(); sayPhase(phases[0]);
}
function tmNext(at) { tmLog(at); tmRun.i++; if (tmRun.i >= tmRun.phases.length) return tmFinish(); tmRun.end = at + tmRun.phases[tmRun.i].sec * 1000; saveRun(); return true; }
function tmTick() {
  if (!tmRun) return; let moved = false;
  while (tmRun && !tmRun.paused && Date.now() >= tmRun.end) { moved = true; if (!tmNext(tmRun.end)) return; }
  if (moved) { beep(); sayPhase(tmRun.phases[tmRun.i]); if (view === 'tm') return render(true); }
  const left = Math.max(0, Math.ceil((tmRun.paused ? tmRun.left : tmRun.end - Date.now()) / 1000)), el = document.querySelector('#tmleft'), mini = document.querySelector('#tmmini'); if (el) { el.textContent = clockText(left); el.classList.toggle('soon', left <= 5 && !tmRun.paused); }
  if (el) { const live = tmRun.paused ? 0 : (Date.now() - tmRun.from) / 1000, p = tmRun.phases[tmRun.i], t = tmTotals([...tmRun.log, { ...p, sec: live }]); document.querySelector('#tmtime').textContent = clockText(t.sec); document.querySelector('#tmkm').textContent = pl(t.km, 2); document.querySelector('#tmst').textContent = pl(t.steps, 0); }
  if (mini) mini.textContent = `${tmRun.paused ? 'Pauza' : TM_NAMES[tmRun.phases[tmRun.i].k]}, ${clockText(left)}`;
}
setInterval(tmTick, 250);
function tmScreen() {
  const p = tmRun.phases[tmRun.i], next = tmRun.phases[tmRun.i + 1];
  app.innerHTML = `<div class="page full tmpage"><div class="row"><span class="acts2"><button class="text plain" data-a="tmstop">Zakończ</button><button class="text plain" data-a="tmhide">Schowaj</button></span><span class="soft">Etap ${tmRun.i + 1} z ${tmRun.phases.length}</span></div>${strip(tmRun.phases, tmRun.i)}
    <h1 style="color:${p.k === 'warm' || p.k === 'cool' ? '#8fbdd8' : p.k === 'easy' ? '#b9f24a' : TM_COLORS[p.k]}">${tmRun.paused ? 'Pauza' : TM_NAMES[p.k]}</h1><div class="big clock tmclock" id="tmleft" role="timer"></div><p class="soft tmcue">${tmRun.paused ? 'Zatrzymaj też bieżnię.' : TM_CUES[p.k]}</p>
    <div class="tmspeed"><span class="mute">Ustaw na bieżni</span><div class="stepper"><span><b>${pl(p.v)}</b> km/h</span><button class="round small" data-a="tmv" data-v="-0.5" aria-label="Wolniej o pół kilometra na godzinę">−</button><button class="round small" data-a="tmv" data-v="0.5" aria-label="Szybciej o pół kilometra na godzinę">+</button></div><div class="stepper"><span><b>${pl(p.inc)}</b> % nachylenia</span><button class="round small" data-a="tminc" data-v="-1" aria-label="Mniejsze nachylenie">−</button><button class="round small" data-a="tminc" data-v="1" aria-label="Większe nachylenie">+</button></div></div>
    <div class="three tmsum"><div><b id="tmtime"></b><span class="mute">czas</span></div><div><b id="tmkm"></b><span class="mute">km, szacunek</span></div><div><b id="tmst"></b><span class="mute">kroki, szacunek</span></div></div>
    <p class="soft tmnext">${next ? `Potem: ${TM_NAMES[next.k].toLowerCase()}, ${partText(next.sec)}, ${pl(next.v)} km/h` : 'To ostatni etap.'}</p><div class="two"><button class="btn" data-a="tmpause">${tmRun.paused ? 'Wznów' : 'Pauza'}</button><button class="btn line" data-a="tmskip">Następny etap</button></div></div>`; tmTick();
}
function tmFinish() {
  if (tmRun.i < tmRun.phases.length && !tmRun.paused) tmLog(Math.min(Date.now(), tmRun.end));
  const r = tmRun, t = tmTotals(r.log), hard = l => sum(l.filter(p => p.k === 'fast' || p.k === 'run'), p => p.sec), plan = hard(r.phases); tmRun = null; saveRun(); view = null; tab = 'home'; releaseWake();
  if (t.sec < 60) { render(); message('Sesja była krótsza niż minuta', 'Nie zapisałem jej w historii.'); return false; }
  keepDone({ ...t, mode: r.mode, step: r.step, day: dayKey(new Date(r.started)), full: !plan || hard(r.log) >= plan * 0.9, hard: Math.round(hard(r.log)), feel: 1, minutes: Math.max(1, Math.round(t.sec / 60)) }); render(); beep(); say('Koniec. Dobra robota.'); tmSummary(); return false;
}
function tmSummary(got = {}) {
  const d = tmDone; if (!d) return;
  openSheet(`<h2>${TM[d.mode][0]} za Tobą</h2><p class="soft">${got.info || 'Czas zmierzyła aplikacja. Dystans i kroki to szacunek, więc popraw je według bieżni lub zegarka.'}</p><button class="btn line" data-a="shot" data-v="tm">Uzupełnij ze zrzutu z zegarka</button><div class="two">${field('tdmin', 'Czas (min)', got.minutes || d.minutes, 'numeric')}${field('tdkm', 'Dystans (km)', got.km || +d.km.toFixed(2))}${field('tdst', 'Kroki', got.steps || d.steps, 'numeric')}${field('tdk', 'Kalorie z zegarka', got.kcal, 'numeric')}${field('tdb', 'Średnie tętno', got.bpm, 'numeric')}</div><h3>Jak było?</h3><div class="three" style="margin:10px 0 14px">${['Za łatwo', 'W sam raz', 'Za trudno'].map((x, i) => `<button class="pick" data-a="tmfeel" data-v="${i}" aria-pressed="${d.feel === i}">${x}</button>`).join('')}</div><p class="err" id="tderr" hidden>Podaj czas od 1 do 600 minut.</p><button class="btn" data-a="tmsave">Zapisz</button><button class="btn line" data-a="tmdrop">Nie zapisuj</button>`);
}
// Po dwóch pełnych sesjach bez oceny „za trudno” poziom rośnie, a po dwóch trudnych z rzędu spada
function tmProgress(d) {
  const key = d.mode === 'walk' ? 'walk' : d.mode === 'runwalk' ? 'run' : ''; if (!key) return '';
  const list = key === 'walk' ? TM_WALK : TM_RUN, t = tmSet(), step = d.step; let good = t[`${key}Good`] || 0, bad = t[`${key}Bad`] || 0, now = step, text = '';
  if (d.feel === 2) { bad++; good = 0; } else if (d.full) { good += 1; bad = 0; }
  if (good >= 2 && step < list.length - 1) { now++; good = 0; text = `Następnym razem spróbujesz poziomu ${now + 1}.`; } else if (bad >= 2 && step > 0) { now--; bad = 0; text = `Następnym razem wróć do poziomu ${now + 1}. To normalna część treningu.`; } else if (good >= 2) text = key === 'run' ? 'To najwyższy poziom. Możesz spróbować spokojnego biegu ciągłego.' : 'To najwyższy poziom. Możesz wydłużyć marsz lub zwiększyć nachylenie.'; else if (d.feel !== 2 && d.full) text = 'Powtórz ten poziom jeszcze raz, a potem przejdziesz dalej.'; else text = 'Zostań na tym poziomie. Możesz też zmniejszyć prędkość.';
  saveTm({ [`${key}Step`]: now, [`${key}Good`]: good, [`${key}Bad`]: bad }); return text;
}
const TM_LIMITS = { steps: [1000, 20000, 500], min: [10, 120, 5], runMin: [5, 60, 5], easy: [2, 6, 0.5], steady: [2, 7, 0.5], fast: [3, 8, 0.5], run: [5, 14, 0.5], incSteady: [0, 12, 1], incFast: [0, 12, 1], walkStep: [0, TM_WALK.length - 1, 1], runStep: [0, TM_RUN.length - 1, 1] };
const tmChange = (key, d) => { if (!tmRun) return; if (!tmRun.paused) tmLog(Math.min(Date.now(), tmRun.end)); const k = tmRun.phases[tmRun.i].k, lim = key === 'v' ? [1, 16] : [0, 15]; tmRun.phases.forEach((p, i) => { if (i >= tmRun.i && p.k === k) p[key] = Math.max(lim[0], Math.min(lim[1], p[key] + d)); }); saveRun(); render(true); };
const TM_ACTIONS = {
  tm: () => (tmRun ? TM_ACTIONS.tmview() : tmChoose()), tmview: () => { if (!tmRun) return; view = 'tm'; keepAwake(); render(); }, tmhide: () => { view = null; tab = 'home'; render(); },
  tmmode: v => { if (isRun(v) && !settings.runOk) return runGate(v); tmCfg = { ...tmSet(), mode: v }; drawTm(); sheet.scrollTop = 0; }, runok: v => { settings.runOk = dayKey(); store.set('hwt2-settings', settings); TM_ACTIONS.tmmode(v); },
  tmstep: v => { const [k, d] = v.split('|'), [lo, hi, by] = TM_LIMITS[k]; tmCfg[k] = Math.max(lo, Math.min(hi, tmCfg[k] + by * +d)); drawTm(); }, tmvoice: () => { settings.voice = !settings.voice; store.set('hwt2-settings', settings); say('Komunikaty głosowe są włączone.'); drawTm(); }, tmgo: tmStart,
  tmpause: () => { const now = Date.now(); if (tmRun.paused) { tmRun.paused = false; tmRun.from = now; tmRun.end = now + tmRun.left; } else { tmLog(Math.min(now, tmRun.end)); tmRun.left = Math.max(0, tmRun.end - now); tmRun.paused = true; } saveRun(); render(true); },
  tmskip: () => { const now = Date.now(); if (tmRun.paused) { tmRun.paused = false; tmRun.from = now; } if (tmNext(now)) { beep(); sayPhase(tmRun.phases[tmRun.i]); render(true); } },
  tmv: v => tmChange('v', +v), tminc: v => tmChange('inc', +v), tmstop: () => ask('Zakończyć bieżnię?', 'Zapiszesz to, co już zrobiłaś. Najpierw zwolnij i bezpiecznie zatrzymaj bieżnię.', 'tmstopok', '', 'Zakończ'), tmstopok: () => { sheet.close(); tmFinish(); },
  tmfeel: (v, b) => { tmDone.feel = +v; b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); }, tmsum: () => tmSummary(), tmdrop: () => { keepDone(null); sheet.close(); render(true); }, tmfill: got => tmSummary(got),
  tmsave: () => { const d = tmDone, m = Math.round(numberIn('#tdmin')), km = Math.max(0, numberIn('#tdkm')), steps = Math.max(0, Math.round(numberIn('#tdst'))); if (!(m >= 1 && m <= 600)) return showErr('#tderr'); const w = { id: uid(), date: d.day, kind: 'Bieżnia', mode: d.mode, minutes: m, km, steps, ...(steps === d.steps ? { stepsEst: true } : {}), speed: km ? +(km * 60 / m).toFixed(1) : 0, incline: +d.inc.toFixed(1), met: +d.met.toFixed(2), kcal: Math.max(0, Math.round(numberIn('#tdk'))), bpm: Math.max(0, Math.round(numberIn('#tdb'))), hard: d.hard, effort: '', note: '' }; walks = [...walks, w]; saveWalks(); const text = tmProgress(d); keepDone(null); render(true); message('Zapisane', `${minutesText(m)}${km ? ` i ${pl(km, 2)} km` : ''}. ${text}`); }
};
const tmBar = () => (tmRun && !view ? `<div class="mini-bar"><button class="mb-main" data-a="tmview"><b>Bieżnia</b><span id="tmmini"></span></button><button class="mb-go" data-a="tmview" aria-label="Wróć na bieżnię"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6.500l5.500 5.500-5.500 5.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>` : '');
function treadmillCard(r) {
  const l = walks.filter(w => (w.mode || w.kind === 'Bieżnia') && inRange(String(w.date).slice(0, 10), r)).sort((a, b) => (a.date < b.date ? -1 : 1)); if (!l.length) return ''; const v = l.filter(w => +w.km && +w.minutes).slice(-16);
  const km = sum(l, w => +w.km || 0);
  return `<h2>Bieżnia</h2><p class="soft">${plural(l.length, 'sesja', 'sesje', 'sesji')}, ${minutesText(sum(l, w => +w.minutes || 0))}${km ? `, ${pl(km)} km` : ''}.</p>${new Set(v.map(w => String(w.date).slice(0, 10))).size > 1 ? `<p class="mute">Średnia prędkość w kolejnych sesjach, km/h.</p>${lineChart(v.map(w => ({ k: String(w.date).slice(0, 10), v: +(w.km * 60 / w.minutes).toFixed(1), tip: `${dateText(String(w.date).slice(0, 10))}: ${pl(w.km, 2)} km w ${w.minutes} min` })), { name: 'Średnia prędkość na bieżni', digits: 1 })}` : ''}<ul class="hist">${l.slice(-4).reverse().map(w => `<li><button data-a="activityedit" data-v="${esc(w.id)}"><span><b>${esc(walkTitle(w))}</b><span class="mute">${dateText(String(w.date).slice(0, 10))}</span></span><span class="soft">${w.minutes} min${+w.km ? `<br>${pl(w.km, 2)} km` : ''}</span></button></li>`).join('')}</ul>`;
}
