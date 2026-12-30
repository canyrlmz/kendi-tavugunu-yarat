// 50.400 kombinasyonun her birini WebGL sahnesinde çizer; hepsi birbirinden farklı görüntü vermeli
import { chromium } from 'playwright'; import { open, suite, GPU } from './lib.mjs';
const t = suite('50400 kombinasyon'), b = await chromium.launch(GPU), t0 = Date.now();
const parts = await Promise.all([0, 1, 2, 3].map(async w => { const p = await open(b, { viewport: { width: 700, height: 700 }, reducedMotion: 'reduce' }); const r = await p.evaluate(w => {
  const Y = window.__yusuf, st = Y.stage, out = []; st.r.setAnimationLoop(null); st.texMax = 80;
  st.ring.visible = st.pts.visible = st.dust.visible = false; st.root.rotation.set(0, 0, 0); st.head.rotation.set(0, 0, 0); st.body.scale.set(1, 1, 1); st.ro.disconnect(); st.r.setPixelRatio(1); st.r.setSize(168, 210, false); st.cam.aspect = .8; st.res.value = 168; st.cam.position.set(0, .5, 31); st.cam.lookAt(0, .5, 0); st.cam.updateProjectionMatrix();
  const gl = st.r.getContext(), buf = new Uint32Array(168 * 210), u8 = new Uint8Array(buf.buffer);
  for (let n = 1; n <= 50400; n++) { const c = Y.fromNo(n); if (c.c % 4 !== w) continue; if (Y.toNo(c) !== n) throw new Error('kod ' + n);
    st.setCombo(c, { animate: false }); for (const s of Object.values(st.slots)) if (s.L.id === 'lids') s.mesh.visible = false; else if (s.L.cat && s.opt !== c[s.L.cat]) throw new Error('katman ' + n);
    st.r.render(st.scene, st.cam); gl.readPixels(0, 0, 168, 210, gl.RGBA, gl.UNSIGNED_BYTE, u8); let h = 2166136261, k = 5381, lit = 0; for (const v of buf) { h = Math.imul(h ^ v, 16777619); k = Math.imul(k, 33) + v | 0; if (v) lit++; }
    out.push([n, h + ':' + k, lit]); } return out; }, w); t.ok(!p.errs.length, p.errs.join()); return r; }));
const all = parts.flat(); t.ok(all.length === 50400, 'çizilen: ' + all.length); t.ok(new Set(all.map(x => x[1])).size === 50400, 'benzersiz görüntü: ' + new Set(all.map(x => x[1])).size); t.ok(all.every(x => x[2] > 8400), 'boş sahne var');
t.done(`${all.length} çizim, ${new Set(all.map(x => x[1])).size} benzersiz, ${(Date.now() - t0) / 1000 | 0} sn`); process.exit(process.exitCode || 0);
