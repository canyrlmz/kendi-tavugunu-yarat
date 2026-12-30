import { db } from './store.js';
let ac;
function tone(f, t, d, type = 'triangle', v = .06, to) {
  const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
  g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d);
}
const S = {
  pick: () => tone(520, 0, .1, 'triangle', .06, 780),
  roll: () => [0, .06, .12].forEach((t, i) => tone(300 + i * 120, t, .07, 'square', .025)),
  cluck: () => [0, .13, .24].forEach((t, i) => tone(i === 2 ? 620 : 480, t, i === 2 ? .2 : .08, 'sawtooth', .04, i === 2 ? 900 : 380)),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * .09, .28, 'triangle', .07)),
};
export function play(n) { if (!db.sound) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); S[n](); } catch { /* ses yoksa sessiz devam */ } }
