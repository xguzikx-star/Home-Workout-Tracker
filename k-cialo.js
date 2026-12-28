'use strict';
/* Miniatura sylwetki: obrazy wyrenderowane z modelu 3D (sylwetka.webp, 13 pól jedno pod drugim: całe ciało i 12 partii).
   Każde pole pokazuje przód i tył. Kolor partii pochodzi z CSS, a kształt z maski, dlatego wystarcza jeden plik.
   Model: Z-Anatomy i BodyParts3D, CC BY-SA 4.0, ze zmienionymi proporcjami (LICENCJA-RYSUNKI.md). */
const BODY_ROWS = ['', 'uda', 'posladki', 'tyl', 'lydki', 'plecy', 'klatka', 'barki', 'biceps', 'triceps', 'przedramiona', 'brzuch', 'skosy'];
// Natężenie pracy: od braku do najwięcej
const HEAT = ['#3a2c35', '#2f5f5e', '#4a8a86', '#67b3a7', '#86dcca'];
// colors: { partia: kolor }
const bodySvg = (colors, label, cls = '') => `<span class="body ${cls}" role="img" aria-label="${label}"><i></i>${Object.entries(colors).filter(([m, c]) => BODY_ROWS.includes(m) && c !== HEAT[0]).map(([m, c]) => `<i style="--n:${BODY_ROWS.indexOf(m)};--c:${c}"></i>`).join('')}</span>`;
