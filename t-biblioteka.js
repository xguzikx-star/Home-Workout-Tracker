'use strict';
/* Centralna biblioteka ćwiczeń.
   lib   – stały identyfikator ćwiczenia (np. „goblet”), wspólny dla wszystkich planów i treningów,
   planEx – identyfikator wystąpienia w planie, run – identyfikator wykonania w konkretnym treningu,
   variantOf() – identyfikator wariantu wykonania: sposób liczenia ciężaru, strony, guma i tempo.
   Wyniki porównujemy tylko w obrębie tego samego ćwiczenia i tego samego wariantu. */

// Każda zmiana danych unieważnia pamięć podręczną obliczeń
let dataStamp = 0;
{ const raw = store.set.bind(store), del = store.del.bind(store); store.set = (k, v) => { dataStamp++; return raw(k, v); }; store.del = k => { dataStamp++; del(k); }; }

// Wzorce ruchu: nazwa, technika, najczęstsze błędy, oddech, tempo
const PATTERNS = {
  przysiad: ['Przysiad', ['Ustaw stabilnie całe stopy i lekko napnij brzuch.', 'Zginaj jednocześnie biodra i kolana, a kolana prowadź w kierunku palców stóp.', 'Wstań, naciskając całymi stopami na podłogę.'], ['Pięty odrywają się od podłogi.', 'Kolana uciekają do środka.', 'Plecy zaokrąglają się na dole.'], 'Wdech w drodze w dół, wydech przy wstawaniu.', 'Około 2–3 sekundy w dół i sekunda w górę.'],
  wykrok: ['Praca jednej nogi', ['Ustaw stopy tak szeroko, aby łatwo utrzymać równowagę.', 'Obniżaj biodra pionowo i kontroluj kolano przedniej nogi.', 'Wróć, naciskając całą stopą pracującej nogi, i zrób tyle samo na drugą stronę.'], ['Stopy stoją w jednej linii i trudno o równowagę.', 'Odbijasz się tylną nogą zamiast pracować przednią.', 'Tułów mocno pochyla się do przodu.'], 'Wdech w drodze w dół, wydech przy powrocie.', 'Około 2 sekundy w dół i sekunda w górę.'],
  zawias: ['Zgięcie w biodrach', ['Stań stabilnie i lekko ugnij kolana.', 'Cofaj biodra z prostymi plecami i prowadź ciężar blisko nóg.', 'Wróć przez wyprost bioder, bez odchylania się do tyłu.'], ['Plecy zaokrąglają się pod ciężarem.', 'Ruch zamienia się w przysiad.', 'Ciężar odsuwa się od nóg.'], 'Wdech przy cofaniu bioder, wydech przy prostowaniu.', 'Około 3 sekundy w dół i sekunda w górę.'],
  most: ['Unoszenie bioder', ['Postaw całe stopy na szerokość bioder.', 'Unieś biodra przez napięcie pośladków i nie wypychaj żeber w górę.', 'Zatrzymaj ruch na chwilę i powoli opuść biodra.'], ['Dolne plecy wyginają się na górze.', 'Ruch wychodzi z pleców, a nie z pośladków.', 'Stopy stoją za daleko i pracuje głównie tył ud.'], 'Wydech przy unoszeniu bioder.', 'Sekunda w górę, sekunda zatrzymania i 2 sekundy w dół.'],
  biodro: ['Odwodzenie i prostowanie biodra', ['Ustaw miednicę stabilnie i lekko napnij brzuch.', 'Prowadź nogę spokojnie i nie obracaj tułowia.', 'Wracaj powoli i utrzymuj napięcie gumy.'], ['Miednica odchyla się razem z nogą.', 'Guma ściąga nogę z powrotem bez kontroli.', 'Zakres jest większy, niż pozwala na to stabilny tułów.'], 'Wydech przy odsuwaniu nogi.', 'Sekunda na zewnątrz i 2 sekundy z powrotem.'],
  pchaniePoziome: ['Wypychanie przed siebie', ['Ustaw dłonie stabilnie i napnij brzuch oraz pośladki.', 'Uginaj łokcie z kontrolą i prowadź je lekko w tył.', 'Odepchnij się lub wypchnij ciężar bez szarpania.'], ['Biodra opadają lub idą w górę.', 'Łokcie rozchodzą się na boki pod kątem prostym.', 'Barki unoszą się do uszu.'], 'Wdech przy opuszczaniu, wydech przy wypychaniu.', 'Około 2 sekundy w dół i sekunda w górę.'],
  pchaniePionowe: ['Wypychanie nad głowę', ['Napnij brzuch i ustaw nadgarstki nad łokciami.', 'Wypchnij ciężar nad głowę płynnym ruchem.', 'Opuszczaj go powoli do wysokości barków.'], ['Dolne plecy wyginają się przy wyciskaniu.', 'Ciężar ucieka przed głowę.', 'Barki unoszą się do uszu.'], 'Wydech przy wypychaniu.', 'Sekunda w górę i 2 sekundy w dół.'],
  przyciaganiePoziome: ['Przyciąganie do siebie', ['Ustaw stabilny tułów, a barki trzymaj z dala od uszu.', 'Prowadź łokcie wzdłuż tułowia w stronę bioder.', 'Wracaj powoli i nie zaokrąglaj pleców.'], ['Tułów szarpie się razem z ciężarem.', 'Ruch zaczyna się od dłoni, a nie od łokci.', 'Barki unoszą się do uszu.'], 'Wydech przy przyciąganiu.', 'Sekunda do siebie i 2 sekundy z powrotem.'],
  przyciaganiePionowe: ['Ściąganie z góry', ['Zacznij od ściągnięcia łopatek w dół.', 'Prowadź łokcie w dół, w stronę żeber.', 'Wracaj powoli, z kontrolą barków.'], ['Barki zostają przy uszach.', 'Tułów mocno odchyla się do tyłu.', 'Powrót jest gwałtowny.'], 'Wydech przy ściąganiu.', 'Sekunda w dół i 2–3 sekundy w górę.'],
  lopatki: ['Praca łopatek i tyłu barków', ['Stań stabilnie i ustaw barki z dala od uszu.', 'Rozchylaj ramiona i zbliżaj łopatki do siebie.', 'Wracaj powoli, bez puszczania napięcia.'], ['Barki unoszą się do uszu.', 'Tułów buja się przy ruchu.', 'Ciężar jest za duży i skraca zakres.'], 'Wydech przy rozchylaniu ramion.', 'Sekunda na zewnątrz i 2 sekundy z powrotem.'],
  barkIzolacja: ['Unoszenie ramion', ['Stań stabilnie i lekko ugnij łokcie.', 'Unoś ramiona do wysokości barków.', 'Opuszczaj je powoli, bez bujania tułowiem.'], ['Tułów pomaga zamachem.', 'Ramiona idą wyraźnie powyżej barków.', 'Barki unoszą się do uszu.'], 'Wydech przy unoszeniu.', 'Sekunda w górę i 2–3 sekundy w dół.'],
  biceps: ['Uginanie łokci', ['Trzymaj łokcie blisko tułowia i proste nadgarstki.', 'Ugnij ramiona bez bujania tułowiem.', 'Opuszczaj ciężar powoli do wygodnego wyprostu.'], ['Łokcie wędrują do przodu.', 'Tułów pomaga zamachem.', 'Opuszczanie jest zbyt szybkie.'], 'Wydech przy uginaniu.', 'Sekunda w górę i 2–3 sekundy w dół.'],
  triceps: ['Prostowanie łokci', ['Ustaw ramiona i barki stabilnie.', 'Prostuj łokcie płynnie, bez gwałtownego blokowania stawu.', 'Wracaj powoli i utrzymuj napięcie.'], ['Łokcie rozchodzą się na boki.', 'Dolne plecy wyginają się przy ruchu nad głową.', 'Ruch wychodzi z barków, a nie z łokci.'], 'Wydech przy prostowaniu.', 'Sekunda na wyprost i 2 sekundy z powrotem.'],
  lydki: ['Wspięcia na palce', ['Stań stabilnie i rozłóż ciężar na całych stopach.', 'Unieś pięty wysoko i zatrzymaj ruch na chwilę.', 'Opuszczaj pięty powoli.'], ['Zakres ruchu jest skrócony.', 'Ciężar ucieka na zewnętrzną krawędź stóp.', 'Ruch zamienia się w podskakiwanie.'], 'Oddychaj swobodnie.', 'Sekunda w górę, sekunda zatrzymania i 2 sekundy w dół.'],
  stabilizacja: ['Utrzymanie tułowia', ['Ustaw podpory stabilnie i napnij brzuch.', 'Utrzymuj plecy w naturalnym ustawieniu.', 'Zakończ serię, gdy nie możesz utrzymać pozycji.'], ['Dolne plecy zapadają się lub odrywają od maty.', 'Wstrzymujesz oddech.', 'Ruch jest za szybki, aby go kontrolować.'], 'Oddychaj spokojnie przez cały czas.', 'Ruch powolny, bez pośpiechu.'],
  bokTulowia: ['Stabilizacja boczna i rotacja', ['Ustaw miednicę i żebra w jednej linii.', 'Nie pozwól, aby opór skręcił lub przechylił tułów.', 'Zrób tyle samo pracy na obie strony.'], ['Biodra opadają lub skręcają się.', 'Ruch wychodzi z ramion, a nie z tułowia.', 'Wstrzymujesz oddech.'], 'Wydech w najtrudniejszym momencie.', 'Ruch powolny i kontrolowany.'],
  zgieciaBrzucha: ['Zgięcia tułowia i nóg', ['Połóż się stabilnie i zbliż dolne plecy do maty.', 'Pracuj brzuchem, bez ciągnięcia szyi.', 'Wracaj powoli i ogranicz zakres, gdy plecy się odrywają.'], ['Ręce ciągną głowę.', 'Nogi opadają zbyt nisko i plecy się wyginają.', 'Ruch odbywa się z rozpędu.'], 'Wydech przy napinaniu brzucha.', 'Sekunda w górę i 2 sekundy w dół.'],
  noszenie: ['Noszenie ciężaru', ['Stań prosto i opuść barki.', 'Idź powoli, z napiętym brzuchem.', 'Nie przechylaj się w stronę ciężaru.'], ['Tułów przechyla się na bok.', 'Barki unoszą się do uszu.', 'Kroki są za długie i ciało się kołysze.'], 'Oddychaj spokojnie.', 'Równy, spokojny krok.'],
  kolano: ['Prostowanie kolan', ['Ustaw stabilnie tułów i napnij uda.', 'Prostuj kolana płynnie, bez szarpania.', 'Wracaj powoli do wygodnego zakresu.'], ['Plecy wyginają się w trakcie ruchu.', 'Powrót jest zbyt szybki.', 'Zakres jest wymuszony.'], 'Wydech przy prostowaniu kolan.', 'Sekunda w górę i 2–3 sekundy w dół.'],
  stopa: ['Praca stopy i kostki', ['Ustaw stabilnie kolano i piętę.', 'Poruszaj samą stopą, powoli i do wygodnego zakresu.', 'Wracaj z kontrolą.'], ['Ruch wychodzi z kolana lub biodra.', 'Tempo jest za szybkie.', 'Zakres jest wymuszony.'], 'Oddychaj swobodnie.', 'Sekunda w górę i 2 sekundy w dół.'],
  przedramie: ['Praca nadgarstków i dłoni', ['Oprzyj przedramię stabilnie.', 'Poruszaj samą dłonią.', 'Wracaj powoli.'], ['Łokieć lub bark pomaga w ruchu.', 'Hantel jest za ciężki.', 'Tempo jest za szybkie.'], 'Oddychaj swobodnie.', 'Sekunda w górę i 2 sekundy w dół.'],
  tetno: ['Ruch podnoszący tętno', ['Zacznij w spokojnym tempie.', 'Stawiaj stopy miękko i trzymaj prosty tułów.', 'Dopasuj tempo tak, aby móc mówić krótkimi zdaniami.'], ['Tempo jest za szybkie od pierwszych sekund.', 'Barki są napięte.', 'Lądowanie jest twarde i głośne.'], 'Oddychaj rytmicznie.', 'Tempo równe od początku do końca.'],
  mobilnosc: ['Mobilność', ['Zacznij od małego, wygodnego zakresu.', 'Poruszaj się płynnie i bez szarpania.', 'Stopniowo zwiększaj zakres, jeśli ruch jest swobodny.'], ['Ruch jest wymuszony.', 'Tempo jest za szybkie.', 'Sąsiednie stawy przejmują cały ruch.'], 'Oddychaj spokojnie.', 'Powoli i płynnie.'],
  rozciaganie: ['Rozciąganie', ['Wejdź powoli w pozycję lekkiego rozciągania.', 'Oddychaj spokojnie i nie sprężynuj.', 'Wyjdź z pozycji powoli i zmień stronę, jeśli trzeba.'], ['Zakres jest wymuszony.', 'Wstrzymujesz oddech.', 'Sprężynujesz na końcu ruchu.'], 'Wydłużaj wydech.', 'Pozycja bez ruchu.']
};
// id | nazwa | sprzęt | wzorzec | główne mięśnie | pomocnicze | trudność 1–3 | liczenie | cechy | inne nazwy
// Sprzęt: h1 jeden hantel, h2 dwa hantle, g guma, gm mini band, gp guma z mocowaniem, m masa ciała lub mata, d drążek; + k krzesło lub stopień, + s ściana
// Liczenie: T razem, S na stronę, A naprzemiennie łącznie; z dopiskiem t czas, k kroki
// Cechy: K klęk, N podpór na dłoniach, G ramiona nad głową, J skoki, L leżenie, B równowaga, P głębsze zgięcie kolan
const CAT_ROWS = `
przysiad-krzeslo|Przysiad do krzesła|m+k|przysiad|uda,posladki|brzuch|1|T|P|Siad do krzesła
przysiad-masa|Przysiady bez obciążenia|m|przysiad|uda,posladki|brzuch|1|T|P|Przysiad bez obciążenia;Przysiady
goblet|Goblet squat|h1|przysiad|uda,posladki|brzuch|2|T|P|Goblet
przysiad-hantel|Przysiad z hantlem|h1|przysiad|uda,posladki|brzuch|2|T|P|Przysiad z hantlami
sumo|Przysiad sumo|h1|przysiad|uda,posladki|brzuch|2|T|P|
przysiad-miniband|Przysiad z miniband|gm|przysiad|uda,posladki|brzuch|1|T|P|Przysiad z mini bandem
wall-sit|Wall sit|m+s|przysiad|uda|posladki|2|Tt|P|Krzesełko przy ścianie
wykrok-tyl|Wykrok w tył|h2|wykrok|uda,posladki|brzuch|2|S|B,P|Wykroki w tył;Zakroki z hantlami
zakrok|Zakroki bez obciążenia|m|wykrok|uda,posladki|brzuch|2|S|B,P|Zakrok
wykroki-chodzone|Wykroki chodzone|h2|wykrok|uda,posladki|brzuch|3|A|B,P|
bulgar|Przysiad bułgarski|h2+k|wykrok|uda,posladki|brzuch|3|S|B,P|Bułgar;Bulgarian split squat
wejscie-hantle|Wejście na podwyższenie|h2+k|wykrok|uda,posladki|lydki|2|S|B,P|Step up;Wejścia na podwyższenie
wejscie|Wejście na stopień bez obciążenia|m+k|wykrok|uda,posladki|lydki|1|S|B,P|Wejście na stopień
przywodzenie-stojac|Przywodzenie nogi z taśmą — stojąc|gp|biodro|uda||2|S|B|
rdl|Rumuński martwy ciąg|h2|zawias|tyl,posladki|plecy|2|T||RDL;Martwy ciąg rumuński
martwy-hantle|Martwy ciąg z hantlami|h2|zawias|tyl,posladki|plecy,uda|2|T||Martwy ciąg
martwy-sumo|Martwy ciąg sumo|h1|zawias|posladki,tyl|uda,plecy|2|T|P|
rdl-jednonoz|Martwy ciąg na jednej nodze z hantlem|h1!|zawias|tyl,posladki|brzuch|3|S|B|Single leg RDL
martwy-guma|Martwy ciąg z długą gumą|g|zawias|tyl,posladki|plecy|1|T||
most|Glute bridge|m|most|posladki|tyl,brzuch|1|T|L|Most biodrowy
most-miniband|Glute bridge z miniband|gm|most|posladki|tyl,brzuch|1|T|L|Glute bridge z mini bandem
most-tasma|Glute bridge z taśmą|g|most|posladki|tyl,brzuch|2|T|L|
most-jednonoz|Most biodrowy jednonóż|m|most|posladki|tyl,brzuch|3|S|L|Glute bridge jednonóż;Single leg glute bridge
hip-thrust|Hip thrust|h1+k|most|posladki|tyl,brzuch|2|T||Hip thrusty
clamshell|Clamshell|gm|biodro|posladki||1|S|L|Clamshell z mini bandem;Muszelka
donkey-kick|Donkey kick|gm|biodro|posladki|brzuch|1|S|K,N|
fire-hydrant|Odwodzenie nogi w klęku — fire hydrant|gm|biodro|posladki|brzuch|1|S|K,N|Fire hydrant
odwodzenie-stojac|Odwodzenie nogi z taśmą bokiem — stojąc|gm|biodro|posladki||1|S|B|
odwodzenie-lezac|Odwodzenie nogi z taśmą bokiem — leżąc|gm|biodro|posladki||1|S|L|
odwodzenie-skos|Odwodzenie nogi po skosie do tyłu|gm|biodro|posladki||2|S|B|
odwodzenie-kolan|Odwodzenie kolan z mini bandem w siadzie|gm+k|biodro|posladki||1|T||
kickback-stojac|Prostowanie nogi z taśmą do tyłu — stojąc|gm|biodro|posladki|tyl|1|S|B|
kickback-klek|Prostowanie nogi z taśmą do tyłu — klęk podparty|gm|biodro|posladki|tyl|1|S|K,N|
chod-bokiem|Chód bokiem z miniband|gm|biodro|posladki|uda|2|Tt||
monster-bok|Monster walk bokiem|gm|biodro|posladki|uda|2|Sk||
monster-przod|Monster walk przód–tył|gm|biodro|posladki|uda|2|Tk||Monster walk przód-tył
monster-miniband|Monster walk z mini bandem|gm|biodro|posladki|uda|2|Tk||
wioslo-hantle|Wiosłowanie hantlami|h2|przyciaganiePoziome|plecy|biceps,przedramiona,tyl|2|T||Wiosłowanie hantlami w opadzie
wioslo-jednoracz|Wiosłowanie jednorącz|h1!+k|przyciaganiePoziome|plecy|biceps,przedramiona,skosy|2|S||Wiosłowanie hantlem jednorącz
wioslo-podparcie|Wiosłowanie hantlem z podparciem|h1!+k|przyciaganiePoziome|plecy|biceps,przedramiona,skosy|2|S||
wioslo-opad-tasma|Wiosłowanie w opadzie|g|przyciaganiePoziome|plecy|biceps|1|T||
wioslo-siad|Wiosłowanie taśmą w siadzie|g|przyciaganiePoziome|plecy|biceps|1|T||
wioslo-siad-otwarta|Wiosłowanie otwartą taśmą w siadzie|g|przyciaganiePoziome|plecy|biceps|1|T||
wioslo-guma-stojac|Wiosłowanie długą gumą stojąc|gp|przyciaganiePoziome|plecy|biceps|1|T||Wiosłowanie w szarfach
sciaganie-tasmy|Ściąganie taśmy do klatki|gp|przyciaganiePionowe|plecy|biceps|1|T|G|
sciaganie-gumy|Ściąganie długiej gumy do klatki|gp|przyciaganiePionowe|plecy|biceps|1|T|G,K|
sciaganie-lopatek|Ściąganie łopatek z taśmą|gp|przyciaganiePionowe|plecy||1|T|G|
face-pull|Face pull|gp|lopatki|barki,plecy||1|T||
face-pull-guma|Face pull z długą gumą|gp|lopatki|barki,plecy||1|T||
pull-apart|Pull-apart z taśmą|g|lopatki|plecy,barki||1|T||Pull apart
pull-apart-guma|Pull-apart z długą gumą|g|lopatki|plecy,barki||1|T||
pull-apart-otwarta|Pull-apart z otwartą taśmą|g|lopatki|plecy,barki||1|T||
rotacja-barku|Rotacja zewnętrzna barków otwartą taśmą|g|lopatki|barki||1|T||
reverse-fly|Reverse fly|h2|lopatki|barki,plecy||2|T||Odwrotne rozpiętki
odwodzenie-opad|Odwodzenie ramion w opadzie z hantlami|h2|lopatki|barki,plecy||2|T||
superman|Superman|m|stabilizacja|plecy|posladki,tyl|1|T|L|
pompki|Pompki|m|pchaniePoziome|klatka,triceps|barki,brzuch|3|T|N|Pompki klasyczne;Push up
pompki-sciana|Pompki przy ścianie|m+s|pchaniePoziome|klatka,triceps|barki,brzuch|1|T||
pompki-podwyzszenie|Pompki z rękami na podwyższeniu|m+k|pchaniePoziome|klatka,triceps|barki,brzuch|2|T|N|Pompki na podwyższeniu
pompki-kolana|Pompki z kolan|m|pchaniePoziome|klatka,triceps|barki,brzuch|2|T|N,K|Pompki na kolanach;Pompki damskie
wyciskanie-podloga|Wyciskanie hantli na podłodze|h2|pchaniePoziome|klatka,triceps|barki|2|T|L|Floor press
wyciskanie-lezac|Wyciskanie hantli leżąc|h2|pchaniePoziome|klatka,triceps|barki|2|T|L|
rozpietki|Rozpiętki|h2|pchaniePoziome|klatka|barki|2|T|L|
wyciskanie-tasma|Wyciskanie taśmy|g|pchaniePoziome|klatka,triceps|barki|1|T||
wyciskanie-otwarta|Wyciskanie otwartej taśmy przed klatkę|g|pchaniePoziome|klatka,triceps|barki|1|T||
ohp|Wyciskanie nad głowę|h2|pchaniePionowe|barki,triceps|brzuch|2|T|G|
ohp-siedzac|Wyciskanie nad głowę siedząc|h2+k|pchaniePionowe|barki,triceps|brzuch|2|T|G|
ohp-stojac|Wyciskanie nad głowę stojąc|h2|pchaniePionowe|barki,triceps|brzuch|2|T|G|
ohp-jednoracz|Wyciskanie jednorącz|h1!|pchaniePionowe|barki,triceps|skosy|2|S|G|
arnold|Arnold press|h2|pchaniePionowe|barki,triceps|brzuch|3|T|G|
unoszenie-bok|Unoszenie ramion bokiem — stojąc|h2|barkIzolacja|barki||1|T||Unoszenie ramion bokiem
unoszenie-bok-siedzac|Unoszenie ramion bokiem — siedząc|h2+k|barkIzolacja|barki||1|T||
unoszenie-przod|Unoszenie ramion przodem — jednocześnie|h2|barkIzolacja|barki||1|T||Unoszenie ramion przodem
unoszenie-przod-naprzemian|Unoszenie ramion przodem — naprzemiennie|h2|barkIzolacja|barki||1|A||
pompki-lopatkowe|Pompki łopatkowe przy ścianie|m+s|lopatki|barki|brzuch|1|T||
biceps|Uginanie ramion — jednocześnie|h2|biceps|biceps|przedramiona|1|T||Uginanie ramion;Biceps curl
biceps-naprzemian|Uginanie ramion — naprzemiennie|h2|biceps|biceps|przedramiona|1|A||
biceps-jednoracz|Uginanie ramienia jednorącz|h1!|biceps|biceps|przedramiona|1|S||
hammer|Hammer curl — jednocześnie|h2|biceps|biceps,przedramiona||1|T||Hammer curl
hammer-naprzemian|Hammer curl — naprzemiennie|h2|biceps|biceps,przedramiona||1|A||
biceps-tasma|Uginanie ramion z taśmą|g|biceps|biceps|przedramiona|1|T||
biceps-guma|Uginanie ramion z długą gumą|g|biceps|biceps|przedramiona|1|T||
triceps-glowa|Prostowanie ramion nad głową|h1|triceps|triceps||2|T|G|Triceps nad głową;French press
kickback-triceps|Kickback triceps jednorącz|h1!|triceps|triceps||1|S||
kickback-triceps-2|Kickback triceps oburącz|h2|triceps|triceps||1|T||
triceps-tasma|Prostowanie ramion z taśmą|gp|triceps|triceps||1|T||
triceps-otwarta|Prostowanie łokci z otwartą taśmą|g|triceps|triceps||1|S||
wspiecia-hantle|Wspięcia na palce|h2|lydki|lydki||1|T||Wspięcia na palce z hantlami
wspiecia|Wspięcia na palce bez obciążenia|m|lydki|lydki||1|T||
plank|Plank|m|stabilizacja|brzuch|skosy,barki|2|Tt|N|Deska;Deska na przedramionach
plank-kolana|Deska na kolanach|m|stabilizacja|brzuch|skosy|1|Tt|N,K|
plank-barki|Deska z dotykaniem barków|m|stabilizacja|brzuch,skosy|barki|3|A|N|
barki-podpor|Dotykanie barków w podporze|m|stabilizacja|brzuch,skosy|barki|3|A|N|
dead-bug|Dead bug|m|stabilizacja|brzuch|skosy|1|S|L|Martwy robak
bird-dog|Bird dog|m|stabilizacja|brzuch,plecy|posladki|1|S|K,N|
hollow|Hollow body hold|m|stabilizacja|brzuch||3|Tt|L|Hollow hold
semi-hollow|Semi hollow body|m|stabilizacja|brzuch||2|Tt|L|
side-plank|Side plank|m|bokTulowia|skosy|brzuch,barki|3|St|N|Deska bokiem
side-plank-kolana|Deska bokiem na kolanach|m|bokTulowia|skosy|brzuch,barki|1|St|N,K|
side-plank-rotacje|Rotacje w desce bokiem|m|bokTulowia|skosy|brzuch,barki|3|S|N|
pallof|Pallof press|gp|bokTulowia|skosy,brzuch||1|S||
pallof-klek|Pallof press w klęku|gp|bokTulowia|skosy,brzuch||1|S|K|
pallof-wykrok|Pallof press w wykroku|gp|bokTulowia|skosy,brzuch|uda|2|S|B|
pallof-guma|Pallof press z długą gumą|gp|bokTulowia|skosy,brzuch||1|S||
pallof-wykrok-guma|Pallof press w wykroku z długą gumą|gp|bokTulowia|skosy,brzuch|uda|2|S|B|
rotacje-tasma|Rotacje tułowia z taśmą|gp|bokTulowia|skosy|brzuch|2|S||Woodchop z taśmą
chop-klek|Half kneeling dumbbell chop|h1|bokTulowia|skosy,brzuch|barki|2|S|K|
russian-twist|Russian twist|h1|bokTulowia|skosy,brzuch||2|A||Russian twisty
wycieraczki|Wycieraczki – ugięte nogi|m|bokTulowia|skosy,brzuch||2|A|L|Wycieraczki - ugięte nogi
heel-taps|Heel taps|m|zgieciaBrzucha|skosy,brzuch||1|A|L|
rowerek|Rowerek (bicycle crunch)|m|zgieciaBrzucha|brzuch,skosy||2|A|L|Rowerek;Bicycle crunch
rewersy|Rewersy (reverse crunch)|m|zgieciaBrzucha|brzuch||2|T|L|Reverse crunch;Rewersy
nozyce|Nożyce nogami|m|zgieciaBrzucha|brzuch||2|Tt|L|Flutter kicks
kolana-miniband|Przyciąganie kolan z miniband|gm|zgieciaBrzucha|brzuch|uda|2|A|L|
kolana-zwis|Unoszenie kolan w zwisie na drążku|d|zgieciaBrzucha|brzuch|przedramiona|3|T|G|
kolana-zwis-skos|Unoszenie kolan na skos w zwisie|d|zgieciaBrzucha|skosy,brzuch|przedramiona|3|A|G|
suitcase|Suitcase carry z hantlem|h1!|noszenie|skosy,brzuch|przedramiona|1|St||Suitcase carry
farmer|Spacer farmera z hantlami|h2|noszenie|przedramiona,brzuch|barki|1|Tt||Farmer walk
mountain-climber|Mountain climber|m|tetno|brzuch|barki,uda|3|A|N|Mountain climbers
bear-crawl|Bear crawl|m|tetno|brzuch,barki|uda|3|Tt|N|
marsz-kolana|Marsz z wysokim unoszeniem kolan|m|tetno|uda|lydki,brzuch|1|Tt||
pajacyki|Pajacyki|m|tetno|lydki,uda|barki|2|Tt|J|
shadow-boxing|Shadow boxing|m|tetno|barki|brzuch|1|Tt||
step-touch|Step touch|m|tetno|uda|lydki|1|Tt||
podciaganie-neg|Podciąganie negatywne|d|przyciaganiePionowe|plecy,biceps|przedramiona|3|T|G|
podciaganie-tasma|Podciąganie z pomocą taśmy|d|przyciaganiePionowe|plecy,biceps|przedramiona|3|T|G|
lopatki-zwis|Ściąganie łopatek w zwisie|d|przyciaganiePionowe|plecy|przedramiona|2|T|G|
zwis-aktywny|Zwis aktywny na drążku|d|przyciaganiePionowe|plecy,przedramiona||2|Tt|G|
zwis|Zwis swobodny na drążku|d|przyciaganiePionowe|przedramiona|plecy|1|Tt|G|
wyciskanie-skos|Wyciskanie hantli na skosie|h2+k|pchaniePoziome|klatka,triceps|barki|2|T||Incline press;Wyciskanie hantli w półleżeniu
pompki-nogi-wyzej|Pompki z nogami na podwyższeniu|m+k|pchaniePoziome|klatka,triceps|barki,brzuch|3|T|N|Decline push up
tasma-dol-gora|Prowadzenie taśmy z dołu do środka|gp|pchaniePoziome|klatka|barki|2|T||Rozpiętki z taśmą od dołu;Low to high fly
zebaty-hantel|Wypychanie łopatek z hantlami leżąc|h2|lopatki|barki|klatka|1|T|L|Serratus punch
pompki-lopatkowe-klek|Pompki łopatkowe w klęku podpartym|m|lopatki|barki|brzuch|1|T|K,N|Scapular push up
szrugsy|Szrugsy z hantlami|h2|lopatki|plecy|przedramiona|1|T||Unoszenie barków z hantlami;Shrugs
szrugsy-guma|Szrugsy z długą gumą|g|lopatki|plecy|przedramiona|1|T||Unoszenie barków z gumą
y-lezac|Unoszenie ramion w literę Y — leżąc|m|lopatki|plecy|barki|1|T|L|Prone Y raise;Litera Y
y-hantle|Unoszenie hantli w literę Y — w opadzie|h2|lopatki|plecy,barki||2|T||Y raise
rotacja-lezac|Rotacja zewnętrzna barku leżąc na boku|h1!|lopatki|barki||1|S|L|Side lying external rotation
unoszenie-tulowia|Unoszenie tułowia leżąc na brzuchu|m|stabilizacja|plecy|posladki|1|T|L|Back extension na macie;Prostowanie tułowia
prostowanie-kolan|Prostowanie kolana z taśmą — siedząc|gp+k|kolano|uda||1|S||Leg extension z taśmą
unoszenie-prostej|Unoszenie prostej nogi leżąc|m|zgieciaBrzucha|uda|brzuch|1|S|L|Straight leg raise
nordic-odwrotny|Odchylanie tułowia w klęku|m|kolano|uda|brzuch|3|T|K,P|Reverse nordic curl
marsz-miniband|Unoszenie kolan z miniband — stojąc|gm|zgieciaBrzucha|uda|brzuch|2|A|B|Marsz z miniband;Standing banded march
przywodzenie-bok|Unoszenie dolnej nogi leżąc na boku|m|biodro|uda||1|S|L|Side lying adduction
sciskanie-poduszki|Ściskanie poduszki kolanami leżąc|m|biodro|uda|brzuch|1|Tt|L|Adductor squeeze
wspiecia-jednonoz|Wspięcia na palce na jednej nodze|m+s|lydki|lydki||2|S|B|Single leg calf raise
wspiecia-siedzac|Wspięcia na palce siedząc z hantlami|h2+k|lydki|lydki||1|T||Seated calf raise
palce-sciana|Unoszenie palców stóp przy ścianie|m+s|stopa|lydki||1|T||Tibialis raise
stopa-tasma|Przyciąganie stopy z taśmą|gp|stopa|lydki||1|S||Zgięcie grzbietowe z taśmą
marsz-pieta|Marsz na piętach|m|stopa|lydki||1|Tt|B|Heel walk
stopa-zewnatrz|Odwodzenie stopy na zewnątrz z taśmą|gp|stopa|lydki||1|S||Ewersja stopy z taśmą
stopy-miniband|Rozchylanie stóp z miniband — siedząc|gm+k|stopa|lydki||1|T||Ewersja stóp z miniband
stanie-jednonoz|Stanie na jednej nodze|m|stopa|lydki|posladki|1|St|B|Równowaga na jednej nodze;Single leg balance
curl-odwrotny|Uginanie ramion nachwytem|h2|biceps|biceps,przedramiona||1|T||Reverse curl
curl-odwrotny-guma|Uginanie ramion nachwytem z długą gumą|g|biceps|biceps,przedramiona||1|T||Reverse curl z gumą
nadgarstek-gora|Prostowanie nadgarstków z hantlami|h2+k|przedramie|przedramiona||1|T||Reverse wrist curl
nadgarstek-tasma|Prostowanie nadgarstka z taśmą|g+k|przedramie|przedramiona||1|S||
palce-guma|Rozchylanie palców dłoni z gumką|g|przedramie|przedramiona||1|S||Otwieranie dłoni z gumką
nadgarstek-dol|Zginanie nadgarstków z hantlami|h2+k|przedramie|przedramiona||1|T||Wrist curl
rotacja-wew-tasma|Rotacja wewnętrzna barku z taśmą|gp|lopatki|barki|klatka|1|S||Internal rotation
rotacja-wew-lezac|Rotacja wewnętrzna barku leżąc na plecach|h1!|lopatki|barki|klatka|1|S|L|
przywodzenie-ramienia|Przyciąganie ramienia po skosie do środka z taśmą|gp|pchaniePoziome|klatka|barki|1|S||
rotacja-wew-90|Rotacja wewnętrzna z ramieniem w bok|gp|lopatki|barki|klatka|2|S||
full-can|Unoszenie ramion po skosie — kciuki w górę|h2|barkIzolacja|barki|plecy|1|T||Full can;Scaption
full-can-tasma|Unoszenie ramion po skosie z taśmą|g|barkIzolacja|barki|plecy|1|T||Scaption z taśmą
odwodzenie-bark-lezac|Unoszenie ramienia w bok — leżąc na boku|h1!|barkIzolacja|barki||1|S|L|
wypychanie-krzeslo|Unoszenie się na prostych rękach — na krześle|m+k|lopatki|plecy,klatka||2|T||Press-up na krześle
barki-podpor-tyl|Ściąganie barków w podporze tyłem|m|lopatki|plecy,klatka||1|T|N|
szrugsy-jednoracz|Szrugsy jednorącz|h1!|lopatki|plecy|przedramiona|1|S||Unoszenie barku jednorącz
obracanie-hantel|Obracanie przedramienia z hantlem|h1!+k|przedramie|przedramiona||1|S||Pronacja i supinacja
obracanie-tasma|Obracanie przedramienia z taśmą|gp|przedramie|przedramiona||1|S||
zottman|Uginanie Zottmana|h2|biceps|biceps,przedramiona||2|T||Zottman curl
przywodzenie-stopy|Przywodzenie stopy z taśmą|gp|stopa|lydki||1|S||Praca łuku stopy z taśmą
wspiecia-poduszka|Wspięcia na palce ze ściskaniem poduszki|m+s|lydki|lydki||1|T||
palce-recznik|Podwijanie palców stóp na ręczniku|m+k|stopa|lydki||1|S||Towel curl
palce-stopy-tasma|Zginanie palców stóp z taśmą|g|stopa|lydki||1|S||
zsuwanie-piet|Zsuwanie pięt w moście|m|most|tyl|posladki|3|T|L|Sliding leg curl
uginanie-kolana-lezac|Uginanie kolana z taśmą — leżąc|gp|kolano|tyl||1|S|L|Leg curl z taśmą
uginanie-kolana-siedzac|Uginanie kolana z taśmą — siedząc|gp+k|kolano|tyl||1|S||Seated leg curl z taśmą
pieta-kolano|Przyciąganie pięty do kolana — siedząc|m+k|zgieciaBrzucha|uda||1|S||
kolano-zewnatrz|Unoszenie kolana na zewnątrz z miniband — stojąc|gm+s|zgieciaBrzucha|uda|posladki|2|S|B|
noga-skos-lezac|Unoszenie nogi lekko w przód — leżąc na boku|m|biodro|posladki|uda|1|S|L|
noga-skos-przod|Unoszenie nogi po skosie do przodu z miniband|gm|biodro|uda|posladki|1|S|B|
rotacja-biodra|Rotacja zewnętrzna biodra z taśmą — siedząc|gp+k|biodro|posladki||1|S||
wciaganie-brzucha|Wciąganie brzucha w klęku podpartym|m|stabilizacja|brzuch|skosy|1|T|K,N|Hollowing;Napinanie poprzecznego brzucha
kostka|Ankle rocks — mobilizacja kostki|m|mobilnosc|||1|St||
koci-grzbiet|Koci grzbiet|m|mobilnosc|||1|T|K,N|
krazenia-bioder|Krążenia bioder|m|mobilnosc|||1|Tt||
krazenia-ramion|Krążenia ramion|m|mobilnosc|||1|Tt||
mob-barki|Mobilizacja barków|m|mobilnosc|||1|Tt||
mob-biodra|Mobilizacja bioder|m|mobilnosc|||1|Tt||
przejscia-9090|Przejścia 90/90 bioder|m|mobilnosc|||1|A||
rotacja-9090|Rotacja biodra w pozycji 90/90|m|mobilnosc|||1|St||
rotacja-piersiowa|Rotacja odcinka piersiowego|m|mobilnosc|||1|St|L|
pies|Pies z głową w dół|m|rozciaganie|||1|Tt|N|
dziecko|Pozycja dziecka|m|rozciaganie|||1|Tt|K|
golab|Pozycja gołębia|m|rozciaganie|||2|St||
kobra|Pozycja kobry|m|rozciaganie|||1|Tt|L|
motyl|Pozycja motyla|m|rozciaganie|||1|Tt||
roz-plaszczkowaty|Rozciąganie dolnej części łydki przy ścianie|m+s|rozciaganie|||1|St||
krazenia-kostek|Krążenia stóp|m|mobilnosc|||1|S||
roz-podeszwa|Rozciąganie podeszwy stopy|m|rozciaganie|||1|S||
mob-paluch|Unoszenie palców stopy na zmianę|m|mobilnosc|||1|S||
roz-piszczel|Rozciąganie przodu goleni w klęku|m|rozciaganie|||1|Tt|K|
roz-strzalkowe|Rozciąganie boku goleni|m|rozciaganie|||1|St||
roz-kanapa|Rozciąganie uda i biodra przy kanapie|m+k|rozciaganie|||2|St|K|Couch stretch
roz-posladek-kolano|Rozciąganie pośladka — kolano do przeciwnego barku|m|rozciaganie|||1|St|L|
roz-tfl|Rozciąganie boku biodra przy ścianie|m+s|rozciaganie|||1|St|B|
zaba|Pozycja żaby|m|rozciaganie|||2|Tt|K|Frog stretch
roz-kolana-klatka|Przyciąganie kolan do klatki|m|rozciaganie|||1|Tt|L|
roz-nawlekanie|Nawlekanie igły|m|rozciaganie|||1|St|K|Thread the needle
roz-piersiowy|Wyprost górnych pleców na krześle|m+k|mobilnosc|||1|T||
roz-objecie|Rozciąganie między łopatkami|m|rozciaganie|||1|Tt||
roz-spiacy|Rozciąganie tyłu barku leżąc na boku|m|rozciaganie|||2|St|L|Sleeper stretch
roz-rotacja-zew|Rozciąganie przodu barku w drzwiach|m|rozciaganie|||1|St||
roz-biceps|Rozciąganie bicepsa przy ścianie|m+s|rozciaganie|||1|St||
roz-nadgarstek-zg|Rozciąganie wewnętrznej strony przedramienia|m|rozciaganie|||1|St||
roz-nadgarstek-pr|Rozciąganie zewnętrznej strony przedramienia|m|rozciaganie|||1|St||
krazenia-nadgarstkow|Krążenia nadgarstków|m|mobilnosc|||1|T||
mob-lokcie|Prostowanie łokci z obracaniem dłoni|m|mobilnosc|||1|T||
mob-kolana|Przesuwanie pięty do pośladka|m|mobilnosc|||1|S|L|
roz-dzwigacz|Rozciąganie karku po skosie|m|rozciaganie|||1|St||
roz-szyja-przod|Rozciąganie przodu szyi|m|rozciaganie|||1|St||
cofanie-brody|Cofanie brody|m|mobilnosc|||1|T||Chin tuck
roz-rotacja-szyi|Skręty głowy|m|mobilnosc|||1|S||
roz-bark|Rozciąganie barku w poprzek klatki|m|rozciaganie|||1|St||
roz-cale|Rozciąganie całego ciała w leżeniu|m|rozciaganie|||1|Tt|L|
roz-klatka|Rozciąganie klatki w drzwiach|m|rozciaganie|||1|Tt||
roz-lydka|Rozciąganie łydki przy ścianie|m+s|rozciaganie|||1|St||
roz-najszersze|Rozciąganie mięśni najszerszych grzbietu|m|rozciaganie|||1|Tt||
roz-figura4|Rozciąganie pośladka — figura 4|m|rozciaganie|||1|St|L|
roz-przod-uda|Rozciąganie przodu uda — stojąc|m|rozciaganie|||1|St|B|
roz-przyw-siad|Rozciąganie przywodzicieli — szeroki siad|m|rozciaganie|||1|Tt||
roz-przyw-wykrok|Rozciąganie przywodzicieli — wykrok boczny|m|rozciaganie|||1|St||
roz-szyja|Rozciąganie szyi na bok|m|rozciaganie|||1|St||
roz-triceps|Rozciąganie tricepsa nad głową|m|rozciaganie|||1|St|G|
roz-tyl-lezac|Rozciąganie tyłu uda — leżąc z taśmą|g|rozciaganie|||1|St|L|
roz-tyl-otwarta|Rozciąganie tyłu uda otwartą taśmą|g|rozciaganie|||1|St|L|
roz-tyl-siad|Rozciąganie tyłu uda — siad|m|rozciaganie|||1|Tt||
roz-tyl-stojac|Rozciąganie tyłu uda — stojąc|m|rozciaganie|||1|St||
roz-zginacz|Rozciąganie zginacza biodra — wykrok|m|rozciaganie|||1|St|K|
sklon-bok|Skłon boczny tułowia|m|rozciaganie|||1|St||
skret-lezac|Skręt kręgosłupa w leżeniu|m|rozciaganie|||1|St|L|`;
// Dokładniejsze opisy dla ćwiczeń, w których sam opis wzorca byłby zbyt ogólny
const HOW2 = {
  plank: ['Oprzyj przedramiona pod barkami.', 'Napnij brzuch i pośladki, a ciało utrzymaj w jednej linii.', 'Oddychaj swobodnie i zakończ, gdy biodra zaczynają opadać.'],
  'side-plank': ['Ustaw łokieć pod barkiem i wyprostuj nogi.', 'Unieś biodra, aż ciało utworzy prostą linię.', 'Oddychaj swobodnie, a potem zmień stronę.'],
  pallof: ['Stań bokiem do mocowania taśmy i trzymaj ją przy klatce.', 'Wyprostuj ręce przed sobą i nie pozwól, aby taśma skręciła tułów.', 'Wróć powoli i powtórz na drugą stronę.'],
  'russian-twist': ['Usiądź z ugiętymi kolanami i wydłuż plecy.', 'Skręcaj tułów razem z żebrami, a nie same ręce.', 'Pracuj powoli i nie zaokrąglaj pleców.'],
  'mountain-climber': ['Ustaw wysoką deskę z dłońmi pod barkami.', 'Przyciągaj kolana na zmianę, bez kołysania biodrami.', 'Zwolnij, gdy biodra zaczynają iść w górę.'],
  'hip-thrust': ['Oprzyj górną część pleców o stabilną kanapę lub krzesło przy ścianie.', 'Połóż hantel na biodrach i unieś je przez napięcie pośladków.', 'Zatrzymaj ruch na górze, a brodę trzymaj bliżej klatki.'],
  pompki: ['Ustaw dłonie nieco szerzej niż barki i napnij całe ciało.', 'Ugnij łokcie i opuść klatkę z kontrolą.', 'Odepchnij podłogę, utrzymując ciało w linii.'],
  bulgar: ['Oprzyj grzbiet tylnej stopy na stabilnym podwyższeniu.', 'Obniż biodra pionowo w dół i kontroluj przednie kolano.', 'Wstań, naciskając całą przednią stopą.'],
  'face-pull': ['Zamocuj taśmę stabilnie na wysokości twarzy.', 'Przyciągaj dłonie w stronę skroni, a łokcie prowadź szeroko.', 'Wracaj powoli i nie unoś barków.'],
  'fire-hydrant': ['Ustaw dłonie pod barkami, a kolana pod biodrami.', 'Unieś ugiętą nogę w bok i nie obracaj miednicy.', 'Opuść ją powoli i zmień stronę po serii.'],
  'wall-sit': ['Oprzyj plecy o ścianę i zsuń się do wygodnego kąta w kolanach.', 'Ustaw kolana nad stopami i naciskaj całymi stopami.', 'Oddychaj spokojnie, a na koniec wstań powoli.'],
  'koci-grzbiet': ['Ustaw się w klęku podpartym, z dłońmi pod barkami.', 'Powoli zaokrąglij plecy, a potem wróć do łagodnego wyprostu.', 'Połącz ruch ze spokojnym oddechem.'],
  'wyciskanie-skos': ['Oprzyj plecy pod skosem, na przykład o stabilne poduszki przy kanapie.', 'Wypchnij hantle w górę nad obojczyki.', 'Opuszczaj je powoli do wysokości górnej części klatki.'],
  'pompki-nogi-wyzej': ['Ustaw dłonie na podłodze, a stopy na stabilnym stopniu.', 'Napnij brzuch i opuść klatkę z kontrolą.', 'Odepchnij podłogę i nie pozwól, aby biodra opadły.'],
  'tasma-dol-gora': ['Zamocuj taśmę nisko za plecami i stań w lekkim wykroku.', 'Prowadź lekko ugięte ręce z dołu do środka, na wysokość brody.', 'Wracaj powoli i nie unoś barków.'],
  'zebaty-hantel': ['Połóż się na plecach i wyprostuj ręce z hantlami nad klatką.', 'Wypchnij hantle jeszcze wyżej, odrywając łopatki od maty.', 'Opuść same łopatki, bez zginania łokci.'],
  'pompki-lopatkowe-klek': ['Ustaw dłonie pod barkami i wyprostuj łokcie.', 'Opuść klatkę między łopatki, bez zginania rąk.', 'Wypchnij podłogę, aż łopatki się rozsuną.'],
  'szrugsy': ['Stań prosto z hantlami wzdłuż tułowia.', 'Unieś barki prosto w górę i zatrzymaj je na sekundę.', 'Opuść je powoli, bez krążenia barkami.'],
  'szrugsy-guma': ['Stań na gumie i chwyć ją po obu stronach.', 'Unieś barki prosto w górę i zatrzymaj je na sekundę.', 'Opuść je powoli.'],
  'y-lezac': ['Połóż się na brzuchu i ułóż ręce w literę Y, z kciukami w górę.', 'Ściągnij łopatki w dół i unieś ręce nisko nad matę.', 'Opuść je powoli i nie zadzieraj głowy.'],
  'y-hantle': ['Pochyl tułów z prostymi plecami i trzymaj lekkie hantle.', 'Unieś ręce po skosie w literę Y, z kciukami w górę.', 'Opuść je powoli i trzymaj barki z dala od uszu.'],
  'rotacja-lezac': ['Połóż się na boku i przyciśnij zgięty łokieć do tułowia.', 'Obróć przedramię w górę, nie odrywając łokcia.', 'Opuść hantel powoli i zmień stronę po serii.'],
  'unoszenie-tulowia': ['Połóż się na brzuchu i oprzyj dłonie przy skroniach.', 'Unieś klatkę kilka centymetrów nad matę.', 'Opuść ją powoli i patrz cały czas w podłogę.'],
  'prostowanie-kolan': ['Usiądź na krześle, a taśmę zamocuj za sobą i załóż na kostkę.', 'Wyprostuj kolano i zatrzymaj ruch na sekundę.', 'Zginaj kolano powoli i trzymaj plecy prosto.'],
  'unoszenie-prostej': ['Połóż się na plecach i ugnij jedną nogę.', 'Napnij udo drugiej nogi i unieś ją prostą do wysokości kolana.', 'Opuść ją powoli, bez odrywania dolnych pleców.'],
  'nordic-odwrotny': ['Uklęknij na miękkiej macie i napnij brzuch oraz pośladki.', 'Odchyl się w tył w jednej linii od kolan do głowy.', 'Wróć siłą ud i zacznij od małego zakresu.'],
  'marsz-miniband': ['Załóż miniband na stopy i stań prosto przy ścianie.', 'Unieś kolano do wysokości biodra i zatrzymaj je na sekundę.', 'Opuść nogę powoli i zmień stronę.'],
  'przywodzenie-bok': ['Połóż się na boku i postaw górną nogę przed sobą.', 'Unieś prostą dolną nogę kilka centymetrów nad matę.', 'Opuść ją powoli i zmień stronę po serii.'],
  'sciskanie-poduszki': ['Połóż się na plecach, ugnij nogi i włóż poduszkę między kolana.', 'Ściskaj ją równym naciskiem.', 'Oddychaj spokojnie przez całą serię.'],
  'wspiecia-jednonoz': ['Stań na jednej nodze i oprzyj dłoń o ścianę.', 'Unieś piętę wysoko, a kolano trzymaj proste.', 'Opuść piętę powoli i zmień stronę po serii.'],
  'wspiecia-siedzac': ['Usiądź na krześle i oprzyj hantle na udach, blisko kolan.', 'Unieś pięty wysoko i zatrzymaj ruch na sekundę.', 'Opuść je powoli.'],
  'palce-sciana': ['Oprzyj plecy o ścianę i wysuń stopy przed siebie.', 'Unieś palce stóp jak najwyżej, z piętami na podłodze.', 'Opuść je powoli.'],
  'stopa-tasma': ['Usiądź z wyprostowaną nogą i załóż taśmę na grzbiet stopy.', 'Przyciągnij palce w swoją stronę.', 'Wracaj powoli i zmień stronę po serii.'],
  'marsz-pieta': ['Unieś palce stóp i stań na piętach.', 'Idź małymi krokami i trzymaj palce wysoko.', 'W razie potrzeby przytrzymaj się ściany.'],
  'stopa-zewnatrz': ['Usiądź z wyprostowaną nogą i załóż taśmę na przodostopie.', 'Odciągnij stopę na zewnątrz, bez obracania kolana.', 'Wracaj powoli i zmień stronę po serii.'],
  'stopy-miniband': ['Usiądź i załóż miniband na przodostopia.', 'Trzymaj pięty w miejscu i rozchyl palce stóp na boki.', 'Wracaj powoli.'],
  'stanie-jednonoz': ['Stań na jednej nodze blisko ściany.', 'Rozłóż ciężar na pięcie i obu stronach przodostopia.', 'Utrzymaj pozycję, a potem zmień stronę.'],
  'curl-odwrotny': ['Trzymaj hantle z dłońmi skierowanymi w dół.', 'Ugnij łokcie i trzymaj nadgarstki prosto.', 'Opuszczaj hantle powoli.'],
  'curl-odwrotny-guma': ['Stań na gumie i chwyć ją dłońmi skierowanymi w dół.', 'Ugnij łokcie i trzymaj nadgarstki prosto.', 'Wracaj powoli.'],
  'nadgarstek-gora': ['Oprzyj przedramiona na udach, z dłońmi skierowanymi w dół.', 'Unieś same dłonie w górę.', 'Opuść je powoli i użyj lekkich hantli.'],
  'nadgarstek-tasma': ['Przydepnij taśmę i oprzyj przedramię na udzie, z dłonią w dół.', 'Unieś dłoń w górę, bez ruchu łokcia.', 'Wracaj powoli i zmień stronę po serii.'],
  'palce-guma': ['Załóż małą gumkę na wszystkie palce jednej dłoni.', 'Rozchyl palce jak najszerzej.', 'Wracaj powoli i zmień stronę po serii.'],
  'nadgarstek-dol': ['Oprzyj przedramiona na udach, z dłońmi skierowanymi w górę.', 'Unieś same dłonie w górę.', 'Opuść je powoli.'],
  'rotacja-wew-tasma': ['Stań bokiem do mocowania i przyciśnij zgięty łokieć do tułowia.', 'Przyciągnij dłoń w stronę brzucha, nie odrywając łokcia.', 'Wracaj powoli i zmień stronę po serii.'],
  'rotacja-wew-lezac': ['Połóż się na plecach, z łokciem zgiętym przy tułowiu.', 'Zacznij z przedramieniem odchylonym na bok i unieś je do pionu.', 'Opuszczaj hantel powoli i tylko do wygodnego zakresu.'],
  'przywodzenie-ramienia': ['Stań bokiem do mocowania i chwyć taśmę wyprostowaną ręką, lekko z boku.', 'Poprowadź rękę przed ciało, w stronę przeciwnego biodra.', 'Wracaj powoli i zmień stronę po serii.'],
  'rotacja-wew-90': ['Stań tyłem do mocowania i unieś łokieć w bok, na wysokość barku.', 'Obróć przedramię w przód i w dół, bez ruchu łokcia.', 'Wracaj powoli i zmień stronę po serii.'],
  'full-can': ['Trzymaj lekkie hantle z kciukami w górę.', 'Unieś ręce po skosie, między przodem a bokiem, do wysokości barków.', 'Opuszczaj je powoli i nie unoś barków.'],
  'full-can-tasma': ['Stań na taśmie i chwyć jej końce z kciukami w górę.', 'Unieś ręce po skosie do wysokości barków.', 'Wracaj powoli.'],
  'odwodzenie-bark-lezac': ['Połóż się na boku i połóż wyprostowaną górną rękę wzdłuż tułowia.', 'Unieś hantel mniej więcej do połowy drogi do pionu.', 'Opuść go powoli i zmień stronę po serii.'],
  'wypychanie-krzeslo': ['Usiądź na stabilnym krześle i oprzyj dłonie obok bioder.', 'Wypchnij dłonie w dół, aż biodra lekko się uniosą.', 'Opuść się powoli i trzymaj łokcie proste.'],
  'barki-podpor-tyl': ['Usiądź na macie i oprzyj dłonie za biodrami.', 'Odsuń barki od uszu, wypychając dłonie w matę.', 'Wróć powoli, bez zginania łokci.'],
  'szrugsy-jednoracz': ['Stań prosto z hantlem w jednej ręce.', 'Unieś bark prosto w górę, bez przechylania tułowia.', 'Opuść go powoli i zmień stronę po serii.'],
  'obracanie-hantel': ['Oprzyj przedramię na udzie i chwyć hantel za jeden koniec.', 'Obróć dłoń powoli w dół, a potem w górę.', 'Zmień stronę po serii.'],
  'obracanie-tasma': ['Owiń taśmę wokół dłoni i przyciśnij zgięty łokieć do tułowia.', 'Obróć dłoń przeciw oporowi taśmy i wróć powoli.', 'Wykonaj ruch w obie strony, a potem zmień rękę.'],
  'zottman': ['Ugnij łokcie z dłońmi skierowanymi w górę.', 'Na górze obróć dłonie w dół.', 'Opuszczaj hantle powoli i na dole wróć do początku.'],
  'przywodzenie-stopy': ['Usiądź, postaw stopę na podłodze i załóż taśmę na przodostopie.', 'Przesuń przodostopie do środka, z piętą w miejscu.', 'Wracaj powoli i zmień stronę po serii.'],
  'wspiecia-poduszka': ['Stań przy ścianie i włóż małą poduszkę między pięty.', 'Ściskaj poduszkę i unieś pięty wysoko.', 'Opuść je powoli.'],
  'palce-recznik': ['Usiądź i postaw stopę na końcu ręcznika.', 'Podwijaj palce i przyciągaj ręcznik do siebie.', 'Rozluźnij stopę i powtórz, a potem zmień stronę.'],
  'palce-stopy-tasma': ['Usiądź z wyprostowaną nogą i załóż taśmę na palce stopy.', 'Zegnij same palce przeciw oporowi taśmy.', 'Wracaj powoli i zmień stronę po serii.'],
  'zsuwanie-piet': ['Połóż się na plecach i oprzyj pięty na ręczniku lub skarpetkach.', 'Unieś biodra i powoli wysuwaj pięty do przodu.', 'Przyciągnij pięty z powrotem i trzymaj biodra wysoko.'],
  'uginanie-kolana-lezac': ['Połóż się na brzuchu i załóż taśmę na kostkę.', 'Zegnij kolano i przyciągnij piętę w stronę pośladka.', 'Prostuj nogę powoli i nie odrywaj bioder.'],
  'uginanie-kolana-siedzac': ['Usiądź przodem do mocowania i załóż taśmę na kostkę wyprostowanej nogi.', 'Zegnij kolano i cofnij piętę pod krzesło.', 'Wracaj powoli i zmień stronę po serii.'],
  'pieta-kolano': ['Usiądź prosto na krześle.', 'Unieś stopę i poprowadź piętę po goleni w stronę drugiego kolana.', 'Opuść nogę powoli i zmień stronę po serii.'],
  'kolano-zewnatrz': ['Załóż miniband na stopy i przytrzymaj się ściany.', 'Unieś kolano po skosie na zewnątrz.', 'Opuść nogę powoli i zmień stronę po serii.'],
  'noga-skos-lezac': ['Połóż się na boku i wysuń prostą górną nogę lekko do przodu.', 'Unieś ją do wygodnej wysokości, z palcami skierowanymi w przód.', 'Opuść ją powoli i zmień stronę po serii.'],
  'noga-skos-przod': ['Załóż miniband nad kostki i przytrzymaj się ściany.', 'Unieś prostą nogę po skosie, między przodem a bokiem.', 'Wracaj powoli i zmień stronę po serii.'],
  'rotacja-biodra': ['Usiądź na krześle, a taśmę zamocuj z boku i załóż na kostkę.', 'Poprowadź stopę do środka, a kolano trzymaj w miejscu.', 'Wracaj powoli i zmień stronę po serii.'],
  'wciaganie-brzucha': ['Ustaw dłonie pod barkami, a kolana pod biodrami.', 'Z wydechem przyciągnij pępek w stronę kręgosłupa, bez ruchu pleców.', 'Utrzymaj napięcie przez kilka sekund i oddychaj spokojnie.'],
  'roz-lydka': ['Oprzyj dłonie o ścianę i odstaw jedną nogę w tył.', 'Wyprostuj tylne kolano i trzymaj piętę na podłodze.', 'Przesuń biodra w przód, aż poczujesz łydkę.'],
  'roz-plaszczkowaty': ['Stań jak do rozciągania łydki przy ścianie.', 'Ugnij tylne kolano, ale nie odrywaj pięty.', 'Przesuń kolano w przód, aż poczujesz dolną część łydki.'],
  'pies': ['Z klęku podpartego unieś biodra w górę i w tył.', 'Wydłuż plecy i odsuń barki od uszu.', 'Prostuj kolana tylko tak, aby plecy zostały proste.'],
  'kostka': ['Uklęknij na jednym kolanie, ze stopą blisko ściany.', 'Przesuń kolano w stronę ściany i nie odrywaj pięty.', 'Cofnij je i powtarzaj płynnie.'],
  'krazenia-kostek': ['Usiądź i unieś jedną stopę.', 'Zataczaj stopą powolne, duże koła.', 'Zmień kierunek, a potem stronę.'],
  'roz-podeszwa': ['Usiądź i połóż stopę na drugim kolanie.', 'Odciągnij palce ręką w stronę goleni, aż napnie się podeszwa.', 'Trzymaj 10 sekund, puść i powtórz.'],
  'mob-paluch': ['Postaw całą stopę na podłodze.', 'Unieś sam duży palec, a potem pozostałe palce.', 'Powtarzaj powoli i zmień stronę.'],
  'roz-piszczel': ['Uklęknij na miękkiej macie, z grzbietami stóp na podłodze.', 'Usiądź powoli w stronę pięt.', 'Podłóż poduszkę, jeśli czujesz ucisk w kolanach lub kostkach.'],
  'roz-strzalkowe': ['Usiądź i połóż kostkę na drugim kolanie.', 'Skręć stopę ręką do środka, podeszwą w górę.', 'Zatrzymaj się, gdy poczujesz bok goleni.'],
  'roz-przod-uda': ['Stań przy ścianie i chwyć stopę z tyłu.', 'Zbliż piętę do pośladka i trzymaj kolana obok siebie.', 'Podwiń miednicę i nie wyginaj pleców.'],
  'roz-kanapa': ['Uklęknij tyłem do kanapy i oprzyj na niej grzbiet stopy.', 'Drugą stopę postaw z przodu i napnij pośladek.', 'Unieś tułów, aż poczujesz przód uda i biodra.'],
  'roz-zginacz': ['Uklęknij na jednym kolanie i wysuń drugą nogę.', 'Podwiń miednicę i napnij pośladek tylnej nogi.', 'Przesuń biodra lekko w przód, bez wyginania pleców.'],
  'golab': ['Z klęku podpartego przesuń jedno kolano w stronę dłoni.', 'Wyprostuj drugą nogę za sobą i opuść biodra.', 'Podłóż poduszkę pod biodro i przerwij, jeśli boli kolano.'],
  'roz-figura4': ['Połóż się na plecach i oprzyj kostkę na drugim kolanie.', 'Chwyć udo i przyciągnij nogi do siebie.', 'Trzymaj głowę i barki na macie.'],
  'roz-posladek-kolano': ['Połóż się na plecach i zegnij jedną nogę.', 'Przyciągnij kolano w stronę przeciwnego barku.', 'Trzymaj drugą nogę luźno na macie.'],
  'przejscia-9090': ['Usiądź z szeroko ustawionymi stopami i podeprzyj się z tyłu.', 'Opuść oba kolana na jedną stronę.', 'Unieś je i przejdź powoli na drugą stronę.'],
  'rotacja-9090': ['Usiądź z obiema nogami zgiętymi pod kątem prostym, jedną z przodu, drugą z boku.', 'Pochyl prosty tułów nad przednią nogą.', 'Zatrzymaj się, gdy poczujesz pośladek.'],
  'krazenia-bioder': ['Stań prosto i oprzyj dłonie na biodrach.', 'Zataczaj biodrami powolne koła.', 'Po połowie powtórzeń zmień kierunek.'],
  'mob-biodra': ['Przytrzymaj się ściany i unieś kolano.', 'Poprowadź je w bok, w tył i z powrotem do przodu.', 'Poruszaj się powoli i zmień stronę.'],
  'roz-tfl': ['Stań bokiem do ściany i skrzyżuj nogę bliższą ścianie za drugą.', 'Wypchnij biodro w stronę ściany.', 'Trzymaj tułów prosto i zmień stronę.'],
  'motyl': ['Usiądź i złącz podeszwy stóp.', 'Wydłuż plecy i pozwól kolanom opaść na boki.', 'Nie dociskaj kolan rękami.'],
  'zaba': ['Uklęknij i oprzyj przedramiona na macie.', 'Rozsuń kolana na boki, a stopy ustaw za kolanami.', 'Cofnij biodra, aż poczujesz wnętrze ud.'],
  'roz-przyw-siad': ['Usiądź z szeroko rozstawionymi prostymi nogami.', 'Wydłuż plecy i pochyl się z bioder.', 'Nie zaokrąglaj pleców, aby sięgnąć dalej.'],
  'roz-przyw-wykrok': ['Stań w szerokim rozkroku.', 'Ugnij jedno kolano i przenieś na nie ciężar.', 'Drugą nogę trzymaj prosto, ze stopą na podłodze.'],
  'roz-tyl-lezac': ['Połóż się na plecach i załóż taśmę na stopę.', 'Unieś prostą nogę, aż poczujesz tył uda.', 'Trzymaj dolne plecy na macie.'],
  'roz-tyl-otwarta': ['Połóż się na plecach i chwyć taśmę za oba końce.', 'Unieś nogę opartą stopą o taśmę i prostuj kolano.', 'Zatrzymaj się przy lekkim napięciu.'],
  'roz-tyl-siad': ['Usiądź z prostymi nogami przed sobą.', 'Wydłuż plecy i pochyl się z bioder.', 'Możesz lekko ugiąć kolana.'],
  'roz-tyl-stojac': ['Postaw piętę przed sobą i trzymaj nogę prosto.', 'Pochyl prosty tułów z bioder.', 'Zatrzymaj się, gdy poczujesz tył uda.'],
  'dziecko': ['Uklęknij i usiądź w stronę pięt.', 'Wyciągnij ręce przed siebie i opuść klatkę.', 'Oddychaj w stronę dolnych pleców.'],
  'roz-kolana-klatka': ['Połóż się na plecach.', 'Przyciągnij oba kolana do klatki.', 'Rozluźnij barki i oddychaj spokojnie.'],
  'kobra': ['Połóż się na brzuchu, z dłońmi pod barkami.', 'Unieś klatkę i zostaw biodra na macie.', 'Unieś się niżej, jeśli czujesz ucisk w dolnych plecach.'],
  'sklon-bok': ['Stań prosto i unieś jedną rękę nad głowę.', 'Pochyl się w przeciwną stronę, bez skręcania tułowia.', 'Trzymaj obie stopy na podłodze.'],
  'skret-lezac': ['Połóż się na plecach i zegnij kolana.', 'Opuść je na jedną stronę, a rękę wyciągnij w drugą.', 'Trzymaj oba barki blisko maty.'],
  'rotacja-piersiowa': ['Połóż się na boku, z kolanami zgiętymi przed sobą.', 'Poprowadź górną rękę w bok i otwórz klatkę.', 'Kolana zostaw złączone i wróć powoli.'],
  'roz-nawlekanie': ['Ustaw się w klęku podpartym.', 'Wsuń jedną rękę pod drugą, aż bark oprze się na macie.', 'Trzymaj biodra nad kolanami.'],
  'roz-piersiowy': ['Usiądź na krześle z niskim oparciem i spleć dłonie za głową.', 'Odchyl górne plecy nad oparciem.', 'Nie wyginaj dolnych pleców i wróć powoli.'],
  'roz-objecie': ['Obejmij się rękami i chwyć za łopatki.', 'Zaokrąglij górne plecy i odsuń łopatki od siebie.', 'Oddychaj w miejsce między łopatkami.'],
  'roz-najszersze': ['Uklęknij i oprzyj dłonie na podwyższeniu.', 'Cofnij biodra i opuść klatkę między ręce.', 'Trzymaj brzuch lekko napięty.'],
  'roz-cale': ['Połóż się na plecach i wyciągnij ręce za głowę.', 'Wydłuż całe ciało, od dłoni do stóp.', 'Rozluźnij się i powtórz.'],
  'roz-bark': ['Przenieś prostą rękę przed klatkę.', 'Dociśnij ją drugą ręką powyżej łokcia.', 'Trzymaj bark nisko.'],
  'roz-spiacy': ['Połóż się na boku, z dolnym łokciem zgiętym na wysokości barku.', 'Dociśnij delikatnie przedramię w stronę maty.', 'Zatrzymaj się przy lekkim napięciu i nie dociskaj przez ból.'],
  'roz-rotacja-zew': ['Stań w drzwiach, z łokciem zgiętym przy tułowiu.', 'Oprzyj dłoń o framugę.', 'Obróć tułów w przeciwną stronę, a łokieć trzymaj przy sobie.'],
  'roz-klatka': ['Stań w drzwiach i oprzyj przedramiona o framugę.', 'Zrób mały krok w przód.', 'Ściągnij łopatki i nie wyginaj dolnych pleców.'],
  'roz-biceps': ['Oprzyj dłoń o ścianę za sobą, na wysokości barku lub niżej.', 'Wyprostuj łokieć.', 'Obróć tułów w przeciwną stronę, aż poczujesz przód ramienia.'],
  'roz-triceps': ['Unieś rękę i zegnij łokieć za głową.', 'Drugą dłonią przyciągnij łokieć w stronę głowy.', 'Nie wyginaj pleców.'],
  'roz-nadgarstek-zg': ['Wyprostuj rękę przed sobą, dłonią w górę.', 'Drugą ręką odciągnij palce w dół i do siebie.', 'Trzymaj łokieć prosto.'],
  'roz-nadgarstek-pr': ['Wyprostuj rękę przed sobą, dłonią w dół.', 'Zegnij nadgarstek i dociśnij dłoń do siebie.', 'Trzymaj łokieć prosto.'],
  'krazenia-nadgarstkow': ['Zegnij łokcie i rozluźnij dłonie.', 'Zataczaj nadgarstkami powolne koła.', 'Po połowie powtórzeń zmień kierunek.'],
  'mob-lokcie': ['Zegnij łokcie przy tułowiu.', 'Prostuj je i obracaj dłonie w dół.', 'Zginaj je i obracaj dłonie w górę.'],
  'mob-kolana': ['Połóż się na plecach.', 'Przesuń piętę po macie w stronę pośladka.', 'Wyprostuj nogę powoli i zmień stronę.'],
  'krazenia-ramion': ['Stań prosto i rozluźnij barki.', 'Zataczaj ramionami coraz większe koła.', 'Po połowie powtórzeń zmień kierunek.'],
  'mob-barki': ['Oprzyj plecy i ręce o ścianę.', 'Przesuwaj ręce w górę i w dół.', 'Nie odrywaj dolnych pleców od ściany.'],
  'roz-szyja': ['Usiądź prosto i rozluźnij barki.', 'Pochyl głowę w bok, uchem w stronę barku.', 'Drugi bark trzymaj nisko i nie ciągnij głowy ręką.'],
  'roz-dzwigacz': ['Usiądź prosto i obróć głowę w stronę pachy.', 'Opuść brodę, aż poczujesz bok karku.', 'Drugi bark trzymaj nisko i nie dociskaj głowy mocno.'],
  'roz-szyja-przod': ['Połóż dłoń na obojczyku i przytrzymaj skórę.', 'Pochyl głowę w przeciwny bok i lekko unieś brodę.', 'Przerwij, jeśli kręci Ci się w głowie.'],
  'cofanie-brody': ['Usiądź prosto i patrz przed siebie.', 'Cofnij brodę poziomo, bez opuszczania głowy.', 'Zatrzymaj na 2 sekundy i rozluźnij.'],
  'roz-rotacja-szyi': ['Usiądź prosto i rozluźnij barki.', 'Obróć głowę powoli w jedną stronę.', 'Zatrzymaj na 2 sekundy i wróć.'],
  suitcase: ['Trzymaj jeden hantel wzdłuż tułowia.', 'Maszeruj powoli i nie przechylaj się w stronę ciężaru.', 'Po upływie czasu zmień rękę.']
};
const GEAR_TEXT = { h1: 'Hantle', h2: 'Hantle', g: 'Taśma', gm: 'Taśma', gp: 'Taśma', m: 'Masa ciała', d: 'Drążek' };
const PATTERN_GROUP = { przysiad: 'Nogi', wykrok: 'Nogi', zawias: 'Pośladki', most: 'Pośladki', biodro: 'Pośladki', pchaniePoziome: 'Klatka', pchaniePionowe: 'Barki', barkIzolacja: 'Barki', przyciaganiePoziome: 'Plecy', przyciaganiePionowe: 'Plecy', lopatki: 'Plecy', biceps: 'Ramiona', triceps: 'Ramiona', lydki: 'Nogi', kolano: 'Nogi', stopa: 'Nogi', przedramie: 'Ramiona', stabilizacja: 'Core', bokTulowia: 'Core', zgieciaBrzucha: 'Core', noszenie: 'Core', tetno: 'Kondycja', mobilnosc: 'Mobilność', rozciaganie: 'Rozciąganie' };
const splitList = s => (s ? s.split(',') : []);
const CATALOG = Object.fromEntries(CAT_ROWS.trim().split('\n').map(row => {
  const [id, name, gear, pattern, main, help, level, mode, flags, alt] = row.split('|'), [g0, extra = ''] = gear.split('+'), g = g0.replace('!', ''), known = LIBRARY.find(l => l[0] === name);
  return [id, { id, name, pattern, main: splitList(main), help: splitList(help), level: +level, gearCode: g, needs: extra, group: known ? known[1] : PATTERN_GROUP[pattern], gear: known ? known[2] : GEAR_TEXT[g], load: /^h/.test(g) ? 'per_item' : /^g/.test(g) ? 'band' : 'none', count: g === 'h2' ? 2 : 1, single: g0.endsWith('!'), side: mode[0] === 'S' ? 'per_side' : mode[0] === 'A' ? 'alternating_total' : 'together', type: mode[1] === 't' ? 'time' : mode[1] === 'k' ? 'steps' : 'reps', flags: splitList(flags), alt: alt ? alt.split(';') : [] }];
}));

// ---------- Własne ćwiczenia, zmiany i połączenia nazw ----------
// {custom: {id: ćwiczenie}, edits: {id: zmiany}, links: {nazwa: id}, apart: ['a|b']}
const cleanLib = x => ({ custom: object0(object0(x).custom), edits: object0(object0(x).edits), links: object0(object0(x).links), apart: array(object0(x).apart) });
function object0(v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }
let libData = cleanLib(store.get('hwt3-lib', {}));
const saveLib = () => store.set('hwt3-lib', libData);
const normName = s => String(s ?? '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[—–-]/g, ' ').replace(/[^a-z0-9/ ]/g, ' ').replace(/\s+/g, ' ').trim();
let libCache = null;
function library() {
  if (libCache && libCache.stamp === dataStamp && libCache.src === libData) return libCache;
  const items = {}, byName = {};
  Object.values(CATALOG).forEach(c => { items[c.id] = libData.edits[c.id] ? { ...c, ...libData.edits[c.id], edited: true } : c; });
  Object.values(libData.custom).forEach(c => { items[c.id] = { main: [], help: [], flags: [], alt: [], level: 2, pattern: 'stabilizacja', load: 'none', count: 1, side: 'together', type: 'reps', gear: 'Masa ciała', group: 'Własne', ...c, custom: true }; });
  // Nazwa polska z ekranu też prowadzi do tego samego ćwiczenia. Pierwszeństwo mają nazwy główne.
  Object.values(items).forEach(c => { byName[normName(c.name)] = c.id; });
  Object.values(items).forEach(c => [...c.alt, nm(c.name)].forEach(n => { byName[normName(n)] ??= c.id; }));
  Object.entries(libData.links).forEach(([n, id]) => { if (items[id]) byName[n] = id; });
  return (libCache = { stamp: dataStamp, src: libData, items, byName });
}
// Rozpoznanie: ręczne połączenie nazwy, potem zapisany identyfikator, potem nazwa. Nierozpoznane ćwiczenie dostaje własny, stały identyfikator z nazwy.
const looseId = name => `nazwa:${normName(name) || 'bez-nazwy'}`;
function libId(e) {
  if (!e) return ''; const L = library(), n = normName(e.name), link = libData.links[n];
  if (link && L.items[link]) return link; if (e.lib && L.items[e.lib] && !String(e.lib).startsWith('nazwa:')) return e.lib;
  return L.byName[n] || looseId(e.name);
}
function libOf(e) { return libById(typeof e === 'string' ? e : libId(e), typeof e === 'string' ? null : e); }
function libById(id, e) {
  const L = library(); if (L.items[id]) return L.items[id];
  // Nierozpoznane ćwiczenie: oryginalną nazwę bierzemy z wpisu, a nie z uproszczonego identyfikatora
  if (!e) e = [...logs, ...plans].flatMap(l => array(l.ex)).find(x => looseId(x.name) === id) || null;
  const band = e && (e.equipment === 'band' || /taśma|guma|band/i.test(e.gear || '')), hand = e && (e.equipment === 'dumbbells' || e.gear === 'Hantle');
  return { id, name: e ? e.name : String(id).replace(/^nazwa:/, ''), unknown: true, pattern: '', main: e && GROUPS[e.group] ? [GROUPS[e.group]] : [], help: [], level: 2, gear: (e && e.gear) || '', group: (e && e.group) || 'Własne', load: band ? 'band' : hand ? 'per_item' : 'none', count: 1, side: (e && e.sideMode) || 'together', type: (e && e.type) || 'reps', flags: [], alt: [] };
}
const libByName = name => libOf({ name });
const patternName = c => (PATTERNS[c.pattern] ? PATTERNS[c.pattern][0] : 'Nieokreślony');
const howOf = c => c.how || (EX[BY_NAME[c.name]] && EX[BY_NAME[c.name]].how) || HOW2[c.id] || (PATTERNS[c.pattern] || ['', ['Ustaw ciało stabilnie i wykonuj ruch bez szarpania.', 'Utrzymuj kontrolę oraz swobodny oddech.']])[1];
const errorsOf = c => c.errors || (PATTERNS[c.pattern] || [])[2] || [];
const LEVEL_TEXT = { 1: 'łatwe', 2: 'średnie', 3: 'trudne' };

// ---------- Sposób wykonania ----------
// Wpis w dzienniku ma pierwszeństwo. Bibliotekę pytamy tylko o to, czego we wpisie brakuje.
function cfgOf(e) {
  const c = libOf(e), band = e.equipment === 'band' || (!e.equipment && c.load === 'band'), type = e.type || c.type || 'reps';
  const mode = band ? 'band' : e.loadMode === 'total' ? 'total' : e.loadMode === 'per_item' ? 'per_item' : e.loadMode === 'none' && !array(e.sets).some(s => +s.kg > 0) ? 'none' : array(e.sets).some(s => +s.kg > 0) ? 'per_item' : c.load === 'band' ? 'none' : c.load;
  // Wersja klasyczna wpisywała dwa hantle także przy ruchach jedną ręką. Wpisu nie zmieniamy, ale liczymy jeden hantel.
  const raw = +e.implementCount || c.count || 1, count = mode === 'per_item' ? (c.single ? 1 : raw) : 1;
  return { mode, count, side: e.sideMode || c.side || 'together', type, fixed: mode === 'per_item' && c.single && raw > 1 };
}
const setDone = s => !!s && (s.done === true || (s.done === undefined && (+s.reps > 0 || +s.seconds > 0 || +s.steps > 0)));
const isWork = s => setDone(s) && !s.warmup;
const loadKg = (e, s) => (cfgOf(e).mode === 'band' ? 0 : +s.kg || 0);
const bandOf = e => e.band || (array(e.sets).some(s => +s.kg > 0) ? `poziom ${pl(Math.max(...e.sets.map(s => +s.kg || 0)))}` : 'opór nieopisany');
const KIND = { per_item: 'hantle', total: 'ciężar łączny', band: 'guma', none: 'masa ciała' };
// Identyfikator wariantu wykonania. Dwa wyniki są porównywalne tylko wtedy, gdy jest taki sam.
function variantOf(e) {
  const c = cfgOf(e), loaded = c.mode === 'per_item' || c.mode === 'total' ? array(e.sets).some(s => isWork(s) && +s.kg > 0) || !array(e.sets).some(isWork) : true;
  const load = c.mode === 'band' ? `guma:${bandOf(e)}` : !loaded || c.mode === 'none' ? 'masa' : c.mode === 'total' ? 'lacznie' : `hantle${c.count}`;
  return [load, c.side, c.type, e.tempo ? 'wolno' : ''].filter(Boolean).join('|');
}
function variantText(v) {
  const [load, side, type, slow] = String(v).split('|'), out = [load.startsWith('guma:') ? `guma: ${load.slice(5)}` : load === 'masa' ? 'bez ciężaru' : load === 'lacznie' ? 'ciężar łączny' : load === 'hantle2' ? 'dwa hantle' : 'jeden hantel', side === 'per_side' ? 'na stronę' : side === 'alternating_total' ? 'strony łącznie' : ''];
  if (type === 'time') out.push('na czas'); if (type === 'steps') out.push('w krokach'); if (slow) out.push('wolne opuszczanie'); return out.filter(Boolean).join(', ');
}

// ---------- Sprzęt i ograniczenia ----------
const GEAR_LIST = [['hantle', 'Hantle'], ['guma', 'Gumy oporowe'], ['mini', 'Mini band'], ['mocowanie', 'Mocowanie gumy (drzwi, hak)'], ['krzeslo', 'Krzesło lub stopień'], ['drazek', 'Drążek']];
const ownGear = () => ({ hantle: true, guma: true, mini: true, mocowanie: true, krzeslo: true, drazek: false, ...object0(settings.gear) });
function gearOk(c, gear = ownGear()) {
  if (c.custom || c.unknown) return c.load === 'per_item' ? gear.hantle : c.load === 'band' ? gear.guma || gear.mini : true;
  const g = c.gearCode; return !((/^h/.test(g) && !gear.hantle) || (g === 'g' && !gear.guma) || (g === 'gm' && !gear.mini && !gear.guma) || (g === 'gp' && !(gear.guma && gear.mocowanie)) || (g === 'd' && !gear.drazek) || (/k/.test(c.needs || '') && !gear.krzeslo));
}
const LIMITS = [['K', 'Bez klęczenia'], ['N', 'Bez podporu na dłoniach'], ['G', 'Bez ruchów nad głową'], ['J', 'Bez skoków'], ['L', 'Bez leżenia'], ['B', 'Bez ćwiczeń równoważnych'], ['P', 'Bez głębokiego zginania kolan']];
const avoided = () => array(settings.avoid), limitsOn = () => array(settings.limits);
const favorites = () => array(store.get('hwt-favorites', [])).map(n => libId({ name: typeof n === 'string' ? n : object0(n).name }));

// ---------- Zamienniki ----------
// Podobny cel: ten sam wzorzec ruchu i wspólny mięsień główny. Reszta to inny ruch na tę samą partię.
function substitutes(id, { gear = ownGear(), limits = limitsOn(), skip = [] } = {}) {
  const c = libById(id), fav = favorites(), done = historyMap(), share = x => x.main.filter(m => c.main.includes(m)).length;
  const list = Object.values(library().items).filter(x => x.id !== id && !skip.includes(x.id) && !avoided().includes(x.id) && gearOk(x, gear) && !x.flags.some(f => limits.includes(f)) && (c.main.length ? share(x) : x.pattern === c.pattern));
  const score = x => (x.pattern === c.pattern ? 6 : 0) + share(x) * 2 - Math.abs(x.level - c.level) * 1.5 + (x.side === c.side ? 1 : 0) + (x.type === c.type ? 1 : 0) + (x.gear === c.gear ? 0.5 : 0) + (done[x.id] ? 1.5 : 0) + (fav.includes(x.id) ? 2 : 0);
  const sorted = list.map(x => ({ x, s: score(x) })).sort((a, b) => b.s - a.s || (a.x.name < b.x.name ? -1 : 1)).map(o => o.x);
  return { similar: sorted.filter(x => x.pattern === c.pattern).slice(0, 6), other: sorted.filter(x => x.pattern !== c.pattern).slice(0, 5) };
}
