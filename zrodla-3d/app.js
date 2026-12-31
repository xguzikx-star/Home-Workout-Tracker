import {Scene,PerspectiveCamera,WebGLRenderer,BufferGeometry,BufferAttribute,Mesh,MeshStandardMaterial,Color,DirectionalLight,HemisphereLight,Group,Vector3,Vector2,Raycaster,Box3,SRGBColorSpace,ACESFilmicToneMapping,Spherical,CylinderGeometry,BoxGeometry,CircleGeometry,ShaderMaterial,Quaternion} from 'three';
import {rigInit,solve,pose,mix,blendS,unify,gripPoint,point,pivot,FLOOR} from './ruch.js';import {RUCH} from './cwicz.js';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
/* Model 3D w aplikacji. Budowanie: npm ci && python3 buduj.py -> ../model3d.js
   Dane (MUSCLE_DETAIL, EXERCISE_DETAIL, STRETCH, logs, library...) pochodzą z plików aplikacji. */
const BOX=document.querySelector('#m3d'),$=s=>BOX.querySelector(s),$$=s=>BOX.querySelectorAll(s);
const nazwa=id=>nm(libById(id).name),kroki=id=>howOf(libById(id)),D=MUSCLE_DETAIL,EXD=EXERCISE_DETAIL;
// liczby z zapisanych treningów w wybranym okresie
const KEYS=Object.keys(D);let OK='d28',OWN=null,PER=null,ST=null,LOAD={},TOP=1,byTop=[],MODES={},UNK='';
function licz(){PER=OK==='own'?OWN:modelRange(OK);ST=modelStats(PER);LOAD=ST.muscles;TOP=Math.max(1,...KEYS.map(k=>LOAD[k].total));
byTop=[...KEYS].sort((a,b)=>LOAD[b].total-LOAD[a].total);const low=KEYS.filter(k=>!D[k][4]).sort((a,b)=>LOAD[a].total-LOAD[b].total),strong=byTop.filter(k=>LOAD[k].total>=ST.high);
MODES={slabe:ST.count?low.filter(k=>LOAD[k].total<ST.low):[],mocne:strong.length?strong:byTop.filter(k=>LOAD[k].total).slice(0,6),all:byTop};
UNK=ST.unknown.length?`Poza mapą: ${ST.unknown.map(u=>`${esc(u.name)} (${u.n})`).join(', ')}.`:''}
// światło sceny rozjaśnia kolory, dlatego jasne poziomy są przyciemniane, a najciemniejszy zostaje bez zmian
const poziom=i=>new Color(HEAT[i]).offsetHSL(0,[0,.2,0,.2][i],[.02,-.05,.04,-.13][i]);const WEAK=new Color('#ff86a0'),HI=new Color('#86dcca'),HELP=new Color(WORK_COLORS.help);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
let mode='slabe',pick=null,exo=null,lay=0,area='sila',smode='m';const uQ={value:new Float32Array(124)},uD={value:new Float32Array(124)},uA={value:0},uL={value:0},uS={value:0},HID={},SP=STRETCH_PARTS,PEACH=new Color('#ffc874'),PEACH2=new Color('#a8723f');let zM=0,sT=0,jt=null,te8=null,aS=null;
const cv=$('#c'),box=$('#scena');let R;
try{R=new WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'high-performance'})}catch(e){$('#lad').textContent='Ta przeglądarka nie pokazuje grafiki 3D.';throw e}
R.outputColorSpace=SRGBColorSpace;R.toneMapping=ACESFilmicToneMapping;R.toneMappingExposure=1.08;
const S=new Scene(),cam=new PerspectiveCamera(24,1,.05,20),root=new Group();S.add(root);
S.add(new HemisphereLight('#ffe9ea','#142428',.95));
const L=(c,i,x,y,z)=>{const l=new DirectionalLight(c,i);l.position.set(x,y,z);cam.add(l);return l};S.add(cam);
L('#fff4f0',3.6,-1.9,2.1,1.0);L('#ffb3bd',1.7,2.6,.8,-1.9);L('#7fd6cf',1.9,-2.6,.3,-2.2);
const oc=new OrbitControls(cam,cv);Object.assign(oc,{enableDamping:true,dampingFactor:.08,enablePan:true,screenSpacePanning:true,panSpeed:1,rotateSpeed:.9,zoomSpeed:.9,minPolarAngle:.5,maxPolarAngle:2.2,autoRotate:!still,autoRotateSpeed:1.1});
let ORD=[];const NC=64;
const centers={},tar=Array.from({length:NC},()=>({c:new Color(),a:0,p:0})),cur=Array.from({length:NC},()=>[0,0,0,0]),uC={value:new Float32Array(NC*4)};let body=null,ids=null,H=1.72,full=5;
const fix=m=>{m.onBeforeCompile=s=>{s.uniforms.uC=uC;s.uniforms.uL=uL;s.uniforms.uS=uS;s.uniforms.uQ=uQ;s.uniforms.uD=uD;s.uniforms.uA=uA;
s.vertexShader='attribute vec4 aI,aW;uniform vec4 uQ[31],uD[31];uniform float uA;vec4 gQ,gD;vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}vec3 dt(vec4 q,vec4 d){return 2.*(q.w*d.xyz-d.w*q.xyz+cross(q.xyz,d.xyz));}vec3 lin(vec3 v){vec3 r=vec3(0.);for(int i=0;i<4;i++){float w=i==0?aW.x:i==1?aW.y:i==2?aW.z:aW.w;if(w<.002)continue;int j=int((i==0?aI.x-64.:i==1?aI.y:i==2?aI.z:aI.w)+.5);r+=w*(qr(uQ[j],v)+dt(uQ[j],uD[j]));}return r;}void dq(){int i0=int(aI.x+.5);if(i0>63)i0-=64;vec4 q0=uQ[i0];gQ=q0*aW.x;gD=uD[i0]*aW.x;for(int i=1;i<4;i++){float w=i==1?aW.y:i==2?aW.z:aW.w;if(w<.002)continue;int j=int((i==1?aI.y:i==2?aI.z:aI.w)+.5);vec4 q=uQ[j];float g=dot(q,q0)<0.?-w:w;gQ+=q*g;gD+=uD[j]*g;}float l=length(gQ);gQ/=l;gD/=l;}vec3 dqr(vec3 v){return v+2.*cross(gQ.xyz,cross(gQ.xyz,v)+gQ.w*v);}\nattribute float aS;varying float vS,vP,vY;attribute vec2 aL;uniform float uL;attribute vec3 aF;uniform vec4 uC[64];varying vec4 vM;varying vec3 vF;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nif(uA>.5){dq();objectNormal=dqr(objectNormal);}').replace('#include <project_vertex>','#include <project_vertex>\nvS=aS;vP=aL.y>4.5?0.:clamp(uL-aL.y+1.,0.,1.);vY=.5-position.y/'+H.toFixed(3)+';if(uL<aL.x-.999||uL>aL.y-.001)gl_Position=vec4(2.,2.,2.,1.);').replace('#include <begin_vertex>','#include <begin_vertex>\nif(uA>.5)transformed=aI.x>63.5?lin(position):dqr(position)+2.*(gQ.w*gD.xyz-gD.w*gQ.xyz+cross(gQ.xyz,gD.xyz));\nvM=uC[int(aF.x+.5)];vF=aF;');
s.fragmentShader='uniform float uS;varying float vS,vP,vY;varying vec4 vM;varying vec3 vF;const float eyeId='+(ORD.length-1.5).toFixed(1)+';\n'+s.fragmentShader.replace('#include <color_fragment>',`if(vP>0.){float n=fract(sin(dot(floor(gl_FragCoord.xy*.5),vec2(12.9898,78.233)))*43758.5453);if(vY*.86+n*.14<vP)discard;}
float te=smoothstep(.36,.64,vF.y),ao=vF.z;vec3 b=mix(vec3(.185,.070,.094),vM.rgb,vM.a);vec3 iv=vec3(.46,.345,.30);
b=mix(b,mix(iv,iv*.82+vM.rgb*.10,vM.a),te);b=mix(b,vec3(1.,.56,.17),clamp(vS*uS,0.,1.));if(vF.x>eyeId)b=vec3(.17,.115,.12);
diffuseColor.rgb=b*mix(vec3(.10,.045,.065),vec3(1.),pow(ao,1.25));`)
.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vF.x>eyeId?.40:mix(.44,.55,te);')
.replace('#include <opaque_fragment>','float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.8);outgoingLight+=diffuseColor.rgb*fr*.7+vec3(1.,.80,.80)*fr*.07;\n#include <opaque_fragment>')};return m};
const MID=['kg','kd','mw','bz','sw','po','cg','cs','cd','ro','dz','ns','pg','cl','pw','ps','pm','gr','ob','pu','bd','aw','pr','td','br','pl','pi','zb','kw'];let lv=null;let aos=null;const layerAO=()=>{if(!aos)return;const A=body.geometry.attributes.aF,V=A.count,o=lay*V;for(let i=0;i<V;i++)A.array[i*3+2]=aos[o+i]/255;A.needsUpdate=true},layer=()=>{uL.value=lay;layerAO()};
async function pobierz(){const res=await fetch('cialo-8.bin');if(!res.ok)throw new Error('sieć');
const rd=res.body.getReader(),all=4361160,parts=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;const l=$('#lad');if(l)l.textContent=`Wczytuję sylwetkę… ${Math.min(99,Math.round(n/all*100))}%`}
const b=new Blob(parts),h=new Uint8Array(await b.slice(0,2).arrayBuffer());
return h[0]===31&&h[1]===139?new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b.arrayBuffer()}
async function load(){
const buf=await pobierz();
const n=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))),o0=4+n;ORD=h.ord;
let o=o0;const V=h.v,tk=(T,k)=>{const x=new T(buf.slice(o,o+k*T.BYTES_PER_ELEMENT));o+=k*T.BYTES_PER_ELEMENT;return x};
const q=tk(Uint16Array,V*3);if(V%2)o+=2;const ix=tk(Uint32Array,h.t*3),nn=tk(Int8Array,V*3),AO=tk(Uint8Array,V*5);ids=tk(Uint8Array,V);const te=tk(Uint8Array,V),l0=tk(Uint8Array,V),l1=tk(Uint8Array,V),aSI=tk(Uint8Array,V*4),aSW=tk(Uint8Array,V*4);lv=new Float32Array(V*2);for(let i=0;i<V;i++){lv[i*2]=l0[i];lv[i*2+1]=l1[i];const n=ORD[ids[i]];if(l1[i]>(HID[n]||0))HID[n]=l1[i]}
const pos=new Float32Array(V*3),nor=new Float32Array(V*3),aF=new Float32Array(V*3),d=i=>h.hi[i]-h.lo[i],sum={};
const my=zM=(h.hi[2]+h.lo[2])/2;H=d(2);
for(let i=0;i<V;i++){const j=i*3,x=q[j]/65535*d(0)+h.lo[0],y=q[j+1]/65535*d(1)+h.lo[1],z=q[j+2]/65535*d(2)+h.lo[2]-my;pos[j]=x;pos[j+1]=z;pos[j+2]=-y;nor[j]=nn[j]/127;nor[j+1]=nn[j+2]/127;nor[j+2]=-nn[j+1]/127;
aF[j]=ids[i];aF[j+1]=te[i]/255;aF[j+2]=AO[i]/255;
const n=ORD[ids[i]];if((D[n]||SP[n])&&(x<=0||MID.includes(n)||['kk','tlf'].includes(n))){const u=sum[n]||=[0,0,0,0];u[0]+=x;u[1]+=z;u[2]-=y;u[3]++}}
for(const n in sum){const u=sum[n];centers[n]=new Vector3(u[0]/u[3],u[1]/u[3],u[2]/u[3])}
const g=new BufferGeometry();for(const [n,A] of [['position',pos],['normal',nor],['aF',aF]])g.setAttribute(n,new BufferAttribute(A,3));g.setAttribute('aL',new BufferAttribute(lv,2));aS=new BufferAttribute(new Uint8Array(V),1,true);g.setAttribute('aS',aS);g.setAttribute('aI',new BufferAttribute(aSI,4));g.setAttribute('aW',new BufferAttribute(aSW,4,true));SEGS=rigInit(h.rig,zM,h.lo[2]);jt=h.jt;te8=te;g.setIndex(new BufferAttribute(ix,1));
body=new Mesh(g,fix(new MeshStandardMaterial({color:'#fff',roughness:.5,metalness:0})));root.add(body);body.frustumCulled=false;aos=AO;layer();
size();home(true);$('#lad').remove();ready=true;BOX.dataset.gotowe=1}
function size(){const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;R.setPixelRatio(Math.min(devicePixelRatio,2));R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();const t=Math.tan(cam.fov*Math.PI/360);full=Math.max(H*1.05/2/t,.72/2/t/cam.aspect);oc.minDistance=full*.16;oc.maxDistance=full*2.4}
let fly=null;
const go=(target,dist,th,ph=1.5)=>{const s=new Spherical().setFromVector3(cam.position.clone().sub(oc.target));let dt=th-s.theta;dt=Math.atan2(Math.sin(dt),Math.cos(dt));fly={t:0,a:oc.target.clone(),b:target,s0:s.clone(),dt,ph,dist};if(still)fly.t=1};
const home=now=>{if(now){oc.target.set(0,0,0);cam.position.set(0,.06*full,full);oc.update()}else go(new Vector3(),full,Math.abs(oc.getAzimuthalAngle())>1.57?Math.PI:0)};
const VIEW={kg: [0, 0.42], kd: [0, 0.45], mw: [0, 0.42], zb: [-1.2, 0.42], bp: [-0.35, 0.42], bb: [-1.2, 0.42], bt: [-2.5, 0.42], bi: [-0.3, 0.4], ra: [-0.8, 0.4], kr: [-0.15, 0.36], tl: [-2.6, 0.4], tb: [-2.2, 0.4], rr: [-0.9, 0.42], nw: [-0.5, 0.4], zn: [-0.2, 0.42], pn: [-2.6, 0.42], bz: [0, 0.5], sk: [-0.7, 0.5], sw: [-0.6, 0.5], po: [-0.2, 0.5], cg: [3.14, 0.45], cs: [3.14, 0.45], cd: [3.14, 0.48], ro: [3.14, 0.42], dz: [3.14, 0.4], ns: [3.14, 0.55], ow: [-2.7, 0.4], rt: [-2.7, 0.42], nd: [-2.9, 0.38], pd: [-0.5, 0.38], pg: [3.14, 0.6], cl: [3.14, 0.42], pw: [3.14, 0.48], ps: [-2.3, 0.45], pm: [-2.2, 0.42], gr: [-2.8, 0.4], ob: [-0.4, 0.55], pu: [-0.1, 0.55], bd: [-0.2, 0.5], kw: [-0.1, 0.6], tf: [-1.1, 0.45], aw: [3.14, 0.5], pr: [0.12, 0.5], td: [3.14, 0.55], dk: [-2.5, 0.45], br: [3.14, 0.5], pl: [-2.6, 0.5], pt: [3.14, 0.45], zp: [3.14, 0.45], pi: [-0.3, 0.5], pp: [-0.7, 0.45], st: [-1.4, 0.5]};
const vis=(k,l)=>l>=D[k][3]&&l<(HID[k]||5);
function choose(k,keep){if(pick===k){pick=null;home();return set()}pick=k;exo=null;$('#cw').value='';oc.autoRotate=false;if(SP[k]&&SP[k][1]!=='m')mask(k);if(!keep)setLay(D[k]?D[k][3]:SP[k][3]);
const V0=VIEW[k]||VP[k],c=centers[k].clone();if(MID.includes(k)&&!['ps','zb'].includes(k))c.x=0;else c.x*=.75;go(c,full*V0[1],V0[0],V0[2]);set()}
const LNAME=['Powierzchnia','Pod spodem','Głębiej','Głęboko','Najgłębiej'];let drag=false,dymT=0,aoL=0;
const thumb=()=>{$('#galka').style.transform=`translateY(${uL.value*41}px)`};
const aoSet=l=>{if(l!==aoL){aoL=l;const k=lay;lay=l;layerAO();lay=k}};
const hideDym=()=>{dymT=setTimeout(()=>$('#dym').classList.add('znik'),900)};
function setLay(v,say){lay=v;const S=$('#suw');S.setAttribute('aria-valuenow',v+1);S.setAttribute('aria-valuetext',LNAME[v]);if(say){$('#dym').textContent=LNAME[v];$('#dym').style.top=S.offsetTop-S.offsetHeight/2+8+v*41+'px';$('#dym').classList.remove('znik');clearTimeout(dymT);if(!drag)hideDym()}}
const num=n=>String(n).replace('.',','),ser=n=>!Number.isInteger(n)?'serii':n===1?'seria':n%10>1&&n%10<5&&(n<10||n>20)?'serie':'serii';
const low1=s=>s[0].toLowerCase()+s.slice(1);
// maska okolicy na wierzchołkach: ścięgna i stawy
const T_OF={tud:['td','dk'],prt:['pr','aw'],pkt:['kg','kd'],bic:['bi'],rot:['rt','nd','pd'],znt:['zn'],pnt:['pn'],wrz:['pu','ob'],tlf:['ns']},WHOLE=['ach','apo','wrz','itb','tlf'],mc={};
const dist2=(P,i,c)=>{const dx=Math.abs(P[i*3])-Math.abs(c[0]),dy=P[i*3+1]-c[1],dz=P[i*3+2]-c[2];return dx*dx+dy*dy+dz*dz};
const jc=k=>jt[k][0].map(p=>[p[0],p[2]-zM,-p[1]]);
function mask(k){if(mc[k])return mc[k];const P=body.geometry.attributes.position.array,n=ids.length,M=new Uint8Array(n);let sx=0,sy=0,sz=0,sw=0;
if(jt[k]){const C=jc(k),r=jt[k][1];for(let i=0;i<n;i++){let d=9;for(const c of C)d=Math.min(d,dist2(P,i,c));d=Math.sqrt(d)/r;M[i]=d<1?255*Math.min(1,(1-d)*2.6):0}}
else{const G=(T_OF[k]||[]).map(x=>ORD.indexOf(x)),W=WHOLE.includes(k)?ORD.indexOf(k):-1,near={wrz:['kolano',.12],prt:['biodro',.1],pkt:['bark',.13]}[k],c=near&&jc(near[0])[0];
for(let i=0;i<n;i++){let v=0;if(ids[i]===W)v=1;else if(G.includes(ids[i])){v=Math.min(1,Math.max(0,(te8[i]/255-.38)*4));if(c&&v)v*=Math.max(0,Math.min(1,(1-Math.sqrt(dist2(P,i,c))/near[1])*5));if(k==='pkt'&&Math.abs(P[i*3])<.115)v=0;if(k==='tlf'&&(Math.abs(P[i*3])>.11||P[i*3+1]>jc('piersiowy')[0][1]))v=0;if(k==='prt'&&P[i*3+1]<c[1]-.075)v=0}M[i]=v*255}}
for(let i=0;i<n;i++)if(M[i]>90&&P[i*3]<=0){sx+=P[i*3];sy+=P[i*3+1];sz+=P[i*3+2];sw++}
centers[k]=new Vector3(sx/sw,sy/sw,sz/sw);if(['szyja','piersiowy','ledzwie','tlf'].includes(k))centers[k].x=0;return mc[k]=M}
function glow(l){if(!l.length){sT=0;return}const A=aS.array;A.fill(0);for(const [k,f] of l){const M=mask(k);for(let i=0;i<A.length;i++){const v=M[i]*f;if(v>A[i])A[i]=v}}aS.needsUpdate=true;sT=1}
const VP={mo:[-.7,.36],kk:[3.14,.36],ach:[-2.7,.42],apo:[2.9,.3,2.75],wrz:[-.35,.38],tud:[-2.8,.55],prt:[-.1,.42],itb:[-1.35,.62],tlf:[3.14,.5],pkt:[-.6,.38],bic:[-.4,.42],rot:[-2.6,.36],znt:[-.2,.42],pnt:[-2.6,.42],szyja:[-2.5,.36],piersiowy:[-2.7,.5],ledzwie:[-2.7,.42],bark:[-.6,.38],lokiec:[-1,.34],nadgarstek:[-.6,.32],biodro:[-.5,.42],kolano:[-.6,.36],skok:[-1.2,.34],paluch:[-.6,.3,1.05]};
const hist=id=>{const l=historyOf(id),x=l[l.length-1],live=!!draft&&!PAGES[view]&&!!view;return `<button class="hi" data-h="${id}" ${live?'disabled':''}><span class="nm">Twoja historia</span><span class="n">${x?`${dateText(x.day)}<br>${x.sets.length?esc(setsLine(x)):'inny wariant'}`:'Jeszcze bez zapisanych serii'}</span></button>`};
const kind=k=>SP[k]?SP[k][1]:'m',nameOf=k=>(D[k]||SP[k])[0],plur=n=>n===1?'ćwiczenie':n%10>1&&n%10<5&&(n<10||n>20)?'ćwiczenia':'ćwiczeń';
const HAS=k=>stretchesFor(k).filter(id=>!STRETCH[id].help.includes(k)).length;
const SM=[...KEYS.filter(k=>HAS(k)),'mo','kk'],SS=Object.keys(SP).filter(k=>SP[k][1]==='s'),SJ=Object.keys(SP).filter(k=>SP[k][1]==='j');
const NOSTR={po:'Tego mięśnia nie rozciąga się osobno. Lepiej go wzmacniać.'};
function setR(){const T0=tar.map(t=>{t.a=0;t.p=0;return t}),put=(k,c,p=0)=>{const i=ORD.indexOf(k);if(i<0)return;const t=T0[i];t.c.copy(c);t.a=1;t.p=p};let G=[],txt='',html='';
const tile=(k,sub)=>`<button data-k="${k}"><span class="nm">${nameOf(k)}</span><span class="n">${sub}</span></button>`;
if(exo){const x=STRETCH[exo];x.help.forEach(k=>put(k,PEACH2));x.main.forEach(k=>put(k,PEACH,.35));G=[...x.tendons,...x.joints].map(k=>[k,1]);
txt=`<b>${nazwa(exo)}</b><br>${stretchDose(exo)}`;
html=`<div class="jak"><ol>${kroki(exo).map(t=>`<li>${esc(t)}</li>`).join('')}</ol></div>`+[...x.main.map(k=>[k,'mocno']),...x.help.map(k=>[k,'lekko']),...x.tendons.map(k=>[k,'ścięgno']),...x.joints.map(k=>[k,'staw'])].map(([k,t])=>tile(k,t)).join('')+hist(exo)}
else if(pick){const l=stretchesFor(pick),kd=kind(pick);if(kd==='m')put(pick,PEACH,.35);else G=[[pick,1]];
txt=`<b>${nameOf(pick)}</b><br><span class="rola">${l.length?(D[pick]||SP[pick])[2]:NOSTR[pick]||'Nie mam dla niego osobnego rozciągania. Pracuje przy innych ćwiczeniach.'}</span>`;
html=l.map(id=>`<button data-e="${id}"><span class="nm">${nazwa(id)}</span><span class="n">${stretchDose(id)}${STRETCH[id].help.includes(pick)?', lekko':''}</span></button>`).join('')}
else{const w=k=>D[k]?LOAD[k].total:-1,l={m:[...SM].sort((a,b)=>w(b)-w(a)),s:SS,j:SJ}[smode];if(smode==='m')l.forEach(k=>put(k,PEACH2.clone().lerp(PEACH,D[k]?LOAD[k].total/TOP:.2)));else G=l.map(k=>[k,1]);
txt={m:(ST.count?`Najjaśniejsze pracowały najwięcej ${PER.at}.<br>`:'')+'Dotknij mięśnia, aby zobaczyć rozciąganie.',s:'Ścięgno rozciąga się razem z mięśniem.<br>Dotknij miejsca, aby zobaczyć ćwiczenia.',j:'Dotknij stawu, aby zobaczyć ćwiczenia<br>na jego ruchomość.'}[smode];
html=l.map(k=>tile(k,`${stretchesFor(k).length} ${plur(stretchesFor(k).length)}`)).join('')}
glow(G);$('#tekst').innerHTML=txt;const K=$('#kafle');K.innerHTML=html;K.scrollLeft=0;$('#cala').hidden=!pick&&!exo&&!zoomed()}
const SEG={sila:[['slabe','Zaniedbane'],['mocne','Mocne'],['all','Wszystkie']],roz:[['m','Mięśnie'],['s','Ścięgna'],['j','Stawy']]};
function seg(){$('#tryby').innerHTML=SEG[area].map(([k,n])=>`<button data-m="${k}">${n}</button>`).join('');for(const b of $$('[data-ar]'))b.setAttribute('aria-pressed',b.dataset.ar===area);$('#stopka').textContent=area==='sila'?'Seria pomocnicza liczy się jako pół.':'Do lekkiego napięcia, nie do bólu.';
const src=area==='sila'?Object.keys(EXD):Object.keys(STRETCH);$('#cw').innerHTML=`<option value="">${area==='sila'?'Sprawdź ćwiczenie':'Wybierz rozciąganie'}</option>`+src.sort((a,b)=>nazwa(a).localeCompare(nazwa(b),'pl')).map(id=>`<option value="${id}">${nazwa(id)}</option>`).join('')}
function okres(){$('#okres').innerHTML=Object.entries(MODEL_RANGES).map(([k,[n]])=>`<option value="${k}" ${k===OK?'selected':''}>${n}</option>`).join('')+(OWN?`<option value="own" ${OK==='own'?'selected':''}>${OWN.name}</option>`:'')}
$('#okres').onchange=e=>{OK=e.target.value;licz();if(!ready)return;set()};
function set(){$('#okres').hidden=!!exo||!!pick||(area==='roz'&&smode!=='m');if((mv?mv.id:null)!==(exo&&RUCH[exo]?exo:null))startMv(exo);for(const b of $$('[data-m]'))b.setAttribute('aria-pressed',!exo&&b.dataset.m===(area==='sila'?mode:smode));if(area==='roz')return setR();sT=0;const T0=tar.map(t=>{t.a=0;t.p=0;return t}),put=(k,c,p=0)=>{const t=T0[ORD.indexOf(k)];t.c.copy(c);t.a=1;t.p=p};
for(const b of $$('[data-m]'))b.setAttribute('aria-pressed',!exo&&b.dataset.m===mode);
const tile=(k,sub)=>{const L=LOAD[k];return `<button data-k="${k}" aria-pressed="${pick===k}"><span class="nm">${D[k][0]}</span>${sub||`<span class="n"><b>${num(L.total)}</b> ${ser(L.total)}</span><i><i style="width:${Math.round(L.total/TOP*100)}%;background:${mode==='slabe'?'#ffa3b4':mode==='all'?HEAT[heatLevel(L.total,TOP)]:'#a5dccf'}"></i></i>`}</button>`};
let txt='',html='';
if(exo){const [m,h]=EXD[exo];h.forEach(k=>put(k,HELP));m.forEach(k=>put(k,HI,.5));txt=`<b>${nazwa(exo)}</b><br>Miętowe: praca główna. Niebieskie: pomocnicza.`;html=[...m.map(k=>[k,'główna praca']),...h.map(k=>[k,'pomocniczo'])].map(([k,t])=>tile(k,`<span class="n">${t}</span>`)).join('')+hist(exo)}
else if(pick){const L=LOAD[pick],l=Object.entries(L.ex).sort((a,b)=>b[1].main-a[1].main||b[1].sets-a[1].sets);put(pick,mode==='slabe'&&MODES.slabe.includes(pick)?WEAK:HI,.5);
txt=`<b>${D[pick][0]}</b>: ${num(L.total)} ${ser(L.total)}${ST.last[pick]?`, ostatnio ${dateText(ST.last[pick])}`:''}<br><span class="rola">${D[pick][2]}</span>`;
const best=Object.keys(EXD).filter(id=>EXD[id][0].includes(pick)&&!L.ex[id]).slice(0,6);
html=l.map(([id,x])=>`<button data-e="${id}"><span class="nm">${nazwa(id)}</span><span class="n"><b>${x.sets}</b> ${x.main?'głównych':'pomocniczych'}</span></button>`).join('')+best.map(id=>`<button data-e="${id}" class="rada"><span class="nm">${nazwa(id)}</span><span class="n">możesz dodać</span></button>`).join('')}
else{const l=MODES[mode];if(mode==='all')KEYS.forEach(k=>ST.count&&put(k,poziom(heatLevel(LOAD[k].total,TOP))));else l.forEach((k,i)=>put(k,mode==='slabe'?WEAK:HI,mode==='slabe'?1:0));
const At=capital(PER.at),tap='<br>Dotknij mięśnia, aby zobaczyć ćwiczenia.';txt=!ST.count?`${At} nie ma zapisanych serii.<br>${ST.lastDay?`Ostatni trening siłowy: ${dateText(ST.lastDay)}. Wybierz dłuższy okres.`:'Liczby pojawią się po pierwszym treningu.'}`:{slabe:l.length?`${At} te mięśnie dostały ${ST.low>1?`mniej niż ${ST.low} ${ser(ST.low)}`:'mniej niż jedną serię'}.${ST.count<3?'<br>Treningów jest jeszcze mało, więc to wstępny obraz.':tap}`:`${At} każdy duży mięsień dostał co najmniej ${ST.low} ${ser(ST.low)}.<br>Nie ma zaniedbanych.`,mocne:`Te mięśnie pracowały najwięcej ${PER.at}.${tap}`,all:`Koral to mało serii, morski średnio, mięta dużo.<br>Okres: ${PER.name.toLowerCase()}.<br>${UNK||'Seria pomocnicza liczy się jako pół.'}`}[mode];html=l.map(k=>tile(k)).join('')}
$('#tekst').innerHTML=txt;const K=$('#kafle');K.innerHTML=html;K.scrollLeft=0;$('#cala').hidden=!pick&&!exo&&!zoomed()}
const zoomed=()=>cam.position.distanceTo(oc.target)<full*.9||oc.target.length()>.02;
// strzałka cofa o jeden krok: ćwiczenie -> mięsień -> cała sylwetka, a dopiero potem zamyka model
let kroczki=[];const strzalka=()=>BOX.querySelector('#wroc').setAttribute('aria-label',kroczki.length?'Wróć do poprzedniego widoku':'Zamknij model'),zapomnij=()=>{kroczki=[];strzalka()};
const zapamietaj=()=>{kroczki.push({pick,exo,lay,x:$('#kafle').scrollLeft});if(kroczki.length>30)kroczki.shift();strzalka()};
function cofnij(){const p=kroczki.pop();if(!p)return false;strzalka();pick=null;exo=null;$('#cw').value='';if(p.exo)showEx(p.exo);else if(p.pick)choose(p.pick,1);else{home();set()}setLay(p.lay);$('#kafle').scrollLeft=p.x;return true}
const showEx=id=>{exo=id;pick=null;oc.autoRotate=false;$('#cw').value=id;const z=area==='roz'?STRETCH[id]:0,E=z?[z.main,z.help]:EXD[id],v=E[0].concat(E[1]),only=z&&z.tendons.concat(z.joints),m=E[0].length?E[0]:v.length?v:only;let bl=0,bn=-1;for(let l=0;l<5;l++){const n=m.filter(k=>(D[k]?vis(k,l):l>=SP[k][3])).length;if(n>bn){bn=n;bl=l}}setLay(bl);const back=m.filter(k=>Math.abs((VIEW[k]||VP[k])[0])>1.57).length>m.length/2;if(!RUCH[id])go(new Vector3(),full,back?Math.PI:0);set()};
$('#cw').onchange=e=>{const v=e.target.value;if(v){zapamietaj();showEx(v)}else{zapomnij();exo=null;set()}};
{const S=$('#suw'),at=e=>{const r=S.getBoundingClientRect();return Math.max(0,Math.min(4,(e.clientY-r.top-24)/41))};
S.addEventListener('pointerdown',e=>{S.setPointerCapture(e.pointerId);drag=true;oc.autoRotate=false;uL.value=at(e);setLay(Math.round(uL.value),1);thumb()});
S.addEventListener('pointermove',e=>{if(!drag)return;uL.value=at(e);setLay(Math.round(uL.value),1);thumb()});
const up=()=>{if(drag){drag=false;hideDym()}};S.addEventListener('pointerup',up);S.addEventListener('pointercancel',up);
S.addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();setLay(Math.max(0,Math.min(4,lay+d)),1)}})}
$('#tryby').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;if(area==='sila')mode=b.dataset.m;else smode=b.dataset.m;zapomnij();if(area==='roz')setLay(b.dataset.m==='j'?3:0);$('#cw').value='';if(pick||exo){pick=null;exo=null;home()}set()};
$('#kafle').onclick=e=>{const b=e.target.closest('[data-k],[data-e],[data-h]');if(!b)return;if(b.dataset.h){BOX.close();sheet.close();A.exopen(b.dataset.h);return}if(b.dataset.k&&b.dataset.k===pick){zapomnij();return choose(pick)}zapamietaj();b.dataset.k?choose(b.dataset.k):showEx(b.dataset.e)};
$('#cala').onclick=()=>{zapomnij();pick=null;exo=null;$('#cw').value='';setLay(area==='roz'&&smode==='j'?3:0);home();set()};
$('#obrot').onclick=()=>{oc.autoRotate=false;if(mv)return go(oc.target.clone(),cam.position.distanceTo(oc.target),oc.getAzimuthalAngle()+Math.PI,1.4);const back=Math.abs(oc.getAzimuthalAngle())<1.57;if(pick){zapomnij();pick=null;set()}go(new Vector3(),full,back?Math.PI:0)};
let dn=null,ly=0,vy=0,locked=false;const near=()=>cam.position.distanceTo(oc.target)<full*.9;
const lock=v=>{locked=v;const p=new Spherical().setFromVector3(cam.position.clone().sub(oc.target)).phi;oc.minPolarAngle=v?p:.5;oc.maxPolarAngle=v?p:2.2};
const slide=d=>{const y=Math.max(-H*.5,Math.min(H*.5,oc.target.y+d)),k=y-oc.target.y;oc.target.y=y;cam.position.y+=k};
const ray=new Raycaster();
// Ruch liczy karta graficzna, więc do rozpoznania dotyku odtwarzamy tu tę samą pozę ciała (te same wzory co w vertexShader)
let pm=null;
function wPozie(){if(uA.value<.5)return body;const g=body.geometry,P=g.attributes.position,I=g.attributes.aI,W=g.attributes.aW,n=P.count,Q=uQ.value,Du=uD.value;
if(!pm){const c=new BufferGeometry();c.setIndex(g.index);c.setAttribute('position',new BufferAttribute(new Float32Array(n*3),3));pm=new Mesh(c,body.material)}
const o=pm.geometry.attributes.position.array,ii=[0,0,0,0],ww=[0,0,0,0];
for(let v=0;v<n;v++){const x=P.getX(v),y=P.getY(v),z=P.getZ(v);let i0=Math.round(I.getX(v));const lin=i0>63;if(lin)i0-=64;ii[0]=i0;ii[1]=Math.round(I.getY(v));ii[2]=Math.round(I.getZ(v));ii[3]=Math.round(I.getW(v));ww[0]=W.getX(v);ww[1]=W.getY(v);ww[2]=W.getZ(v);ww[3]=W.getW(v);
let rx=0,ry=0,rz=0;const obrot=(qx,qy,qz,qw,dx,dy,dz,dw,w)=>{const cx=qy*z-qz*y+qw*x,cy=qz*x-qx*z+qw*y,cz=qx*y-qy*x+qw*z;rx+=w*(x+2*(qy*cz-qz*cy)+2*(qw*dx-dw*qx+qy*dz-qz*dy));ry+=w*(y+2*(qz*cx-qx*cz)+2*(qw*dy-dw*qy+qz*dx-qx*dz));rz+=w*(z+2*(qx*cy-qy*cx)+2*(qw*dz-dw*qz+qx*dy-qy*dx))};
if(lin){for(let i=0;i<4;i++){if(ww[i]<.002)continue;const j=ii[i]*4;obrot(Q[j],Q[j+1],Q[j+2],Q[j+3],Du[j],Du[j+1],Du[j+2],Du[j+3],ww[i])}}
else{const a=ii[0]*4,G=[0,0,0,0,0,0,0,0];for(let i=0;i<4;i++){let w=ww[i];if(i&&w<.002)continue;const j=ii[i]*4;if(i&&Q[j]*Q[a]+Q[j+1]*Q[a+1]+Q[j+2]*Q[a+2]+Q[j+3]*Q[a+3]<0)w=-w;for(let k=0;k<4;k++){G[k]+=Q[j+k]*w;G[4+k]+=Du[j+k]*w}}
const l=Math.hypot(G[0],G[1],G[2],G[3]);obrot(G[0]/l,G[1]/l,G[2]/l,G[3]/l,G[4]/l,G[5]/l,G[6]/l,G[7]/l,1)}
o[v*3]=rx;o[v*3+1]=ry;o[v*3+2]=rz}
pm.geometry.boundingSphere=null;pm.matrixWorld.copy(body.matrixWorld);return pm}
// mięsień (albo ścięgno lub staw) pod palcem
function podPalcem(X,Y){const r=cv.getBoundingClientRect(),M=wPozie();cam.updateMatrixWorld();
// w ruchu łatwo minąć cel o kilka punktów, dlatego sprawdzamy też najbliższe otoczenie
for(const [dx,dy] of mv?[[0,0],[-10,0],[10,0],[0,-10],[0,10]]:[[0,0]]){ray.setFromCamera(new Vector2((X+dx-r.left)/r.width*2-1,1-(Y+dy-r.top)/r.height*2),cam);const h=ray.intersectObject(M,false).find(x=>lay>=lv[x.face.a*2]&&lay<lv[x.face.a*2+1]);if(!h)continue;
const f=h.face,P=M.geometry.attributes.position,q=M.worldToLocal(h.point.clone()),c=[f.a,f.b,f.c].sort((a,b)=>new Vector3().fromBufferAttribute(P,a).distanceToSquared(q)-new Vector3().fromBufferAttribute(P,b).distanceToSquared(q))[0];let nm=ORD[ids[c]];
if(area==='roz'){const L=smode==='s'?SS:smode==='j'?SJ:null;if(L){let bv=60,bk=null;for(const k of L){const m=mask(k)[c];if(m>bv){bv=m;bk=k}}nm=bk}}else if(nm==='ach')nm='br';
if(nm&&(D[nm]||(area==='roz'&&SP[nm])))return nm}return null}
cv.addEventListener('pointerdown',e=>{dn=dn?{multi:1}:{x:e.clientX,y:e.clientY,t:performance.now()};fly=null;oc.autoRotate=false;lock(near());ly=e.clientY;vy=0});
addEventListener('pointermove',e=>{if(!dn||dn.multi||!locked)return;const d=(e.clientY-ly)*2*Math.tan(cam.fov*Math.PI/360)*cam.position.distanceTo(oc.target)/cv.clientHeight;ly=e.clientY;vy=d;slide(d)});
addEventListener('pointercancel',()=>dn=null);
cv.addEventListener('pointerup',e=>{const d=dn;dn=null;if(!d||d.multi||Math.hypot(e.clientX-d.x,e.clientY-d.y)>9||performance.now()-d.t>450)return;
// pokaz zatrzymuje tylko przycisk; dotknięcie mięśnia otwiera jego widok także w trakcie ruchu
const nm=podPalcem(e.clientX,e.clientY);if(nm){if(pick===nm){zapomnij();pick=null;home();set()}else{zapamietaj();choose(nm,1)}}else if(pick){zapomnij();pick=null;home();set()}});
oc.addEventListener('change',()=>{if(!fly)$('#cala').hidden=!pick&&!exo&&!zoomed()});
new ResizeObserver(()=>{if(!body||!box.clientWidth)return;const k=cam.position.distanceTo(oc.target)/full;size();cam.position.sub(oc.target).setLength(full*k).add(oc.target)}).observe(box);
// --- pokaz ruchu
let SEGS=[],mv=null,curS=null,fromS=null,bl=1,play=true,eqG=null;const smooth=t=>t*t*(3-2*t);
const REST=()=>Object.fromEntries(SEGS.map(k=>[k,{q:new Quaternion(),p:pivot(k).clone()}]));
function push(S0){for(let i=0;i<SEGS.length;i++){const {q,p}=S0[SEGS[i]],t=p.clone().sub(pivot(SEGS[i]).clone().applyQuaternion(q)),o=i*4;uQ.value[o]=q.x;uQ.value[o+1]=q.y;uQ.value[o+2]=q.z;uQ.value[o+3]=q.w;
uD.value[o]=.5*(t.x*q.w+t.y*q.z-t.z*q.y);uD.value[o+1]=.5*(-t.x*q.z+t.y*q.w+t.z*q.x);uD.value[o+2]=.5*(t.x*q.y-t.y*q.x+t.z*q.w);uD.value[o+3]=.5*(-t.x*q.x-t.y*q.y-t.z*q.z)}curS=S0}
const stepMix=(a,b,k)=>{const o=mix(a,b,k);for(const n of ['leg.l','leg.r']){const p=a[n].on||(a[n].a&&[a[n].a[0],a[n].a[2]]),q=b[n].on||(b[n].a&&[b[n].a[0],b[n].a[2]]);if(p&&q&&o[n].w!==0){const d=Math.hypot(p[0]-q[0],p[1]-q[1])+Math.abs(a.pel[0]-b.pel[0])*0;if(d>.06){const y=Math.sin(Math.PI*k)*Math.min(.07,d*.3);o[n]={...o[n]};if(o[n].on)o[n].y=(o[n].y||0)+y;else o[n].a=[o[n].a[0],o[n].a[1]+y,o[n].a[2]]}}}return o};
const frameAt=(m,t)=>{if(m.c){const n=m.f.length,c=(t/m.t)%n,i=Math.floor(c);return mix(m.f[i],m.f[(i+1)%n],c-i)}const f=m.f,n=f.length;if(n===2){const c=(t/m.t)%2.5,k=c<1?c:c<1.25?1:c<2.25?2.25-c:0;return mix(f[0],f[1],smooth(k))}if(m.plyn){const c=(t/m.t)%n,i=Math.floor(c),e=x=>i%2?1-Math.cos(x*Math.PI/2):Math.sin(x*Math.PI/2);return stepMix(f[i],f[(i+1)%n],e(c-i))}const c=(t/m.t)%(n*1.15),i=Math.floor(c/1.15),k=Math.min(1,(c-i*1.15));return (m.kr?stepMix:mix)(f[i],f[(i+1)%n],smooth(k))};
const holdAt=(m,t)=>mix(m.f[0],m.f[1],.5+.5*Math.sin(Math.min(1,t/m.t)*Math.PI-Math.PI/2)-(t>m.t?.06*(.5-.5*Math.cos((t-m.t)*1.6)):0));
const poseAt=(m,t)=>solve(m.hold&&m.r?holdAt(m,t):frameAt(m,t));
const M=(c,r=.6,o)=>new MeshStandardMaterial({color:c,roughness:r,metalness:0,...o}),mDb=M('#2a1f29',.45),mGr=M('#ffdcd9',.5),mBand=M('#7fd6c4',.55),mBox=M('#3a2a35',.8),mMat=M('#24474d',.9);
const cyl=(r,h,m,s=20)=>new Mesh(new CylinderGeometry(r,r,h,s),m),upY=new Vector3(0,1,0);
function dumb(){const g=new Group();g.add(cyl(.014,.13,mGr));for(const s of [-1,1]){const a=cyl(.046,.052,mDb,6);a.position.y=s*.085;g.add(a)}return g}
const place=(o,p,a)=>{o.position.copy(p);o.quaternion.setFromUnitVectors(upY,a.clone().normalize())};
const rod=(o,a,b)=>{o.position.copy(a).add(b).multiplyScalar(.5);const d=b.clone().sub(a),l=d.length();o.scale.set(1,l,1);o.quaternion.setFromUnitVectors(upY,d.normalize())};
function gear(m){if(eqG){root.remove(eqG);eqG=null}if(!m)return;const g=eqG=new Group(),F=FLOOR(),s=m.s||{},up=[];root.add(g);
const fl=new Mesh(new CircleGeometry(1.5,48),new ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float d=length(u)*2.;gl_FragColor=vec4(.04,.02,.035,.55*smoothstep(1.,.1,d));}'}));fl.rotation.x=-Math.PI/2;fl.position.y=F-.004;g.add(fl);
if(s.mat){const b=new Mesh(new BoxGeometry(.62,.012,1.85),mMat);b.position.set(0,F-.007,m.mz||0);if(m.side)b.rotation.y=Math.PI/2;g.add(b);if(m.v===0&&!m.r)b.rotation.y=Math.PI/2}
if(s.box){const [x,,z,w,h,d]=s.box,b=new Mesh(new BoxGeometry(w,h,d),mBox);b.position.set(x,F+h/2,z);g.add(b)}
if(s.wall!=null){const b=new Mesh(new BoxGeometry(1.1,2,.04),mBox);b.position.set(0,F+1,s.wall-.02);g.add(b)}
if(s.door!=null)for(const x of [-1,1]){const b=new Mesh(new BoxGeometry(.09,2.05,.1),mBox);b.position.set(x*.5,F+1.02,s.door);g.add(b)}
const sd=s.db===2?['.l','.r']:s.db==='r'?['.r']:[];for(const x of sd){const d=dumb();g.add(d);up.push(S0=>{const q=gripPoint(S0,x);place(d,q.p,q.a)})}
if(s.dbC||s.dbV||s.dbH){const d=dumb();d.scale.setScalar(1.25);g.add(d);up.push(S0=>{const a=gripPoint(S0,'.l').p,b=gripPoint(S0,'.r').p,c=a.clone().add(b).multiplyScalar(.5);place(d,s.dbH?point(S0,'miednica',pivot('miednica').clone().add(new Vector3(0,.05,.155))):s.dbV?c.add(new Vector3(0,-.03,0)):c,s.dbH?new Vector3(1,0,0):s.dbV?upY:upY.clone().applyQuaternion(S0['lokiec.l'].q.clone().slerp(S0['lokiec.r'].q,.5)).lerp(upY,.8))})}
if(s.band)for(const [a,b] of s.band){const o=cyl(.009,1,mBand,10);g.add(o);const P0=(S0,e)=>typeof e==='string'?(e==='b'?point(S0,'klatka',pivot('klatka').clone().add(new Vector3(0,.2,-.13))):e==='B'?point(S0,'klatka',pivot('klatka').clone().add(new Vector3(0,.2,-.13))):e.length===2?(e[0]==='f'?point(S0,'palceS.'+e[1],pivot('palceS.'+e[1]).clone().add(new Vector3(0,-.02,0))):point(S0,'stopa.'+e[1],pivot('stopa.'+e[1]).clone().add(new Vector3(0,.05,0)))):gripPoint(S0,'.'+e).p):new Vector3(e[0],e[1]+F,e[2]);up.push(S0=>rod(o,P0(S0,a),P0(S0,b)))}
if(s.bar){const b=cyl(.014,1.3,mGr);b.rotation.z=Math.PI/2;b.position.set(0,F+s.bar,s.barz||0);g.add(b)}
if(s.wallF!=null){const b=new Mesh(new BoxGeometry(1.1,2,.04),mBox);b.position.set(0,F+1,s.wallF+.02);g.add(b)}
if(s.wallX!=null){const b=new Mesh(new BoxGeometry(.04,2,1.1),mBox);b.position.set(s.wallX,F+1,0);g.add(b)}
if(s.back){const b=new Mesh(new BoxGeometry(.44,.5,.04),mBox);b.position.set(0,F+.7,-.2);g.add(b)}
if(s.towel){const b=new Mesh(new BoxGeometry(.2,.01,.5),mGr);b.position.set(-.11,F+.004,.55);g.add(b)}
if(s.dbK)for(const x of ['.l','.r']){const d=dumb();g.add(d);up.push(S0=>place(d,point(S0,'golen'+x,pivot('golen'+x).clone()).add(new Vector3(0,.12,-.06)),new Vector3(1,0,0)))}
if(s.pil){const b=new Mesh(new BoxGeometry(s.pil==='k'?.12:.07,.13,s.pil==='k'?.2:.12),mGr);g.add(b);up.push(S0=>{const k=s.pil==='k'?'golen':'stopa';b.position.copy(S0[k+'.l'].p).add(S0[k+'.r'].p).multiplyScalar(.5);if(k==='stopa'){b.position.y-=.01;b.position.z-=.03}})}
if(s.mb){const o=[cyl(.012,1,mBand,10),cyl(.012,1,mBand,10)];o.forEach(x=>g.add(x));up.push(S0=>{const k=s.mb==='k'?['udo',.82,.075]:['golen',.82,.045],P=x=>{if(s.mb==='s')return point(S0,'stopa'+x,pivot('stopa'+x).clone().lerp(pivot('palceS'+x),.8).add(new Vector3(0,.012,0)));const a=pivot(k[0]+x),b=pivot((k[0]==='udo'?'golen':'stopa')+x);return point(S0,k[0]+x,a.clone().lerp(b,k[1]))},A=P('.l'),B=P('.r'),d=B.clone().sub(A).normalize(),n=new Vector3(0,0,1).applyQuaternion(S0['udo.l'].q);n.addScaledVector(d,-n.dot(d)).normalize();o.forEach((x,i)=>{const h=n.clone().multiplyScalar(i?-k[2]:k[2]);rod(x,A.clone().addScaledVector(d,-k[2]*.3).add(h),B.clone().addScaledVector(d,k[2]*.3).add(h))})})}
g.userData.up=up}
function startMv(id){const m=RUCH[id];if(m&&!m.un){m.f=unify(m.f);m.un=1}fromS=curS||REST();bl=0;mv=m?{id,m,t:0}:null;gear(m);$('#graj').hidden=!m;play=!still;gr();if(!m)return;
const lo=new Vector3(9,9,9),hi=lo.clone().negate();for(const f of m.f){const S0=solve(f);for(const k in S0)if(k!=='bark.l'&&k!=='bark.r'){lo.min(S0[k].p);hi.max(S0[k].p)}for(const x of ['.l','.r']){const e=point(S0,'palce2'+x,pivot('palce2'+x).clone().add(new Vector3(0,-.05,0)));lo.min(e);hi.max(e)}const hd=point(S0,'glowa',pivot('glowa').clone().add(new Vector3(0,.16,.03)));lo.min(hd);hi.max(hd)}
const c=lo.clone().add(hi).multiplyScalar(.5),d=hi.clone().sub(lo),wd=Math.abs(Math.cos(m.v))*d.x+Math.abs(Math.sin(m.v))*d.z+.26,ht=(d.y+(d.y>1.2?.34:.24))*1.18,t=Math.tan(cam.fov*Math.PI/360),D=Math.max(ht/2/t,wd/2/t/(cam.aspect*.7))+(Math.abs(Math.sin(m.v))*d.x+Math.abs(Math.cos(m.v))*d.z)*.3;c.y-=ht*.045;{const w=2*D*t*cam.aspect*(wd/ht>cam.aspect*.5?.12:.02);c.x+=Math.cos(m.v)*w;c.z-=Math.sin(m.v)*w}if(m.fo){const S0=solve(m.f[0]),S1=solve(m.f[1]),q=S0[m.fo[0]].p.clone().add(S1[m.fo[0]].p).multiplyScalar(.5);q.y-=.03;if(m.fo[3])q.add(new Vector3(...m.fo[3]));const w=m.fo[1]*Math.tan(cam.fov*Math.PI/360)*cam.aspect*.2;q.x+=Math.cos(m.v)*w;q.z-=Math.sin(m.v)*w;go(q,m.fo[1],m.v,m.fo[2]||1.25)}else go(c,D,m.v,m.r||d.y<1.2?1.36:1.44)}
const gr=()=>{$('#graj').innerHTML=play?'<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>':'<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.500 4.640A1 1 0 0 0 8 5.500z"/></svg>';$('#graj').setAttribute('aria-label',play?'Zatrzymaj pokaz':'Pokaż ruch')};
const toggle=()=>{play=!play;gr()};
let lastT=0;function step(now){const dt=Math.min(.05,(now-lastT)/1000);lastT=now;if(!mv&&bl>=1){uA.value=0;return}if(mv&&play)mv.t+=dt;if(bl<1)bl=still?1:Math.min(1,bl+dt/.6);const G=mv?poseAt(mv.m,mv.t):REST();uA.value=1;const S0=bl<1?blendS(fromS,G,smooth(bl)):G;push(S0);if(eqG){eqG.visible=bl>.75;eqG.userData.up.forEach(f=>f(S0))}if(!mv&&bl>=1)curS=null}
const kontrola=()=>{const out=[],F=FLOOR();for(const id in RUCH){const m=RUCH[id];if(!m.un){m.f=unify(m.f);m.un=1}const len=m.hold&&m.r?m.t*1.2:m.t*m.f.length*1.3,N=Math.ceil(len*20);let pr=null,low=[9,''],jp=[0,''],kn=[0,''];for(let i=0;i<=N;i++){const S0=poseAt(m,i/20),pts={};for(const k in S0)pts[k]=S0[k].p;for(const x of ['.l','.r']){pts['palce'+x]=point(S0,'palce2'+x,pivot('palce2'+x).clone().add(new Vector3(0,-.04,0)));pts['pieta'+x]=point(S0,'stopa'+x,pivot('stopa'+x).clone().add(new Vector3(0,-.055,-.03)));
const ang=(a,b,c,ax)=>{const u=S0[b+x].p.clone().sub(S0[a+x].p).normalize(),f=S0[c+x].p.clone().sub(S0[b+x].p).normalize(),h=new Vector3(ax,0,0).applyQuaternion(S0[a+x].q);return Math.asin(Math.max(-1,Math.min(1,u.cross(f).dot(h))))*57.3};for(const [n,v] of [['kolano',ang('udo','golen','stopa',1)],['lokiec',ang('ramie','lokiec','dlon',-1)]])if(v<kn[0])kn=[v,n+x]}
pts.czubek=point(S0,'glowa',pivot('glowa').clone().add(new Vector3(0,.13,0)));for(const k in pts){const y=pts[k].y-F;if(y<low[0])low=[y,k];if(pr){const d=pts[k].distanceTo(pr[k]);if(d>jp[0])jp=[d,k]}}pr=pts}
if(low[0]<-.02||jp[0]>.16||kn[0]<-14)out.push([id,low[0].toFixed(2)+' '+low[1],jp[0].toFixed(2)+' '+jp[1],kn[0].toFixed(0)+' '+kn[1]].join(' | '))}return [Object.keys(RUCH).length,...out]};
const pokazT=()=>[0,mv.m.hold&&mv.m.r?mv.m.t:mv.m.t*1.1];const kam=(k,d,a)=>{fly=null;const P0=curS[k].p,s=new Spherical(d,1.4,a);oc.target.copy(P0);cam.position.setFromSpherical(s).add(P0);lock(false);oc.update()};const pokaz=(t)=>{mv.t=t;play=false;gr()};
let ready=false,raf=0,want=null;function loop(now=0){raf=requestAnimationFrame(loop);step(now);if(!drag){const d=lay-uL.value;uL.value=Math.abs(d)<.004||still?lay:uL.value+Math.sign(d)*Math.min(Math.abs(d),Math.max(.02,Math.abs(d)*.14))}thumb();aoSet(Math.ceil(uL.value-.001));uS.value+=(sT-uS.value)*(still?1:.14);
if(fly){fly.t=Math.min(1,fly.t+1/48);const e=1-Math.pow(1-fly.t,3),f=fly;oc.target.lerpVectors(f.a,f.b,e);const s=new Spherical(f.s0.radius+(f.dist-f.s0.radius)*e,f.s0.phi+(f.ph-f.s0.phi)*e,f.s0.theta+f.dt*e);cam.position.setFromSpherical(s).add(oc.target);cam.lookAt(oc.target);if(fly.t===1){fly=null;lock(false);lock(near());$('#cala').hidden=!pick&&!exo&&!zoomed()}}
else{if(locked&&!dn&&Math.abs(vy)>1e-5){slide(vy);vy*=.92}oc.update();const zk=mv?1.3:.15,t=oc.target,x=Math.max(mv?-1.3:-.35,Math.min(mv?1.3:.35,t.x))-t.x,y=Math.max(-H*.5,Math.min(H*.5,t.y))-t.y,z=Math.max(-zk,Math.min(zk,t.z))-t.z;if(x||y||z){t.x+=x;t.y+=y;t.z+=z;cam.position.x+=x;cam.position.y+=y;cam.position.z+=z}}
const sp=still?1:.13;for(let i=0;i<NC;i++){const T=tar[i],C=cur[i];if(T.a&&C[3]<.02){C[0]=T.c.r;C[1]=T.c.g;C[2]=T.c.b}if(T.a){C[0]+=(T.c.r-C[0])*sp;C[1]+=(T.c.g-C[1])*sp;C[2]+=(T.c.b-C[2])*sp}C[3]+=(T.a-C[3])*sp;
const w=T.p?(still?1:1-T.p*.42*(.5-.5*Math.sin(now/560-(i%4)*.9))):1;uC.value.set([C[0]*w,C[1]*w,C[2]*w,C[3]],i*4)}
R.render(S,cam)}
// otwarcie z aplikacji: cała sylwetka, obszar rozciągania albo pokaz jednego ćwiczenia
function start(){const w=want||{};want=null;if(w.range){OWN={...w.range,name:w.range.kind==='m'?capital(monthName(w.range.m)).replace(` ${dayKey().slice(0,4)}`,''):{w1:'Ten tydzień',w12:'12 tygodni',y:'12 miesięcy'}[w.range.kind]};OK='own'}else if(!w.ex){OK='d28';mode='slabe'}
licz();zapomnij();pick=null;exo=null;area=w.ex&&STRETCH[w.ex]?'roz':w.ex?'sila':w.area||'sila';smode='m';okres();seg();size();setLay(area==='roz'&&smode==='j'?3:0);home(true);oc.autoRotate=!still&&!w.ex;lock(false);if(w.ex)showEx(w.ex);else set();if(!raf)loop(performance.now())}
let loading=null;
window.MODEL3D={open(w){want=w;if(ready)return start();loading??=load();loading.then(()=>{if(BOX.open&&want)start()},e=>{console.warn(e);loading=null;modelFail(typeof DecompressionStream==='undefined'?'Model wymaga iOS 16.4 lub nowszego.':MODEL_OFFLINE)})},back:cofnij,pause(){cancelAnimationFrame(raf);raf=0;want=null},
test:{podPalcem,kontrola,pokazT,kam,pokaz,stan:()=>({area,mode,pick,exo,lay,ok:OK,modes:MODES,ruch:mv&&mv.id,rysuje:!!raf}),scena:()=>({R,S,cam,uC,uL,ORD,tar,NC,root,H})}};

$('#dzial').onclick=e=>{const b=e.target.closest('[data-ar]');if(!b||b.dataset.ar===area)return;area=b.dataset.ar;zapomnij();pick=null;exo=null;seg();setLay(area==='roz'&&smode==='j'?3:0);home();set()};

$('#graj').onclick=toggle;
