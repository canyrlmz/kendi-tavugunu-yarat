import * as T from 'three';
import { LAYERS, getLayer, compose } from './layers.js';
import { FOCUS } from './focus.js';

const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// Düz fotoğraf katmanlarına derinlik veren yüzeyler (dünya birimi; 100 piksel = 1)
const headZ = (x, y) => .92 * Math.max(0, 1 - (x / 2.35) ** 2 - ((y - 2.7) / 3.4) ** 2);
const nose = (x, y) => .17 * Math.exp(-((x / .24) ** 2) - ((y - 1.98) / .3) ** 2) + .07 * Math.exp(-((x / .18) ** 2)) * sm(1.9, 2.3, y) * (1 - sm(2.6, 3.1, y));
const DEPTH = {
  outfit: (x, y) => -.5 + .95 * (1 - (x / 5.4) ** 2) * (.55 + .45 * (1 - sm(-1, .6, y))),
  head: (x, y) => headZ(x, y) + nose(x, y), lids: headZ, hair: (x, y) => headZ(x, y) + .02, beard: (x, y) => headZ(x, y) + nose(x, y) + .01,
  glasses: (x, y) => headZ(x, y) + .1 * (1 - sm(1.1, 1.5, Math.abs(x))),
};
const HEAD_PIVOT = new T.Vector3(0, .1, -.3);
const SWEEP = .48;   // seçenek değişince neon tarama süresi (sn)
const VERT = 'attribute float cy; varying vec2 vUv; varying float vY; void main(){ vUv = uv; vY = cy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const FRAG = `precision mediump float; uniform sampler2D map; uniform float op, wipe, dir, res; varying vec2 vUv; varying float vY;
void main(){ vec4 t = texture2D(map, vUv) * op;
  if (dir != 0.) { float d = (wipe - vY) * dir; t *= smoothstep(-2., 2., d); t.rgb = min(t.rgb + vec3(.78, .42, 1.) * t.a * exp(-abs(d) / 16.) * .95, t.a); }
  float x = gl_FragCoord.x / res; gl_FragColor = t * smoothstep(0., .05, x) * smoothstep(0., .05, 1. - x); }`;   // dar ekranda omuzlar kenarda yumuşak biter

export class Stage {
  constructor(canvas, { calm = false } = {}) {
    this.canvas = canvas; this.calm = calm;
    const r = this.r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = T.LinearSRGBColorSpace; r.setClearColor(0, 0);
    this.dpr = Math.min(devicePixelRatio || 1, 2); r.setPixelRatio(this.dpr);
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(24, 1, 1, 100);
    this.root = new T.Group(); this.body = new T.Group(); this.head = new T.Group();
    this.head.position.copy(HEAD_PIVOT); this.root.add(this.body, this.head); this.scene.add(this.root);
    this.geo = {}; this.slots = {}; this.tex = new Map(); this.res = { value: 1 }; this.fading = []; this.texMax = 24;
    LAYERS.forEach((L, i) => { this.slots[L.id] = { L, order: 10 + i, mesh: null, opt: -1 }; });
    this.makeFx();
    this.view = { yaw: 0, pitch: 0, zoom: 1, y: 0 }; this.goal = { yaw: 0, pitch: 0, zoom: 1, y: 0 };
    this.look = [0, 0]; this.lookGoal = [0, 0]; this.userZoom = 1; this.nod = 0; this.spin = 0;
    this.blinkAt = 1.5; this.t = 0; this.last = 0; this.slow = 0; this.combo = null;
    this.bindInput();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas.parentElement); this.resize();
    r.setAnimationLoop(ms => this.frame(ms));
  }
  makeGeo(L, opt, [x0, y0, w, h]) {
    const key = L.id + opt; if (this.geo[key]) return this.geo[key];
    const nx = Math.max(4, Math.round(w / 26)), ny = Math.max(4, Math.round(h / 26)), g = new T.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position, cy = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const X = x0 + (p.getX(i) + .5) * w, Y = y0 + (.5 - p.getY(i)) * h, x = (X - 512) / 100, y = (700 - Y) / 100, z = DEPTH[L.id](x, y); cy[i] = Y;
      if (L.part === 'head') p.setXYZ(i, x - HEAD_PIVOT.x, y - HEAD_PIVOT.y, z - HEAD_PIVOT.z); else p.setXYZ(i, x, y, z);
    }
    g.setAttribute('cy', new T.BufferAttribute(cy, 1)); return this.geo[key] = g;
  }
  texture(key, img) {
    let t = this.tex.get(key);
    if (t) { this.tex.delete(key); this.tex.set(key, t); return t; }
    t = new T.Texture(img); t.colorSpace = T.NoColorSpace; t.anisotropy = 4; t.premultiplyAlpha = true; t.needsUpdate = true;
    this.tex.set(key, t);
    if (this.tex.size > this.texMax) for (const [k, v] of this.tex) {
      if (v === t || Object.values(this.slots).some(s => s.mesh?.material.uniforms.map.value === v) || this.fading.some(f => f.mesh.material.uniforms.map.value === v)) continue;
      v.dispose(); this.tex.delete(k); if (this.tex.size <= this.texMax) break;
    }
    return t;
  }
  makeMesh(s, opt) {
    const { L } = s, a = getLayer(L.id, opt); if (!a) return null;
    const mat = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
      uniforms: { map: { value: this.texture(L.id + opt, a.img) }, op: { value: 1 }, wipe: { value: 0 }, dir: { value: 0 }, res: this.res } });
    const m = new T.Mesh(this.makeGeo(L, opt, a.rect), mat); m.renderOrder = s.order; m.frustumCulled = false; m.userData.rect = a.rect;
    (L.part === 'head' ? this.head : this.body).add(m); return m;
  }
  setCombo(combo, { animate = true } = {}) {
    let changed = false;
    for (const s of Object.values(this.slots)) {
      const { L } = s, opt = L.cat ? combo[L.cat] : 0;
      if (s.opt === opt) continue;
      changed = true;
      const anim = animate && !this.calm && L.cat && s.opt >= 0, old = s.mesh;
      this.fading = this.fading.filter(f => { if (f.cat !== L.cat) return true; this.settle(f); return false; });
      s.opt = opt; s.mesh = this.makeMesh(s, opt);
      if (!anim) { if (old) this.drop(old); continue; }
      const ys = [old, s.mesh].filter(Boolean).flatMap(m => [m.userData.rect[1], m.userData.rect[1] + m.userData.rect[3]]), from = Math.min(...ys) - 40, to = Math.max(...ys) + 40;
      if (s.mesh) { s.mesh.renderOrder += .5; this.fading.push({ mesh: s.mesh, t: 0, out: false, cat: L.cat, from, to }); }
      if (old) this.fading.push({ mesh: old, t: 0, out: true, cat: L.cat, from, to });
      for (const f of this.fading) if (f.cat === L.cat) { f.mesh.material.uniforms.dir.value = f.out ? -1 : 1; f.mesh.material.uniforms.wipe.value = from; }
    }
    this.combo = { ...combo };
    if (changed && animate && !this.calm) { this.nod = 1; }
    return changed;
  }
  settle(f) { if (f.out) this.drop(f.mesh); else { f.mesh.material.uniforms.dir.value = 0; f.mesh.renderOrder = Math.floor(f.mesh.renderOrder); } }
  drop(m) { m.parent?.remove(m); m.material.dispose(); }

  makeFx() {
    // neon halka
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
    c.translate(256, 256);
    const g = c.createRadialGradient(0, 0, 30, 0, 0, 250); g.addColorStop(0, 'rgba(150,70,255,.55)'); g.addColorStop(.6, 'rgba(110,40,220,.16)'); g.addColorStop(1, 'rgba(90,30,200,0)');
    c.fillStyle = g; c.fillRect(-256, -256, 512, 512);
    const seg = (r, w, col, a, b, blur) => { c.shadowColor = '#a855ff'; c.shadowBlur = blur; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, a, b); c.stroke(); };
    seg(206, 5, '#d9b3ff', .2, 2.4, 22); seg(206, 5, '#d9b3ff', 2.7, 5.9, 22); seg(222, 2, 'rgba(190,120,255,.7)', 1, 3.6, 10); seg(190, 1.5, 'rgba(255,207,63,.85)', 4.2, 5.1, 8);
    for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283; c.shadowBlur = 0; c.strokeStyle = 'rgba(200,150,255,.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(Math.cos(a) * 232, Math.sin(a) * 232); c.lineTo(Math.cos(a) * (i % 6 ? 236 : 243), Math.sin(a) * (i % 6 ? 236 : 243)); c.stroke(); }
    const mat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, depthTest: false, depthWrite: false });
    mat.map.colorSpace = T.NoColorSpace;
    this.ring = new T.Mesh(new T.PlaneGeometry(10.6, 10.6), mat); this.ring.position.set(0, 1.9, -3); this.ring.renderOrder = 0; this.root.add(this.ring);
    // tozlar + patlama parçacıkları
    const N = this.N = 150, pos = new Float32Array(N * 3), col = new Float32Array(N * 3); this.pv = [];
    const pal = [[.72, .4, 1], [1, .81, .25], [1, .36, .78]];
    for (let i = 0; i < N; i++) {
      const dust = i < 46; pos.set(dust ? [(Math.random() - .5) * 10, Math.random() * 11 - 5, (Math.random() - .7) * 4] : [0, -99, 0], i * 3);
      col.set(pal[dust ? 0 : i % 3], i * 3); this.pv.push({ dust, v: [0, .1 + Math.random() * .25, 0], life: 0 });
    }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3)); pg.setAttribute('color', new T.BufferAttribute(col, 3));
    const dot = document.createElement('canvas'); dot.width = dot.height = 32; const d = dot.getContext('2d'), dg = d.createRadialGradient(16, 16, 0, 16, 16, 16);
    dg.addColorStop(0, '#fff'); dg.addColorStop(.35, 'rgba(255,255,255,.7)'); dg.addColorStop(1, 'rgba(255,255,255,0)'); d.fillStyle = dg; d.fillRect(0, 0, 32, 32);
    this.pts = new T.Points(pg, new T.PointsMaterial({ size: .16, map: new T.CanvasTexture(dot), vertexColors: true, transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending }));
    this.pts.renderOrder = 50; this.pts.frustumCulled = false; pg.setDrawRange(46, N - 46);
    // tozlar karakterin arkasında kalır; aynı tampon, ayrı aralık
    const bg = new T.BufferGeometry(); bg.setAttribute('position', pg.attributes.position); bg.setAttribute('color', pg.attributes.color); bg.setDrawRange(0, 46);
    this.dust = new T.Points(bg, this.pts.material); this.dust.renderOrder = 1; this.dust.frustumCulled = false; this.scene.add(this.dust, this.pts);
  }
  burst(cat, n = 34) {
    if (this.calm) return;
    const [x, y, sx] = { h: [0, 4.7, 2.6], g: [0, 2.9, 2.6], b: [0, 1.1, 2], c: [0, -1.8, 7], all: [0, 1, 5] }[cat] || [0, 1, 3];
    const p = this.pts.geometry.attributes.position; let k = 0;
    for (let i = 46; i < this.N && k < n; i++) {
      const q = this.pv[i]; if (q.life > 0) continue; k++;
      const a = Math.random() * 6.283, s = 1.5 + Math.random() * 3.5;
      p.setXYZ(i, x + (Math.random() - .5) * sx, y + (Math.random() - .5), 1.8); q.v = [Math.cos(a) * s, Math.sin(a) * s + 1.5, Math.random()]; q.life = .6 + Math.random() * .6;
    }
  }
  focus(cat) { this.focusCat = cat; this.userZoom = 1; }
  zoomBy(f) { this.userZoom = Math.min(2.4, Math.max(.8, this.userZoom * f)); }
  resetView() { this.goal.yaw = this.goal.pitch = 0; this.userZoom = 1; }
  reveal() { this.resetView(); if (!this.calm) { this.spin = 1; this.burst('all', 100); } }

  bindInput() {
    const el = this.canvas, pts = new Map(); let pinch = 0;
    const move = e => {
      const b = el.getBoundingClientRect();
      if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse') this.lookGoal = [((e.clientX - b.left) / b.width - .5) * 2, ((e.clientY - b.top) / b.height - .4) * 2]; return; }
      const p = pts.get(e.pointerId), dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) {
        this.goal.yaw = Math.max(-.36, Math.min(.36, this.goal.yaw + dx * .004)); this.goal.pitch = Math.max(-.16, Math.min(.16, this.goal.pitch + dy * .0025));
      } else if (pts.size === 2) {
        const [a, c] = [...pts.values()], d = Math.hypot(a[0] - c[0], a[1] - c[1]); if (pinch) this.zoomBy(d / pinch); pinch = d;
      }
    };
    el.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch {} pinch = 0; });
    el.addEventListener('pointermove', move);
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { pts.delete(e.pointerId); pinch = 0; });
    el.addEventListener('pointerleave', () => { this.lookGoal = [0, 0]; });
    el.addEventListener('wheel', e => { e.preventDefault(); this.zoomBy(Math.exp(-e.deltaY * .0012)); }, { passive: false });
    el.addEventListener('dblclick', () => this.resetView());
  }
  resize() {
    const p = this.canvas.parentElement, w = p.clientWidth, h = p.clientHeight; if (!w || !h) return;
    this.r.setSize(w, h, false); this.res.value = this.canvas.width; this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.snap = true;
  }
  frame(ms) {
    const raw = (ms - this.last) / 1000; this.last = ms; const dt = Math.min(.05, Math.max(0, raw)); this.t += dt; const t = this.t;
    // yavaş cihazda çözünürlüğü düşür
    if (raw < .25) { this.slow = this.slow * .97 + raw * .03; if (this.slow > .024 && this.dpr > 1 && t > 3) { this.dpr = Math.max(1, this.dpr - .25); this.r.setPixelRatio(this.dpr); this.resize(); this.slow = .012; } }
    const k = 1 - Math.exp(-dt * 7), v = this.view, g = this.goal;
    const asp = this.cam.aspect, fullH = Math.max(10.7, 8 / asp), f = FOCUS[this.focusCat] || FOCUS.all;
    g.zoom = f.zoom * this.userZoom; const H = fullH / g.zoom, bottom = -4.5;
    g.y = Math.max(bottom + H / 2, Math.min(f.y ?? 99, bottom + H / 2 + (g.zoom - 1) * 9)); if (g.zoom <= 1) g.y = bottom + H / 2;
    for (const n of ['yaw', 'pitch', 'zoom', 'y']) v[n] += (g[n] - v[n]) * (this.snap ? 1 : k); this.snap = false;
    const vis = fullH / v.zoom; this.cam.position.set(0, v.y, vis / 2 / Math.tan(this.cam.fov * Math.PI / 360) + .6); this.cam.lookAt(0, v.y, 0);
    this.look = this.look.map((a, i) => a + (this.lookGoal[i] - a) * k);
    const m = this.calm ? 0 : 1; this.nod *= Math.exp(-dt * 5); this.spin *= Math.exp(-dt * 2.2);
    this.root.rotation.set(v.pitch, v.yaw + Math.sin(this.spin * 9) * this.spin * .5, 0);
    const br = Math.sin(t * 1.7) * m;
    this.body.scale.set(1 + br * .0035, 1 + br * .006, 1); this.body.position.y = br * .012;
    this.head.position.y = HEAD_PIVOT.y + br * .03;
    this.head.rotation.set(this.look[1] * .07 + Math.sin(t * .9) * .012 * m + Math.sin(this.nod * 6) * this.nod * .06, this.look[0] * .16 + Math.sin(t * .55) * .045 * m, Math.sin(t * .7 + 1) * .012 * m);
    // göz kırpma
    const lids = this.slots.lids.mesh;
    if (t > this.blinkAt + .17) this.blinkAt = t + 1.8 + Math.random() * 3.4;
    const bl = t > this.blinkAt && m ? Math.sin((t - this.blinkAt) / .17 * Math.PI) : 0;
    if (lids) { lids.visible = bl > .02; lids.material.uniforms.op.value = Math.min(1, bl * 1.3); }
    this.blink = bl;
    // geçişler: eski ve yeni katman aynı tarama çizgisinde yer değiştirir
    this.fading = this.fading.filter(o => {
      o.t += dt / SWEEP; const u = Math.min(1, o.t), e = u * u * (3 - 2 * u); o.mesh.material.uniforms.wipe.value = o.from + (o.to - o.from) * e;
      if (u < 1) return true; this.settle(o); return false;
    });
    this.ring.rotation.z = t * .12 * m; const s = 1 + Math.sin(t * 1.3) * .012 * m; this.ring.scale.set(s, s, 1);
    const p = this.pts.geometry.attributes.position;
    this.pv.forEach((q, i) => {
      if (q.dust) { let y = p.getY(i) + q.v[1] * dt * m; if (y > 6.5) y = -5.6; p.setY(i, y); return; }
      if (q.life <= 0) return; q.life -= dt; q.v[1] -= 5 * dt;
      if (q.life <= 0) p.setXYZ(i, 0, -99, 0); else p.setXYZ(i, p.getX(i) + q.v[0] * dt, p.getY(i) + q.v[1] * dt, p.getZ(i) + q.v[2] * dt);
    }); p.needsUpdate = true;
    this.r.render(this.scene, this.cam);
  }
}

// WebGL açılamazsa: aynı katmanlar 2B tuvalde, animasyonsuz
export class FlatStage {
  constructor(canvas) { this.canvas = canvas; this.flat = true; new ResizeObserver(() => this.draw()).observe(canvas.parentElement); }
  setCombo(c) { this.combo = { ...c }; this.draw(); return true; }
  draw() {
    const p = this.canvas.parentElement, d = Math.min(devicePixelRatio || 1, 2), w = p.clientWidth * d, h = p.clientHeight * d; if (!w || !this.combo) return;
    this.canvas.width = w; this.canvas.height = h; const x = this.canvas.getContext('2d'), k = Math.min(h / 1090, w / 800);
    compose(x, this.combo, w / 2 - 512 * k, h - 1150 * k, 1024 * k);
  }
  focus() {} zoomBy() {} resetView() {} reveal() {} burst() {}
}
