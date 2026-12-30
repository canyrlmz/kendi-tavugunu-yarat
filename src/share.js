import { compose } from './layers.js';
import { item, rate, toNo, fromNo, TITLES, CATS, KEYS, TOTAL_TR } from './data.js';

const chicken = 'M-58,-6 C -66,-34 -48,-52 -38,-34 C -30,-14 -10,-12 2,-22 C 10,-34 10,-58 28,-62 C 26,-72 34,-76 37,-68 C 42,-78 52,-72 47,-62 C 54,-58 56,-50 54,-46 L68,-40 L54,-34 C 56,-24 50,-20 46,-22 C 50,16 28,44 -4,44 C -36,44 -54,22 -58,-6 Z M-10,44 L-14,64 L-24,68 M-14,64 L-4,68 M10,42 L12,64 L2,68 M12,64 L22,68';
export const fmtNo = n => '#' + String(n).padStart(4, '0');
export const isLocal = () => location.protocol === 'file:' || /^(localhost|127\.|\[::1\]|192\.168\.|10\.)/.test(location.hostname);
export function linkFor(p, duel) {
  const q = new URLSearchParams({ y: toNo(p.combo), n: p.name, t: p.title });
  if (duel) q.set('m', '1');
  return location.href.split('#')[0] + '#' + q;
}
export function readLink(hash = location.hash) {
  if (!hash || hash.length < 2) return null;
  const q = new URLSearchParams(hash.slice(1)); if (!q.has('y')) return null;
  const raw = q.get('y'), combo = /^\d{1,6}$/.test(raw) ? fromNo(Number(raw)) : null;
  if (!combo) return { error: true };
  const t = Number(q.get('t'));
  return { combo, name: (q.get('n') || '').trim().slice(0, 24) || 'İsimsiz Yusuf', title: Number.isInteger(t) && TITLES[t] ? t : 0, duel: q.get('m') === '1' };
}
export const CROP = [112, 66, 800, 900];
export function portrait(combo, w = 300) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = Math.round(w * CROP[3] / CROP[2]);
  const c = cv.getContext('2d'), g = c.createRadialGradient(w / 2, w * .5, 0, w / 2, w * .5, w * .8);
  g.addColorStop(0, '#5a2ba8'); g.addColorStop(1, '#160b2b'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
  compose(c, combo, 0, 0, w, CROP); return cv;
}
function fit(c, text, max, size, wt) { do { c.font = `${wt} ${size}px "Unbounded Variable", sans-serif`; size -= 2; } while (c.measureText(text).width > max && size > 18); }

export async function makePng(p) {
  try { await Promise.all([document.fonts.load('900 60px "Unbounded Variable"', 'ğşİ'), document.fonts.load('700 30px "Manrope Variable"', 'ğşİ')]); } catch { /* sistem yazı tipi */ }
  const W = 1080, H = 1500, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), r = rate(p.combo);
  let g = c.createRadialGradient(540, 520, 40, 540, 520, 1000); g.addColorStop(0, '#5b27b0'); g.addColorStop(.5, '#220f45'); g.addColorStop(1, '#0b0614'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.shadowColor = '#b45cff'; c.shadowBlur = 50; c.strokeStyle = '#d9b3ff'; c.lineWidth = 7; c.beginPath(); c.arc(540, 520, 400, 0, 7); c.stroke(); c.restore();
  compose(c, p.combo, 0, 4, W, [58, 60, 907, 960]);
  g = c.createLinearGradient(0, 820, 0, 1110); g.addColorStop(0, 'rgba(11,6,20,0)'); g.addColorStop(1, '#0b0614'); c.fillStyle = g; c.fillRect(0, 820, W, H - 820);
  c.font = '900 118px "Unbounded Variable", sans-serif'; const room = 920 - c.measureText(r.score).width;
  c.textAlign = 'left'; c.fillStyle = '#fff'; fit(c, p.name, room, 66, 900); c.fillText(p.name, 60, 1160);
  c.fillStyle = '#cf96ff'; fit(c, TITLES[p.title], room, 30, 700); c.fillText(TITLES[p.title], 60, 1212);
  c.textAlign = 'right'; c.fillStyle = '#ffcf3f'; c.font = '900 118px "Unbounded Variable", sans-serif'; c.fillText(r.score, 1020, 1190); c.fillStyle = '#b3a3d3'; c.font = '700 26px "Manrope Variable", sans-serif'; c.fillText('Yusuf puanı', 1020, 1230);
  c.textAlign = 'left';
  KEYS.forEach((k, i) => { const x = 60 + i % 2 * 490, y = 1296 + (i / 2 | 0) * 66; c.fillStyle = '#b3a3d3'; c.font = '700 24px "Manrope Variable", sans-serif'; c.fillText(CATS[i].name, x, y); c.fillStyle = '#fff'; c.font = '700 30px "Manrope Variable", sans-serif'; c.fillText(item(k, p.combo[k]).name, x + 110, y); });
  c.fillStyle = 'rgba(180,92,255,.5)'; c.fillRect(60, 1396, 960, 2);
  c.save(); c.translate(86, 1448); c.scale(.42, .42); c.strokeStyle = '#cf96ff'; c.lineWidth = 11; c.lineCap = c.lineJoin = 'round'; c.stroke(new Path2D(chicken)); c.restore();
  c.fillStyle = '#fff'; c.font = '800 25px "Unbounded Variable", sans-serif'; c.fillText('Kendi Tavuğunu Yarat', 130, 1456);
  c.textAlign = 'right'; c.fillStyle = '#b3a3d3'; c.fillText(`${fmtNo(toNo(p.combo))} / ${TOTAL_TR}`, 1020, 1456);
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/png')); if (!blob) throw new Error('PNG üretilemedi'); return blob;
}
export const fileName = p => 'yusuf-' + String(toNo(p.combo)).padStart(4, '0') + '.png';
export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* eski yöntem */ }
  const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; (document.querySelector('dialog[open]') || document.body).append(a); a.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* yok */ } a.remove(); return ok;
}
