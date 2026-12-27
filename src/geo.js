// 건축 모듈: 상자 단위로 짜맞춘 목조 부재 + 정점마다 광선추적으로 구운 등불 빛/차폐
import * as THREE from 'three';
export const U = 3.6, H = 3.6;
export const M = { WOOD:0, WOODL:1, TATAMI:2, PAPER:3, PAPERG:4, PLASTER:5, TILE:6, PLANK:7, FUSUMA:8, LACQ:9, CLOTH:10, LAMP:11, GOLD:12, SLAT:13, CEIL:14, ROBE:15 };
const ALB = [.22,.45,.42,.7,.7,.55,.12,.2,.55,.05,.2,.9,.5,.4,.38,.2];
let rs = 7; const R = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };

export class Mod {
  constructor(name) { this.name = name; this.b = []; this.lamps = []; this.cyl = []; this.virt = []; }
  box(cx, cy, cz, sx, sy, sz, m, o = {}) {
    this.b.push({ c: [cx, cy, cz], s: [sx, sy, sz], m, lo: o.lo ?? 0, hi: o.hi ?? 3, occ: o.occ ?? (Math.min(sx, sy) > .05 || Math.min(sy, sz) > .05 || Math.min(sx, sz) > .05), t: o.t, rx: o.rx || 0, ry: o.ry || 0, rz: o.rz || 0, g: o.g, seed: o.seed ?? R(), tint: o.tint ?? 1, skip: o.skip || '' });
    return this;
  }
  cylinder(cx, cy, cz, r0, r1, h, seg, m, o = {}) { this.cyl.push({ c: [cx, cy, cz], r0, r1, h, seg, m, lo: o.lo ?? 0, hi: o.hi ?? 2, axis: o.axis || 'y', arc: o.arc || Math.PI * 2, a0: o.a0 || 0, rx: o.rx || 0, len: o.len || 1, seed: R(), tint: o.tint ?? 1, cap: o.cap }); return this; }
  lamp(x, y, z, I, r = .16) { this.lamps.push({ p: [x, y, z], I, r }); return this; }
}

// ---------- 메시화 ----------
const TES = [.26, .95, 2.2, 12], LTES = [.6, 1.3, 3.7, 12];
function build(mod, lod, quality) {
  const P = [], N = [], F = [], A = [], I = [];
  const rot = (b) => (b.rx || b.ry || b.rz) ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(b.rx, b.ry, b.rz)) : null;
  const v = new THREE.Vector3();
  for (const b of mod.b) {
    if (lod < b.lo || lod > b.hi) continue;
    const s = b.s, r = rot(b);
    const g = b.g ?? (s[0] >= s[1] && s[0] >= s[2] ? 0 : s[1] >= s[2] ? 1 : 2);
    for (let ax = 0; ax < 3; ax++) for (let sg = -1; sg <= 1; sg += 2) {
      const tag = 'xyz'[ax] + (sg > 0 ? '+' : '-'); if (b.skip.includes(tag)) continue;
      let a = (ax + 1) % 3, c = (ax + 2) % 3; if (c === g) [a, c] = [c, a];          // a = 나뭇결 방향
      if (s[a] < .012 && lod > 0) continue;
      const big = Math.min(s[a], s[c]) > .5;
      const T = big ? TES[lod] * quality : LTES[lod];
      const na = Math.max(1, Math.round(s[a] / T)), nc = big ? Math.max(1, Math.round(s[c] / T)) : 1;
      const base = P.length / 3;
      // 감김 방향
      const cr = ((a + 1) % 3 === c) ? 1 : -1; const flip = cr * sg < 0;
      for (let j = 0; j <= nc; j++) for (let i = 0; i <= na; i++) {
        const q = [0, 0, 0], n = [0, 0, 0]; n[ax] = sg;
        q[ax] = sg * s[ax] / 2; q[a] = (i / na - .5) * s[a]; q[c] = (j / nc - .5) * s[c];
        v.set(...q); if (r) v.applyMatrix4(r); P.push(v.x + b.c[0], v.y + b.c[1], v.z + b.c[2]);
        v.set(...n); if (r) v.applyMatrix4(r); N.push(v.x, v.y, v.z);
        F.push(i / na * s[a], j / nc * s[c], s[a], s[c]); A.push(b.m, b.seed, b.tint * (ax === g ? .8 : 1), 0);
      }
      for (let j = 0; j < nc; j++) for (let i = 0; i < na; i++) {
        const k = base + j * (na + 1) + i, l = k + na + 1;
        flip ? I.push(k, l, k + 1, k + 1, l, l + 1) : I.push(k, k + 1, l, k + 1, l + 1, l);
      }
    }
  }
  for (const c of mod.cyl) {
    if (lod < c.lo || lod > c.hi) continue;
    const seg = Math.max(3, lod === 0 ? c.seg : Math.ceil(c.seg / 2)), base = P.length / 3, nl = c.len;
    const e = new THREE.Matrix4().makeRotationX(c.rx + (c.axis === 'z' ? Math.PI / 2 : 0)); if (c.axis === 'x') e.makeRotationZ(Math.PI / 2);
    if (c.diag) e.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, -.42, 1).normalize()));
    for (let j = 0; j <= nl; j++) for (let i = 0; i <= seg; i++) {
      const t = c.a0 + i / seg * c.arc, rr = c.r0 + (c.r1 - c.r0) * j / nl;
      v.set(Math.cos(t) * rr, (j / nl - .5) * c.h, Math.sin(t) * rr).applyMatrix4(e); P.push(v.x + c.c[0], v.y + c.c[1], v.z + c.c[2]);
      v.set(Math.cos(t), (c.r0 - c.r1) / c.h, Math.sin(t)).normalize().applyMatrix4(e); N.push(v.x, v.y, v.z);
      F.push(j / nl * c.h, i / seg * c.arc * c.r0, 9, 9); A.push(c.m, c.seed, c.tint, 0);
    }
    for (let j = 0; j < nl; j++) for (let i = 0; i < seg; i++) { const k = base + j * (seg + 1) + i, l = k + seg + 1; I.push(k, l, k + 1, k + 1, l, l + 1); }
    if (c.cap) for (const s of [-1, 1]) {
      const b0 = P.length / 3, rr = s < 0 ? c.r0 : c.r1; if (rr < .002) continue;
      for (let i = 0; i <= seg; i++) { const t = c.a0 + i / seg * c.arc; v.set(Math.cos(t) * rr, s * c.h / 2, Math.sin(t) * rr).applyMatrix4(e); P.push(v.x + c.c[0], v.y + c.c[1], v.z + c.c[2]); v.set(0, s, 0).applyMatrix4(e); N.push(v.x, v.y, v.z); F.push(Math.cos(t) * rr, Math.sin(t) * rr, 9, 9); A.push(c.m, c.seed, c.tint, 0); }
      for (let i = 1; i < seg; i++) s > 0 ? I.push(b0, b0 + i + 1, b0 + i) : I.push(b0, b0 + i, b0 + i + 1);
    }
  }
  for (const T of (mod.tri || [])) for (const sg of [1, -1]) {
    const [a, b, c] = T.map(p => new THREE.Vector3(...p)), n = b.clone().sub(a).cross(c.clone().sub(a)).normalize().multiplyScalar(sg), k = P.length / 3, dn = n.y > 0 ? 0 : -.05;
    for (const p of [a, b, c]) { P.push(p.x, p.y + dn, p.z); N.push(n.x, n.y, n.z); F.push(Math.hypot(T[0][1] - p.y, T[0][1] - p.y) * 1.8, T.u ? p.z : p.x, 9, 9); A.push(n.y > 0 ? M.TILE : M.WOODL, .3, n.y > 0 ? 1 : .7, 0); }
    sg > 0 ? I.push(k, k + 1, k + 2) : I.push(k, k + 2, k + 1);
  }
  return { P, N, F, A, I };
}

// ---------- 굽기 ----------
const HEMI = []; { const n = 16; for (let i = 0; i < n; i++) { const u = (i + .5) / n, f = i * 2.399963, r = Math.sqrt(u); HEMI.push([r * Math.cos(f), r * Math.sin(f), Math.sqrt(1 - u)]); } }
const SPH = [[0, 0, 0], [1, .3, .1], [-.8, -.5, .4], [.1, .9, -.6], [-.2, -.7, -.8], [.3, -.2, 1]];
function bake(mod, g) {
  const oc = mod.b.filter(b => b.occ && !b.rx && !b.ry && !b.rz && b.m !== M.LAMP && b.hi >= 2).concat(mod.virt);
  const n = oc.length, L = new Float64Array(n * 6), tr = new Float64Array(n), al = new Float64Array(n);
  oc.forEach((b, i) => { for (let k = 0; k < 3; k++) { L[i * 6 + k] = b.c[k] - b.s[k] / 2; L[i * 6 + 3 + k] = b.c[k] + b.s[k] / 2; } tr[i] = b.tr ?? (b.m === M.PAPER || b.m === M.PAPERG ? .4 : b.m === M.SLAT ? .5 : 0); al[i] = b.m === undefined ? .1 : ALB[b.m]; });
  let hi = -1, hax = 0;
  function trace(ox, oy, oz, dx, dy, dz, max, near) {
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); let T = 1, best = max; hi = -1;
    for (let i = 0, o = 0; i < n; i++, o += 6) {
      let a = (L[o] - ox) * ix, b = (L[o + 3] - ox) * ix; if (a > b) { const t = a; a = b; b = t; } let ax = 0;
      let c = (L[o + 1] - oy) * iy, d = (L[o + 4] - oy) * iy; if (c > d) { const t = c; c = d; d = t; } if (c > a) { a = c; ax = 1; } if (d < b) b = d;
      if (a > b) continue;
      c = (L[o + 2] - oz) * iz; d = (L[o + 5] - oz) * iz; if (c > d) { const t = c; c = d; d = t; } if (c > a) { a = c; ax = 2; } if (d < b) b = d;
      if (a > b || b < 1e-3 || a >= best) continue;
      if (a < 1e-4) { if (b < .03 || near) continue; if (near === false) { T = 0; return 0; } continue; }
      if (near) { best = a; hi = i; hax = ax; } else { T *= tr[i]; if (T < .01) return 0; }
    }
    return near ? best : T;
  }
  function direct(x, y, z, nx, ny, nz, ns) {
    let E = 0;
    for (const l of mod.lamps) for (let k = 0; k < ns; k++) {
      const s = SPH[k], dx = l.p[0] + s[0] * l.r - x, dy = l.p[1] + s[1] * l.r - y, dz = l.p[2] + s[2] * l.r - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), c = (dx * nx + dy * ny + dz * nz) / d;
      if (c <= 0) continue; const T = trace(x, y, z, dx / d, dy / d, dz / d, d - .02, false); E += T * c * l.I / (d2 + .25) / ns;
    }
    return E;
  }
  const { P, N, F, A } = g, cnt = P.length / 3, B = new Float32Array(cnt * 4);
  for (let i = 0; i < cnt; i++) {
    const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2]; const m = A[i * 4];
    let x = P[i * 3] + nx * .02, y = P[i * 3 + 1] + ny * .02, z = P[i * 3 + 2] + nz * .02;
    if (m === M.LAMP) { B[i * 4 + 2] = 1; continue; }
    const paper = m === M.PAPER || m === M.PAPERG || m === M.SLAT;
    const top = m === M.TILE && ny > .3; B[i * 4] = top ? 0 : direct(x, y, z, nx, ny, nz, 6);
    let ao = 0, bo = 0;
    const tx = Math.abs(ny) > .9 ? 1 : 0, ty = tx ? 0 : 1; let ax = ty * nz, ay = -tx * nz, az = tx * ny - ty * nx; { const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; } const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax;
    for (const h of HEMI) {
      const dx = ax * h[0] + bx * h[1] + nx * h[2], dy = ay * h[0] + by * h[1] + ny * h[2], dz = az * h[0] + bz * h[1] + nz * h[2];
      const t = trace(x, y, z, dx, dy, dz, 9, true);
      if (hi < 0) { ao += 1; continue; }
      ao += Math.min(1, t / 2.5) * .3; const a = al[hi], hx = x + dx * t, hy = y + dy * t, hz = z + dz * t, k = hax;
      if (mod.lamps.length) { const n0 = k === 0 ? -Math.sign(dx) : 0, n1 = k === 1 ? -Math.sign(dy) : 0, n2 = k === 2 ? -Math.sign(dz) : 0; bo += a * direct(hx + n0 * .01, hy + n1 * .01, hz + n2 * .01, n0, n1, n2, 1) * 1.5; }
    }
    B[i * 4 + 1] = top ? 0 : bo / HEMI.length; B[i * 4 + 2] = ao / HEMI.length;
    if (paper) B[i * 4 + 3] = direct(x - nx * .05, y - ny * .05, z - nz * .05, -nx, -ny, -nz, 6);
  }
  if (mod.aoK) for (let i = 2; i < B.length; i += 4) B[i] *= mod.aoK;
  return B;
}
const hf = a => { const v = Array.from(a, x => Math.min(6e4, x)); return typeof Float16Array !== 'undefined' ? new THREE.Float16BufferAttribute(v, 4) : new THREE.Float32BufferAttribute(v, 4); };
export function finish(mod, quality = 1) {
  mod.lods = [0, 1, 2, 3].map(l => {
    const g = build(mod, l, quality), B = bake(mod, g), G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g.P), 3)); G.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from({ length: g.N.length / 3 * 4 }, (_, i) => i % 4 === 3 ? 0 : Math.round(g.N[(i >> 2) * 3 + i % 4] * 127)), 4, true));
    G.setAttribute('aF', hf(g.F)); G.setAttribute('aA', hf(g.A)); G.setAttribute('aB', hf(B));
    G.setIndex(g.I); return G;
  });
  mod.lods[0].computeBoundingSphere(); const s = mod.lods[0].boundingSphere; mod.rad = s.radius + s.center.length();
  return mod;
}

// ---------- 부재 ----------
export function shoji(m, x, z, w, h, y0, o = {}) {
  const k = .035, hw = w / 2, e = { occ: false }, kb = o.kick ?? .32;
  m.box(x - hw + k / 2, y0 + h / 2, z, k, h, .035, M.WOODL, { hi: 1, ...e }).box(x + hw - k / 2, y0 + h / 2, z, k, h, .035, M.WOODL, { hi: 2, ...e });
  m.box(x, y0 + h - k / 2, z, w, k, .035, M.WOODL, { hi: 1, ...e });
  m.box(x, y0 + kb / 2, z, w - .03, kb, .025, M.WOODL, { hi: 3, occ: true, g: 0, tint: .8 });
  m.box(x, y0 + kb + (h - kb) / 2, z, w - .04, h - kb, .008, M.PAPER, { hi: 0, t: 1, occ: false }).box(x, y0 + kb + (h - kb) / 2, z, w - .04, h - kb, .02, M.PAPERG, { lo: 1, t: 1, occ: true });
  const nx = Math.round(w / .24), ny = Math.round((h - kb) / .3);
  for (let i = 1; i < nx; i++) m.box(x - hw + w * i / nx, y0 + kb + (h - kb) / 2, z, .011, h - kb, .026, M.WOODL, { hi: 0, ...e });
  for (let i = 1; i < ny; i++) m.box(x, y0 + kb + (h - kb) * i / ny, z, w - .06, .011, .024, M.WOODL, { hi: 0, ...e });
}
function fusuma(m, x, z, w, h, y0, o = {}) {
  m.box(x, y0 + h / 2, z, w - .03, h - .03, .03, o.m ?? M.FUSUMA, { t: 1, occ: true, g: 0, tint: o.tint ?? 1 });
  for (const s of [-1, 1]) { m.box(x + s * (w / 2 - .015), y0 + h / 2, z, .03, h, .045, M.LACQ, { hi: 1, occ: false }); m.box(x, y0 + (s > 0 ? h - .015 : .015), z, w, .03, .045, M.LACQ, { hi: 1, occ: false }); }
  m.cylinder(x + (o.pull ?? 1) * (w / 2 - .11), y0 + h * .44, z + .018, .04, .034, .012, 12, M.LACQ, { axis: 'z', hi: 0, cap: 1 });
}
export function mats(m, W, D, y = .2) {
  m.box(0, y + .02, -D / 2, W - .2, .05, D - .15, M.TATAMI, { lo: 2, occ: true });
  const n = Math.round(W / 1.8), mw = (W - .2) / n, rows = Math.floor((D - .15) / .9), md = (D - .15) / rows;
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const x = -W / 2 + .1 + mw * (i + .5), z = -.08 - md * (j + .5);
    if ((i + (j >> 1)) % 2 && j % 2 === 0 && j + 1 < rows) { for (const s of [-1, 1]) m.box(x + s * mw / 4, y + .02, z - md / 2, mw / 2 - .006, .05, 2 * md - .006, M.TATAMI, { hi: 1 }); }
    else if ((i + (j >> 1)) % 2 && j % 2 === 1) continue;
    else m.box(x, y + .02, z, mw - .006, .05, md - .006, M.TATAMI, { hi: 1 });
  }
}
export function rail(m, W, z, y = .14) {
  const n = Math.round(W / 1.2);
  for (let i = 0; i <= n; i++) m.box(-W / 2 + .05 + (W - .1) * i / n, y + .42, z, .075, .84, .075, M.WOOD, { hi: 2, occ: true, tint: 1.2 });
  m.box(0, y + .82, z, W, .07, .1, M.WOOD, { hi: 3, tint: 1.3, occ: true }).box(0, y + .56, z, W, .045, .045, M.WOOD, { hi: 1, tint: 1.2 }).box(0, y + .2, z, W, .06, .05, M.WOOD, { hi: 2, tint: 1.2, occ: true });
  for (let i = 0; i < n * 4; i++) if (i % 4) m.box(-W / 2 + .05 + (W - .1) * i / (n * 4), y + .38, z, .025, .36, .025, M.WOOD, { hi: 0, occ: false });
}
function veranda(m, W, d = 1.05, noRail) {
  m.box(0, .06, d / 2, W, .12, d, M.WOODL, { lo: 1, g: 0, tint: .75, occ: true });
  const n = 6; for (let i = 0; i < n; i++) m.box(0, .06, d * (i + .5) / n, W, .11, d / n - .008, M.WOODL, { hi: 0, t: 1, tint: .65 + .2 * R() });
  m.box(0, -.03, d - .05, W, .16, .09, M.WOOD, { hi: 2 });
  for (let i = 0; i < W / .9; i++) m.box(-W / 2 + .45 + i * .9, -.09, d / 2, .11, .14, d + .12, M.WOOD, { hi: 1 });
  if (!noRail) rail(m, W, d - .06);
}
function shell(m, W, D, o = {}) {
  const hw = W / 2;
  m.box(0, .08, -D / 2, W, .16, D, M.WOOD, { t: 1, tint: .8 });
  if (!o.noTatami) mats(m, W, D);
  for (const s of [-1, 1]) {
    m.box(s * (hw - .05), H / 2, -D / 2, .08, H, D, M.PLASTER, { t: 1 });
    m.box(s * (hw - .005), H / 2, -D / 2, .012, H, D, M.PLANK, { lo: 0, hi: 2, t: 1, occ: false });
    m.box(s * (hw - .075), H / 2, -.075, .15, H, .15, M.WOOD, { tint: 1.1 });
    m.box(s * (hw - .1), 2.62, -D / 2, .06, .11, D, M.WOOD, { hi: 2, tint: 1.2 });
    for (const z of [-D * .36, -D * .68]) m.box(s * (hw - .09), H / 2, z, .09, H, .11, M.WOOD, { hi: 2 });
    m.box(s * (hw - .1), .32, -D / 2, .05, .1, D, M.WOOD, { hi: 0 });
  }
  if (!o.noBack) m.box(0, H / 2, -D + .03, W, H, .07, M.PLASTER, { t: 1 });
  m.box(0, 3.33, -D / 2, W, .06, D, M.CEIL, { t: 1, g: 2 }).box(0, 3.5, -D / 2, W, .2, D, M.PLANK, { t: 1, lo: 0 });
  for (let i = 1; i < W / .45; i++) m.box(-hw + i * .45, 3.27, -D / 2, .035, .05, D, M.WOOD, { hi: i % 2 ? 0 : 1, tint: 1.2, occ: false });
  m.box(0, 3.4, -.1, W, .4, .2, M.WOOD, { tint: 1.05 }).box(0, 2.66, -.09, W, .13, .14, M.WOOD, { tint: 1.2 });
  // 난간 위 채광창(란마)
  m.box(0, 2.96, -.09, W - .3, .46, .012, M.PAPERG, { t: 1, occ: true });
  for (let i = 0; i < W / .12; i++) m.box(-hw + .15 + i * .12, 2.96, -.07, .02, .46, .035, M.WOOD, { hi: 0, occ: false });
  if (W > 5) m.box(0, 2.96, -.08, .12, .5, .13, M.WOOD, { hi: 2 });
  if (!o.noVer) veranda(m, W);
}
export function andon(m, x, y, z, h = .75, I = 4.2) {
  m.box(x, y + h * .56, z, .27, h * .72, .27, M.LAMP, { occ: false }); const p = .15;
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(x + a * p, y + h / 2, z + b * p, .022, h, .022, M.LACQ, { hi: 1, occ: false });
  for (const q of [.2, .56, .93]) for (const a of [-1, 1]) { m.box(x + a * p, y + h * q, z, .014, .018, .3, M.LACQ, { hi: 0, occ: false }); m.box(x, y + h * q, z + a * p, .3, .018, .014, M.LACQ, { hi: 0, occ: false }); }
  m.box(x, y + .03, z, .4, .05, .4, M.LACQ, { hi: 1, occ: true }); m.lamp(x, y + h * .6, z, I, .16);
}
export function hang(m, x, y, z, I = 5, r = .2) {
  m.cylinder(x, y + .13, z, r, r * .62, .16, 14, M.LAMP).cylinder(x, y - .03, z, r, r, .17, 14, M.LAMP).cylinder(x, y - .19, z, r * .62, r, .16, 14, M.LAMP);
  m.box(x, y, z, r * 1.5, r * 2, r * 1.5, M.LAMP, { lo: 3, occ: false });
  m.cylinder(x, y + .235, z, r * .64, r * .64, .05, 12, M.LACQ, { hi: 1, cap: 1 }).cylinder(x, y - .29, z, r * .64, r * .64, .05, 12, M.LACQ, { hi: 1, cap: 1 });
  m.box(x, (y + .25 + 3.3) / 2, z, .012, 3.05 - y, .012, M.LACQ, { hi: 1, occ: false }); m.lamp(x, y, z, I, .2);
}
function table(m, x, z, w = 1.2, d = .8) {
  m.box(x, .58, z, w, .05, d, M.WOOD, { hi: 2, tint: 1.3, t: 1, occ: true }); for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(x + a * (w / 2 - .08), .4, z + b * (d / 2 - .08), .06, .32, .06, M.WOOD, { hi: 1, occ: true });
  m.cylinder(x + .2, .65, z + .1, .04, .055, .09, 10, M.LACQ, { hi: 0, cap: 1 }).cylinder(x - .22, .69, z - .06, .09, .05, .16, 12, M.TILE, { hi: 0, cap: 1 });
}
const zabu = (m, x, z, ry = 0) => m.box(x, .285, z, .6, .08, .6, M.CLOTH, { hi: 1, ry, occ: false }).box(x, .3, z, .5, .1, .5, M.CLOTH, { hi: 0, ry, occ: false, seed: .5 });
function tansu(m, x, z, w = .95, h = 1.05, d = .45) {
  m.box(x, .22 + h / 2, z, w, h, d, M.WOOD, { hi: 2, tint: 1.1, t: 1, occ: true });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { m.box(x + s * w / 4, .22 + h * (i + .5) / 4, z + d / 2 + .008, w / 2 - .04, h / 4 - .035, .02, M.WOOD, { hi: 0, tint: 1.5, occ: false }); m.box(x + s * w / 4, .22 + h * (i + .5) / 4, z + d / 2 + .028, .14, .02, .02, M.LACQ, { hi: 0, occ: false }); }
}
function byobu(m, x, z, n = 4, h = 1.6) { for (let i = 0; i < n; i++) { const a = (i % 2 ? 1 : -1) * .42; m.box(x + (i - n / 2 + .5) * .58, .23 + h / 2, z, .64, h, .03, M.GOLD, { hi: 2, ry: a, t: 1 }); m.box(x + (i - n / 2 + .5) * .58, .23 + h, z, .64, .035, .045, M.LACQ, { hi: 1, ry: a }); } }
function tokonoma(m, x, z, w) {
  m.box(x, .34, z + .35, w, .22, .75, M.WOOD, { hi: 2, tint: 1.4, t: 1 }).box(x - w / 2, H / 2, z + .7, .13, H, .13, M.WOODL, { hi: 2 });
  m.box(x, 1.75, z + .02, .5, 1.5, .012, M.FUSUMA, { hi: 2, occ: false, t: 1, tint: 1.3 }).box(x, 1.75, z + .012, .66, 1.8, .008, M.CLOTH, { hi: 1, occ: false });
  m.cylinder(x + .3, .62, z + .35, .06, .1, .34, 12, M.TILE, { hi: 0, cap: 1 }); for (let i = 0; i < 5; i++) m.cylinder(x + .3 + (i - 2) * .05, 1, z + .35, .006, .004, .55, 4, M.WOOD, { hi: 0, rx: (i - 2) * .16 });
}
function stairs(m, x, z, n, w, dirx, rise = .3, run = .3, y0 = .2) { for (let i = 0; i < n; i++) { m.box(x + dirx * i * run, y0 + rise * (i + 1) - .03, z, run + .05, .05, w, M.WOOD, { hi: 2, tint: 1.4, g: 2, occ: true }); m.box(x + dirx * (i * run + (run / 2) * -1), y0 + rise * (i + .5), z, .025, rise, w - .05, M.WOOD, { hi: 1, g: 2, tint: .9, occ: true }); } }

// ---------- 모듈 목록 ----------
export function modules() {
  const L = {}; const mk = (n, w, f, o = {}) => { const m = new Mod(n); m.w = w; Object.assign(m, o); f(m); L[n] = m; };
  const D = 5.4, Z = -D + .1;
  mk('A', 2, m => { shell(m, 7.2, D); for (let i = 0; i < 4; i++) fusuma(m, -2.6 + i * 1.74, Z, 1.74, 2.36, .24, { pull: i % 2 ? -1 : 1 }); m.box(0, 2.66, Z, 7, .11, .1, M.WOOD, { hi: 2 }); andon(m, -2.5, .24, -3.9, .85, 4.6); andon(m, 2.7, .24, -1.6, .7, 2.6); table(m, .3, -2.7); zabu(m, .3, -1.95, .1); zabu(m, .4, -3.45, -.08); shoji(m, -2.95, -.1, 1.2, 2.42, .18); shoji(m, 2.95, -.13, 1.2, 2.42, .18); }, { deep: 1 });
  mk('B', 2, m => { shell(m, 7.2, D); for (const [x, z] of [[-2.68, -.08], [-1.15, -.13], [1.6, -.08], [2.68, -.13]]) shoji(m, x, z, 1.72, 2.42, .18); andon(m, -1.5, .24, -2, .8, 5); tansu(m, 2.6, -5); table(m, 1, -2.4, 1.4); m.lamp(1.4, 1.7, -2.8, 3, .3); }, { deep: 1 });
  mk('C', 2, m => {
    shell(m, 7.2, D); const zz = -2.75; m.box(0, 2.95, zz, 7.05, .6, .07, M.PLASTER, { hi: 2, t: 1, occ: true }).box(0, 2.62, zz, 7.05, .12, .12, M.WOOD, { hi: 3, tint: 1.2 });
    fusuma(m, -2.7, zz, 1.7, 2.36, .24); fusuma(m, -1.5, zz - .05, 1.7, 2.36, .24); fusuma(m, 2.7, zz, 1.7, 2.36, .24, { pull: -1 }); tokonoma(m, 1.1, Z - .02, 2); andon(m, -.2, .24, -4.3, .75, 4.6); hang(m, -.6, 2.15, -1.35, 4.2); byobu(m, 2.1, -2.3, 3, 1.4); shoji(m, -2.9, -.1, 1.25, 2.42, .18); }, { deep: 1 });
  // 모퉁이 방: 두 면이 트인 방(앞 +z, 옆 +x)
  const turn = (m, f) => { const q = new Mod('q'); f(q); for (const b of q.b) m.b.push({ ...b, c: [b.c[2] + 3.6, b.c[1], -b.c[0] - 3.6], s: [b.s[2], b.s[1], b.s[0]], g: b.g === undefined ? undefined : b.g === 0 ? 2 : b.g === 2 ? 0 : 1 }); };
  const open2 = q => { q.box(0, 3.4, -.1, 7.2, .4, .2, M.WOOD, { tint: 1.05 }).box(0, 2.66, -.09, 7.2, .13, .14, M.WOOD, { tint: 1.2 }).box(0, 2.96, -.09, 6.9, .46, .012, M.PAPERG, { t: 1, occ: true }); for (let i = 0; i < 58; i++) q.box(-3.45 + i * .12, 2.96, -.07, .02, .46, .035, M.WOOD, { hi: 0, occ: false }); for (const x of [-3.525, 0, 3.525]) q.box(x, H / 2, -.075, .15, H, .15, M.WOOD, { tint: 1.15 }); veranda(q, 7.2); };
  const corner = (m) => { const W = 7.2, D = 7.2; m.box(0, .08, -D / 2, W, .16, D, M.WOOD, { t: 1, tint: .8 }); mats(m, W, D); m.box(-3.56, H / 2, -D / 2, .07, H, D, M.PLASTER, { t: 1 }).box(0, H / 2, -D + .04, W, H, .07, M.PLASTER, { t: 1 }); m.box(0, 3.33, -D / 2, W, .06, D, M.CEIL, { t: 1, g: 2 }).box(0, 3.5, -D / 2, W, .2, D, M.PLANK, { t: 1 }); for (let i = 1; i < 16; i++) m.box(-3.6 + i * .45, 3.27, -D / 2, .035, .05, D, M.WOOD, { hi: i % 2 ? 0 : 1, tint: 1.2, occ: false }); for (const z of [-1.8, -3.6, -5.4]) m.box(-3.5, H / 2, z, .1, H, .12, M.WOOD, { hi: 2 }); m.box(-3.49, 2.62, -D / 2, .07, .11, D, M.WOOD, { hi: 2, tint: 1.2 }).box(0, 2.66, -D + .1, W, .11, .1, M.WOOD, { hi: 2 }); for (let i = 0; i < 4; i++) fusuma(m, -2.6 + i * 1.74, -D + .11, 1.74, 2.36, .24, { pull: i % 2 ? -1 : 1 }); open2(m); turn(m, open2); };
  mk('J', 2, m => { corner(m); hang(m, .2, 2.2, -3.4, 7.5, .24); andon(m, -2.8, .24, -6.3, .85, 4); table(m, .3, -3.4, 1.5, .9); zabu(m, .3, -2.5, .1); zabu(m, .2, -4.3); zabu(m, 1.6, -3.4); shoji(m, -2.6, -.12, 1.74, 2.42, .18); }, { corner: 1 });
  mk('J2', 2, m => { corner(m); andon(m, -.8, .24, -4.6, .95, 6.5); hang(m, 1.7, 2.2, -1.9, 4.5); byobu(m, -1.6, -5.9, 4, 1.7); tansu(m, 2.5, -6.7, 1.1, 1.2); shoji(m, -2.6, -.12, 1.74, 2.42, .18); shoji(m, -.9, -.07, 1.74, 2.42, .18); turn(m, q => { shoji(q, 2.6, -.12, 1.74, 2.42, .18); }); }, { corner: 1 });
  mk('D', 1, m => { shell(m, 3.6, D); fusuma(m, -.85, Z, 1.7, 2.36, .24); fusuma(m, .85, Z, 1.7, 2.36, .24, { pull: -1 }); hang(m, .2, 2.1, -2.2, 5.6); tansu(m, -1.15, -4.7, .95, 1.2); zabu(m, .4, -2.4, .2); }, { deep: 1 });
  mk('E', 1, m => { shell(m, 3.6, D); m.box(0, 1.42, -.1, 3.3, 2.36, .02, M.SLAT, { lo: 2, t: 1 }); for (let i = 0; i < 20; i++) m.box(-1.6 + i * .168, 1.42, -.09, .045, 2.4, .06, M.WOOD, { hi: 1, tint: 1.2, occ: true }); for (const y of [.9, 1.8]) m.box(0, y, -.1, 3.3, .05, .05, M.WOOD, { hi: 1 }); andon(m, -.3, .24, -2.6, .85, 6.5); fusuma(m, 0, Z, 1.8, 2.36, .24); }, { deep: 1 });
  mk('F', 3, m => {
    shell(m, 10.8, D); for (let i = 0; i < 6; i++) fusuma(m, -4.45 + i * 1.78, Z, 1.78, 2.36, .24, { pull: i % 2 ? -1 : 1 }); m.box(0, 2.66, Z, 10.6, .11, .1, M.WOOD, { hi: 2 });
    for (const x of [-1.8, 1.8]) for (const z of [-.075, -2.8]) m.box(x, H / 2, z, .17, H, .17, M.WOOD, { hi: 3, tint: 1.2 }); m.box(0, 3.1, -2.8, 10.6, .22, .14, M.WOOD, { hi: 2 });
    stairs(m, 2.5, -4.5, 9, 1, 1, .3, .27); hang(m, -3.4, 2.2, -1.9, 5); hang(m, 0, 2.2, -3.7, 5); hang(m, 3.4, 2.2, -1.9, 5); byobu(m, -3.3, -4.4, 4, 1.7); table(m, -.2, -1.9, 1.6); zabu(m, -.7, -1.2); zabu(m, .4, -1.2, .1); shoji(m, -4.75, -.1, 1.2, 2.42, .18); }, { deep: 1 });
  // 복도: 기둥 뒤로 창호가 늘어선 얕은 칸
  const cor = (m, W) => { const d = 1.7, hw = W / 2; m.box(0, .08, -d / 2, W, .16, d, M.WOODL, { t: 1, tint: .7, g: 0 }).box(0, 3.4, -d / 2, W, .3, d, M.CEIL, { t: 1, g: 0 }).box(0, H / 2, -d - .3, W, H, .1, M.LAMP, { hi: 3, occ: false, tint: .2, skip: 'x+x-y+y-z-' }); for (let i = 0; i < W / 1.8; i++) { const x = -hw + .9 + i * 1.8; shoji(m, x, -d + (i % 2) * .05, 1.74, 2.42, .17); m.box(x - .9 + .06, H / 2, -d, .12, H, .13, M.WOOD, { hi: 2 }); m.lamps.push({ p: [x, 1.7, -d - .9], I: 1.6, r: .3 }); } m.box(0, 3, -d, W, .8, .06, M.PLASTER, { hi: 3, t: 1 }).box(0, 2.64, -d, W, .1, .12, M.WOOD, { hi: 2 }).box(0, 3.38, -.08, W, .42, .16, M.WOOD); for (let i = 0; i <= W / 3.6; i++) m.box(-hw + .08 + i * (3.6 - .16 / (W / 3.6)), H / 2, -.08, .15, H, .15, M.WOOD, { tint: 1.1 }); hang(m, 0, 2.45, -.8, 2.6, .17); veranda(m, W); };
  mk('K', 2, m => cor(m, 7.2)); mk('L', 1, m => cor(m, 3.6));
  // 얇은 벽
  mk('T', 1, m => { m.box(0, H / 2, -.16, 3.6, H, .05, M.PLASTER, { t: 1 }); for (const x of [-1.72, 1.72]) m.box(x, H / 2, -.06, .15, H, .17, M.WOOD); for (const y of [.1, 1, 2.45, 3.5]) m.box(0, y, -.07, 3.6, .15, .13, M.WOOD, { hi: 2, tint: 1.1 }); m.box(0, 1.72, -.12, 2.2, 1.3, .012, M.PAPERG, { t: 1 }); for (let i = 0; i < 14; i++) m.box(-1.05 + i * .1615, 1.72, -.07, .035, 1.3, .045, M.WOOD, { hi: 1, occ: false }); for (const x of [-1.15, 1.15]) m.box(x, 1.72, -.06, .1, 1.45, .12, M.WOOD, { hi: 1 }); m.lamps.push({ p: [0, 1.7, -.95], I: 1.7, r: .4 }); });
  mk('S', 1, m => { m.box(0, H / 2, -.15, 3.6, H, .05, M.PLASTER, { t: 1 }); shoji(m, -.86, -.08, 1.7, 2.44, .2); shoji(m, .86, -.05, 1.7, 2.44, .2); m.box(0, .1, -.06, 3.6, .2, .2, M.WOOD).box(0, 2.72, -.06, 3.6, .15, .16, M.WOOD, { tint: 1.2 }).box(0, 3.5, -.06, 3.6, .2, .18, M.WOOD); for (const x of [-1.73, 1.73]) m.box(x, H / 2, -.05, .14, H, .18, M.WOOD); m.lamps.push({ p: [-.3, 1.5, -1.2], I: 2.6, r: .3 }); m.b[0].occ = false; m.b[0].s = [3.6, .9, .05]; m.b[0].c = [0, 3.12, -.1]; });
  mk('P', 1, m => { m.box(0, H / 2, -.12, 3.6, H, .06, M.PLANK, { t: 1, g: 1 }); for (const x of [-1.72, 0, 1.72]) m.box(x, H / 2, -.05, .13, H, .15, M.WOOD, { hi: 2 }); for (const y of [.09, 1.8, 3.5]) m.box(0, y, -.03, 3.6, .17, .16, M.WOOD, { hi: 2, tint: 1.15 }); m.box(.86, 2.5, -.08, 1.2, .8, .02, M.PAPERG, { t: 1 }); for (let i = 0; i < 8; i++) m.box(.34 + i * .15, 2.5, -.05, .04, .8, .05, M.WOOD, { hi: 1, occ: false }); m.lamps.push({ p: [.8, 2.4, -.8], I: 1.2, r: .3 }); });
  // 기와 처마
  const tiles = (m, W, z0, y0, len, a, o = {}) => { // 경사면: (z0,y0)에서 +z 아래로
    const cy = y0 - Math.sin(a) * len / 2, cz = z0 + Math.cos(a) * len / 2, up = .06;
    m.box(0, cy, cz, W, .07, len, M.TILE, { rx: a, t: 1, g: 2, skip: 'x+x-', occ: false }); m.box(0, cy - .07, cz - .02, W, .05, len - .1, M.WOODL, { rx: a, t: 1, g: 0, hi: 2, tint: .7, occ: false });
    const n = Math.round(W / .3); for (let i = 0; i < n; i++) m.cylinder(-W / 2 + (i + .5) * W / n, cy + up * Math.cos(a), cz + up * Math.sin(a), .068, .068, len + .06, 5, M.TILE, { rx: a + Math.PI / 2, arc: Math.PI * 1.2, a0: Math.PI * .9, hi: 1, len: Math.ceil(len / 1.2), cap: 1 });
    const k = Math.round(W / .36); for (let i = 0; i < k; i++) m.box(-W / 2 + (i + .5) * W / k, cy - .14, cz + .02, .065, .09, len - .06, M.WOOD, { rx: a, hi: 0, tint: 1.3, occ: false });
    m.box(0, y0 - Math.sin(a) * len - .06, z0 + Math.cos(a) * len, W, .11, .05, M.WOOD, { hi: 3, tint: 1.2, occ: false });
  };
  mk('V', 1, m => { tiles(m, 3.6, 0, -.1, 1.75, .4); m.box(0, -.1, .06, 3.6, .16, .16, M.TILE, { hi: 2 }); m.lamps.push({ p: [0, -2, -1.4], I: 6, r: .5 }); m.virt = [{ c: [0, -.5, -.15], s: [3.6, 1, .2], m: 0 }]; });
  mk('Vc', 1, m => { // 모서리 귀
    const l = 1.62, a = .4, y1 = -.1 - Math.sin(a) * 1.75; const t0 = [[0, -.06, 0], [0, y1 + .04, l], [l, y1 + .04, l]], t1 = [[0, -.06, 0], [l, y1 + .04, l], [l, y1 + .04, 0]]; t1.u = 1; m.tri = [t0, t1]; m.cylinder(l * .5, (y1 - .1) / 2 + .06, l * .5, .11, .11, 2.35, 7, M.TILE, { hi: 2, cap: 1 }); const c = m.cyl[0]; c.diag = 1; m.lamps.push({ p: [-1, -2.2, -1], I: 5, r: .5 }); });
  for (const sp of [4, 6, 8]) mk('G' + sp, 1, m => {
    const half = sp * U / 2 + 1.5, a = .5, len = half / Math.cos(a), top = half * Math.tan(a) - 1.5 * Math.tan(a);
    tiles(m, 3.6, 0, top, len, a); const n0 = m.b.length, c0 = m.cyl.length; // 반대편
    for (let i = 0; i < n0; i++) { const b = m.b[i]; m.b.push({ ...b, c: [b.c[0], b.c[1], -b.c[2]], rx: -b.rx }); } for (let i = 0; i < c0; i++) { const b = m.cyl[i]; m.cyl.push({ ...b, c: [b.c[0], b.c[1], -b.c[2]], rx: -b.rx, a0: Math.PI * .9 }); }
    m.box(0, top + .16, 0, 3.6, .34, .32, M.TILE, { hi: 3 }).cylinder(0, top + .36, 0, .15, .15, 3.6, 8, M.TILE, { axis: 'x', hi: 2 }); m.lamps.push({ p: [0, .3, sp * U / 2 + 1.2], I: 2, r: .3 }, { p: [0, .3, -sp * U / 2 - 1.2], I: 2, r: .3 });
  });
  for (const sp of [4, 6, 8]) mk('Q' + sp, 1, m => { const half = sp * U / 2, top = half * Math.tan(.5); for (const [n, lo, hi] of [[Math.round(half / .3), 0, 1], [6, 2, 3]]) for (let i = 0; i < n; i++) { const h = top * (1 - (i + .5) / n), q = half / n; for (const s of [-1, 1]) m.box(s * (i + .5) * q, h / 2, -.1, q + .01, h, .08, M.PLASTER, { t: 1, occ: false, lo, hi, skip: 'x+x-y+y-' }); } m.box(0, top * .5, 0, .24, top, .16, M.WOOD, { hi: 2 }); for (const q of [.12, .45]) m.box(0, top * q, 0, half * 2 * (1 - q), .24, .18, M.WOOD, { hi: 2 }); m.box(0, top * .28, .0, 1.3, .8, .05, M.PAPERG, { t: 1 }); m.lamps.push({ p: [0, top * .3, 1.4], I: 1.6, r: .3 }, { p: [0, top * .3, -.8], I: 1.4, r: .3 }); });
  // 다리(복도교)
  for (const xl of [0, 1]) mk(xl ? 'X1' : 'X', 1, m => { m.box(0, 0, 0, 3.6, .1, 2.2, M.WOODL, { lo: 1, g: 2, tint: .8 }); for (let i = 0; i < 16; i++) m.box(-1.69 + i * .225, 0, 0, .217, .08, 2.2, M.WOODL, { hi: 0, tint: .7 + .3 * R() }); for (const s of [-1, 1]) { m.box(0, -.22, s * .85, 3.6, .34, .2, M.WOOD, { tint: 1.1 }); for (let i = 0; i < 3; i++) m.box(-1.2 + i * 1.2, .46, s * 1.02, .1, .95, .1, M.WOOD, { hi: 2, tint: 1.3 }); m.box(0, .94, s * 1.02, 3.6, .09, .13, M.WOOD, { tint: 1.4 }).box(0, .55, s * 1.02, 3.6, .05, .05, M.WOOD, { hi: 1, tint: 1.3 }).box(0, .22, s * 1.02, 3.6, .05, .05, M.WOOD, { hi: 1, tint: 1.3 }); } for (const x of [-1.2, 1.2]) m.box(x, -.3, 0, .16, .2, 2.5, M.WOOD, { hi: 2 }); if (xl) m.box(0, 1.35, 1.02, .07, .8, .07, M.WOOD, { hi: 1 }).box(0, 1.86, 1.02, .24, .3, .24, M.LAMP, { occ: false }).box(0, 2.04, 1.02, .4, .05, .4, M.WOOD, { hi: 1 }); if (xl) m.lamps.push({ p: [0, 1.5, .6], I: 2, r: .12 }); });
  mk('Y', 1, m => { // 허공 계단: 원점에서 +x, +y
    const n = 14, rise = 3.6 / n, run = 4.5 / n, a = Math.atan2(3.6, 4.5), len = Math.hypot(3.6, 4.5); for (let i = 0; i < n; i++) { m.box((i + .5) * run, (i + 1) * rise - .03, 0, run + .05, .06, 1.9, M.WOODL, { hi: 2, g: 2, tint: .8 }); m.box(i * run + .02, (i + .5) * rise, 0, .03, rise, 1.85, M.WOOD, { hi: 1, g: 2 }); }
    m.box(2.25, 1.72, 0, len, .1, 1.8, M.WOOD, { rz: a, lo: 2, occ: false }); for (const s of [-1, 1]) { m.box(2.25, 1.72, s * .97, len + .1, .34, .08, M.WOOD, { rz: a, occ: false, tint: 1.2 }); m.box(2.25, 2.85, s * .97, len, .08, .1, M.WOOD, { rz: a, occ: false, tint: 1.4 }); m.box(2.25, 2.4, s * .97, len, .045, .045, M.WOOD, { rz: a, hi: 1, occ: false }); for (let i = 0; i < 5; i++) m.box(.3 + i * .98, .3 * .8 + i * .98 * .8 + .62, s * .97, .08, 1, .08, M.WOOD, { hi: 2, occ: false }); }
    m.lamps.push({ p: [2, 3.6, 0], I: 3, r: .4 }); });
  mk('W', 1, m => { m.box(0, -.06, 0, 2.6, .14, 2.6, M.WOODL, { t: 1, tint: .8 }); for (const s of [-1, 1]) { m.box(0, -.2, s * 1.1, 2.6, .2, .16, M.WOOD, { hi: 2 }); m.box(s * 1.1, .5, 1.1, .1, 1, .1, M.WOOD, { hi: 2 }); } m.box(0, .95, 1.1, 2.6, .08, .1, M.WOOD, { hi: 2 }); m.box(1.1, 1.3, -1.1, .08, 2.4, .08, M.WOOD, { hi: 2 }); m.box(1.1, 2.3, -1.1, .26, .36, .26, M.LAMP, { occ: false }).box(1.1, 2.52, -1.1, .46, .05, .46, M.WOOD, { hi: 1 }); m.lamps.push({ p: [.9, 2.2, -.9], I: 3, r: .12 }); });
  // 주인공 방
  mk('H', 3, m => { m.nov = 1; shell(m, 10.8, D + 1.8, { noVer: 1 }); const D2 = D + 1.8, z2 = -D2 + .1; for (const s of [-1, 1]) { shoji(m, s * 4.3, -.05, 1.8, 2.42, .18); shoji(m, s * 2.65, -.12, 1.75, 2.42, .18); m.box(s * 1.85, H / 2, -.075, .16, H, .16, M.WOOD, { tint: 1.2 }); } andon(m, -2.7, .24, -1.6, .9, 2.6); andon(m, 2.9, .24, -2.5, .9, 2.6); m.box(0, .19, -.09, 10.8, .06, .2, M.WOODL, {}); table(m, -3.7, -3.2); zabu(m, -3.6, -2.4); tansu(m, 4.6, -1.2, .9, 1.3); });
  mk('Hd', 1, m => { shoji(m, 0, 0, 1.86, 2.42, .2, { kick: .5 }); m.lamps.push({ p: [0, 1.4, -2.6], I: 4, r: .3 }, { p: [.5, 2, 5], I: 15, r: 1 }); m.aoK = .12; m.lamps.push({ p: [0, 9, -3], I: 0, r: .1 }); for (const s of [-1, 1]) m.cylinder(s * .9, 1.1, -.02, .022, .022, .012, 14, M.LACQ, { axis: 'z', hi: 0, cap: 1 }); });
  mk('Hv', 1, m => { const w = 5.4, d = 2.6; for (let i = 0; i < 14; i++) m.box(0, .08, d * (i + .5) / 14, w, .1, d / 14 - .02, M.WOODL, { tint: .45 + .3 * R(), t: 1 }); m.box(0, -.05, d - .06, w, .2, .12, M.WOOD).box(0, -.05, .1, w, .2, .12, M.WOOD); for (let i = 0; i < 6; i++) m.box(-w / 2 + .4 + i * .92, -.1, d / 2, .13, .18, d, M.WOOD); m.lamps.push({ p: [0, 1.6, -1.6], I: 5, r: .4 }); });
  mk('N', 1, m => { // 악사의 공중 무대: 다다미 한 칸, 등 뒤의 밝은 창호지, 위로 끝없이 이어진 줄
    m.box(0, .02, 0, 3.3, .12, 3.0, M.TATAMI, { t: 1 }).box(0, -.16, 0, 3.6, .24, 3.3, M.WOOD, { t: 1 }); for (const z of [-1.6, 1.6]) m.box(0, .03, z, 3.72, .16, .16, M.LACQ, { hi: 2 }); for (const x of [-1.76, 1.76]) m.box(x, .03, 0, .16, .16, 3.3, M.LACQ, { hi: 2 });
    for (const x of [-.85, .85]) shoji(m, x, -1.32, 1.7, 2.24, .1); for (const x of [-1.76, 1.76]) m.box(x, 1.2, -1.34, .13, 2.5, .13, M.WOOD); m.box(0, 2.42, -1.34, 3.9, .15, .15, M.WOOD, { tint: 1.1 });
    for (const x of [-1.72, 1.72]) for (const z of [-1.5, 1.5]) m.box(x, 14, z, .035, 28, .035, M.CLOTH, { occ: false, hi: 3 });
    for (const s of [-1, 1]) { m.box(s * 1.42, .42, .95, .24, .5, .24, M.LAMP, { occ: false }); for (const y of [.12, .70]) m.box(s * 1.42, y, .95, .30, .05, .30, M.WOOD, { hi: 2, occ: false }); m.lamps.push({ p: [s * 1.42, .5, .95], I: .9, r: .12 }); }
    m.lamps.push({ p: [0, 1.2, -2.3], I: 2.7, r: .4 }); });
  mk('Z', 1, m => { // 등불 든 사람
    m.cylinder(0, .45, 0, .24, .17, .9, 12, M.ROBE, { hi: 3 }).cylinder(0, 1.12, 0, .17, .2, .46, 12, M.ROBE, { hi: 3 }).cylinder(0, 1.4, 0, .2, .07, .12, 12, M.ROBE, { hi: 3 }).cylinder(0, .92, 0, .185, .185, .1, 12, M.LACQ, { hi: 3 });
    m.cylinder(0, 1.53, 0, .075, .1, .2, 10, M.CEIL, { hi: 3 }).cylinder(0, 1.67, 0, .3, .01, .17, 16, M.WOODL, { hi: 3, cap: 1 }); m.cylinder(.18, 1.16, .2, .06, .05, .5, 8, M.ROBE, { hi: 3, axis: 'z' }).box(.18, 1.2, .62, .02, .02, .6, M.WOOD, { hi: 3 }).cylinder(.18, .93, .88, .12, .12, .3, 12, M.LAMP, { hi: 3, cap: 1 }); m.lamps.push({ p: [.18, .95, .88], I: 1.6, r: .1 }); m.mode = 'person'; });
  return L;
}
