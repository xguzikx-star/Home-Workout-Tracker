'use strict';
/* Rozciąganie i ruchomość: które ćwiczenie działa na który mięsień, ścięgno i staw.
   Pozycja rozciąga mięsień, gdy jest przeciwna do ruchu, który ten mięsień wykonuje (kontrola: stretchCheck()).
   Dawka: Warneke i in. 2025 (uzgodnienie 20 badaczy): od 2 powtórzeń po 5–30 s; na stałe zwykle 2–3 razy dziennie po 30–120 s.
   Rozciąganie nie wydłuża wyraźnie ścięgien: Freitas i in. 2018. Podeszwa: DiGiovanni i in. 2003.
   Piersiowy mniejszy: Borstad i Ludewig 2006. Tył uda: Umegaki i in. 2015, Le Sant i in. 2015.
   h.gl to głębokie zgięcie biodra, w którym rotacja zewnętrzna rozciąga głębokie rotatory. */

// kod: [nazwa, rodzaj (m mięsień, s ścięgno lub powięź, j staw), opis, warstwa modelu]
const STRETCH_PARTS = {
  mo: ['Mięśnie szyi z przodu i boku', 'm', 'Pochylają i skręcają głowę. To mostkowo-obojczykowo-sutkowy i pochyłe.', 0],
  kk: ['Mięśnie karku', 'm', 'Prostują głowę i leżą pod czworobocznym.', 1],
  ach: ['Ścięgno Achillesa', 's', 'Łączy łydkę z piętą. Przenosi siłę przy każdym kroku.', 0],
  apo: ['Rozcięgno podeszwowe', 's', 'Biegnie od pięty do palców i podtrzymuje łuk stopy.', 0],
  wrz: ['Więzadło rzepki i ścięgno czworogłowego', 's', 'Łączą przód uda z golenią przez rzepkę.', 0],
  tud: ['Ścięgna tyłu uda', 's', 'Łączą tył uda z guzem kulszowym i z golenią.', 1],
  prt: ['Ścięgna przywodzicieli', 's', 'Zaczynają się przy kości łonowej.', 0],
  itb: ['Pasmo biodrowo-piszczelowe', 's', 'Mocne pasmo z boku uda, od biodra do kolana.', 0],
  tlf: ['Powięź piersiowo-lędźwiowa', 's', 'Łączy najszerszy grzbietu z pośladkami i dolnymi plecami.', 0],
  pkt: ['Ścięgno piersiowego większego', 's', 'Łączy klatkę z kością ramienną.', 0],
  bic: ['Ścięgna bicepsa', 's', 'Biegną do barku i do przedramienia.', 0],
  rot: ['Ścięgna rotatorów barku', 's', 'Otaczają głowę kości ramiennej i ją stabilizują.', 2],
  znt: ['Ścięgna zginaczy nadgarstka', 's', 'Biegną po wewnętrznej stronie przedramienia do dłoni.', 0],
  pnt: ['Ścięgna prostowników nadgarstka', 's', 'Biegną po zewnętrznej stronie przedramienia do dłoni.', 0],
  szyja: ['Kręgosłup szyjny', 'j', 'Pochyla, prostuje i skręca głowę.', 2],
  piersiowy: ['Kręgosłup piersiowy', 'j', 'Odpowiada za dużą część skrętu tułowia.', 2],
  ledzwie: ['Kręgosłup lędźwiowy', 'j', 'Głównie zgina się i prostuje. Skręca się niewiele.', 2],
  bark: ['Staw ramienny', 'j', 'Najbardziej ruchomy staw ciała.', 3],
  lokiec: ['Staw łokciowy', 'j', 'Zgina się i prostuje, a przedramię się obraca.', 2],
  nadgarstek: ['Nadgarstek', 'j', 'Zgina się, prostuje i odchyla na boki.', 0],
  biodro: ['Staw biodrowy', 'j', 'Porusza nogą w każdym kierunku. Ma mocną torebkę i więzadła.', 4],
  kolano: ['Staw kolanowy', 'j', 'Głównie zgina się i prostuje.', 2],
  skok: ['Staw skokowy', 'j', 'Unosi i opuszcza stopę. Wpływa na głębokość przysiadu.', 2],
  paluch: ['Stawy palców stopy', 'j', 'Odchylają się przy odbiciu od podłogi.', 0]
};
// ćwiczenie|mięśnie mocno|mięśnie lekko|ścięgna|stawy|pozycja|dawka (S na stronę, T razem, N powtórzenia; liczba to sekundy albo powtórzenia)
const STRETCH_ROWS = `
roz-lydka|br|pl|ach|skok|s.grz g.wy|S30
roz-plaszczkowaty|pl,pt|zp|ach|skok|s.grz g.zg|S30
pies|br,td|pl,ns|ach,tud|skok,bark|s.grz g.wy h.zg b.zg b.od|T30
kostka|pl|pt|ach|skok|s.grz g.zg|S10
krazenia-kostek||||skok||S10
roz-podeszwa|zp||apo|paluch|s.pw s.grz|S10x10
mob-paluch|||apo|paluch||S10
roz-piszczel|pi,pp|||skok|s.pod s.pz|T30
roz-strzalkowe|st|pp||skok|s.inw|S30
roz-przod-uda|pu,ob||wrz|kolano|g.zg h.wy|S30
roz-kanapa|pu,bd|ob,tf|wrz|biodro,kolano|g.zg h.wy|S30
roz-zginacz|bd|pu,tf||biodro|h.wy|S30
golab|pw,gr|ps||biodro|h.zg h.gl|S30
roz-figura4|pw,gr|ps||biodro|h.zg h.gl|S30
roz-posladek-kolano|pw,gr|ps||biodro|h.zg h.pr h.gl|S30
przejscia-9090||gr||biodro|h.gl|N10
rotacja-9090|gr|pw||biodro|h.zg h.gl|S30
krazenia-bioder||||biodro||N10
mob-biodra||||biodro||N10
roz-tfl|tf,ps|pm|itb|biodro|h.pr h.wy|S30
motyl|pr,aw||prt|biodro|h.od|T30
zaba|pr,aw||prt|biodro|h.od h.zg|T30
roz-przyw-siad|pr,aw|td|prt,tud|biodro|h.od h.zg g.wy|T30
roz-przyw-wykrok|pr,aw||prt|biodro|h.od|S30
roz-tyl-lezac|td|dk|tud|biodro|h.zg g.wy|S30
roz-tyl-otwarta|td|dk|tud|biodro|h.zg g.wy|S30
roz-tyl-siad|td|pg,dk|tud|biodro,ledzwie|h.zg g.wy t.zg|T30
roz-tyl-stojac|td|dk|tud|biodro|h.zg g.wy|S30
dziecko|pg,ns|pw,cl|tlf|ledzwie,bark|t.zg b.zg h.zg|T30
roz-kolana-klatka|pg|pw,cl|tlf|ledzwie|t.zg h.zg|T30
kobra|bz|sk,sw,bd||ledzwie|t.wy h.wy|T20
koci-grzbiet||pg,bz||piersiowy,ledzwie|t.zg t.wy|N10
sklon-bok|sk,sw,cl|ns,pg||ledzwie|t.bo b.od|S30
skret-lezac|sk,sw|pw,kd|tlf|piersiowy,ledzwie|t.ro b.ho h.pr h.zg|S30
rotacja-piersiowa||sk,sw,kd||piersiowy|t.ro b.ho|S10
roz-nawlekanie|ro,cs|bt,rt||piersiowy|t.ro b.hp l.wys|S30
roz-piersiowy||ns,bz||piersiowy|t.wy b.zg|N10
roz-objecie|ro,cs|cd||piersiowy|l.wys|T30
roz-najszersze|ns,ow|tl||bark|b.zg b.od|T30
roz-cale||ns,bz||bark,ledzwie|b.zg t.wy|T20
roz-bark|bt,rt||rot|bark|b.hp|S30
roz-spiacy|rt|bt|rot|bark|b.rw|S30
roz-rotacja-zew|pd|kd,kg|rot|bark|b.rz|S30
roz-klatka|kd,kg,mw|bp,kr|pkt|bark|b.ho b.rz l.sc|T30
roz-biceps|bi|bp,kr|bic|bark,lokiec|b.wy k.wy p.na|S30
roz-triceps|tl|tb,ns||bark,lokiec|b.zg b.od k.zg|S30
roz-nadgarstek-zg|zn||znt|nadgarstek|n.wy c.ot k.wy|S30
roz-nadgarstek-pr|pn|rr|pnt|nadgarstek|n.zg c.ch k.wy|S30
krazenia-nadgarstkow||||nadgarstek||N10
mob-lokcie||nw||lokiec|p.na p.od|N10
mob-kolana||||kolano||S10
krazenia-ramion||||bark||N10
mob-barki||||bark||N10
roz-szyja|cg,mo|dz,kk||szyja|z.bo|S30
roz-dzwigacz|dz,kk|cg||szyja|z.zg z.ro z.bo|S30
roz-szyja-przod|mo|||szyja|z.wy z.bo|S20
cofanie-brody||kk||szyja|z.zg|N10
roz-rotacja-szyi||mo,kk||szyja|z.ro|S10
`;
const STRETCH = Object.fromEntries(STRETCH_ROWS.trim().split('\n').map(r => { const [id, a, b, s, j, p, d] = r.split('|'), l = x => (x ? x.split(',') : []); return [id, { main: l(a), help: l(b), tendons: l(s), joints: l(j), pos: p ? p.split(' ') : [], dose: d }]; }));
const STRETCH_REPS = /^(kostka|krazenia-kostek|mob-paluch|rotacja-piersiowa|mob-kolana|roz-rotacja-szyi)$/;
const stretchDose = id => { const d = STRETCH[id].dose, n = +d.slice(1).split('x')[0], side = d[0] === 'S' ? ' na stronę' : ''; if (d.includes('x')) return d.split('x')[1] + ' × ' + n + ' s' + side; if (d[0] === 'N' || STRETCH_REPS.test(id)) return n + ' powtórzeń' + side; return '2 × ' + n + ' s' + side; };
// Wszystko, na co działa ćwiczenie, i odwrotnie
const stretchesFor = k => Object.keys(STRETCH).filter(id => { const s = STRETCH[id]; return [s.main, s.tendons, s.joints].some(l => l.includes(k)); }).concat(Object.keys(STRETCH).filter(id => STRETCH[id].help.includes(k)));
const STRETCH_ACT = { cg: 'z.wy z.bo', dz: 'z.wy z.bo z.ro', mo: 'z.zg z.bo z.ro', kk: 'z.wy z.bo z.ro', gr: 'h.gx', ps: 'h.gx' };
const STRETCH_OPP = { zg: 'wy', wy: 'zg', pr: 'od', rz: 'rw', rw: 'rz', hp: 'ho', ho: 'hp', un: 'ob', ob: 'un', wys: 'sc', sc: 'wys', go: 'do', do: 'go', ch: 'ot', ot: 'ch', pod: 'grz', grz: 'pod', inw: 'ew', ew: 'inw', pw: 'pz', pz: 'pw', bo: 'bo', ro: 'ro', gl: 'gx' };
const stretchOpp = m => m === 'p.od' ? ['p.na'] : m === 'p.na' ? ['p.od'] : (m.endsWith('.od') ? 'pr' : STRETCH_OPP[m.split('.')[1]]).split(' ').map(x => m.split('.')[0] + '.' + x);
const stretchCheck = () => Object.entries(STRETCH).flatMap(([id, s]) => [...s.main, ...s.help].filter(m => { const act = ((MUSCLE_DETAIL[m] ? MUSCLE_DETAIL[m][5] : '') + ' ' + (STRETCH_ACT[m] || '')).split(' '); return !s.pos.some(p => stretchOpp(p).some(x => act.includes(x))); }).map(m => id + ':' + m));
