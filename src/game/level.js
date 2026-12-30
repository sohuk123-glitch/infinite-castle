// 무대 설계: 글자 한 칸 = 3.6m. 줄은 위층부터, 맨 아래 줄이 0층
//  = 마루  P 등불 기둥  A 바닥 등불  S 다다미와 뒤쪽 난간  W 다다미와 창호 벽
import { U } from '../geo.js';
export { U };
export const ZP = -8.5 * U, TH = .36, HT = 1.7; // 싸움이 벌어지는 면의 z, 마루 두께, 사람 키

const w = (...e) => ({ e }), flip = (...e) => ({ e, flip: 1 });
export const STAGES = [
  { name: '첫째 층', sub: '만등회랑', c0: -26, base: 0,
    rows: ['                     =========',
           '        =P=                   ',
           'WAS=P=SS   =SASPS==  ASWSPSWSA'],
    start: 1.2, roam: [['blade', 5.6], ['blade', 7.4], ['spear', 9.6, 1]],
    arenas: [{ a: 11, b: 19, waves: [w('blade', 'blade', 'blade'), w('blade', 'spear', 'lamp'), w('spear', 'spear', 'blade', 'lamp')] },
             { a: 21, b: 30, ceil: 2, waves: [w('blade', 'spear', 'blade', 'blade'), flip('blade', 'spear', 'lamp', 'lamp'), flip('heavy', 'blade', 'spear', 'lamp'), w('ogre')] }] },
  { name: '둘째 층', sub: '역천밀실', c0: -2, base: -42 * U,
    rows: ['        ========  ==========',
           '   =P=                      ',
           'WAS   =PSAWSPWAS  SAWSPSPWSA'],
    start: 1.2, roam: [['lamp', 4.4, 1], ['shade', 7.2]],
    arenas: [{ a: 8, b: 16, ceil: 2, waves: [w('shade', 'shade', 'blade'), flip('spear', 'spear', 'blade', 'lamp'), flip('shade', 'shade', 'shade', 'lamp')] },
             { a: 18, b: 28, ceil: 2, waves: [w('heavy', 'spear', 'lamp', 'lamp'), flip('shade', 'shade', 'shade', 'spear'), flip('heavy', 'heavy', 'shade', 'lamp'), w('twin')] }] },
  { name: '가장 깊은 층', sub: '성주어전', c0: 15, base: -84 * U,
    rows: ['==============',
           '     ====     ',
           ' ===      === ',
           'WSASPSWWSPSASW'],
    start: 3, roam: [],
    arenas: [{ a: 0, b: 14, ceil: 3, boss: 1, waves: [w('boss')] }] },
];
for (const s of STAGES) {
  const n = s.rows.length; s.slabs = [];
  s.rows.forEach((row, i) => { const f = n - 1 - i, y = s.base + f * U; for (let c = 0; c < row.length;) { if (row[c] === ' ') { c++; continue; } let d = c; while (d < row.length && row[d] !== ' ') d++; s.slabs.push({ x0: (s.c0 + c) * U, x1: (s.c0 + d) * U, y, b: y - TH, f, solid: f === 0 || s.arenas.some(a => a.ceil === f) }); c = d; } });
  for (const a of s.arenas) { a.x0 = (s.c0 + a.a) * U; a.x1 = (s.c0 + a.b) * U; a.h = a.ceil ? a.ceil * U - TH : 0; }
  s.x0 = s.c0 * U; s.x1 = (s.c0 + s.rows[0].length) * U; s.sx = (s.c0 + s.start) * U; s.end = s.arenas.at(-1);
}
export const FALLS = [0, 1].map(i => ({ x0: (STAGES[i].end.x0 + STAGES[i].end.x1) / 2, x1: STAGES[i + 1].sx, y0: STAGES[i].base, y1: STAGES[i + 1].base, d: 3.4 }));
STAGES[1].sx = 0; FALLS[0].x1 = 0; STAGES[2].sx = FALLS[1].x1 = (15 + 3.4) * U;

// ---------- 성에 끼워 넣기 ----------
export const layout = {
  carve(fill) {
    // 허공(1)은 성이 들여다보이는 깊이, 예약(3)은 싸움과 카메라가 지나는 자리
    fill(-29, 8, -9, 9, -44, 0, 1); fill(-28, 7, -5, 6, -13, 0, 3);
    fill(-6, 7, -42, 0, -30, 0, 1); fill(-5, 6, -42, 0, -13, 0, 3);
    fill(-6, 31, -52, -32, -44, 0, 1); fill(-5, 30, -46, -36, -13, 0, 3);
    fill(12, 31, -84, -42, -30, 0, 1); fill(16, 28, -84, -42, -13, 0, 3);
    fill(9, 33, -96, -73, -48, 0, 1); fill(10, 32, -89, -77, -13, 0, 3);
  },
  movers(mover, { UPR, INV, SIDE }) {
    const m = (c, d, r, axis) => mover(c, d, r, { axis, k: [] });
    m([-21, 1, -19], [5, 4, 4], UPR[0], 2); m([-11, -3, -18.5], [6, 4, 4], UPR[1], 0); m([-13, 5.5, -26], [6, 5, 6], INV[0], 1); m([-1, 5.5, -19], [6, 4, 4], UPR[2], 2); m([1, -5, -24], [7, 5, 6], SIDE[2], 2); m([-24, -4, -30], [6, 6, 6], UPR[3], 0); m([-5, 1, -34], [9, 6, 8], UPR[0], 2);
    m([-1.5, -18, -19], [5, 5, 4], SIDE[1], 1); m([3, -29, -20], [6, 5, 5], INV[2], 0);
    m([2.5, -38, -19], [6, 4, 4], UPR[0], 2); m([12, -45, -19], [6, 4, 5], INV[1], 0); m([13, -37.5, -26], [7, 5, 6], UPR[2], 1); m([23, -38, -19.5], [6, 5, 5], SIDE[3], 2); m([24, -47, -27], [7, 6, 6], UPR[1], 2); m([6, -42, -34], [8, 6, 8], UPR[3], 0);
    m([20, -60, -19], [6, 5, 5], UPR[0], 0); m([24, -70, -21], [5, 5, 6], SIDE[4], 1);
    m([15, -79, -19], [6, 5, 4], UPR[1], 2); m([27, -80, -19.5], [6, 5, 5], INV[0], 0); m([21.5, -88, -22], [8, 5, 6], UPR[2], 2); m([14, -87, -30], [6, 6, 6], SIDE[0], 0); m([26, -88, -33], [7, 6, 6], UPR[0], 1);
  },
  extra(add, groups) {
    const I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    STAGES.forEach((s, k) => {
      s.rows.forEach((row, i) => { const f = s.rows.length - 1 - i, y = s.base + f * U; [...row].forEach((ch, c) => { if (ch === ' ') return;
        // 스테이지 끝 바닥은 갈라져 열린다
        const x = (s.c0 + c + .5) * U, e = s.end, split = f === 0 && k < 2 && c >= e.a, o = { pw: 1 };
        if (split) { let g = groups.findIndex(q => q.split === k && q.side === (x > FALLS[k].x0 ? 1 : -1)); if (g < 0) { g = groups.length; groups.push({ split: k, side: x > FALLS[k].x0 ? 1 : -1, v: 0 }); } o.g = g; }
        add('g' + (ch === '=' ? 'E' : ch), ...I, [x, y, ZP], o); }); });
      s.arenas.forEach((a, j) => { for (const sd of [-1, 1]) { a.gate ??= []; a.gate.push(groups.length); groups.push({ gate: 1, v: a.boss ? 1 : 0 }); for (let r = 0; r < (a.ceil || 2); r++) add('gG', ...I, [sd < 0 ? a.x0 + .1 : a.x1 - .1, s.base + r * U, ZP], { g: groups.length - 1, pw: 1 }); } });
    });
  },
};
