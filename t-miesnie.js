'use strict';
/* Dokładne przypisanie ćwiczeń do mięśni.
   Zasada liczenia: seria, w której mięsień wykonuje główną pracę, to 1, a seria pomocnicza to 0,5
   (liczenie „ułamkowe”, Pelland i in. 2024). Każde ćwiczenie ma listę ruchów w stawach, którym stawia opór,
   a każdy mięsień listę ruchów, które wykonuje. detailCheck() pilnuje, aby przypisanie zgadzało się z ruchem.
   Badania: wiosłowanie i ściąganie – Lehman 2004, Edelburg 2017; barki – Campos 2020, Coratella 2020;
   rotatory barku – Escamilla 2009; pośladki – Macadam 2015, Moore 2020, Neto 2020, Selkowitz 2013;
   przysiad – Kubo 2019; prosty uda – Zabaleta-Korta 2021; tył uda – Bourne 2017; łydki – Kinoshita 2023;
   piszczelowy tylny – Kulig 2004; triceps – Maeo 2022; klatka na skosie – Rodríguez-Ridao 2020;
   biodrowo-lędźwiowy – Hu 2011; czworoboczny lędźwi – Andersson 1996.
   Bez badań dla konkretnego ćwiczenia przypisanie wynika z funkcji mięśnia. */

// kod: [nazwa, partia ogólna z MUSCLE_NAMES, co robi, warstwa modelu 0–4, drobny mięsień (nie zgłaszamy jako zaniedbany), ruchy]
// Ruchy: b bark, l łopatka, k łokieć, p przedramię, n nadgarstek, c chwyt, t tułów, h biodro, g kolano, s stopa
const MUSCLE_DETAIL = {
  kg: ['Klatka, część górna', 'klatka', 'Unosi ramię w przód i prowadzi je do środka.', 0, 0, 'b.zg b.hp b.rw b.pr'],
  kd: ['Klatka, część środkowa i dolna', 'klatka', 'Prowadzi ramię do środka, przed klatkę.', 0, 0, 'b.hp b.pr b.rw'],
  mw: ['Piersiowy mniejszy', 'klatka', 'Ściąga łopatkę w dół i do przodu.', 2, 1, 'l.ob l.wys l.do'],
  zb: ['Mięsień zębaty przedni', 'klatka', 'Wysuwa łopatkę do przodu i obraca ją, gdy unosisz rękę.', 0, 1, 'l.wys l.go'],
  bp: ['Barki, przód', 'barki', 'Unosi ramię w przód.', 0, 0, 'b.zg b.hp b.rw b.od'],
  bb: ['Barki, bok', 'barki', 'Unosi ramię w bok.', 0, 0, 'b.od'],
  bt: ['Barki, tył', 'barki', 'Odciąga ramię w tył i obraca je na zewnątrz.', 0, 0, 'b.wy b.ho b.rz'],
  bi: ['Biceps', 'biceps', 'Zgina łokieć i odwraca dłoń ku górze.', 0, 0, 'k.zg p.od b.zg'],
  ra: ['Mięsień ramienny', 'biceps', 'Leży pod bicepsem i zgina łokieć przy każdym chwycie.', 2, 1, 'k.zg'],
  kr: ['Mięsień kruczo-ramienny', 'barki', 'Unosi ramię w przód i przysuwa je do tułowia.', 2, 1, 'b.zg b.pr b.hp'],
  tl: ['Triceps, głowa długa', 'triceps', 'Prostuje łokieć i pomaga cofać ramię.', 0, 0, 'k.wy b.wy b.pr'],
  tb: ['Triceps, głowa boczna i przyśrodkowa', 'triceps', 'Prostuje łokieć.', 0, 0, 'k.wy'],
  rr: ['Mięsień ramienno-promieniowy', 'przedramiona', 'Zgina łokieć, najmocniej przy chwycie młotkowym.', 0, 1, 'k.zg'],
  nw: ['Mięśnie obracające przedramię', 'przedramiona', 'Obracają dłoń w dół i w górę.', 3, 1, 'p.na p.od'],
  zn: ['Zginacze nadgarstka i palców', 'przedramiona', 'Zginają nadgarstek i zaciskają dłoń.', 0, 1, 'n.zg c.ch n.st'],
  pn: ['Prostowniki nadgarstka i palców', 'przedramiona', 'Prostują nadgarstek i palce oraz usztywniają nadgarstek przy chwycie.', 0, 1, 'n.wy c.ot n.st'],
  bz: ['Mięsień prosty brzucha', 'brzuch', 'Zgina tułów i nie pozwala wygiąć pleców.', 0, 0, 't.zg'],
  sk: ['Skośne zewnętrzne brzucha', 'skosy', 'Skręcają i pochylają tułów.', 0, 0, 't.zg t.bo t.ro'],
  sw: ['Skośne wewnętrzne brzucha', 'skosy', 'Leżą pod zewnętrznymi. Skręcają i pochylają tułów.', 2, 0, 't.zg t.bo t.ro t.br'],
  po: ['Poprzeczny brzucha', 'brzuch', 'Najgłębszy mięsień brzucha. Działa jak pas, który napina ścianę brzucha.', 3, 0, 't.br t.ro'],
  cg: ['Czworoboczny, część górna', 'plecy', 'Unosi łopatkę i obraca ją, gdy podnosisz rękę.', 0, 1, 'l.un l.go'],
  cs: ['Czworoboczny, część środkowa', 'plecy', 'Ściąga łopatkę do kręgosłupa.', 0, 0, 'l.sc'],
  cd: ['Czworoboczny, część dolna', 'plecy', 'Ściąga łopatkę w dół i do kręgosłupa.', 0, 0, 'l.ob l.sc l.go'],
  ro: ['Równoległoboczne', 'plecy', 'Leżą pod czworobocznym. Ściągają łopatkę do kręgosłupa i w górę.', 1, 0, 'l.sc l.do l.un'],
  dz: ['Dźwigacz łopatki', 'plecy', 'Biegnie od szyi do łopatki i ją unosi.', 1, 1, 'l.un l.do'],
  ns: ['Najszerszy grzbietu', 'plecy', 'Przyciąga ramię w dół i w tył.', 0, 0, 'b.wy b.pr b.rw l.ob'],
  ow: ['Obły większy', 'plecy', 'Pomaga najszerszemu przyciągać ramię.', 0, 1, 'b.wy b.pr b.rw'],
  rt: ['Podgrzebieniowy i obły mniejszy', 'barki', 'Obracają ramię na zewnątrz i stabilizują bark.', 0, 0, 'b.rz b.ho b.st'],
  nd: ['Nadgrzebieniowy', 'barki', 'Pomaga unosić ramię w bok i stabilizuje bark.', 1, 1, 'b.od b.st'],
  pd: ['Podłopatkowy', 'barki', 'Leży na przedniej stronie łopatki. Obraca ramię do środka i stabilizuje bark.', 3, 1, 'b.rw b.st'],
  pg: ['Prostowniki grzbietu', 'plecy', 'Leżą wzdłuż kręgosłupa i utrzymują plecy proste.', 1, 0, 't.wy t.bo'],
  cl: ['Czworoboczny lędźwi', 'plecy', 'Łączy miednicę z żebrami. Pochyla tułów w bok i go stabilizuje.', 2, 1, 't.bo t.wy'],
  pw: ['Pośladkowy wielki', 'posladki', 'Prostuje biodro i obraca udo na zewnątrz.', 0, 0, 'h.wy h.rz h.od'],
  ps: ['Pośladkowy średni', 'posladki', 'Odwodzi nogę i utrzymuje miednicę w poziomie.', 1, 0, 'h.od'],
  pm: ['Pośladkowy mały', 'posladki', 'Leży pod średnim i razem z nim odwodzi nogę.', 2, 1, 'h.od h.rw'],
  gr: ['Głębokie rotatory biodra', 'posladki', 'Obracają udo na zewnątrz i stabilizują biodro.', 1, 1, 'h.rz'],
  ob: ['Mięśnie obszerne uda', 'uda', 'Prostują kolano.', 0, 0, 'g.wy'],
  pu: ['Mięsień prosty uda', 'uda', 'Prostuje kolano i zgina biodro.', 0, 1, 'g.wy h.zg'],
  bd: ['Biodrowo-lędźwiowy', 'uda', 'Najsilniejszy zginacz biodra. Unosi udo w stronę tułowia.', 4, 1, 'h.zg'],
  kw: ['Krawiecki', 'uda', 'Zgina biodro, odwodzi udo i obraca je na zewnątrz.', 0, 1, 'h.zg h.od h.rz g.zg'],
  tf: ['Napinacz powięzi szerokiej', 'uda', 'Odwodzi nogę, zwłaszcza lekko wysuniętą do przodu.', 0, 1, 'h.od h.zg h.rw'],
  aw: ['Przywodziciel wielki', 'uda', 'Przyciąga udo do środka i pomaga prostować biodro w głębokim przysiadzie.', 0, 0, 'h.pr h.wy'],
  pr: ['Przywodziciele krótszy, dłuższy i smukły', 'uda', 'Przyciągają udo do środka.', 0, 0, 'h.pr h.zg'],
  td: ['Tył uda', 'tyl', 'Prostuje biodro i zgina kolano.', 0, 0, 'h.wy g.zg'],
  dk: ['Dwugłowy uda, głowa krótka', 'tyl', 'Zgina kolano. Nie pracuje w martwym ciągu, bo nie przechodzi przez biodro.', 0, 1, 'g.zg'],
  br: ['Łydka, mięsień brzuchaty', 'lydki', 'Unosi piętę, najmocniej przy prostym kolanie.', 0, 0, 's.pod g.zg'],
  pl: ['Łydka, mięsień płaszczkowaty', 'lydki', 'Unosi piętę, także przy zgiętym kolanie.', 0, 0, 's.pod'],
  pt: ['Piszczelowy tylny', 'lydki', 'Podtrzymuje łuk stopy i kieruje ją do środka.', 2, 1, 's.inw s.pod'],
  zp: ['Długie zginacze palców stopy', 'lydki', 'Podwijają palce stopy.', 2, 1, 's.pz s.pod s.inw'],
  pi: ['Piszczelowy przedni', 'lydki', 'Unosi stopę.', 0, 1, 's.grz s.inw'],
  pp: ['Długie prostowniki palców stopy', 'lydki', 'Prostują palce stopy i pomagają ją unosić.', 0, 1, 's.pw s.grz s.ew'],
  st: ['Mięśnie strzałkowe', 'lydki', 'Odwodzą stopę na zewnątrz i stabilizują kostkę.', 0, 1, 's.ew s.pod']
};

// ćwiczenie|główne|pomocnicze|ruchy
const DETAIL_ROWS = `
przysiad-krzeslo|ob,pw|aw|g.wy h.wy
przysiad-masa|ob,pw|aw|g.wy h.wy
goblet|ob,pw|aw,pg|g.wy h.wy t.wy
przysiad-hantel|ob,pw|aw,pg|g.wy h.wy t.wy
sumo|ob,pw,aw|pr,pg|g.wy h.wy h.pr t.wy
przysiad-miniband|ob,pw|aw,ps,pm,gr|g.wy h.wy h.od h.rz
wall-sit|ob|pu|g.wy
wykrok-tyl|ob,pw|aw,ps,pm|g.wy h.wy h.od
zakrok|ob,pw|aw,ps,pm|g.wy h.wy h.od
wykroki-chodzone|ob,pw|aw,ps,pm|g.wy h.wy h.od
bulgar|ob,pw|aw,ps,pm|g.wy h.wy h.od
wejscie-hantle|ob,pw|aw,ps,pm|g.wy h.wy h.od
wejscie|ob,pw|aw,ps,pm|g.wy h.wy h.od
przywodzenie-stojac|pr,aw||h.pr
przywodzenie-bok|pr,aw||h.pr
sciskanie-poduszki|pr,aw||h.pr
rdl|td,pw|aw,pg|h.wy t.wy
martwy-guma|td,pw|aw,pg|h.wy t.wy
martwy-hantle|pw,td|aw,ob,pg|h.wy g.wy t.wy
martwy-sumo|pw,td|aw,pr,ob,pg|h.wy g.wy h.pr t.wy
rdl-jednonoz|td,pw|aw,ps,pm,pg|h.wy h.od t.wy
most|pw|td|h.wy
most-tasma|pw|td|h.wy
most-miniband|pw|td,ps,pm,gr|h.wy h.od h.rz
most-jednonoz|pw|td,ps,pm|h.wy h.od
hip-thrust|pw|td,aw,ob|h.wy g.wy
clamshell|gr,pw|ps|h.rz h.od
donkey-kick|pw|td|h.wy
kickback-klek|pw|td|h.wy
kickback-stojac|pw|td,ps|h.wy h.od
fire-hydrant|ps|pw,pm,gr|h.od h.rz
odwodzenie-stojac|ps,pm|tf|h.od
odwodzenie-lezac|ps,pm|tf|h.od
odwodzenie-skos|ps,pw,pm|gr|h.od h.wy h.rz
odwodzenie-kolan|ps|pw,pm,gr,tf|h.od h.rz
chod-bokiem|ps,pm|pw,tf|h.od
monster-bok|ps,pm|pw,tf|h.od
monster-przod|ps,pm|pw,tf|h.od
monster-miniband|ps,pm|pw,tf|h.od
rotacja-biodra|gr|pw|h.rz
pieta-kolano|kw,bd|gr|h.zg h.rz h.od
kolano-zewnatrz|kw,bd|ps,tf|h.zg h.od
noga-skos-lezac|tf,pm|ps|h.od h.zg
noga-skos-przod|tf|bd,ps,pm|h.od h.zg
wioslo-hantle|ns,cs,ro|ow,bt,cd,bi,ra,rr,pg|b.wy l.sc k.zg t.wy
wioslo-opad-tasma|ns,cs,ro|ow,bt,cd,bi,ra,rr,pg|b.wy l.sc k.zg t.wy
wioslo-jednoracz|ns,cs,ro|ow,bt,cd,bi,ra,rr|b.wy l.sc k.zg
wioslo-podparcie|ns,cs,ro|ow,bt,cd,bi,ra,rr|b.wy l.sc k.zg
wioslo-siad|ns,cs,ro|ow,bt,cd,bi,ra,rr|b.wy l.sc k.zg
wioslo-siad-otwarta|ns,cs,ro|ow,bt,cd,bi,ra,rr|b.wy l.sc k.zg
wioslo-guma-stojac|ns,cs,ro|ow,bt,cd,bi,ra,rr|b.wy l.sc k.zg
sciaganie-tasmy|ns,ow|cd,ro,bi,ra,rr|b.pr l.ob l.do k.zg
sciaganie-gumy|ns,ow|cd,ro,bi,ra,rr|b.pr l.ob l.do k.zg
sciaganie-lopatek|cd,mw|ns|l.ob
wypychanie-krzeslo|mw,ns|cd|l.ob
barki-podpor-tyl|mw,cd|ns|l.ob
face-pull|bt,cs,rt|cd,ro|b.ho b.rz l.sc
face-pull-guma|bt,cs,rt|cd,ro|b.ho b.rz l.sc
pull-apart|bt,cs|ro,rt,cd|b.ho l.sc
pull-apart-guma|bt,cs|ro,rt,cd|b.ho l.sc
pull-apart-otwarta|bt,cs|ro,rt,cd|b.ho l.sc
reverse-fly|bt,cs|ro,rt,cd|b.ho l.sc
odwodzenie-opad|bt,cs|ro,rt,cd|b.ho l.sc
rotacja-barku|rt|bt|b.rz
rotacja-lezac|rt|bt|b.rz
rotacja-wew-tasma|pd|ns,kd,ow|b.rw
rotacja-wew-lezac|pd|ns,kd,ow|b.rw
rotacja-wew-90|pd|ns,kd,ow|b.rw
y-lezac|cd|cs,bt,rt,nd|l.ob l.sc b.ho b.od
y-hantle|cd,bt|cs,bb,rt,nd|l.ob l.sc b.ho b.od
szrugsy|cg,dz|ro,zn,pn|l.un c.ch n.st
szrugsy-guma|cg,dz|ro,zn,pn|l.un c.ch n.st
szrugsy-jednoracz|cg,dz|ro,zn,pn|l.un c.ch n.st
superman|pg|pw,td|t.wy h.wy
unoszenie-tulowia|pg|pw,td|t.wy h.wy
pompki|kd,tb|kg,bp,tl,zb,bz|b.hp k.wy l.wys t.zg
pompki-podwyzszenie|kd,tb|kg,bp,tl,zb,bz|b.hp k.wy l.wys t.zg
pompki-kolana|kd,tb|kg,bp,tl,zb,bz|b.hp k.wy l.wys t.zg
pompki-nogi-wyzej|kg,kd,tb|bp,tl,zb,bz|b.hp b.zg k.wy l.wys t.zg
pompki-sciana|kd,tb|kg,bp,tl,zb|b.hp k.wy l.wys
wyciskanie-tasma|kd,tb|kg,bp,tl,zb|b.hp k.wy l.wys
wyciskanie-otwarta|kd,tb|kg,bp,tl,zb|b.hp k.wy l.wys
wyciskanie-podloga|kd,tb|kg,bp,tl|b.hp k.wy
wyciskanie-lezac|kd,tb|kg,bp,tl|b.hp k.wy
wyciskanie-skos|kg,bp,tb|kd,tl|b.hp b.zg k.wy
rozpietki|kd|kg,bp,kr|b.hp
przywodzenie-ramienia|kr,kg|kd,bp|b.zg b.hp b.pr
tasma-dol-gora|kg,kr|kd,bp|b.hp b.zg
zebaty-hantel|zb|mw|l.wys
pompki-lopatkowe|zb|pd|l.wys b.st
pompki-lopatkowe-klek|zb|pd|l.wys b.st
ohp|bp,bb,tb|tl,cg,zb,nd,pd|b.zg b.od k.wy l.go b.st
ohp-siedzac|bp,bb,tb|tl,cg,zb,nd,pd|b.zg b.od k.wy l.go b.st
ohp-stojac|bp,bb,tb|tl,cg,zb,nd,pd|b.zg b.od k.wy l.go b.st
arnold|bp,bb,tb|tl,cg,zb,nd,pd|b.zg b.od k.wy l.go b.st
ohp-jednoracz|bp,bb,tb|tl,cg,zb,nd,pd,sk,sw,cl|b.zg b.od k.wy l.go b.st t.bo
unoszenie-bok|bb|bp,nd,cg,zb|b.od l.go
unoszenie-bok-siedzac|bb|bp,nd,cg,zb|b.od l.go
full-can|nd,bb|bp,cg,zb,pd|b.od l.go b.st
full-can-tasma|nd,bb|bp,cg,zb,pd|b.od l.go b.st
odwodzenie-bark-lezac|nd,bb|bp|b.od
unoszenie-przod|bp|kg,kr,cg,zb|b.zg l.go
unoszenie-przod-naprzemian|bp|kg,kr,cg,zb|b.zg l.go
biceps|bi|ra,rr|k.zg
biceps-naprzemian|bi|ra,rr|k.zg
biceps-jednoracz|bi|ra,rr|k.zg
biceps-tasma|bi|ra,rr|k.zg
biceps-guma|bi|ra,rr|k.zg
hammer|bi,ra,rr||k.zg
hammer-naprzemian|bi,ra,rr||k.zg
curl-odwrotny|ra,rr|bi,pn|k.zg n.wy
curl-odwrotny-guma|ra,rr|bi,pn|k.zg n.wy
zottman|bi,ra,rr|nw,pn|k.zg p.od p.na n.wy
obracanie-hantel|nw|bi|p.na p.od
obracanie-tasma|nw|bi|p.na p.od
triceps-glowa|tl,tb||k.wy
kickback-triceps|tl,tb||k.wy
kickback-triceps-2|tl,tb||k.wy
triceps-tasma|tl,tb||k.wy
triceps-otwarta|tl,tb||k.wy
nadgarstek-gora|pn||n.wy
nadgarstek-tasma|pn||n.wy
palce-guma|pn||c.ot
nadgarstek-dol|zn||n.zg
wspiecia-hantle|br,pl|pt,zp,st|s.pod
wspiecia|br,pl|pt,zp,st|s.pod
wspiecia-jednonoz|br,pl|pt,zp,st|s.pod
wspiecia-siedzac|pl|pt,zp,st|s.pod
wspiecia-poduszka|br,pl,pt|zp|s.pod s.inw
przywodzenie-stopy|pt|zp|s.inw
palce-recznik|zp||s.pz
palce-stopy-tasma|zp||s.pz
palce-sciana|pi,pp||s.grz s.pw
marsz-pieta|pi,pp||s.grz s.pw
stopa-tasma|pi|pp|s.grz
stopa-zewnatrz|st|pp|s.ew
stopy-miniband|st|pp|s.ew
stanie-jednonoz|st,pt|pi,pl,ps,pm|s.ew s.inw s.pod h.od
prostowanie-kolan|ob,pu||g.wy
nordic-odwrotny|ob,pu|bz|g.wy t.zg
unoszenie-prostej|pu,bd|tf,kw,po|h.zg t.br
marsz-miniband|bd|pu,tf,kw,po|h.zg t.br
zsuwanie-piet|td,dk|pw|g.zg h.wy
uginanie-kolana-lezac|td,dk|br,kw|g.zg
uginanie-kolana-siedzac|td,dk|br,kw|g.zg
plank|bz|sk,sw,po|t.zg t.br
plank-kolana|bz|sk,sw,po|t.zg t.br
plank-barki|bz,sk,sw|po,zb|t.zg t.ro t.br l.wys
barki-podpor|bz,sk,sw|po,zb|t.zg t.ro t.br l.wys
dead-bug|bz,po|sk,sw|t.zg t.br
semi-hollow|bz,po|sk,sw|t.zg t.br
hollow|bz|sk,sw,po,bd,pu|t.zg t.br h.zg
wciaganie-brzucha|po|sw|t.br
bird-dog|pg,po|pw,sw,sk|t.wy t.ro t.br h.wy
side-plank|sk,sw,cl,ps|po,pm|t.bo t.br h.od
side-plank-kolana|sk,sw,cl|po,ps,pm|t.bo t.br h.od
side-plank-rotacje|sk,sw|cl,ps,pm,po,zb|t.bo t.ro t.br h.od l.wys
pallof|sk,sw|po|t.ro t.br
pallof-klek|sk,sw|po|t.ro t.br
pallof-wykrok|sk,sw|po|t.ro t.br
pallof-guma|sk,sw|po|t.ro t.br
pallof-wykrok-guma|sk,sw|po|t.ro t.br
rotacje-tasma|sk,sw|po|t.ro
wycieraczki|sk,sw|po|t.ro
chop-klek|sk,sw|po,bp|t.ro b.zg
russian-twist|sk,sw|bz,po|t.ro t.zg
heel-taps|sk,sw|bz|t.bo t.zg
rowerek|bz,sk,sw|bd,pu|t.zg t.ro h.zg
rewersy|bz|sk,sw|t.zg
nozyce|bd,bz|pu,po|h.zg t.zg t.br
kolana-miniband|bd|pu,bz,po|h.zg t.zg t.br
kolana-zwis|bz,bd|pu,tf,sk,sw,zn|t.zg h.zg c.ch
kolana-zwis-skos|bz,sk,sw|bd,pu,zn|t.zg t.ro h.zg c.ch
suitcase|sk,sw,cl,zn|po,cg,dz,pn|t.bo t.br c.ch l.un n.st
farmer|zn,cg|dz,pn|c.ch l.un n.st
mountain-climber|bz|bd,pu,sw,zb|t.zg h.zg l.wys
bear-crawl|bz|ob,bp,zb,sw,po|t.zg t.br g.wy b.zg l.wys
marsz-kolana||bd,pu,br,pl|h.zg s.pod
pajacyki||br,pl,ps,bb|s.pod h.od b.od
shadow-boxing||bp,tb,zb,sk,sw|b.zg k.wy l.wys t.ro
step-touch||ps,pm,br|h.od s.pod
podciaganie-neg|ns,ow,bi|cd,ro,ra,rr,zn|b.pr l.ob l.do k.zg c.ch
podciaganie-tasma|ns,ow,bi|cd,ro,ra,rr,zn|b.pr l.ob l.do k.zg c.ch
lopatki-zwis|cd,mw|ns,zn|l.ob c.ch
zwis-aktywny|zn|ns,cd,mw|c.ch l.ob
zwis|zn||c.ch
`;
const EXERCISE_DETAIL = Object.fromEntries(DETAIL_ROWS.trim().split('\n').map(r => { const [id, a, b, d] = r.split('|'), l = s => (s ? s.split(',') : []); return [id, [l(a), l(b), d.split(' ')]]; }));
// Zwraca przypisania, w których mięsień nie wykonuje żadnego ruchu z ćwiczenia, oraz ruchy bez mięśnia
const detailCheck = () => Object.entries(EXERCISE_DETAIL).flatMap(([id, [a, b, d]]) => { const act = m => MUSCLE_DETAIL[m][5].split(' '), all = [...a, ...b]; return [...all.filter(m => !act(m).some(x => d.includes(x))).map(m => id + ':' + m), ...d.filter(x => !all.some(m => act(m).includes(x))).map(x => id + ':' + x)]; });

// Z listy [{id, sets}] robi podsumowanie każdego mięśnia: serie główne, pomocnicze, suma ważona i ćwiczenia
function detailLoad(list) {
  const out = Object.fromEntries(Object.keys(MUSCLE_DETAIL).map(m => [m, { main: 0, help: 0, total: 0, ex: {} }])), unknown = {};
  list.forEach(({ id, sets }) => {
    const d = EXERCISE_DETAIL[id]; if (!d) { unknown[id] = (unknown[id] || 0) + sets; return; }
    [d[0], d[1]].forEach((ms, k) => ms.forEach(m => { const o = out[m]; o[k ? 'help' : 'main'] += sets; o.total += k ? sets / 2 : sets; const x = o.ex[id] ||= { sets: 0, main: !k }; x.sets += sets; }));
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

// ---------- Dawne 12 partii ----------
// Starsze ekrany (mapa, równowaga, generator, raporty) pokazują 12 partii. Wynikają one z dokładnych danych, więc wszędzie liczy się to samo.
// Ćwiczenie zmienione lub dodane ręcznie zachowuje mięśnie wybrane przez użytkowniczkę.
const DETAIL_GROUPS = Object.fromEntries(Object.entries(EXERCISE_DETAIL).map(([id, [a, b]]) => { const g = l => [...new Set(l.map(m => MUSCLE_DETAIL[m][1]))], main = g(a); return [id, [main, g(b).filter(x => !main.includes(x))]]; }));
// Biblioteka: ćwiczenia kondycyjne bez głównego mięśnia zachowują dotychczasowy opis, bo generator wybiera po nim ćwiczenia
Object.entries(DETAIL_GROUPS).forEach(([id, [main, help]]) => { if (CATALOG[id] && main.length) Object.assign(CATALOG[id], { main, help }); });
