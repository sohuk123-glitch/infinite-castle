// 성의 배치: 점유 격자 위에 직각으로 맞물린 건물 덩어리를 키우고, 6면 모두에 제멋대로의 중력으로 방을 끼운다
import * as THREE from 'three';
import { U } from './geo.js';
let s0 = 20261; export const rnd = () => { s0 = (s0 + 0x6D2B79F5) | 0; let t = Math.imul(s0 ^ (s0 >>> 15), 1 | s0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[Math.floor(rnd() * a.length)];
export const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const smr = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * x * (x * (x * 6 - 15) + 10); };

// ---------- 카메라 경로 ----------
export const FALL = 4.85;
const DT = 1 / 240, YT = [0]; { let y = 0; for (let i = 1; i < 240 * 40; i++) { const t = FALL + i * DT; const v = 56 * sm(FALL - .15, 7.0, t) * (1 - .66 * sm(6.75, 7.5, t) * (1 - sm(8.0, 8.8, t))) * (1 - .86 * sm(9.0, 11.7, t)); y -= v * DT; YT.push(y); } }
export const fallY = t => { if (t <= FALL) return 0; const f = (t - FALL) / DT, i = Math.min(YT.length - 2, Math.floor(f)); return YT[i] + (YT[i + 1] - YT[i]) * Math.min(1, f - i); };
export const spine = y => { const a = Math.max(0, -y); return [9 * Math.sin(a / 62) * sm(0, 40, a), -2 - 9 * sm(0, 34, a) - .13 * a]; };
export const YEND = fallY(12);
const deep = y => { const s = spine(y); if (y < YEND) { const e = spine(YEND); return [e[0] + 6 * Math.sin((YEND - y) / 90), e[1] - (YEND - y) * .55]; } return s; };

// ---------- 박자: 딱따기 소리 한 번에 성 전체가 함께 움직인다 ----------
export const BEATS = [1.85, 2.7, 3.75, 4.55];
const snap = (k, i) => k.map(([a, d, v]) => { if (a > 5) return [a, d * .88, v]; const b = BEATS.reduce((m, x) => Math.abs(x - a) < Math.abs(m - a) ? x : m); return [b + (i * .37 % 1) * .07, Math.min(d * .76, b === 2.7 ? .94 : b === 3.75 ? .8 : 1.25), v]; });
let HITS = null;
// 덩어리가 맞물려 멈출 때 카메라에 전해지는 충격
export const shake = (groups, t) => { HITS ??= groups.flatMap(g => (g.k || []).map(([a, d]) => { const e = a + d - .06, y = fallY(e), s = spine(y); return [e, 1 / (1 + Math.hypot(g.c[0] - s[0], g.c[1] - y, g.c[2] - s[1]) / 26)]; })).concat([[1.08, .5], [4.97, 1.5]]); let v = 0; for (const [e, k] of HITS) if (t > e && t < e + .8) v += k * Math.exp(-(t - e) * 8); return Math.min(v, 1.6); };

// ---------- 격자 ----------
const X0 = -34, Y0 = -206, Z0 = -96, NX = 68, NY = 230, NZ = 106;
const occ = new Uint8Array(NX * NY * NZ); // 0 채울 곳, 1 허공, 2 건물, 3 예약(움직임)
const id = (x, y, z) => (x < X0 || y < Y0 || z < Z0 || x >= X0 + NX || y >= Y0 + NY || z >= Z0 + NZ) ? -1 : ((y - Y0) * NZ + (z - Z0)) * NX + x - X0;
const at = (x, y, z) => { const i = id(x, y, z); return i < 0 ? 2 : occ[i]; };
const fill = (x0, x1, y0, y1, z0, z1, v, f) => { for (let y = Math.round(y0); y < y1; y++) for (let z = Math.round(z0); z < z1; z++) for (let x = Math.round(x0); x < x1; x++) { const i = id(x, y, z); if (i >= 0 && (!f || f(x, y, z, occ[i]))) occ[i] = v; } };
const near = (x, y, z) => { // 카메라 통로까지 거리(칸)
  const wx = (x + .5), wy = (y + .5), wz = (z + .5); if (wy > -1.5) return Math.max(Math.abs(wx) - 0, Math.abs(wy) * 1.2, wz > -4 ? 0 : -4 - wz);
  const s = deep(wy * U); return Math.max(Math.abs(wx - s[0] / U), Math.abs(wz - s[1] / U));
};
// 24방향
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], ROT = [];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], neg = a => a.map(v => -v || 0);
for (const u of DIRS) for (const n of DIRS) if (u[0] * n[0] + u[1] * n[1] + u[2] * n[2] === 0) ROT.push([cross(u, n), u, n]);
const UPR = ROT.filter(r => r[1][1] === 1), INV = ROT.filter(r => r[1][1] === -1), SIDE = ROT.filter(r => r[1][1] === 0);
const pickRot = () => { const r = rnd(); return r < .46 ? pick(UPR) : r < .68 ? pick(INV) : pick(SIDE); };

// opt(게임용): carve(fill) 허공 추가, movers(mover, R) 움직이는 덩어리, extra(add, groups) 무대 부재
export function world(opt = {}) {
  const inst = {}, groups = []; let count = 0;
  let bv = .5; const add = (type, r, u, n, p, o = {}) => { (inst[type] ??= []).push({ m: [r[0], r[1], r[2], 0, u[0], u[1], u[2], 0, n[0], n[1], n[2], 0, p[0], p[1], p[2], 1], g: o.g ?? -1, dr: o.dr || 0, t0: o.t0 || 0, seed: rnd(), b: bv, pw: o.pw ?? (.8 + .45 * rnd()) }); count++; };
  const V = (o, a, x, b, y, c, z) => [0, 1, 2].map(i => o[i] + a[i] * x + b[i] * y + c[i] * z);

  // 허공 새기기 --------------------------------
  fill(-15, 15, -24, 13, -58, 0, 1);
  fill(-8, 9, -12, 8, -87, -58, 1); fill(-29, 29, -7, 5, -30, -18, 1); fill(-29, -10, -20, -10, -50, -38, 1); fill(10, 29, 2, 11, -52, -40, 1); fill(-6, 6, 10, 24, -36, -24, 1);
  for (let y = -10; y > -206;) { const h = ri(7, 13), c = deep((y - h / 2) * U), dz = y * U < YEND ? 0 : -2; const cx = c[0] / U + ri(-3, 3), cz = c[1] / U - 5 + dz + ri(-3, 3); fill(cx - ri(9, 15), cx + ri(9, 15), y - h, y + 1, cz - ri(9, 15), Math.min(0, cz + ri(9, 14)), 1); y -= h; }
  for (let i = 0; i < 74; i++) { const y = -ri(0, 195), c = deep(y * U), a = ri(0, 3), w = ri(4, 9), h = ri(3, 8), l = ri(14, 26), cx = c[0] / U, cz = c[1] / U - 4; if (a < 2) { const x = a ? cx : cx - l; fill(x, x + l, y, y + h, cz + ri(-9, 3), cz + ri(-9, 3) + w, 1); } else fill(cx + ri(-9, 3), cx + ri(-9, 3) + w, y, y + h, cz - l, cz, 1); }
  fill(-34, 34, -206, 24, 0, 10, 0); // 뒤쪽 벽
  opt.carve?.(fill);
  // 돌출 덩어리
  const okBump = (x, y, z, v) => v === 1 && near(x, y, z) > 4.2 && !(y > -14 && Math.abs(x) < 5 + -z * .1 && y > -8 && y < 7);
  for (let i = 0; i < 330; i++) { const y = -ri(-12, 200), c = deep(y * U), w = ri(3, 8), h = ri(2, 7), d = ri(3, 8), sx = rnd() < .5 ? -1 : 1; let x, z; if (y > -22) { x = sx * ri(8, 15); z = -ri(5, 60); } else { const a = rnd() < .5; x = c[0] / U + (a ? sx * ri(8, 14) : ri(-12, 12)); z = c[1] / U - 5 + (a ? ri(-13, 10) : sx * ri(8, 13)); } fill(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, 0, okBump); }
  // 주인공 방 예약
  fill(-2, 2, 0, 1, 0, 3, 2);

  // 건물 한 덩어리 ------------------------------
  function building(c, dims, R, o = {}) { // c: 중심(m), dims: 지역 칸수 [w,h,d]
    const [r, u, n] = R, [w, h, d] = dims, mv = o.g !== undefined, g = o.g ?? -1;
    const state = p => { if (mv) return 1; const q = p.map(v => Math.floor(v / U)); return at(...q); };
    bv = rnd(); const chaos = rnd() < .33 ? .5 : .06, style = rnd(), eaveP = rnd() < .55 ? .42 : .1, eav = []; for (let f = 0; f < h; f++) eav.push(rnd() < eaveP); eav[h - 1] = 1;
    const faces = [[n, r, u, w, h, d, 'z'], [neg(n), neg(r), u, w, h, d, 'z'], [r, neg(n), u, d, h, w, 'x'], [neg(r), n, u, d, h, w, 'x']];
    const tb = rnd() < .5 ? [r, neg(n)] : [n, r]; // 윗면/아랫면의 기준축
    let roof = 0; const topFree = () => { for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) for (let q = 0; q < 2; q++) { const p = V(c, r, (i - w / 2 + .5) * U, u, (h / 2 + .5 + q) * U, n, (k - d / 2 + .5) * U); const s = state(p); if (s !== 1 || (!mv && near(...p.map(v => Math.floor(v / U))) < 3)) return 0; } return 1; };
    if ((d === 4 || d === 6 || d === 8) && rnd() < .62 && topFree()) roof = d;
    { const upA = tb[0], rt = cross(upA, u), a = upA === r ? d : w, b = upA === r ? w : d; if (!roof) faces.push([u, rt, upA, a, b, h, 'y']); const rt2 = cross(upA, neg(u)); faces.push([neg(u), rt2, upA, a, b, h, 'y']); }
    if (roof) {
      for (let i = 0; i < w; i++) add('G' + d, r, u, n, V(c, r, (i - w / 2 + .5) * U, u, h / 2 * U, n, 0), { g });
      add('Q' + d, neg(n), u, r, V(c, r, w / 2 * U, u, h / 2 * U, n, 0), { g }); add('Q' + d, n, u, neg(r), V(c, r, -w / 2 * U, u, h / 2 * U, n, 0), { g });
      if (!mv) for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) { const p = V(c, r, (i - w / 2 + .5) * U, u, (h / 2 + .5) * U, n, (k - d / 2 + .5) * U).map(v => Math.floor(v / U)); const q = id(...p); if (q >= 0) occ[q] = 3; }
    }
    const topR = !roof && h >= 4 && Math.min(w, d) >= 3, botR = h >= (topR ? 7 : 5) && Math.min(w, d) >= 3;
    const thinRow = j => (topR && j >= h - 2) || (botR && j < 2);
    const usedA = faces.map(f => new Uint8Array(f[3] * f[4]));
    if (w >= 4 && d >= 4) for (let f = 0; f < 4; f++) { const [N, Rt, Up, a, b, dep] = faces[f], o2 = [2, 3, 1, 0][f]; for (let j = 0; j < b; j++) { if (rnd() > .84 || thinRow(j)) continue; let ok = 1; for (const i of [a - 2, a - 1]) if (state(V(c, Rt, (i - a / 2 + .5) * U, Up, (j - b / 2 + .5) * U, N, (dep / 2 + .5) * U)) !== 1) ok = 0; for (const i of [0, 1]) if (state(V(c, N, (dep / 2 - i - .5) * U, Up, (j - b / 2 + .5) * U, Rt, (a / 2 + .5) * U)) !== 1) ok = 0; if (!ok) continue; usedA[f][j * a + a - 1] = usedA[f][j * a + a - 2] = 1; usedA[o2][j * dep] = usedA[o2][j * dep + 1] = 1; add(pick(['J', 'J2']), Rt, Up, N, V(c, Rt, (a / 2 - 1) * U, Up, (j - b / 2) * U, N, dep / 2 * U), { g }); } }
    faces.forEach(([N, Rt, Up, a, b, dep, ax], fi) => {
      const used = usedA[fi], P = (x, y, z) => V(c, Rt, x * U, Up, y * U, N, (dep / 2 + z) * U);
      const st = (i, j) => (i < 0 || j < 0 || i >= a || j >= b) ? 9 : used[j * a + i] ? 9 : state(P(i - a / 2 + .5, j - b / 2 + .5, .5));
      const own = fi === 4 && !roof ? topR : botR; const deepOK = (i, j) => ax === 'z' ? dep >= 3 && !thinRow(j) : ax === 'x' ? dep >= 3 && i >= 2 && i < a - 2 && !thinRow(j) : own;
      for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) {
        const s = st(i, j); if (s === 9 || s === 2) { continue; }
        const dp = deepOK(i, j) && s !== 0; let ww = 1, hh = 1, rot = 0, type;
        const can = (x, y) => { for (let q = 0; q < y; q++) for (let p = 0; p < x; p++) { const v = st(i + p, j + q); if (v === 9 || v === 2 || v === 0) return 0; if (dp && !deepOK(i + p, j + q)) return 0; } return 1; };
        const q = rnd(), cz = rnd() < (ax === 'y' ? .8 : chaos);
        if (dp) {
          if (q < .2 && can(3, 1)) { ww = 3; type = 'F'; } else if (cz && q < .55 && can(1, 2)) { hh = 2; rot = rnd() < .5 ? 1 : 3; type = pick('ABC'); } else if (q < .84 && can(2, 1)) { ww = 2; type = pick('AAACCCBK'); if (cz && rnd() < .4) rot = 2; } else { type = pick('DDDEL'); if (cz) rot = ri(0, 3); }
        } else { if (q < .3 && can(2, 1) && ax !== 'y' && dep >= 2) { ww = 2; type = 'K'; } else { type = ax === 'y' ? pick('STTPL') : style < .4 ? pick('STSLT') : pick('SPTLL'); if (cz) rot = ri(0, 3); } }
        for (let y = 0; y < hh; y++) for (let x = 0; x < ww; x++) used[(j + y) * a + i + x] = 1;
        const cc = P(i - a / 2 + ww / 2, j - b / 2 + hh / 2, 0); let rr = Rt, uu = Up; for (let k = 0; k < rot; k++) [rr, uu] = [uu, neg(rr)];
        let dr = 0, t0 = 0; if (dp && rnd() < (o.dr ?? (c[1] > -80 ? .38 : .2))) { const f = P(i - a / 2 + ww / 2, j - b / 2 + hh / 2, 1.5); if (state(f) === 1 && (mv || near(...f.map(v => Math.floor(v / U))) > 2.4)) { dr = 2 + rnd() * 3; t0 = rnd(); } }
        add(type, rr, uu, N, V(cc, uu, -U / 2, rr, 0, N, dr ? .02 : rnd() * .05), { g, dr, t0 });
      }
      if (ax !== 'y') for (let j = 0; j < b; j++) if (eav[j] && !(j === b - 1 && roof)) for (let i = -1; i <= a; i++) {
        const e = i < 0 || i >= a; if (e && i < 0) continue; const s = state(P(Math.min(i, a - .5) - a / 2 + .5, j - b / 2 + .5, .5)); if (s === 2 || s === 0) continue;
        if (e) add('Vc', Rt, Up, N, P(a / 2, j - b / 2 + 1, 0), { g }); else if (s === 1 || s === 3) add('V', Rt, Up, N, P(i - a / 2 + .5, j - b / 2 + 1, 0), { g });
      }
    });
  }
  // 움직이는 덩어리 -----------------------------
  const mover = (c, dims, R, an) => { const g = groups.length; const w = [0, 1, 2].map(i => Math.abs(R[0][i]) * dims[0] + Math.abs(R[1][i]) * dims[1] + Math.abs(R[2][i]) * dims[2]); let ext = w.map(v => v / 2 + .5); if (an.axis !== undefined) { const [p, q] = [0, 1, 2].filter(i => i !== an.axis), rr = Math.hypot(w[p], w[q]) / 2 + .4; ext[p] = ext[q] = rr; } if (an.sl) ext = ext.map((e, i) => e + Math.abs(an.sl[i]));
    fill(c[0] - ext[0], c[0] + ext[0], c[1] - ext[1], c[1] + ext[1], c[2] - ext[2], c[2] + ext[2], 3, (x, y, z) => 1); groups.push({ c: c.map(v => v * U), ...an, k: snap(an.k, groups.length) }); building(c.map(v => v * U), dims, R, { g, dr: .3 }); };
  const Q = Math.PI / 2;
  if (opt.movers) opt.movers(mover, { UPR, INV, SIDE });
  else {
  mover([-8, 2.5, -15], [5, 4, 4], UPR[0], { axis: 2, k: [[2.35, 1.25, Q], [4.1, .95, Q]] });
  mover([8.5, -3, -17], [5, 5, 4], UPR[1], { axis: 0, k: [[2.9, 1.3, -Q], [4.6, 1, -Q]] });
  mover([4.5, 6.5, -27], [6, 4, 6], INV[0], { axis: 1, k: [[1.9, 1.5, Q], [3.9, 1.1, Q]] });
  mover([-6, -8.5, -27], [7, 5, 6], SIDE[2], { axis: 2, k: [[2.8, 1.5, -Q]] });
  mover([-10, 7, -36], [6, 5, 6], UPR[2], { axis: 0, k: [[2.1, 1.6, Q], [4.1, 1.2, Q]] });
  mover([10, -11, -36], [6, 7, 6], UPR[3], { axis: 2, k: [[1.8, 1.7, Q], [3.9, 1.2, -Q]] });
  mover([1, -5, -47], [9, 6, 8], UPR[0], { axis: 2, k: [[2.5, 1.9, Q]] });
  mover([-11.5, -4, -10], [3, 2, 8], UPR[0], { sl: [0, 0, -4], k: [[2, 1.1, 1], [4, 1, -1]] });
  mover([11, 3.5, -11], [8, 2, 3], UPR[0], { sl: [-3.5, 0, 0], k: [[2.6, 1, 1]] });
  mover([0, 9.5, -17], [10, 2, 3], INV[1], { sl: [4, 0, 0], k: [[1.8, 1.4, 1], [3.6, 1.2, -1]] });
  mover([3, -11, -15], [9, 2, 4], UPR[0], { sl: [-5, 0, 0], k: [[2.4, 1.4, 1], [4.9, 1.2, -1]] });
  const fly = (t, ox, oz, dy, dims, R, an) => { const y = fallY(t) / U + dy, c = deep(y * U); mover([c[0] / U + ox, y, c[1] / U + oz], dims, R, an); };
  fly(6.7, -7.5, -7, 0, [5, 5, 4], SIDE[1], { axis: 1, k: [[5.3, 1.3, Q]] }); fly(7.4, 7.5, -6, 0, [5, 4, 6], UPR[1], { axis: 2, k: [[6, 1.3, -Q]] }); fly(8.1, -7, -9, 0, [6, 5, 4], INV[2], { axis: 0, k: [[6.7, 1.3, Q]] });
  fly(8.9, 8, -8, 0, [6, 6, 6], SIDE[5], { axis: 1, k: [[7.4, 1.4, Q]] }); fly(11, -10.5, -9, -6, [6, 6, 6], UPR[0], { axis: 0, k: [[8.6, 1.5, Q], [10.8, 1.3, Q]] }); fly(12, 10, -15, -18, [7, 6, 6], SIDE[3], { axis: 2, k: [[9.4, 1.6, Q], [11.4, 1.4, Q]] }); fly(12, -8, -24, -28, [8, 6, 8], UPR[2], { axis: 1, k: [[10, 1.8, Q]] });
  }

  // 사람이 선 다리
  const py = fallY(8.12), ps = spine(py), pz = ps[1] - 15; const person = { y: py, z: pz, x: ps[0] + 1.5 };
  if (!opt.extra) { const j = Math.round(py / U), k = Math.floor(pz / U); fill(ps[0] / U - 13, ps[0] / U + 13, j - 1, j + 3, k - 2, k + 3, 1, (x, y, z, v) => 1); for (let i = -13; i < 13; i++) add(i % 7 === 5 ? 'X1' : 'X', [1, 0, 0], [0, 1, 0], [0, 0, 1], [ps[0] + (i + .5) * U, py, pz], { pw: 1 }); }

  for (let y = -200; y < -3; y++) { const c = deep((y + .5) * U), r = y * U < YEND + 60 ? 6.5 : 5; fill(c[0] / U - r, c[0] / U + r, y, y + 1, c[1] / U - r - 2, Math.min(0, c[1] / U + r), 1, (a, b, d, v) => v === 0); }
  // 채우기 --------------------------------------
  const surf = []; for (let y = Y0; y < Y0 + NY; y++) for (let z = Z0; z < Z0 + NZ; z++) for (let x = X0; x < X0 + NX; x++) if (at(x, y, z) === 0) { for (const d of DIRS) { const i = id(x + d[0], y + d[1], z + d[2]); if (i >= 0 && (occ[i] === 1 || occ[i] === 3)) { surf.push([x, y, z]); break; } } }
  for (let i = surf.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [surf[i], surf[j]] = [surf[j], surf[i]]; }
  const blds = [];
  for (const [x, y, z] of surf) {
    if (at(x, y, z) !== 0) continue;
    for (let t = 0; t < 9; t++) {
      const mx = t < 4 ? 9 : t < 7 ? 6 : 3, mn = t < 4 ? 5 : t < 7 ? 3 : 2, D = [ri(mn, mx), ri(mn, mx), ri(mn, mx)], o = [x - ri(0, D[0] - 1), y - ri(0, D[1] - 1), z - ri(0, D[2] - 1)]; let ok = 1; const pok = t < 6 && rnd() < .5;
      for (let b = 0; ok && b < D[1]; b++) for (let c = 0; ok && c < D[2]; c++) for (let a = 0; a < D[0]; a++) { const X = o[0] + a, Y = o[1] + b, Z = o[2] + c, v = at(X, Y, Z); if (v === 0) continue; if (v === 1 && pok && okBump(X, Y, Z, 1)) continue; ok = 0; break; }
      if (!ok) continue; fill(o[0], o[0] + D[0], o[1], o[1] + D[1], o[2], o[2] + D[2], 2); blds.push([o, D]); break;
    }
  }
  for (const [o, D] of blds) { const R = pickRot(); building(o.map((v, i) => (v + D[i] / 2) * U), R.map(a => Math.abs(a[0]) * D[0] + Math.abs(a[1]) * D[1] + Math.abs(a[2]) * D[2]), R); }

  bv = .5;
  // 다리와 끊긴 계단 ------------------------------
  let nb = 0; for (let t = 0; t < 2600 && nb < 120; t++) {
    const y = nb < 13 ? ri(-20, 10) : ri(-190, -12), c = y > -20 ? [0, -28 * U] : deep(y * U), z = Math.floor(c[1] / U) - 4 + (y > -20 ? ri(-26, 24) : ri(-10, 10)), x = Math.floor(c[0] / U) + ri(-11, 11); if (at(x, y, z) !== 1) continue; const ax = pick([[1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, 1], [0, 1, 0]]); let a = 0, b = 0, hit = 0; const ok = q => at(x + ax[0] * q, y + ax[1] * q, z + ax[2] * q) === 1 && near(x + ax[0] * q, y + ax[1] * q, z + ax[2] * q) > (y > -14 ? 3.4 : y * U < YEND + 70 ? 4 : 1.8);
    while (a > -16 && ok(a - 1)) a--; while (b < 16 && ok(b + 1)) b++; if (b - a < 4 || b - a > 26) continue; const e1 = at(x + ax[0] * (a - 1), y + ax[1] * (a - 1), z + ax[2] * (a - 1)), e2 = at(x + ax[0] * (b + 1), y + ax[1] * (b + 1), z + ax[2] * (b + 1)); if (e1 !== 2 && e2 !== 2) continue;
    const up = pick(DIRS.filter(d => !d.some((v, i) => v && ax[i]))), uu = rnd() < .5 && !ax[1] ? [0, 1, 0] : up, n = cross(ax, uu); const cut = rnd() < .3 ? ri(1, 3) : 0; if (e1 !== 2) a += cut; else b -= e2 === 2 ? 0 : cut;
    for (let q = a; q <= b; q++) { const p = [x + ax[0] * q, y + ax[1] * q, z + ax[2] * q]; add((q - a) % 4 === 1 ? 'X1' : 'X', ax, uu, n, p.map(v => (v + .5) * U)); const i = id(...p); if (i >= 0) occ[i] = 3; } nb++;
  }
  let ns = 0; for (let t = 0; t < 6000 && ns < 210; t++) {
    const y = ns < 34 ? ri(-20, 11) : ri(-195, -10), c = y > -20 ? [0, -28 * U] : deep(y * U), z = Math.floor(c[1] / U) - 4 + (y > -20 ? ri(-26, 26) : ri(-12, 12)), x = Math.floor(c[0] / U) + ri(-14, 14); if (at(x, y, z) !== 1 || near(x, y, z) < 3) continue;
    const wl = DIRS.filter(d => at(x + d[0], y + d[1], z + d[2]) === 2); if (!wl.length) continue; const out = neg(pick(wl)), up = pick(DIRS.filter(d => !d.some((v, i) => v && out[i]))), n = cross(out, up); let p = [x, y, z].map((v, i) => (v + .5 - out[i] * .5) * U), len = ri(2, 5), k = 0; const list = [];
    for (; k < len; k++) { const e = p.map((v, i) => v + out[i] * 4.5 + up[i] * 3.6), mid = p.map((v, i) => Math.floor((v + out[i] * 3 + up[i] * 3) / U)), en = e.map((v, i) => Math.floor((v + out[i] + up[i]) / U)); if (at(...mid) !== 1 || at(...en) !== 1 || near(...mid) < 1.9 || near(...en) < 1.9 || (en[1] > -9 && en[1] < 7 && Math.abs(en[0]) < 3 - en[2] * .05)) break; list.push(['Y', p]); p = e; if (k < len - 1 && rnd() < .5) { list.push(['W', p.map((v, i) => v + out[i] * 1.3)]); p = p.map((v, i) => v + out[i] * 2.6); } }
    if (k < 1) continue; for (const [ty, q] of list) add(ty, out, up, n, q); ns++;
  }
  if (opt.extra) { opt.extra(add, groups); return { inst, groups, person, count, nb, ns, nbld: blds.length }; }
  add('N', [1, 0, 0], [0, 1, 0], [0, 0, 1], [-2.95, .95, -8.3], { pw: 1.05 }); // 악사의 무대
  // 주인공 방 · 문 · 마루
  const b = [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]; add('H', ...b, [0, 0, 0], { pw: 1 });
  for (const s of [-1, 1]) { groups.push({ door: s }); add('Hd', ...(s > 0 ? b : b), [s * .935, 0, -.045], { g: groups.length - 1, pw: 1 }); groups.push({ deck: s }); add('Hv', ...b, [s * 2.7, 0, -.02], { g: groups.length - 1, pw: 1 }); }
  groups.push({ walk: 1 }); add('Z', [0, 0, 1], [0, 1, 0], [-1, 0, 0].map(v => -v || 0), [0, 0, 0], { g: groups.length - 1, pw: 1 }); inst.Z[0].m = [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, person.x, person.y + .05, person.z + .1, 1];
  return { inst, groups, person, count, nb, ns, nbld: blds.length };
}
const eas = x => { x = Math.min(1, Math.max(0, x)); const a = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; return a + Math.sin(x * Math.PI * 2) * -.018 * (1 - x) + (x > .8 && x < 1 ? Math.sin((x - .8) / .2 * Math.PI) * .012 : 0); };
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
export function groupMatrix(g, t, out) {
  out.identity();
  if (g.door) { const x = (t - .72) / .36, e = x <= 0 ? 0 : x < 1 ? 1 - Math.pow(1 - x, 2.2) * (1 - .0) : 1 - .035 * Math.exp(-(x - 1) * 5) * Math.abs(Math.sin((x - 1) * 7)); return out.makeTranslation(g.door * 1.8 * e, 0, 0); }
  if (g.deck) { const e = Math.pow(sm(4.5, 5.15, t), 1.4); return out.makeTranslation(g.deck * 6 * e, -.0, 0); }
  if (g.walk) return out.makeTranslation((t - 7) * .7, Math.abs(Math.sin(t * 5)) * .025, 0);
  let v = 0; for (const [a, d, k] of g.k) v += k * eas((t - a) / d);
  if (g.sl) return out.makeTranslation(g.sl[0] * v * U, g.sl[1] * v * U, g.sl[2] * v * U);
  out.makeTranslation(g.c[0], g.c[1], g.c[2]); g.axis === 0 ? m1.makeRotationX(v) : g.axis === 1 ? m1.makeRotationY(v) : m1.makeRotationZ(v); out.multiply(m1).multiply(m2.makeTranslation(-g.c[0], -g.c[1], -g.c[2])); return out;
}
// 서랍처럼 드나드는 방: 0..1
export function drawer(t0, t) { const q = t0 * 4, a = BEATS[Math.min(3, q | 0)] + (q % 1) * .5, p = 2.9 + ((t0 * 97) % 1) * 1.6; let x = t - a; if (x < 0) return 0; const n = Math.floor(x / p); x -= n * p; const d = .55 + ((t0 * 31) % 1) * .35, h = p * .52; return eas(x / d) - eas((x - h) / d); }
