// 소리: 파일 없이 전부 합성한다. 성의 실제 움직임(groups의 시각·위치)에서 바로 소리를 만들어 화면과 어긋나지 않는다
import { BEATS, FALL, fallY, spine, sm } from './world.js';
const LEN = 17, SR = 44100;
let sd = 7; const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };

export async function score(groups) {
  const C = new OfflineAudioContext(2, LEN * SR, SR);
  const noise = (sec, brown) => { const b = C.createBuffer(1, sec * SR, SR), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = R() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } return b; };
  const WH = noise(4), BR = noise(6, 1);
  const lim = C.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 5; lim.attack.value = .004; lim.release.value = .22; lim.connect(C.destination);
  const dry = C.createGain(), wet = C.createGain(), send = C.createGain(); dry.connect(lim); wet.gain.value = .75; wet.connect(lim); dry.connect(send); send.gain.value = .5;
  { // 끝없는 나무 공간의 잔향: 길고 어둡다
    const n = SR * 4.2 | 0, ir = C.createBuffer(2, n, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / n, k = .55 * Math.exp(-t * 3.2) + .03; l += k * ((R() * 2 - 1) - l); d[i] = l * Math.exp(-t * 6.2) * Math.min(1, i / 500); } }
    const cv = C.createConvolver(); cv.buffer = ir; send.connect(cv); cv.connect(wet);
  }
  const out = (pan = 0, to = dry) => { const p = C.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(to); return p; };
  const env = (g, t, a, peak, d) => { peak = Math.max(peak, 1e-5); g.setValueAtTime(0, t); g.linearRampToValueAtTime(peak, t + a); g.exponentialRampToValueAtTime(peak * .001, t + a + d); };
  const ping = (t, f, d, v, dst) => { const o = C.createOscillator(), g = C.createGain(); o.frequency.value = f; env(g.gain, t, .001, v, d); o.connect(g).connect(dst); o.start(t); o.stop(t + d + .05); };
  const burst = (t, f, q, a, d, v, dst, type = 'bandpass', buf = WH) => { const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; env(g.gain, t, a, v, d); s.connect(b).connect(g).connect(dst); s.start(t, R() * 2); s.stop(t + a + d + .05); return b; };
  // 나무가 부딪는 소리 / 딱따기 / 큰북 같은 저음
  const wood = (t, v, pan, k = 1) => { const p = out(pan); for (const [f, d, a] of [[190, .16, .8], [430, .09, .55], [905, .05, .4], [1630, .03, .22]]) ping(t, f * k * (.97 + .06 * R()), d, v * a, p); burst(t, 1500 * k, .7, .001, .025, v * .8, p); };
  const clap = (t, v) => { const p = out(0); for (const dt of [0, .011]) { for (const [f, d, a] of [[1180, .09, .7], [2230, .06, .6], [3520, .035, .35]]) ping(t + dt, f, d, v * a, p); burst(t + dt, 3200, .8, .0008, .014, v, p); } };
  const boom = (t, v, pan = 0, f = 74) => { const p = out(pan), o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .46, t + .28); env(g.gain, t, .003, v, 1.1); o.connect(g).connect(p); o.start(t); o.stop(t + 1.3); burst(t, 240, .6, .002, .14, v * .8, p, 'lowpass', BR); };
  // 삐걱임: 마찰로 붙었다 미끄러지는 짧은 충격의 연속
  const creak = (t, d, v, pan, f) => { const p = out(pan); let x = t; while (x < t + d) { const u = (x - t) / d, e = Math.sin(u * Math.PI); burst(x, f * (1 + .35 * u), 9, .001, .03, v * e * (.5 + R()), p); x += .012 + .03 * (1 - e) + R() * .012; } };
  const curve = (param, f, t0 = 0, t1 = LEN) => { const n = Math.ceil((t1 - t0) * 30), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(t0 + i / 30); param.setValueCurveAtTime(a, t0, t1 - t0 - .01); };
  const vel = t => Math.max(0, (fallY(t - .02) - fallY(t + .02)) / .04) / 56, hush = t => 1 - .93 * sm(4.42, 4.52, t) * (1 - sm(4.84, 5.0, t)); // 바닥이 사라지기 직전의 정적

  // 방 안의 공기
  { const s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = BR; s.loop = true; f.type = 'lowpass'; f.frequency.value = 320; curve(g.gain, t => (.10 + .16 * sm(.75, 1.6, t)) * hush(t) * (1 - sm(13, 16.6, t))); s.connect(f).connect(g).connect(dry); s.start(0); }
  // 문
  burst(.7, 900, .8, .3, .1, .5, out(-.5)); burst(.7, 900, .8, .3, .1, .5, out(.5)); creak(.7, .3, .25, 0, 620); wood(1.08, .9, -.55, .9); wood(1.087, .9, .55, .84); boom(1.08, .55);
  // 딱따기 한 번에 성이 움직인다
  for (const b of BEATS) { clap(b - .06, .55); boom(b, .5, 0, 60); }
  for (const g of groups) if (g.k) for (const [a, d] of g.k) {
    const e = a + d, y = fallY(a), s = spine(y), dx = g.c[0] - s[0], dist = Math.hypot(dx, g.c[1] - y, g.c[2] - (y < 0 ? s[1] : 0)), v = 1 / (1 + dist / 26), pan = dx / (dist + 8), p = out(pan);
    { const q = C.createBufferSource(), f = C.createBiquadFilter(), k = C.createGain(); q.buffer = BR; q.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(90, a); f.frequency.linearRampToValueAtTime(420, a + d * .5); f.frequency.linearRampToValueAtTime(90, e); k.gain.setValueAtTime(0, a); k.gain.linearRampToValueAtTime(v * 1.1, a + d * .5); k.gain.linearRampToValueAtTime(0, e + .05); q.connect(f).connect(k).connect(p); q.start(a, R() * 4); q.stop(e + .1); }
    creak(a + .05, d * .85, v * .22, pan, 260 + 380 * R()); wood(e - .06, v * .75, pan, .55 + .3 * R()); boom(e - .06, v * .75, pan, 58 + 20 * R());
  }
  // 서랍처럼 드나드는 방들: 신호 뒤로 파도처럼 번진다
  for (const b of BEATS) for (let i = 0; i < 13; i++) { const x = R(); wood(b + .5 + x * .55, .10 + .1 * R(), R() * 1.8 - .9, .8 + .9 * R()); }
  // 바닥이 갈라지고, 떨어진다
  wood(4.5, .8, -.3, .5); wood(4.52, .8, .3, .46); boom(4.96, 1.15, 0, 88); boom(5.0, .8, 0, 52);
  for (const [f, q, k, pan] of [[420, .7, .55, 0], [950, 1.1, .3, -.7], [1300, 1.2, .26, .7]]) { const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = WH; s.loop = true; b.type = 'bandpass'; b.Q.value = q; curve(b.frequency, t => f * (.35 + 1.1 * vel(t)) * (1 + .12 * Math.sin(t * 5.3 + f) * vel(t))); curve(g.gain, t => k * Math.pow(vel(t), 1.5) * (1 + .25 * Math.sin(t * 7.1 + f * 2))); s.connect(b).connect(g).connect(out(pan)); s.start(0, R()); }
  // 옆을 스치는 다리와 처마
  for (let t = 5.35; t < 10;) { const v = vel(t), side = R() < .5 ? -1 : 1, p = out(0), b = burst(t, 300 + 500 * R(), 1.1, .11, .2, v * (.5 + .5 * R()), p); p.pan.setValueAtTime(side * .25, t); p.pan.linearRampToValueAtTime(side, t + .3); b.frequency.linearRampToValueAtTime(180, t + .3); t += (.14 + .3 * R()) / Math.max(.35, v); }
  // 낮은 현: 드러날 때 부풀고, 정적에서 끊기고, 떨어지며 다시 차오른다
  { const lp = C.createBiquadFilter(), g = C.createGain(); lp.type = 'lowpass'; lp.Q.value = .8;
    curve(lp.frequency, t => 130 + 700 * sm(1.4, 4.3, t) * (1 - sm(4.4, 4.5, t)) + 900 * sm(5, 9, t) * (1 - sm(9.2, 11.4, t)) + 160 * sm(10, 12, t));
    curve(g.gain, t => (.03 + .10 * sm(1.1, 2.3, t) + .06 * sm(3, 4.35, t)) * hush(t) * (1 + .5 * sm(5, 8.6, t) * (1 - sm(9, 11, t))) * (1 - sm(12.2, 16.4, t)));
    lp.connect(g).connect(dry); for (const [f, a] of [[36.7, 1], [55, .8], [73.4, .7], [110, .5], [116.5, .32], [174.6, .3], [220, .22]]) for (const dt of [-5, 6]) { const o = C.createOscillator(), k = C.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; k.gain.value = a * .5; o.connect(k).connect(lp); o.start(0); } }
  // 검객: 펄럭이는 옷자락, 문짝을 박차는 소리, 칼의 여운
  for (let t = 5.35; t < 8.2; t += .05 + .035 * R()) { const near = sm(5.2, 5.8, t) * (1 - sm(7.1, 8.2, t)), x = t < 6.6 ? .3 : .3 - (t - 6.6) * .8; burst(t, 330 + 260 * R(), 1.3, .012, .05, .16 * near * (.5 + R()), out(x)); }
  wood(6.30, .45, .3, .8); burst(6.32, 2600, 1.2, .001, .05, .2, out(.3)); wood(6.62, 1.0, .3, .62); boom(6.62, .7, .3, 82); burst(6.62, 1100, .7, .02, .32, .5, out(.1));
  for (const [f, a] of [[2637, .035], [3951, .022], [5587, .012]]) ping(6.74, f, 1.3, a, out(-.1));
  // 북: 낙하의 맥박. 등불 든 사람 앞에서는 비워 둔다
  for (const [t, v] of [[5.6, .6], [6.1, .6], [6.45, .45], [6.6, .75], [8.45, .6], [8.8, .7], [9.15, .85]]) boom(t, v, 0, 66);
  // 깊은 곳의 등불이 차례로 켜진다
  for (let i = 0; i < 9; i++) { const t = 10.02 + i * .19, p = out(Math.sin(i * 2.3) * .6), f = [587.3, 440, 349.2, 293.7, 220][i % 5] * (i > 4 ? .5 : 1); ping(t, f, 1.7, .07, p); ping(t, f * 2.76, .5, .018, p); burst(t, 500, .8, .04, .2, .09, p); }
  boom(11.75, .8, 0, 50);
  const buf = await C.startRendering(); let pk = 0; for (let c = 0; c < 2; c++) for (const x of buf.getChannelData(c)) pk = Math.max(pk, Math.abs(x)); const k = .9 / (pk || 1); for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; }
  return buf;
}
