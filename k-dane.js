'use strict';
/* Dane, program i obliczenia. Klucze hwt-* są wspólne z wersją klasyczną, a hwt2-* należą do nowej aplikacji. */

// ---------- Dane ----------
const store = {
  get(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } },
  del(key) { try { localStorage.removeItem(key); } catch { /* pamięć niedostępna */ } }
};
const array = v => (Array.isArray(v) ? v : []);
let logs = array(store.get('hwt-v2-logs', null) || store.get('hwt-logs', []));
let plans = array(store.get('hwt-plans', []));
let walks = array(store.get('hwt-treadmill', []));
let season = store.get('hwt2-season', null);   // {start, week, weekStart, levels, easier}
let seasons = array(store.get('hwt2-seasons', [])); // zakończone programy
let draft = store.get('hwt2-draft', null);     // trening w toku
let measures = array(store.get('hwt2-measures', [])); // {date, waist, kg}
let days = store.get('hwt2-days', {});         // {data: {steps, kcal}} z telefonu lub wpisane ręcznie
let settings = { stepGoal: 6000, warm: true, sound: true, jokes: true, weights: [2, 5], level: 2, ...store.get('hwt2-settings', {}) };

const uid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromKey = k => { const [y, m, d] = String(k).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dayKey(d); };
const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 864e5);
const logDay = l => dayKey(new Date(l.date));
const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many}`;
const minutesText = n => plural(n, 'minuta', 'minuty', 'minut');
const longDate = d => d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' });

// ---------- Program ----------
// h: hantle (kg do wyboru), side: powtórzenia na stronę, time: ćwiczenie na czas, next: trudniejszy wariant
const EX = {
  krzeslo: { name: 'Przysiad do krzesła', group: 'Nogi', gear: 'Masa ciała', next: 'goblet', load: 1, both: 1, how: ['Stań tyłem do stabilnego krzesła, stopy ustaw na szerokość bioder.', 'Cofnij biodra i powoli usiądź na brzegu krzesła.', 'Wstań, naciskając całymi stopami na podłogę.'] },
  goblet: { name: 'Goblet squat', group: 'Nogi', gear: 'Hantle', kg: 1, both: 1, how: ['Trzymaj hantel pionowo przy klatce piersiowej.', 'Obniż biodra i prowadź kolana w kierunku palców stóp.', 'Wstań bez odrywania pięt od podłogi.'] },
  wioslo: { name: 'Wiosłowanie jednorącz', group: 'Plecy', gear: 'Hantle', kg: 1, side: 1, how: ['Oprzyj wolną rękę na krześle i pochyl tułów z prostymi plecami.', 'Prowadź łokieć wzdłuż tułowia w stronę biodra.', 'Opuść hantel powoli i nie skręcaj tułowia.'] },
  mostek: { name: 'Glute bridge', group: 'Pośladki', gear: 'Masa ciała', next: 'mostekGuma', load: 1, both: 1, how: ['Połóż się na plecach, ugnij kolana i postaw całe stopy na macie.', 'Napnij pośladki i unieś biodra, nie wyginając pleców.', 'Opuść biodra powoli i swobodnie oddychaj.'] },
  mostekGuma: { name: 'Glute bridge z miniband', group: 'Pośladki', gear: 'Taśma', load: 1, both: 1, next: 'mostek1', how: ['Załóż gumę nad kolana i połóż się na plecach.', 'Rozpychaj gumę kolanami i unieś biodra.', 'Opuść biodra powoli, utrzymując napięcie gumy.'] },
  sciana: { name: 'Pompki przy ścianie', group: 'Klatka', gear: 'Masa ciała', next: 'podwyzszenie', how: ['Oprzyj dłonie o ścianę na wysokości klatki piersiowej.', 'Ugnij łokcie i zbliż klatkę do ściany, utrzymując ciało w linii.', 'Odepchnij się spokojnie i zrób wydech.'] },
  podwyzszenie: { name: 'Pompki z rękami na podwyższeniu', group: 'Klatka', gear: 'Masa ciała', next: 'kolana', how: ['Oprzyj dłonie na stabilnym podwyższeniu, które się nie przesunie.', 'Obniż klatkę, utrzymując ciało w prostej linii.', 'Odepchnij się i zrób wydech.'] },
  rdl: { name: 'Rumuński martwy ciąg', group: 'Pośladki', gear: 'Hantle', kg: 1, pair: 1, how: ['Stań prosto z hantlami przy udach i lekko ugnij kolana.', 'Cofnij biodra i prowadź hantle blisko nóg, utrzymując proste plecy.', 'Wróć do góry przez wyprost bioder.'] },
  birddog: { name: 'Bird dog', group: 'Core', gear: 'Mata', side: 1, base: 6, how: ['Ustaw dłonie pod barkami, a kolana pod biodrami.', 'Wyprostuj przeciwną rękę i nogę bez skręcania bioder.', 'Wróć powoli i zmień stronę.'] },
  stopien: { name: 'Wejście na stopień bez obciążenia', group: 'Nogi', gear: 'Masa ciała', side: 1, load: 1, loaded: 'Wejście na podwyższenie', next: 'zakrok', how: ['Stań przed niskim, stabilnym stopniem.', 'Postaw na nim całą stopę i wejdź spokojnie na górę.', 'Zejdź z kontrolą. W razie potrzeby przytrzymaj się ściany.'] },
  siad: { name: 'Wiosłowanie taśmą w siadzie', group: 'Plecy', gear: 'Taśma', how: ['Usiądź prosto i zaczep gumę o stopy.', 'Przyciągaj łokcie wzdłuż tułowia i zbliżaj łopatki do siebie.', 'Wracaj powoli i nie zaokrąglaj pleców.'] },
  podloga: { name: 'Wyciskanie hantli na podłodze', group: 'Klatka', gear: 'Hantle', kg: 1, pair: 1, how: ['Połóż się na plecach i ugnij kolana.', 'Wypchnij hantle nad klatkę piersiową i zrób wydech.', 'Opuszczaj łokcie powoli, aż dotkną podłogi.'] },
  clam: { name: 'Clamshell', group: 'Pośladki', gear: 'Taśma', side: 1, how: ['Połóż się na boku z ugiętymi kolanami i gumą nad kolanami.', 'Unieś górne kolano, a stopy trzymaj razem.', 'Opuść kolano powoli i nie odchylaj bioder.'] },
  deadbug: { name: 'Dead bug', group: 'Core', gear: 'Mata', side: 1, base: 6, how: ['Połóż się na plecach, unieś ręce i ugięte nogi.', 'Prostuj powoli przeciwną rękę i nogę.', 'Zatrzymaj ruch, zanim dolne plecy oderwą się od maty.'] },
  barki: { name: 'Wyciskanie nad głowę siedząc', group: 'Barki', gear: 'Hantle', kg: 1, pair: 1, how: ['Usiądź prosto i trzymaj hantle na wysokości barków.', 'Wypchnij je nad głowę i zrób wydech.', 'Opuść hantle powoli, nie wyginając pleców.'] },
  pullapart: { name: 'Pull-apart z taśmą', group: 'Plecy', gear: 'Taśma', how: ['Trzymaj gumę przed sobą na wysokości barków.', 'Rozciągnij ją na boki i zbliż łopatki do siebie.', 'Wróć powoli, nie unosząc barków.'] },
  piety: { name: 'Heel taps', group: 'Core', gear: 'Mata', side: 1, how: ['Połóż się na plecach, ugnij kolana i lekko unieś łopatki.', 'Sięgaj dłonią do pięty, pracując bokiem tułowia.', 'Nie ciągnij szyi i swobodnie oddychaj.'] },
  spacer: { name: 'Suitcase carry z hantlem', group: 'Core', gear: 'Hantle', kg: 1, side: 1, time: 20, how: ['Trzymaj jeden hantel wzdłuż tułowia.', 'Maszeruj powoli i nie przechylaj się w stronę ciężaru.', 'Po upływie czasu zmień rękę.'] },
  kolana: { name: 'Pompki z kolan', group: 'Klatka', gear: 'Mata', how: ['Oprzyj kolana i dłonie na macie, a ciało utrzymaj w linii od głowy do kolan.', 'Obniż klatkę i prowadź łokcie lekko w tył.', 'Odepchnij się i zrób wydech.'] },
  sumo: { name: 'Przysiad sumo', group: 'Nogi', gear: 'Hantle', kg: 1, both: 1, how: ['Stań szeroko i skieruj palce stóp lekko na zewnątrz.', 'Trzymaj hantel oburącz przed sobą i obniż biodra.', 'Wstań, naciskając całymi stopami na podłogę.'] },
  zakrok: { name: 'Zakroki bez obciążenia', group: 'Nogi', gear: 'Masa ciała', side: 1, load: 1, loaded: 'Wykrok w tył', how: ['Stań prosto i w razie potrzeby przytrzymaj się ściany.', 'Cofnij jedną nogę i obniż biodra pionowo w dół.', 'Wróć, naciskając na przednią stopę.'] },
  mostek1: { name: 'Most biodrowy jednonóż', group: 'Pośladki', gear: 'Masa ciała', side: 1, base: 6, load: 1, both: 1, how: ['Połóż się na plecach, postaw jedną stopę na macie, a drugą nogę wyprostuj.', 'Unieś biodra i utrzymaj je na równej wysokości.', 'Opuść biodra powoli i zmień stronę po serii.'] },
  chod: { name: 'Chód bokiem z miniband', group: 'Pośladki', gear: 'Taśma', time: 30, how: ['Załóż gumę nad kolana i lekko ugnij nogi.', 'Rób małe kroki w bok i utrzymuj napięcie gumy.', 'W połowie czasu zmień kierunek.'] },
  wioslo2: { name: 'Wiosłowanie hantlami', group: 'Plecy', gear: 'Hantle', kg: 1, pair: 1, how: ['Ugnij kolana i pochyl tułów z prostymi plecami.', 'Przyciągnij hantle do dolnych żeber.', 'Opuść je powoli, nie zmieniając ustawienia pleców.'] },
  plank: { name: 'Plank', group: 'Core', gear: 'Mata', time: 20, how: ['Oprzyj przedramiona pod barkami.', 'Napnij brzuch i pośladki, a ciało utrzymaj w jednej linii.', 'Oddychaj swobodnie. Łatwiejszą wersję zrobisz z kolanami na macie.'] },
  wspiecia: { name: 'Wspięcia na palce bez obciążenia', group: 'Nogi', gear: 'Masa ciała', base: 10, load: 1, loaded: 'Wspięcia na palce', how: ['Stań prosto i przytrzymaj się ściany lub krzesła.', 'Unieś pięty możliwie wysoko i zatrzymaj ruch na chwilę.', 'Opuszczaj pięty powoli, przez około dwie sekundy.'] },
  uginanie: { name: 'Uginanie ramion — jednocześnie', group: 'Ramiona', gear: 'Hantle', kg: 1, pair: 1, how: ['Stań prosto i trzymaj hantle wzdłuż tułowia.', 'Zegnij łokcie i unieś hantle, nie odrywając łokci od tułowia.', 'Opuść je powoli i nie kołysz tułowiem.'] },
  marsz: { name: 'Marsz z wysokim unoszeniem kolan', group: 'Kondycja', gear: 'Masa ciała', time: 40, how: ['Maszeruj w miejscu i unoś kolana na wygodną wysokość.', 'Pracuj rękami i trzymaj prosty tułów.', 'Utrzymuj tempo, przy którym możesz mówić pełnymi zdaniami.'] },
  bok: { name: 'Deska bokiem na kolanach', group: 'Core', gear: 'Mata', side: 1, time: 20, how: ['Oprzyj łokieć pod barkiem i ugnij kolana.', 'Unieś biodra tak, aby tułów tworzył prostą linię.', 'Oddychaj swobodnie przez cały czas.'] }
};
// Program: etapy z opisem, tygodnie [etap, cel treningów, serie, cel spacerów, minuty spaceru, liczba różnych treningów] i treningi.
// Dopisek „lżej” oznacza tydzień regeneracji, a short to wersja 10-minutowa.
const PROGRAMS = {
  powrot: {
    name: 'Powrót do formy', time: '12 tygodni', about: 'Spokojny start: najpierw regularność, potem siła. Od piątego tygodnia możesz dodać trzeci trening. Marsz rośnie do 150 minut tygodniowo.',
    stages: { Rozruch: 'Uczysz się ruchów i przyzwyczajasz ciało do regularności.', Rytm: 'Dochodzi trzecia seria i trzeci spacer. Ruch staje się nawykiem.', Siła: 'Sięgasz po cięższe hantle i trudniejsze warianty.', Forma: 'Trzy treningi i dłuższe spacery. W tygodniu ruszasz się najwięcej.' },
    weeks: [['Rozruch', 2, 2, 2, 15, 2], ['Rozruch', 2, 2, 2, 20, 2], ['Rytm', 2, 3, 3, 20, 2], ['Rytm · lżej', 2, 2, 3, 20, 2], ['Siła', 2, 3, 3, 25, 3, 1], ['Siła', 2, 3, 3, 25, 3, 1], ['Siła', 2, 3, 3, 30, 3, 1], ['Siła · lżej', 2, 2, 3, 30, 3, 1], ['Forma', 3, 3, 4, 30, 3], ['Forma', 3, 3, 4, 30, 3], ['Forma', 3, 3, 4, 35, 3], ['Forma', 3, 3, 5, 30, 3]],
    workouts: [
      { id: 'A', name: 'Nogi, plecy i brzuch', ex: ['krzeslo', 'wioslo', 'rdl', 'sciana', 'wspiecia', 'deadbug'], short: ['krzeslo', 'wioslo', 'sciana', 'deadbug'], focus: ['uda', 'posladki', 'plecy', 'klatka'] },
      { id: 'B', name: 'Pośladki, klatka i ramiona', ex: ['stopien', 'siad', 'mostek', 'podloga', 'uginanie', 'bok'], short: ['mostek', 'siad', 'podloga', 'bok'], focus: ['posladki', 'klatka', 'biceps'] },
      { id: 'C', name: 'Nogi, barki i plecy', ex: ['goblet', 'barki', 'rdl', 'pullapart', 'podwyzszenie', 'spacer'], short: ['goblet', 'barki', 'rdl', 'spacer'], focus: ['uda', 'barki', 'plecy', 'tyl'] }
    ]
  },
  sila: {
    name: 'Siła', time: '12 tygodni', about: 'Trzy treningi w tygodniu z trudniejszymi ćwiczeniami. Najlepszy po ukończeniu Powrotu do formy.',
    stages: { Baza: 'Poznajesz trudniejsze warianty i dobierasz ciężary.', Budowa: 'Stopniowo zwiększasz ciężar albo zwalniasz ruch.', Moc: 'Pracujesz na swoich najlepszych ciężarach, ale zawsze z zapasem.' },
    weeks: [['Baza', 3, 2, 3, 30, 3], ['Baza', 3, 3, 3, 30, 3], ['Baza', 3, 3, 4, 30, 3], ['Baza · lżej', 2, 2, 3, 30, 3], ['Budowa', 3, 3, 4, 30, 3], ['Budowa', 3, 3, 4, 35, 3], ['Budowa', 3, 4, 4, 35, 3], ['Budowa · lżej', 2, 2, 4, 30, 3], ['Moc', 3, 3, 4, 35, 3], ['Moc', 3, 4, 5, 30, 3], ['Moc', 3, 4, 5, 30, 3], ['Moc · lżej', 2, 2, 4, 30, 3]],
    workouts: [
      { id: 'S1', name: 'Nogi, plecy i klatka', ex: ['goblet', 'wioslo2', 'rdl', 'podloga', 'wspiecia', 'plank'], short: ['goblet', 'wioslo2', 'podloga', 'plank'], focus: ['uda', 'plecy', 'klatka', 'brzuch'] },
      { id: 'S2', name: 'Pośladki, barki i ramiona', ex: ['sumo', 'barki', 'mostek1', 'siad', 'uginanie', 'deadbug'], short: ['sumo', 'barki', 'siad', 'deadbug'], focus: ['posladki', 'barki', 'biceps'] },
      { id: 'S3', name: 'Siła i stabilność', ex: ['zakrok', 'podwyzszenie', 'wioslo', 'chod', 'wspiecia', 'bok'], short: ['zakrok', 'podwyzszenie', 'wioslo', 'bok'], focus: ['uda', 'posladki', 'klatka', 'skosy'] }
    ]
  },
  kondycja: {
    name: 'Kondycja', time: '8 tygodni', about: 'Krótsze przerwy i więcej spacerów, bez skoków. Tempo ma pozwalać na swobodną rozmowę.', rest: 30,
    stages: { Tlen: 'Przyzwyczajasz się do krótszych przerw i dłuższego ruchu.', Tempo: 'Robisz więcej serii i więcej spacerów.' },
    weeks: [['Tlen', 2, 2, 3, 30, 2], ['Tlen', 2, 3, 3, 30, 2], ['Tlen', 2, 3, 4, 30, 2], ['Tlen · lżej', 2, 2, 4, 30, 2], ['Tempo', 3, 3, 4, 35, 2], ['Tempo', 3, 3, 5, 30, 2], ['Tempo', 3, 4, 5, 35, 2], ['Tempo · lżej', 2, 2, 4, 30, 2]],
    workouts: [
      { id: 'K1', name: 'Obwód: nogi, klatka i plecy', ex: ['marsz', 'krzeslo', 'sciana', 'mostek', 'siad', 'deadbug'], short: ['marsz', 'krzeslo', 'sciana', 'deadbug'], focus: ['uda', 'klatka', 'plecy'] },
      { id: 'K2', name: 'Obwód: nogi, plecy i stabilność', ex: ['marsz', 'stopien', 'wioslo', 'zakrok', 'podloga', 'plank'], short: ['marsz', 'stopien', 'siad', 'plank'], focus: ['uda', 'plecy', 'brzuch'] }
    ]
  },
  utrzymanie: {
    name: 'Utrzymanie formy', time: 'Bez końca', about: 'Dwa treningi w tygodniu i spacery. Co czwarty tydzień jest lżejszy, a cały cykl się powtarza.', loop: true,
    stages: { Rytm: 'Utrzymujesz siłę i regularność bez presji ciągłego postępu.' },
    weeks: [['Rytm', 2, 3, 5, 30, 3], ['Rytm', 2, 3, 5, 30, 3], ['Rytm', 2, 3, 5, 30, 3], ['Rytm · lżej', 2, 2, 4, 30, 3]],
    workouts: [
      { id: 'U1', name: 'Nogi, plecy i brzuch', ex: ['goblet', 'wioslo', 'rdl', 'podwyzszenie', 'wspiecia', 'deadbug'], short: ['goblet', 'wioslo', 'podwyzszenie', 'deadbug'], focus: ['uda', 'plecy', 'klatka', 'brzuch'] },
      { id: 'U2', name: 'Pośladki, barki i ramiona', ex: ['zakrok', 'barki', 'mostekGuma', 'siad', 'uginanie', 'bok'], short: ['zakrok', 'barki', 'siad', 'piety'], focus: ['posladki', 'barki', 'biceps'] },
      { id: 'U3', name: 'Siła całego ciała', ex: ['sumo', 'podloga', 'wioslo2', 'chod', 'wspiecia', 'plank'], short: ['sumo', 'podloga', 'wioslo2', 'plank'], focus: ['uda', 'klatka', 'plecy', 'brzuch'] }
    ]
  }
};
Object.values(PROGRAMS).forEach(p => { p.weeks = p.weeks.map(([stage, goal, sets, walkGoal, walkMin, pool, extra]) => ({ stage, goal, sets, walkGoal, walkMin, pool, extra: !!extra, light: stage.includes('lżej') })); });
const programOf = s => PROGRAMS[(s && s.program) || 'powrot'] || PROGRAMS.powrot;
const program = () => programOf(season);
const findWorkout = id => Object.values(PROGRAMS).flatMap(p => p.workouts).find(w => w.id === id);
const REST = 60, TOP = 12;

// Które mięśnie pracują: [główne], [pomocnicze], po co to ćwiczenie
const MUSCLES = {
  krzeslo: [['uda', 'posladki'], ['brzuch'], 'Wzmacnia największe mięśnie ciała i ułatwia codzienne wstawanie.'],
  goblet: [['uda', 'posladki'], ['brzuch'], 'Angażuje dużo mięśni naraz, a brzuch utrzymuje tułów prosto.'],
  stopien: [['uda', 'posladki'], ['lydki'], 'Wzmacnia nogi, podnosi tętno i ćwiczy równowagę.'],
  wioslo: [['plecy'], ['biceps', 'przedramiona', 'skosy'], 'Wzmacnia plecy i pomaga prosto się trzymać.'],
  siad: [['plecy'], ['biceps'], 'Ściąga łopatki i równoważy wiele godzin siedzenia.'],
  pullapart: [['plecy', 'barki'], [], 'Otwiera klatkę piersiową i wzmacnia górę pleców.'],
  rdl: [['tyl', 'posladki'], ['plecy'], 'Wzmacnia tył ciała i uczy bezpiecznego podnoszenia z podłogi.'],
  mostek: [['posladki'], ['tyl', 'brzuch'], 'Wzmacnia pośladki i odciąża dolne plecy.'],
  mostekGuma: [['posladki'], ['tyl', 'brzuch'], 'Guma mocniej włącza boki pośladków.'],
  clam: [['posladki'], [], 'Wzmacnia boki pośladków, które stabilizują biodra.'],
  sciana: [['klatka', 'triceps'], ['barki', 'brzuch'], 'Buduje siłę do pełnych pompek, a brzuch utrzymuje linię ciała.'],
  podwyzszenie: [['klatka', 'triceps'], ['barki', 'brzuch'], 'To kolejny krok w stronę pełnych pompek.'],
  podloga: [['klatka', 'triceps'], ['barki'], 'Wzmacnia klatkę i ramiona, a podłoga chroni barki.'],
  barki: [['barki', 'triceps'], ['brzuch'], 'Wzmacnia barki, a brzuch pilnuje prostych pleców.'],
  deadbug: [['brzuch'], ['skosy'], 'Wzmacnia głębokie mięśnie brzucha, które trzymają go jak naturalny pas.'],
  birddog: [['brzuch', 'plecy'], ['posladki'], 'Uczy brzuch i plecy wspólnie stabilizować tułów.'],
  bok: [['skosy'], ['brzuch', 'barki'], 'Wzmacnia boki tułowia i talię.'],
  piety: [['skosy', 'brzuch'], [], 'Wzmacnia skośne mięśnie brzucha.'],
  kolana: [['klatka', 'triceps'], ['barki', 'brzuch'], 'To ostatni krok przed pełnymi pompkami.'],
  sumo: [['uda', 'posladki'], ['brzuch'], 'Wzmacnia wewnętrzną stronę ud i pośladki.'],
  zakrok: [['uda', 'posladki'], ['brzuch'], 'Wzmacnia każdą nogę osobno i ćwiczy równowagę.'],
  mostek1: [['posladki'], ['tyl', 'brzuch'], 'Mocniej obciąża jeden pośladek i uczy stabilnej miednicy.'],
  chod: [['posladki'], ['uda'], 'Wzmacnia boki pośladków, które stabilizują biodra i kolana.'],
  wioslo2: [['plecy'], ['biceps', 'przedramiona', 'tyl'], 'Wzmacnia całe plecy i uczy utrzymywania ich w stabilnej pozycji.'],
  plank: [['brzuch'], ['skosy', 'barki'], 'Uczy brzuch utrzymywać tułów bez ruchu.'],
  marsz: [['uda'], ['lydki', 'brzuch'], 'Podnosi tętno bez skoków i dodatkowego sprzętu.'],
  wspiecia: [['lydki'], [], 'Wzmacnia łydki, które pracują przy każdym kroku i biegu.'],
  uginanie: [['biceps'], ['przedramiona'], 'Wzmacnia ramiona i ułatwia noszenie zakupów.'],
  spacer: [['skosy', 'brzuch'], ['przedramiona'], 'Zmusza boki tułowia do pracy podczas chodzenia.']
};
const MUSCLE_NAMES = { uda: 'uda', posladki: 'pośladki', tyl: 'tył ud', lydki: 'łydki', plecy: 'plecy', klatka: 'klatka', barki: 'barki', biceps: 'biceps', triceps: 'triceps', przedramiona: 'przedramiona', brzuch: 'brzuch', skosy: 'boki brzucha' };
const GROUPS = { Nogi: 'uda', Pośladki: 'posladki', Plecy: 'plecy', Klatka: 'klatka', Barki: 'barki', Ramiona: 'biceps', Core: 'brzuch' };
const BY_NAME = Object.fromEntries(Object.entries(EX).flatMap(([id, e]) => [[e.name, id], ...(e.loaded ? [[e.loaded, id]] : [])]));
const idOf = e => e.exId || BY_NAME[e.name] || '';
// Ćwiczenia spoza programu rozpoznajemy po nazwie, a dopiero potem po grupie
const NAME_RULES = [[/wspięcia/i, ['lydki']], [/prostowanie ramion|triceps/i, ['triceps']], [/uginanie|curl/i, ['biceps', 'przedramiona']], [/side plank|deska bokiem|desce bokiem|russian|rotacj|pallof|suitcase|skośn|na skos|wycieraczki|chop|rowerek/i, ['skosy', 'brzuch']], [/martwy ciąg/i, ['tyl', 'posladki']], [/pompki/i, ['klatka', 'triceps']], [/wyciskanie hantli|wyciskanie taśmy|rozpiętki/i, ['klatka', 'triceps']], [/podciąganie|zwis|ściąganie/i, ['plecy', 'biceps']]];
const musclesOf = e => { const known = MUSCLES[idOf(e)], c = libOf(e), d = !c.custom && !c.edited && DETAIL_GROUPS[c.id]; if (d) return [d[0], d[1], known ? known[2] : '']; if (!c.unknown && (c.custom || c.edited || !known)) return [c.main, c.help, known ? known[2] : '']; if (known) return known; if (/Mobilność|Rozciąganie/.test(e.group || '')) return [[], [], '']; const rule = NAME_RULES.find(([re]) => re.test(e.name || '')); return [rule ? rule[1] : GROUPS[e.group] ? [GROUPS[e.group]] : [], [], '']; };
function musclesAll(ex) {
  const main = [...new Set(ex.flatMap(e => musclesOf(e)[0]))];
  return [main, [...new Set(ex.flatMap(e => musclesOf(e)[1]))].filter(m => !main.includes(m))];
}
// Na mapie całego treningu wyróżniamy tylko główne partie, a pozostałe są przygaszone
function focusMap(id) {
  const w = findWorkout(id), [main, helper] = musclesAll(w.ex.map(s => makeExercise(s, 1)));
  return [w.focus, [...main, ...helper].filter(m => !w.focus.includes(m))];
}
const names = list => { const t = list.map(m => MUSCLE_NAMES[m]); return t.length > 1 ? `${t.slice(0, -1).join(', ')} i ${t[t.length - 1]}` : t[0] || ''; };
const capital = t => (t ? t[0].toUpperCase() + t.slice(1) : '');
// Sylwetka z k-cialo.js: główne partie jasne, pomocnicze przygaszone
const bodyMap = ([main, helper], cls = '') => bodySvg(Object.fromEntries([...helper.map(m => [m, WORK_COLORS.help]), ...main.map(m => [m, WORK_COLORS.main])]), `Pracujące mięśnie: ${names(main)}`, cls);
// Ruch tlenowy (spacery, bieżnia, rower) liczymy osobno od treningu siłowego, tak jak w zaleceniach
const moveGoal = () => weekInfo().walkGoal * weekInfo().walkMin;
const moveMinutes = () => weekWalks().filter(x => x.kind !== 'Joga').reduce((n, x) => n + (+x.minutes || 0), 0);

const weekInfo = () => program().weeks[season.week - 1];
// Krótkie treningi uzupełniające (extra) nie przesuwają programu
const mineLog = l => !l.extra && (!l.season || !season.id || l.season === season.id);
const inWeek = k => k >= season.weekStart && k < addDays(season.weekStart, 7);
const doneSets = l => array(l.ex).reduce((n, e) => n + array(e.sets).filter(isWork).length, 0);
const weekLogs = () => logs.filter(l => inWeek(logDay(l)) && mineLog(l) && doneSets(l) > 0);
const weekWalks = () => walks.filter(w => inWeek(String(w.date).slice(0, 10)));
const seasonLogs = () => logs.filter(l => logDay(l) >= season.start && mineLog(l) && doneSets(l) > 0);

// Nowy tydzień zaczyna się co 7 dni. Jeśli cel nie był zrealizowany, tydzień się powtarza, a nic nie przepada.
function rollWeek() {
  if (!season || season.start > dayKey()) return;
  let changed = false;
  while (daysBetween(season.weekStart, dayKey()) >= 7) {
    const met = weekLogs().length >= weekInfo().goal, last = season.week >= program().weeks.length;
    if (met && last && program().loop) { season.week = 1; season.cycle = (season.cycle || 1) + 1; season.repeat = false; } else if (met && last) { season.done = true; season.repeat = false; } else if (met) { season.week++; season.repeat = false; } else season.repeat = !season.done;
    season.weekStart = addDays(season.weekStart, 7);
    changed = true;
  }
  if (changed) store.set('hwt2-season', season);
}
// Nowy program zachowuje wypracowane ciężary i powtórzenia, a poprzedni trafia do listy ukończonych
function beginSeason(start, id = 'powrot') {
  if (season && season.start <= dayKey() && seasonLogs().length) {
    seasons = [{ program: season.program || 'powrot', start: season.start, end: dayKey(), week: season.week, done: programDone(), workouts: seasonLogs().length }, ...seasons]; store.set('hwt2-seasons', seasons);
  }
  season = { id: uid(), program: id, start, week: 1, weekStart: start, levels: (season && season.levels) || {}, easier: false, repeat: false };
  store.set('hwt2-season', season);
}
const programDone = () => !program().loop && (!!season.done || (season.week === program().weeks.length && weekLogs().length >= weekInfo().goal));
const nextWorkout = () => program().workouts[seasonLogs().filter(l => l.program).length % weekInfo().pool];
const longBreak = () => { const last = strengthDays().pop(); return !!last && daysBetween(last, dayKey()) > 10; };

// Poziom ustawia punkt startowy: warianty ćwiczeń, ciężary, powtórzenia i liczbę serii. Każdą z tych rzeczy można potem zmienić osobno.
const LEVELS = {
  1: { name: 'Lekki', about: 'Najprostsze warianty i najlżejsze ciężary. Dobry po długiej przerwie.', reserve: '3–4' },
  2: { name: 'Średni', about: 'Trudniejsze warianty, średnie ciężary i więcej powtórzeń. Od drugiego tygodnia jedna seria więcej.', reserve: '2–3' },
  3: { name: 'Mocny', about: 'Najtrudniejsze warianty, największe ciężary, wolniejsze opuszczanie i od razu jedna seria więcej.', reserve: '2' }
};
const HARDER = { 2: { krzeslo: 'goblet', sciana: 'podwyzszenie', mostek: 'mostekGuma' }, 3: { krzeslo: 'goblet', sciana: 'kolana', podwyzszenie: 'kolana', mostek: 'mostek1', mostekGuma: 'mostek1', stopien: 'zakrok' } };
const lvl = () => (LEVELS[settings.level] ? +settings.level : 2);
const weightList = () => [...settings.weights].sort((a, b) => a - b);
// Ciężary do wyboru; przy ćwiczeniach oburącz także dwa jednakowe hantle razem
const kgOptions = e => [...new Set([...(e.load ? [0] : []), ...weightList(), ...(e.both ? weightList().map(k => k * 2) : [])])].sort((a, b) => a - b);
const kgText = (e, k) => (!k ? 'Bez ciężaru' : `${k.toLocaleString('pl-PL')} kg${e.both && !settings.weights.includes(k) && settings.weights.includes(k / 2) ? ` (2 × ${(k / 2).toLocaleString('pl-PL')})` : ''}`);
function startFor(slot) {
  const n = lvl(), id = (HARDER[n] || {})[slot] || slot, e = EX[id], w = weightList(), mid = w[1] || w[0], top = w[w.length - 1], light = id === 'barki';
  const kg = e.kg ? (n === 1 ? w[0] : light ? (n === 3 ? mid : w[0]) : n === 2 ? mid : e.both ? top * 2 : top) : n === 3 && id === 'zakrok' ? w[0] : 0;
  return { id, kg, reps: e.time ? e.time + [0, 10, 15][n - 1] : (e.base || 8) + [0, 2, 4][n - 1] - (n === 3 && !e.base ? 2 : 0), tempo: n === 3 && !!e.kg };
}
function level(slot) {
  const start = startFor(slot), saved = season.levels[slot] || {}, id = EX[saved.id] ? saved.id : start.id, e = EX[id], base = id === start.id ? start : { kg: e.kg ? weightList()[0] : 0, reps: e.time || e.base || 8 };
  return { id, e, reps: saved.reps || base.reps, kg: e.kg || e.load ? saved.kg ?? base.kg : 0, up: !!saved.up, tempo: saved.tempo ?? !!base.tempo, band: saved.band || (lvl() === 3 ? 'mocna' : lvl() === 2 ? 'średnia' : 'lekka'), sets: saved.sets || 0 };
}
const planSets = () => { const w = weekInfo(), n = lvl(); return Math.min(4, w.sets + (w.light ? 0 : n === 3 || (n === 2 && season.week > 1) ? 1 : 0)); };
function makeExercise(slot, count, only) {
  const lv = level(slot), id = only || lv.id, e = EX[id], same = id === lv.id, kg = same ? lv.kg : e.kg ? weightList()[0] : 0, reps = same ? lv.reps : e.time || e.base || 8;
  return {
    id: uid(), lib: libByName((kg && e.loaded) || e.name).id, slot, exId: id, up: same && lv.up, tempo: same && lv.tempo && !e.time, name: (kg && e.loaded) || e.name, group: e.group, gear: kg ? 'Hantle' : e.gear, type: e.time ? 'time' : 'reps', rest: object0(settings.rest)[libByName((kg && e.loaded) || e.name).id] ?? (program().rest || REST), note: '',
    ...(e.gear === 'Taśma' ? { band: lv.band } : {}),
    equipment: kg ? 'dumbbells' : e.gear === 'Taśma' ? 'band' : 'bodyweight', loadMode: kg ? 'per_item' : 'none', implementCount: e.pair || (kg && e.loaded) ? 2 : 1,
    sideMode: e.side ? 'per_side' : 'together',
    sets: Array.from({ length: count }, () => ({ reps: e.time ? 0 : reps, seconds: e.time ? reps : 0, steps: 0, kg, done: false }))
  };
}
// Buduje listę bez powtórzonych ćwiczeń. Własna liczba serii ma pierwszeństwo przed planem.
function buildWorkout(slots, count, less = 0) {
  const used = [];
  return slots.map(slot => { const lv = level(slot), id = lv.id !== slot && (used.includes(lv.id) || slots.includes(lv.id)) ? slot : lv.id; used.push(id); return makeExercise(slot, count === 1 && less < 0 ? 1 : Math.max(1, (lv.sets || count) - less), id === lv.id ? undefined : id); });
}
// mode: full – pełny trening, mid – o jedną serię mniej, short – 10 minut
function programWorkout(mode, id) {
  const w = id ? findWorkout(id) : nextWorkout(), short = mode === 'short', easier = mode === 'mid' || season.easier || longBreak();
  return { name: w.name, focus: `${program().name} · tydzień ${season.week}`, program: w.id, short, energy: mode, ex: short ? buildWorkout(w.short, 1, -1) : buildWorkout(w.ex, planSets(), easier ? 1 : 0) };
}
function estimate(ex) {
  const sec = ex.reduce((t, e) => t + e.sets.reduce((s, x) => s + (x.seconds || (x.reps || 0) * (e.tempo ? 4.5 : 3)) * (e.sideMode === 'per_side' ? 2 : 1) + (e.rest ?? REST), 0), 0);
  return Math.max(5, Math.round((sec + ex.length * 15) / 60));
}


// ---------- Zamiana ćwiczeń, rozgrzewka i wyciszenie ----------
const SWAP = { wspiecia: ['stopien', 'marsz'], uginanie: ['siad', 'wioslo'], kolana: ['podwyzszenie', 'podloga'], sumo: ['goblet', 'krzeslo'], zakrok: ['stopien', 'krzeslo'], mostek1: ['mostek', 'mostekGuma'], chod: ['clam', 'mostekGuma'], wioslo2: ['wioslo', 'siad'], plank: ['deadbug', 'birddog'], marsz: ['stopien', 'krzeslo'], krzeslo: ['goblet', 'stopien'], goblet: ['krzeslo', 'sumo'], stopien: ['krzeslo', 'zakrok'], wioslo: ['siad', 'wioslo2'], siad: ['wioslo', 'pullapart'], pullapart: ['siad', 'wioslo'], mostek: ['mostekGuma', 'clam'], mostekGuma: ['mostek', 'clam'], clam: ['mostek', 'mostekGuma'], sciana: ['podwyzszenie', 'podloga'], podwyzszenie: ['sciana', 'podloga'], podloga: ['sciana', 'podwyzszenie'], rdl: ['mostek', 'mostekGuma'], barki: ['pullapart', 'podloga'], deadbug: ['birddog', 'piety'], birddog: ['deadbug', 'bok'], bok: ['birddog', 'piety'], piety: ['deadbug', 'bok'], spacer: ['bok', 'birddog'] };
const WARM = [
  { name: 'Marsz w miejscu', sec: 45, tip: 'Unoś kolana i swobodnie poruszaj rękami.' },
  { name: 'Unoszenie ramion', sec: 30, tip: 'Unoś ręce bokiem nad głowę i powoli je opuszczaj.' },
  { name: 'Wymachy nóg', sec: 40, tip: 'Przytrzymaj się krzesła lub ściany i spokojnie wymachuj jedną nogą. W połowie czasu zmień nogę.' },
  { name: 'Koci grzbiet', sec: 30, tip: 'Na wydechu zaokrąglij plecy, na wdechu je rozluźnij.' },
  { name: 'Przysiady bez obciążenia', sec: 30, tip: 'Schodź tylko tak nisko, jak jest Ci wygodnie.' }
];
const COOL = [
  { name: 'Pozycja dziecka', sec: 35, tip: 'Usiądź na piętach, wyciągnij ręce i spokojnie oddychaj.' },
  { name: 'Rozciąganie bioder w klęku', sec: 50, tip: 'Przesuń biodra lekko do przodu. W połowie czasu zmień nogę.' },
  { name: 'Pozycja motyla', sec: 45, tip: 'Usiądź, złącz stopy i pozwól kolanom swobodnie opaść. Lekko pochyl się do przodu.' },
  { name: 'Spokojny oddech', sec: 40, tip: 'Połóż dłonie na brzuchu i wydłużaj wydech.' }
];
const seconds = list => list.reduce((n, x) => n + x.sec, 0);

// Wybrane komentarze Koksika z poprzedniej aplikacji
const JOKES = {
  rest: ['Przerwa to mój ulubiony element treningu.', 'Leżysz bardzo profesjonalnie.', 'Ja bym już nie wstał. Dlatego trenujesz ty.', 'Gdybym mógł, odpoczywałbym za nas oboje.', 'Moje mięśnie też potrzebują odpoczynku. Oba.', 'Nie przemęczaj kanapy. Ma swoje granice.', 'Od samego patrzenia poczułem zakwasy.', 'Tempo odpoczynku imponujące. Zero zbędnych ruchów.', 'Gdyby lenistwo było dyscypliną, miałbym medal.', 'To jest ta część treningu, w której czuję się kompetentny.', 'Nie patrz tak na zegar. On też nie przyspieszy.', 'Zawsze możesz powiedzieć, że odpoczywasz strategicznie.', 'Odpoczynek: moja specjalizacja. W końcu ktoś to docenia.', 'Nie wiem, jak ty, ale ja już planuję drugą drzemkę.', 'Nie jestem leniwy. Oszczędzam energię na doping.', 'Cisza, spokój i zero hantli. Prawie idealnie.'],
  last: ['Ostatnia seria. Tym razem naprawdę. Chyba.', 'Wytrzymaj. Ja bym nie wytrzymał, ale ja mam futro.', 'Dasz radę. Mówię tak każdemu, ale tobie nawet trochę wierzę.'],
  record: ['Rekord. Tylko nie mów nikomu, że ja nic nie zrobiłem.', 'Nowy rekord. Powiem wszystkim, że to moja zasługa.', 'Zrobiliśmy to. Ty zrobiłaś, ale ja byłem obok.'],
  end: ['Koniec. Ja też jestem zmęczony, a nic nie robiłem.', 'Koniec. Byłem przy tobie cały czas. Leżąc, ale byłem.', 'Skończyłaś. Ja też. Nie wiem z czym, ale skończyłem.', 'Gotowe. Ja się nie spociłem ani razu. Ty za to za nas dwoje.'],
  start: ['Dziś trenujesz ty. Ja jutro. Mówię tak od roku.', 'O, jednak. Byłem gotowy na rozczarowanie.', 'Zaczynaj. Ja będę udawał, że pomagam.']
};
const joke = (kind, seed) => JOKES[kind][Math.abs(Math.floor(seed)) % JOKES[kind].length];

// ---------- Kalorie i kroki ----------
// Szacunek kalorii aktywnych: (MET − 1) × masa ciała × czas. Odjęcie 1 pomija energię spoczynkową, tak jak w zegarku.
// Wartość z zegarka zawsze ma pierwszeństwo.
const KINDS = { Spacer: 3.3, Bieg: 8.3, Bieżnia: 3.5, Rower: 6, Joga: 2.5, Inne: 3.5 };
const WALKING = ['Spacer', 'Bieżnia', 'Bieg'];
function weightKg() {
  const m = measures.filter(x => x.kg).sort((a, b) => (a.date < b.date ? 1 : -1))[0], w = array(store.get('hwt-weights', []))[0];
  return m ? m.kg : w ? +w.value || 0 : 0;
}
function metOf(kind, minutes, km) {
  if (km && minutes && WALKING.includes(kind)) { const v = km * 60 / minutes; return v < 4 ? 3 : v < 5.6 ? 3.5 : v < 7 ? 4.8 : 8.3; }
  return KINDS[kind] || 3.5;
}
const estimateKcal = (met, minutes) => { const kg = weightKg(); return kg ? Math.round(Math.max(0, met - 1) * kg * minutes / 60 / 5) * 5 : 0; };
const kcalOf = x => (+x.kcal > 0 && x.kcalSource !== 'estimate' ? +x.kcal : estimateKcal(x.ex ? 3.5 : +x.met || metOf(x.kind, +x.minutes || 0, +x.km || 0), +x.minutes || 0));
const stepsOn = k => (days[k] && days[k].steps) || walks.filter(w => w.date === k).reduce((n, w) => n + (+w.steps || 0), 0);
// Wszystkie aktywności w jednym formacie
const allMoves = () => [...logs.filter(l => doneSets(l) > 0).map(l => ({ day: logDay(l), minutes: +l.minutes || 0, kcal: kcalOf(l), strength: true, log: l })), ...walks.map(w => ({ day: String(w.date).slice(0, 10), minutes: +w.minutes || 0, kcal: kcalOf(w), strength: false, walk: w }))].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0));
const kcalOn = k => (days[k] && days[k].kcal) || allMoves().filter(m => m.day === k).reduce((n, m) => n + m.kcal, 0);

// Tekst ze schowka, na przykład „kroki 6543 kcal 320 data 2026-12-25”. Każdy wiersz może być innym dniem.
function parseHealth(text) {
  const out = [], num = s => Math.round(+String(s).replace(/[\s\u00a0]/g, '').replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.')) || 0;
  String(text || '').split(/\n+/).forEach(raw => {
    const d = raw.match(/\d{4}-\d{2}-\d{2}/), line = raw.replace(/\d{4}-\d{2}-\d{2}/, ' ');
    const s = line.match(/krok\w*\D*?([\d][\d\s\u00a0.,]*)/i), k = line.match(/kcal\D*?([\d][\d\s\u00a0.,]*)/i), clean = m => (m ? num(m[1].trim().replace(/[.,]$/, '')) : 0);
    const steps = clean(s), kcal = clean(k);
    if ((steps > 0 && steps < 150000) || (kcal > 0 && kcal < 10000)) out.push({ date: d ? d[0] : dayKey(), steps: steps < 150000 ? steps : 0, kcal: kcal < 10000 ? kcal : 0 });
  });
  return out;
}
// Najlepsza seria: najpierw ciężar, potem powtórzenia lub czas
const setScore = (e, s) => loadKg(e, s) * 1000 + (e.type === 'time' ? +s.seconds || 0 : e.type === 'steps' ? +s.steps || 0 : +s.reps || 0);
const bestSet = e => array(e.sets).filter(s => isWork(s) && !has(s, 'zmiana')).sort((a, b) => setScore(e, b) - setScore(e, a))[0];
