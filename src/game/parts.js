// 게임 무대 부재. 뒤집혀도 디딜 수 있게 마루는 위아래가 모두 바닥이다
import { Mod, M, U, shoji, modules } from '../geo.js';
export function parts() {
  const L = modules(), mk = (n, f) => { const m = new Mod(n); m.w = 1; f(m); L[n] = m; };
  for (const k of ['H', 'Hd', 'Hv', 'N', 'Z']) delete L[k];
  const D = 3.6, T = .36;
  const slab = (m, tat) => {
    for (const s of [1, -1]) { const y = s > 0 ? -.045 : -T + .045; if (tat) { for (const x of [-.9, .9]) for (const z of [-.86, .86]) m.box(x, y, z, 1.78, .09, 1.7, M.TATAMI, { hi: 1, tint: .62 }); m.box(0, y, 0, U, .09, D - .1, M.TATAMI, { lo: 2, tint: .62 }); } else { for (let i = 0; i < 9; i++) m.box(0, y, -1.6 + i * .4, U, .09, .388, M.WOODL, { hi: 1, g: 0, tint: .42 + .2 * ((i * 37) % 7) / 7 }); m.box(0, y, 0, U, .09, D, M.WOODL, { lo: 2, g: 0, tint: .5 }); } }
    m.box(0, -T / 2, 0, U, T - .16, D - .3, M.WOOD, { t: 1 });
    for (const z of [-1, 1]) m.box(0, -T / 2, z * (D / 2 - .03), U, T + .02, .12, M.WOODL, { tint: z > 0 ? 1.15 : .7, g: 0 }); // 앞턱은 밝게: 디딜 곳이 한눈에 읽히도록
    m.box(-U / 2 + .06, -T / 2, D / 2 + .04, .14, T + .1, .1, M.LACQ, { hi: 2 });
    m.lamps.push({ p: [0, 2.2, .9], I: 1.5, r: .4 }, { p: [0, -2.6, .9], I: 1.5, r: .4 });
  };
  const rail = (m, z) => { for (const x of [-1.7, 0]) m.box(x, .42, z, .09, .84, .09, M.WOOD, { hi: 2, tint: 1.3 }); m.box(0, .84, z, U, .08, .11, M.WOOD, { tint: 1.4 }).box(0, .5, z, U, .05, .05, M.WOOD, { hi: 1, tint: 1.3 }).box(0, .2, z, U, .05, .05, M.WOOD, { hi: 1, tint: 1.3 }); };
  mk('gE', m => slab(m)); mk('gS', m => { slab(m, 1); rail(m, -1.72); });
  mk('gA', m => { slab(m); rail(m, -1.72); const y = 0, z = -1.3; m.box(0, y + .5, z, .3, .62, .3, M.LAMP, { occ: false }); for (const h of [.15, .84]) m.box(0, y + h, z, .4, .05, .4, M.LACQ, { hi: 2, occ: false }); for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(a * .17, y + .48, z + b * .17, .03, .9, .03, M.LACQ, { hi: 1, occ: false }); m.lamps.push({ p: [0, .55, z + .1], I: 2.4, r: .16 }); });
  mk('gP', m => { slab(m); m.box(0, U / 2 - .1, -1.7, .2, U - .2, .2, M.WOOD, { tint: 1.2 }).box(0, 2.75, -1.35, .1, .1, .9, M.WOOD, { hi: 2, tint: 1.3 }); m.box(0, 2.3, -1.0, .34, .5, .34, M.LAMP, { occ: false }); for (const h of [2.02, 2.58]) m.box(0, h, -1.0, .42, .05, .42, M.LACQ, { hi: 2, occ: false }); m.lamps.push({ p: [0, 2.3, -1.0], I: 3, r: .16 }); });
  mk('gW', m => { slab(m, 1); for (const x of [-.88, .88]) shoji(m, x, -1.7, 1.74, 2.5, 0); m.box(0, 2.56, -1.7, U, .13, .16, M.WOOD, { tint: 1.2 }); for (const x of [-1.74]) m.box(x, U / 2 - .15, -1.7, .15, U - .36, .17, M.WOOD, { tint: 1.1 }); m.lamps.push({ p: [0, 1.4, -2.9], I: 1.3, r: .4 }); });
  mk('gG', m => { // 싸움터를 막는 미닫이(옆에서 보면 얇은 벽)
    m.box(0, 1.62, 0, .1, 3.24, 3.5, M.WOOD, { t: 1, tint: 1.2 }); m.box(0, 1.62, 1.72, .22, 3.24, .16, M.LACQ).box(0, 1.62, 1.82, .1, 3.0, .06, M.GOLD, { hi: 2 }); for (const y of [.12, 1.62, 3.12]) m.box(0, y, 0, .18, .12, 3.5, M.LACQ, { hi: 2 });
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) m.box(s * .07, 1.62, -1.4 + i * .7, .04, 3.1, .05, M.WOODL, { hi: 1, occ: false }); m.lamps.push({ p: [-1.6, 1.8, .8], I: 4, r: .3 }, { p: [1.6, 1.8, .8], I: 4, r: .3 }); });
  return L;
}
