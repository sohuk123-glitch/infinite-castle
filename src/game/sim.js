// 게임 규칙. 화면·소리를 모른 채 사건(ev)만 남긴다. 덕분에 브라우저 없이도 끝까지 돌려 볼 수 있다
import { STAGES, FALLS, HT, U } from './level.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sgn = x => x < 0 ? -1 : 1;
export const PMAX = 6;
const GR = 36, RUN = 8.6;
// 적: 체력, 사거리, 예비 동작(이때 피하거나 받아친다), 걸음
export const FOE = {
  blade: { hp: 7, r: 2.3, wind: .44, act: .14, rec: .6, v: 4.8, cd: .7, h: 1.7 },
  spear: { hp: 7, r: 3.9, wind: .50, act: .16, rec: .8, v: 4.2, cd: .8, h: 1.7 },
  lamp: { hp: 5, r: 9, wind: .6, act: .1, rec: .75, v: 3.2, cd: 1.2, h: 1.7 },
  shade: { hp: 7, r: 6, wind: .36, act: .26, rec: .55, v: 6.8, cd: .8, h: 1.65, sh: 1 },
  heavy: { hp: 28, r: 2.9, wind: .72, act: .16, rec: 1.1, v: 2.8, cd: .9, h: 2.2, armor: 1, hv: 1 },
  ogre: { hp: 125, r: 5, wind: .66, act: .16, rec: .95, v: 3.4, cd: .8, h: 2.6, armor: 1, hv: 1, big: '철퇴귀장' }, // 첫째 층의 대장: 양쪽 충격파와 돌진
  twin: { hp: 105, r: 7, wind: .42, act: .26, rec: .9, v: 6.6, cd: .7, h: 1.85, armor: 1, sh: 1, big: '쌍월검귀' }, // 둘째 층의 대장: 등 뒤로 사라졌다가 세 번 가른다
  boss: { big: '천수성주', hp: 330, r: 9, wind: .6, act: .25, rec: .5, v: 3.8, cd: .5, h: 2.6, armor: 1 },
};
// 닌자의 기술: d 길이, a 칼날이 닿는 때, r 거리, n 세기, push 밀기, go 앞으로 내딛기
const A = (d, a0, a1, r, n, push, go = 7.5, o = {}) => ({ d, a: [a0, a1], r, n, push, go, ...o });
export const ATK = [
  A(.24, .04, .14, 2.5, 1, 4), A(.25, .04, .15, 2.6, 1, 4), A(.29, .05, .20, 2.7, 1, 4, 6, { both: 1 }), A(.27, .06, .16, 3.3, 1, 5, 14), A(.50, .13, .27, 3.4, 3, 13, 11), // 지상 5단
  A(.24, .04, .15, 2.6, 1, 1.5, 4), A(.24, .04, .15, 2.6, 1, 1.5, 4), A(.40, .10, .24, 2.8, 2, 3, 3, { spike: 1 }), // 공중 3단: 끝은 내리꽂기
  A(.34, .05, .20, 2.6, 1, 1, 5, { up: 1 }), A(.26, .0, .17, 2.6, 2, 6, 27), A(.30, 9, 9, 0, 0, 0, 0), // 올려베기, 질주 베기, 그림자 회오리
];
export const RANKS = ['', '예기충천', '파죽지세', '신출귀몰', '천하무쌍'], RANKP = [0, 14, 34, 62, 100];
// 난이도: 적 체력, 공격 간격, 예비 동작, 방을 비웠을 때 회복, 한꺼번에 덤비는 수
export const LV = [{ n: '유유자적', d: '쉬움', hp: .7, cd: 1.5, wd: 1.25, heal: 3, tok: 0 }, { n: '용맹정진', d: '보통', hp: 1, cd: 1, wd: 1, heal: 2, tok: 0 }, { n: '수라지옥', d: '어려움', hp: 1.3, cd: .6, wd: .88, heal: 1, tok: 1 }];
// 그림자 기술의 되돌이 시간(초). R 은 기력 100
export const CD = { q: 2.6, w: 8, e: 2.4 }, DOOM = 3;

export class Sim {
  constructor(seed = 1, lv = 1) { this.seed = seed; this.lv = lv; this.D = LV[lv]; this.ev = []; this.stats = { time: 0, hits: 0, deaths: 0, kills: 0, parry: 0, combo: 0 }; this.id = 0; this.load(0, 0); }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  emit(k, d = {}) { this.ev.push({ k, ...d }); }
  load(si, ai) {
    const S = this.S = STAGES[si]; this.si = si; this.ai = ai; this.G = 1; this.mode = 'play'; this.t = 0; this.foes = []; this.shots = []; this.waves = []; this.pick = []; this.stop = 0; this.slow = 0; this.flip = null; this.fall = null; this.lock = null; this.combo = 0; this.comboT = 0; this.key = 1; this.boss = null; this.next = null; this.over = 0; this.clapT = 0; this.lines = []; this.cols = []; this.style = 0; this.rank = 0; this.moves = []; this.sh = []; this.cds = { q: 0, w: 0, e: 0 };
    const x = ai > 0 ? S.arenas[ai].x0 + 1.4 : S.sx; this.p = { x, y: S.base, vx: 0, vy: 0, f: 1, st: 'free', t: 0, hp: PMAX, inv: 0, sp: this.p && ai ? this.p.sp : 0, n: 0, jumps: 0, air: 0, g: null, cd: 0, safe: x, buf: null, bt: 0, hitIds: new Set(), spin: 0, h: HT, player: 1, airN: 0 };
    if (!ai) for (const [k, c, f = 0] of S.roam) this.spawn(k, (S.c0 + c + .5) * U, { f });
    this.emit('stage', { si, ai });
  }
  spawn(k, x, o = {}) { const F = FOE[k], y = this.S.base + (o.f || 0) * U; const e = { id: ++this.id, k, x, y: this.G > 0 ? y : y + this.lock.h, vx: 0, vy: 0, f: sgn(this.p.x - x), st: 'spawn', t: 0, hp: Math.round(F.hp * this.D.hp), max: Math.round(F.hp * this.D.hp), h: F.h, cd: .4 + this.rnd() * F.cd * this.D.cd, tn: 0, k2: 0, g: null, n: 0, roam: !this.lock, seed: this.rnd(), stun: 0 }; this.foes.push(e); this.emit('spawn', { e }); if (k === 'boss') { this.boss = e; e.cd = 1.2; e.turn = 0; e.sum = 0; e.poise = 0; if (this.seen) { e.hp = Math.ceil(e.max * .56); e.sum = 1; } } return e; }
  get big() { return this.foes.find(e => FOE[e.k].big && e.hp > 0) || null; }
  up(e, h) { return e.y + this.G * h; }
  // ---------- 한 걸음 ----------
  step(dt, inp) {
    if (this.mode === 'end') return; const p = this.p;
    if (inp.jump) this.want('jump'); if (inp.atk) this.want('atk'); if (inp.dash) this.want('dash'); for (const k of ['q', 'w', 'e', 'r']) if (inp[k]) this.want(k);
    if (this.stop > 0) { this.stop -= dt; return; }
    if (this.slow > 0) { this.slow -= dt; dt *= .32; }
    this.t += dt; if (this.mode === 'play') this.stats.time += dt;
    if (p.bt > 0 && (p.bt -= dt) <= 0) p.buf = null;
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0; if (p.st !== 'sp') this.style = Math.max(0, this.style - dt * (this.comboT > 0 ? 2.5 : 16)); { let k = 0; while (k < 4 && this.style >= RANKP[k + 1]) k++; if (k > this.rank) this.emit('rank', { n: k }); this.rank = k < this.rank && this.style > RANKP[this.rank] - 6 ? this.rank : k; }
    if (!inp.x) this.key = this.G; // 뒤집힌 뒤에도 누르고 있던 방향은 손을 뗄 때까지 유지
    const ix = this.boss?.st === 'spawn' ? 0 : inp.x * this.key;
    if (this.mode === 'fall') return this.falling(dt, inp.x);
    if (this.flip && (this.flip.t += dt) > this.flip.d) this.flip = null;
    if (this.clapT > 0 && (this.clapT -= dt) <= 0) this.turn();
    for (const k in this.cds) if (this.cds[k] > 0) this.cds[k] -= dt;
    if (p.st === 'sp') { this.shadow(dt); return; } // 필살기 동안 세상이 멈춘다
    this.player(dt, ix, inp); for (const e of this.foes) this.foe(e, dt); this.shades(dt); this.hazard(dt); this.foes = this.foes.filter(e => !(e.st === 'dead' && e.t > .5));
    this.fly(dt); this.quake(dt); this.items(dt); this.flow(dt);
  }
  want(k) { this.p.buf = k; this.p.bt = .16; }
  take(k) { if (this.p.buf === k) { this.p.buf = null; return 1; } return 0; }
  // 마루에 서기: 한 방향 발판. 중력 쪽으로 지나칠 때만 걸린다
  move(e, dt, half = .3) {
    const G = this.G, y0 = e.y; e.x += e.vx * dt; if (!e.fly) e.vy -= GR * dt * (e.grav ?? 1); e.vy = Math.max(e.vy, -30); let y = y0 + e.vy * G * dt; const was = e.g; e.g = null; if (e.drop > 0) e.drop -= dt;
    for (const s of this.S.slabs) {
      if (e.x < s.x0 - half || e.x > s.x1 + half) { if (!(s.solid && s.f && e.x > s.x0 - 3 * U && e.x < s.x1 + 3 * U)) continue; else { const c = G > 0 ? s.b : s.y; if (e.vy > 0 && (y0 + G * e.h - c) * G <= .01 && (y + G * e.h - c) * G > 0) { y = c - G * e.h; e.vy = 0; } continue; } }
      const top = G > 0 ? s.y : s.b, bot = G > 0 ? s.b : s.y;
      if (e.vy <= 0 && (y0 - top) * G >= -.02 && (y - top) * G <= 0 && !(e.drop > 0 && !s.solid)) { y = top; if (!was && e.vy < -6) this.emit('land', { e, v: -e.vy }); e.vy = 0; e.g = s; }
      else if (s.solid && e.vy > 0 && (y0 + G * e.h - bot) * G <= .01 && (y + G * e.h - bot) * G > 0) { y = bot - G * e.h; e.vy = 0; }
    }
    if (this.lock?.h && !e.roam && e.st !== 'dead') { const h = this.lock.h, b = this.S.base, lo = G > 0 ? b : b + e.h, hi = G > 0 ? b + h - e.h : b + h; if (y < lo - .4 || y > hi + .4) { y = clamp(y, lo, hi); e.vy = Math.min(0, e.vy); } } // 천장과 바닥 밖으로는 나가지 못한다
    e.y = y; const L = this.lock; if (L && !e.roam) e.x = clamp(e.x, L.x0 + .7, L.x1 - .7); else e.x = clamp(e.x, this.S.x0 + .6, this.S.x1 - .6);
  }
  // ---------- 닌자 ----------
  player(dt, ix, inp) {
    const p = this.p, S = this.S; p.t += dt; if (p.inv > 0) p.inv -= dt; if (p.cd > 0) p.cd -= dt;
    if (p.st === 'dead') { p.vx *= Math.exp(-dt * 5); this.move(p, dt); if (p.t > 1.5 && !this.over) { this.over = 1; this.emit('over'); } return; }
    if (this.flip && this.flip.t < .62) { p.vx *= Math.exp(-dt * 3); p.st = 'free'; this.move(p, dt); return; }
    p.air = p.g ? 0 : p.air + dt; if (p.g) { p.jumps = 0; p.airN = 0; if (p.x > p.g.x0 + .5 && p.x < p.g.x1 - .5) { p.safe = p.x; p.sg = p.g; } }
    const free = p.st === 'free', A = p.st === 'atk' ? ATK[p.n] : null;
    // 이동
    const acc = p.g ? 90 : 52; if (free) { p.vx += clamp(ix * RUN - p.vx, -acc * dt, acc * dt); if (ix) p.f = sgn(ix); }
    // 취소 가능한 동작: 회피와 점프가 공격을 끊는다
    const can = free || (A && p.t > A.a[1] * .8);
    if (p.buf === 'dash' && (can || p.st === 'atk') && p.cd <= 0) { p.buf = null; p.st = 'dash'; p.t = 0; p.cd = .42; if (ix) p.f = sgn(ix); p.vx = p.f * 23; p.vy = 0; p.inv = Math.max(p.inv, .24); p.ev = 0; this.emit('dash', { e: p }); }
    if (p.buf === 'jump' && can) {
      if (inp.down && p.g && !p.g.solid) { p.buf = null; p.drop = .22; p.g = null; p.st = 'free'; }
      else if (p.g || p.air < .09) { p.buf = null; p.vy = 14.2; p.g = null; p.air = 1; p.jumps = 1; p.st = 'free'; this.emit('jump', { e: p }); }
      else if (p.jumps < 2) { p.buf = null; p.vy = 12.8; p.jumps = 2; p.st = 'free'; p.spin = 1; this.emit('jump2', { e: p }); }
    }
    if ('qwer'.includes(p.buf || '-') && (can || p.st === 'atk')) { const k = p.buf; p.buf = null; this.skill(k, ix); if (p.st === 'sp') return; }
    if (p.throwT > 0) p.throwT -= dt;
    if (p.buf === 'atk') {
      const chain = A && p.t > A.a[1] + .01, air = !p.g; let n = -1;
      if (p.st === 'dash') n = 9;
      else if (air && inp.down && can) { p.buf = null; p.st = 'plunge'; p.t = 0; p.vy = -4; p.hitIds.clear(); this.emit('plunge', { e: p }); }
      else if (inp.down && (free || chain)) n = 8;
      else if (air) { if ((free || chain) && p.airN < 6) n = A && p.n >= 5 && p.n < 7 ? p.n + 1 : A && p.n === 7 ? -1 : 5; }
      else if (free) n = 0; else if (chain && p.n < 4) n = p.n + 1; else if (chain && p.n === 9) n = 2; else if (p.n === 10 && p.t > .16) n = 3;
      if (n >= 0) { const a = ATK[n]; p.buf = null; if (ix && n !== 9) p.f = sgn(ix); p.n = n; p.st = 'atk'; p.t = 0; p.hitIds.clear(); const t = this.near(4.8, p.f)[0], gap = t ? Math.abs(t.x - p.x) : 9; p.vx = p.f * (n === 9 ? a.go : gap < 1.3 ? 0 : t ? Math.max(12, a.go) : a.go); if (air) { p.airN++; p.vy = Math.max(p.vy, 3.2); } if (n === 9) p.inv = Math.max(p.inv, .22); if (n === 8 && p.g) { p.vy = 13.2; p.g = null; p.air = 1; p.jumps = 1; } this.emit('slash', { e: p, n }); }
    }
    p.grav = 1;
    if (p.st === 'atk') { const a = ATK[p.n]; if (p.n !== 9 || p.t > .13) p.vx *= Math.exp(-dt * 9); if (!p.g && p.n !== 8) { p.grav = .35; p.vy = Math.max(p.vy, -4); } if (p.t > a.a[0] && p.t < a.a[1]) this.cut(a.both ? p.x : p.x + p.f * a.r / 2 - p.f * .3, a.both ? a.r * .85 : a.r / 2 + .3, a.n, a.push, p.n); if (p.t > a.d) p.st = 'free'; }
    if (p.st === 'dash') { p.vy = 0; if (p.t > .17) { p.st = 'free'; p.vx = p.f * RUN; } }
    if (p.st === 'plunge') { p.vx *= Math.exp(-dt * 6); if (p.t > .1) p.vy = -27; this.cut(p.x, 1.25, 2, 6, 20); if (p.g || p.t > 1.2) { p.st = 'free'; if (p.g) { this.emit('slam', { x: p.x, y: p.y, me: 1 }); this.stop = .04; for (const e of this.foes) if (e.st !== 'dead' && Math.abs(e.x - p.x) < 2.6 && Math.abs(e.y - p.y) < 1 && !p.hitIds.has(e.id)) this.hurt(e, 1, sgn(e.x - p.x) * 6); } } }
    if (p.st === 'hurt') { p.vx *= Math.exp(-dt * 4); if (p.t > .34) p.st = 'free'; }
    this.move(p, dt);
    if ((p.y - S.base) * this.G < -8 - (this.G < 0 ? 99 : 0)) { this.damage(1, 0, 1); if (p.st !== 'dead') { const g = p.sg; p.x = clamp(p.safe, g.x0 + 1, g.x1 - 1); p.y = g.y; p.vx = p.vy = 0; p.inv = 1.6; p.st = 'free'; this.emit('back', { e: p }); } }
  }
  // ---------- 그림자 기술 ----------
  swap(s) { const p = this.p, x = p.x, y = p.y, g = p.g, f = p.f; this.emit('blink', { x0: x, y0: this.up(p, .9), x1: s.x, y1: s.y + this.G * .9 }); p.x = s.x; p.y = s.y; p.g = null; p.air = .02; p.vx = 0; p.vy = 0; p.jumps = Math.min(p.jumps, 1); p.airN = 0; p.inv = Math.max(p.inv, .35); if (p.st === 'atk') p.st = 'free'; s.x = x; s.y = y; s.f = f; s.used = 1; const t = this.near(9)[0]; if (t) p.f = sgn(t.x - p.x); this.flair('swap', 6); void g; }
  skill(k, ix) {
    const p = this.p, G = this.G, sw = k === 'w' ? this.sh.find(s => s.k === 'w' && !s.used) : k === 'r' ? this.sh.find(s => s.k === 'r' && !s.used) : null; if (sw) return this.swap(sw);
    if (k === 'r' ? p.sp < 100 : this.cds[k] > 0) return this.emit('no', { q: k }); if (ix) p.f = sgn(ix); const all = [{ x: p.x, y: p.y, me: 1 }, ...this.sh];
    if (k === 'q') { // 회전 수리검: 나와 그림자가 같은 적을 노린다
      this.cds.q = CD.q; const t = this.near(13, p.f)[0] || this.foes.filter(e => e.st !== 'dead' && e.st !== 'gone' && (e.x - p.x) * p.f > .5 && Math.abs(e.x - p.x) < 13 && Math.abs(e.y - p.y) < 5).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      for (const o of all) { const y = o.y + G * 1.0, dx = t ? t.x - o.x : p.f * 9, dy = t ? this.up(t, t.h * .5) - y : 0, d = Math.hypot(dx, dy) || 1, f = sgn(dx); this.shots.push({ k: 'star', x: o.x + f * .5, y, vx: dx / d * 27, vy: dy / d * 27, own: 1, life: .55, n: o.me ? 3 : 2, ids: new Set(), sh: !o.me }); if (!o.me) { o.f = f; o.throwT = .24; } }
      p.throwT = .24; p.st = p.st === 'atk' ? 'free' : p.st; if (!p.g) p.vy = Math.max(p.vy, 3.5); this.emit('star', { n: all.length, x: p.x }); }
    if (k === 'w') { // 그림자 보내기: 다시 누르면 자리를 바꾼다
      this.cds.w = CD.w; const L = this.lock; let x = p.x + p.f * 6.5; x = L ? clamp(x, L.x0 + .8, L.x1 - .8) : clamp(x, this.S.x0 + 1, this.S.x1 - 1); this.sh.push({ k: 'w', x, y: p.y, x0: p.x, f: p.f, t: 0, life: 4.5, st: 'free', n: 0, seed: .4 }); this.emit('umbra', { x0: p.x, x1: x, y: this.up(p, .9) }); }
    if (k === 'e') { // 그림자 회오리: 둘레를 한 바퀴 벤다. 맞힌 만큼 그림자 보내기가 빨리 돌아온다
      this.cds.e = CD.e; p.st = 'atk'; p.n = 10; p.t = 0; p.hitIds.clear(); p.vx *= .4; if (!p.g) p.vy = Math.max(p.vy, 4); const c = new Map(); for (const o of all) { if (!o.me) { o.st = 'atk'; o.n = 10; o.t = 0; } for (const e of this.foes) if (e.st !== 'dead' && e.st !== 'gone' && Math.abs(e.x - o.x) < 2.9 && Math.abs(this.up(e, e.h / 2) - (o.y + G * .9)) < 2.1) c.set(e, (c.get(e) || 0) + 1); }
      for (const q of this.shots) if (!q.own && all.some(o => Math.hypot(q.x - o.x, q.y - o.y - G * .9) < 2.7)) q.life = 0; this.emit('whirl', { l: all.map(o => [o.x, o.y]) }); for (const [e, n] of c) { this.hurt(e, 1 + n, sgn(e.x - p.x) * 3, 23); e.cd = Math.max(e.cd, .6); this.cds.w -= 1; } }
    if (k === 'r') { const t = this.near(6)[0]; if (!t || (t.st === 'spawn' && t.k === 'boss')) return this.emit('no', { q: k }); p.sp = 0; p.st = 'sp'; p.t = 0; p.k = 0; p.tg = t; p.inv = 9; this.sh = this.sh.filter(s => s.k !== 'r'); this.sh.push({ k: 'r', x: p.x, y: p.y, x0: p.x, f: p.f, t: 0, life: 6, st: 'free', n: 0, seed: .8 }); this.emit('special', { e: p }); }
  }
  // 죽음의 표식: 멈춘 세상에서 세 그림자가 덮치고, 등 뒤에 내려선다
  shadow(dt) { const p = this.p, e = p.tg; p.t += dt; p.vx = p.vy = 0; while (p.k < 3 && p.t > .20 + p.k * .10) { const a = [-1, 1, 0][p.k], y = this.up(e, e.h * .5); this.emit('streak', { x0: e.x + (a || -p.f) * 6, y0: y + this.G * (a ? 1.2 : 4), x1: e.x - (a || -p.f) * 2, y1: y - this.G * (a ? .3 : 1), ex: e.x, ey: y, i: p.k }); p.k++; }
    if (p.t > .56) { const d = sgn(e.x - p.x) || p.f, L = this.lock; p.x = e.x + d * 1.4; if (L) p.x = clamp(p.x, L.x0 + .7, L.x1 - .7); p.y = e.y; p.g = null; p.air = .02; p.jumps = 0; p.airN = 0; p.f = sgn(e.x - p.x) || -d; p.st = 'free'; p.t = 0; p.inv = .7; p.cd = 0; this.cds.q = this.cds.e = 0; e.doom = { t: 0, dmg: 0 }; if (!FOE[e.k].armor) { e.st = 'hurt'; e.t = 0; e.fly = 0; } this.flair('doom', 10); this.stop = .06; this.emit('mark', { e }); } }
  burst(e) { const D = e.doom, n = Math.min(45, 10 + Math.ceil(D.dmg * .6)); e.doom = null; this.emit('pop', { e, x: e.x, y: this.up(e, e.h * .5), n }); this.comboT = 3; const near = this.foes.filter(q => q !== e && q.st !== 'dead' && q.st !== 'gone' && Math.abs(q.x - e.x) < 4 && Math.abs(q.y - e.y) < 3); if (e.st !== 'dead') this.hurt(e, n, sgn(e.x - this.p.x) * 8, 30); for (const q of near) this.hurt(q, Math.min(12, Math.ceil(n * .4)), sgn(q.x - e.x) * 8, 30); this.stop = .2; this.style = Math.min(120, this.style + 20); }
  shades(dt) {
    for (const s of this.sh) { s.t += dt; s.life -= dt; if (s.throwT > 0) s.throwT -= dt; if (s.st === 'atk' && s.t > ATK[10].d) s.st = 'free'; if (s.life <= 0) this.emit('fade', { x: s.x, y: s.y + this.G * .9 }); } this.sh = this.sh.filter(s => s.life > 0);
    for (const e of this.foes) if (e.doom) { const D = e.doom, b = Math.floor(D.t * 2); D.t += dt; if (Math.floor(D.t * 2) > b && D.t < DOOM) this.emit('tick', { k2: D.t / DOOM, x: e.x }); if (e.st === 'dead' || (D.t > DOOM && e.st !== 'gone')) this.burst(e); }
  }
  near(r, f) { const p = this.p; return this.foes.filter(e => e.st !== 'dead' && e.st !== 'gone' && Math.abs(e.x - p.x) < (f ? r : 11) && Math.abs(e.y - p.y) < (f ? 2 : 9) && (!f || (e.x - p.x) * f > -.4)).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x)).slice(0, 6); }
  cut(cx, hw, n, push, kind) { // 칼이 닿는 자리
    const p = this.p; for (const e of this.foes) {
      if (e.st === 'dead' || e.st === 'gone' || p.hitIds.has(e.id) || Math.abs(e.x - cx) > hw + .35 || (e.y - p.y) * this.G > 2.1 || (e.y - p.y) * this.G < -e.h - (kind === 20 ? .6 : -.2)) continue;
      p.hitIds.add(e.id);
      if (kind < 20 && this.striking(e) && (p.x - e.x) * e.f > -.3) { this.clash(e); continue; } this.hurt(e, n, push * p.f, kind);
      if (kind === 20 && !p.g) { p.vy = 13; p.st = 'free'; p.jumps = 1; p.airN = 0; }
    }
    for (const s of this.shots) if (!s.own && Math.abs(s.x - cx) < hw + .5 && Math.abs(s.y - this.up(p, .9)) < 1.6) { s.own = 1; const t = this.foes.filter(e => e.st !== 'dead' && e.st !== 'gone').sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0], tx = t ? t.x - s.x : p.f, ty = t ? this.up(t, t.h * .5) - s.y : 0, d = Math.hypot(tx, ty) || 1; s.vx = tx / d * 22; s.vy = ty / d * 22; s.life = 1.6; s.n = 3; this.stop = .06; this.gain(8); this.emit('clash', { x: s.x, y: s.y, sm: 1 }); }
  }
  striking(e) { return (e.st === 'wind' && e.mv !== 'shot' && FOE[e.k].wind * this.D.wd * (e.k === 'boss' ? .8 : 1) - e.t < .13) || (e.st === 'act' && e.mv !== 'shot' && e.t < .1); }
  clash(e) { const p = this.p; p.inv = Math.max(p.inv, .5); this.stats.parry++; this.stop = .14; this.slow = .35; this.gain(22); this.flair('parry', 12); p.vx = -p.f * 5; if (e.k === 'boss') { e.vx = -e.f * 4; e.poise += 26; this.combo++; this.comboT = 3; this.emit('clash', { x: (p.x + e.x) / 2, y: this.up(p, 1.1) }); if (!this.crack(e)) { e.done = 1; e.st = 'rec'; e.t = 0; e.rec = .55; e.fly = 0; } return; } e.st = 'stun'; e.t = 0; e.stun = 1.3; e.vx = -e.f * 6; e.vy = 0; e.fly = 0; this.combo++; this.comboT = 3; this.emit('clash', { x: (p.x + e.x) / 2, y: this.up(p, 1.1) }); }
  // 자세 무너뜨리기: 우두머리는 몰아치거나 받아치면 크게 빈틈이 난다
  crack(e) { if (e.poise < 100 || e.st === 'stun') return 0; e.poise = 0; e.st = 'stun'; e.t = 0; e.stun = 3.0; e.fly = 0; e.vy = Math.min(0, e.vy); this.lines = []; this.cols = []; this.stop = .18; this.slow = .5; this.emit('crack', { e, x: e.x, y: this.up(e, e.h * .6) }); return 1; }
  // 여러 기술을 섞을수록 기세가 빨리 오른다
  flair(k, n) { const fresh = !this.moves.includes(k); this.moves.push(k); if (this.moves.length > 4) this.moves.shift(); this.style = Math.min(120, this.style + n * (fresh ? 1.7 : .7)); }
  gain(n) { const p = this.p, a = p.sp; p.sp = Math.min(100, p.sp + n * (1 + this.rank * .12)); if (a < 100 && p.sp >= 100) this.emit('ready'); }
  hurt(e, n, push, kind = 0) {
    if (e.st === 'dead' || e.st === 'gone' || (e.st === 'spawn' && e.k === 'boss')) return; const F = FOE[e.k], a = ATK[kind], back = (this.p.x - e.x) * e.f < 0; if (FOE[e.k].hv && (back || e.st === 'stun')) n++; if (e.k === 'boss' && e.st === 'stun') n = Math.ceil(n * 1.6);
    if (e.doom) e.doom.dmg += n; e.hp -= n; e.roam = this.lock ? 0 : e.roam; e.flash = .12; this.combo++; this.comboT = 2.6; this.stats.combo = Math.max(this.stats.combo, this.combo); if (kind < 30) this.gain(kind === 22 || kind === 23 ? 1.6 : 2.4); this.flair(kind, 1.2 + n * .9); this.stop = Math.max(this.stop, n > 2 ? .11 : n > 1 ? .075 : .045); this.emit('hit', { e, n, kind, x: e.x, y: this.up(e, e.h * .6), d: sgn(push), combo: this.combo });
    if (e.hp <= 0) return this.kill(e, push);
    if (F.armor) { e.vx += push * .10; if (e.k === 'boss' && e.st !== 'stun') { e.poise += n * 1.5; this.crack(e); } return; }
    if (e.g && kind < 4 && (e.st === 'act' || e.st === 'wind' && e.t > F.wind * this.D.wd * .5)) { e.vx = push * .3; return; } // 치기 직전에는 가벼운 베기로 끊기지 않는다: 피하거나 받아쳐야 한다
    const fly = !e.g || a?.up; e.st = 'hurt'; e.t = 0; e.vx = push; if (a?.up) { e.vy = 10; e.g = null; this.p.vy = Math.max(this.p.vy, 13.2); } else if (a?.spike && fly) { e.vy = -26; e.spike = 1; } else if (fly) { e.vy = 4; e.vx = this.p.f * 1.2; } else if (kind === 4 || kind === 23) e.vy = 6;
  }
  kill(e, push) { e.st = 'dead'; e.t = 0; e.vx = push * 1.2; e.fly = 0; this.stats.kills++; for (const k in this.cds) this.cds[k] -= .7; this.emit('kill', { e, x: e.x, y: this.up(e, e.h * .5), d: sgn(push) }); const last = !this.foes.some(q => q.st !== 'dead'); if (e.k === 'boss') { for (const q of this.foes) if (q !== e && q.st !== 'dead') { q.st = 'dead'; q.t = 0; this.emit('kill', { e: q, x: q.x, y: this.up(q, .8), d: 1 }); } this.shots = []; this.waves = []; this.slow = 1.8; this.stop = .35; this.lines = []; this.cols = []; } else if (FOE[e.k].big) { this.slow = 1; this.stop = .22; } else if (last && this.lock) this.slow = .4; if (e.k !== 'boss' && this.rnd() < (this.p.hp <= 2 ? .4 : .1)) this.pick.push({ x: e.x, y: this.up(e, .8), t: 0 }); }
  damage(n, src, pit) {
    const p = this.p; if (p.st === 'dead' || p.st === 'sp' || this.mode !== 'play') return 0; if (p.inv > 0 && !pit) { if (p.st === 'dash' && !p.ev) { p.ev = 1; this.slow = .3; this.gain(14); this.flair('evade', 8); this.emit('evade', { e: p }); } return 0; }
    p.hp -= n; this.stats.hits++; this.combo = 0; this.style *= .35; p.inv = 1.1; p.st = 'hurt'; p.t = 0; if (!pit) { p.vx = sgn(p.x - src) * 9; p.vy = p.g ? 5 : 3; } this.stop = .09; this.emit('ouch', { e: p }); if (p.hp <= 0) { p.st = 'dead'; p.t = 0; p.hp = 0; this.stats.deaths++; this.slow = .8; this.emit('dead', { e: p }); } return 1;
  }
  // ---------- 적 ----------
  foe(e, dt) {
    const F = FOE[e.k], p = this.p, dx = p.x - e.x, ad = Math.abs(dx), same = Math.abs(p.y - e.y) < 1.8; e.t += dt; if (e.st !== 'dead' && (e.y - this.S.base) * this.G < -14 - (this.G < 0 ? 12 : 0)) return this.kill(e, 0); if (e.flash > 0) e.flash -= dt; if (e.cd > 0) e.cd -= dt; e.grav = e.st === 'hurt' && !e.g && !e.spike ? .45 : 1;
    if (this.flip && this.flip.t < .62 && e.st !== 'dead' && e.st !== 'spawn') { e.st = 'free'; e.fly = 0; e.vx *= .95; return this.move(e, dt); }
    if (e.st === 'spawn') { if (e.t > (e.k === 'boss' ? 2.4 : .7)) { e.st = 'free'; e.t = 0; } return this.move(e, dt); }
    if (e.st === 'dead') { e.vx *= Math.exp(-dt * 3); return this.move(e, dt); }
    if (p.st === 'dead') { e.vx *= .9; if (e.st !== 'free') { e.st = 'free'; e.fly = 0; } return this.move(e, dt); }
    if (e.st === 'hurt') { e.vx *= Math.exp(-dt * 5); if (e.spike && e.g) { e.spike = 0; e.t = 0; this.emit('slam', { x: e.x, y: e.y, me: 1 }); for (const q of this.foes) if (q !== e && q.st !== 'dead' && Math.abs(q.x - e.x) < 2.6 && Math.abs(q.y - e.y) < 1) this.hurt(q, 1, sgn(q.x - e.x) * 7, 21); } if (e.t > .42 && e.g) { e.spike = 0; e.st = 'free'; e.cd = Math.max(e.cd, .35); } return this.move(e, dt); }
    if (e.st === 'stun') { e.vx *= Math.exp(-dt * 5); if (e.t > e.stun) { e.st = 'free'; e.t = 0; e.cd = .5; } return this.move(e, dt); }
    if (e.k === 'boss') return this.lord(e, dt, dx, ad);
    if (e.st === 'free') {
      if (ad > 16 && !this.lock) { e.vx = 0; return this.move(e, dt); } if (Math.abs(dx) > .3) e.f = sgn(dx);
      const busy = this.foes.filter(q => q !== e && (q.st === 'wind' || q.st === 'act') && (q.k === 'lamp') === (e.k === 'lamp')).length;
      const tok = (this.foes.length > 2 ? 2 : 1) + this.D.tok; let v = 0; if (e.k === 'lamp') v = ad < 5 ? -1 : ad > 9.5 ? 1 : 0; else { const hold = busy > tok || e.cd > .5 ? F.r + 1.6 + e.seed * 1.6 : F.r * (F.sh ? .8 : .72); v = ad > hold + .3 ? 1 : ad < hold - 1 ? -.6 : 0; }
      // 겹쳐 서지 않기
      for (const q of this.foes) if (q !== e && q.st !== 'dead' && Math.abs(q.x - e.x) < 1.1 && Math.abs(q.y - e.y) < 1) v += (e.x - q.x || e.id - q.id) * e.f > 0 ? .7 : -.7;
      let vx = clamp(v, -1, 1) * e.f * F.v; if (e.g && !this.S.slabs.some(s => s === e.g && e.x + sgn(vx) * .7 > s.x0 && e.x + sgn(vx) * .7 < s.x1)) vx = 0; e.vx += (vx - e.vx) * Math.min(1, dt * 9);
      if (!same && e.g && this.lock && e.cd <= 0 && e.k !== 'lamp' && ad < 5) { if ((p.y - e.y) * this.G > 2 && this.S.rows.length > 3) { e.vy = 17.5; e.cd = 1; } else if ((p.y - e.y) * this.G < -2) { e.drop = .25; e.cd = 1; } }
      if (e.cd <= 0 && e.g && ad < F.r && (same || e.k === 'lamp') && busy < (e.k === 'lamp' ? 1 + (this.si > 0) : tok + 1)) { e.st = 'wind'; e.t = 0; e.done = 0; e.mv = e.k === 'lamp' ? 'shot' : 'cut'; e.vx = 0; e.k2 = 0; e.tn++; if (e.k === 'ogre' && e.tn % 2 === 0) e.mv = 'charge'; if (e.k === 'twin' && e.tn % 2 === 0) { const L = this.lock; this.emit('vanish', { x: e.x, y: this.up(e, 1), e }); e.x = p.x - p.f * 2.6; if (L) e.x = clamp(e.x, L.x0 + .8, L.x1 - .8); e.y = p.g ? p.y : e.y; e.f = sgn(p.x - e.x); this.emit('appear', { e, x: e.x, y: this.up(e, 1) }); } this.emit('wind', { e }); }
    } else if (e.st === 'wind') { e.vx *= Math.exp(-dt * 10); if (F.hv) e.f = e.t < .5 ? sgn(dx) : e.f; if (e.t > F.wind * this.D.wd) { e.st = 'act'; e.t = 0; this.emit('swing', { e }); if (e.k === 'blade') e.vx = e.f * 11; if (e.k === 'spear') e.vx = e.f * 7; if (F.sh) e.vx = e.f * 24; if (e.mv === 'charge') e.vx = e.f * 21; if (e.k === 'lamp') { const y = this.up(e, 1.35), tx = p.x - e.x, ty = this.up(p, .9) - y, d = Math.hypot(tx, ty) || 1; this.shots.push({ k: 'orb', x: e.x + e.f * .7, y, vx: tx / d * 9.6, vy: ty / d * 9.6, own: 0, life: 3, n: 1 }); } if (F.hv && e.mv !== 'charge') { this.stop = .03; const y = e.y; for (const d of e.k === 'ogre' ? [1, -1] : [1]) this.waves.push({ x: e.x + e.f * d * 1.8, y, d: e.f * d, v: e.k === 'ogre' ? 13 : 11, life: e.k === 'ogre' ? 1.1 : .85, G: this.G }); this.emit('slam', { x: e.x + e.f * 1.8, y }); } } }
    else if (e.st === 'act') { if (e.k !== 'lamp' && !e.done && (dx * e.f > -.7) && ad < (F.sh ? 1.5 : e.mv === 'charge' ? 1.7 : e.k === 'ogre' ? 3.2 : F.r + .25) && (p.y - e.y) * this.G < 1.9 && (p.y - e.y) * this.G > -1.2) { if (this.damage(F.hv && e.mv !== 'charge' ? 2 : 1, e.x)) e.done = 1; } e.vx *= Math.exp(-dt * (e.mv === 'charge' ? .8 : F.sh ? 2 : 8)); if (e.t > (e.mv === 'charge' ? .5 : F.act)) { if (e.k === 'twin' && ++e.k2 < (this.lv > 1 ? 4 : 3)) { e.st = 'wind'; e.t = F.wind * this.D.wd - .24; e.done = 0; e.vx = 0; e.f = sgn(dx); this.emit('wind', { e, quick: 1 }); } else { e.st = 'rec'; e.t = 0; } } }
    else if (e.st === 'rec') { e.vx *= Math.exp(-dt * 8); if (e.t > F.rec) { e.st = 'free'; e.t = 0; e.cd = F.cd * this.D.cd * (.6 + .7 * this.rnd()); } }
    this.move(e, dt, .1);
  }
  // 성의 주인
  lord(e, dt, dx, ad) {
    const p = this.p, rage = e.hp < e.max / 2, L = this.lock, W = (rage ? .8 : 1) * this.D.wd;
    if (rage && !e.rage) { e.rage = 1; e.st = 'rec'; e.t = 0; e.rec = 2.4; e.fly = 0; e.mv = 'roar'; e.poise = 0; this.lines = []; this.cols = []; this.shots = this.shots.filter(q => q.own); p.inv = Math.max(p.inv, 1); this.seen = 1; this.pick.push({ x: e.x, y: this.up(e, 1.2), t: 0 }, { x: e.x + .6, y: this.up(e, .8), t: 0 }); this.emit('rage', { e }); }
    e.poise = Math.max(0, e.poise - dt * 4); const sum = e.hp < e.max * .25 ? 2 : e.hp < e.max * .72 ? 1 : 0;
    const r0 = this.rnd(), hit = (r, n = 1) => { if (!e.done && ad < r && Math.abs(p.y - e.y) < 2 && dx * e.f > -.8 && this.damage(n, e.x)) e.done = 1; };
    if (e.st === 'free') {
      e.f = sgn(dx); e.vx += ((ad > 6 ? e.f * FOE.boss.v : ad < 3 ? -e.f * 2 : 0) - e.vx) * Math.min(1, dt * 6);
      if (e.cd <= 0 && e.g) {
        e.t = 0; e.done = 0; e.k2 = 0; e.st = 'wind'; e.vx = 0; const r = this.rnd();
        if (e.sum < sum) { e.sum = sum; e.mv = 'call'; } else if (e.turn >= 4 && !this.flip) { e.turn = 0; e.mv = 'clap'; } else { const far = Math.abs(p.y - e.y) > 2, bag = ['cut', 'shot', 'leap', 'iai', 'rain'].filter(m => m !== e.last && m !== e.last2 && !(far && m === 'cut')); let m = bag[Math.floor(r * bag.length)]; e.last2 = e.last; e.mv = e.last = m; e.turn++; } this.emit('wind', { e });
      }
    } else if (e.st === 'wind') { const d = { cut: .6, shot: .6, leap: .45, clap: .85, call: .8, iai: .5, rain: .7 }[e.mv] * W; if (e.mv === 'cut' && e.t < .35 * W) e.f = sgn(dx); if (e.t > d) { e.st = 'act'; e.t = 0; e.done = 0; this.emit('swing', { e });
        if (e.mv === 'cut') e.vx = e.f * 30; if (e.mv === 'shot') { const n = rage ? 7 : 5, y = this.up(e, 1.5), a0 = Math.atan2(this.up(p, .8) - y, dx); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .23; this.shots.push({ k: 'fan', x: e.x, y, vx: Math.cos(a) * 12, vy: Math.sin(a) * 12, own: 0, life: 2.4, n: 1 }); } }
        if (e.mv === 'leap') { e.st = 'gone'; e.fly = 1; this.emit('vanish', { x: e.x, y: this.up(e, 1.1) }); } if (e.mv === 'clap') { this.clap(); }
        if (e.mv === 'iai') { // 거합: 성을 가로지르는 한 줄. 낮으면 뛰고 높으면 땅에 붙는다
          const n = rage ? 4 : 2, fl = this.G > 0 ? this.S.base : this.S.base + L.h, py = (p.y - fl) * this.G; for (let i = 0; i < n; i++) { const lv = Math.max(0, Math.round(py / U)) * U, hi = (i + (r0 > .5)) % 2; this.lines.push({ y: fl + this.G * (lv + (hi ? 2.5 : .55)), t: 0, d: .62 * W + i * .52 * W, dir: i % 2 ? -1 : 1 }); } e.st = 'gone'; e.fly = 1; e.wait = .62 * W + n * .52 * W; this.emit('vanish', { x: e.x, y: this.up(e, 1.1) }); }
        if (e.mv === 'rain') { const n = rage ? 11 : 7, s0 = this.rnd() < .5 ? 1 : -1; for (let i = 0; i < n; i++) this.cols.push({ x: rage ? (s0 > 0 ? L.x0 : L.x1) + s0 * (2 + i * (L.x1 - L.x0 - 4) / (n - 1)) : clamp(p.x + (i - 3) * 3.1 * (i % 2 ? 1 : -1), L.x0 + 1, L.x1 - 1), t: 0, d: .7 + i * (rage ? .13 : .24) }); if (rage) for (let i = 0; i < 3; i++) this.cols.push({ x: clamp(p.x + (i - 1) * 2.3, L.x0 + 1, L.x1 - 1), t: 0, d: 2.45 }); } if (e.mv === 'call') for (const s of [-1, 1]) this.spawn(rage ? 'shade' : 'blade', clamp(e.x + s * 5, L.x0 + 2, L.x1 - 2)); } }
    else if (e.st === 'gone') { e.vx = e.vy = 0; if (e.mv === 'iai') { if (e.t > e.wait) { e.x = clamp(p.x + (p.x > (L.x0 + L.x1) / 2 ? -5 : 5), L.x0 + 1, L.x1 - 1); e.y = this.G > 0 ? this.S.base : this.S.base + L.h; e.f = sgn(dx); e.fly = 0; e.vy = 0; e.st = 'rec'; e.t = 0; e.rec = 1.1; this.emit('appear', { e, x: e.x, y: this.up(e, 1.1) }); } } else if (e.t > .45 * W) { e.x = clamp(p.x, L.x0 + 1, L.x1 - 1); const fl = this.G > 0 ? this.S.base : this.S.base + L.h; e.y = clamp((p.y - fl) * this.G + 5, 5, L.h - e.h - .1) * this.G + fl; e.st = 'hang'; e.t = 0; this.emit('appear', { e, x: e.x, y: this.up(e, 1.1) }); } }
    else if (e.st === 'hang') { e.vx = e.vy = 0; if (e.t > .42 * W) { e.st = 'dive'; e.t = 0; e.fly = 0; e.vy = -28; e.done = 0; this.emit('swing', { e }); } }
    else if (e.st === 'dive') { e.vy = Math.min(e.vy, -26); if (!e.done && ad < 1.2 && Math.abs(p.y - e.y) < 1.7 && this.damage(1, e.x)) e.done = 1; if (e.g || e.t > 1) { for (const d of [-1, 1]) this.waves.push({ x: e.x + d, y: e.y, d, v: rage ? 13 : 11, life: 1.1, G: this.G }); this.emit('slam', { x: e.x, y: e.y, big: 1 }); if (rage && ++e.k2 < 3) { e.st = 'gone'; e.fly = 1; e.t = .12; this.emit('vanish', { x: e.x, y: this.up(e, 1.1) }); } else { e.st = 'rec'; e.t = 0; e.rec = 1.0; } } }
    else if (e.st === 'act') { e.vx *= Math.exp(-dt * 2.4); if (e.mv === 'cut') hit(2.6); if (e.t > .26) { if (e.mv === 'cut' && ++e.k2 < (rage ? 4 : 3)) { e.st = 'wind'; e.t = .22; e.vx = 0; e.f = sgn(dx); this.emit('wind', { e, quick: 1 }); } else if (e.mv === 'shot' && rage && !e.k2) { e.k2 = 1; e.st = 'wind'; e.t = .1; } else { e.st = 'rec'; e.t = 0; e.rec = e.mv === 'cut' ? .8 : e.mv === 'clap' ? .35 : e.mv === 'rain' ? .9 : .6; } } }
    else if (e.st === 'rec') { e.vx *= Math.exp(-dt * 9); if (e.t > e.rec * W) { e.st = 'free'; e.t = 0; e.cd = (.2 + this.rnd() * .4) * W; } }
    this.move(e, dt, .1);
  }
  hazard(dt) { // 예고된 자리를 베는 줄과 내리꽂히는 빛기둥
    const p = this.p, foot = p.y, head = this.up(p, p.h), lo = Math.min(foot, head), hi = Math.max(foot, head);
    for (const l of this.lines) { l.t += dt; if (!l.hit && l.t >= l.d) { l.hit = 1; this.emit('line', { l }); if (l.y > lo - .35 && l.y < hi + .35) this.damage(1, p.x - l.dir); } } this.lines = this.lines.filter(l => l.t < l.d + .25);
    for (const c of this.cols) { c.t += dt; if (!c.hit && c.t >= c.d) { c.hit = 1; this.emit('col', { c }); if (Math.abs(p.x - c.x) < .95) this.damage(1, c.x); } } this.cols = this.cols.filter(c => c.t < c.d + .25);
  }
  // ---------- 날아가는 것, 충격파, 불씨 ----------
  fly(dt) {
    for (const s of this.shots) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; const L = this.lock; if (L && (s.x < L.x0 || s.x > L.x1)) s.life = 0;
      if (s.own) { for (const e of this.foes) if (s.life > 0 && e.st !== 'dead' && e.st !== 'gone' && Math.abs(e.x - s.x) < .7 && Math.abs(this.up(e, e.h / 2) - s.y) < e.h * .62 + (s.ids ? .6 : 0)) { if (s.ids) { if (!s.ids.has(e.id)) { s.ids.add(e.id); const n = s.n; s.n = Math.max(1, n - 1); this.hurt(e, n, sgn(s.vx) * 3, 22); } } else { s.life = 0; this.hurt(e, s.n, sgn(s.vx) * 2, 22); } }
        if (s.ids) for (const q of this.shots) if (!q.own && Math.abs(q.x - s.x) < 1 && Math.abs(q.y - s.y) < 1.6) q.life = 0; }
      else if (s.life > 0 && Math.abs(this.p.x - s.x) < .5 && Math.abs(this.up(this.p, .85) - s.y) < .95) { if (this.damage(1, s.x - s.vx)) s.life = 0; } if (s.life <= 0) this.emit('puff', { x: s.x, y: s.y, orb: s.k === 'orb' }); }
    this.shots = this.shots.filter(s => s.life > 0);
  }
  quake(dt) { for (const w of this.waves) { w.life -= dt; w.x += w.d * w.v * dt; if (w.G !== this.G || !this.S.slabs.some(s => w.x > s.x0 && w.x < s.x1 && Math.abs((this.G > 0 ? s.y : s.b) - w.y) < .1)) w.life = 0; else if (Math.abs(this.p.x - w.x) < .7 && Math.abs(this.p.y - w.y) < .75 && !w.done && this.damage(1, w.x - w.d)) w.done = 1; } this.waves = this.waves.filter(w => w.life > 0); }
  items(dt) { const p = this.p; for (const q of this.pick) { q.t += dt; const dx = p.x - q.x, dy = this.up(p, .9) - q.y, d = Math.hypot(dx, dy); if (q.t > .5 && d < 5) { q.x += dx / d * dt * 9; q.y += dy / d * dt * 9; } if (q.t > .5 && d < .6) { q.got = 1; p.hp = Math.min(PMAX, p.hp + 1); this.emit('heal', { e: p }); } } this.pick = this.pick.filter(q => !q.got); }
  // ---------- 진행 ----------
  clap() { this.emit('clap', { flip: 1 }); this.clapT = .5; }
  turn() { const o = this.G, L = this.lock; if (!L || !L.h) return; this.G = -o; this.flip = { t: 0, d: 1.05, from: o }; for (const e of [this.p, ...this.foes]) { e.y += o * e.h; e.vy = -Math.abs(e.vy) * .2; e.g = null; if (!(e.k === 'boss' && e.st === 'gone' && e.mv === 'iai')) e.fly = 0; if (e.st === 'gone' || e.st === 'hang') { e.st = 'free'; e.fly = 0; } } this.waves = []; this.lines = []; this.cols = []; this.sh = []; this.emit('flip', { G: this.G }); }
  flow(dt) {
    const S = this.S, p = this.p, A = S.arenas[this.ai];
    if (!this.lock && A && !A.done && p.st !== 'dead' && p.g && p.x > A.x0 + 2.4 && p.x < A.x1) { this.lock = { x0: A.x0, x1: A.x1, h: A.h, w: this.ck && this.ck.si === this.si && this.ck.ai === this.ai ? this.ck.w - 1 : -1, A }; for (const e of this.foes) if (e.st !== 'dead') { if (e.x > A.x0 && e.x < A.x1) e.roam = 0; else this.kill(e, 1); } p.x = clamp(p.x, A.x0 + .7, A.x1 - .7); this.emit('lock', { a: this.ai, boss: A.boss }); this.next = A.boss ? 1.4 : .7; }
    const L = this.lock; if (!L) return;
    if (this.next !== null) { if (this.flip || this.clapT > 0) return; if ((this.next -= dt) > 0) return; const wv = L.A.waves[L.w + 1];
      if (wv) { if (wv.flip && L.turned !== L.w + 1) { L.turned = L.w + 1; this.clap(); this.next = .45; return; } this.next = null; L.w++; if (FOE[wv.e[0]].big && wv.e[0] !== 'boss' && !this.ck) { this.ck = { si: this.si, ai: this.ai, w: L.w }; for (const d of [-1, 1]) this.pick.push({ x: p.x + d * 1.5, y: this.up(p, 1), t: 0 }); } this.emit('wave', { n: L.w + 1, of: L.A.waves.length }); if (wv.e[0] === 'boss') this.spawn('boss', L.x1 - 14); else wv.e.forEach((k, i) => { const s = i % 2 ? -1 : 1, m = (L.x1 - L.x0) / 2 - 2, far = 6 + (i >> 1) * 2.4 + this.rnd() * 1.5; let x = p.x + s * far; if (x < L.x0 + 1.5 || x > L.x1 - 1.5) x = p.x - s * (far + 1.6); this.spawn(k, clamp(x, L.x0 + 1.5, L.x1 - 1.5)); }); return; }
      if (this.G < 0) { this.clap(); this.next = .3; return; }
      this.next = null; const last = this.ai === S.arenas.length - 1; this.lock = null; this.ai++; p.hp = Math.min(PMAX, p.hp + this.D.heal); this.ck = null; this.emit('clear', { last });
      if (last) { if (this.si < 2) { this.mode = 'exit'; this.exit = 1.5; this.emit('exit'); } else { this.mode = 'end'; this.emit('end'); } } return; }
    if (p.st !== 'dead' && !this.foes.some(e => e.st !== 'dead')) this.next = L.A.boss ? 2.6 : .9;
  }
  drop() { const F = FALLS[this.si]; this.mode = 'fall'; const p = this.p; this.fall = { ...F, t: 0, px: p.x, off: 0, lights: [...Array(9)].map((_, i) => ({ q: .16 + i * .075, x: Math.sin(i * 1.9 + this.si) * 3.4 })), n: 0 }; this.foes = []; this.shots = []; this.waves = []; this.pick = []; this.sh = []; p.st = 'free'; p.g = null; p.vx = 0; this.emit('drop'); }
  // 층과 층 사이의 추락: 좌우로 움직여 불씨를 모은다
  falling(dt, ix) {
    const F = this.fall, p = this.p; F.t += dt; const q = Math.min(1, F.t / F.d), e = Math.pow(q, 1.7); F.off = clamp(F.off + ix * dt * 9, -4.5, 4.5); if (ix) p.f = sgn(ix); const k = q * q * (3 - 2 * q), home = 1 - Math.pow(Math.max(0, (q - .82) / .18), 2);
    p.x = F.px + (F.x1 - F.px) * k + F.off * home; p.y = F.y0 + (F.y1 - F.y0) * e; p.vy = -Math.pow(q, .7) * 30; p.vx = ix * 6; p.t += dt;
    for (const l of F.lights) if (!l.got && q >= l.q) { l.got = Math.abs(F.off - l.x) < 1.7 ? 1 : 2; if (l.got === 1) { F.n++; this.gain(9); this.emit('spark', { x: p.x, y: p.y + 1 }); } }
    if (q >= 1) { const sp = p.sp, hp = p.hp; this.load(this.si + 1, 0); Object.assign(this.p, { sp, hp: Math.max(hp, 4), x: F.x1 }); this.emit('slam', { x: F.x1, y: F.y1, big: 1, me: 1 }); this.p.st = 'hurt'; this.p.t = -.35; this.p.inv = 1; }
  }
}
// 바닥이 갈라지는 시간은 바깥(연출)과 함께 잰다
Sim.prototype.tick = function (dt, inp) { if (this.mode === 'exit') { this.exit -= dt; if (this.exit <= 0) return this.drop(); this.player(dt, inp.x, inp); this.items(dt); this.t += dt; return; } this.step(dt, inp); };
