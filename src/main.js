import * as THREE from 'three';
import { modules } from './geo.js';
import { engine } from './engine.js';
import { world, groupMatrix, drawer, fallY, spine, sm, smr, FALL, BEATS, shake } from './world.js';
import { score } from './audio.js';
import { musician, swordsman } from './figures.js';

const Q = new URLSearchParams(location.search), CAP = Q.has('cap'), T0 = performance.now();
const W = world(), E = engine(modules(), W, { groupMatrix, drawer, cap: CAP, an: Q.has('an') ? +Q.get('an') : 8, ms: Q.has('ms') ? +Q.get('ms') : 4 });
const { renderer, scene, cam, UN, types, info, VP, PVP, IVP, PU, dust, debris, dome, main, mat, fin, place, resize } = E, T1 = performance.now();
const figs = [musician(), swordsman()], bodies = [figs[0].mesh, figs[1].mesh, figs[1].panel.mesh]; for (const f of [figs[0], figs[1], figs[1].panel]) f.u.uCam = UN.uCam; bodies.forEach(b => scene.add(b));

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
  const asp = E.VW / E.VH; let fov = 50 + 14 * sm(1.2, 2.4, t) + 10 * sm(5, 6.6, t) - 9 * sm(9.4, 12, t); if (asp < 1.3) fov = 2 * Math.atan(Math.tan(fov * RAD / 2) * Math.min(1.45, 1.3 / asp)) / RAD; cam.fov = fov; cam.aspect = asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  return new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
}
function frame(t) {
  PVP.copy(camera(t - 1 / 48)); VP.copy(camera(t)); IVP.copy(VP).invert(); UN.uT.value = UN.uW.value = t; UN.uCam.value.copy(cam.position);
  const p = W.person; UN.uP.value.set(p.x + (t - 7) * .7 + .88, p.y + 1, p.z - .1);
  { let v = 0; for (const b of BEATS) if (t > b) v += Math.exp(-(t - b) * 5.5); UN.uPulse.value = .34 * v * sm(1.2, 1.8, t); } debris.material.uniforms.uK.value = sm(4.55, 5.3, t) * (1 - .5 * sm(10, 12, t)); debris.visible = t > 4.55; for (const f of figs) f.update(t, cam);
  const c0 = performance.now(); E.list = PVS && PVS[Math.min(PVS.length - 1, Math.floor(t / PDT))]; place(t); info.cpu = +(performance.now() - c0).toFixed(1); PU.uO.value = .25 + .75 * sm(1.2, 2, t);
  fin.uE.value = 1.25 + .1 * sm(5, 7, t); fin.uFd.value = sm(-.05, .35, t); E.render();
}

// ---------- 경로 가시성: 카메라 길이 정해져 있으므로 보이는 부재만 미리 골라 둔다 ----------
let PVS = null, cover = 0; const PDT = .2;
function visibility() {
  const sp = E.sampler(1200, 620), S = [], n = Math.ceil(13.4 / PDT) + 2; cover = Math.max(1.94, E.VW / E.VH); PVS = null;
  for (let k = 0; k < n; k++) { const t = k * PDT; camera(t); cam.fov = Math.min(150, cam.fov * 1.1); cam.aspect = cover; cam.updateProjectionMatrix(); S.push(sp.shoot(t)); }
  sp.done(); PVS = [...Array(n - 1).keys()].map(k => sp.lists([k - 1, k, k + 1, k + 2].map(i => S[Math.max(0, Math.min(n - 1, i))])));
}
// ---------- 재생 ----------
info.build = [Math.round(T1 - T0), Math.round(performance.now() - T1)]; E.PR = Q.has('pr') ? +Q.get('pr') : Math.min(devicePixelRatio, 1.5); resize(); { const a = performance.now(); visibility(); info.pvs = Math.round(performance.now() - a); } addEventListener('resize', () => { resize(); if (E.VW / E.VH > cover || E.VW / E.VH < 1.3) PVS = null; if (CAP) frame(last); });
let last = 0; window.__info = info; window.__dbg = { types, frame, renderer, setPR(p) { E.PR = p; resize(); }, mat, main, dome, dust, debris, figs }; window.__frame = t => { last = t; const a = performance.now(); frame(t); const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); info.ms = performance.now() - a; return JSON.stringify(info); };
const sound = CAP ? null : score(W.groups); sound?.catch(() => {}); // 소리를 못 만드는 환경에서도 화면은 그대로 나온다
if (CAP) { __frame(+Q.get('cap') || 0); window.__ready = 1; }
else {
  { // 예열 + 이 기기에 맞는 해상도를 시작 전에 고른다(재생 중 끊김 방지)
    const gl = renderer.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let t = 0; t <= 12.4; t += .4) { frame(t); sync(); }
    for (let k = 0; k < 6; k++) { const a = performance.now(); for (const t of [3, 5.5, 7.6, 9, 3.4, 11]) { frame(t); sync(); } const ms = (performance.now() - a) / 6; info.ms = ms; if (ms < 15.5 || E.PR <= .72 || Q.has('pr')) break; E.PR = Math.max(.72, E.PR * Math.max(.72, Math.sqrt(14 / ms))); resize(); }
  }
  let st = performance.now() + 250, prev = 0, slow = 0, n = 0; // 브라우저는 클릭 전에는 소리를 막는다: 첫 재생은 무음일 수 있고, 클릭하면 소리와 함께 처음부터
  const AC = window.AudioContext && new AudioContext(); let track = null, node = null, mute = false; const play = off => { if (node) { node.stop(); node = null; } if (!track || !AC || AC.state !== 'running' || off >= track.duration) return; node = AC.createBufferSource(); node.buffer = track; const g = AC.createGain(); g.gain.value = mute ? 0 : 1; node.vol = g.gain; node.connect(g).connect(AC.destination); node.start(AC.currentTime + Math.max(0, -off), Math.max(0, off)); };
  if (AC) sound.then(b => { track = b; play((performance.now() - st) / 1000); }).catch(() => {});
  const replay = async () => { if (AC && AC.state !== 'running') await Promise.race([AC.resume(), new Promise(r => setTimeout(r, 400))]).catch(() => {}); st = performance.now() + 60; play(-.06); }; addEventListener('pointerdown', replay); addEventListener('keydown', e => { if (e.code === 'Space' || e.code === 'KeyR') replay(); if (e.code === 'KeyM') { mute = !mute; if (node) node.vol.value = mute ? 0 : 1; } });
  document.addEventListener('visibilitychange', () => { prev = 0; });
  renderer.setAnimationLoop(now => {
    const dt = now - prev; if (Q.has('stat')) (window.__dt ??= []).push([+((now - st) / 1000).toFixed(2), Math.round(dt * 10) / 10, +E.PR.toFixed(2), info.cpu]); if (prev && dt < 400) { n++; if (dt > 40) slow++; if (n >= 24) { if (slow > 14 && E.PR > .7) { E.PR = Math.max(.7, E.PR * .84); resize(); } n = slow = 0; } } prev = now;
    const t = Math.max(0, (now - st) / 1000); frame(t < 12 ? t : 12 + (1 - Math.exp(-(t - 12) * .5)) * 1.2); // 12초 뒤엔 뒤집힌 채 서서히 멎는다
  });
}
