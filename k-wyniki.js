'use strict';
/* Wyniki badań ze zrzutów ekranu. Tekst rozpoznaje telefon, zdjęcia nie są wysyłane ani zapisywane.
   Każdy odczyt trafia najpierw na listę do sprawdzenia. Aplikacja nie zgaduje brakującego zakresu ani daty. */
const LAB_UNITS = ['mIU/ml', 'µIU/ml', 'mIU/l', 'IU/ml', 'IU/l', 'U/ml', 'U/l', 'kU/l', 'ng/ml', 'ng/dl', 'ng/l', 'pg/ml', 'pg/dl', 'µg/ml', 'µg/dl', 'µg/l', 'mg/dl', 'mg/l', 'g/dl', 'g/l', 'nmol/l', 'pmol/l', 'µmol/l', 'mmol/l', 'mmol/mol', 'tys/µl', 'mln/µl', '10^3/µl', '10^6/µl', '10^9/l', '10^12/l', 'G/l', 'T/l', '%', 'fl', 'pg', 'fmol', 'mm/h', 'sek', 'ml/min'];
const unitKey = s => s.toLowerCase().replace(/[µμ]/g, 'u').replace(/[i1|!]/g, 'l').replace(/[^a-z0-9%]/g, '');
const UNIT_KEYS = LAB_UNITS.map(u => [unitKey(u), u]);
const oneOff = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.length === b.length ? a.slice(i + 1) === b.slice(i + 1) : a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1); };
// Dokładne dopasowanie, a przy długich jednostkach (np. nmol/l) dopuszczamy jedną błędną literę
function labUnit(s) {
  const k = unitKey(s); if (!k) return '';
  const hit = UNIT_KEYS.find(([x, u]) => x === k && (u !== 'G/l' || /^G/.test(s))); if (hit) return hit[1];
  const mol = k.match(/^([nmpu])mol?$/); if (mol && s.length > 2) return `${mol[1] === 'u' ? 'µ' : mol[1]}mol/l`; if (/^[pj]luml$/.test(k)) return 'µIU/ml';
  const near = /^[nmpu]mo/.test(k) ? UNIT_KEYS.filter(([x]) => x.length > 4 && x.endsWith('moll') && x[0] === k[0] && oneOff(x, k)) : []; return near.length === 1 ? near[0][1] : '';
}
const LAB_NUM = '\\d+(?:[.,]\\d+)?', labNum = s => +s.replace(',', '.');
const NOT_RESULT = /^(zakres|warto|norma|faza|srodek|kobiety|mezczyzni|prawidlow|nieprawidlow|badanie wykonano|metoda|przewin|zamow|data|godz|strona|pesel|nr |trymestr|i+ trymestr|wiek|optymaln|niedobor|interpretac|ryzyko)/;
function labRange(text) {
  const t = text.replace(/[–—−]/g, '-').replace(/^[^\d<>≤≥]+/, '').replace(/[^\d]+$/, ''), two = t.match(new RegExp(`^(${LAB_NUM})\\s*-\\s*(${LAB_NUM})$`)), top = t.match(new RegExp(`^[<≤]\\s*(${LAB_NUM})$`)), low = t.match(new RegExp(`^[>≥]\\s*(${LAB_NUM})$`));
  if (two && labNum(two[1]) <= labNum(two[2])) return { lo: labNum(two[1]), hi: labNum(two[2]) };
  return top ? { lo: '', hi: labNum(top[1]) } : low ? { lo: labNum(low[1]), hi: '' } : null;
}
// Słowa składamy w wiersze według wysokości, bo różne tryby odczytu różnie je dzielą
function labRows(words) {
  const rows = [];
  [...words].filter(w => w.t.trim()).sort((a, b) => a.y + a.h / 2 - b.y - b.h / 2).forEach(w => { const c = w.y + w.h / 2, r = rows.find(x => Math.abs(x.c - c) < Math.max(12, Math.min(x.h, w.h) * 0.6)); if (r) { r.w.push(w); r.h = Math.max(r.h, Math.min(w.h, 60)); } else rows.push({ c, h: Math.min(w.h, 60), w: [w] }); });
  return rows.map(r => ({ y: r.c, w: joinNumbers(r.w.sort((a, b) => a.x - b.x)) }));
}
// „4” i „,79” to jedna liczba rozdzielona przez odczyt
const joinNumbers = w => w.reduce((o, x) => { const p = o[o.length - 1]; if (p && x.x - (p.x + p.w) < p.h * 0.8 && ((/^\d+$/.test(p.t) && /^[.,]\d+$/.test(x.t)) || (/^\d+[.,]$/.test(p.t) && /^\d+$/.test(x.t)))) o[o.length - 1] = { ...p, t: p.t + x.t, w: x.x + x.w - p.x, c: Math.min(p.c, x.c) }; else o.push(x); return o; }, []);
const boxOf = w => { const x = Math.min(...w.map(a => a.x)), y = Math.min(...w.map(a => a.y)); return { x, y, w: Math.max(...w.map(a => a.x + a.w)) - x, h: Math.max(...w.map(a => a.y + Math.min(a.h, 60))) - y }; };
const ENZYMES = /^(alt|ast|alat|aspat|ggtp?|alp|ck|ldh|amylaza|lipaza|fosfataza)/;
const labName = s => s.replace(/^[^\p{L}\d]+/u, '').replace(/^(\p{L}|\d{1,2}[.)])\s+(?=\p{L}{2})/u, '').replace(/[^\p{L}\d)%]+$/u, '').trim();
function parseLabs(words) {
  const rows = labRows(words), out = [], num = new RegExp(`^([<>≤≥]?)(${LAB_NUM})([HLN*↑↓]?)$`);
  rows.forEach((r, i) => {
    const t = r.w.map(w => w.t), text = plain(t.join(' ')); if (NOT_RESULT.test(text.replace(/^[^a-z0-9]+/, ''))) return;
    for (let k = 0; k < t.length; k++) {
      let m = t[k].match(num), unit = '', next = k + 1;
      if (m) { while (next < t.length && /^[HLN*↑↓]$/.test(t[next])) next++; unit = t[next] ? labUnit(t[next]) : ''; if (unit) next++; }
      else { const glued = t[k].match(new RegExp(`^([<>≤≥]?)(${LAB_NUM})(\\D.*)$`)); if (glued && (unit = labUnit(glued[3]))) m = glued; }
      if (!m || /^[-–—]$/.test(t[k - 1] || '') || /^[-–—]/.test(t[k + 1] || '')) continue;
      const rest = labRange(t.slice(next).join(' ')), below = !unit && !rest && t.length - next <= 2 && [1, 2].some(d => rows[i + d] && /^zakres$/.test(plain(rows[i + d].w[0].t))) && !/[|©=]/.test(t.slice(0, k).join(' ')); if (!unit && !rest && !below) continue;
      const before = t.slice(0, k); let op = m[1].replace('≤', '<').replace('≥', '>'); if (/^[<>]$/.test(before[before.length - 1] || '')) op = before.pop();
      let name = labName(before.join(' ')); if (!/\p{L}{2}/u.test(name) && rows[i - 1] && r.y - rows[i - 1].y < 110) name = labName(rows[i - 1].w.map(w => w.t).join(' '));
      if (!/\p{L}{2}/u.test(name) || name.length > 70 || NOT_RESULT.test(plain(name))) return;
      if (!unit && below && ENZYMES.test(plain(name)) && /^[uwv]{1,2}[li]?$/i.test((t[next] || '').replace(/\W/g, ''))) unit = 'U/l';
      out.push({ row: i, box: boxOf([r.w[k]]), line: boxOf(r.w), rbox: rest ? boxOf(r.w.slice(next)) : null, name, op, raw: m[2], value: labNum(m[2]), unit, ...(rest || { lo: '', hi: '' }), conf: r.w[k].c }); return;
    }
  });
  // Zakres w kolejnych wierszach, ale przed następnym wynikiem
  out.forEach((o, n) => { if (o.lo !== '' || o.hi !== '') return; const end = Math.min(o.row + 4, out[n + 1] ? out[n + 1].row : Infinity); for (let i = o.row + 1; i < end && rows[i]; i++) { const s = rows[i].w.map(w => w.t).join(' '); if (/^(zakres|wartosci|norma)/.test(plain(s))) { const g = labRange(s.replace(/^.*?(?:[:]|referencyjn\S*|norma)\s*/i, '')), at = rows[i].w.filter(w => !/\p{L}{2}/u.test(w.t)); if (g) Object.assign(o, g); if (at.length) o.rbox = boxOf(at); else o.gap = rows[i].w[rows[i].w.length - 1]; o.line = boxOf([{ ...o.line }, ...rows[i].w]); return; } } });
  const all = rows.map(r => r.w.map(w => w.t).join(' ')), dates = []; all.forEach(s => { const a = s.match(/(20\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})/), b = s.match(/(\d{1,2})[.\-/](\d{1,2})[.\-/](20\d{2})/), d = a ? [a[1], a[2], a[3]] : b ? [b[3], b[2], b[1]] : null; if (!d || /urodz/.test(plain(s))) return; const k = `${d[0]}-${d[1].padStart(2, '0')}-${d[2].padStart(2, '0')}`; if (dayKey(fromKey(k)) === k && k <= dayKey()) dates.push({ k, main: /pobran/.test(plain(s)) }); });
  const uniq = [...new Set(dates.map(d => d.k))], main = dates.find(d => d.main);
  return { list: out.map(({ row, ...o }) => o), date: main ? main.k : uniq.length === 1 ? uniq[0] : '' };
}
const labSame = (a, b) => plain(a).replace(/[^a-z0-9]/g, '') === plain(b).replace(/[^a-z0-9]/g, '');
// Druga próba czyta tylko liczbę, w powiększeniu. Zgubiony przecinek zdarza się częściej niż dopisany,
// dlatego przy tych samych cyfrach wygrywa zapis z przecinkiem. Inne cyfry oznaczają niepewny odczyt.
function sameNumber(a, b) {
  const d = s => String(s).replace(/[^\d]/g, ''), sep = s => /[.,]/.test(String(s));
  if (labNum(String(a)) === labNum(String(b))) return { v: labNum(String(a)), ok: true };
  if (d(a) === d(b) && sep(a) !== sep(b)) return { v: labNum(String(sep(a) ? a : b)), ok: true }; return { v: labNum(String(a)), ok: false };
}
const oddRange = l => { const far = l.value && ((l.lo && l.value < l.lo / 15) || (l.hi && l.value > l.hi * 15)); return !!far || (l.lo > 0 && l.lo % 1 !== 0 && l.hi % 1 === 0 && l.hi > l.lo * 10); };
function cropImage(im, k, b, height = 64) {
  const pad = b.h * 0.35, x = Math.max(0, (b.x - pad) / k), y = Math.max(0, (b.y - pad) / k), w = Math.min(im.naturalWidth - x, (b.w + pad * 2) / k), h = Math.min(im.naturalHeight - y, (b.h + pad * 2) / k), z = Math.min(6, height / (b.h / k)), c = document.createElement('canvas'), m = 24;
  c.width = Math.round(w * z) + m * 2; c.height = Math.round(h * z) + m * 2; const q = c.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; q.drawImage(im, x, y, w, h, m, m, c.width - m * 2, c.height - m * 2);
  const d = q.getImageData(m, m, c.width - m * 2, c.height - m * 2), p = d.data; let sum = 0, lo = 255, hi = 0; for (let i = 0; i < p.length; i += 4) { const g = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; p[i] = g; sum += g; lo = Math.min(lo, g); hi = Math.max(hi, g); }
  const dark = sum / (p.length / 4) < 115; for (let i = 0; i < p.length; i += 4) { let g = (p[i] - lo) / Math.max(20, hi - lo) * 255; if (dark) g = 255 - g; g = 255 * (Math.min(255, g) / 255) ** 1.4; p[i] = p[i + 1] = p[i + 2] = g; p[i + 3] = 255; }
  q.fillStyle = '#fff'; q.fillRect(0, 0, c.width, c.height); q.putImageData(d, m, m); return c;
}
// Fragment zrzutu pokazywany obok odczytanych liczb. Istnieje tylko w pamięci do zamknięcia okna.
function snippet(im, k, b, width) { const c = document.createElement('canvas'), y = Math.max(0, (b.y - 14) / k), h = Math.min(im.naturalHeight - y, (b.h + 28) / k), z = Math.min(1, 760 / im.naturalWidth); c.width = im.naturalWidth * z; c.height = h * z; c.getContext('2d').drawImage(im, 0, y, im.naturalWidth, h, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8); }
async function readLabs(files, progress) {
  let done = 0; const worker = await ocrWorker(p => progress((done + p * 0.6) / files.length)), all = { list: [], date: '', dates: new Set(), empty: 0 };
  const words = data => array(data.blocks).flatMap(b => b.paragraphs).flatMap(p => p.lines).flatMap(l => l.words).map(w => ({ t: w.text, x: w.bbox.x0, y: w.bbox.y0, w: w.bbox.x1 - w.bbox.x0, h: w.bbox.y1 - w.bbox.y0, c: w.confidence }));
  try {
    for (const file of files) {
      const url = URL.createObjectURL(file);
      try {
        const im = new Image(); im.src = url; await im.decode(); let got = { list: [], date: '' }, k = 1, canvas;
        for (const mode of ['6', '11']) { canvas = await prepareImage(file, 1250); k = canvas.width / im.naturalWidth; await worker.setParameters({ tessedit_pageseg_mode: mode, tessedit_char_whitelist: '' }); const { data } = await worker.recognize(canvas, {}, { blocks: true }), p = parseLabs(words(data)); got = { list: p.list, date: got.date || p.date }; if (p.list.length) break; }
        await worker.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789.,-<>' });
        const again = async (b, h) => (await worker.recognize(cropImage(im, k, b, h), {}, { text: true })).data.text.trim().replace(/\s+/g, ' ');
        for (const l of got.list) {
          l.doubt = !l.unit; const num = (await again(l.box)).replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, ''), one = sameNumber(l.raw, num || l.raw); l.value = one.v; if (!num || !one.ok) l.doubt = true;
          if (!l.rbox && l.gap) l.rbox = { x: l.gap.x + l.gap.w + 20, y: l.gap.y, w: canvas.width * 0.97 - l.gap.x - l.gap.w - 20, h: l.gap.h };
          if (l.rbox) {
            // Zgodny musi być cały zakres. Czytamy go w dwóch powiększeniach.
            const seen = []; for (const h of [52, 78]) { const g = labRange(await again(l.rbox, h)); if (g) seen.push(g); }
            const had = l.lo !== '' || l.hi !== '', first = had ? { lo: l.lo, hi: l.hi } : seen.shift(), fit = first && seen.map(g => ['lo', 'hi'].map(x => (g[x] === '' || first[x] === '' ? { v: first[x], ok: g[x] === first[x] } : sameNumber(first[x], g[x])))).find(z => z.every(x => x.ok));
            if (fit) { l.lo = fit[0].v; l.hi = fit[1].v; } if ((had || seen.length || first) && (!fit || oddRange(l))) { l.lo = ''; l.hi = ''; l.badRange = true; }
          }
          l.pic = snippet(im, k, l.line, canvas.width);
        }
        if (!got.list.length) all.empty++; if (got.date) all.dates.add(got.date);
        got.list.forEach(({ box, line, rbox, gap, raw, ...x }) => { const y = all.list.find(z => labSame(z.name, x.name)); if (!y) all.list.push(x); else if (y.value !== x.value) all.list.push({ ...x, doubt: true }); else if (y.lo === '' && y.hi === '' && (x.lo !== '' || x.hi !== '')) Object.assign(y, x); });
      } finally { URL.revokeObjectURL(url); }
      done++; progress(done / files.length);
    }
    if (all.dates.size === 1) all.date = [...all.dates][0]; return all;
  } finally { worker.terminate(); }
}
let labTmp = [];
const labText = l => `${l.op ? `${l.op} ` : ''}${pl(l.value, 3)} ${l.unit}`.trim();
const labIn = (id, label, value, mode = 'decimal') => `<label>${label}<input id="${id}" type="text" inputmode="${mode}" autocomplete="off" value="${esc(value === '' || value == null ? '' : String(value).replace('.', mode === 'decimal' ? ',' : '.'))}"></label>`;
function labReview(r) {
  labTmp = r.list; const many = r.dates.size > 1;
  openSheet(`<h2>Sprawdź wyniki</h2><p class="soft">Znalazłem ${plural(labTmp.length, 'wynik', 'wyniki', 'wyników')}. Porównaj liczby ze zrzutem i popraw je w razie potrzeby.${r.empty ? ` Bez rozpoznanych wyników: ${plural(r.empty, 'zdjęcie', 'zdjęcia', 'zdjęć')}.` : ''}</p>
    <label>Data pobrania krwi lub badania<input id="lsd" type="date" max="${dayKey()}" value="${esc(many ? '' : r.date)}"></label><p class="mute">${many ? 'Na zrzutach są różne daty. Zapisz osobno wyniki z każdego dnia.' : r.date ? 'Datę odczytałem ze zrzutu. Sprawdź ją.' : 'Na zrzucie nie ma daty, dlatego wybierz ją sama.'}</p>
    ${labTmp.map((l, i) => `<section class="labcard ${l.doubt ? 'doubt' : ''}"><label class="labpick"><input type="checkbox" id="lc${i}" checked><span>Zapisz ten wynik</span></label>${l.doubt ? '<p class="warnline">Odczyt jest niepewny. Sprawdź go dokładnie.</p>' : ''}${l.pic ? `<img class="labpic" src="${l.pic}" alt="Fragment zrzutu z tym wynikiem">` : ''}${labIn(`lsn${i}`, 'Badanie', l.name, 'text')}<div class="two">${labIn(`lsv${i}`, 'Wynik', `${l.op}${String(l.value).replace('.', ',')}`, 'text')}${labIn(`lsu${i}`, 'Jednostka', l.unit, 'text')}${labIn(`lsl${i}`, 'Zakres od', l.lo)}${labIn(`lsh${i}`, 'Zakres do', l.hi)}</div>${l.lo === '' && l.hi === '' ? `<p class="${l.badRange ? 'warnline' : 'mute'}">${l.badRange ? 'Zakres jest niewyraźny lub zasłonięty, dlatego go nie wpisałem. Przepisz go z oryginału.' : 'Na zrzucie nie ma jednoznacznego zakresu. Możesz go przepisać lub zostawić puste pola.'}</p>` : ''}</section>`).join('')}
    <p class="err" id="lserr" hidden></p><button class="btn" data-a="labshotok">Zapisz zaznaczone</button><button class="btn line" data-a="labshot">Wybierz inne zrzuty</button>${closeBtn}`);
}
const LAB_ACTIONS = {
  labshot: () => {
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*'; input.multiple = true;
    input.onchange = async () => {
      const files = [...input.files].slice(0, 12); if (!files.length) return;
      openSheet(`<h2>Czytam ${files.length > 1 ? 'zrzuty' : 'zrzut'}</h2><p class="soft">Odczyt działa w telefonie. Zdjęcia nie są wysyłane ani zapisywane w aplikacji.${input.files.length > 12 ? ' Naraz odczytuję pierwsze 12 zdjęć.' : ''}</p><div class="progress"><i id="ocrbar"></i></div><button class="btn line" data-a="close">Zamknij</button>`);
      const bar = document.querySelector('#ocrbar'), live = () => bar.isConnected && sheet.open, more = '<button class="btn" data-a="labshot">Wybierz inne zrzuty</button><button class="btn line" data-a="lab">Wpisz ręcznie</button>';
      try { const r = await readLabs(files, p => { bar.style.width = `${Math.max(4, p * 100)}%`; }); if (!live()) return; if (r.list.length) labReview(r); else openSheet(`<h2>Nie znalazłem wyników</h2><p class="soft">Na zrzucie powinny być widoczne nazwa badania, wynik i jednostka. Przewiń stronę tak, aby nic ich nie zasłaniało.</p>${more}${closeBtn}`); }
      catch { if (live()) openSheet(`<h2>Odczyt się nie udał</h2><p class="soft">Sprawdź połączenie z internetem przy pierwszym użyciu albo wpisz wynik ręcznie.</p>${more}${closeBtn}`); }
    };
    input.click();
  },
  labshotok: () => {
    const get = id => document.querySelector(id).value.trim(), fail = t => { const e = document.querySelector('#lserr'); e.textContent = t; showErr('#lserr'); }, date = get('#lsd'), add = []; let twins = 0;
    if (!date || date > dayKey()) return fail('Wybierz datę badania, nie późniejszą niż dzisiaj.');
    for (let i = 0; i < labTmp.length; i++) {
      if (!document.querySelector(`#lc${i}`).checked) continue;
      const name = get(`#lsn${i}`).slice(0, 80), raw = get(`#lsv${i}`).replace(/\s/g, '').match(new RegExp(`^([<>]?)(${LAB_NUM})$`)), side = id => { const s = get(id).replace(/\s/g, '').replace(',', '.'); return s === '' ? '' : /^\d+(\.\d+)?$/.test(s) ? +s : NaN; }, lo = side(`#lsl${i}`), hi = side(`#lsh${i}`), unit = get(`#lsu${i}`).slice(0, 20);
      if (!name || !raw) return fail(`Popraw nazwę lub wynik w pozycji ${i + 1}.`); if (Number.isNaN(lo) || Number.isNaN(hi) || (lo !== '' && hi !== '' && lo > hi)) return fail(`Popraw zakres: ${name}.`);
      const past = [...health.labs, ...add].filter(l => labSame(l.name, name)), value = labNum(raw[2]);
      // Inna jednostka tworzy osobną serię, żeby wykres nie łączył nieporównywalnych liczb
      const title = !past.length || past.some(l => l.unit === unit) ? (past[0] || { name }).name : `${name} (${unit || 'bez jednostki'})`;
      if ([...health.labs, ...add].some(l => labSame(l.name, title) && l.date === date && l.value === value && l.unit === unit)) { twins++; continue; }
      add.push({ id: uid(), name: title, value, unit, lo, hi, date, ...(raw[1] ? { op: raw[1] } : {}) });
    }
    if (!add.length) return fail(twins ? 'Te wyniki są już zapisane z tą samą datą.' : 'Zaznacz co najmniej jeden wynik.');
    health.labs.push(...add); saveHealth(); labTmp = []; render(true); message(`Zapisane: ${plural(add.length, 'wynik', 'wyniki', 'wyników')}`, `${twins ? `Pominięte, bo były już zapisane: ${twins}. ` : ''}Znajdziesz je w zakładce Zdrowie. Ich znaczenie oceni lekarz.`);
  }
};
