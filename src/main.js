import * as THREE from 'three';
import { modules, finish, U } from './geo.js';
import { textures } from './tex.js';
import { world, groupMatrix, drawer, fallY, spine, sm, smr, FALL, BEATS, shake } from './world.js';
import { score } from './audio.js';
import { musician, swordsman } from './figures.js';

const Q = new URLSearchParams(location.search), CAP = Q.has('cap');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: CAP });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; document.body.appendChild(renderer.domElement);
const T0 = performance.now(), tex = textures(Math.min(Q.has('an') ? +Q.get('an') : 8, renderer.capabilities.getMaxAnisotropy()));
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .25, 900);

// ---------- 공용 재질 ----------
const UN = { tC: { value: tex.col }, tN: { value: tex.nrm }, uT: { value: 0 }, uP: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, uRoom: { value: 1 }, uPulse: { value: 0 } };
const VS = `
in vec4 aF; in vec4 aA; in vec4 aB; in vec4 iA;
out vec3 vW; out vec3 vN; out vec4 vF; out vec4 vB; flat out vec4 vA; flat out vec4 vI;
void main(){ vec4 w = instanceMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(instanceMatrix)*normal; vF=aF; vB=aB; vA=aA; vI=iA; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `
precision highp float; precision highp sampler2DArray;
in vec3 vW; in vec3 vN; in vec4 vF; in vec4 vB; flat in vec4 vA; flat in vec4 vI;
uniform sampler2DArray tC,tN; uniform float uT,uRoom,uPulse; uniform vec3 uP,uCam; out vec4 o;
const vec4 K[16]=vec4[16](vec4(.42,1.6,0.,1.),vec4(.42,1.6,0.,1.),vec4(1.7,1.7,1.,1.),vec4(.8,.8,2.,1.),vec4(.8,.8,2.,0.),vec4(.4,.4,3.,1.),vec4(.6,.833,4.,1.),vec4(.4,.8,5.,1.),vec4(.28,.42,6.,0.),vec4(.4,1.6,0.,1.),vec4(2.,2.,7.,1.),vec4(1.,1.,2.,1.),vec4(.5,.5,6.,1.),vec4(1.,1.,2.,1.),vec4(.4,.8,5.,1.),vec4(3.,3.,7.,1.));
const vec3 C[16]=vec3[16](vec3(.34,.185,.10),vec3(.66,.43,.245),vec3(.60,.52,.36),vec3(.93,.87,.76),vec3(.93,.87,.76),vec3(.74,.62,.45),vec3(.175,.18,.19),vec3(.36,.215,.13),vec3(.86,.70,.44),vec3(.05,.032,.028),vec3(.42,.10,.075),vec3(1.,.82,.55),vec3(.92,.62,.22),vec3(.9,.8,.6),vec3(.60,.42,.26),vec3(.10,.13,.24));
vec3 fogc(vec3 vd){ vec3 f=mix(vec3(.265,.155,.078),vec3(.055,.112,.185),smoothstep(.10,-.60,vd.y)); return f*(1.+.35*exp(-abs(vd.y+.05)*5.)); }
float ln(float x,float w){ float f=fwidth(x); return clamp((w-abs(x))/max(f,1e-4)+.5,0.,1.)*min(1.,2.*w/max(f,1e-4)); }
void main(){
  int m=int(vA.x+.5); vec4 k=K[m]; float sd=vA.y; vec2 uv=vF.xy*k.xy+(k.w>.5?vec2(sd*7.3,sd*3.7):vec2(sd,0.));
  vec3 t=texture(tC,vec3(uv,k.z)).rgb; vec4 nt=texture(tN,vec3(uv,k.z)); t=pow(t,vec3(1.5));
  vec3 alb=C[m]*t*1.35*vA.z*(.86+.28*fract(sd*13.7)); float rough=nt.z; if(m<2||m==7||m==5||m==14){ float bb=vI.w; vec3 st=bb<.34?vec3(.62,.60,.60):bb<.6?vec3(1.05,1.,.95):bb<.82?vec3(1.10,.84,.68):vec3(.86,.90,.92); alb*=mix(st,vec3(1.),m==5?.5:0.); }
  vec3 N=normalize(vN), Vv=uCam-vW; float d=length(Vv); vec3 V=Vv/d;
  // 접선공간
  vec3 dx=dFdx(vW),dy=dFdy(vW); vec2 ux=dFdx(vF.xy),uy=dFdy(vF.xy); vec3 T=dx*uy.y-dy*ux.y, Bt=dy*ux.x-dx*uy.x; float tl=dot(T,T), bl=dot(Bt,Bt); T=tl>1e-20?T*inversesqrt(tl):vec3(0.); Bt=bl>1e-20?Bt*inversesqrt(bl):vec3(0.);
  if(ux.x*uy.y-ux.y*uy.x<0.){T=-T;Bt=-Bt;}
  vec2 nn=(nt.xy*2.-1.)*clamp(40./d,0.,1.);
  vec3 n=normalize(N+T*nn.x+Bt*nn.y);
  // 모서리 닳음/면취
  vec2 e2=min(vF.xy,vF.zw-vF.xy); float ed=min(e2.x,e2.y); float near=clamp(1.-d/22.,0.,1.);
  if(m!=3&&m!=4&&m!=11&&m!=8){ float w=smoothstep(.012,.0,ed)*near; vec2 dir=e2.x<e2.y?vec2(vF.x<vF.z*.5?-1.:1.,0.):vec2(0.,vF.y<vF.w*.5?-1.:1.); n=normalize(n+(T*dir.x+Bt*dir.y)*w*.8); alb*=1.+w*.45; }
  if(m==2){ float a=min(vF.y,vF.w-vF.y); if(vF.w<1.1){ float h=smoothstep(.036,.03,a); alb=mix(alb,vec3(.045,.06,.045)*(.7+.6*t.x),h); } else { vec2 g=abs(fract(vec2(vF.x/1.8,vF.y/.9))-.5); float h=ln((.5-g.y)*.9,.035); alb=mix(alb,vec3(.05,.065,.05),h);} }
  float flick=1.+.05*sin(uT*7.+vI.x*40.)*sin(uT*3.1+vI.x*90.);
  vec3 lamp=mix(vec3(1.,.41,.115),vec3(1.,.53,.21),clamp(vI.w*.75+fract(vI.x*5.7)*.35-.05,0.,1.))*vI.y*(.78+.4*fract(vI.w*9.3))*flick;
  { float dp=length(uCam-vW), h=fract(vI.x*17.3), on=10.+clamp((dp-40.)/210.,0.,1.)*1.45+h*.28; float off=smoothstep(8.7,9.7,uT-h*.25)*smoothstep(34.,62.,dp); float k=smoothstep(on,on+.13,uT); lamp*=mix(1.,mix(.035,1.+1.3*exp(-max(uT-on,0.)*4.),k),off); lamp*=1.+uPulse*(.6+.8*h); }
  vec3 lb=lamp*vec3(1.,.82,.62);
  vec4 B=clamp(vB,0.,60.); B.xy=B.xy/(1.+B.xy*vec2(.27,.3)); B.w=B.w/(1.+B.w*.75);
  float below=smoothstep(12.,-170.,vW.y-uCam.y), ao=B.z;
  vec3 amb=mix(vec3(.185,.125,.082),vec3(.12,.19,.29),below);
  vec3 E=lamp*B.x*1.22+lb*B.y*.66;
  E+=amb*ao*(1.+.35*n.y)+ao*ao*(max(dot(n,normalize(vec3(.45,.65,.62))),0.)*vec3(.215,.23,.265)+max(dot(n,normalize(vec3(-.6,-.5,.35))),0.)*vec3(.11,.18,.29)); E+=vec3(.022,.017,.013);
  vec3 pd=uP-vW; float p2=dot(pd,pd); E+=vec3(1.,.55,.2)*7.*max(dot(n,pd)/sqrt(p2),0.)/(p2+.4);
  vec3 col=alb*E, em=vec3(0.);
  // 반사(마루·기와·옻칠의 은은한 윤기)
  float F=.04+.6*pow(1.-max(dot(n,V),0.),5.); vec3 r=reflect(-V,n); float gl=(1.-rough); gl*=gl;
  vec3 env=mix(vec3(.10,.17,.27),vec3(.75,.42,.18),smoothstep(-.5,.7,r.y+.35*sin(r.x*3.+vW.x*.1)));
  if(m!=3&&m!=4&&m!=5&&m!=2) col+=env*F*gl*2.2*(ao*.8+B.x*.5+.05);
  if(m==9||m==1||m==6) col+=lamp*B.x*pow(max(dot(n,normalize(V+N*1.2)),0.),24.)*.12;
  if(m==3||m==4||m==13){ // 창호지: 뒤 등불이 비친다
    col*=.5; em=lamp*vec3(1.06,.84,.62)*alb*B.w*1.02+lamp*alb*.05;
    if(m==4){ vec2 c=vec2(max(1.,floor(vF.z/.27+.5)),max(1.,floor(vF.w/.3+.5))); vec2 q=vF.xy/vF.zw*c; vec2 g=(fract(q+.5)-.5)*vF.zw/c; float l=max(ln(g.x,.009),ln(g.y,.009)); em*=1.-.82*l; col*=1.-.7*l; }
    if(m==13){ float g=(fract(max(vF.z,vF.w)==vF.z?vF.x/.168:vF.y/.168)-.5)*.168; float l=ln(g,.03); em=lamp*vec3(1.,.8,.55)*.55*(1.-.85*l); col*=.4; }
  }
  if(m==11){ float c=vF.z>8.?.8+.2*cos(vF.x*180.):.78+.4*smoothstep(0.,.25,ed); em=lamp*vec3(1.,.80,.52)*4.6*c*t*mix(1.,.55,1.-max(dot(n,V),0.)); if(vA.z<.5) em*=.12; col=vec3(0.); }
  if(m==12){ col+=lamp*vec3(1.,.62,.2)*F*B.x*1.5; }
  // 안개
  float dd=max(d-8.,0.), tr=exp(-pow(dd*mix(.0066,.0062,below),1.25));
  vec3 fog=fogc(-V);
  col=col*tr+em*pow(tr,.5)*smoothstep(385.,300.,d)+fog*(1.-tr);
  o=vec4(max(col,0.),1.); if(any(isnan(o))||any(isinf(o))) o=vec4(fog,1.);
}`;
const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: UN });

const dome = new THREE.Mesh(new THREE.BoxGeometry(500, 500, 500), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, vertexShader: 'out vec3 p; void main(){ p=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position.z=gl_Position.w*.99998; }', fragmentShader: 'precision highp float; in vec3 p; out vec4 o; '+'vec3 fogc(vec3 vd){ vec3 f=mix(vec3(.265,.155,.078),vec3(.055,.112,.185),smoothstep(.10,-.60,vd.y)); return f*(1.+.35*exp(-abs(vd.y+.05)*5.)); }'+' uniform vec3 uCam; float h(vec2 c){ return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5); } void main(){ vec3 d=normalize(p), c=fogc(d); for(int k=0;k<7;k++){ for(int a=0;a<2;a++){ float t; vec2 q; if(a==0){ if(d.y>-.05) continue; float y0=floor((uCam.y-330.)/90.-float(k))*90.; t=(y0-uCam.y)/d.y; q=(uCam+d*t).xz; } else { if(d.z>-.05) continue; float z0=floor((uCam.z-330.)/90.-float(k))*90.; t=(z0-uCam.z)/d.z; q=(uCam+d*t).xy; } if(t<330.||t>1100.) continue; q+=float(k)*37.; vec2 b=floor(q/28.); if(h(b+float(k))<.5) continue; vec2 g=q/vec2(7.2,3.6), i=floor(g), f=abs(fract(g)-.5); vec2 w=min(vec2(t*.0011)/vec2(7.2,3.6),vec2(.3))+.02; float on=step(.45,h(i+9.)); float m=(1.-smoothstep(.40-w.x,.40+w.x,f.x))*(1.-smoothstep(.30-w.y,.30+w.y,f.y))*on; c+=vec3(1.,.42,.13)*m*.17*exp(-(t-330.)/210.)*smoothstep(330.,400.,t); } } o=vec4(clamp(c,0.,4.),1.); }', uniforms: { uCam: UN.uCam } })); dome.frustumCulled = false; dome.renderOrder = 5; scene.add(dome);
// ---------- 성 짓기 ----------
const info0 = []; const L = modules(), W = world(), types = []; const T1 = performance.now();
for (const name in L) {
  const src = W.inst[name]; if (!src) continue; const mod = finish(L[name], name === 'H' ? .6 : name === 'Hd' ? .5 : 1), n = src.length;
  const t = { name, mod, n, m: new Float32Array(n * 16), g: new Int16Array(n), dr: new Float32Array(n), t0: new Float32Array(n), a: new Float32Array(n * 2), b: new Float32Array(n), c: new Float32Array(n * 3), rad: 0, mesh: [] };
  t.cull = 'ABCDEFKLTSPVJJ2'.includes(name); info0.push(name + ':' + mod.lods.map(g => g.index.count / 3).join('/')); const bs = mod.lods[0].boundingSphere; t.rad = bs.radius; t.bc = bs.center;
  src.forEach((s, i) => { t.m.set(s.m, i * 16); t.g[i] = s.g; t.dr[i] = s.dr; t.t0[i] = s.t0; t.a[i * 2] = s.seed; t.b[i] = s.b; t.a[i * 2 + 1] = s.pw; for (let k = 0; k < 3; k++) t.c[i * 3 + k] = s.m[k] * bs.center.x + s.m[4 + k] * bs.center.y + s.m[8 + k] * bs.center.z + s.m[12 + k]; });
  t.cap = [Math.min(n, 700), Math.min(n, 3500), n, n];
  mod.lods.forEach((g, l) => { const im = new THREE.InstancedMesh(g, mat, t.cap[l]); im.frustumCulled = false; im.matrixAutoUpdate = false; const a = new THREE.InstancedBufferAttribute(new Float32Array(t.cap[l] * 4), 4); a.setUsage(THREE.DynamicDrawUsage); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', a); im.renderOrder = l; im.ia = a; scene.add(im); t.mesh.push(im); });
  t.ix = types.length; types.push(t);
}
let NI = 0; for (const t of types) { t.id = NI; NI += t.n; }
let PVS = null, mark = null, cover = 0; const PDT = .2;
const GM = W.groups.map(() => new THREE.Matrix4()), tmp = new THREE.Matrix4(), PL = [], VP = new THREE.Matrix4(), PVP = new THREE.Matrix4(), IVP = new THREE.Matrix4(), fr = new THREE.Frustum();
const info = {  inst: W.count, nb: W.nb, ns: W.ns, bld: W.nbld, ms: 0, tris: 0, lod: [] };
function place(t) {
  W.groups.forEach((g, i) => groupMatrix(g, t, GM[i]));
  fr.setFromProjectionMatrix(VP); const p = fr.planes, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, zf = 60 / cam.fov; const R0 = 32 * zf, R1 = 68 * zf, R2 = 185 * zf; info.lod = [0, 0, 0, 0];
  const px = p.map(q => [q.normal.x, q.normal.y, q.normal.z, q.constant]);
  for (const T of types) {
    const cnt = [0, 0, 0, 0], im = T.mesh.map(m => m.instanceMatrix.array), ia = T.mesh.map(m => m.ia.array), r = T.rad;
    const list = PVS && PVS[Math.min(PVS.length - 1, Math.floor(t / PDT))][T.ix], N = list ? list.length : T.n;
    for (let j = 0; j < N; j++) { const i = list ? list[j] : j;
      let x = T.c[i * 3], y = T.c[i * 3 + 1], z = T.c[i * 3 + 2]; const g = T.g[i], dr = T.dr[i]; let s = 0;
      if (g >= 0) { const e = GM[g].elements, X = x, Y = y, Z = z; x = e[0] * X + e[4] * Y + e[8] * Z + e[12]; y = e[1] * X + e[5] * Y + e[9] * Z + e[13]; z = e[2] * X + e[6] * Y + e[10] * Z + e[14]; }
      const dx = x - cx, dy = y - cy, dz = z - cz, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > 385) continue;
      if (T.cull && !dr) { const w = i * 16, S = T.m; let ax = cx - S[w + 12], ay = cy - S[w + 13], az = cz - S[w + 14], nx = S[w + 8], ny = S[w + 9], nz = S[w + 10], rx = S[w], ry = S[w + 1], rz = S[w + 2]; if (g >= 0) { const e = GM[g].elements, q = (a, b, c, w) => [e[0] * a + e[4] * b + e[8] * c + e[12] * w, e[1] * a + e[5] * b + e[9] * c + e[13] * w, e[2] * a + e[6] * b + e[10] * c + e[14] * w]; const p = q(S[w + 12], S[w + 13], S[w + 14], 1), n = q(nx, ny, nz, 0), r = q(rx, ry, rz, 0); ax = cx - p[0]; ay = cy - p[1]; az = cz - p[2]; [nx, ny, nz] = n;[rx, ry, rz] = r; } if (ax * nx + ay * ny + az * nz < -1.7 && !(T.mod.corner && ax * rx + ay * ry + az * rz > 1.9)) continue; }
      const rr = r + (dr ? 6 : 0); let out = 0; for (let k = 0; k < 5; k++) { const q = px[k]; if (q[0] * x + q[1] * y + q[2] * z + q[3] < -rr) { out = 1; break; } } if (out) continue;
      let l = d < R0 + r * .5 ? 0 : d < R1 ? 1 : d < R2 ? 2 : 3; while (l < 3 && cnt[l] >= T.cap[l]) l++; const o = cnt[l]++, A = im[l], q = o * 16, w = i * 16, S = T.m;
      if (g >= 0) { const e = GM[g].elements; for (let c = 0; c < 16; c += 4) { const a = S[w + c], b = S[w + c + 1], f = S[w + c + 2], h = S[w + c + 3]; A[q + c] = e[0] * a + e[4] * b + e[8] * f + e[12] * h; A[q + c + 1] = e[1] * a + e[5] * b + e[9] * f + e[13] * h; A[q + c + 2] = e[2] * a + e[6] * b + e[10] * f + e[14] * h; A[q + c + 3] = h; } } else for (let c = 0; c < 16; c++) A[q + c] = S[w + c];
      if (dr) { s = dr * drawer(T.t0[i], t); A[q + 12] += A[q + 8] * s; A[q + 13] += A[q + 9] * s; A[q + 14] += A[q + 10] * s; }
      if (mark && d < 45) mark[T.id + i] = 1; ia[l][o * 4 + 2] = T.id + i; ia[l][o * 4] = T.a[i * 2]; ia[l][o * 4 + 1] = T.a[i * 2 + 1]; ia[l][o * 4 + 3] = T.b[i];
    }
    T.mesh.forEach((m, l) => { m.count = cnt[l]; m.visible = cnt[l] > 0; info.lod[l] += cnt[l]; if (cnt[l]) { const a = m.instanceMatrix, b = m.ia; a.clearUpdateRanges(); a.addUpdateRange(0, cnt[l] * 16); a.needsUpdate = true; b.clearUpdateRanges(); b.addUpdateRange(0, cnt[l] * 4); b.needsUpdate = true; } });
  }
}

// ---------- 떠다니는 불티/먼지 (떨어질 때 선으로 늘어남) ----------
const NP = 2600, pg = new THREE.InstancedBufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); pg.setIndex([0, 1, 2, 0, 2, 3]); { const a = new Float32Array(NP * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); pg.setAttribute('q', new THREE.InstancedBufferAttribute(a, 4)); pg.instanceCount = NP; }
const PU = { uCam: UN.uCam, uT: UN.uT, uVP: { value: VP }, uPVP: { value: PVP }, uA: { value: 1 }, uO: { value: 1 } };
const dust = new THREE.Mesh(pg, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: PU,
  vertexShader: `in vec4 q; uniform vec3 uCam; uniform float uT,uA; uniform mat4 uVP,uPVP; out vec2 vU; out float vK; void main(){ vec3 S=vec3(46.); vec3 b=q.xyz*S+vec3(sin(uT*.6+q.w*40.),uT*.5,cos(uT*.5+q.w*70.)); vec3 p=mod(b-uCam,S)-S*.5; float d=length(p); p+=uCam; vec4 a=uVP*vec4(p,1.), c=uPVP*vec4(p,1.); if(a.w<.4||c.w<.4){gl_Position=vec4(2.);return;} vec2 s=a.xy/a.w, e=mix(s,c.xy/c.w,.55); vec2 v=(e-s)*vec2(uA,1.); float l=length(v); vec2 dr=l>1e-5?v/l:vec2(1.,0.); float r=(.008+.014*q.w)/a.w*1.6; vec2 off=dr*mix(-r,l+r,position.x)+vec2(-dr.y,dr.x)*r*position.y; gl_Position=vec4(s+off/vec2(uA,1.),a.z/a.w,1.); vU=position.xy; vK=smoothstep(23.,8.,d)*smoothstep(.5,2.5,d)*(.25+.75*q.w)*r/(r+l*.12); }`,
  fragmentShader: `precision highp float; in vec2 vU; in float vK; uniform float uO; out vec4 o; void main(){ float a=exp(-vU.y*vU.y*4.)*smoothstep(0.,.3,vU.x)*smoothstep(1.,.7,vU.x); o=vec4(vec3(1.,.55,.2)*a*vK*2.2*uO,0.); }` })); dust.frustumCulled = false; dust.renderOrder = 9; scene.add(dust);

// ---------- 떨어지는 창호지와 나뭇조각 ----------
const ND = 1300, dg = new THREE.InstancedBufferGeometry(); { const g = new THREE.PlaneGeometry(1, 1, 4, 3); dg.setAttribute('position', g.attributes.position); dg.setIndex(g.index); const a = new Float32Array(ND * 4), b = new Float32Array(ND * 4); for (let i = 0; i < a.length; i++) { a[i] = Math.random(); b[i] = Math.random(); } dg.setAttribute('q', new THREE.InstancedBufferAttribute(a, 4)); dg.setAttribute('q2', new THREE.InstancedBufferAttribute(b, 4)); dg.instanceCount = ND; }
const debris = new THREE.Mesh(dg, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uCam: UN.uCam, uT: UN.uT, uK: { value: 0 } },
  vertexShader: `in vec4 q,q2; uniform vec3 uCam; uniform float uT,uK; out vec3 vP; out vec2 vU; flat out vec4 vQ; mat3 rt(vec3 a,float r){ float s=sin(r),c=cos(r),o=1.-c; return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c); }
  void main(){ vec3 S=vec3(32.,36.,32.); vec3 w=q.xyz*S+vec3(sin(uT*1.3+q.w*40.)*.8,-uT*(3.+5.*q2.x),cos(uT*1.1+q.w*70.)*.8); vec3 c=mod(w-uCam,S)-S*.5; float d=length(c); bool pa=q.w<.62; vec2 z=pa?vec2(.20+.34*q2.y*q2.y,.16+.26*q2.z*q2.z):vec2(.022+.03*q2.y,.25+.5*q2.z); vec3 p=vec3(position.xy*z,0.); if(pa) p.z=(position.x*position.x*(q2.w-.3)*.9+position.x*position.y*.5*q2.y)*z.x; float s=smoothstep(2.2,4.5,d)*smoothstep(16.,12.,d)*uK; p=rt(normalize(q2.xyz-.5),uT*(1.5+4.*q2.w)+q.x*30.)*p*s; vP=c+p+uCam; vU=position.xy; vQ=vec4(q.w,q2.yzw); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
  fragmentShader: `precision highp float; in vec3 vP; in vec2 vU; flat in vec4 vQ; uniform vec3 uCam; out vec4 o; void main(){ vec3 n=normalize(cross(dFdx(vP),dFdy(vP))); float a=abs(dot(n,normalize(vec3(.5,.3,.8)))), b=abs(dot(n,normalize(vec3(-.7,.5,.2)))); vec3 c; if(vQ.x<.62){ float e=sin(vU.y*17.+vQ.y*40.)*.03+sin(vU.y*41.+vQ.z*9.)*.02; if(abs(vU.x)>.44+e) discard; float f=.9+.1*sin(vU.x*60.+sin(vU.y*23.)*3.); c=vec3(.80,.72,.58)*f*(vec3(1.,.56,.25)*(.2+.6*a)+vec3(.12,.19,.3)*(.4+.5*b)); } else c=vec3(.27,.15,.08)*(.8+.3*sin(vU.x*30.+vQ.y*20.))*(vec3(1.,.6,.3)*(.2+.8*a)+vec3(.12,.18,.28)*b); o=vec4(c,1.); }` })); debris.frustumCulled = false; debris.renderOrder = 4; scene.add(debris);

const figs = [musician(), swordsman()], bodies = [figs[0].mesh, figs[1].mesh, figs[1].panel.mesh]; for (const f of [figs[0], figs[1], figs[1].panel]) f.u.uCam = UN.uCam; bodies.forEach(b => scene.add(b));

// ---------- 후처리 ----------
const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const main = new THREE.WebGLRenderTarget(4, 4, { ...HF, depthBuffer: true, samples: Q.has('ms') ? +Q.get('ms') : 4 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
const aoA = new THREE.WebGLRenderTarget(4, 4, HF), aoB = aoA.clone(), comb = aoA.clone(), mips = [...Array(7)].map(() => aoA.clone()), ups = [...Array(7)].map(() => aoA.clone());
const fsq = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); fsq.frustumCulled = false; const oc = new THREE.Camera();
const pass = (fs, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; in vec2 v; out vec4 o;\n' + fs });
const run = (m, rt) => { fsq.material = m; renderer.setRenderTarget(rt); renderer.render(fsq, oc); };
const LZ = `uniform sampler2D tD; uniform vec2 uNF; uniform vec2 uPx; uniform vec2 uTan; float lz(vec2 p){ float z=texture(tD,p).r; return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); } vec3 vp(vec2 p){ p=(floor(p/uPx)+.5)*uPx; float z=lz(p); return vec3((p*2.-1.)*uTan*z,z); }`;
const du = { tD: { value: main.depthTexture }, uNF: { value: new THREE.Vector2(.25, 900) }, uPx: { value: new THREE.Vector2() }, uTan: { value: new THREE.Vector2() } };
const aoM = pass(LZ + `void main(){ vec3 p=vp(v); if(p.z>170.){o=vec4(1.);return;} vec2 h=uPx*(p.z>30.?2.:1.); vec3 a=vp(v+vec2(h.x,0.))-p,b=p-vp(v-vec2(h.x,0.)),c=vp(v+vec2(0.,h.y))-p,d=p-vp(v-vec2(0.,h.y)); vec3 n=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d); float nl=dot(n,n); if(!(nl>1e-22)){o=vec4(1.);return;} n*=inversesqrt(nl); if(n.z>0.)n=-n;
 float R=clamp(p.z*.05,.45,2.2), r=min(R/p.z/uTan.y*.5,.16), s=0.; float ph=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)*6.283; for(int i=0;i<14;i++){ float f=(float(i)+.5)/14.; float an=ph+float(i)*2.4; vec2 q=v+vec2(cos(an)*uTan.y/uTan.x,sin(an))*r*f; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) continue; vec3 w=vp(q)-p; float l=dot(w,w); s+=max(dot(w,n)/sqrt(l+1e-5)-.1-p.z*.0012,0.)*smoothstep(R*R*1.6,0.,l); } o=vec4(clamp(1.-s/14.*2.6,0.,1.)); }`, du);
const aoBl = pass(LZ + `uniform sampler2D t; uniform vec2 uD; void main(){ float z=lz(v),s=0.,w=0.; for(int i=-3;i<=3;i++){ vec2 q=v+uD*float(i); float k=exp(-abs(lz(q)-z)/z*50.); s+=texture(t,q).r*k; w+=k; } o=vec4(s/w); }`, { ...du, t: { value: null }, uD: { value: new THREE.Vector2() } });
const combM = pass(`uniform sampler2D t,tA,tD; uniform mat4 uI,uPV; uniform float uB; vec3 g(vec2 p){ vec3 c=texture(t,p).rgb; if(!(c.r+c.g+c.b<1e5)) c=vec3(.08,.10,.13); c=min(c,vec3(14.)); float a=texture(tA,p).r; float l=dot(c,vec3(.3,.6,.1)); return c*mix(a,1.,smoothstep(.55,1.6,l)); }
 void main(){ float z=texture(tD,v).r; vec4 w=uI*vec4(vec3(v,z)*2.-1.,1.); w/=w.w; vec4 p=uPV*w; vec2 q=p.w>0.?(p.xy/p.w*.5+.5-v)*uB:vec2(0.); float l=length(q); if(l>.05)q*=.05/l; float h=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5; if(l<.0008){o=vec4(g(v),1.);return;} float ca=texture(t,v).a; if(ca<.02){o=vec4(g(v),1.);return;} vec3 s=vec3(0.); float sw=1e-4; for(int i=0;i<11;i++){ vec2 u=v+q*((float(i)+.5+h)/11.-.5); float k=clamp(texture(t,u).a,0.,1.); s+=g(u)*k; sw+=k; } o=vec4(mix(g(v),s/sw,clamp(ca,0.,1.)),1.); }`, { t: { value: main.texture }, tA: { value: aoA.texture }, tD: du.tD, uI: { value: IVP }, uPV: { value: PVP }, uB: { value: .34 } });
const dnM = pass(`uniform sampler2D t; uniform vec2 uD; uniform float uF; vec3 s(vec2 p){ vec3 c=texture(t,p).rgb; if(uF>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.35,1.5,l)/(1.+l*.12); } return c; } void main(){ vec3 c=s(v)*.25; for(int i=0;i<4;i++){ float a=float(i)*1.5708; c+=s(v+vec2(cos(a),sin(a))*uD*1.9)*.0833; c+=s(v+vec2(cos(a+.785),sin(a+.785))*uD*1.5)*.1042; } o=vec4(c,1.); }`, { t: { value: null }, uD: { value: new THREE.Vector2() }, uF: { value: 0 } });
const upM = pass(`uniform sampler2D t,u; uniform vec2 uD; uniform float uK; void main(){ vec3 c=texture(u,v).rgb*.25; for(int i=0;i<8;i++){ float a=float(i)*.7854; c+=texture(u,v+vec2(cos(a),sin(a))*uD*1.3).rgb*.09375; } o=vec4(texture(t,v).rgb+c*uK,1.); }`, { t: { value: null }, u: { value: null }, uD: { value: new THREE.Vector2() }, uK: { value: .9 } });
const finM = pass(`uniform sampler2D t,b; uniform float uT,uE,uFd,uAs; vec3 aces(vec3 c){ c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); }
 void main(){ vec2 c=v-.5; float r2=dot(c*vec2(uAs/1.6,1.),c*vec2(uAs/1.6,1.)); vec3 x=vec3(texture(t,v+c*r2*.0035).r,texture(t,v).g,texture(t,v-c*r2*.0035).b); x+=texture(b,v).rgb*.105; x*=uE*(1.-r2*.62); x=mix(vec3(dot(x,vec3(.25,.65,.1))),x,1.04); x=aces(x*1.72); x=pow(x,vec3(1./2.2)); x=mix(x,x*x*(3.-2.*x),.42); x+=vec3(-.006,.0,.012)*(1.-smoothstep(0.,.4,x.g)); float g=fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.,vec2(12.9898,78.233)))*43758.5453)-.5; x+=g*.018; o=vec4(x*uFd,1.); }`, { t: { value: comb.texture }, b: { value: ups[0].texture }, uT: UN.uT, uE: { value: 1 }, uFd: { value: 1 }, uAs: { value: 1 } });

let PR = 1, VW = 0, VH = 0;
function resize() { VW = innerWidth; VH = innerHeight; renderer.setPixelRatio(PR); renderer.setSize(VW, VH); const w = Math.floor(VW * PR), h = Math.floor(VH * PR); main.setSize(w, h); comb.setSize(w, h); aoA.setSize(w >> 1, h >> 1); aoB.setSize(w >> 1, h >> 1); mips.forEach((m, i) => { const q = 2 << i; m.setSize(Math.max(2, Math.floor(w / q)), Math.max(2, Math.floor(h / q))); ups[i].setSize(m.width, m.height); }); }

// ---------- 카메라 연출 ----------
const eu = new THREE.Euler(0, 0, 0, 'YXZ'), RAD = Math.PI / 180;
function camera(t) {
  const y = fallY(t), s = spine(y); let z = 5.3 - 1.0 * sm(0, 1.6, t) - 6.35 * smr(.95, 3.05, t); const f = sm(FALL, FALL + .9, t);
  const jit = .5 * sm(5, 7, t) * (1 - sm(9, 11, t));
  cam.position.set(s[0] * (y < 0 ? 1 : 0) + Math.sin(t * .9) * .03 + Math.sin(t * 23) * .03 * jit, 1.42 + .22 * sm(1.4, 3.6, t) + Math.sin(t * 1.7) * .012 + y, z + (s[1] + 2) + Math.cos(t * 19) * .03 * jit);
  const pitch = -1 * sm(1.4, 3, t) + 3.5 * sm(1.6, 2.8, t) * (1 - sm(2.9, 4.4, t)) - 9 * sm(3.4, 4.6, t) - 50 * smr(4.45, 6.0, t) + 17 * sm(6.0, 7.5, t) - 15 * sm(8.2, 11, t);
  const yaw = 5 * sm(1.7, 3, t) * (1 - sm(2.8, 4.3, t)) - 5 * sm(3, 4.4, t) * (1 - sm(4.4, 5.4, t)) + 13 * sm(5.6, 8, t) * (1 - sm(8, 11.2, t));
  const roll = 180 * smr(5.4, 11.0, t) + Math.sin(t * 2.3) * .5 * jit;
  const sh = shake(W.groups, t) * .34;
  eu.set((pitch + Math.sin(t * 17) * .12 * jit + Math.sin(t * 71) * sh) * RAD, (yaw + Math.sin(t * 59 + 1) * sh * .6) * RAD, (roll + Math.sin(t * 47 + 2) * sh * .8) * RAD); cam.quaternion.setFromEuler(eu);
  const asp = VW / VH; let fov = 50 + 14 * sm(1.2, 2.4, t) + 10 * sm(5, 6.6, t) - 9 * sm(9.4, 12, t); if (asp < 1.3) fov = 2 * Math.atan(Math.tan(fov * RAD / 2) * Math.min(1.45, 1.3 / asp)) / RAD; cam.fov = fov; cam.aspect = asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  return new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
}
function frame(t) {
  PVP.copy(camera(t - 1 / 48)); VP.copy(camera(t)); IVP.copy(VP).invert(); UN.uT.value = t; UN.uCam.value.copy(cam.position);
  const p = W.person; UN.uP.value.set(p.x + (t - 7) * .7 + .88, p.y + 1, p.z - .1);
  { let v = 0; for (const b of BEATS) if (t > b) v += Math.exp(-(t - b) * 5.5); UN.uPulse.value = .34 * v * sm(1.2, 1.8, t); } debris.material.uniforms.uK.value = sm(4.55, 5.3, t) * (1 - .5 * sm(10, 12, t)); debris.visible = t > 4.55; for (const f of figs) f.update(t, cam);
  const c0 = performance.now(); place(t); info.cpu = +(performance.now() - c0).toFixed(1); PU.uA.value = VW / VH; PU.uO.value = .25 + .75 * sm(1.2, 2, t); du.uTan.value.set(Math.tan(cam.fov * RAD / 2) * cam.aspect, Math.tan(cam.fov * RAD / 2)); du.uPx.value.set(1 / main.width, 1 / main.height);
  renderer.setRenderTarget(main); renderer.setClearColor(0x120d0a, 1); renderer.clear(); renderer.info.autoReset = false; renderer.info.reset(); renderer.render(scene, cam); info.tris = renderer.info.render.triangles;
  run(aoM, aoA); aoBl.uniforms.t.value = aoA.texture; aoBl.uniforms.uD.value.set(1 / aoA.width, 0); run(aoBl, aoB); aoBl.uniforms.t.value = aoB.texture; aoBl.uniforms.uD.value.set(0, 1 / aoA.height); run(aoBl, aoA);
  run(combM, comb); let src = comb; mips.forEach((m, i) => { dnM.uniforms.t.value = src.texture; dnM.uniforms.uD.value.set(1 / src.width, 1 / src.height); dnM.uniforms.uF.value = i ? 0 : 1; run(dnM, m); src = m; });
  let up = mips[6]; for (let i = 5; i >= 0; i--) { upM.uniforms.t.value = mips[i].texture; upM.uniforms.u.value = up.texture; upM.uniforms.uD.value.set(1 / up.width, 1 / up.height); run(upM, ups[i]); up = ups[i]; }
  finM.uniforms.uE.value = 1.25 + .1 * sm(5, 7, t); finM.uniforms.uFd.value = sm(-.05, .35, t); finM.uniforms.uAs.value = VW / VH; run(finM, null);
}

// ---------- 경로 가시성: 카메라 길이 정해져 있으므로 보이는 부재만 미리 골라 둔다 ----------
const idM = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec4 iA; flat out float k; void main(){ k=iA.z; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'precision highp float; flat in float k; out vec4 o; void main(){ float a=k+1.; o=vec4(mod(a,256.),mod(floor(a/256.),256.),floor(a/65536.),255.)/255.; }' });
function visibility() {
  const w = 1200, h = 620, rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), px = new Uint8Array(w * h * 4), S = [], n = Math.ceil(13.4 / PDT) + 2; cover = Math.max(1.94, VW / VH); PVS = null; dome.visible = dust.visible = debris.visible = false; bodies.forEach(b => { b.visible = false; }); scene.overrideMaterial = idM; renderer.setClearColor(0, 0);
  for (let k = 0; k < n; k++) { mark = new Uint8Array(NI); const t = k * PDT; camera(t); cam.fov = Math.min(150, cam.fov * 1.1); cam.aspect = cover; cam.updateProjectionMatrix(); VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); place(t); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, w, h, px); for (let i = 0; i < px.length; i += 4) { const a = px[i] + px[i + 1] * 256 + px[i + 2] * 65536; if (a) mark[a - 1] = 1; } S.push(mark); }
  mark = null; scene.overrideMaterial = null; dome.visible = dust.visible = true; rt.dispose();
  const P = []; for (let k = 0; k < n - 1; k++) { const s = [k - 1, k, k + 1, k + 2].map(i => S[Math.max(0, Math.min(n - 1, i))]); P.push(types.map(T => { const l = []; for (let i = 0; i < T.n; i++) { const q = T.id + i; if (s[0][q] || s[1][q] || s[2][q] || s[3][q] || T.g[i] >= 0) l.push(i); } return Int32Array.from(l); })); } PVS = P;
}
// ---------- 재생 ----------
info.build = [Math.round(T1 - T0), Math.round(performance.now() - T1)]; PR = Q.has('pr') ? +Q.get('pr') : Math.min(devicePixelRatio, 1.5); resize(); { const a = performance.now(); visibility(); info.pvs = Math.round(performance.now() - a); } addEventListener('resize', () => { resize(); if (VW / VH > cover || VW / VH < 1.3) PVS = null; if (CAP) frame(last); });
let last = 0; window.__info = info; window.__dbg = { types, frame, renderer, setPR(p) { PR = p; resize(); }, mat, main, dome, dust, debris, figs }; window.__frame = t => { last = t; const a = performance.now(); frame(t); const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); info.ms = performance.now() - a; return JSON.stringify(info); };
const sound = CAP ? null : score(W.groups); sound?.catch(() => {}); // 소리를 못 만드는 환경에서도 화면은 그대로 나온다
if (CAP) { __frame(+Q.get('cap') || 0); window.__ready = 1; }
else {
  { // 예열 + 이 기기에 맞는 해상도를 시작 전에 고른다(재생 중 끊김 방지)
    const gl = renderer.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let t = 0; t <= 12.4; t += .4) { frame(t); sync(); }
    for (let k = 0; k < 6; k++) { const a = performance.now(); for (const t of [3, 5.5, 7.6, 9, 3.4, 11]) { frame(t); sync(); } const ms = (performance.now() - a) / 6; info.ms = ms; if (ms < 15.5 || PR <= .72 || Q.has('pr')) break; PR = Math.max(.72, PR * Math.max(.72, Math.sqrt(14 / ms))); resize(); }
  }
  let st = performance.now() + 250, prev = 0, slow = 0, n = 0; // 브라우저는 클릭 전에는 소리를 막는다: 첫 재생은 무음일 수 있고, 클릭하면 소리와 함께 처음부터
  const AC = window.AudioContext && new AudioContext(); let track = null, node = null, mute = false; const play = off => { if (node) { node.stop(); node = null; } if (!track || !AC || AC.state !== 'running' || off >= track.duration) return; node = AC.createBufferSource(); node.buffer = track; const g = AC.createGain(); g.gain.value = mute ? 0 : 1; node.vol = g.gain; node.connect(g).connect(AC.destination); node.start(AC.currentTime + Math.max(0, -off), Math.max(0, off)); };
  if (AC) sound.then(b => { track = b; play((performance.now() - st) / 1000); }).catch(() => {});
  const replay = async () => { if (AC && AC.state !== 'running') await Promise.race([AC.resume(), new Promise(r => setTimeout(r, 400))]).catch(() => {}); st = performance.now() + 60; play(-.06); }; addEventListener('pointerdown', replay); addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'KeyR') replay(); if (e.code === 'KeyM') { mute = !mute; if (node) node.vol.value = mute ? 0 : 1; } });
  document.addEventListener('visibilitychange', () => { prev = 0; });
  renderer.setAnimationLoop(now => {
    const dt = now - prev; if (Q.has('stat')) (window.__dt ??= []).push([+((now - st) / 1000).toFixed(2), Math.round(dt * 10) / 10, +PR.toFixed(2), info.cpu]); if (prev && dt < 400) { n++; if (dt > 40) slow++; if (n >= 24) { if (slow > 14 && PR > .7) { PR = Math.max(.7, PR * .84); resize(); } n = slow = 0; } } prev = now;
    const t = Math.max(0, (now - st) / 1000); frame(t < 12 ? t : 12 + (1 - Math.exp(-(t - 12) * .5)) * 1.2); // 12초 뒤엔 뒤집힌 채 서서히 멎는다
  });
}
