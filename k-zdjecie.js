'use strict';
/* Odczyt danych ze zrzutu ekranu aplikacji zegarka (sprawdzony na Mi Fitness).
   Rozpoznawanie tekstu (Tesseract) działa w telefonie, a zdjęcie nigdzie nie jest wysyłane ani zapisywane. */
let ocrLoading = null;
const plain = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
function loadOcr() {
  if (window.Tesseract) return Promise.resolve();
  ocrLoading = ocrLoading || new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'ocr.js'; s.onload = ok; s.onerror = () => { ocrLoading = null; no(Error('ocr')); }; document.head.append(s); });
  return ocrLoading;
}
// Szarość, odwrócenie ciemnego motywu, mocniejszy kontrast i przyciemnienie bladych podpisów
async function prepareImage(file, side = 1250) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(2, side / im.naturalWidth, 3400 / im.naturalHeight), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data, hist = new Uint32Array(256); let total = 0;
    for (let i = 0; i < p.length; i += 4) { const g = Math.round(p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11); p[i] = g; hist[g]++; total += g; }
    const n = p.length / 4, dark = total / n < 115, edge = part => { let s = 0; for (let g = 0; g < 256; g++) { s += hist[g]; if (s >= n * part) return g; } return 255; }, lo = edge(0.01), hi = Math.max(lo + 30, edge(0.99));
    for (let i = 0; i < p.length; i += 4) { let g = Math.max(0, Math.min(255, (p[i] - lo) / (hi - lo) * 255)); if (dark) g = 255 - g; g = 255 * (g / 255) ** 2.6; p[i] = p[i + 1] = p[i + 2] = g; }
    x.putImageData(d, 0, 0); return c;
  } finally { URL.revokeObjectURL(url); }
}
async function ocrWorker(progress) {
  await loadOcr();
  const pack = await (await fetch('ocr-pol.json')).json(), here = f => new URL(f, location.href).href;
  return Tesseract.createWorker([{ code: 'pol', data: Uint8Array.from(atob(pack.gz), c => c.charCodeAt(0)) }], 1, { workerPath: here('ocr-worker.js'), corePath: here('ocr-core.js'), cacheMethod: 'none', logger: m => { if (m.status === 'recognizing text') progress(m.progress); }, errorHandler: () => {} });
}
async function readImage(file, progress) {
  const worker = await ocrWorker(progress);
  // Druga próba, z innym podziałem obrazu, uzupełnia tylko to, czego brakuje w pierwszej
  try {
    let found = {};
    for (const [side, mode] of [[1250, '6'], [1250, '11'], [900, '6'], [1700, '3']]) {
      const canvas = await prepareImage(file, side); await worker.setParameters({ tessedit_pageseg_mode: mode });
      const { data } = await worker.recognize(canvas, {}, { blocks: true, text: true }), words = array(data.blocks).flatMap(b => b.paragraphs).flatMap(p => p.lines).flatMap(l => l.words).map(w => ({ t: w.text, x: w.bbox.x0, y: w.bbox.y0, h: w.bbox.y1 - w.bbox.y0 }));
      const got = parseWorkout({ text: data.text, words, width: canvas.width }); window.ocrLog?.(mode, data.text);
      if (found.km && !paceOk(found) && got.km && paceOk({ ...found, km: got.km })) found.km = got.km;
      found = { ...got, ...found };
      if (['minutes', 'kcal', 'bpm', 'steps', 'km'].every(k => found[k]) && paceOk(found)) break;
    }
    return found;
  } finally { worker.terminate(); }
}
// Dystans powinien zgadzać się z czasem i tempem. Bez tempa nie da się tego sprawdzić.
const paceOk = f => !f.pace || !f.km || !f.minutes || Math.abs(f.minutes / f.pace - f.km) <= Math.max(0.08, f.km * 0.03);
// Wartości szukamy nad podpisem w tej samej kolumnie, a gdy go nie ma, w treści wiersza.
function parseWorkout({ text, words, width }) {
  const flat = plain(text), W = words.map(w => ({ ...w, p: plain(w.t), v: (w.t.match(/^(\d[\d:.,]*?)[^\d]*$/) || [])[1] || '' })), out = {}, digits = s => +String(s).replace(/[^\d]/g, '') || 0;
  const above = (test, value) => { for (const l of W.filter((w, i) => test(w, W[i + 1], W[i + 2]))) { const v = W.filter(w => value.test(w.v) && w.y < l.y && l.y - w.y < width * 0.14 && Math.abs(w.x - l.x) < width * 0.06).sort((a, b) => b.y - a.y)[0]; if (v) return v.v; } return ''; };
  const inText = re => { const m = flat.match(re); return m ? m[1] : ''; }, range = (v, a, b) => (v >= a && v <= b ? v : 0);
  const clock = above((w, n) => /^(czas|duration|time)/.test(w.p) && !(n && /ekran/.test(n.p)), /^\d{1,2}:\d{2}(:\d{2})?$/) || inText(/(\d{1,2}:\d{2}:\d{2})\s+\d+\s*[«k<]/) || '';
  if (clock) { const c = clock.split(':').map(Number); out.minutes = range(Math.round(c.length === 3 ? c[0] * 60 + c[1] + c[2] / 60 : c[0] + c[1] / 60), 1, 600); }
  out.kcal = range(digits(above(w => /^(aktywne|active)/.test(w.p), /^\d{1,5}$/)) || digits(inText(/(\d{2,5})\s*kcal/)), 1, 10000);
  out.bpm = range(digits(above((w, n) => /^(sr|avg|srednie|average)/.test(w.p) && n && /^(tetno|hr|heart)/.test(n.p), /^\d{2,3}$/)) || digits(inText(/(\d{2,3})\s*bpm/)), 30, 240);
  out.steps = range(digits(above(w => /^(kroki|krokow|steps)/.test(w.p), /^\d{1,3}([ .,]?\d{3})*$|^\d{1,6}$/)) || digits(inText(/(\d[\d .,]{1,7})\s*(?:krok|steps)/)), 1, 150000);
  const far = W.filter(w => /^\d{1,3}[.,]\d{1,2}\D{0,4}$/.test(w.t)).sort((a, b) => b.h - a.h)[0], km = far ? parseFloat(far.t.replace(',', '.')) : 0;
  out.km = range(km, 0.05, 150);
  if (out.km && out.minutes && out.km / (out.minutes / 60) > 45) out.km = 0;
  const pace = text.match(/(\d{1,2})\s?['’‘`´]\s?(\d{2})/); if (pace && +pace[2] < 60) out.pace = +pace[1] + pace[2] / 60;
  const day = text.match(/(20\d{2})[\/.\-](\d{1,2})[\/.\-](\d{1,2})/), rev = text.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](20\d{2})/), dk = day ? [day[1], day[2], day[3]] : rev ? [rev[3], rev[2], rev[1]] : null;
  if (dk) { const k = `${dk[0]}-${dk[1].padStart(2, '0')}-${dk[2].padStart(2, '0')}`; if (dayKey(fromKey(k)) === k && k <= dayKey()) out.date = k; }
  const kind = [[/biezni|treadmill/, 'Bieżnia'], [/rower|kolarstw|cycling/, 'Rower'], [/joga|yoga/, 'Joga'], [/spacer|chod|walking/, 'Spacer'], [/bieg|running/, 'Bieg']].find(([re]) => re.test(flat)); if (kind) out.kind = kind[1];
  Object.keys(out).forEach(k => { if (!out[k]) delete out[k]; });
  return out;
}
const SHOT_NAMES = { minutes: 'czas', km: 'dystans', steps: 'kroki', kcal: 'kalorie', bpm: 'tętno', date: 'data' };
function pickShot(target) {
  const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*';
  input.onchange = async () => {
    const file = input.files[0]; if (!file) return;
    openSheet('<h2>Czytam zdjęcie</h2><p class="soft">Za pierwszym razem może to potrwać dłużej, bo aplikacja pobiera moduł odczytu. Zdjęcie zostaje w telefonie.</p><div class="progress"><i id="ocrbar"></i></div><button class="btn line" data-a="close">Zamknij</button>');
    const bar = document.querySelector('#ocrbar'), retry = `<button class="btn" data-a="shot" data-v="${target}">Wybierz inne zdjęcie</button>`;
    try {
      const found = await readImage(file, p => { bar.style.width = `${Math.max(4, p * 100)}%`; });
      if (!bar.isConnected || !sheet.open) return;
      const need = target === 'day' ? ['steps', 'kcal'] : target === 'workout' ? ['kcal', 'bpm'] : target === 'tm' ? ['minutes', 'km', 'steps', 'kcal', 'bpm'] : ['minutes', 'km', 'steps', 'kcal', 'bpm', 'date'], miss = need.filter(k => !found[k]);
      if (!need.some(k => k !== 'date' && found[k])) { openSheet(`<h2>Nie udało się odczytać danych</h2><p class="soft">Najlepiej działa zrzut ekranu z podsumowaniem treningu, na którym widać podpisy, na przykład Kroki i Aktywne kcal.</p>${retry}${closeBtn}`); return; }
      if (target === 'day') A.steps('', null, found);
      else if (target === 'workout') A.watchdata('', null, found);
      else if (target === 'tm') A.tmfill({ ...found, info: `Sprawdź odczytane liczby przed zapisaniem.${miss.length ? ` Nie znalazłem: ${miss.map(k => SHOT_NAMES[k]).join(', ')}. W tych polach zostawiłem szacunek.` : ''}` });
      else { const twin = found.date && walks.some(w => String(w.date).slice(0, 10) === found.date && Math.abs(w.minutes - (found.minutes || 0)) < 2); activitySheet({ kind: 'Inne', minutes: '', date: dayKey(), ...found, info: `${twin ? 'Uwaga: podobny wpis z tego dnia już istnieje. ' : ''}${paceOk(found) ? '' : 'Dystans nie zgadza się z czasem i tempem, dlatego koniecznie go popraw. '}Sprawdź odczytane liczby przed zapisaniem.${miss.length ? ` Nie znalazłem: ${miss.map(k => SHOT_NAMES[k]).join(', ')}.` : ''}` }, 'Dane ze zdjęcia'); }
    } catch { if (bar.isConnected && sheet.open) openSheet(`<h2>Odczyt się nie udał</h2><p class="soft">Sprawdź połączenie z internetem przy pierwszym użyciu albo wpisz dane ręcznie.</p>${retry}${closeBtn}`); }
  };
  input.click();
}
