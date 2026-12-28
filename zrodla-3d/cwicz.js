import {pose} from './ruch.js';
const HANG={u:[.12,-1,.02],f:[.06,-1,.13],pr:70,g:.25},ST={arm:HANG,leg:{on:[.085,-.036],yaw:8}};
const st=o=>pose(ST,o);
// leżenie na plecach: głowa w stronę -z, brzuch w górę
const SU={pel:[0,.125,0],rot:[-90,0,0],arm:{u:[.45,-1,-.12],f:[.25,-1,-.05],pr:150,g:.1},leg:{on:[.09,.42],yaw:4,k:[.05,1,.1]}},su=o=>pose(SU,o);
const FLAT={fr:'w',t:[.07,-.03,1],s:[.05,-.03,1],k:[.1,1,0],pf:25};
// podpór: ciało w linii od palców stóp do barków; h to wysokość barków
const plank=(h,ankY,back,o={})=>{const a=Math.asin((h-ankY)/1.31)/Math.PI*180,c=Math.cos(a*Math.PI/180),sn=Math.sin(a*Math.PI/180),za=-.745;return pose({pel:[0,ankY+.79*sn,za+.79*c],rot:[90-a,0,0],hd:[-12,0,0],leg:{on:[.075,za-.134],pitch:78,yaw:0,k:[0,-1,.2]}},o)};
const shZ=(h,ankY)=>{const a=Math.asin((h-ankY)/1.31);return -.745+1.31*Math.cos(a)};
const DL={palm:[0,-1,0],fin:[.05,0,1]};
const QU={pel:[0,.475,-.02],rot:[80,0,0],hd:[-18,0,0],arm:{fr:'w',h:[.16,.04,.5],...DL,e:[.5,.1,-1]},leg:{t:[.05,-1,.02],s:[.02,-.12,-1],k:[0,0,1],pf:70}},qu=o=>pose(QU,o);
const SEAT={pel:[0,.52,0],leg:{on:[.11,.36],yaw:6,k:[.1,1,1]},arm:HANG},se=o=>pose(SEAT,o);
const CH=[0,0,-.03,.42,.42,.42];
const HL=(z=.41)=>({on:[.1,z],k:[.08,1,.25]});
const BENT={pel:[0,.8,-.17],rot:[62,0,0],lum:[4,0,0],hd:[-25,0,0],leg:{on:[.1,-.036],k:[.1,0,1]}};
const FS=(x,z)=>({on:[x,z],yaw:4});
// v: kąt kamery, s: sprzęt, t: czas ruchu w jedną stronę, f: kolejne pozy
export const RUCH={
goblet:{v:-.75,s:{dbC:1},t:1.5,f:(()=>{const a={h:[.035,1.235,.2],e:[.45,-1,.05],fin:[-.35,.9,.25],palm:[-.9,-.3,.1],g:.45};return [st({arm:a,leg:{on:[.14,-.036],yaw:20,k:[.38,0,1]}}),st({pel:[0,.4,-.2],rot:[30,0,0],lum:[4,0,0],hd:[-16,0,0],arm:a,leg:{on:[.14,-.036],yaw:20,k:[.62,.1,1]}})]})()},
sumo:{v:-.4,s:{dbV:1},t:1.5,f:(()=>{const a={h:[.03,.0,0],fr:'w',e:[.6,0,-1],fin:[0,-1,.1],palm:[-1,0,0],g:.6};return [st({arm:{...a,h:[.035,.79,.12]},leg:{on:[.3,-.036],yaw:38,k:[.8,0,1]}}),st({pel:[0,.5,-.1],rot:[24,0,0],hd:[-12,0,0],arm:{...a,h:[.035,.42,.16]},leg:{on:[.3,-.036],yaw:38,k:[1,.1,.9]}})]})()},
bulgar:{v:-1.35,s:{db:2,box:[0,0,-.74,.6,.4,.36]},t:1.4,f:(()=>{const L={legL:{on:[.09,.2],yaw:2},legR:{a:[.09,.47,-.66],k:[.05,-1,.6],pf:55},arm:{fr:'w',u:[.14,-1,0],f:[.05,-1,.05],pr:90,g:1}};return [pose({},{...L,pel:[0,.83,-.05],rot:[6,0,0]}),pose({},{...L,pel:[0,.53,-.12],rot:[17,0,0],hd:[-8,0,0]})]})()},
'wykrok-tyl':{v:-1.3,s:{db:2},t:1.4,f:(()=>{const a={fr:'w',u:[.14,-1,0],f:[.05,-1,.05],pr:90,g:1};return [st({arm:a,legR:{on:[.085,-.036],pitch:0,yaw:4}}),pose({},{arm:a,pel:[0,.5,-.26],rot:[7,0,0],legL:{on:[.085,-.036],yaw:4},legR:{on:[.09,-.78],pitch:62,yaw:0,k:[0,-1,.35]}})]})()},
rdl:{v:-1.4,s:{db:2},t:1.6,f:[st({arm:{fr:'w',u:[.1,-1,.06],f:[.02,-1,.16],pr:150,g:1},leg:{on:[.095,-.036]}}),pose({},{pel:[0,.82,-.2],rot:[78,0,0],hd:[-22,0,0],arm:{fr:'w',u:[.05,-1,-.06],f:[.02,-1,-.02],pr:150,g:1},leg:{on:[.095,-.036],k:[.08,0,1]}})]},
most:{v:-1.45,s:{mat:1},t:1.2,f:[su({leg:HL()}),su({pel:[0,.35,.03],rot:[-116,0,0],hd:[22,0,0],leg:HL()})]},
'hip-thrust':{v:-1.45,s:{box:[0,0,-.55,1,.36,.4],dbH:1},t:1.3,f:(()=>{const a={fr:'w',u:[.5,-.5,.7],f:[-.5,.1,1],pr:120,g:.6};return [pose({},{pel:[0,.17,-.02],rot:[-48,0,0],hd:[20,0,0],arm:{fr:'w',h:[.13,.29,.1],e:[1,-.3,-.4],pr:140,g:.7},leg:{on:[.11,.5],k:[.1,1,.3]}}),pose({},{pel:[0,.4,.05],rot:[-88,0,0],hd:[32,0,0],arm:{fr:'w',h:[.13,.53,.1],e:[1,-.3,-.4],pr:140,g:.7},leg:{on:[.11,.5],k:[.1,1,.3]}})]})()},
clamshell:{v:0,s:{mat:1,mb:'k'},side:1,t:1.2,f:(()=>{const b={pel:[0,.14,0],rot:[0,86,0],hd:[0,-20,0]};const L={fr:'w'};const arms={armL:{fr:'w',u:[.55,-.1,.5],f:[-.4,.4,.5],pr:90,g:.2},armR:{fr:'w',u:[0,-.3,1],f:[0,-.4,1],pr:90,g:.2}};return [pose(b,{...arms,legL:{fr:'w',t:[-.7,-.02,.72],s:[-.75,-.03,-.66],k:[-.3,0,1],pf:15},legR:{fr:'w',a:[.575,.23,.05],k:[0,.02,1],pf:15}}),pose(b,{...arms,legL:{fr:'w',t:[-.7,-.02,.72],s:[-.75,-.03,-.66],k:[-.3,0,1],pf:15},legR:{fr:'w',a:[.575,.23,.05],k:[0,1,.75],pf:15}})]})()},
'odwodzenie-stojac':{v:0,s:{mb:'a'},t:1.2,f:[st({armL:{u:[.5,-1,.1],f:[-.5,-.3,.5]},armR:{u:[.5,-1,.1],f:[-.5,-.3,.5]},legR:{t:[.02,-1,0],s:[.02,-1,0],pf:0}}),st({pel:[.02,.86,-.006],rot:[0,3,0],armL:{u:[.5,-1,.1],f:[-.5,-.3,.5]},armR:{u:[.5,-1,.1],f:[-.5,-.3,.5]},legR:{t:[.62,-1,-.03],s:[.62,-1,-.03],pf:0}})]},
'wioslo-hantle':{v:-1.25,s:{db:2},t:1.2,f:[pose(BENT,{arm:{fr:'w',u:[.12,-1,.05],f:[.03,-1,.05],pr:100,g:1}}),pose(BENT,{arm:{fr:'w',u:[.3,.22,-1],f:[.02,-1,.18],pr:90,g:1,gir:[0,-10]}})]},
'wioslo-jednoracz':{v:-1.15,s:{db:'r',box:[.2,0,.36,.36,.42,.5]},t:1.2,f:(()=>{const b={...BENT,pel:[0,.79,-.2],rot:[68,0,0],legL:{on:[.12,.0]},legR:{on:[.13,-.2]},armL:{fr:'w',h:[.2,.47,.3],e:[.6,0,-1],...DL}};return [pose(b,{armR:{fr:'w',u:[.06,-1,.05],f:[.02,-1,.05],pr:90,g:1}}),pose(b,{tho:[0,0,-5],armR:{fr:'w',u:[.22,.25,-1],f:[.0,-1,.15],pr:90,g:1,gir:[0,-10]}})]})()},
'sciaganie-gumy':{v:-.7,s:{mat:1,band:[['l',[.12,1.9,.45]],['r',[-.12,1.9,.45]]]},t:1.3,f:(()=>{const b={pel:[0,.475,0],rot:[4,0,0],leg:{t:[.05,-1,.03],s:[.02,-.1,-1],k:[0,0,1],pf:75}};return [pose(b,{arm:{u:[.25,1,.32],f:[-.05,1,.22],pr:160,g:1,e:[.7,0,.6]}}),pose(b,{arm:{u:[.5,-1,.06],f:[-.02,.96,.45],pr:160,g:1,e:[.7,-.2,-.6],gir:[-8,-6]}})]})()},
'face-pull':{v:-.75,s:{band:[['l',[0,1.42,1.25]],['r',[0,1.42,1.25]]]},t:1.2,f:[st({arm:{u:[.1,-.02,1],f:[-.12,.02,1],pr:150,g:1,e:[1,-.1,0]},legL:{on:[.09,.08]},legR:{on:[.09,-.2]}}),st({arm:{u:[1,.05,-.12],f:[-.22,.42,.9],pr:110,g:1,e:[1,0,-.3],gir:[0,-10]},legL:{on:[.09,.08]},legR:{on:[.09,-.2]}})]},
'pull-apart':{v:-.45,s:{band:[['l','r']]},t:1.2,f:[st({arm:{u:[.16,-.12,1],f:[.02,0,1],pr:170,g:1,e:[1,-.4,0]}}),st({arm:{u:[1,-.12,.12],f:[1,0,.22],pr:170,g:1,e:[.1,-.4,-1],gir:[0,-12]}})]},
'reverse-fly':{v:-.6,s:{db:2},t:1.3,f:[pose(BENT,{arm:{fr:'w',u:[.1,-1,.05],f:[-.02,-1,.12],pr:90,g:1}}),pose(BENT,{arm:{fr:'w',u:[1,-.02,.18],f:[1,-.16,.24],pr:90,g:1,gir:[0,-10]}})]},
superman:{v:-1.35,s:{mat:1},t:1.2,f:(()=>{const b={pel:[0,.115,0],rot:[90,0,0]},l=(y)=>({fr:'w',t:[.08,y,-1],s:[.06,y,-1],k:[0,-1,0],pf:60});return [pose(b,{hd:[-12,0,0],arm:{fr:'w',u:[.2,.0,1],f:[.1,-.03,1],pr:175,e:[1,.2,0]},leg:l(0)}),pose(b,{lum:[-11,0,0],tho:[-11,0,0],hd:[-8,0,0],arm:{fr:'w',u:[.2,.25,1],f:[.1,.22,1],pr:175,e:[1,.2,0]},leg:l(.24)})]})()},
pompki:{v:-1.1,s:{mat:1},t:1.3,f:(()=>{const z=shZ(.56,.135),a={fr:'w',h:[.24,.045,z-.02],...DL,e:[.75,.25,-1]};return [plank(.56,.135,0,{arm:a}),plank(.21,.135,0,{arm:{...a,gir:[0,-8]}})]})()},
'pompki-kolana':{v:-1.1,s:{mat:1},t:1.3,f:(()=>{const mk=(sh)=>{const a=Math.asin((sh-.07)/.94),c=Math.cos(a),s=Math.sin(a);return {pel:[0,.07+.42*s,-.42+.42*c],rot:[90-a*57.3,0,0],hd:[-12,0,0],leg:{fr:'w',t:[.05,-s,-c],s:[-.02,.42,-1],k:[0,-1,0],pf:55},arm:{fr:'w',h:[.24,.045,.42],...DL,e:[.75,.25,-1]}}};return [pose(mk(.56)),pose(mk(.21))]})()},
'wyciskanie-podloga':{v:-1.1,s:{db:2,mat:1},t:1.3,f:(()=>{const l=HL();return [su({leg:l,arm:{fr:'w',u:[.82,-.12,.52],f:[-.02,1,0],pr:170,g:1,e:[1,-.4,.4]}}),su({leg:l,arm:{fr:'w',u:[.13,1,.08],f:[-.08,1,-.02],pr:170,g:1,e:[1,0,.4]}})]})()},
ohp:{v:-.5,s:{db:2},t:1.3,f:[st({arm:{u:[.62,-.75,.3],f:[.02,1,-.04],pr:165,g:1,e:[.6,-1,-.1]}}),st({arm:{u:[.2,1,.06],f:[-.12,1,.02],pr:165,g:1,e:[1,0,.2]}})]},
'unoszenie-bok':{v:-.3,s:{db:2},t:1.3,f:[st({arm:{u:[.14,-1,.04],f:[.06,-1,.12],pr:90,g:1}}),st({arm:{u:[1,-.03,.18],f:[1,-.06,.32],pr:165,g:1,e:[.1,-.5,-1]}})]},
'unoszenie-przod':{v:-1.1,s:{db:2},t:1.3,f:[st({arm:{u:[.1,-1,.06],f:[.02,-1,.16],pr:150,g:1}}),st({arm:{u:[.08,-.03,1],f:[-.02,0,1],pr:165,g:1,e:[1,-.6,0]}})]},
biceps:{v:-.75,s:{db:2},t:1.2,f:[st({arm:{u:[.1,-1,0],f:[.1,-1,.12],pr:8,g:1}}),st({arm:{u:[.1,-1,.1],f:[.02,.82,.62],pr:0,g:1}})]},
hammer:{v:-.75,s:{db:2},t:1.2,f:[st({arm:{u:[.1,-1,0],f:[.06,-1,.12],pr:88,g:1}}),st({arm:{u:[.1,-1,.1],f:[-.02,.82,.62],pr:88,g:1}})]},
'triceps-glowa':{v:-1.1,s:{dbC:1},t:1.3,f:(()=>{const x={pr:90,g:.7,e:[.35,1,.5]};return [st({arm:{...x,u:[.12,1,.12],f:[-.38,-.72,-.62]}}),st({arm:{...x,u:[.12,1,.1],f:[-.46,1,-.06]}})]})()},
'kickback-triceps':{v:-1.25,s:{db:2},t:1.2,f:[pose(BENT,{arm:{fr:'w',u:[.16,-.02,-1],f:[.02,-1,.12],pr:90,g:1}}),pose(BENT,{arm:{fr:'w',u:[.16,-.02,-1],f:[.08,-.03,-1],pr:90,g:1,e:[0,1,0]}})]},
wspiecia:{v:-1.3,s:{},t:1,f:[st({leg:{on:[.085,-.036],pitch:0,yaw:5}}),st({pel:[0,.945,.05],leg:{on:[.085,-.036],pitch:42,yaw:5}})]},
'palce-sciana':{v:-1.3,s:{wall:-.2},t:1,f:[pose({arm:HANG},{pel:[0,.845,-.06],rot:[-4,0,0],leg:{on:[.09,.13],pitch:0}}),pose({arm:HANG},{pel:[0,.845,-.06],rot:[-4,0,0],leg:{a:[.09,.078,.13],k:[.1,0,1],pf:-26}})]},
plank:{v:-1.2,s:{mat:1},hold:1,t:1.8,f:(()=>{const z=shZ(.335,.135),a={fr:'w',u:[.05,-1,-.03],f:[-.12,.05,1],pr:165,g:.05,e:[.1,-1,-.1]};return [plank(.335,.135,0,{arm:a}),plank(.345,.135,0,{arm:a})]})()},
'side-plank':{v:0,s:{mat:1},hold:1,t:1.8,f:(()=>{const mk=(y)=>pose({pel:[0,y,0],rot:[0,72,0],hd:[0,-8,0]},{armL:{fr:'w',u:[.02,-1,.03],f:[-.1,.05,1],pr:170,g:.05,e:[0,-1,0]},armR:{fr:'w',u:[.15,-1,.2],f:[-.6,-.6,.2],pr:90,g:.2},leg:{fr:'w',t:[0,0,0],s:[0,0,0]},legL:{fr:'w',t:[-1,-.27,.02],s:[-1,-.27,-.02],k:[0,0,1],pf:10},legR:{fr:'w',t:[1,-.33,.02],s:[1,-.4,-.02],k:[0,0,1],pf:10}});return [mk(.33),mk(.342)]})()},
'dead-bug':{v:-1.2,s:{mat:1},t:1.3,f:(()=>{const up={fr:'w',u:[.08,1,.02],f:[0,1,0],pr:90,e:[1,0,.3]},lo={fr:'w',u:[.12,.2,-1],f:[.05,.16,-1],pr:90,e:[1,0,.3]},k={fr:'w',t:[.08,1,.08],s:[.04,.02,1],k:[0,1,0],pf:5},s={fr:'w',t:[.08,.2,1],s:[.05,.16,1],k:[0,1,0],pf:15};const n=su({arm:up,leg:k});return [n,su({armL:up,armR:lo,legL:s,legR:k}),n,su({armL:lo,armR:up,legL:k,legR:s})]})()},
'bird-dog':{v:-1.2,s:{mat:1},t:1.3,f:(()=>{const n=qu({}),a={nowe:1,fr:'w',u:[.12,.1,1],f:[.03,.12,1],pr:90,e:[1,-.3,0]},l={t:[.04,.06,-1],s:[.03,.05,-1],k:[0,-1,0],pf:25};return [n,qu({armR:a,legL:l}),n,qu({armL:a,legR:l})]})()},
'russian-twist':{v:-.55,s:{mat:1,dbC:1},t:1,f:(()=>{const b={pel:[0,.12,0],rot:[-38,0,0],leg:{on:[.09,.5],pitch:-14,k:[.08,1,.2]}},m=t=>pose(b,{lum:[10,0,t*8],tho:[8,0,t*30],arm:{h:[.045,1.13,.3],e:[1,-.6,0],fin:[-.5,.1,.85],palm:[-.8,0,-.4],g:.5}});return [m(0),m(1),m(0),m(-1)]})()},
pallof:{v:-.6,s:{band:[['l',[1.3,1.18,.1]]]},t:1.2,f:[st({arm:{h:[.03,1.18,.17],e:[1,-.5,-.2],fin:[-.5,.5,.7],palm:[-1,0,-.2],g:.7},leg:{on:[.15,-.036],k:[.1,0,1]},pel:[0,.845,-.02]}),st({arm:{h:[.03,1.2,.5],e:[1,-.5,-.2],fin:[-.5,.5,.7],palm:[-1,0,-.2],g:.7},leg:{on:[.15,-.036],k:[.1,0,1]},pel:[0,.845,-.02]})]},
rewersy:{v:-1.35,s:{mat:1},t:1.2,f:[su({leg:{fr:'w',t:[.07,1,.1],s:[.03,.1,1],k:[0,1,0],pf:15}}),su({pel:[0,.2,-.03],rot:[-128,0,0],lum:[24,0,0],tho:[14,0,0],hd:[2,0,0],leg:{fr:'w',t:[.07,.62,-.8],s:[.03,.75,.6],k:[0,1,0],pf:15}})]},
// --- rozciąganie
'koci-grzbiet':{r:1,v:-1.35,s:{mat:1},t:1.8,f:[qu({rot:[76,0,0],lum:[-10,0,0],tho:[-10,0,0],hd:[-34,0,0]}),qu({rot:[58,0,0],pel:[0,.475,.0],lum:[24,0,0],tho:[24,0,0],hd:[34,0,0]})]},
dziecko:{r:1,hold:1,v:-1.25,s:{mat:1},t:2.2,f:(()=>{const mk=(y,r)=>pose({pel:[0,y,-.1],rot:[r,0,0],lum:[14,0,0],tho:[12,0,0],hd:[10,0,0],leg:{fr:'w',t:[.2,-.32,.9],s:[-.1,-.1,-1],k:[0,-.4,1],pf:80},arm:{fr:'w',u:[.22,-.1,1],f:[.08,-.2,1],pr:175,e:[1,.2,0]}});return [mk(.245,76),mk(.23,80)]})()},
pies:{r:1,hold:1,v:-1.35,s:{mat:1},t:2,f:(()=>{const mk=p=>pose({pel:[0,.83,-.05],rot:[128,0,0],hd:[8,0,0],lum:[-3,0,0],leg:{on:[.09,-.42],pitch:p,yaw:0,k:[0,-.3,1]},arm:{fr:'w',h:[.17,.045,.62],...DL,e:[1,.3,-.4]}});return [mk(20),mk(4)]})()},
'roz-przod-uda':{r:1,hold:1,v:-1.35,s:{},t:2,f:(()=>{const mk=z=>st({rot:[2,0,0],legR:{t:[.03,-1,z],s:[.03,.97,-.42],k:[0,-.2,1],pf:40},armR:{fr:'w',u:[.2,-1,-.42],f:[-.1,-1,-.32],pr:80,g:.7},armL:{fr:'w',u:[.8,-.35,.4],f:[.3,.1,1],pr:170,g:.1}});return [mk(.12),mk(-.05)]})()},
'roz-zginacz':{r:1,hold:1,v:-1.35,s:{mat:1},t:2.2,f:(()=>{const mk=(z,t)=>pose({pel:[0,.46,z],rot:[0,0,0],arm:{u:[.5,-1,-.25],f:[-.55,-.45,.7],pr:120,g:.2},legL:{on:[.1,.42],k:[.05,1,1]},legR:{fr:'w',t:[.03,-1,t],s:[.0,-.13,-1],k:[0,0,1],pf:70}});return [mk(0,-.05),mk(.13,-.36)]})()},
'roz-tyl-siad':{r:1,hold:1,v:-1.3,s:{mat:1},t:2.2,f:(()=>{const mk=(r,h)=>pose({pel:[0,.12,0],rot:[r,0,0],lum:[8,0,0],tho:[6,0,0],leg:{fr:'w',t:[.07,-.02,1],s:[.05,-.06,1],k:[.05,1,0],pf:-4},arm:{fr:'w',h:h,e:[1,-.2,-.3],palm:[0,-1,0],fin:[0,-.1,1]}});return [mk(8,[.13,.27,.45]),mk(44,[.12,.22,.72])]})()},
'roz-klatka':{r:1,hold:1,v:-.6,s:{door:.16},t:2.2,f:(()=>{const mk=(z,u)=>pose({pel:[0,.86,z],rot:[2,0,0],arm:{u:u,f:[.1,1,.02],palm:[0,0,1],fin:[0,1,0],e:[1,-.2,-.5],gir:[0,-8]},legL:{on:[.09,.2]},legR:{on:[.09,-.22]}});return [mk(-.02,[1,.02,.25]),mk(.07,[1,.02,-.18])]})()},
kobra:{r:1,hold:1,v:-1.3,s:{mat:1},t:2,f:(()=>{const mk=(l,t)=>pose({pel:[0,.115,0],rot:[88,0,0],lum:[-l,0,0],tho:[-t,0,0],hd:[-14,0,0],arm:{fr:'w',h:[.2,.045,.42],...DL,e:[.3,.2,-1]},leg:{fr:'w',t:[.07,-.02,-1],s:[.05,0,-1],k:[0,-1,0],pf:65}});return [mk(8,6),mk(32,24)]})()},
golab:{r:1,hold:1,v:-.8,s:{mat:1},t:2.2,f:(()=>{const mk=(r,h)=>pose({pel:[0,.165,-.05],rot:[r,0,0],lum:[4,0,0],arm:{fr:'w',h:h,palm:[0,-1,0],fin:[.1,0,1],e:[.8,0,-1]},legL:{fr:'w',t:[.45,-.12,.9],s:[-1,-.06,.12],k:[1,0,.4],pf:20},legR:{fr:'w',t:[.05,-.14,-1],s:[.03,-.03,-1],k:[0,-1,0],pf:65}});return [mk(16,[.22,.045,.34]),mk(48,[.2,.045,.62])]})()},
'sklon-bok':{r:1,hold:1,v:0,s:{},t:2.2,f:(()=>{const mk=(a)=>st({rot:[0,a*.12,0],lum:[0,a*.45,0],tho:[0,a*.6,0],hd:[0,a*.2,0],armR:{u:[.3,1,.05],f:[-.35,1,.05],pr:120,e:[1,0,0],g:.1},armL:{u:[.45,-1,.05],f:[-.4,-.6,.3],pr:90},leg:{on:[.15,-.036]},pel:[0,.85,-.006]});return [mk(6),mk(34)]})()},
'roz-figura4':{r:1,hold:1,v:-.9,s:{mat:1},t:2.2,f:(()=>{const mk=(t,s)=>su({legL:{fr:'w',t:t,s:s,k:[0,1,-.2],pf:5},legR:{fr:'w',t:[.75,t[1]*.72,t[2]*.7+.12],s:[-1,.3,-.1],k:[1,.4,0],pf:0},armL:{fr:'w',h:[.08,.42,.02],e:[1,.1,-.2],pr:120,g:.5},armR:{fr:'w',h:[.12,.42,.02],e:[1,.1,-.2],pr:120,g:.5},hd:[4,0,0]});return [mk([.07,1,.25],[.03,-.1,1]),mk([.07,1,-.12],[.03,.2,1])]})()}
};

// ten sam ruch, inny sprzęt lub ułożenie rąk
const W=(id,z,o={},a=null)=>{const m=RUCH[z];RUCH[id]={...m,...o,f:a?m.f.map((p,i)=>({...p,...a(p,i)})):m.f}};
const both=a=>({'arm.l':a,'arm.r':a}),PRZ={fr:'w',u:[.12,-.1,1],f:[-.08,.05,1],pr:170,g:.1,e:[1,-.5,0]};
W('przysiad-hantel','goblet');
const sq=(p,i)=>both(i?PRZ:HANG);
W('przysiad-masa','goblet',{s:{}},sq);W('przysiad-miniband','goblet',{s:{mb:'k'}},sq);
W('przysiad-krzeslo','goblet',{s:{box:[0,0,-.5,.44,.36,.42]}},(p,i)=>({...sq(p,i),...(i?{pel:[0,.485,-.36],rot:[34,0,0]}:{pel:[0,.862,-.03]})}));
W('zakrok','wykrok-tyl',{s:{}},()=>both({u:[.5,-1,.1],f:[-.5,-.3,.5],pr:90,g:.1}));
W('most-tasma','most',{s:{mat:1,mb:'k'}});W('most-miniband','most',{s:{mat:1,mb:'k'}});
W('wyciskanie-lezac','wyciskanie-podloga');W('ohp-stojac','ohp');
W('wspiecia-hantle','wspiecia',{s:{db:2}},()=>both({u:[.14,-1,.02],f:[.05,-1,.1],pr:90,g:1}));
W('pull-apart-guma','pull-apart');W('pull-apart-otwarta','pull-apart');W('face-pull-guma','face-pull');W('odwodzenie-opad','reverse-fly');W('wioslo-podparcie','wioslo-jednoracz');W('pallof-guma','pallof');
W('kickback-triceps-2','kickback-triceps');W('kickback-triceps','kickback-triceps-2',{s:{db:'r'}},()=>({'arm.l':{fr:'w',h:[.1,.62,.12],e:[1,.2,-.3],pr:150,g:.2}}));
W('full-can','unoszenie-bok',{v:-.5},(p,i)=>i?both({u:[.86,-.03,.5],f:[.8,.02,.62],pr:75,g:1,e:[.3,-.6,-1]}):{});
W('szrugsy','unoszenie-bok',{v:-.3,t:.9},(p,i)=>both({u:[.12,-1,.02],f:[.05,-1,.1],pr:90,g:1,gir:[i?20:0,0]}));
import cw2 from './cw2.js';cw2(RUCH,{pose,st,su,qu,se,HANG,ST,SU,QU,SEAT,BENT,HL,DL,plank,shZ,W,both});
