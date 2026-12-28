'use strict';
/* Dokładne przypisanie ćwiczeń do mięśni.
   Zasada liczenia: seria, w której mięsień wykonuje główną pracę, to 1, a seria pomocnicza to 0,5
   (liczenie „ułamkowe”, Pelland i in. 2024). Przypisania wynikają z funkcji mięśni i z badań:
   - wiosłowanie a ściąganie z góry: Lehman i in. 2004; Edelburg 2017 (praca UW–La Crosse),
   - części mięśnia naramiennego: Campos i in. 2020; Coratella i in. 2020,
   - pośladkowy średni i wielki: Macadam i in. 2015; Moore i in. 2020; Neto i in. 2020,
   - łydki stojąc i siedząc: Kinoshita i in. 2023; klatka na skosie: Rodríguez-Ridao i in. 2020,
   - prostowanie kolan a mięsień prosty uda: Zabaleta-Korta i in. 2021,
   - przysiad nie rozwija wyraźnie tyłu ud ani mięśnia prostego uda: Kubo i in. 2019. */

// kod: [nazwa, partia ogólna z MUSCLE_NAMES, co robi, warstwa głęboka, drobny mięsień (nie zgłaszamy jako zaniedbany)]
const MUSCLE_DETAIL = {
  kg: ['Klatka, część górna', 'klatka', 'Unosi ramię w przód i do środka.'],
  kd: ['Klatka, część środkowa i dolna', 'klatka', 'Wypycha ramiona przed siebie.'],
  bp: ['Barki, przód', 'barki', 'Unosi ramię w przód i pracuje przy każdym wyciskaniu.'],
  bb: ['Barki, bok', 'barki', 'Unosi ramię w bok.'],
  bt: ['Barki, tył', 'barki', 'Odciąga ramię w tył.'],
  bi: ['Biceps', 'biceps', 'Zgina łokieć i odwraca dłoń ku górze.'],
  ra: ['Mięsień ramienny', 'biceps', 'Leży pod bicepsem i zgina łokieć przy każdym chwycie.'],
  tl: ['Triceps, głowa długa', 'triceps', 'Prostuje łokieć i pomaga cofać ramię.'],
  tb: ['Triceps, głowa boczna i przyśrodkowa', 'triceps', 'Prostuje łokieć.'],
  rr: ['Mięsień ramienno-promieniowy', 'przedramiona', 'Zgina łokieć, najmocniej przy chwycie młotkowym.'],
  zn: ['Zginacze nadgarstka i palców', 'przedramiona', 'Utrzymują chwyt.'],
  pn: ['Prostowniki nadgarstka i palców', 'przedramiona', 'Stabilizują nadgarstek.', 0, 1],
  bz: ['Mięsień prosty brzucha', 'brzuch', 'Zgina tułów i nie pozwala wygiąć pleców.'],
  sk: ['Mięśnie skośne brzucha', 'skosy', 'Skręcają tułów i bronią go przed skrętem.'],
  zb: ['Mięsień zębaty przedni', 'klatka', 'Przysuwa łopatkę do żeber i obraca ją przy unoszeniu ręki.', 0, 1],
  cg: ['Czworoboczny, część górna', 'plecy', 'Unosi barki i łopatki.', 0, 1],
  cs: ['Czworoboczny, część środkowa', 'plecy', 'Ściąga łopatki do kręgosłupa.'],
  cd: ['Czworoboczny, część dolna', 'plecy', 'Ściąga łopatki w dół.'],
  ro: ['Równoległoboczne', 'plecy', 'Leżą pod czworobocznym i ściągają łopatki.', 1],
  ns: ['Najszerszy grzbietu i obły większy', 'plecy', 'Przyciąga ramię w dół i do tułowia.'],
  rt: ['Rotatory barku', 'barki', 'Obracają ramię na zewnątrz i stabilizują bark.'],
  pg: ['Prostowniki grzbietu', 'plecy', 'Leżą wzdłuż kręgosłupa i utrzymują plecy proste.', 1],
  pw: ['Pośladkowy wielki', 'posladki', 'Prostuje biodro.'],
  ps: ['Pośladkowy średni i mały', 'posladki', 'Odwodzi nogę i utrzymuje miednicę w poziomie.', 1],
  ob: ['Mięśnie obszerne uda', 'uda', 'Prostują kolano.'],
  pu: ['Mięsień prosty uda', 'uda', 'Prostuje kolano i zgina biodro.', 0, 1],
  zg: ['Zginacze biodra', 'uda', 'Unoszą kolano w stronę tułowia.', 0, 1],
  pr: ['Przywodziciele', 'uda', 'Przyciągają udo do środka i pomagają wstać z głębokiego przysiadu.'],
  td: ['Tył uda', 'tyl', 'Prostuje biodro i zgina kolano.'],
  br: ['Łydka, mięsień brzuchaty', 'lydki', 'Unosi piętę przy wyprostowanym kolanie.'],
  pl: ['Łydka, mięsień płaszczkowaty', 'lydki', 'Unosi piętę, także przy zgiętym kolanie.'],
  pi: ['Piszczelowy przedni', 'lydki', 'Unosi stopę.', 0, 1],
  st: ['Mięśnie strzałkowe', 'lydki', 'Stabilizują kostkę z boku.', 0, 1]
};

// ćwiczenie|główne|pomocnicze
const DETAIL_ROWS = `
wyciskanie-skos|kg,bp,tb|kd,tl
pompki-nogi-wyzej|kg,kd,bp,tb|tl,zb,bz
tasma-dol-gora|kg|kd,bp
zebaty-hantel|zb|
pompki-lopatkowe-klek|zb|
szrugsy|cg|zn,pn
szrugsy-guma|cg|zn,pn
y-lezac|cd|bt,rt,cs
y-hantle|cd,bt|bb,cs,rt
rotacja-lezac|rt|bt
unoszenie-tulowia|pg|pw
prostowanie-kolan|ob,pu|
unoszenie-prostej|pu,zg|bz
nordic-odwrotny|ob,pu|bz
marsz-miniband|zg|pu,bz
przywodzenie-bok|pr|
sciskanie-poduszki|pr|bz
wspiecia-jednonoz|br,pl|st
wspiecia-siedzac|pl|st
palce-sciana|pi|
stopa-tasma|pi|
marsz-pieta|pi|
stopa-zewnatrz|st|
stopy-miniband|st|
stanie-jednonoz|st|pi,ps,pl
curl-odwrotny|ra,rr|bi,pn
curl-odwrotny-guma|ra,rr|bi,pn
nadgarstek-gora|pn|
nadgarstek-tasma|pn|
palce-guma|pn|
nadgarstek-dol|zn|
przysiad-krzeslo|ob,pw|pr
przysiad-masa|ob,pw|pr
goblet|ob,pw|pr,pg
przysiad-hantel|ob,pw|pr,pg
sumo|ob,pw,pr|pg
przysiad-miniband|ob,pw|pr,ps
wall-sit|ob|pu
wykrok-tyl|ob,pw|pr,ps
zakrok|ob,pw|pr,ps
wykroki-chodzone|ob,pw|pr,ps
bulgar|ob,pw|pr,ps
wejscie-hantle|ob,pw|pr,ps
wejscie|ob,pw|pr,ps
przywodzenie-stojac|pr|
rdl|td,pw|pg
martwy-hantle|pw,td|pg,ob,pr
martwy-sumo|pw,td|pg,ob,pr
rdl-jednonoz|td,pw|ps,pg
martwy-guma|td,pw|pg
most|pw|td
most-miniband|pw|td,ps
most-tasma|pw|td
most-jednonoz|pw|td,ps
hip-thrust|pw|td,ob
clamshell|ps|pw
donkey-kick|pw|td
fire-hydrant|ps|pw
odwodzenie-stojac|ps|
odwodzenie-lezac|ps|
odwodzenie-skos|ps,pw|
odwodzenie-kolan|ps|pw
kickback-stojac|pw|td
kickback-klek|pw|td
chod-bokiem|ps|pw
monster-bok|ps|pw
monster-przod|ps|pw
monster-miniband|ps|pw
wioslo-hantle|ns,cs,ro|bt,cd,bi,ra,pg
wioslo-jednoracz|ns,cs,ro|bt,cd,bi,ra
wioslo-podparcie|ns,cs,ro|bt,cd,bi,ra
wioslo-opad-tasma|ns,cs,ro|bt,cd,bi,ra,pg
wioslo-siad|ns,cs,ro|bt,cd,bi,ra
wioslo-siad-otwarta|ns,cs,ro|bt,cd,bi,ra
wioslo-guma-stojac|ns,cs,ro|bt,cd,bi,ra
sciaganie-tasmy|ns|cd,bi,ra
sciaganie-gumy|ns|cd,bi,ra
sciaganie-lopatek|cd|ns
face-pull|bt,cs,rt|cd,ro
face-pull-guma|bt,cs,rt|cd,ro
pull-apart|bt,cs|ro,rt
pull-apart-guma|bt,cs|ro,rt
pull-apart-otwarta|bt,cs|ro,rt
rotacja-barku|rt|bt
reverse-fly|bt,cs|ro,rt
odwodzenie-opad|bt,cs|ro,rt
superman|pg|pw,td
pompki|kd,tb|kg,bp,zb,bz
pompki-sciana|kd,tb|kg,bp,zb
pompki-podwyzszenie|kd,tb|kg,bp,zb,bz
pompki-kolana|kd,tb|kg,bp,zb,bz
wyciskanie-podloga|kd,tb|kg,bp
wyciskanie-lezac|kd,tb|kg,bp
rozpietki|kd|kg,bp
wyciskanie-tasma|kd,tb|kg,bp,zb
wyciskanie-otwarta|kd,tb|kg,bp,zb
ohp|bp,bb|tb,cg,zb
ohp-siedzac|bp,bb|tb,cg,zb
ohp-stojac|bp,bb|tb,cg,zb
ohp-jednoracz|bp,bb|tb,cg,zb,sk
arnold|bp,bb|tb,cg,zb
unoszenie-bok|bb|bp,cg
unoszenie-bok-siedzac|bb|bp,cg
unoszenie-przod|bp|kg
unoszenie-przod-naprzemian|bp|kg
pompki-lopatkowe|zb|
biceps|bi|ra,rr
biceps-naprzemian|bi|ra,rr
biceps-jednoracz|bi|ra,rr
hammer|bi,ra,rr|
hammer-naprzemian|bi,ra,rr|
biceps-tasma|bi|ra,rr
biceps-guma|bi|ra,rr
triceps-glowa|tl,tb|
kickback-triceps|tl,tb|
kickback-triceps-2|tl,tb|
triceps-tasma|tl,tb|
triceps-otwarta|tl,tb|
wspiecia-hantle|br,pl|st
wspiecia|br,pl|st
plank|bz|sk,zb
plank-kolana|bz|sk
plank-barki|bz,sk|zb
barki-podpor|bz,sk|zb
dead-bug|bz|sk
bird-dog|pg|pw,sk
hollow|bz|sk,zg
semi-hollow|bz|sk
side-plank|sk|ps,bz
side-plank-kolana|sk|ps,bz
side-plank-rotacje|sk|ps,zb
pallof|sk|bz
pallof-klek|sk|bz
pallof-wykrok|sk|bz
pallof-guma|sk|bz
pallof-wykrok-guma|sk|bz
rotacje-tasma|sk|bz
chop-klek|sk|bz,bp
russian-twist|sk|bz
wycieraczki|sk|bz
heel-taps|sk|bz
rowerek|bz,sk|zg
rewersy|bz|sk
nozyce|bz,zg|
kolana-miniband|zg|bz
kolana-zwis|bz,zg|sk,zn
kolana-zwis-skos|sk,bz|zg,zn
suitcase|sk,zn|pg,cg,pn
farmer|zn,cg|sk,pn
mountain-climber|bz|zg,zb
bear-crawl|bz|ob,bp,zb
marsz-kolana||zg,ob,br
pajacyki||br,ps,bb
shadow-boxing||bp,sk
step-touch||ps,br
podciaganie-neg|ns,bi|cd,cs,ra,zn
podciaganie-tasma|ns,bi|cd,cs,ra,zn
lopatki-zwis|cd|ns,zn
zwis-aktywny|zn|ns,cd
zwis|zn|`;
const EXERCISE_DETAIL = Object.fromEntries(DETAIL_ROWS.trim().split('\n').map(r => { const [id, a, b] = r.split('|'), l = s => (s ? s.split(',') : []); return [id, [l(a), l(b)]]; }));

// Z listy [{id, sets}] robi podsumowanie każdego mięśnia: serie główne, pomocnicze, suma ważona i ćwiczenia
function detailLoad(list) {
  const out = Object.fromEntries(Object.keys(MUSCLE_DETAIL).map(m => [m, { main: 0, help: 0, total: 0, ex: {} }])), unknown = {};
  list.forEach(({ id, sets }) => {
    const d = EXERCISE_DETAIL[id]; if (!d) { unknown[id] = (unknown[id] || 0) + sets; return; }
    d.forEach((ms, k) => ms.forEach(m => { const o = out[m]; o[k ? 'help' : 'main'] += sets; o.total += k ? sets / 2 : sets; const x = o.ex[id] ||= { sets: 0, main: !k }; x.sets += sets; }));
  });
  return { muscles: out, unknown };
}
// To samo dla zapisanych treningów w wybranym okresie. Liczą się tylko wykonane serie robocze.
function detailStats(r) {
  const n = {};
  logs.forEach(l => { if (!inRange(logDay(l), r)) return; array(l.ex).forEach(e => { const s = array(e.sets).filter(isWork).length, c = libOf(e); if (s && !/mobilnosc|rozciaganie/.test(c.pattern || '')) n[c.id] = (n[c.id] || 0) + s; }); });
  return detailLoad(Object.entries(n).map(([id, sets]) => ({ id, sets })));
}
// Ćwiczenia, w których dany mięsień wykonuje główną pracę
const detailExercises = m => Object.keys(EXERCISE_DETAIL).filter(id => EXERCISE_DETAIL[id][0].includes(m));
