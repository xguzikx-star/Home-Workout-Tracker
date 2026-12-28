export default function(RUCH,{pose,st,su,qu,se,pose:_p,HANG,ST,SU,QU,SEAT,BENT,HL,DL,plank,shZ,W,both}){
const L=(a,b,c)=>[a,b,a,c],HIP={u:[.5,-1,.1],f:[-.5,-.3,.5],pr:90,g:.1},DBH={fr:'w',u:[.14,-1,0],f:[.05,-1,.08],pr:90,g:1},ap=(o,arm)=>({...o,arm});
const add=(id,v,s,t,f,x={})=>{RUCH[id]={v,s,t,f,...x}},R=(id,v,s,t,f,x={})=>add(id,v,s,t,f,{r:1,hold:1,...x});
const bx=(z=-.05,w=.44)=>[0,0,z,w,.42,.42],SB={box:bx()};
const KN=(a=0,o={})=>{const r=a*Math.PI/180;return pose({pel:[0,.06+.418*Math.cos(r),-.418*Math.sin(r)],rot:[-a,0,0],arm:HANG,leg:{fr:'w',t:[.05,-Math.cos(r),Math.sin(r)],s:[.02,-.1,-1],k:[0,.2,1],pf:75}},o)};
const HK=(z=0,o={},t=-.02)=>pose({pel:[0,.47,z],arm:HANG,legL:{on:[.1,.38],k:[.08,.6,1]},legR:{fr:'w',t:[.04,-1,t],s:[.01,-.12,-1],k:[0,0,1],pf:75}},o);
const SL=o=>pose({pel:[0,.14,0],rot:[0,86,0],hd:[0,-20,0],armL:{fr:'w',u:[.55,-.1,.5],f:[-.4,.4,.5],pr:90,g:.2},armR:{fr:'w',u:[.05,-.35,1],f:[0,-.45,1],pr:90,g:.1},legL:{fr:'w',t:[-1,-.02,.02],s:[-1,-.03,-.02],k:[0,0,1],pf:10},legR:{fr:'w',t:[1,.03,.02],s:[1,-.06,-.02],k:[0,0,1],pf:10}},o);
const FLO={mat:1},LS=o=>pose({pel:[0,.12,0],rot:[-14,0,0],hd:[8,0,0],arm:{fr:'w',h:[.2,.045,-.3],palm:[0,-1,0],fin:[.3,0,-1],e:[.5,0,-1]},leg:{fr:'w',t:[.07,-.03,1],s:[.05,-.03,1],k:[.05,1,0],pf:10}},o);
const PR=o=>pose({pel:[0,.115,0],rot:[90,0,0],hd:[-6,0,0],arm:{fr:'w',u:[1,-.05,.35],f:[-.45,-.02,1],pr:170,e:[1,.1,-.2]},leg:{fr:'w',t:[.07,-.0,-1],s:[.05,0,-1],k:[0,-1,0],pf:60}},o);
const lean=(a,arm,o={})=>{const r=a*Math.PI/180;return pose({pel:[0,.068+.79*Math.cos(r),-.036+.79*Math.sin(r)],rot:[a,0,0],arm,leg:{on:[.09,-.036],yaw:4}},o)};
const seat=o=>se({arm:{u:[.2,-1,.25],f:[-.15,-.55,1],pr:150,g:.1},...o});
// ---------- nogi i pośladki
add('wall-sit',-1.2,{wall:-.1},1.8,[0,1].map(i=>pose({pel:[0,.49+i*.006,-.03],arm:{u:[.2,-1,.25],f:[-.1,-.6,1],pr:150},leg:{on:[.11,.37],k:[.08,.5,1]}})));
{const a=DBH,s0=st({arm:a}),f=(p,q)=>pose({pel:[0,.5,.1],rot:[5,0,0],arm:a,[p]:{on:[.09,.4],yaw:3},[q]:{on:[.09,-.4],pitch:62,yaw:0,k:[.05,-.5,1]}});add('wykroki-chodzone',-1.2,{db:2},1.4,[s0,f('legL','legR'),s0,f('legR','legL')],{kr:1});}
{const mk=a=>[pose({pel:[0,.8,-.02],rot:[14,0,0],arm:a,legL:{on:[.09,.34],y:.22,k:[.08,.4,1]},legR:{on:[.09,-.1],pitch:12}}),pose({pel:[0,1.082,.37],arm:a,legL:{on:[.09,.34],y:.22},legR:{on:[.09,.34],y:.22}})],b=[0,0,.4,.6,.22,.4];add('wejscie-hantle',-1.2,{db:2,box:b},1.4,mk(DBH));add('wejscie',-1.2,{box:b},1.4,mk(HANG));RUCH.wejscie.kr=RUCH['wejscie-hantle'].kr=1}
{const mk=(t,o={})=>st({arm:HIP,legR:{t,s:t,pf:0},pel:[.02,.86,-.006],...o});
add('przywodzenie-stojac',0,{band:[['ar',[-1.3,.12,0]]]},1.2,[mk([.42,-1,.02]),mk([-.2,-1,.12])]);
add('odwodzenie-skos',2.5,{mb:'a'},1.2,[mk([.02,-1,0]),mk([.42,-1,-.45],{rot:[6,3,0]})]);
add('kickback-stojac',-1.4,{mb:'a'},1.2,[mk([.01,-1,0]),mk([.01,-1,-.5],{rot:[12,0,0]})]);
add('noga-skos-przod',-.5,{mb:'a'},1.2,[mk([.02,-1,0]),mk([.45,-1,.5])]);}
add('martwy-hantle',-1.35,{db:2},1.5,[st({arm:DBH}),pose({pel:[0,.6,-.22],rot:[50,0,0],hd:[-20,0,0],arm:{...DBH,u:[.2,-1,.08],f:[.0,-1,.05]},leg:{on:[.1,-.036],k:[.1,0,1]}})]);
{const a={fr:'w',h:[.035,.79,.12],e:[.6,0,-1],fin:[0,-1,.1],palm:[-1,0,0],g:.6},l={on:[.3,-.036],yaw:38,k:[.8,0,1]};add('martwy-sumo',-.5,{dbV:1},1.5,[st({arm:a,leg:l,pel:[0,.8,-.02]}),pose({pel:[0,.56,-.2],rot:[48,0,0],hd:[-20,0,0],arm:{...a,h:[.035,.24,.12]},leg:l})]);}
add('rdl-jednonoz',-1.35,{db:'r'},1.6,[st({armR:{...DBH},armL:{u:[.5,-1,.1],f:[.3,-1,.2]},legR:{t:[.02,-1,-.02],s:[.02,-1,-.12],pf:10}}),pose({pel:[0,.83,-.12],rot:[78,0,0],hd:[-20,0,0],armR:{...DBH,u:[.05,-1,-.02],f:[.02,-1,0]},armL:{u:[1,-.2,.2],f:[1,-.1,.3],pr:90},legL:{on:[.075,-.036],k:[.05,0,1]},legR:{t:[.02,-.08,-1],s:[.02,-.12,-1],k:[0,-1,0],pf:15}})]);
W('martwy-guma','rdl',{s:{band:[['l','fl'],['r','fr']]}});
{const mk=(p,r,t)=>su({pel:p,rot:[r,0,0],hd:[r<-100?20:0,0,0],legL:HL(),legR:{fr:'w',t,s:t,k:[0,1,0],pf:10}});add('most-jednonoz',-1.45,FLO,1.2,[mk([0,.125,0],-90,[.05,.75,.66]),mk([0,.33,.03],-114,[.05,.36,.93])]);}
{const n=qu({}),k=(t,s,kk=[0,-1,0])=>qu({legR:{t,s,k:kk,pf:20}});
add('donkey-kick',-1.25,FLO,1.1,[n,k([.05,.12,-1],[.02,1,-.12])]);add('kickback-klek',-1.25,{mat:1,mb:'a'},1.1,[n,k([.05,.08,-1],[.03,.06,-1])]);
add('fire-hydrant',2.95,FLO,1.1,[n,k([.95,-.22,.15],[.1,-.15,-1],[.3,-.2,1])]);}
add('odwodzenie-lezac',0,{mat:1,mb:'a'},1.2,[SL({}),SL({legR:{fr:'w',t:[1,.55,.02],s:[1,.5,-.02],pf:5}})],{side:1});
add('noga-skos-lezac',.15,FLO,1.2,[SL({legR:{fr:'w',t:[1,.03,.3],s:[1,-.05,.26],pf:5}}),SL({legR:{fr:'w',t:[1,.5,.36],s:[1,.46,.32],pf:5}})],{side:1});
{const top={fr:'w',a:[.42,.075,.32],k:[.2,1,.3],pf:10};add('przywodzenie-bok',0,FLO,1.1,[SL({legR:top}),SL({legR:top,legL:{fr:'w',t:[-1,.2,.02],s:[-1,.2,-.02],pf:0}})],{side:1});}
{const mk=k=>seat({leg:{on:[.1,.36],yaw:4,k},arm:{fr:'w',h:[.27,.46,-.08],palm:[0,-1,0],fin:[0,0,1],e:[.6,0,-1]}});add('odwodzenie-kolan',-.35,{...SB,mb:'k'},1.1,[mk([.0,.3,1]),mk([.75,.3,1])]);}
{const q=(p,l,r)=>pose({pel:[p[0],.73,-.13+(p[1]||0)],rot:[20,0,0],hd:[-8,0,0],arm:HIP,legL:{on:l,yaw:4},legR:{on:r,yaw:4}}),a=q([0],[.13,-.04],[.13,-.04]),b=q([.13],[.39,-.04],[.13,-.04]),c=q([.26],[.39,-.04],[-.13,-.04]);
add('chod-bokiem',-.25,{mb:'k'},.8,[a,b,c,b],{kr:1});add('monster-bok',-.25,{mb:'a'},.8,[a,b,c,b],{kr:1});
const z=[q([0],[.17,-.04],[.17,-.04]),q([0,.12],[.17,.2],[.17,-.04]),q([0,.24],[.17,.2],[.17,.2]),q([0,.12],[.17,-.04],[.17,.2])];add('monster-przod',-.6,{mb:'a'},.8,z,{kr:1});add('monster-miniband',-.6,{mb:'a'},.8,z,{kr:1});}
add('prostowanie-kolan',-1.15,{...SB,band:[['ar',[-.12,.12,-.7]]]},1.2,[[.05,-1,.08],[.03,-.06,1]].map(s=>seat({legR:{fr:'w',t:[.07,-.02,1],s,k:[0,1,.3],pf:0}})));
add('uginanie-kolana-siedzac',-1.15,{...SB,band:[['ar',[-.12,.35,1.6]]]},1.2,[[.03,-.12,1],[.03,-1,-.3]].map(s=>seat({legR:{fr:'w',t:[.07,-.02,1],s,k:[0,1,.3],pf:-5}})));
add('uginanie-kolana-lezac',-1.35,{mat:1,band:[['ar',[-.06,.12,-1.75]]]},1.2,[[.05,.02,-1],[.04,1,-.2]].map(s=>PR({legR:{fr:'w',t:[.07,0,-1],s,k:[0,-1,0],pf:s[1]>.5?0:50}})));
add('unoszenie-prostej',-1.35,FLO,1.3,[[.05,-.04,1],[.05,.72,.8]].map(t=>su({legL:HL(),legR:{fr:'w',t,s:t,k:[0,1,.1],pf:0}})));
add('nordic-odwrotny',-1.35,FLO,1.5,[KN(0,{arm:{u:[.1,-.5,1],f:[-.9,.1,.3],pr:120}}),KN(36,{arm:{u:[.1,-.5,1],f:[-.9,.1,.3],pr:120}})]);
{const up=(p,t=[.06,-.02,1],s=[.03,-1,.06])=>st({arm:HIP,[p]:{t,s,k:[0,0,1],pf:-5}}),n=st({arm:HIP});add('marsz-miniband',-1,{mb:'s'},1,L(n,up('legL'),up('legR')));
add('kolano-zewnatrz',-.35,{mb:'s'},1.1,[n,up('legR',[.7,-.08,.72],[.12,-1,.02])]);}
add('sciskanie-poduszki',-.7,{mat:1,pil:'k'},1.2,[.3,.12].map(k=>su({leg:{on:[.09,.41],yaw:2,k:[k,1,.25]}})));
{const l=p=>({on:[.05,-.036],pitch:p,yaw:3}),r={t:[.03,-1,.12],s:[.0,-.45,-1],pf:30};add('wspiecia-jednonoz',-1.3,{wallF:.55},1,[0,1].map(i=>pose({pel:[.03,.862+.083*i,-.006+.05*i],arm:{fr:'w',h:[.15,1.2,.5],palm:[0,0,1],fin:[0,1,0],e:[.4,-1,0]},legL:l(42*i),legR:r})));}
add('wspiecia-siedzac',-1.1,{...SB,dbK:1},1,[0,34].map(p=>seat({arm:{fr:'w',h:[.13,.66,.3],e:[.7,-.4,-.6],palm:[0,-1,0],fin:[0,0,1],g:.6},leg:{on:[.11,.34],pitch:p,yaw:2,k:[.05,1,.6]}})));
add('wspiecia-poduszka',-2.6,{pil:'h'},1,[0,40].map((p,i)=>st({pel:[0,.862+.078*i,-.006+.045*i],arm:HIP,leg:{on:[.075,-.036],pitch:p,yaw:2}})));
{const S=x=>seat({legR:{fr:'w',t:[.05,.0,1],k:[0,1,.3],...x}});add('rotacja-biodra',-.2,{...SB,band:[['ar',[-1.2,.16,.42]]]},1.2,[S({s:[.12,-1,0],pf:0}),S({s:[-.55,-.85,0],pf:0})]);
add('pieta-kolano',-.45,SB,1.3,[seat({legR:{a:[.11,.075,.36],k:[.1,1,1],pf:0}}),seat({legR:{a:[-.05,.44,.46],k:[1,.35,.5],pf:0}})]);}
{const mk=(y,z)=>su({pel:[0,y,.02],rot:[z>.6?-102:-112,0,0],hd:[16,0,0],leg:{a:[.09,.06,z],k:[.06,1,.15],pf:-6}});add('zsuwanie-piet',-1.4,FLO,1.6,[mk(.33,.43),mk(.215,.76)]);}
// ---------- stopy
{const F=['stopa.r',1.5],G=(x,o={})=>LS({legR:{fr:'w',t:[.07,-.03,1],s:[.05,-.03,1],k:[.05,1,0],...x},...o}),B=[-.08,.14,1.7];
add('stopa-tasma',-1.1,{mat:1,band:[['fr',B]]},1.1,[G({pf:38}),G({pf:-14})],{fo:F});
add('stopa-zewnatrz',.5,{mat:1,band:[['fr',[.7,.1,.8]]]},1.1,[G({pf:15,fy:-24}),G({pf:15,fy:26})],{fo:['stopa.r',1.5,.95]});
add('palce-stopy-tasma',-1.1,{mat:1,band:[['fr',[-.1,.42,.2]]]},1,[G({pf:5,toe:30}),G({pf:5,toe:-48})],{fo:['stopa.r',1.3]});
const Z=(x)=>seat({legR:{on:[.11,.38],...x}});add('przywodzenie-stopy',-.4,{...SB,band:[['fr',[-.9,.04,.5]]]},1.1,[Z({yaw:26}),Z({yaw:-18})],{fo:['stopa.r',1.5,.95]});
add('palce-recznik',-1,{...SB,towel:1},.9,[Z({toe:8}),Z({toe:-42})],{fo:['stopa.r',1.4]});
add('stopy-miniband',-.3,{...SB,mb:'s'},1.1,[seat({leg:{on:[.08,.38],yaw:0}}),seat({leg:{on:[.08,.38],yaw:28}})],{fo:['stopa.r',1.9,1.0,[.085,0,.05]]});
R('roz-podeszwa',-.5,SB,2,[12,58].map(t=>seat({rot:[14,0,0],legR:{a:[-.04,.565,.34],k:[1,.1,.5],pf:0,toe:t},armR:{fr:'w',h:[-.02,.66,.4],e:[.6,-.2,-.6],pr:100,g:.4}})),{fo:['stopa.r',2.3,1.2]});
R('roz-strzalkowe',-.5,SB,2,[0,-26].map(t=>seat({rot:[14,0,0],legR:{a:[-.04,.565,.34],k:[1,.1,.5],pf:18,inv:t},armR:{fr:'w',h:[-.04,.62,.42],e:[.6,-.2,-.6],pr:100,g:.4}})),{fo:['stopa.r',2.3,1.2]});
add('mob-paluch',-.9,SB,1,[0,34].map(t=>seat({leg:{on:[.11,.38],toe:t}})),{r:1,fo:['stopa.r',1.6]});
const K=(pf,inv)=>seat({legR:{fr:'w',t:[.07,.12,1],s:[.04,-.55,.85],k:[0,1,.3],pf,inv}});add('krazenia-kostek',-.9,SB,.55,[K(30,0),K(8,22),K(-14,0),K(8,-22)],{r:1,c:1,fo:['stopa.r',1.6]});}
{const n=(l,r)=>pose({pel:[0,.85,-.01],arm:HANG,legL:{a:[.085,.078+l,-.036],pf:-24},legR:{a:[.085,.078+r,-.036],pf:-24}});add('marsz-pieta',-1.1,{},.55,[n(0,0),n(.07,0),n(0,0),n(0,.07)]);}
add('stanie-jednonoz',-.8,{},1.8,[0,1].map(i=>st({pel:[.045+.006*i,.86,-.006],arm:HIP,legL:{on:[.04,-.036]},legR:{t:[.05,-.55,1],s:[.02,-1,-.35],pf:10}})));
// ---------- plecy, barki
{const b=[['l','fl'],['r','fr']];W('wioslo-opad-tasma','wioslo-hantle',{s:{band:b}});
const mk=(u,f,g)=>pose({pel:[0,.12,0],rot:[2,0,0],leg:{fr:'w',t:[.07,-.0,1],s:[.05,-.06,1],k:[.05,1,0],pf:-4},arm:{u,f,pr:95,g:1,gir:g}}),q=[mk([.08,-.42,1],[0,-.22,1],[0,4]),mk([.22,-.75,-.75],[.02,-.02,1],[0,-10])];add('wioslo-siad',-1.1,{mat:1,band:b},1.2,q);add('wioslo-siad-otwarta',-1.1,{mat:1,band:b},1.2,q);
const s=(u,f,g)=>st({pel:[0,.84,-.03],rot:[4,0,0],leg:{on:[.12,-.036],k:[.1,0,1]},arm:{u,f,pr:95,g:1,gir:g}});add('wioslo-guma-stojac',-1.1,{band:[['l',[.04,1.1,1.25]],['r',[-.04,1.1,1.25]]]},1.2,[s([.08,-.35,1],[0,.05,1],[0,4]),s([.22,-.75,-.75],[.02,.0,1],[0,-10])]);}
W('sciaganie-tasmy','sciaganie-gumy');
{const b=[['l',[.14,2.05,.4]],['r',[-.14,2.05,.4]]],k=g=>KN(0,{arm:{u:[.22,1,.3],f:[-.02,1,.22],pr:160,g:1,e:[1,0,.4],gir:g}});add('sciaganie-lopatek',-.5,{mat:1,band:b},1.1,[k([6,0]),k([-18,-6])]);}
{const o=(f,g)=>st({arm:{u:[.1,-1,.02],f,pr:g,g:1}});add('rotacja-barku',-.3,{band:[['l','r']]},1.1,[o([-.12,.05,1],20),o([.85,.05,.55],20)]);
const r=(u,f,x={})=>st({armL:HIP,armR:{u,f,pr:90,g:1,...x}});add('rotacja-wew-tasma',-.3,{band:[['r',[-1.3,1.1,.25]]]},1.1,[r([.1,-1,.02],[.8,.03,.6]),r([.1,-1,.02],[-.6,.03,.8])]);
add('rotacja-wew-90',-1,{band:[['r',[-.45,1.9,-1.2]]]},1.2,[r([1,0,.05],[.05,1,-.12],{pr:170,e:[.2,-1,0]}),r([1,0,.05],[.05,-.12,1],{pr:170,e:[0,0,-1]})]);
add('przywodzenie-ramienia',-.3,{band:[['r',[-1.3,1.35,0]]]},1.2,[r([.8,-.65,.15],[.8,-.6,.25]),r([-.32,-.8,.65],[-.4,-.75,.65])]);
add('szrugsy-jednoracz',-.3,{db:'r'},.9,[0,20].map(g=>r([.12,-1,.02],[.05,-1,.1],{gir:[g,0]})));
add('obracanie-tasma',-.6,{band:[['r',[-.25,.35,.7]]]},1.1,[r([.1,-1,.02],[0,.05,1],{pr:10}),r([.1,-1,.02],[0,.05,1],{pr:170})],{fo:['dlon.r',1.7]});}
add('rotacja-wew-lezac',-.6,{mat:1,db:'r'},1.2,[su({armR:{u:[.3,-1,0],f:[1,.0,.12],pr:90,g:1}}),su({armR:{u:[.3,-1,0],f:[.08,0,1],pr:90,g:1}})]);
add('rotacja-lezac',.1,{mat:1,db:'r'},1.1,[SL({armR:{u:[.08,-1,.05],f:[-.6,0,.8],pr:90,g:1}}),SL({armR:{u:[.08,-1,.05],f:[.7,0,.7],pr:90,g:1}})],{side:1});
add('odwodzenie-bark-lezac',.1,{mat:1,db:'r'},1.1,[SL({armR:{u:[.06,-1,.05],f:[.04,-1,.1],pr:120,g:1}}),SL({armR:{u:[.8,-.75,.06],f:[.8,-.72,.12],pr:120,g:1}})],{side:1});
{const y=(b,z)=>PR({tho:[b,0,0],arm:{fr:'w',u:[.62,z,1],f:[.55,z-.02,1],pr:90,e:[1,-.2,0]}});add('y-lezac',-.9,FLO,1.2,[y(0,-.02),y(-8,.36)]);}
add('y-hantle',-.8,{db:2},1.3,[pose({...BENT,arm:{fr:'w',u:[.1,-1,.05],f:[.0,-1,.1],pr:90,g:1}}),pose({...BENT,arm:{fr:'w',u:[.55,.3,1],f:[.5,.26,1],pr:75,g:1,e:[1,-.3,0]}})]);
{const y=(b)=>PR({lum:[-b,0,0],tho:[-b,0,0],arm:{h:[.13,1.55,.05],e:[1,0,0],pr:90}});add('unoszenie-tulowia',-1.3,FLO,1.2,[y(0),y(11)]);}
{const k=(p,g)=>LS({pel:[0,p,0],leg:{on:[.1,.46],k:[.05,1,.2]},arm:{fr:'w',h:[.2,.045,-.3],palm:[0,-1,0],fin:[.3,0,-1],e:[.5,0,-1],gir:[g,0]}});add('barki-podpor-tyl',-1.1,FLO,1.1,[k(.12,20),k(.15,-10)]);}
{const k=(p,g)=>se({pel:[0,p,.02],arm:{fr:'w',h:[.27,.46,.0],palm:[0,-1,0],fin:[0,0,1],e:[.3,0,-1],gir:[g,0]},leg:{on:[.11,.42],k:[.1,1,1]}});add('wypychanie-krzeslo',-.7,{box:bx(-.05,.66)},1.1,[k(.52,16),k(.575,-12)]);}
// ---------- klatka i wyciskanie
{const a=(g=0)=>({fr:'w',h:[.22,1.26,.775],palm:[0,0,1],fin:[.05,1,0],e:[.8,-.7,-.2],gir:[0,g]});add('pompki-sciana',-1.25,{wallF:.81},1.3,[lean(14,a()),lean(25,a(-8))]);add('pompki-lopatkowe',-1.25,{wallF:.81},1.1,[lean(17.5,a(-14)),lean(13.5,a(10))]);}
{const a={fr:'w',h:[.23,.465,.35],...DL,e:[.8,.2,-1]};add('pompki-podwyzszenie',-1.1,{box:[0,0,.52,.8,.42,.42]},1.3,[plank(.97,.135,0,{arm:a}),plank(.64,.135,0,{arm:{...a,gir:[0,-8]}})]);}
{const z=shZ(.56,.495),a={fr:'w',h:[.24,.045,z-.02],...DL,e:[.75,.25,-1]},l={on:[.075,-.879],y:.36,pitch:78,yaw:0,k:[0,-1,.2]};add('pompki-nogi-wyzej',-1.1,{box:[0,0,-.86,.6,.36,.34]},1.3,[plank(.56,.495,0,{arm:a,leg:l}),plank(.22,.495,0,{arm:{...a,gir:[0,-8]},leg:l})]);}
{const k=(r,g)=>qu({rot:[r,0,0],arm:{fr:'w',h:[.16,.04,.5],...DL,e:[.5,.1,-1],gir:[0,g]}});add('pompki-lopatkowe-klek',-1.2,FLO,1,[k(83,-14),k(76,12)]);}
{const k=(u,f)=>su({leg:HL(),arm:{fr:'w',u,f,pr:95,g:1,e:[1,-.6,0]}});add('rozpietki',-.8,{db:2,mat:1},1.4,[k([1,.04,.12],[.72,.6,.08]),k([.16,1,.06],[-.05,1,0])]);}
{const k=g=>su({leg:HL(),arm:{fr:'w',u:[.12,1,.06],f:[-.04,1,-.02],pr:170,g:1,e:[1,0,.4],gir:[0,g]}});add('zebaty-hantel',-1.1,{db:2,mat:1},1,[k(-12),k(14)]);}
{const b=[['l','b'],['r','b']],q=[st({arm:{u:[.72,-.55,-.3],f:[-.1,.18,1],pr:170,g:1,e:[1,-.3,-.6]}}),st({arm:{u:[.2,-.1,1],f:[-.12,.02,1],pr:170,g:1,e:[1,-.3,0]}})];add('wyciskanie-tasma',-.9,{band:b},1.2,q);add('wyciskanie-otwarta',-.9,{band:b},1.2,q);}
{const k=(u,f)=>pose({pel:[0,.17,0],rot:[-48,0,0],hd:[12,0,0],leg:{on:[.11,.47],k:[.08,1,.3]},arm:{fr:'w',u,f,pr:170,g:1,e:[1,-.6,-.2]}});add('wyciskanie-skos',-.95,{db:2,mat:1,box:[0,0,-.47,.9,.34,.4]},1.3,[k([.82,-.4,.22],[-.02,1,.12]),k([.15,1,.4],[-.08,1,.22])]);}
add('tasma-dol-gora',-.7,{band:[['l',[.45,.25,-1.1]],['r',[-.45,.25,-1.1]]]},1.2,[st({arm:{u:[.42,-1,-.12],f:[.3,-1,.1],pr:20,g:1,e:[.3,0,-1]},legL:{on:[.09,.1]},legR:{on:[.09,-.2]}}),st({arm:{u:[.04,-.12,1],f:[-.16,.12,1],pr:20,g:1,e:[.8,-1,0]},legL:{on:[.09,.1]},legR:{on:[.09,-.2]}})]);
{const lo={u:[.62,-.75,.3],f:[.02,1,-.04],pr:165,g:1,e:[.6,-1,-.1]},hi={u:[.2,1,.06],f:[-.12,1,.02],pr:165,g:1,e:[1,0,.2]};add('ohp-siedzac',-.6,{db:2,...SB},1.3,[se({arm:lo}),se({arm:hi})]);add('ohp-jednoracz',-.4,{db:'r'},1.3,[st({armL:HIP,armR:lo}),st({armL:HIP,armR:hi})]);
add('arnold',-.5,{db:2},1.5,[st({arm:{u:[.22,-.7,.7],f:[-.1,1,-.02],pr:10,g:1,e:[.2,-1,.4]}}),st({arm:hi})]);}
{const a={u:[.14,-1,.04],f:[.06,-1,.12],pr:90,g:1};add('unoszenie-bok-siedzac',-.4,{db:2,...SB},1.3,[se({arm:a}),se({arm:{u:[1,-.03,.18],f:[1,-.06,.32],pr:165,g:1,e:[.1,-.5,-1]}})]);
const d={u:[.1,-1,.06],f:[.02,-1,.16],pr:150,g:1},u={u:[.08,-.03,1],f:[-.02,0,1],pr:165,g:1,e:[1,-.6,0]};add('unoszenie-przod-naprzemian',-1,{db:2},1.2,L(st({arm:d}),st({armL:u,armR:d}),st({armL:d,armR:u})));}
W('full-can-tasma','full-can',{s:{band:[['l','fl'],['r','fr']]}});W('szrugsy-guma','szrugsy',{s:{band:[['l','fl'],['r','fr']]}});
// ---------- ramiona i dłonie
{const c=(p0,p1)=>({d:{u:[.1,-1,0],f:[.09,-1,.12],pr:p0,g:1},u:{u:[.1,-1,.1],f:[.0,.82,.62],pr:p1,g:1}}),B=c(8,0),H=c(88,88),O=c(172,172),b=[['l','fl'],['r','fr']];
const al=(id,x)=>add(id,-.75,{db:2},1.1,L(st({arm:x.d}),st({armL:x.u,armR:x.d}),st({armL:x.d,armR:x.u})));al('biceps-naprzemian',B);al('hammer-naprzemian',H);
add('biceps-jednoracz',-.75,{db:'r'},1.2,[st({armL:HIP,armR:B.d}),st({armL:HIP,armR:B.u})]);
for(const id of ['biceps-tasma','biceps-guma'])add(id,-.75,{band:b},1.2,[st({arm:B.d}),st({arm:B.u})]);
add('curl-odwrotny',-.75,{db:2},1.2,[st({arm:O.d}),st({arm:O.u})]);add('curl-odwrotny-guma',-.75,{band:b},1.2,[st({arm:O.d}),st({arm:O.u})]);
add('zottman',-.75,{db:2},1,[st({arm:B.d}),st({arm:B.u}),st({arm:O.u}),st({arm:O.d})]);
add('mob-lokcie',-.7,{},1.1,[st({arm:{...O.d,g:.1}}),st({arm:{...B.u,g:.1}})],{r:1});}
add('triceps-tasma',-1,{band:[['l',[.05,2.05,.4]],['r',[-.05,2.05,.4]]]},1.1,[st({rot:[6,0,0],arm:{u:[.12,-1,.1],f:[-.05,.35,1],pr:170,g:1}}),st({rot:[6,0,0],arm:{u:[.12,-1,.04],f:[.02,-1,.14],pr:170,g:1}})]);
add('triceps-otwarta',-.4,{band:[['l','r']]},1.1,[[-.35,.25,.9],[.12,-1,.2]].map(f=>st({armL:{h:[-.06,1.3,.16],e:[1,-.8,0],pr:150,g:1},armR:{u:[.25,-1,.15],f,pr:150,g:1}})));
{const A2=(pr,wr,x={})=>seat({rot:[24,0,0],hd:[8,0,0],arm:{fr:'w',u:[.12,-1,.32],f:[-.06,-.12,1],pr,wr,g:1,...x}}),F=['dlon.r',1.9,1.2];
add('nadgarstek-gora',-1,{db:2,...SB},1,[A2(172,48),A2(172,-46)],{fo:F});add('nadgarstek-dol',-1,{db:2,...SB},1,[A2(6,-46),A2(6,52)],{fo:F});add('nadgarstek-tasma',-1,{...SB,band:[['r','fr']]},1,[A2(172,42),A2(172,-44)],{fo:F});add('obracanie-hantel',-.8,{db:'r',...SB},1.1,[A2(5,0),A2(172,0)],{fo:F});
add('palce-guma',-.8,SB,.9,[A2(90,0,{g:.6}),A2(90,0,{g:-.12})],{fo:['dlon.r',1.3,1.2]});}
// ---------- brzuch
{const mk=sh=>{const a=Math.asin((sh-.07)/.94),c=Math.cos(a),s=Math.sin(a);return pose({pel:[0,.07+.42*s,-.42+.42*c],rot:[90-a*57.3,0,0],hd:[-10,0,0],leg:{fr:'w',t:[.05,-s,-c],s:[-.02,.3,-1],k:[0,-1,0],pf:55},arm:{fr:'w',u:[.05,-1,-.03],f:[-.12,.05,1],pr:165,g:.05,e:[.1,-1,-.1]}})};add('plank-kolana',-1.2,FLO,1.8,[mk(.335),mk(.345)]);}
{const z=shZ(.56,.135),a={fr:'w',h:[.2,.045,z-.02],...DL,e:[.75,.25,-1]},t={fr:'t',h:[-.11,1.33,.13],e:[.9,-.6,0],pr:150,g:.1},n=plank(.56,.135,0,{arm:a,leg:{on:[.16,-.879],pitch:78,yaw:0,k:[0,-1,.2]}}),q=(p,r)=>plank(.56,.135,0,{armL:p,armR:r,leg:{on:[.16,-.879],pitch:78,yaw:0,k:[0,-1,.2]}});for(const id of ['plank-barki','barki-podpor'])add(id,-1,FLO,1,L(n,q(a,t),q(t,a)));
const m=o=>plank(.56,.135,0,{arm:a,...o}),k={fr:'w',t:[.03,-.35,1],s:[.02,-.35,-1],k:[0,0,1],pf:20};add('mountain-climber',-1.15,FLO,.55,[m({}),m({legL:k}),m({}),m({legR:k})]);}
{const h=(f,leg,arm)=>[0,1].map(i=>su({pel:[0,.12,0],lum:[f+i,0,0],tho:[f+i*2,0,0],hd:[12,0,0],leg,arm}));add('hollow',-1.3,FLO,1.8,h(9,{fr:'w',t:[.05,.24,1],s:[.04,.22,1],k:[0,1,0],pf:35},{fr:'w',u:[.14,.34,-1],f:[.05,.32,-1],pr:90,e:[1,0,.3]}));add('semi-hollow',-1.3,FLO,1.8,h(9,{fr:'w',t:[.07,1,.15],s:[.04,.05,1],k:[0,1,0],pf:15},{fr:'w',u:[.3,.25,1],f:[.15,.3,1],pr:170,e:[1,0,0]}));}
{const top={fr:'w',u:[.15,-1,.2],f:[-.6,-.6,.2],pr:90,g:.2},el={fr:'w',u:[.02,-1,.03],f:[-.1,.05,1],pr:170,g:.05,e:[0,-1,0]},mk=y=>pose({pel:[0,y,0],rot:[0,62,0],hd:[0,-8,0],armL:el,armR:top,legL:{fr:'w',t:[-1,-.3,.06],s:[-.15,-.02,-1],k:[-.3,0,1],pf:40},legR:{fr:'w',t:[1,-.36,.06],s:[.15,-.1,-1],k:[.3,0,1],pf:40}});add('side-plank-kolana',0,FLO,1.8,[mk(.235),mk(.248)]);
const l={legL:{fr:'w',t:[-1,-.27,.02],s:[-1,-.27,-.02],k:[0,0,1],pf:10},legR:{fr:'w',t:[1,-.33,.02],s:[1,-.4,-.02],k:[0,0,1],pf:10}},q=(tw,u,f)=>pose({pel:[0,.33,0],rot:[0,72,0],tho:[0,0,tw],armL:el,armR:{fr:'w',u,f,pr:90,g:.1},...l});add('side-plank-rotacje',0,FLO,1,[q(-6,[.05,1,.05],[0,1,.05]),q(8,[.0,.25,1],[-.05,.2,1]),q(28,[-.1,-.85,.75],[-.55,-.7,-.1]),q(8,[.0,.25,1],[-.05,.2,1])]);}
{const a=z=>({h:[.03,1.2,z],e:[1,-.5,-.2],fin:[-.5,.5,.7],palm:[-1,0,-.2],g:.7});add('pallof-klek',-.6,{mat:1,band:[['l',[1.3,.8,.1]]]},1.2,[KN(0,{arm:a(.17)}),KN(0,{arm:a(.5)})]);
const w=z=>pose({pel:[0,.62,0],arm:a(z),legL:{on:[.1,.34],yaw:3},legR:{on:[.1,-.44],pitch:52,yaw:0,k:[0,-.5,1]}});for(const id of ['pallof-wykrok','pallof-wykrok-guma'])add(id,-.6,{band:[['l',[1.3,.96,.1]]]},1.2,[w(.17),w(.5)]);
const r=t=>st({pel:[0,.84,-.02],rot:[0,0,t*.35],lum:[0,0,t*.15],tho:[0,0,t*.5],leg:{on:[.17,-.036],k:[.1,0,1]},arm:a(.48)});add('rotacje-tasma',-.4,{band:[['l',[1.3,1.18,.1]]]},1.3,[r(62),r(-50)]);
const c=(ox,y,z,t,b)=>HK(0,{lum:[b,0,t*.2],tho:[b,0,t*.8],arm:{h:[.04,y,z],ox,e:[1,-.4,-.2],fin:[-.5,.3,.8],palm:[-1,0,-.1],g:.6}});add('chop-klek',-.45,{mat:1,dbC:1},1.3,[c(-.22,1.5,.26,-28,-2),c(.24,.98,.3,30,10)]);}
{const tw=(p,o={})=>{const r=p*Math.PI/180,l=s=>({fr:'w',t:[s*Math.sin(r)+.05,Math.cos(r),.12],s:[s*.05,.02,1],k:[s*Math.sin(r),Math.cos(r),0],pf:10});return su({rot:[-90,p,0],lum:[0,0,-p*.4],tho:[0,0,-p*.6],arm:{fr:'w',u:[1,-.06,-.15],f:[1,-.05,-.1],pr:5},legL:l(1),legR:l(-1),...o})};add('wycieraczki',-.6,FLO,1.2,[tw(0),tw(48),tw(0),tw(-48)]);
R('skret-lezac',-.6,FLO,2.2,[tw(20),tw(66,{hd:[0,0,-20]})]);}
{const h=s=>su({leg:{on:[.13,.36],k:[.1,1,.1]},lum:[8,s*.4,0],tho:[14,s,0],hd:[10,0,0],arm:{fr:'w',u:[.35,.08,1],f:[.15,.0,1],pr:90}});add('heel-taps',-.9,FLO,.9,[h(0),h(18),h(0),h(-18)]);
const br={h:[.1,1.55,-.05],e:[1,0,0],pr:90},n=(t,a,b)=>su({lum:[8,0,t*.2],tho:[14,0,t],hd:[8,0,0],arm:br,legL:a,legR:b}),i={fr:'w',t:[.07,1,-.25],s:[.04,-.1,1],k:[0,1,0],pf:15},o={fr:'w',t:[.06,.32,1],s:[.05,.26,1],k:[0,1,0],pf:25};add('rowerek',-1,FLO,.9,[n(-26,i,o),n(26,o,i)]);
const z=(a,b)=>su({hd:[8,0,0],legL:{fr:'w',t:[.05,a,1],s:[.04,a,1],k:[0,1,0],pf:35},legR:{fr:'w',t:[.05,b,1],s:[.04,b,1],k:[0,1,0],pf:35}});add('nozyce',-1.35,FLO,.6,[z(.14,.42),z(.42,.14)]);
const m=(a,b)=>su({legL:a,legR:b}),q={fr:'w',t:[.07,.12,1],s:[.05,.1,1],k:[0,1,0],pf:0},x={fr:'w',t:[.07,1,-.15],s:[.04,-.05,1],k:[0,1,0],pf:0};add('kolana-miniband',-1.2,{mat:1,mb:'s'},1,[m(q,q),m(x,q),m(q,q),m(q,x)]);}
add('wciaganie-brzucha',-1.2,FLO,1.6,[qu({lum:[-3,0,0]}),qu({lum:[4,0,0]})]);
// ---------- drążek
{const H=(y,o={},g=[6,0],z=0)=>pose({pel:[0,y,z],hd:[-4,0,0],arm:{fr:'w',h:[.25,2.03,.0],palm:[0,0,1],fin:[0,1,.1],e:[1,-.4,.3],g:1,gir:g},leg:{t:[.03,-1,.02],s:[.02,-1,-.12],pf:30},...o}),B={bar:2.115,barz:.02},up=(o={})=>H(1.42,{rot:[-8,0,0],...o},[-12,-6],-.12),lo=H(.985),kn={fr:'w',t:[.07,.3,1],s:[.04,-1,.12],k:[0,0,1],pf:20};
add('kolana-zwis',-1,B,1.3,[lo,H(.985,{rot:[-14,0,0],lum:[8,0,0],leg:kn})]);add('kolana-zwis-skos',-.6,B,1.2,L(lo,H(.985,{rot:[-14,0,34],lum:[8,0,-16],tho:[0,0,-18],leg:{...kn,fr:'p',t:[.07,.05,1],s:[.04,-1,-.1]}}),H(.985,{rot:[-14,0,-34],lum:[8,0,16],tho:[0,0,18],leg:{...kn,fr:'p',t:[.07,.05,1],s:[.04,-1,-.1]}})));
add('podciaganie-neg',-2.5,B,1.8,[up(),lo]);add('podciaganie-tasma',-2.5,{...B,band:[['fr',[0,2.11,.02]]]},1.5,[lo,up()]);
add('lopatki-zwis',-2.5,B,1.1,[H(.99,{},[14,0]),H(1.035,{},[-14,-4])]);add('zwis-aktywny',-2.5,B,1.8,[H(1.03,{},[-10,-4]),H(1.034,{},[-12,-4])]);add('zwis',-.8,B,1.8,[H(.985,{},[14,0]),H(.985,{rot:[2,0,0]},[14,0])]);}
// ---------- marsz i tętno
{const sw={t:[.06,-1,.38],s:[.03,-1,-.42],k:[0,0,1],pf:12},step=(arm,l,armR)=>st({arm,...(armR?{armR}:{}),...l}),m=(id,s,arm,armR,v=-.9)=>add(id,v,s,.7,[step(arm,{},armR),step(arm,{legL:sw},armR),step(arm,{},armR),step(arm,{legR:sw},armR)]);m('farmer',{db:2},DBH);m('suitcase',{db:'r'},{u:[.25,-1,.02],f:[.12,-1,.15],pr:80},DBH,-.4);
const F={u:[.1,-.75,.65],f:[-.05,.75,.7],pr:90,g:.6},Bk={u:[.15,-.9,-.55],f:[-.05,.0,1],pr:90,g:.6},hi={t:[.06,-.02,1],s:[.03,-1,.05],k:[0,0,1],pf:10},N={u:[.12,-1,.05],f:[-.05,.2,1],pr:90,g:.6};add('marsz-kolana',-1,{},.55,[st({arm:N}),st({legL:hi,armL:Bk,armR:F}),st({arm:N}),st({legR:hi,armR:Bk,armL:F})]);
{const A={u:[.12,-1,.05],f:[.08,-1,.12],pr:90,g:.1,e:[.3,0,-1]},M={u:[1,.02,.1],f:[1,.05,.14],pr:120,g:.1,e:[0,-.6,-1]},B={u:[.45,1,.04],f:[.1,1,.05],pr:120,g:.1,e:[1,0,.2]},l=x=>({on:[x,-.036],yaw:8});const mid=pose({pel:[0,.85,-.006],arm:M,leg:l(.22)});add('pajacyki',0,{},.3,[st({arm:A,leg:l(.085)}),mid,pose({pel:[0,.8,-.006],arm:B,leg:l(.36)}),mid],{kr:1,plyn:1});}
const g={u:[.18,-.85,.45],f:[-.2,1,.35],pr:100,g:1},j={u:[.0,-.02,1],f:[-.12,.05,1],pr:165,g:1,e:[1,-.5,0]},b=(t,a,c)=>pose({pel:[0,.83,-.02],rot:[4,0,t*.3],tho:[4,0,t],armL:a,armR:c,legL:{on:[.1,.12],yaw:-6},legR:{on:[.12,-.2],yaw:24,pitch:10}});add('shadow-boxing',-.8,{},.4,[b(0,g,g),b(-22,j,g),b(0,g,g),b(30,g,j)]);
const q=(x,l,r)=>pose({pel:[x,.84,-.01],arm:N,legL:{on:[l,-.036]},legR:{on:[r,-.036]}});add('step-touch',-.15,{},.6,[q(0,.09,.09),q(.16,.4,.09),q(.3,.4,-.22),q(.16,.4,.09)],{kr:1});
const c=(l,r,a,d)=>qu({pel:[0,.5,0],rot:[78,0,0],armL:{fr:'w',h:[.17,.04,.5+a],...DL,e:[.5,.1,-1]},armR:{fr:'w',h:[.17,.04,.5+d],...DL,e:[.5,.1,-1]},legL:{on:[.1,-.46+l],pitch:58,yaw:0,k:[0,.1,1]},legR:{on:[.1,-.46+r],pitch:58,yaw:0,k:[0,.1,1]}});add('bear-crawl',-1.1,FLO,.7,[c(0,0,0,0),c(.13,0,0,.13),c(0,0,0,0),c(0,.13,.13,0)],{kr:1});}
// ================= rozciąganie i ruchomość
const WH={fr:'w',h:[.17,1.25,.5],palm:[0,0,1],fin:[0,1,0],e:[.6,-1,-.1]};
{const k=(z,y,b,kk)=>pose({pel:[0,y,z],rot:[9,0,0],arm:WH,legL:{on:[.09,.24],yaw:2},legR:{on:[.09,b],yaw:0,k:[0,0,1]}});R('roz-lydka',-1.3,{wallF:.535},2.2,[k(-.1,.83,-.42),k(.0,.8,-.42)]);R('roz-plaszczkowaty',-1.3,{wallF:.535},2.2,[k(-.06,.79,-.22),k(.02,.7,-.22)]);}
{const k=z=>HK(z,{arm:{u:[.2,-.75,.6],f:[-.35,-.1,1],pr:150}},-.02-z*2.4);add('kostka',-1.3,{mat:1,wallF:.66},1.3,[k(0),k(.13)],{r:1,mz:-.33});}
R('roz-piszczel',-1.2,FLO,2.2,[.36,.2].map((y,i)=>pose({pel:[0,y,i?-.2:-.14],rot:[-3,0,0],arm:{u:[.2,-1,.35],f:[-.1,-.55,1],pr:150},leg:{a:[.07,.05,-.18-.02*i],k:[.12,-.1,1],pf:88}})));
R('roz-kanapa',-1.25,{mat:1,box:[0,0,-.62,.8,.42,.4]},2.2,[28,2].map(r=>pose({pel:[0,.46,-.08],rot:[r,0,0],arm:{u:[.3,-1,.4],f:[-.3,-.5,1],pr:140},legL:{on:[.1,.34],k:[.05,.6,1]},legR:{fr:'w',t:[.04,-1,-.12],s:[.0,.95,-.42],k:[0,-.2,1],pf:45}})));
{const hd={fr:'w',h:[.06,.42,.05],e:[1,.2,-.4],pr:120,g:.5};R('roz-posladek-kolano',-.7,FLO,2.2,[[.0,1,.0],[-.42,.95,-.35]].map(t=>su({legL:{fr:'w',t:[.07,-.02,1],s:[.05,-.03,1],k:[.05,1,0],pf:20},legR:{fr:'w',t,s:[-.3,-.05,1],k:[0,1,0],pf:10},armL:{...hd,h:[.02,.44,t[2]*.3+.12]},armR:{...hd,h:[.05,.4,t[2]*.3+.12]}})));
R('roz-kolana-klatka',-1.3,FLO,2.2,[[.1,1,-.1],[.13,.72,-.72]].map((t,i)=>su({rot:[-90-8*i,0,0],lum:[6*i,0,0],leg:{fr:'w',t,s:[.02,-.1,1],k:[0,1,0],pf:15},arm:{...hd,h:[.13,.5-.1*i,.12-.24*i]}})));}
{const N={fr:'w',a:[.24,.075,.42],k:[.35,1,.1],pf:5},F=(t,s,k)=>({fr:'w',t,s,k,pf:10}),l=F([.85,.02,.55],[-.75,-.1,.75],[1,.3,.2]),i=F([-.05,.1,1],[.85,-.18,-.1],[-.4,.3,1]),z=(a,b)=>LS({rot:[-20,0,0],legL:a,legR:b});add('przejscia-9090',-.4,FLO,1.3,[z(N,N),z(l,i),z(N,N),z(i,l)],{r:1});
R('rotacja-9090',-.5,FLO,2.2,[4,40].map(r=>pose({pel:[0,.13,0],rot:[r,0,0],lum:[4,0,0],legL:F([.35,-.02,1],[-1,-.03,.15],[1,.2,.3]),legR:F([1,-.02,.15],[.15,-.05,-1],[.3,.2,1]),arm:{fr:'w',h:[.2,.05,r>9?.62:.34],palm:[0,-1,0],fin:[0,0,1],e:[1,0,-.6]}})));}
{const k=a=>{const x=Math.sin(a)*.09,z=Math.cos(a)*.08;return st({pel:[x,.845,z-.01],rot:[-z*110,x*90,0],lum:[z*60,-x*50,0],tho:[z*60,-x*50,0],arm:HIP,leg:{on:[.13,-.036]}})};add('krazenia-bioder',-.4,{},.42,[0,1,2,3,4,5,6,7].map(i=>k(i*Math.PI/4)),{r:1,c:1});}
{const k=(t,s,kk)=>st({arm:HIP,legR:{t,s,k:kk||[0,0,1],pf:20}}),a=k([.03,-1,.14],[.02,-1,-.3]),b=k([.05,.02,1],[.03,-1,.0]),c=k([1,-.02,.25],[.1,-1,-.1],[.6,0,1]),d=k([.35,-1,-.35],[.1,-.35,-1]);add('mob-biodra',-.5,{},.8,[a,b,c,d],{r:1});}
R('roz-tfl',.1,{wallX:-.62},2.2,[0,1].map(i=>pose({pel:[-.05-.09*i,.85,-.01],rot:[0,2+5*i,0],tho:[0,4+7*i,0],armR:{fr:'w',h:[.58,1.25,.05],palm:[1,0,0],fin:[0,1,0],e:[0,-1,-.3]},armL:HIP,legL:{on:[-.04,.1],yaw:2},legR:{on:[-.1,-.16],yaw:0}})));
{const f={fr:'w',h:[.06,.13,.36],e:[1,0,-.3],pr:60,g:.6};R('motyl',-.35,FLO,2.2,[[.7,1,.2],[1,.24,.2]].map((k,i)=>pose({pel:[0,.12,0],rot:[10+10*i,0,0],arm:f,leg:{a:[.035,.075,.36],k,pf:15}})));}
R('zaba',-2.5,FLO,2.4,[[.4,-.02],[.29,-.2]].map(([y,z],i)=>pose({pel:[0,y,z],rot:[84+8*i,0,0],hd:[-8,0,0],leg:{fr:'w',t:[1,i?-.34:-.62,.22],s:[.02,-.06,-1],k:[.4,-.2,1],pf:40,fy:35},arm:{fr:'w',u:[.12,-1,.1],f:[-.12,.05,1],pr:165,g:.05,e:[.2,-1,-.1]}})));
R('roz-przyw-siad',-.5,FLO,2.2,[4,38].map((r,i)=>pose({pel:[0,.12,0],rot:[r,0,0],lum:[5,0,0],leg:{fr:'w',t:[.85,-.02,.7],s:[.85,-.07,.7],k:[.3,1,0],pf:0},arm:{fr:'w',h:[.14,.05,.42+.26*i],palm:[0,-1,0],fin:[0,0,1],e:[1,0,-.6]}})));
R('roz-przyw-wykrok',-.15,{},2.2,[[0,.77,-.02],[.24,.56,-.14]].map((p,i)=>pose({pel:p,rot:[8+22*i,0,0],arm:{h:[.05,1.2,.22],e:[1,-.6,0],pr:90,g:.4},legL:{on:[.4,-.036],yaw:16,k:[.3,0,1]},legR:{on:[.4,-.036],yaw:10,k:[.2,0,1]}})));
for(const id of ['roz-tyl-lezac','roz-tyl-otwarta'])R(id,-1.2,{mat:1,band:[['l','fr'],['r','fr']]},2.2,[[.04,.42,1],[.04,1,.1]].map((t,i)=>su({legL:{fr:'w',t:[.07,-.02,1],s:[.05,-.03,1],k:[.05,1,0],pf:15},legR:{fr:'w',t,s:t,k:[0,1,.2],pf:-5},arm:{fr:'w',h:[.1,.42+.06*i,.02],e:[1,-.3,-.4],pr:90,g:1}})));
R('roz-tyl-stojac',-1.3,{},2.2,[[12,.84,-.06],[54,.78,-.17]].map(([r,y,z],i)=>pose({pel:[0,y,z],rot:[r,0,0],hd:[-10,0,0],arm:{fr:'w',h:[.12,i?.62:.8,i?.12:.1],e:[.8,.2,-1],pr:150,g:.2},legL:{on:[.09,-.12],k:[.1,0,1]},legR:{a:[.09,.075,.3],k:[0,.6,1],pf:-14}})));
{const l={fr:'w',t:[.62,.04,.8],s:[.8,-.02,-.62],k:[.3,0,1],pf:15},ll={fr:'w',t:[-.62,-.02,.8],s:[-.8,-.02,-.62],k:[-.3,0,1],pf:15},k=(tw,u)=>SL({tho:[0,0,-tw*.7],lum:[0,0,-tw*.2],hd:[0,-14,-tw*.5],legL:ll,legR:l,armL:{fr:'w',u:[.0,.06,1],f:[0,.04,1],pr:90},armR:{fr:'w',u,f:u,pr:90,e:[0,-1,0]}});add('rotacja-piersiowa',.35,FLO,1.2,[k(0,[.02,-.1,1]),k(24,[.02,1,.35]),k(52,[-.05,.35,-1]),k(24,[.02,1,.35])],{r:1,side:1});}
R('roz-nawlekanie',-.9,FLO,2.2,[qu({}),qu({pel:[0,.475,-.05],rot:[92,0,0],lum:[0,0,10],tho:[6,0,36],hd:[0,0,14],armL:{fr:'w',h:[.2,.04,.62],...DL,e:[.8,.2,-.6]},armR:{fr:'w',u:[-.75,-.45,.28],f:[-1,.03,.2],pr:20,e:[0,-1,-.4]}})]);
{const k=(l,t)=>seat({tho:[t,0,0],lum:[l,0,0],hd:[t*.6,0,0],arm:{h:[.09,1.56,-.06],e:[1,.1,.1],pr:90}});add('roz-piersiowy',-1.2,{...SB,back:1},1.4,[k(2,8),k(0,-17)],{r:1});}
R('roz-objecie',-.4,{},2.2,[0,1].map(i=>st({tho:[4+14*i,0,0],hd:[6+12*i,0,0],arm:{u:[-.05-.12*i,-.18,1],f:[-1,.22,-.15],pr:120,e:[.6,-1,0],gir:[0,4+8*i]}})));
R('roz-najszersze',-1.25,{mat:1,box:[0,0,.72,.8,.42,.4]},2.2,[[.45,-.06,72],[.37,-.24,94]].map(([y,z,r])=>pose({pel:[0,y,z],rot:[r,0,0],hd:[4,0,0],arm:{fr:'w',h:[.15,.465,.58],...DL,e:[1,-.3,0]},leg:{fr:'w',a:[.06,.07,-.44],k:[.05,-.3,1],pf:75}})));
{const F={fr:'w',t:[.06,-.03,1],s:[.05,-.03,1],k:[.05,1,0]};R('roz-cale',-1.25,FLO,2,[su({leg:{...F,pf:10},arm:{fr:'w',u:[.5,.1,-1],f:[.3,.05,-1],pr:90,e:[1,0,.2]}}),su({lum:[-4,0,0],tho:[-4,0,0],leg:{...F,pf:45},arm:{fr:'w',u:[.14,.03,-1],f:[.05,.0,-1],pr:90,e:[1,0,.2],gir:[10,0]}})]);
add('mob-kolana',-1.35,FLO,1.4,[.77,.27].map(z=>su({legL:{...F,pf:20},legR:{a:[.08,.07,z],k:[.03,1,.1],pf:5}})),{r:1});}
R('roz-bark',-.3,{},2.2,[[-.45,-.1,.9],[-.85,-.02,.5]].map(u=>st({armR:{u,f:[u[0]-.1,.02,u[2]*.6],pr:170,e:[0,-1,0]},armL:{h:[-.02,1.27,.27],e:[.6,-1,.1],pr:80,g:.4}})));
R('roz-spiacy',.35,FLO,2.2,[[-1,.0,.1],[-.38,-.92,.05]].map(f=>SL({rot:[0,82,0],legL:{fr:'w',t:[-.75,-.02,.66],s:[-.75,-.03,-.6],k:[-.3,0,1]},legR:{fr:'w',t:[.75,.04,.66],s:[.75,-.03,-.6],k:[.3,0,1]},armL:{u:[.06,.02,1],f,pr:160,e:[1,0,0]},armR:{u:[-.35,-.25,.9],f:[-.5,f[1]*.5-.1,.4],pr:160,g:.3}})),{side:1,fo:['lokiec.l',3,1.2]});
R('roz-rotacja-zew',-.4,{door:.18},2.2,[[.45,.03,.9],[.98,.03,.3]].map((f,i)=>st({rot:[0,0,i*14],armL:HIP,armR:{u:[.12,-1,.02],f,pr:90,e:[0,0,-1]}})));
R('roz-biceps',2.5,{wallX:-.66},2.2,[[.85,-.4,-.25],[.72,-.38,-.72]].map((u,i)=>st({rot:[0,0,i*16],armL:HIP,armR:{u,f:u,pr:165,e:[0,-1,.2],gir:[0,-8]}})));
R('roz-triceps',-2.6,{},2.2,[[.35,1,.3],[.1,1,.02]].map((u,i)=>st({armR:{u,f:[-.32,-1,-.32],pr:90,e:[.2,1,.2]},armL:{h:[-.02-.1*i,1.68,-.02],e:[1,.5,0],pr:120,g:.5}})));
{const k=(pr,wr)=>st({armR:{u:[.0,-.28,1],f:[-.05,-.05,1],pr,wr,e:[0,-1,0]},armL:{h:[-.13,1.2,.5],e:[1,-.8,0],pr:90,g:.5}}),F={fo:['dlon.r',2.1,1.3]};R('roz-nadgarstek-zg',-.9,{},2.2,[k(5,-18),k(5,-68)],F);R('roz-nadgarstek-pr',-.9,{},2.2,[k(172,16),k(172,70)],F);}
{const k=(w,p)=>st({arm:{u:[.12,-1,.12],f:[-.05,.12,1],pr:p,wr:w,g:.35}});add('krazenia-nadgarstkow',-.7,{},.4,[k(38,90),k(4,122),k(-36,90),k(4,58)],{r:1,c:1,fo:['dlon.r',2]});}
{const k=(x,y,z)=>st({arm:{u:[x,y,z],f:[x*.8,y,z+.1],pr:90,e:[1,-.2,-.4]}});add('krazenia-ramion',-.8,{},.5,[k(.15,-1,.1),k(.12,-.1,1),k(.2,1,.25),k(.95,.35,-.25),k(.7,-.7,-.35)],{r:1,c:1});}
{const k=(u,f)=>pose({pel:[0,.85,-.02],leg:{on:[.1,.08],k:[.05,0,1]},arm:{u,f,palm:[0,0,1],fin:[0,1,0],e:[1,-1,-.1],gir:[0,-8]}});add('mob-barki',0,{wall:-.17},1.5,[k([.95,-.35,-.06],[.02,1,-.04]),k([.5,1,-.03],[.08,1,.0])],{r:1});}
{const F={fo:['szyja',2.3,1.42]},N={arm:HANG};R('roz-szyja',0,{},2.2,[st({hd:[0,-8,0]}),st({hd:[0,-42,0]})],F);R('roz-dzwigacz',.2,{},2.2,[st({hd:[8,-6,-14]}),st({hd:[38,-20,-40]})],F);R('roz-szyja-przod',-.2,{},2.2,[0,1].map(i=>st({hd:[-4-18*i,-6-24*i,0],armR:{h:[-.02,1.4,.1],e:[1,-.7,0],pr:150}})),F);
add('cofanie-brody',-1.4,{},1,[st({hn:9}),st({hn:-9})],{r:1,...F});add('roz-rotacja-szyi',0,{},1.2,[st({}),st({hd:[0,0,62]}),st({}),st({hd:[0,0,-62]})],{r:1,...F});}
}
