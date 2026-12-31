'use strict';
/* Model 3D: liczby z zapisanych treningów, okno modelu i jego wczytywanie na żądanie.
   Sam model (model3d.js i cialo-8.bin, razem około 5 MB) pobiera się dopiero przy pierwszym otwarciu, a potem działa bez internetu.
   Kod źródłowy: folder zrodla-3d. Model: Z-Anatomy i BodyParts3D, CC BY-SA 4.0, ze zmienionymi proporcjami. */

// ---------- Liczby z treningów ----------
// Okres dla modelu: krótkie okresy liczone od dziś, cała historia albo okres wybrany w Analizie
const MODEL_RANGES = { d28: ['4 tygodnie', 'w ostatnich 4 tygodniach', 28], d7: ['7 dni', 'w ostatnich 7 dniach', 7], d84: ['12 tygodni', 'w ostatnich 12 tygodniach', 84], all: ['Cała historia', 'w całej historii', 0] };
const modelRange = k => { const [name, at, n] = MODEL_RANGES[k]; return { name, at, ...(n ? lastDays(n) : { from: strengthDays()[0] || dayKey(), to: dayKey() }) }; };
// Serie każdego mięśnia, ostatni dzień jego pracy i progi zależne od długości okresu (4 serie i 14 serii w 4 tygodnie)
function modelStats(r) {
  const { muscles, unknown } = detailStats(r), first = strengthDays()[0] || r.to, from = first > r.from ? first : r.from, weeks = Math.max(1, (daysBetween(from, r.to) + 1) / 7), last = {};
  logs.forEach(l => { const day = logDay(l); if (day <= r.to) array(l.ex).forEach(e => { if (!array(e.sets).some(isWork)) return; const d = EXERCISE_DETAIL[libOf(e).id]; if (d) [...d[0], ...d[1]].forEach(m => { if (!last[m] || day > last[m]) last[m] = day; }); }); });
  return { muscles, last, count: logsOf(r).length, low: Math.max(1, Math.round(weeks)), high: Math.max(3, Math.round(weeks * 3.5)), lastDay: strengthDays().filter(k => k <= r.to).pop() || '', unknown: Object.entries(unknown).map(([id, n]) => ({ name: nameOf(id), n })) };
}
// Trzy duże partie, którym najbardziej brakuje serii w ostatnich 4 tygodniach
function weakest() { const b = balance(lastDays(28)); return b ? Object.keys(b.state).filter(m => b.state[m] !== 'ok').sort((x, y) => b.load[x] - b.load[y]).slice(0, 3) : []; }

// ---------- Okno modelu ----------
const hasMotion = id => !!(EXERCISE_DETAIL[id] || STRETCH[id]);
const PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
const motionBtn = (name, cls = '') => { const c = libByName(name); return hasMotion(c.id) ? `<button class="ruch3d ${cls}" data-a="ruch" data-v="${esc(c.id)}" aria-label="Pokaż ruch w 3D: ${esc(nm(name))}">${PLAY}Ruch 3D</button>` : ''; };
let modelBox = null, modelJs = null;
function modelShell() {
  modelBox = document.createElement('dialog'); modelBox.id = 'm3d'; modelBox.tabIndex = -1; modelBox.autofocus = true; modelBox.setAttribute('aria-label', 'Model mięśni');
  modelBox.innerHTML = `<div class="m3d-in"><header><button id="wroc" class="sz kolo" aria-label="Zamknij model"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div id="dzial" role="group" aria-label="Obszar"><button data-ar="sila">Siła</button><button data-ar="roz">Rozciąganie</button></div><button id="obrot" class="sz kolo" aria-label="Obróć sylwetkę"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 3v4.500h-4.500"/></svg></button></header>
    <div id="tryby" class="sz" role="group" aria-label="Co podświetlić"></div>
    <div id="scena"><canvas id="c" role="img" aria-label="Trójwymiarowa sylwetka z mięśniami. Te same informacje są na liście poniżej."></canvas><select id="okres" class="sz" aria-label="Okres, z którego liczę serie"></select><select id="cw" class="sz" aria-label="Wybierz ćwiczenie"></select><div id="suw" class="sz" role="slider" tabindex="0" aria-label="Głębokość warstwy" aria-orientation="vertical" aria-valuemin="1" aria-valuemax="5" aria-valuenow="1"><u></u><u></u><u></u><u></u><u></u><b id="galka"></b></div><button id="graj" class="sz kolo" hidden></button><output id="dym" class="sz znik"></output><div id="lad" role="status"></div><button id="cala" class="sz" hidden>Cała sylwetka</button></div>
    <p id="tekst" aria-live="polite"></p><div id="kafle"></div>
    <footer><span id="stopka"></span> Model: <a href="https://www.z-anatomy.com" target="_blank" rel="noopener">Z-Anatomy</a> i BodyParts3D, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pl" target="_blank" rel="noopener">CC BY-SA 4.0</a>, ze zmienionymi proporcjami.</footer></div>`;
  document.body.append(modelBox); modelBox.querySelector('#wroc').onclick = () => { if (!(window.MODEL3D && MODEL3D.back())) modelBox.close(); }; modelBox.addEventListener('close', () => window.MODEL3D && MODEL3D.pause());
}
const modelFail = text => { const l = modelBox.querySelector('#lad'); if (!l) return; l.innerHTML = `<div><p>${text}</p><button class="btn">Spróbuj ponownie</button></div>`; l.querySelector('button').onclick = () => openModel(modelBox.want); };
const MODEL_OFFLINE = 'Nie udało się pobrać modelu. Za pierwszym razem potrzebny jest internet, około 5 MB.';
// want: { area: 'sila' | 'roz', ex: id ćwiczenia, range: okres z Analizy }
async function openModel(want = {}) {
  if (!modelBox) modelShell(); modelBox.want = want; if (!modelBox.open) modelBox.showModal();
  const l = modelBox.querySelector('#lad'); if (l) l.textContent = 'Wczytuję sylwetkę…';
  try { await (modelJs ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'model3d.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('sieć')); }; document.head.append(s); })); } catch { modelJs = null; modelFail(MODEL_OFFLINE); return; }
  if (modelBox.open && modelBox.want === want) MODEL3D.open(want);
}
const MODEL_ACTIONS = { model: v => openModel(v === 'okres' ? { range: range() } : v ? { area: v } : {}), ruch: v => openModel({ ex: v }) };
