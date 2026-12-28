import {Vector3,Quaternion,Matrix4} from 'three';
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z),A=a=>V(a[0],a[1],a[2]),R=Math.PI/180,ax={x:V(1,0,0),y:V(0,1,0),z:V(0,0,1)};
const rot=(a,d)=>new Quaternion().setFromAxisAngle(a,d*R),mul=(...q)=>q.reduce((a,b)=>a.clone().multiply(b));
let C={},SEG=[],PAR={},FL=0,PAL,KC,M2,M5,AX;
export function rigInit(r,zM,floor){const c=p=>V(p[0],p[2]-zM,-p[1]);SEG=r.seg;PAR=r.par;for(const k in r.c)C[k]=c(r.c[k]);FL=floor-zM;PAL=c(r.pal);KC=c(r.kc);M2=c(r.mc2);M5=c(r.mc5);AX=V(r.ax[0],r.ax[2],-r.ax[1]).normalize();return SEG}
const basis=(u,a)=>{const x=u.clone().normalize(),y=a.clone().addScaledVector(x,-a.dot(x)).normalize(),z=x.clone().cross(y);return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z))};
const from=(u0,a0,u1,a1)=>basis(u1,a1).multiply(basis(u0,a0).invert());
const mir=(v,s)=>V(v.x*s,v.y,v.z);
// kąty [zgięcie w przód, przechył w lewo, skręt w lewo] w stopniach
const E=e=>mul(rot(ax.y,e[2]||0),rot(ax.z,-(e[1]||0)),rot(ax.x,e[0]||0));
export const FLOOR=()=>FL;
export function solve(P){const S={},put=(k,q,p)=>{S[k]={q,p}};
const W=a=>V(a[0],a[1]+FL,a[2]),at=(k,v)=>v.clone().sub(C[k]).applyQuaternion(S[k].q).add(S[k].p),ch=(k,par,q)=>put(k,mul(S[par].q,q),at(par,C[k]));
put('miednica',E(P.rot),W(P.pel));ch('ledzwie','miednica',E(P.lum));ch('klatka','ledzwie',E(P.tho));const hn=P.hn||0;ch('szyja','klatka',E([P.hd[0]*.5+hn,P.hd[1]*.5,P.hd[2]*.5]));ch('glowa','szyja',E([P.hd[0]*.5-hn,P.hd[1]*.5,P.hd[2]*.5]));
const qT=S.klatka.q;
for(const [x,s] of [['.l',1],['.r',-1]]){
 // --- bark i ręka
 const a=P['arm'+x],w=a.fr==='w',dir=v=>{const d=mir(A(v),s).normalize();return w?d:d.applyQuaternion(qT)},tgt=a.h?(w?W([a.h[0]*s+(a.ox||0),a.h[1],a.h[2]]):at('klatka',W([a.h[0]*s+(a.ox||0),a.h[1],a.h[2]]))):null;
 const cS=C['ramie'+x],cE=C['lokiec'+x],cW=C['dlon'+x],u0=cE.clone().sub(cS),f0=cW.clone().sub(cE),lu=u0.length(),lf=f0.length();
 const pole=dir(a.e||[.25,0,-1]);let u1,f1;const g=a.gir||[0,0];
 const girdle=u=>{const l=u.clone().applyQuaternion(qT.clone().invert()),el=Math.acos(Math.max(-1,Math.min(1,-l.y)))/R,up=Math.max(0,Math.min(30,(el-35)*.24))+g[0],fw=Math.max(-8,Math.min(14,l.z*12))*Math.min(1,el/60)+g[1];ch('bark'+x,'klatka',mul(rot(ax.y,-s*fw),rot(ax.z,s*up)))};
 const ik=()=>{const p=at('bark'+x,cS),d=tgt.clone().sub(p),L=Math.min(d.length(),(lu+lf)*.998),n=d.normalize(),k=pole.clone().addScaledVector(n,-pole.dot(n)).normalize(),c=(lu*lu+L*L-lf*lf)/(2*lu*L),q=Math.sqrt(Math.max(0,1-c*c));u1=n.clone().multiplyScalar(c).addScaledVector(k,q).normalize();f1=p.clone().addScaledVector(n,L).sub(p.clone().addScaledVector(u1,lu)).normalize()};
 if(tgt){girdle(tgt.clone().sub(at('klatka',cS)).normalize());ik();girdle(u1);ik()}else{u1=dir(a.u);f1=dir(a.f);girdle(u1)}
 const hinge=(u,f,k)=>u.clone().cross(f).add(u.clone().cross(k.clone().negate()).multiplyScalar(.12)).normalize();
 const a0=AX.clone();a0.x*=s;if(s<0){a0.set(-AX.x*-1,AX.y*-1,AX.z*-1)}a0.negate();if(a0.x>0)a0.negate();const a1=hinge(u1,f1,pole);
 put('ramie'+x,from(u0,a0,u1,a1),at('bark'+x,cS));put('lokiec'+x,from(f0,a0,f1,a1),at('ramie'+x,cE));
 const fa=f0.clone().normalize(),fin0=C['palce1'+x].clone().sub(cW).normalize(),pal0=V(0,0,1).addScaledVector(fin0,-fin0.z).normalize(),kn=fin0.clone().cross(pal0).normalize();let tw,hq;
 if(a.palm){const pv=dir(a.palm),fv=dir(a.fin);hq=from(fin0,pal0,fv,pv);const rel=S['lokiec'+x].q.clone().invert().multiply(hq),d=rel.x*fa.x+rel.y*fa.y+rel.z*fa.z;tw=2*Math.atan2(d,rel.w)/R;if(tw>180)tw-=360;if(tw<-180)tw+=360}
 else{tw=(a.pr??90)*s;hq=mul(S['lokiec'+x].q,rot(fa,tw),rot(kn,a.wr||0))}
 const rx=cW.clone().sub(C['promien'+x]).normalize();ch('promien'+x,'lokiec'+x,rot(rx,tw*.92));put('dlon'+x,hq,at('lokiec'+x,cW));
 const gr=a.g||0;ch('palce1'+x,'dlon'+x,rot(kn,8+gr*72));ch('palce2'+x,'palce1'+x,rot(kn,6+gr*92));ch('kciuk'+x,'dlon'+x,mul(rot(fin0,-s*gr*38),rot(kn,gr*22)));
 // --- noga
 const l=P['leg'+x],cH=C['udo'+x],cK=C['golen'+x],cA=C['stopa'+x],cB=C['palceS'+x],t0=cK.clone().sub(cH),s0=cA.clone().sub(cK),lt=t0.length(),ls=s0.length(),pH=at('miednica',cH);
 const ld=v=>{const d=mir(A(v),s).normalize();return l.fr==='p'?d.applyQuaternion(S.miednica.q):d};let k=ld(l.k||[.12,0,1]),t1,s1,fq=null,an=null;if(l.fd)fq=basis(mir(A(l.fd),s),mir(A(l.fu),s)).multiply(basis(V(0,0,1),V(0,1,0)).invert());
 if(l.on){fq=mul(rot(ax.y,s*(l.yaw??8)),rot(ax.x,l.pitch||0));const ba=cB.clone().sub(cA);an=W([l.on[0]*s,(l.y||0)+.0677,l.on[1]]);const b=an.clone().add(ba.clone().applyQuaternion(rot(ax.y,s*(l.yaw??8))));an=b.sub(ba.clone().applyQuaternion(fq))}
 else if(l.a)an=W([l.a[0]*s,l.a[1],l.a[2]]);
 if(an){const d=an.clone().sub(pH),L=Math.min(d.length(),(lt+ls)*.9985),n=d.normalize(),kk=k.clone().addScaledVector(n,-k.dot(n)).normalize(),c=(lt*lt+L*L-ls*ls)/(2*lt*L),q=Math.sqrt(Math.max(0,1-c*c));t1=n.clone().multiplyScalar(c).addScaledVector(kk,q).normalize();s1=pH.clone().addScaledVector(n,L).sub(pH.clone().addScaledVector(t1,lt)).normalize()}
 else{t1=ld(l.t);s1=ld(l.s)}
 const b1=hinge(t1,s1,k),b0=V(1,0,0);put('udo'+x,from(t0,b0,t1,b1),pH);put('golen'+x,from(s0,b0,s1,b1),at('udo'+x,cK));
 const rel=S['udo'+x].q.clone().invert().multiply(S['golen'+x].q);ch('rzepka'+x,'udo'+x,new Quaternion().slerp(rel,.62));
 if(fq&&!l.free)put('stopa'+x,fq,at('golen'+x,cA));else ch('stopa'+x,'golen'+x,mul(rot(ax.x,l.pf||0),rot(ax.z,s*(l.inv||0)),rot(ax.y,s*(l.fy||0))));
 ch('palceS'+x,'stopa'+x,rot(ax.x,-(l.toe??(l.on?Math.min(70,l.pitch||0):0))))}
return S}
export const pivot=k=>C[k];
export function gripPoint(S,x){const s=S['dlon'+x],m=x==='.l'?1:-1,f=v=>mir(v,m),c=C['dlon'+x].clone().lerp(C['palce1'+x],.88).add(V(0,0,.03)),axx=f(M5).sub(f(M2)).normalize();return {p:c.sub(C['dlon'+x]).applyQuaternion(s.q).add(s.p),a:axx.applyQuaternion(s.q)}}
export const point=(S,k,v)=>v.clone().sub(C[k]).applyQuaternion(S[k].q).add(S[k].p);
// --- mieszanie póz
const mix=(a,b,t)=>typeof a==='number'?a+(b-a)*t:Array.isArray(a)?a.map((v,i)=>mix(v,b[i],t)):a&&typeof a==='object'?Object.fromEntries(Object.keys({...a,...b}).map(k=>[k,k in a&&k in b?mix(a[k],b[k],t):(k in a?a[k]:b[k])])):(t<.5?a:b);
export {mix};
export const blendS=(A1,B,t)=>{const o={};for(const k in B)o[k]={q:A1[k].q.clone().slerp(B[k].q,t),p:A1[k].p.clone().lerp(B[k].p,t)};return o};
const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&!b[k].nowe?{...a[k],...b[k]}:b[k];return o};
export function pose(base,o={}){const p={hn:0,pel:[0,.862,-.006],rot:[0,0,0],lum:[0,0,0],tho:[0,0,0],hd:[0,0,0],...base,...o};const g=(n,x)=>{let r={};for(const s of [base,o]){for(const q of [s[n],s[n+x]])if(q){if((q.u||q.h)&&!q.fr&&r.fr){r={...r};delete r.fr}if(q.a&&r.on){r={...r};delete r.on;delete r.pitch;delete r.yaw}if(q.on&&r.a){r={...r};delete r.a}const sw=(q.u&&r.h)||(q.h&&r.u)||(q.t&&(r.on||r.a))||((q.on||q.a)&&r.t)||(q.palm&&r.pr!=null)||(q.pr!=null&&r.palm);if(sw){r={...r};if(q.u){delete r.h}if(q.h){delete r.u;delete r.f}if(q.t){delete r.on;delete r.a}if(q.on||q.a){delete r.t;delete r.s}if(q.palm)delete r.pr;if(q.pr!=null){delete r.palm;delete r.fin}}r={...r,...q}}}return r};
return {pel:p.pel,rot:p.rot,lum:p.lum,tho:p.tho,hd:p.hd,hn:p.hn,'arm.l':g('arm','L'),'arm.r':g('arm','R'),'leg.l':g('leg','L'),'leg.r':g('leg','R')}}

// póza zapisana w jednym układzie, gdy kolejne klatki używają różnych sposobów opisu
const nr=v=>[v.x,v.y,v.z],sig=o=>['fr','u','h','palm','on','a','t','fd'].map(k=>o[k]!==undefined?(k==='fr'?o.fr:k):'').join();
function canArm(P,S,x){const s=x==='.l'?1:-1,a=P['arm'+x],iq=S.klatka.q.clone().invert(),d=v=>nr(mir(v.applyQuaternion(iq),s)),q=S['ramie'+x].q,u=C['lokiec'+x].clone().sub(C['ramie'+x]).normalize().applyQuaternion(q),f=C['dlon'+x].clone().sub(C['lokiec'+x]).normalize().applyQuaternion(S['lokiec'+x].q),a0=V(-AX.x,-s*AX.y,-s*AX.z).applyQuaternion(q),k=u.clone().cross(a0).normalize(),fin0=C['palce1'+x].clone().sub(C['dlon'+x]).normalize(),pal0=V(0,0,1).addScaledVector(fin0,-fin0.z).normalize(),h=S['dlon'+x].q;return {fr:'t',u:d(u),f:d(f),e:d(k),fin:d(fin0.applyQuaternion(h)),palm:d(pal0.applyQuaternion(h)),g:a.g||0,gir:a.gir||[0,0]}}
function canLeg(P,S,x){const s=x==='.l'?1:-1,l=P['leg'+x],t=C['golen'+x].clone().sub(C['udo'+x]).normalize().applyQuaternion(S['udo'+x].q),b=V(1,0,0).applyQuaternion(S['udo'+x].q),k=t.clone().cross(b).normalize(),q=S['stopa'+x].q,p=S['stopa'+x].p;return {fr:'w',a:[p.x*s,p.y-FL,p.z],k:nr(mir(k,s)),fd:nr(mir(V(0,0,1).applyQuaternion(q),s)),fu:nr(mir(V(0,1,0).applyQuaternion(q),s)),toe:l.toe??(l.on?Math.min(70,l.pitch||0):0)}}
export function unify(f){const S=f.map(solve),o=f.map(p=>({...p}));for(const n of ['arm.l','arm.r','leg.l','leg.r'])if(new Set(f.map(p=>sig(p[n]))).size>1)o.forEach((p,i)=>{p[n]=(n[0]==='a'?canArm:canLeg)(f[i],S[i],n.slice(3))});return o}
