'use strict';
/* Miniatura sylwetki: obrazy wyrenderowane z modelu 3D (sylwetka.webp, 13 pól jedno pod drugim: całe ciało i 12 partii).
   Każde pole pokazuje przód i tył. Kolor partii pochodzi z CSS, a kształt z maski, dlatego wystarcza jeden plik.
   Model: Z-Anatomy i BodyParts3D, CC BY-SA 4.0, ze zmienionymi proporcjami (LICENCJA-RYSUNKI.md). */
const BODY_ROWS = ['', 'uda', 'posladki', 'tyl', 'lydki', 'plecy', 'klatka', 'barki', 'biceps', 'triceps', 'przedramiona', 'brzuch', 'skosy'];
// Natężenie pracy: cztery poziomy: 0, mało, średnio, dużo
// Zestaw wybrany przez użytkowniczkę: koral, ciemny morski, jasna mięta
const HEAT = ['#553840', '#ea7a80', '#1f6a80', '#b4fbe2'];
const heatLevel = (x, max) => (x ? Math.max(1, Math.min(3, Math.ceil(x / max * 3))) : 0);
// Opis ćwiczenia: praca główna i pomocnicza
const WORK_COLORS = { main: '#86dcca', help: '#5f78d8' };
// colors: { partia: kolor }
const bodySvg = (colors, label, cls = '') => `<span class="body ${cls}" role="img" aria-label="${label}"><i></i>${Object.entries(colors).filter(([m, c]) => BODY_ROWS.includes(m) && c !== HEAT[0]).map(([m, c]) => `<i style="--n:${BODY_ROWS.indexOf(m)};--c:${c}"></i>`).join('')}</span>`;
