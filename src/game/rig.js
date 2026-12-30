// 게임 인물: 앞(+x)·위(+y)·오른손(+z) 뼈대를 자세표로 움직이고 옷을 다시 짠다. 모두 이 게임을 위해 새로 디자인했다
import * as THREE from 'three';
import { Figure, tube, ball } from '../figures.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), Z = V(0, 0, 1);

// ---------- 자세: p 골반[x,y] l 숙임 hR/hL 손 fR/fL 발 s 칼 각도(0 앞, 90 위) z 칼의 옆 기울기 ----------
const B = { p: [0, .86], l: .16, hR: [.34, .98, .20], hL: [.26, 1.06, -.16], fR: [-.24, 0], fL: [.24, 0], s: 40, z: .2, r: 0 };
const P = {
  stand: B,
  ninja: { ...B, p: [0, .78], l: .30, hR: [-.22, .86, .30], hL: [.36, 1.02, -.12], fR: [-.34, 0], fL: [.30, 0], s: 200, z: .3 },
  up: { ...B, p: [0, .95], l: .18, hR: [-.24, 1.05, .34], hL: [.30, 1.35, -.24], fR: [-.10, .16], fL: [.26, .48], s: 215 },
  down: { ...B, p: [0, .95], l: .28, hR: [-.18, 1.45, .40], hL: [.12, 1.50, -.42], fR: [-.36, .30], fL: [.20, .16], s: 150 },
  tuck: { ...B, p: [0, .85], l: .9, hR: [.18, .72, .24], hL: [.22, .70, -.2], fR: [.02, .42], fL: [.10, .46], s: 200 },
  dash: { ...B, p: [.05, .60], l: 1.05, hR: [-.40, .82, .32], hL: [-.34, .78, -.3], fR: [-.72, .10], fL: [.10, .0], s: 180 },
  a0: { ...B, p: [-.05, .80], l: -.05, hR: [-.36, 1.45, .28], hL: [.30, 1.15, -.2], fR: [-.34, 0], fL: [.36, 0], s: 150 },
  a0b: { ...B, p: [.16, .74], l: .50, hR: [.66, .82, .06], hL: [-.24, .98, -.3], fR: [-.46, 0], fL: [.52, 0], s: -28, z: .1 },
  a1: { ...B, p: [.05, .72], l: .52, hR: [-.10, .62, -.12], hL: [.10, .95, -.3], fR: [-.40, 0], fL: [.48, 0], s: 200, z: -.3 },
  a1b: { ...B, p: [.14, .88], l: .02, hR: [.60, 1.58, .18], hL: [-.30, .92, -.28], fR: [-.40, 0], fL: [.42, 0], s: 72, z: .1 },
  a2: { ...B, p: [-.05, .92], l: -.20, hR: [-.12, 1.82, .14], hL: [-.08, 1.74, -.12], fR: [-.30, .1], fL: [.34, .24], s: 160 },
  a2b: { ...B, p: [.26, .62], l: .72, hR: [.78, .62, .10], hL: [.66, .66, -.08], fR: [-.56, 0], fL: [.66, 0], s: -20 },
  plunge: { ...B, p: [0, .98], l: .22, hR: [.14, .84, .08], hL: [.12, .98, -.08], fR: [-.24, .46], fL: [.20, .54], s: -90, z: 0 },
  up0: { ...B, p: [.05, .56], l: .70, hR: [-.20, .34, .16], hL: [.22, .80, -.3], fR: [-.46, 0], fL: [.46, 0], s: 215 },
  up1: { ...B, p: [.04, .98], l: -.22, hR: [.34, 1.92, .10], hL: [-.34, .92, -.3], fR: [-.22, .02], fL: [.26, .44], s: 82, z: 0 },
  spin: { ...B, p: [.04, .74], l: .30, hR: [.78, 1.00, .10], hL: [-.60, 1.06, -.2], fR: [-.42, 0], fL: [.40, 0], s: 0, z: .1 },
  sheath: { ...B, p: [0, .72], l: .34, hR: [-.06, .92, .26], hL: [-.16, .86, .14], fR: [-.46, 0], fL: [.40, 0], s: 190, z: .1 },
  proud: { ...B, p: [0, .90], l: -.02, hR: [.36, 1.02, .28], hL: [-.06, .92, -.24], fR: [-.16, 0], fL: [.18, 0], s: -40, z: .3 },
  roar: { ...B, p: [0, .84], l: -.38, hR: [.10, 1.30, .72], hL: [.10, 1.30, -.72], fR: [-.36, 0], fL: [.36, 0], s: 60, z: .8 },
  throw: { ...B, p: [.05, .80], l: .34, hR: [-.24, .9, .3], hL: [.62, 1.20, -.06], fR: [-.36, 0], fL: [.38, 0], s: 200 },
  special: { ...B, p: [0, .60], l: .55, hR: [-.20, .74, -.16], hL: [-.10, .80, -.18], fR: [-.50, 0], fL: [.42, 0], s: 185, z: -.1 },
  hurt: { ...B, p: [-.08, .82], l: -.42, hR: [.36, 1.12, .34], hL: [.38, 1.20, -.3], fR: [-.10, 0], fL: [.36, .1], s: 100 },
  stun: { ...B, p: [-.04, .72], l: .62, hR: [.30, .42, .22], hL: [.26, .44, -.22], fR: [-.26, 0], fL: [.24, 0], s: -60 },
  raise: { ...B, p: [-.10, .80], l: -.14, hR: [-.10, 1.70, .16], hL: [-.06, 1.58, -.10], fR: [-.40, 0], fL: [.34, 0], s: 120, z: 0 },
  chop: { ...B, p: [.20, .70], l: .58, hR: [.72, .74, .06], hL: [.62, .80, -.08], fR: [-.50, 0], fL: [.56, 0], s: -18, z: 0 },
  coil: { ...B, p: [-.12, .56], l: .75, hR: [-.36, .66, .26], hL: [-.30, .70, -.26], fR: [-.58, 0], fL: [.36, 0], s: 172 },
  stab: { ...B, p: [.30, .62], l: .85, hR: [.86, .92, .12], hL: [-.40, .86, -.3], fR: [-.78, .06], fL: [.60, 0], s: 0, z: 0 },
  bowl: { ...B, p: [-.06, .84], l: -.10, hR: [-.28, 1.56, .26], hL: [.44, 1.16, -.16], fR: [-.34, 0], fL: [.32, 0], s: 100 },
  bowlb: { ...B, p: [.12, .80], l: .45, hR: [.72, 1.10, .14], hL: [-.20, .90, -.28], fR: [-.40, 0], fL: [.46, 0], s: 10 },
  lord: { ...B, p: [0, .92], l: .03, hR: [.16, .84, .30], hL: [.12, .90, -.26], fR: [-.10, 0], fL: [.12, 0], s: -58, z: .25 },
  call: { ...B, p: [0, .95], l: -.16, hR: [.30, 1.66, .46], hL: [.30, 1.66, -.46], fR: [-.12, 0], fL: [.14, 0], s: 80, z: .4 },
  fan: { ...B, p: [-.05, .90], l: -.12, hR: [-.34, 1.30, .40], hL: [.36, 1.20, -.2], fR: [-.24, 0], fL: [.24, 0], s: 170, z: .4 },
  fall: { ...B, p: [0, .95], l: .75, hR: [-.10, 1.36, .62], hL: [.20, 1.40, -.60], fR: [-.50, .52], fL: [-.30, .30], s: 170, z: .4 },
  kneel: { ...B, p: [-.04, .48], l: .50, hR: [.34, .10, .24], hL: [.30, .62, -.2], fR: [-.44, 0], fL: [.26, 0], s: 170 },
};
const blend = (a, b, t) => { const o = {}; for (const k in B) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => mix(v, b[k][i], t)) : mix(a[k], b[k], t); return o; };
const ease = t => 1 - (1 - cl(t)) ** 3;
const run = (ph, sp, base) => { const c = Math.cos(ph), s = Math.sin(ph), o = { ...base }; o.p = [0, base.p[1] + .05 * Math.abs(c) * sp]; o.fR = [.48 * c * sp - .06, Math.max(0, s) * .40 * sp]; o.fL = [-.48 * c * sp - .06, Math.max(0, -s) * .40 * sp]; return o; };
const NRUN = { ...B, p: [0, .74], l: .62, hR: [-.42, .98, .28], hL: [-.46, .92, -.28], s: 172, z: .15 };
const WALK = { ...B, p: [0, .84], l: .22 };

// 상태 → 자세. 셋째 값은 따라가는 빠르기
export function pose(e, sim) {
  const t = e.t, sp = cl(Math.abs(e.vx) / 8);
  if (e.player) {
    if (sim.mode === 'fall') return [P.fall, 0, 8]; if (e.st === 'dead') return [P.kneel, 0, 8];
    if (e.st === 'atk') { const [a, b] = [['a0', 'a0b'], ['a1', 'a1b'], ['a0', 'spin'], ['coil', 'stab'], ['a2', 'a2b'], ['a1', 'a1b'], ['a0', 'a0b'], ['a2', 'a2b'], ['up0', 'up1'], ['stab', 'stab'], ['a0', 'spin']][e.n], q = [.04, .04, .04, .05, .13, .04, .04, .10, .05, 0, .03][e.n]; return [t < q ? P[a] : blend(P[a], P[b], ease((t - q) / .10)), 0, 60]; }
    if (e.st === 'dash') return [P.dash, 0, 45]; if (e.st === 'plunge') return [P.plunge, 0, 40]; if (e.st === 'sp') return [t < .16 ? P.special : P.stab, 0, 40]; if (e.st === 'hurt') return [t < 0 ? P.kneel : P.hurt, 0, 26];
    if (e.throwT > 0) return [P.throw, 0, 45]; if (e.spin > 0) return [P.tuck, 0, 30]; if (!e.g) return [e.vy > 0 ? P.up : P.down, 0, 16];
    if (e.flo > 0 && sp < .12) return [{ ...P.proud, s: e.flo > .55 ? -40 + (1.35 - e.flo) * 1350 : -40, hR: e.flo > .55 ? [.42, 1.22, .34] : P.proud.hR }, 0, 40];
    return [sp > .12 ? run(e.ph, Math.min(1, .35 + sp), blend(P.ninja, NRUN, sp)) : { ...P.ninja, p: [0, .78 + .012 * Math.sin(sim.t * 3)] }, 0, 22];
  }
  if (e.st === 'dead') return [P.hurt, 0, 20]; if (e.st === 'hurt') return [P.hurt, 0, 34]; if (e.st === 'stun') return [P.stun, 0, 14]; if (e.st === 'spawn') return [e.k === 'boss' ? P.lord : P.kneel, 0, 20];
  if (e.k === 'boss') {
    const W = { cut: 'coil', shot: 'fan', leap: 'coil', clap: 'call', call: 'call', iai: 'special', rain: 'call' }, A = { cut: 'stab', shot: 'bowlb', clap: 'stun', call: 'call' };
    if (e.st === 'wind') return [P[W[e.mv]], 0, 14]; if (e.st === 'hang') return [P.raise, 0, 30]; if (e.st === 'dive') return [P.plunge, 0, 40]; if (e.st === 'act') return [P[A[e.mv]] || P.lord, 0, 45]; if (e.st === 'rec') return [e.mv === 'roar' ? P.roar : e.mv === 'iai' ? P.sheath : e.mv === 'leap' ? P.kneel : e.mv === 'cut' ? P.chop : P.lord, 0, 10]; return [sp > .1 ? run(e.ph, .45, P.lord) : P.lord, 0, 9];
  }
  const w = { blade: ['raise', 'chop'], heavy: ['raise', 'chop'], ogre: e.mv === 'charge' ? ['coil', 'dash'] : ['raise', 'chop'], shade: ['coil', 'stab'], twin: ['coil', e.k2 % 2 ? 'chop' : 'stab'], spear: ['coil', 'stab'], lamp: ['bowl', 'bowlb'] }[e.k];
  if (e.st === 'wind') return [P[w[0]], 0, 13]; if (e.st === 'act') return [P[w[1]], 0, 50]; if (e.st === 'rec') return [blend(P[w[1]], P.stand, cl(t * 1.5 - .4)), 0, 20];
  const b = e.k === 'shade' || e.k === 'twin' ? P.ninja : WALK; return [sp > .05 ? run(e.ph, Math.min(1, .5 + sp * .6), b) : { ...b, p: [0, b.p[1] + .012 * Math.sin(sim.t * 2.4 + e.id)] }, 0, 12];
}

// ---------- 몸 ----------
const LOOK = {
  ninja: { cloth: [.060, .080, .165], dark: [.025, .03, .06], trim: [.60, .07, .04], skin: [.56, .38, .27], w: 1, blade: .86, rim: [.55, .85, 1.25] },
  umbra: { cloth: [.010, .012, .022], dark: [.004, .005, .010], trim: [.05, .10, .20], skin: [.02, .03, .05], w: 1, blade: .86, rim: [.35, .75, 1.5] }, // 닌자의 그림자
  blade: { cloth: [.36, .30, .23], dark: [.12, .09, .08], trim: [.34, .10, .05], w: 1.05, blade: .92, skirt: .62, mask: 1, rim: [1.2, .55, .25] },
  spear: { cloth: [.10, .20, .18], dark: [.04, .06, .06], trim: [.55, .38, .14], w: 1.05, blade: .3, pole: 1.35, skirt: .55, mask: 1, rim: [.9, .85, .40] },
  lamp: { cloth: [.36, .18, .05], dark: [.10, .07, .06], trim: [.60, .40, .14], w: 1.0, skirt: .72, hat: 1, mask: 1, rim: [1.3, .70, .25] },
  shade: { cloth: [.10, .05, .09], dark: [.05, .035, .06], trim: [.45, .06, .16], w: .92, blade: .52, twin: 1, mask: 2, tail: 1, rim: [1.2, .35, .55] },
  heavy: { cloth: [.19, .10, .07], dark: [.07, .055, .055], trim: [.50, .34, .12], w: 1.5, mallet: 1, skirt: .60, plate: 1, mask: 1, rim: [1.2, .60, .28] },
  ogre: { cloth: [.26, .035, .025], dark: [.045, .035, .04], trim: [.72, .46, .12], w: 1.62, mallet: 1, skirt: .66, plate: 1, mask: 1, hair: 2, rim: [1.7, .50, .20] },
  twin: { cloth: [.40, .37, .46], dark: [.045, .035, .07], trim: [.62, .05, .16], w: .98, blade: .86, twin: 1, mask: 2, tail: 1, hair: 1, rim: [1.1, .55, 1.3] },
  boss: { cloth: [.40, .36, .31], dark: [.055, .04, .05], trim: [.48, .035, .03], w: 1.12, blade: 1.55, skirt: .95, long: 1, mask: 3, hair: 1, crown: 1, plate: 1, rim: [1.3, .62, .30] },
  boss2: { cloth: [.13, .018, .022], dark: [.02, .012, .016], trim: [.95, .42, .10], w: 1.16, blade: 1.75, skirt: 1.0, long: 1, mask: 4, hair: 2, crown: 1, plate: 1, rim: [1.9, .38, .14] },
};
const LEG = .47, ARM = .33;
function ik(a, b, l, bend, o) { // 두 마디 관절: a 에서 b 까지, 접히는 쪽 bend(±x)
  a5.copy(b).sub(a); let d = a5.length(); if (d > l * 1.995) { a5.multiplyScalar(l * 1.995 / d); b.copy(a).add(a5); d = l * 1.995; } const h = Math.sqrt(Math.max(0, l * l - d * d / 4)); a6.set(-a5.y, a5.x, 0); const n = a6.length() || 1; a6.multiplyScalar(bend * h / n); return o.copy(a).addScaledVector(a5, .5).add(a6);
}
export function person(kind) {
  const L = LOOK[kind], S = { t: 0, w: V(0, -1, 0), pel: V(), che: V(), hea: V(), nk: V(), dir: V(0, 1, 0), fw: V(1, 0, 0), sw: V(1, 0, 0), sw2: V(1, 0, 0) }; for (const s of ['R', 'L']) for (const j of ['s', 'e', 'h', 'hp', 'k', 'f']) S[j + s] = V();
  const W = L.w, G = V(), sway = (u, v, k) => Math.sin(u * TAU * 3 - S.t * 9 + v * 5) * .02 * v * k;
  const arm = s => [tube(() => [S['s' + s], S['e' + s], S['h' + s]], (u, v) => { const w = (L.long ? mix(.075, .20, v * v) : L.skirt ? mix(.075, .13, v * v) : mix(.075, .048, v)) * (W > 1.3 ? 1.35 : 1); return [w, w, .95 - .25 * v]; }, L.cloth, 0, 10, 8, (u, v, o) => { const k = v * v * (L.long ? .22 : L.skirt ? .08 : 0) * (.5 + .5 * Math.sin(u * TAU)); o[0] += S.w.x * k; o[1] += S.w.y * k; }), tube(() => [a3.copy(S['e' + s]).lerp(S['h' + s], .55), a4.copy(S['e' + s]).lerp(S['h' + s], .8), S['h' + s]], () => [.05 * W, .05 * W], L.dark, 0, 8, 3), ball(() => S['h' + s], [.05 * W, .055 * W, .05 * W], L.skin || L.dark)];
  const leg = s => [tube(() => [S['hp' + s], S['k' + s], S['f' + s]], (u, v) => { const w = (v < .5 ? mix(.105, L.skirt ? .09 : .115, v * 2) : mix(L.skirt ? .09 : .115, .05, Math.min(1, v * 2 - 1) ** .6)) * (W > 1.3 ? 1.3 : 1); return [w, w, .9 - .2 * v]; }, (u, v) => v > .62 ? L.dark : L.cloth, 0, 10, 10), ball(() => a3.copy(S['f' + s]).add(a4.set(.05, .035, 0)), [.125 * W, .045, .055 * W], L.dark)];
  const parts = [
    tube(() => [S.pel, a3.copy(S.pel).lerp(S.che, .5), S.che], (u, v) => [mix(.135, .175, v) * W, mix(.115, .13, v) * W, .95], L.cloth, 0, 14, 6),
    ball(() => a3.copy(S.che).addScaledVector(S.dir, .03), [.15 * W, .10 * W, .20 * W], L.cloth, 0),
    tube(() => [a3.copy(S.pel).addScaledVector(S.dir, .04), a4.copy(S.pel).addScaledVector(S.dir, .08), a5.copy(S.pel).addScaledVector(S.dir, .13)], () => [.150 * W, .132 * W], L.trim, 0, 14, 2),
    ...leg('R'), ...leg('L'), ...arm('R'), ...arm('L'),
    tube(() => [S.che, S.nk, S.hea], () => [.055, .055], L.skin || L.dark, 0, 8, 3),
    // 앞깃: 가슴을 가로지르는 띠
    tube(() => [a3.copy(S.che).addScaledVector(S.fw, .06).addScaledVector(Z, .15 * W).addScaledVector(S.dir, .07), a4.copy(S.che).addScaledVector(S.fw, .17 * W).addScaledVector(S.dir, -.08), a5.copy(S.pel).addScaledVector(S.fw, .13 * W).addScaledVector(Z, -.07).addScaledVector(S.dir, .1)], () => [.03, .012], L.trim, 0, 6, 6),
  ];
  if (L.skirt) parts.push({ nu: 26, nv: 9, wrap: 1, k: 0, c: (u, v) => v > .86 ? L.trim : L.cloth, f(u, v, o) { // 허리 아래 옷자락: 다리와 바람을 따라간다
    const A = u * TAU, cx = Math.cos(A), cz = Math.sin(A), r = mix(.15 * W, (L.long ? .40 : .27) * W, v ** .8) * (1 + .08 * Math.sin(A * 7) * v), len = L.skirt * v, fx = cx > 0 ? Math.max(S.fR.x, S.fL.x) - S.pel.x : Math.min(S.fR.x, S.fL.x) - S.pel.x, st = Math.abs(fx) * Math.abs(cx) * .55 * v;
    o[0] = S.pel.x + cx * r + Math.sign(cx) * Math.max(0, st - .1) + S.w.x * v * v * .55 + sway(u, v, 1.5); o[1] = Math.max(.02, S.pel.y + .05 - len * (1 - .25 * Math.min(1, Math.abs(S.w.x))) + (S.w.y > 0 ? S.w.y * v * v * .4 : 0)); o[2] = S.pel.z + cz * r * .85; o[3] = .74 + .26 * Math.sin(A * 7); } });
  const um = kind === 'umbra', TR = um ? [.05, .12, .24] : [.62, .42, .16], DK = um ? [.008, .010, .02] : [.05, .06, .12], DK2 = um ? [.015, .02, .035] : [.09, .11, .20]; if (kind === 'ninja' || kind === 'umbra') parts.push(
    // 푸른 눈빛, 어깨 덮개, 높이 묶은 머리, 등의 칼집과 팔목 보호대
    ...[1, -1].map(q => ball(() => a3.copy(S.hea).addScaledVector(S.fw, .106).addScaledVector(S.dir, .022).addScaledVector(Z, q * .040), [.016, .010, .020], [1.2, 3.0, 5.5], 4)),
    ...['R', 'L'].map(s => ({ nu: 10, nv: 6, k: 3, c: (u, v) => v > .84 ? TR : Math.floor(v * 6) % 2 ? DK : DK2, f(u, v, o) { const a = (u - .5) * 2.7, r = mix(.07, .155, v), q = s === 'R' ? 1 : -1, c = S['s' + s]; o[0] = c.x + Math.sin(a) * r; o[1] = c.y + .095 - .19 * v; o[2] = c.z + q * (Math.cos(a) * r * .75 + .01); } })),
    { nu: 8, nv: 12, wrap: 1, k: 3, c: DK, f(u, v, o) { const A = u * TAU, r = .042 * Math.sin(Math.min(1, v + .16) * Math.PI) + .004; o[0] = S.hea.x - .085 - v * .30 + S.w.x * v * .30 + Math.cos(A) * r * .7; o[1] = S.hea.y + .10 + .10 * Math.sin(v * 2.4) - v * .20 + S.w.y * v * .2 + Math.sin(S.t * 8 + v * 4) * .03 * v + Math.sin(A) * r; o[2] = S.hea.z + Math.cos(A) * r; } },
    ...['R', 'L'].map(s => tube(() => [a3.copy(S['e' + s]).lerp(S['h' + s], .30), a4.copy(S['e' + s]).lerp(S['h' + s], .55), a5.copy(S['e' + s]).lerp(S['h' + s], .80)], (u, v) => [.062 - .008 * v, .062 - .008 * v], (u, v) => v < .15 || v > .85 ? TR : DK, 3, 9, 6)),
    ball(() => S.hea, [.108, .125, .102], L.cloth, 0), ball(() => a3.copy(S.hea).addScaledVector(S.fw, .032).addScaledVector(S.dir, .022), [.088, .034, .088], L.skin, 1), ball(() => a3.copy(S.hea).addScaledVector(S.fw, .034).addScaledVector(S.dir, -.052), [.092, .052, .088], L.dark, 0),
    tube(() => [a3.copy(S.hea).addScaledVector(S.dir, .05), a4.copy(S.hea).addScaledVector(S.dir, .066), a5.copy(S.hea).addScaledVector(S.dir, .084)], () => [.106, .111], L.trim, 0, 14, 2),
    { nu: 12, nv: 6, wrap: 1, k: 0, c: L.trim, f(u, v, o) { const A = u * TAU, Q = v * TAU, r = .055; o[0] = S.nk.x + Math.cos(A) * (.095 + Math.cos(Q) * r); o[1] = S.nk.y + Math.sin(Q) * r; o[2] = S.nk.z + Math.sin(A) * (.10 + Math.cos(Q) * r); o[3] = .75 + .25 * Math.sin(Q); } },
    tube(() => [a3.copy(S.pel).add(a4.set(-.10, .06, .13)), a5.copy(S.pel).add(a6.set(-.28, 0, .15)), a4.copy(S.pel).add(a2.set(-.60, -.10, .17))], () => [.024, .018], [.06, .03, .03], 3, 8, 4));
  if (L.mask) { const gl = L.mask >= 3 ? [.92, .88, .80] : L.mask === 2 ? [.62, .10, .14] : [.86, .74, .54]; parts.push(ball(() => S.hea, [.105, .125, .10], L.dark, 3), { nu: 10, nv: 8, k: 4, c: (u, v) => L.mask === 4 && u + Math.sin(v * 19) * .07 > .52 ? (Math.abs(v - .42) < .09 && Math.abs(u - .69) < .13 ? [7, 1.3, .25] : [.03, .005, .005]) : (Math.abs(v - .42) < .07 && Math.abs(Math.abs(u - .5) - .19) < .10) || (L.mask === 3 && Math.abs(u - .5) < .06 && v < .34) ? [.05, .01, .01] : gl, f(u, v, o) { const a = (u - .5) * 2.5, y = (.5 - v) * .27, r = .122 * Math.sqrt(1 - Math.min(.8, (y / .19) ** 2)); a3.copy(S.hea).addScaledVector(S.fw, Math.cos(a) * r + .006).addScaledVector(S.dir, y).addScaledVector(Z, Math.sin(a) * r * .9); o[0] = a3.x; o[1] = a3.y; o[2] = a3.z; } }); }
  if (L.hat) parts.push({ nu: 22, nv: 6, wrap: 1, k: 3, c: [.34, .22, .10], f(u, v, o) { const A = u * TAU, r = mix(.33, .02, v); o[0] = S.hea.x + Math.cos(A) * r; o[1] = S.hea.y + .05 + .19 * v ** .9 - Math.cos(A) * r * .15; o[2] = S.hea.z + Math.sin(A) * r; } }, { nu: 8, nv: 8, wrap: 1, k: 4, c: [1.9, .95, .34], f(u, v, o) { const A = u * TAU, y = v * 2 - 1, r = .13 * Math.sqrt(Math.max(0, 1 - y * y * .8)) * (v === 0 || v === 1 ? 0 : 1); o[0] = S.hR.x + Math.cos(A) * r; o[1] = S.hR.y - .24 + y * .15; o[2] = S.hR.z + Math.sin(A) * r; } });
  if (L.plate) for (const s of ['R', 'L']) parts.push({ nu: 10, nv: 5, k: 3, c: (u, v) => v > .8 || (v > .3 && v < .5) ? L.trim : L.dark, f(u, v, o) { const a = (u - .5) * 2.6, r = mix(.16, .25, v), q = s === 'R' ? 1 : -1, c = S['s' + s]; o[0] = c.x + Math.sin(a) * r; o[1] = c.y + .13 - .32 * v; o[2] = c.z + q * (Math.cos(a) * r * .8); } });
  if (L.hair) parts.push({ nu: 12, nv: 14, k: 3, c: L.hair > 1 ? (u, v) => [mix(.80, .55, v), mix(.76, .06, v), mix(.72, .03, v)] : [.93, .91, .88], f(u, v, o) { const a = (u - .5) * 3.4, r = mix(.115, .20, v), q = v * v; o[0] = S.hea.x - Math.cos(a) * r + .02 + S.w.x * q * .9 + Math.sin(S.t * 5 + v * 5 + u * 6) * .04 * v; o[1] = S.hea.y + .125 * (1 - v) ** .5 - v * 1.05 * (1 - .4 * Math.min(1, Math.abs(S.w.x))) + S.w.y * q * .25 + .02; o[2] = S.hea.z + Math.sin(a) * r; o[3] = .75 + .25 * Math.sin(u * 40); } });
  if (L.tail) parts.push({ nu: 4, nv: 12, k: 0, c: L.trim, f(u, v, o) { o[0] = S.nk.x - .08 + S.w.x * v * .9 - v * .25; o[1] = S.nk.y - v * .35 + Math.sin(v * 6 - S.t * 12) * .08 * v; o[2] = S.nk.z + (u - .5) * .15; } });
  if (L.crown) for (const q of [-1, 0, 1]) parts.push(tube(() => [a3.copy(S.hea).addScaledVector(S.dir, .10).addScaledVector(Z, q * .06), a4.copy(S.hea).addScaledVector(S.dir, .22).addScaledVector(Z, q * .15), a5.copy(S.hea).addScaledVector(S.dir, .38 - .08 * q * q).addScaledVector(Z, q * .22)], (u, v) => [.018 * (1 - v * .9), .018 * (1 - v * .9)], [.75, .50, .16], 3, 6, 5));
  // 무기
  const sword = (h, d, len) => [{ nu: 4, nv: 10, c: [.5, .5, .5], k: 2, wrap: 1, f(u, v, o) { const D = S[d], H = S[h], A = u * TAU, w = v > .95 ? .002 : .024 * (len > 1.2 ? 1.4 : 1), l = .08 + v * len, cv = -.05 * v * v * len; a3.crossVectors(D, Z).normalize(); o[0] = H.x + D.x * l + a3.x * (Math.cos(A) * w + cv); o[1] = H.y + D.y * l + a3.y * (Math.cos(A) * w + cv); o[2] = H.z + D.z * l + Math.sin(A) * .007; } }, tube(() => [a3.copy(S[h]).addScaledVector(S[d], -.15), S[h], a4.copy(S[h]).addScaledVector(S[d], .09)], (u, v) => v > .9 ? [.048, .048] : [.019, .019], v => L.trim, 3, 6, 5)];
  if (L.pole) parts.push(tube(() => [a3.copy(S.hR).addScaledVector(S.sw, -.95), S.hR, a4.copy(S.hR).addScaledVector(S.sw, L.pole)], () => [.022, .022], [.30, .13, .06], 3, 6, 4), { nu: 4, nv: 5, wrap: 1, k: 2, c: [.5, .5, .5], f(u, v, o) { const A = u * TAU, w = .055 * Math.sin(Math.min(1, v * .85 + .15) * Math.PI) + .002; a3.crossVectors(S.sw, Z).normalize(); a4.copy(S.hR).addScaledVector(S.sw, L.pole + v * .42); o[0] = a4.x + a3.x * Math.cos(A) * w; o[1] = a4.y + a3.y * Math.cos(A) * w; o[2] = a4.z + Math.sin(A) * .012; } }); else if (L.blade) parts.push(...sword('hR', 'sw', L.blade)); if (L.twin) parts.push(...sword('hL', 'sw2', L.blade));
  if (L.mallet) parts.push(tube(() => [a3.copy(S.hR).addScaledVector(S.sw, -.4), S.hR, a4.copy(S.hR).addScaledVector(S.sw, 1.0)], () => [.03, .03], [.26, .14, .07], 3, 6, 4), { nu: 12, nv: 7, wrap: 1, k: 3, c: (u, v) => v < .2 || v > .8 ? L.trim : [.24, .13, .07], f(u, v, o) { const A = u * TAU, q = [0, 1, 1, 1, 1, 1, 1, 0][Math.round(v * 7)] * .21; a3.crossVectors(S.sw, Z).normalize(); a4.copy(S.hR).addScaledVector(S.sw, 1.0 + Math.cos(A) * q).addScaledVector(a3, (cl((v * 7 - 1) / 5) - .5) * .66); o[0] = a4.x; o[1] = a4.y; o[2] = a4.z + Math.sin(A) * q; } });
  const fig = new Figure(parts, 0), cur = structuredClone(P.stand), M = new THREE.Matrix4(), R = new THREE.Matrix4(); let yaw = null, spin = 0; fig.S = S; fig.kind = kind;
  const size = { heavy: 1.24, ogre: 1.5, twin: 1.09, boss: 1.47, boss2: 1.52, shade: .97 }[kind] || 1; fig.reset = () => { yaw = null; };
  // roll: 뒤집힘(0~π), dt 는 실제 흐른 시간
  fig.update = (e, sim, dt, t, roll) => {
    S.t = t + (e.seed || 0) * 9; if (e.flo > 0) e.flo -= dt; const [tp, , rate] = pose(e, sim), k = 1 - Math.exp(-dt * rate); for (const q in B) if (Array.isArray(tp[q])) tp[q].forEach((v, i) => { cur[q][i] += (v - cur[q][i]) * k; }); else { let d = tp[q] - cur[q]; if (q === 's') d = ((d + 540) % 360) - 180; cur[q] += d * k; }
    const c = cur, G = sim.G; S.pel.set(c.p[0], c.p[1], 0); S.dir.set(Math.sin(c.l), Math.cos(c.l), 0); S.fw.set(Math.cos(c.l), -Math.sin(c.l), 0); S.che.copy(S.pel).addScaledVector(S.dir, .44); const nl = c.l * .45; S.nk.copy(S.che).addScaledVector(S.dir, .13); S.hea.copy(S.nk).add(a1.set(Math.sin(nl) * .15 + .025, Math.cos(nl) * .15, 0)); S.dir.lerp(a1.set(Math.sin(nl), Math.cos(nl), 0), .0);
    for (const [s, z] of [['R', 1], ['L', -1]]) { S['s' + s].copy(S.che).add(a1.set(0, .03, z * .19 * W)); S['h' + s].set(...c['h' + s]); S['h' + s].x += c.p[0]; ik(S['s' + s], S['h' + s], ARM, -1, S['e' + s]); S['hp' + s].copy(S.pel).add(a1.set(0, -.02, z * .09 * W)); S['f' + s].set(c['f' + s][0], c['f' + s][1] + .04, z * .10 * W); ik(S['hp' + s], S['f' + s], LEG, 1, S['k' + s]); }
    const sa = c.s * Math.PI / 180; S.sw.set(Math.cos(sa), Math.sin(sa), c.z * .5).normalize(); S.sw2.copy(S.sw); S.sw2.z *= -1;
    // 바람: 움직임의 반대로 옷이 밀린다
    const wx = cl(-e.vx * e.f / 11, -1.1, 1.1), wy = cl(-e.vy / 16, -.8, 1.4), kw = 1 - Math.exp(-dt * 9); S.w.x += (wx - S.w.x) * kw; S.w.y += (wy - S.w.y) * kw;
    // 좌우 돌아서기: 앞을 카메라 쪽으로 조금 연다
    const tw = e.k === 'boss' && (e.st === 'spawn' || e.st === 'rec' && e.mv === 'roar') ? 1.08 : .42, face = e.f * G > 0 ? -tw : Math.PI + tw; if (yaw === null) yaw = face; yaw += (face - yaw) * (1 - Math.exp(-dt * 20));
    if (e.spin > 0) { spin += dt * 15; if (spin > TAU || e.g || e.st !== 'free') { spin = 0; e.spin = 0; } } else spin = 0;
    const H = e.h / 2, lie = e.st === 'dead' && !e.player ? cl(e.t / .4) * 1.2 : 0, cy = e.y + G * H, s = size; M.makeRotationZ(roll); R.makeRotationY(yaw + (e.player && e.st === 'atk' && (e.n === 2 || e.n === 10) ? ease(e.t / (e.n === 2 ? .24 : .28)) * TAU : 0)); M.multiply(R); if (spin || lie) { R.makeRotationZ(-spin + lie); M.multiply(R); } R.makeTranslation(0, -H, 0); M.multiply(R); M.scale(a1.set(s, s, s)); a1.setFromMatrixPosition(M); M.setPosition(a1.x + e.x + (e.jx || 0), a1.y + cy, a1.z + sim.ZP); fig.mesh.matrix.copy(M);
    const u = fig.u, cs = Math.cos(sim.roll || 0); u.uKey.value.set(-.35, .62 * cs, .70).normalize(); u.uBack.value.set(.45, .55 * cs, -.70).normalize(); const fl = e.flash > 0 ? 5 : 1; u.uKeyC.value.set(1.35, .92, .60).multiplyScalar(.62 * fl); u.uBackC.value.set(...L.rim).multiplyScalar(1.45 * fl); fig.weave();
  };
  fig.hand = (o, l = 0) => o.copy(S.hR).addScaledVector(S.sw, l).applyMatrix4(fig.mesh.matrix); fig.neck = o => o.set(S.nk.x - .09, S.nk.y, 0).applyMatrix4(fig.mesh.matrix); fig.head = o => o.copy(S.hea).applyMatrix4(fig.mesh.matrix);
  return fig;
}
// 잔상: 지나간 자세를 빛으로 남긴다
export function ghosts(scene, uCam, n = 10) {
  const mat = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uCam, uC: { value: V() } }, vertexShader: 'out vec3 w,n; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; n=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: 'precision highp float; in vec3 w,n; uniform vec3 uCam,uC; out vec4 o; void main(){ float r=1.-abs(dot(normalize(n+vec3(1e-5)),normalize(uCam-w))); o=vec4(uC*(.10+r*r*.9),0.); }' });
  const pools = new Map(), all = []; const make = fig => { const g = new THREE.BufferGeometry(), s = fig.mesh.geometry; g.setIndex(s.index); for (const k of ['position', 'normal']) { const b = s.attributes[k].clone(); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); } const m = new THREE.Mesh(g, mat()); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 7; m.visible = false; scene.add(m); const q = { m, life: 0, max: 1, c: V() }; all.push(q); return q; };
  return { all, prepare(fig) { if (!pools.has(fig)) pools.set(fig, { i: 0, l: Array.from({ length: n }, () => make(fig)) }); },
    snap(fig, c, life = .28) { this.prepare(fig); const P = pools.get(fig), q = P.l[P.i++ % n], a = q.m.geometry.attributes; a.position.array.set(fig.P); a.normal.array.set(fig.N); a.position.needsUpdate = a.normal.needsUpdate = true; q.m.matrix.copy(fig.mesh.matrix); q.life = q.max = life; q.c.set(...c); },
    tick(dt) { for (const q of all) { q.life -= dt; q.m.visible = q.life > 0; if (q.life > 0) q.m.material.uniforms.uC.value.copy(q.c).multiplyScalar((q.life / q.max) ** 1.4); } }, clear() { for (const q of all) { q.life = 0; q.m.visible = false; } } };
}
// 목도리: 세계 좌표에서 사슬로 흔들리는 천 두 가닥
export function scarf(A = [.66, .06, .035], B2 = [.50, .04, .025], tip = [.75, .5, .2], rim = [1.6, .5, .3]) {
  const N = 13, mk = (l, ph) => ({ p: [...Array(N)].map(() => V()), q: [...Array(N)].map(() => V()), l, ph }), C = [mk(.17, 0), mk(.135, 2)]; let init = 0, T = 0;
  const strip = (c, w, col) => ({ nu: 3, nv: 24, k: 0, c: (u, v) => v > .93 ? tip : col, f(u, v, o) { const x = v * (N - 1), i = Math.min(N - 2, Math.floor(x)), f = x - i, a = c.p[i], b = c.p[i + 1], z = (u - .5) * w * (.7 + .5 * v), tw = Math.sin(v * 5 - T * 6 + c.ph); a1.copy(b).sub(a).normalize(); o[0] = mix(a.x, b.x, f) - a1.y * z * tw * .7; o[1] = mix(a.y, b.y, f) + a1.x * z * tw * .7; o[2] = mix(a.z, b.z, f) + z * (.55 + .45 * Math.abs(Math.cos(v * 5 - T * 6))); o[3] = .75 + .25 * Math.cos(v * 9 - T * 7 + c.ph); } });
  const fig = new Figure([strip(C[0], .19, A), strip(C[1], .16, B2)], 0); fig.reset = () => { init = 0; };
  fig.update = (nk, src, dt, t, up, vx, wind) => { T = t; dt = Math.min(dt, 1 / 30); for (const c of C) { if (!init) c.p.forEach((p, i) => { p.copy(nk); p.x -= i * c.l * .7; c.q[i].copy(p); }); c.p[0].copy(nk); for (let i = 1; i < N; i++) { const p = c.p[i], q = c.q[i]; a1.copy(p).sub(q).multiplyScalar(Math.exp(-dt * 3.2)); q.copy(p); p.add(a1); p.y -= up * 9 * dt * dt; p.x += (Math.sin(t * 7 + i * .7 + c.ph) * 5 - vx * 2.6) * dt * dt; p.y += (Math.cos(t * 9 - i * .9 + c.ph) * 9 + wind * 3) * dt * dt; p.z += Math.sin(t * 5 + i + c.ph) * 6 * dt * dt; } for (let k = 0; k < 4; k++) for (let i = 1; i < N; i++) { const a = c.p[i - 1], b = c.p[i]; a1.copy(b).sub(a); const d = a1.length() || 1e-3; if (d > c.l) b.copy(a).addScaledVector(a1, c.l / d); } } init = 1; fig.mesh.matrix.identity(); const u = fig.u, s = src.u; for (const q of ['uKey', 'uKeyC', 'uBack', 'uBackC']) u[q].value.copy(s[q].value); u.uKeyC.value.multiplyScalar(1.7); u.uBackC.value.set(...rim); fig.weave(); };
  return fig;
}
