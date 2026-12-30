// 봇이 화면 없이 게임을 처음부터 끝까지 해 본다: node 로 묶어 실행, 인자는 반응 솜씨(0~1)
import { Sim, FOE } from '../src/game/sim.js';
import { STAGES } from '../src/game/level.js';
const skill = +process.argv[2] || .8, res = [];
for (let s = 1; s <= 12; s++) { const G = new Sim(s * 991, +(process.argv[3] ?? 1)), dt = 1 / 120; let rt = 0, log = [], stuck = 0, lx = 0, rnd = () => G.rnd();
  let dec = null; while (G.mode !== 'end' && rt < 1500) { rt += dt; const p = G.p, inp = { x: 0 }; if (G.over) { log.push('사망 ' + (G.si + 1) + '-' + (G.ai + 1) + (G.lock ? '#' + (G.lock.w + 1) : '')); const a = Math.min(G.ai, G.S.arenas.length - 1); G.load(G.si, a); if (log.length > 40) break; continue; }
    const f = G.near(14)[0], sg = G.key || 1, live = G.foes.filter(e => e.st !== 'dead' && e.st !== 'gone').sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x)), t = live.find(e => Math.abs(e.x - p.x) < 14);
    if (G.mode === 'play') { const th = live.find(e => (e.st === 'wind' && e.t > (FOE[e.k].wind - .1) || e.st === 'dive') && Math.abs(e.x - p.x) < 6) || G.waves.find(w => (p.x - w.x) * w.d > 0 && Math.abs(p.x - w.x) < 2.2) || G.lines.find(l => l.d - l.t > 0 && l.d - l.t < .14 && Math.abs(l.y - p.y) < 2.2) || G.cols.find(c => c.d - c.t > 0 && c.d - c.t < .12 && Math.abs(c.x - p.x) < 1.2) || G.shots.find(q => !q.own && Math.hypot(q.x - p.x, q.y - p.y) < 2.5);
      if (th) { if (dec !== th) { dec = th; if (rnd() < skill) { if (th.life !== undefined && th.G || th.dir && (th.y - p.y) * G.G < 1) inp.jump = 1; else if (rnd() < .3) inp.atk = 1; else inp.dash = 1; } } }
      if (t) { const dx = t.x - p.x; if (Math.abs(dx) > 1.9) inp.x = Math.sign(dx) * (G.G); else if (rnd() < dt * 8) { inp.atk = 1; if (rnd() < .15) inp.down = 1; } if (Math.sign(dx) !== p.f && Math.abs(dx) < 2) inp.x = Math.sign(dx) * G.G; if ((t.y - p.y) * G.G > 2 && p.g && rnd() < dt * 3) inp.jump = 1; if (p.sp >= 100 && rnd() < dt * 3 && !G.sh.some(q => q.k === 'r')) inp.r = 1; if (G.cds.q <= 0 && Math.abs(dx) < 9 && rnd() < dt * 2) inp.q = 1; if (G.cds.e <= 0 && Math.abs(dx) < 2.6 && rnd() < dt * 3) inp.e = 1; if ((G.cds.w <= 0 && !G.sh.length && rnd() < dt * 1.2) || (G.sh.some(q => !q.used) && rnd() < dt * .5)) inp.w = 1; }
      else inp.x = G.lock ? 0 : 1;
      if (!t || !G.lock) { const g = p.g; if (g && p.x > g.x1 - .6 && p.vx > 0) inp.jump = 1; if (!g && p.jumps === 1 && p.vy < -1) inp.jump = 1; }
    }
    G.tick(dt, inp); for (const e of G.ev) { if (e.k === 'stage' && !e.ai) log.push('층' + (e.si + 1) + '@' + rt.toFixed(0)); } G.ev.length = 0; for (const e of [p, ...G.foes]) if (![e.x, e.y, e.vx, e.vy].every(Number.isFinite)) throw Error('NaN ' + e.k);
    if (Math.abs(p.x - lx) > .5) { lx = p.x; stuck = 0; } else if ((stuck += dt) > 40) { log.push('멈춤 x' + p.x.toFixed(1) + ' y' + (p.y - G.S.base).toFixed(1) + ' foes ' + G.foes.map(e => e.k + e.st + (e.x - p.x).toFixed(0) + '/' + (e.y - p.y).toFixed(1)) + ' next' + G.next + ' G' + G.G); break; } }
  console.log(s, G.mode, rt.toFixed(0) + 's', JSON.stringify(G.stats, (k, v) => typeof v === 'number' ? Math.round(v) : v), log.join(' ')); }
