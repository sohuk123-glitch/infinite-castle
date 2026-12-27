// 인물: 뼈대 자세를 보간하고, 옷은 매 프레임 바람 방향으로 다시 짠다. 모두 이 장면을 위해 새로 디자인한 인물이다
import * as THREE from 'three';
import { BEATS, fallY, spine, sm } from './world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t;
const VS = `in vec3 aC; in vec2 aK; in vec2 aU; out vec3 vW,vN,vC; out vec2 vK,vU; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; vC=aC; vK=aK; vU=aU; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `precision highp float; in vec3 vW,vN,vC; in vec2 vK,vU; uniform vec3 uCam,uKey,uKeyC,uBack,uBackC; uniform vec3 uGl; uniform float uAl,uT; out vec4 o;
vec3 fogc(vec3 vd){ vec3 f=mix(vec3(.265,.155,.078),vec3(.055,.112,.185),smoothstep(.10,-.60,vd.y)); return f*(1.+.35*exp(-abs(vd.y+.05)*5.)); }
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
void main(){ vec3 Vv=uCam-vW; float d=length(Vv); vec3 V=Vv/d, n=normalize(vN+vec3(1e-5)); if(dot(n,V)<0.) n=-n; int k=int(vK.x+.5);
 vec2 g=vU*vec2(420.,420.); float wv=.94+.06*sin(g.x)*sin(g.y)*clamp(6./d,0.,1.); vec3 alb=vC*(k==0?wv*(.93+.14*h(floor(vU*vec2(60.,3.)))):1.);
 float a=vK.y, kd=max(dot(n,uKey)*.75+.25,0.), bd=max(dot(n,uBack),0.), rim=pow(clamp(1.-dot(n,V),0.,1.),2.6);
 vec3 E=uKeyC*kd+uBackC*bd+vec3(.13,.17,.24)*(.6-.4*n.y)+vec3(.12,.08,.05);
 vec3 c=alb*E*a+(alb*.55+.10)*uBackC*rim*.55*(.4+.6*a);
 vec3 H=normalize(uKey+V); float s=pow(max(dot(n,H),0.),k==2?60.:k==3?26.:14.);
 if(k==2) c=vec3(.42,.46,.52)*(.25+.9*pow(.5+.5*dot(reflect(-V,n),uBack),3.))+uKeyC*s*2.6+uGl; else if(k==3) c+=uKeyC*s*.10; else if(k==4) c=alb*(uBackC*.55+E*.35); else c+=uKeyC*s*.02;
 float below=smoothstep(12.,-170.,vW.y-uCam.y), tr=exp(-pow(max(d-8.,0.)*.0064,1.25)); o=vec4(max(c*tr+fogc(-V)*(1.-tr),0.),uAl); }`;

export class Figure {
  constructor(parts, alpha) {
    let n = 0, m = 0; for (const p of parts) { p.o = n; n += (p.nu + 1) * (p.nv + 1); m += p.nu * p.nv * 6; }
    this.parts = parts; this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3); const C = new Float32Array(n * 3), U = new Float32Array(n * 2), K = this.K = new Float32Array(n * 2), I = new Uint32Array(m); let q = 0;
    for (const p of parts) for (let j = 0; j <= p.nv; j++) for (let i = 0; i <= p.nu; i++) { const k = p.o + j * (p.nu + 1) + i, c = typeof p.c === 'function' ? p.c(i / p.nu, j / p.nv) : p.c; C.set(c, k * 3); U[k * 2] = i / p.nu; U[k * 2 + 1] = j / p.nv; K[k * 2] = p.k || 0; if (i < p.nu && j < p.nv) { const l = k + p.nu + 1; I[q++] = k; I[q++] = k + 1; I[q++] = l; I[q++] = k + 1; I[q++] = l + 1; I[q++] = l; } }
    const g = new THREE.BufferGeometry(); const at = (nm, a, s, dyn) => { const b = new THREE.BufferAttribute(a, s); if (dyn) b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(nm, b); }; at('position', this.P, 3, 1); at('normal', this.N, 3, 1); at('aC', C, 3); at('aK', K, 2, 1); at('aU', U, 2); g.setIndex(new THREE.BufferAttribute(I, 1));
    this.u = { uCam: { value: null }, uT: { value: 0 }, uAl: { value: alpha }, uKey: { value: V(0, 1, 0) }, uKeyC: { value: V() }, uBack: { value: V(0, 0, 1) }, uBackC: { value: V() }, uGl: { value: V() } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: this.u, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = 3;
  }
  weave() {
    const { P, N, K } = this, o = [0, 0, 0, 1];
    for (const p of this.parts) { const w = p.nu + 1, wrap = p.wrap;
      for (let j = 0; j <= p.nv; j++) for (let i = 0; i <= p.nu; i++) { o[3] = 1; p.f(i / p.nu, j / p.nv, o); const k = p.o + j * w + i; P[k * 3] = o[0]; P[k * 3 + 1] = o[1]; P[k * 3 + 2] = o[2]; K[k * 2 + 1] = o[3]; }
      for (let j = 0; j <= p.nv; j++) for (let i = 0; i <= p.nu; i++) { const k = p.o + j * w + i, i0 = i > 0 ? i - 1 : wrap ? p.nu - 1 : 0, i1 = i < p.nu ? i + 1 : wrap ? 1 : i, a = (p.o + j * w + i0) * 3, b = (p.o + j * w + i1) * 3, c = (p.o + Math.max(0, j - 1) * w + i) * 3, d = (p.o + Math.min(p.nv, j + 1) * w + i) * 3;
        const x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], X = P[d] - P[c], Y = P[d + 1] - P[c + 1], Z = P[d + 2] - P[c + 2]; let nx = y * Z - z * Y, ny = z * X - x * Z, nz = x * Y - y * X; const l = Math.hypot(nx, ny, nz) || 1; N[k * 3] = nx / l; N[k * 3 + 1] = ny / l; N[k * 3 + 2] = nz / l; }
    }
    const a = this.mesh.geometry.attributes; a.position.needsUpdate = a.normal.needsUpdate = a.aK.needsUpdate = true;
  }
}
// 휘어진 길을 따라가는 관: pts() → 점 3개, r(u,v) → [옆 반지름, 앞뒤 반지름]
const q1 = V(), q2 = V(), q3 = V(), q4 = V(), REF = V(.13, .1, 1);
export const bez = (a, b, c, t, o) => { const s = 1 - t; return o.set(a.x * s * s + b.x * 2 * s * t + c.x * t * t, a.y * s * s + b.y * 2 * s * t + c.y * t * t, a.z * s * s + b.z * 2 * s * t + c.z * t * t); };
export const tube = (pts, r, c, k = 0, nu = 14, nv = 10, extra) => ({ nu, nv, c, k, wrap: 1, f(u, v, o) { const [a, b, d] = pts(); bez(a, b, d, v, q1); bez(a, b, d, Math.min(1, v + .02), q2); bez(a, b, d, Math.max(0, v - .02), q3); q2.sub(q3).normalize(); q3.crossVectors(q2, REF).normalize(); q4.crossVectors(q3, q2); const R = r(u, v), A = u * TAU, x = Math.cos(A) * R[0], y = Math.sin(A) * R[1]; o[0] = q1.x + q3.x * x + q4.x * y; o[1] = q1.y + q3.y * x + q4.y * y; o[2] = q1.z + q3.z * x + q4.z * y; o[3] = R[2] ?? 1; if (extra) extra(u, v, o); } });
export const ball = (c, r, col, k = 1) => ({ nu: 16, nv: 12, c: col, k, wrap: 1, f(u, v, o) { const p = c(), a = u * TAU, b = v * Math.PI, s = Math.sin(b); o[0] = p.x + Math.cos(a) * s * r[0]; o[1] = p.y + Math.cos(b) * r[1]; o[2] = p.z + Math.sin(a) * s * r[2]; } });
const knee = (a, b, m) => m; const mid = (a, b, bend, o) => o.copy(a).add(b).multiplyScalar(.5).add(bend);

// ---------- 악사: 딱따기로 성을 움직이는 이 ----------
export const STAGE = [-2.95, .95, -8.3];
export function musician() {
  const S = { hR: V(), hL: V(), chest: V(), head: V(), sR: V(), sL: V(), eR: V(), eL: V(), lean: 0, t: 0, hit: 0 };
  const IV = [.040, .046, .085], TEAL = [.27, .135, .045], CORD = [.52, .10, .04], DARK = [.012, .011, .014], WOOD = [.42, .22, .10];
  const sleeve = (a, e, w) => tube(() => [a, e, w], (u, v) => { const A = u * TAU, dn = Math.max(0, Math.sin(A + (a === S.sR ? 0 : 0))), wd = mix(.075, .15, v * v); return [wd * (1 + .06 * Math.sin(A * 5 + v * 4)), wd, mix(1, .6, v * .5)]; }, IV, 0, 22, 14, (u, v, o) => { const h = Math.pow(v, 1.3) * Math.max(0, q4.y > 0 ? -Math.sin(u * TAU) : Math.sin(u * TAU)); o[1] -= h * .46; o[2] += h * .03 * Math.sin(S.t * 3 + v * 4); o[3] = 1 - .35 * h; });
  const block = (h, sg) => ({ nu: 4, nv: 3, c: WOOD, k: 3, wrap: 1, f(u, v, o) { const A = u * TAU + Math.PI / 4, r = v === 0 || v === 1 ? 0 : .042, y = v < .5 ? -.15 : .15; o[0] = h.x - sg * .03 + Math.cos(A) * r; o[1] = h.y + y * .97 + .03; o[2] = h.z + .05 + Math.sin(A) * r + y * .35; } });
  const wing = sg => ({ nu: 10, nv: 8, c: TEAL, k: 0, f(u, v, o) { const x = mix(.05, .47, v), c = S.chest; o[0] = c.x + sg * x; o[1] = c.y + .11 - .03 * v + .15 * v * v - Math.abs(u - .5) * .13 * (1 - v * .5); o[2] = c.z + mix(-.20, .20, u) * (1 - .25 * v) + .012 * Math.sin(u * 26); o[3] = .82 + .18 * Math.cos(u * 26); } });
  const parts = [
    { nu: 80, nv: 26, c: (u, v) => v > .95 ? TEAL : IV, wrap: 1, f(u, v, o) { // 꿇은 무릎 위로 둥글게 덮이고 바닥에 길게 퍼지는 옷자락
      const A = u * TAU, fr = Math.sin(A), cx = Math.cos(A), fold = Math.sin(A * 9 + Math.sin(A * 2 + 1) * 2) * .5 + Math.sin(A * 17 + 2) * .28, k = Math.min(1, v / .58), e = Math.max(0, (v - .58) / .42), kn = Math.exp(-((Math.abs(cx) - .45) ** 2) * 9) * Math.max(0, fr);
      const rx = mix(.16, .40, Math.sin(k * 1.57)) + e * (.34 + .10 * fold) + kn * .02, rz = mix(.13, fr > 0 ? .46 + .10 * kn : .34, Math.sin(k * 1.57)) + e * ((fr > 0 ? .16 : .50) + .08 * fold);
      o[0] = cx * rx; o[2] = fr * rz; o[1] = e > 0 ? .015 + .022 * (fold + .8) * (1 - e * .6) + .05 * (1 - e) ** 3 : .065 + .34 * Math.pow(Math.max(0, 1 - Math.pow(k, 1.5)), .95) + .05 * kn * Math.sin(k * Math.PI); o[3] = .70 + .30 * fold * (.35 + .65 * v); } },
    tube(() => [q5.set(0, .30, 0), q6.set(0, .55, .01), S.chest], (u, v) => [mix(.225, .22, v), mix(.17, .145, v), .95], IV, 0, 20, 8),
    { nu: 20, nv: 3, c: CORD, k: 0, wrap: 1, f(u, v, o) { const A = u * TAU; o[0] = Math.cos(A) * .236; o[1] = mix(.37, .46, v); o[2] = Math.sin(A) * .186; } },
    { nu: 14, nv: 10, c: TEAL, k: 0, f(u, v, o) { const c = S.chest, w = mix(.15, .125, v); o[0] = mix(-w, w, u) + c.x * (1 - v); o[1] = mix(c.y + .06, .38, v); o[2] = mix(c.z, 0, v) + .165 * Math.sqrt(Math.max(0, 1 - (o[0] / .26) ** 2)) + .022; o[3] = .8 + .2 * Math.cos(u * 25); } },
    wing(1), wing(-1), sleeve(S.sR, S.eR, S.hR), sleeve(S.sL, S.eL, S.hL),
    tube(() => [S.chest, q7.copy(S.chest).lerp(S.head, .5), S.head], () => [.05, .05], [.50, .34, .24], 1, 10, 4),
    ball(() => S.head, [.092, .118, .10], [.56, .39, .28]), ball(() => S.hR, [.04, .045, .045], [.56, .39, .28]), ball(() => S.hL, [.04, .045, .045], [.56, .39, .28]), block(S.hR, 1), block(S.hL, -1),
    // 챙 넓은 옻칠 갓과, 챙에서 드리운 얇은 천
    { nu: 36, nv: 14, c: DARK, k: 3, wrap: 1, f(u, v, o) { const A = u * TAU, h = S.head, r = v < .12 ? mix(.02, .345, v / .12) : v < .62 ? mix(.345, .11, (v - .12) / .5) : .105 * Math.sqrt(Math.max(0, 1 - ((v - .62) / .38) ** 3)), y = v < .12 ? .03 : v < .62 ? .03 + .09 * ((v - .12) / .5) ** .8 : .12 + .075 * ((v - .62) / .38); o[0] = h.x + Math.cos(A) * r; o[1] = h.y + y - Math.sin(A) * r * .10; o[2] = h.z + Math.sin(A) * r; } },
    { nu: 44, nv: 10, c: (u, v) => v > .93 ? CORD : [mix(.13, .24, v), mix(.095, .17, v), mix(.07, .11, v)], k: 0, f(u, v, o) { const A = mix(-.05, 1.05, u) * Math.PI, h = S.head, fo = Math.sin(u * 47) * .5 + Math.sin(u * 23 + 1) * .4, sw = S.hit * .09 * v * v + .010 * Math.sin(S.t * 2.1 + u * 5) * v, R = mix(.135, .185, v) + fo * .011 * (.4 + v); o[0] = h.x + Math.cos(A) * R; o[1] = h.y + .075 - v * (.24 + .10 * Math.sin(A)) + sw * .4; o[2] = h.z + Math.sin(A) * R + sw; o[3] = .72 + .28 * fo; } },
  ];
  const fig = new Figure(parts, 1); const M = new THREE.Matrix4().makeRotationY(.30); M.scale(new THREE.Vector3(1.14, 1.14, 1.14)).setPosition(STAGE[0], STAGE[1] + .08, STAGE[2] - .1); fig.mesh.matrix.copy(M); fig.u.uKey.value.set(.55, .45, .70).normalize(); fig.u.uBack.value.set(-.35, .35, -.87).normalize();
  fig.update = t => {
    fig.mesh.visible = t < 6.2; if (!fig.mesh.visible) return; S.t = t;
    let open = .25, pv = -1; S.hit = 0; for (const b of BEATS) { const c = b - .06; if (t >= c) { S.hit = Math.exp(-(t - c) * 6); pv = c; } }
    const nx = BEATS.map(b => b - .06).find(c => c > t); // 치켜들었다가 순식간에 맞부딪는다
    const rise = nx === undefined ? sm(pv + .3, pv + 1.1, t) * .35 : sm(Math.max(pv + .14, nx - .62), nx - .2, t) * (1 - Math.pow(sm(nx - .11, nx, t), 1.4)); open = rise + .06 * (pv > 0 && t - pv > .05 ? sm(pv + .05, pv + .2, t) * (1 - rise) : 0); const up = rise;
    S.lean = .10 * up - .16 * S.hit; S.chest.set(0, .76 + .02 * up - .03 * S.hit, .02 - S.lean * .8); S.head.set(0, S.chest.y + .235, S.chest.z + .035 - S.lean * .35 + .03 * S.hit);
    for (const [s, h, e, sh] of [[1, S.hR, S.eR, S.sR], [-1, S.hL, S.eL, S.sL]]) { sh.set(s * .18, S.chest.y + .03, S.chest.z); h.set(s * (.045 + .40 * open), .72 + .50 * up, .42 - .10 * up); e.set(s * (.36 + .14 * open), .52 + .16 * up, .22); }
    const p = .7 + .3 * Math.sin(t * 6) * .1 + S.hit * .8; fig.u.uKeyC.value.set(1.0, .60, .30).multiplyScalar(1.5 * p); fig.u.uBackC.value.set(1.0, .62, .30).multiplyScalar(1.5 * p); fig.weave();
  };
  return fig;
}
const q5 = V(), q6 = V(), q7 = V(), q8 = V(), q9 = V();

// ---------- 검객: 카메라와 함께 떨어지다 부서진 문짝을 박찬다 ----------
export const KICK = 6.62;
const J = ['pel', 'che', 'hea', 'eR', 'hR', 'eL', 'hL', 'kR', 'fR', 'kL', 'fL', 'sw'];
const POSE = { // 오른쪽 +x, 위 +y, 가슴 방향 +z. sw = 칼끝 방향
  fall: [[0, .95, 0], [0, 1.38, .05], [0, 1.66, .10], [.50, 1.42, -.05], [.70, 1.62, .12], [-.48, 1.36, -.04], [-.74, 1.50, .06], [.24, .56, .06], [.30, .22, -.26], [-.20, .50, .16], [-.26, .12, -.10], [.72, .55, -.42]],
  land: [[0, .55, -.16], [.02, .88, .12], [.02, 1.08, .32], [.42, .72, -.12], [.50, .55, -.42], [-.36, .68, .30], [-.22, .40, .52], [.22, .56, .28], [.17, .06, -.02], [-.24, .52, .26], [-.20, .06, -.10], [.30, .10, -.95]],
  leap: [[0, 1.02, 0], [.02, 1.46, .10], [.02, 1.72, .22], [.44, 1.36, -.22], [.66, 1.12, -.42], [-.34, 1.62, .26], [-.42, 1.88, .48], [.12, .58, -.12], [.14, .16, -.36], [-.16, .92, .44], [-.17, .52, .30], [.45, -.25, -.86]],
  dive: [[0, .95, 0], [0, 1.40, .03], [0, 1.68, .08], [.30, 1.18, -.16], [.36, .92, -.30], [-.28, 1.16, -.12], [-.34, .88, -.20], [.10, .52, .00], [.10, .10, -.08], [-.10, .54, -.05], [-.12, .16, -.22], [.12, -.92, -.36]],
};
const KP = [[5.0, 'fall'], [5.95, 'fall'], [6.32, 'land'], [KICK - .06, 'land'], [KICK + .12, 'leap'], [7.25, 'leap'], [7.95, 'dive'], [20, 'dive']];
const KO = [[5.0, [-.2, .9, -.35], [.1, -.35, -.95]], [5.8, [-.45, .75, -.45], [.1, -.4, -.9]], [6.3, [-.84, .48, -.10], [-.35, -.55, -.75]], [KICK, [-.86, .46, -.15], [-.35, -.55, -.75]], [7.2, [-.80, .30, -.50], [-.3, -.35, -.88]], [8.05, [-.10, -.10, -1], [0, -1, .1]], [20, [-.05, -.10, -1], [0, -1, .1]]];
const KX = [[4.95, [1.9, 4.2, -2.2]], [5.65, [1.5, .7, -5.0]], [6.3, [2.2, -.35, -6.0]], [KICK, [2.25, -.55, -6.0]], [7.1, [-.5, .75, -6.8]], [7.8, [-3.0, 1.7, -10]], [8.6, [-3.4, 1.6, -20]], [9.4, [-3, 1, -40]]];
const herm = (K, t, o) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], h = c[0] - b[0], s = Math.min(1, Math.max(0, (t - b[0]) / h)), m = j => [(c[1][j] - a[1][j]) / Math.max(1e-3, c[0] - a[0]) * h, (d[1][j] - b[1][j]) / Math.max(1e-3, d[0] - b[0]) * h]; for (let j = 0; j < 3; j++) { const [p, q] = m(j); o.setComponent(j, b[1][j] * (2 * s ** 3 - 3 * s * s + 1) + p * (s ** 3 - 2 * s * s + s) + c[1][j] * (3 * s * s - 2 * s ** 3) + q * (s ** 3 - s * s)); } return o; };
const basis = (up, fw) => { const y = V(...up).normalize(), z = V(...fw); z.addScaledVector(y, -z.dot(y)).normalize(); const x = V().crossVectors(y, z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
const KQ = KO.map(k => [k[0], basis(k[1], k[2])]);

export function swordsman() {
  const S = { t: 0, w: V(), sR: V(), sL: V(), nk: V(), hipR: V(), hipL: V(), tail: V(), dir: V() }; for (const j of J) S[j] = V();
  const ASH = [.50, .49, .46], INK = [.045, .055, .085], IND = [.06, .085, .16], RED = [.62, .055, .030], SK = [.56, .38, .27], HAIR = [.018, .016, .02];
  const lag = (base, len, amp, ph, side) => (u, v, o) => { const b = base(), w = S.w, t = S.t, a = amp * v; const s1 = Math.sin(v * 7 - t * 15 + ph) * a, s2 = Math.cos(v * 5.2 - t * 11 + ph * 2) * a; q8.set(w.z, w.x, w.y).cross(w).normalize(); q9.crossVectors(w, q8); const tw = Math.sin(v * 4 - t * 7 + ph) * .9, wd = side(v) * (u - .5), c = Math.cos(tw), s = Math.sin(tw); for (const [k, ax] of [[0, 'x'], [1, 'y'], [2, 'z']]) o[k] = b[ax] + w[ax] * len * v + q8[ax] * (s1 + wd * c) + q9[ax] * (s2 + wd * s); o[3] = .72 + .28 * Math.cos(v * 7 - t * 15 + ph); };
  const ribbon = (base, len, amp, ph, wd, c, k = 0, nv = 34) => ({ nu: 5, nv, c, k, f: lag(base, len, amp, ph, v => wd * (.75 + .5 * v)) });
  const arm = (a, e, h) => [tube(() => [a, e, h], (u, v) => { const w = mix(.075, .17, Math.pow(v, 1.4)); return [w, w * .8, .95 - .25 * v]; }, ASH, 0, 18, 14, (u, v, o) => { const k = v * v * (.16 * Math.sin(u * Math.PI) ** 2) , f = .02 * v * Math.sin(u * TAU * 3 - S.t * 21 + v * 6); o[0] += S.w.x * (k + f); o[1] += S.w.y * (k + f); o[2] += S.w.z * (k + f); }), tube(() => [e, q5.copy(e).lerp(h, .6), h], () => [.036, .036], INK, 0, 10, 5), ball(() => h, [.042, .05, .042], SK)];
  const leg = (hp, k, f) => [tube(() => [hp, q5.copy(k).lerp(q6.copy(hp).add(f).multiplyScalar(.5), -.55), q7.copy(k).lerp(f, .72)], (u, v) => { const w = mix(.115, .185, v), r = 1 + .10 * Math.sin(u * TAU * 7) * v; return [w * r, w * r * .92, .8 + .2 * Math.sin(u * TAU * 7)]; }, IND, 0, 30, 14, (u, v, o) => { const q = Math.pow(v, 2) * (.10 + .03 * Math.sin(u * TAU * 2 - S.t * 19)); o[0] += S.w.x * q; o[1] += S.w.y * q; o[2] += S.w.z * q; }), tube(() => [k, q5.copy(k).lerp(f, .5), f], (u, v) => [mix(.055, .04, v), mix(.055, .04, v)], INK, 0, 10, 6), ball(() => q5.copy(f).add(q6.set(0, -.02, .05)), [.048, .038, .115], [.62, .58, .50])];
  const parts = [
    tube(() => [S.pel, q5.copy(S.pel).lerp(S.che, .5), S.che], (u, v) => [mix(.15, .185, v), mix(.115, .125, v)], INK, 0, 18, 8),
    tube(() => [q5.copy(S.pel).addScaledVector(S.dir, .06), q6.copy(S.pel).addScaledVector(S.dir, .10), q7.copy(S.pel).addScaledVector(S.dir, .15)], () => [.168, .132], [.40, .30, .16], 0, 18, 3),
    ...leg(S.hipR, S.kR, S.fR), ...leg(S.hipL, S.kL, S.fL), ...arm(S.sR, S.eR, S.hR), ...arm(S.sL, S.eL, S.hL),
    // 겉옷: 등을 감싸고 바람에 부풀어 오른다
    { nu: 34, nv: 22, c: (u, v) => v > .86 ? [.10, .13, .22] : v > .83 ? RED : ASH, f(u, v, o) { const A = mix(-.62, Math.PI + .62, u), c = S.che, back = Math.sin(A), t = S.t, r = 1 + .22 * v; const bx = Math.cos(A) * .215 * r, bz = -back * .165 * r, d = S.dir, k = sm(.05, .95, v), L = .92 * v, fl = Math.sin(u * 13 + t * 17 - v * 8) * .055 * v + Math.sin(u * 27 - t * 23 + v * 5) * .022 * v; const mx = mix(-d.x, S.w.x, k * .8), my = mix(-d.y, S.w.y, k * .8), mz = mix(-d.z, S.w.z, k * .8); o[0] = c.x + bx + mx * L + fl * .5; o[1] = c.y + .13 - (1 - back) * .03 * (1 - v) + my * L + fl * .3; o[2] = c.z + bz + mz * L - fl; o[3] = .74 + .26 * Math.sin(u * 13 + t * 17 - v * 8 + 1.2); } },
    tube(() => [S.che, S.nk, S.hea], () => [.052, .052], SK, 1, 10, 4), ball(() => S.hea, [.09, .118, .105], SK), ball(() => q5.copy(S.hea).add(q6.set(0, .026, -.02)), [.104, .118, .113], HAIR, 3),
    { nu: 18, nv: 8, c: RED, k: 0, wrap: 1, f(u, v, o) { const A = u * TAU, B = v * TAU, r = .052 + .01 * Math.sin(A * 5); o[0] = S.nk.x + Math.cos(A) * (.095 + Math.cos(B) * r * .8); o[1] = S.nk.y + Math.sin(B) * r + .01 * Math.sin(A * 3); o[2] = S.nk.z + Math.sin(A) * (.095 + Math.cos(B) * r * .8); o[3] = .7 + .3 * Math.sin(B); } },
    ribbon(() => q5.copy(S.nk).add(q6.set(.05, 0, -.11)), 2.7, .30, 0, .20, RED), ribbon(() => q5.copy(S.nk).add(q6.set(-.05, 0, -.11)), 2.1, .26, 2.1, .17, [.50, .04, .025]),
    { nu: 9, nv: 16, c: HAIR, k: 3, wrap: 1, f(u, v, o) { lag(() => q5.copy(S.hea).add(q6.set(0, .10, -.10)), .52, .07, 1, () => 0)(.5, v, o); const r = .038 * Math.sin(Math.min(1, v * 1.02 + .12) * Math.PI) + .004, A = u * TAU; o[0] += Math.cos(A) * r; o[1] += Math.sin(A) * r * .5; o[2] += Math.sin(A) * r; o[3] = 1; } },
    // 칼과 칼집
    { nu: 4, nv: 18, c: [.5, .5, .5], k: 2, wrap: 1, f(u, v, o) { const h = S.hR, d = S.sw, A = u * TAU, w = v > .96 ? .001 : .017, L = .10 + v * .82, cv = .06 * v * v; q8.set(-d.y, d.x, .2).normalize(); q9.crossVectors(d, q8); o[0] = h.x + d.x * L + q8.x * (Math.cos(A) * w + cv) + q9.x * Math.sin(A) * .005; o[1] = h.y + d.y * L + q8.y * (Math.cos(A) * w + cv) + q9.y * Math.sin(A) * .005; o[2] = h.z + d.z * L + q8.z * (Math.cos(A) * w + cv) + q9.z * Math.sin(A) * .005; } },
    tube(() => [q5.copy(S.hR).addScaledVector(S.sw, -.16), S.hR, q6.copy(S.hR).addScaledVector(S.sw, .10)], (u, v) => v > .93 ? [.040, .040] : [.017, .017], [.07, .05, .04], 3, 8, 8),
    tube(() => [q5.copy(S.pel).add(q7.set(-.17, .10, .20)), q6.copy(S.pel).add(q8.set(-.21, -.02, -.20)), q9.copy(S.pel).add(q7.set(-.24, -.10, -.58))], () => [.024, .018], [.05, .035, .04], 3, 8, 8),
  ];
  // 부서진 문짝
  const DP = V(), DQ = new THREE.Quaternion(), dv = V(), bar = (cx, cz, sx, sz, sy, c, k) => ({ nu: 4, nv: 3, c, k, wrap: 1, f(u, v, o) { const A = u * TAU + Math.PI / 4, r = v === 0 || v === 1 ? 0 : Math.SQRT2 / 2, y = v < .5 ? -.5 : .5; dv.set(cx + Math.cos(A) * r * sx, y * sy, cz + Math.sin(A) * r * sz).applyQuaternion(DQ); o[0] = DP.x + dv.x; o[1] = DP.y + dv.y; o[2] = DP.z + dv.z; } });
  const WD = [.34, .17, .08], door = [bar(0, 0, 1.62, 2.2, .008, [.74, .64, .48], 4)]; for (const x of [-.83, .83]) door.push(bar(x, 0, .07, 2.3, .06, WD, 0)); for (const z of [-1.13, 1.13, .55]) door.push(bar(0, z, 1.7, .08, .06, WD, 0)); for (let i = 1; i < 6; i++) door.push(bar(-.83 + i * .277, -.28, .022, 1.62, .03, WD, 0)); for (let i = 0; i < 5; i++) door.push(bar(0, -.85 + i * .3, 1.62, .022, .03, WD, 0));
  const fig = new Figure(parts, 0), pan = new Figure(door, 0); fig.panel = pan;
  const tq = new THREE.Quaternion(), iq = new THREE.Quaternion(), pos = V(), up = V(), wp = V(), one = V(1, 1, 1), sq = new THREE.Quaternion(), kp = V(), kq = new THREE.Quaternion();
  const pose = (t, cam) => { let i = 0; while (i < KQ.length - 2 && t > KQ[i + 1][0]) i++; tq.slerpQuaternions(KQ[i][1], KQ[i + 1][1], sm(KQ[i][0], KQ[i + 1][0], t)).premultiply(cam.quaternion); herm(KX, t, pos).applyMatrix4(cam.matrixWorld); const f = sm(7.9, 9.0, t); if (f > 0) { const y = fallY(t) - mix(8, 95, sm(7.6, 9.7, t)), s = spine(y); pos.lerp(wp.set(s[0] - 2.5, y, s[1] - 1), f); } };
  fig.update = (t, cam) => {
    const on = t > 5 && t < 9.7; fig.mesh.visible = on; pan.mesh.visible = t > 5.3 && t < 8.2; if (!on) return; S.t = t;
    let i = 0; while (i < KP.length - 2 && t > KP[i + 1][0]) i++; const a = POSE[KP[i][1]], b = POSE[KP[i + 1][1]], s = sm(KP[i][0], KP[i + 1][0], t); J.forEach((j, k) => S[j].set(mix(a[k][0], b[k][0], s), mix(a[k][1], b[k][1], s), mix(a[k][2], b[k][2], s))); S.sw.normalize();
    const wob = .03 * (1 - sm(6, 6.3, t) * (1 - sm(6.8, 7.2, t))); S.hR.y += Math.sin(t * 9) * wob; S.hL.y += Math.cos(t * 8) * wob; S.fR.z += Math.sin(t * 7) * wob; S.fL.z += Math.cos(t * 7.5) * wob;
    S.dir.copy(S.che).sub(S.pel).normalize(); S.nk.copy(S.che).lerp(S.hea, .55); S.nk.y -= .01; S.sR.copy(S.che).add(q5.set(.185, .06, 0)); S.sL.copy(S.che).add(q5.set(-.185, .06, 0)); S.hipR.copy(S.pel).add(q5.set(.085, -.02, 0)); S.hipL.copy(S.pel).add(q5.set(-.085, -.02, 0));
    pose(t, cam); fig.mesh.matrix.compose(pos, tq, one); iq.copy(tq).invert(); S.w.set(0, 1, 0); { const k = sm(KICK, KICK + .15, t) * (1 - sm(7.1, 7.8, t)); if (k > 0) S.w.add(q5.set(.9, -.2, .3).applyQuaternion(cam.quaternion).multiplyScalar(k * 1.1)); } S.w.applyQuaternion(iq).normalize();
    const fl = .8 + .35 * Math.sin(fallY(t) * .35) * Math.sin(fallY(t) * .11 + 1); for (const F of [fig, pan]) { F.u.uKey.value.set(.55, .35, .75).applyQuaternion(cam.quaternion).normalize(); F.u.uKeyC.value.set(1.35, .80, .42).multiplyScalar(1.15 * fl); F.u.uBack.value.set(-.75, .45, -.50).applyQuaternion(cam.quaternion).normalize(); F.u.uBackC.value.set(1.0, .72, .48).multiplyScalar(1.5); } fig.weave();
    if (pan.mesh.visible) { const far = 1 - sm(5.3, 6.28, t), af = Math.max(0, t - KICK); if (af > 0) { pose(KICK, cam); } up.set(0, 1, 0).applyQuaternion(tq); DP.set(0, 0, 0); DQ.setFromEuler(new THREE.Euler(far * 5 + af * 5.5, far * 1.2 + af * 1.3, far * 2 - af * 3)); pan.mesh.matrix.compose(q5.copy(pos).addScaledVector(up, -.02 - far * 7 - af * 9 - af * af * 6).add(q6.set(0, 0, -af * 5).applyQuaternion(cam.quaternion)), tq, one); pan.weave(); }
  };
  return fig;
}
