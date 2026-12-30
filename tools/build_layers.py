"""Aynı pozda üretilmiş stüdyo karelerini oyunun saydam katmanlarına ayırır.
Kullanım: python tools/build_layers.py KARELER_KLASORU src/assets/layers
Kareler: base (gözlüksüz, tıraşlı, buzz), shut (göz kapalı), v1..v10 (seçenekler), n1,n8,n9,n10 (gözlüksüz halleri)."""
import cv2, numpy as np, sys, os, json
from concurrent.futures import ThreadPoolExecutor
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
W, H = 1024, 1280
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
DY = {'v1': .25, 'v2': .3, 'v4': .5, 'v5': .5, 'v8': .25, 'v10': .2}      # ölçülen piksel altı kayma
def load(n):
    im = cv2.resize(cv2.imread(f'{SRC}/{n}.jpg')[:, 2:-2], (W, H), interpolation=cv2.INTER_LANCZOS4)
    if n in DY: im = cv2.warpAffine(im, np.float32([[1, 0, 0], [0, 1, DY[n]]]), (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    return im.astype(np.float32)
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
blur = lambda m, s: cv2.GaussianBlur(m, (0, 0), s)
def poly(pts, s=0):
    m = np.zeros((H, W), np.float32); cv2.fillPoly(m, [np.int32(np.array(pts) * 8)], 1.0, cv2.LINE_AA, 3)
    return blur(m, s) if s else m
ell = lambda k: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1))

def backdrop(C):
    """Gri stüdyo zeminini düşük dereceli yüzeyle kestirir."""
    s = 8; c = cv2.resize(C, (W // s, H // s), interpolation=cv2.INTER_AREA); h, w = c.shape[:2]
    v, u = np.mgrid[0:h, 0:w]; u = u / w * 2 - 1; v = v / h * 2 - 1
    X = np.stack([np.ones_like(u), u, v, u * v, u * u, v * v, u * u * v, u * v * v, u**3, v**3], -1).reshape(-1, 10)
    ok = ((v < -.82) | ((abs(u) > .78) & (v < 0)) | ((abs(u) > .9) & (v < .45)) | (abs(u) > .975)).reshape(-1); zone = ok | (((abs(u) > .3) & (v < -.1)) | (abs(u) > .86)).reshape(-1); Y = c.reshape(-1, 3)
    for _ in range(6):
        k = np.linalg.lstsq(X[ok], Y[ok], rcond=None)[0]; ok = (np.abs(X @ k - Y).max(1) < 5) & zone
    V, U = np.mgrid[0:H, 0:W]; U = U / W * 2 - 1; V = V / H * 2 - 1
    XX = np.stack([np.ones_like(U), U, V, U * V, U * U, V * V, U * U * V, U * V * V, U**3, V**3], -1)
    P = (XX @ k).astype(np.float32)
    return P

TORSO = [(400, 700), (330, 735), (200, 800), (140, 875), (105, 985), (84, 1130), (84, 1215), (944, 1215), (940, 1130), (918, 985), (884, 875), (824, 800), (700, 735), (625, 700)]
def cloth(C, D, m, extra=None):
    """Beyaz/krem kumaş gri zemine yakın: kenarı renk + kenar bilgisiyle (GrabCut) bul, sonra pürüzünü al."""
    y0 = 560; sub = slice(y0, H, 2), slice(0, W, 2); d = blur(np.abs(blur(D, 1.5)).max(2), 1)
    g = np.where(m > 0, cv2.GC_PR_FGD, cv2.GC_PR_BGD).astype(np.uint8)
    solid = cv2.erode(((d > 40) & (m > 0)).astype(np.uint8), ell(4)); g[solid > 0] = cv2.GC_FGD; g[poly(TORSO) > .5] = cv2.GC_FGD
    near = cv2.dilate(m, ell(26)); g[(near == 0)] = cv2.GC_BGD; g[(cv2.dilate((d > 5).astype(np.uint8), ell(7)) == 0) & (poly(TORSO) < .5)] = cv2.GC_BGD
    if extra is not None:                                       # elle verilen omuz hattı: içi kumaş, dışı zemin
        left = xx < 420; e = (poly(extra) > .5).astype(np.uint8); g[(cv2.erode(e, ell(3)) > 0) & left] = cv2.GC_FGD; g[(cv2.dilate(e, ell(4)) == 0) & left & (yy > 600)] = cv2.GC_BGD
    rim = (xx < 7) | (xx > W - 8); g[rim & (d < 24)] = cv2.GC_BGD
    # kontrastı artırılmış fark görüntüsünde böl
    im = np.clip(128 + D * 2.2, 0, 255).astype(np.uint8)[sub]; gs = g[sub].copy()
    cv2.setRNGSeed(1); cv2.grabCut(im, gs, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
    k = ((gs == 1) | (gs == 3)).astype(np.uint8); k = cv2.morphologyEx(cv2.morphologyEx(k, cv2.MORPH_CLOSE, ell(4)), cv2.MORPH_OPEN, ell(3))
    if extra is not None:
        z = np.pad(k, 60, mode='edge'); z = cv2.morphologyEx(z, cv2.MORPH_CLOSE, ell(45))[60:-60, 60:-60]; k[110:] = z[110:]
    n, lab, st, _ = cv2.connectedComponentsWithStats(k); k = (lab == 1 + np.argmax(st[1:, 4])).astype(np.float32)
    k = cv2.copyMakeBorder(k, 12, 12, 12, 12, cv2.BORDER_REPLICATE); k = blur(k, 2.6)[12:-12, 12:-12]
    k = cv2.resize(k, (W, H - y0), interpolation=cv2.INTER_CUBIC); out = m.copy(); out[y0 + 30:] = (k > .5)[30:]; return out

def person(C, band=4, body=False, wild=False, extra=None):
    """Bilinen zeminden kişi maskesi + renk temizliği."""
    Bg = backdrop(C); D = C - Bg; mag = np.abs(D).max(2); m = (blur(mag, .8) > 11).astype(np.uint8)
    m |= (np.abs(blur(D, 1.2) - blur(D, 1.2).mean(2, keepdims=True)).max(2) > 5).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, ell(1)); m[-3:] = m[-4]
    n, lab, st, _ = cv2.connectedComponentsWithStats(m); m = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    if body: m = cloth(C, D, m, extra)
    hole = 1 - m; n, lab, st, _ = cv2.connectedComponentsWithStats(hole)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if x > 0 and y > 0 and x + w < W and a < 60000 and not (y > 900): m[lab == i] = 1
    # saç: çekirdek yalnızca koyu/dolu pikseller; teller arasındaki zemin saydam kalır
    low = np.where(((xx > 343) & (xx < 363) | (xx > 652) & (xx < 672)) & (yy < 424), 999, 560 if wild else 408)
    strict = cv2.erode(((mag > 62) & (m > 0)).astype(np.uint8), ell(2)); deep = cv2.erode(m, ell(26 if wild else 15))
    core = np.where(yy < low, np.maximum(deep, strict), cv2.erode(m, ell(band), borderType=cv2.BORDER_REPLICATE)).astype(np.uint8); outer = cv2.dilate(m, ell(3))
    src = (core > 0) & ((yy >= low) | (C.mean(2) < (105 if wild else 125))); src = src if src.any() else core > 0
    _, lab = cv2.distanceTransformWithLabels(1 - src.astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(src); lut = np.zeros((lab.max() + 1, 3), np.float32); lut[lab[ys, xs]] = C[ys, xs]
    w = blur(src.astype(np.float32), 5)[..., None]; near = blur(C * src[..., None], 5) / np.maximum(w, 1e-3); t = sm(.02, .12, w)
    F = near * t + blur(lut[lab], 3) * (1 - t); V = F - Bg; den = (V * V).sum(2)
    a = np.clip((D * V).sum(2) / np.maximum(den, 1), 0, 1); geo = blur(m.astype(np.float32), 1.0)
    trust = sm(20**2, 45**2, den); a = a * trust + geo * (1 - trust); raw = a
    a = np.where(yy < low, np.clip((a - .1) / .74, 0, 1), np.clip((a - .07) / .9, 0, 1)); a = np.where(core > 0, 1, np.where(outer > 0, a, 0)).astype(np.float32)
    A = np.clip(raw, 0, 1)[..., None]; est = np.clip((C - (1 - A) * Bg) / np.maximum(A, .05), 0, 255); q = sm(.35, .9, A)
    est = np.where((yy < low)[..., None], np.minimum(est, F * 1.18 + 6), est)
    col = np.where(core[..., None] > 0, C, est * q + F * (1 - q))
    return a, col

def over(C, B, lo=6, hi=18, boost=1.5, s=.7):
    """C = a*F + (1-a)*B eşitliğini sağlayan en küçük saydamlık."""
    d = C - B; g = sm(lo, hi, blur(np.abs(d).max(2), s)); d = d * g[..., None]; T = B + d
    a = np.maximum(np.where(d < 0, -d / np.maximum(B, 1), 0), np.where(d > 0, d / np.maximum(255 - B, 1), 0)).max(2)
    a = np.clip(a * boost, 0, 1); A = a[..., None]
    return a, np.clip(np.where(A > .004, (T - (1 - A) * B) / np.maximum(A, .004), T), 0, 255)

meta = {}
def save(name, a, col):
    a = np.clip(a, 0, 1).astype(np.float32); a[a < .012] = 0
    ys, xs = np.nonzero(a > 0); x0, y0, x1, y1 = max(0, xs.min() - 2) // 2 * 2, max(0, ys.min() - 2) // 2 * 2, min(W, xs.max() + 3), min(H, ys.max() + 3)
    k = (a > 0).astype(np.uint8); far = cv2.dilate(k, ell(6)) == 0; c = col.copy(); c[far] = col[k > 0].mean(0)
    im = np.dstack([np.clip(c, 0, 255), a * 255])[y0:y1, x0:x1].round().astype(np.uint8)
    cv2.imwrite(f'{OUT}/{name}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 94 if name in ('head', 'lids') or name[:4] == 'hair' else 88]); meta[name] = [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]

STRIPE = [(420, 590), (386, 594), (372, 640), (350, 674), (272, 708), (184, 748), (138, 775), (107, 814), (86, 874), (64, 983), (42, 1092), (25, 1190), (14, 1280), (420, 1280)]
names = ['base', 'shut'] + [f'v{i}' for i in range(1, 11)] + ['n1', 'n8', 'n9', 'n10']
with ThreadPoolExecutor(4) as ex: I = dict(zip(names, ex.map(load, names)))
O_SRC = ['v6', 'v2', 'v3', 'v4', 'v5', 'n1', 'v7', 'n8']
need = ['base', 'n1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'n8', 'n9', 'n10']
with ThreadPoolExecutor(4) as ex: P = dict(zip(need, ex.map(lambda n: person(I[n], body=n in O_SRC, wild=n == 'n9', extra=STRIPE if n == 'v7' else None), need)))
B = I['base']; Ab, Cb = P['base']

JAW = [(375, 520), (382, 546), (393, 576), (409, 601), (430, 620), (455, 634), (480, 643), (510, 647), (540, 645), (566, 637), (590, 623), (612, 603), (630, 578), (642, 546), (650, 520)]
headM = poly([(300, 80)] + [(300, 540), (370, 540)] + JAW + [(655, 540), (730, 540), (730, 80)])
LINE = [(250, 407), (349, 407), (357, 418), (367, 432), (371, 400), (371, 345), (375, 303), (386, 277), (406, 264), (440, 264), (475, 277), (500, 279), (530, 270), (580, 260), (605, 257), (621, 267), (640, 291), (650, 312), (655, 342), (655, 400), (657, 432), (664, 416), (672, 405), (780, 405)]
hairM = poly([(250, 40)] + LINE + [(780, 40)])

# --- baş: saç bölgesi boş bırakılır, orayı her zaman bir saç katmanı doldurur
inner = blur(cv2.erode(hairM, ell(5)), 2.5)
save('head', Ab * blur(headM, 1.3) * (1 - inner), Cb)
eye = np.maximum(poly([(398, 402), (420, 388), (462, 388), (488, 408), (482, 428), (440, 438), (406, 430)], 4), poly([(536, 408), (560, 388), (604, 388), (628, 402), (620, 430), (584, 438), (542, 428)], 4))
save('lids', eye, I['shut'])

# --- saç
H_SRC = ['n1', 'v2', 'v3', 'v4', 'v5', 'base', 'v7', 'n8', 'n9', 'n10']
def hair(i):
    n = H_SRC[i]; C = I[n]; a, col = P[n]
    if n[0] == 'v':                                             # favori altında gözlük sapı var: orada temel kareye geç
        t = sm(378, 392, yy); a = a * (1 - t) + Ab * t; col = col * (1 - t[..., None]) + Cb * t[..., None]; C = C * (1 - t[..., None]) + B * t[..., None]
    zone = blur(cv2.dilate(hairM, ell(4)), 2.5) * (1 - sm(424, 440, yy) if n not in ('n9',) else 1 - sm(424, 440, yy))
    lim = {'n9': 1 - sm(585, 600, yy), 'n8': 1 - sm(425, 440, yy)}.get(n, 1 - sm(352, 372, yy)) * (1 - poly([(392, 372), (512, 366), (636, 372), (640, 640), (384, 640)], 5))
    ao, co = over(C, B, 10, 24); ao = ao * lim
    side = a * (1 - Ab) * lim                                   # baş siluetinin dışına taşan saç
    s = ao * Ab + side; cs = (co * (ao * Ab)[..., None] + col * side[..., None]) / np.maximum(s, 1e-4)[..., None]
    o = a * zone; A = o + s * (1 - zone); c = (col * o[..., None] + cs * (s * (1 - zone))[..., None]) / np.maximum(A, 1e-4)[..., None]
    save(f'hair{i}', A, c)

# --- sakal
B_SRC = ['n1', 'v2', 'v3', 'v4', 'v5']
def beard(i):
    n = B_SRC[i]; C = I[n]; a, col = P[n] if n in P else P['base']
    low = 676 if i == 0 else 664
    r = poly([(352, 436), (384, 436), (398, 500), (430, 512), (596, 512), (630, 500), (644, 436), (674, 436), (668, 540), (640, 590), (618, 625), (590, low - 12), (540, low), (480, low), (432, low - 12), (404, 625), (384, 590), (358, 540)], 4)
    if i in (1, 2): r = r * sm(470, 484, yy)                    # bu karelerde yanakta gözlük çerçevesi var
    if i == 3: r = poly([(405, 585), (430, 566), (596, 566), (622, 585), (600, 650), (545, low + 4), (480, low + 4), (425, 650)], 4)
    if i == 4: r = poly([(410, 520), (470, 508), (512, 520), (556, 508), (616, 520), (616, 572), (512, 560), (410, 572)], 4)
    ear = np.maximum(poly([(330, 400), (374, 410), (376, 524), (368, 545), (330, 545)], 2), poly([(700, 400), (656, 410), (650, 520), (660, 545), (700, 545)], 2))
    ao, co = over(C, B, 7, 20); jaw = sm(495, 505, yy) * (1 - sm(585, 600, yy) if i == 0 else 1 - sm(545, 575, yy)); ao = ao * (1 - sm(578, 590, yy) * (1 - sm(392, 400, xx) * (1 - sm(626, 634, xx)))) if i else ao
    side = sm(.25, .75, a) * (1 - Ab) * jaw; s = ao * Ab + side
    c = (co * (ao * Ab)[..., None] + col * side[..., None]) / np.maximum(s, 1e-4)[..., None]
    save(f'beard{i}', s * r * (1 - ear), c)

# --- gözlük: çerçeve, cam, yansıma ve yüzdeki gölgesi
G_REF = {0: 'n1', 7: 'n8', 8: 'n9', 9: 'n10'}
def glasses(i):
    C = I[f'v{i+1}']; R = I[G_REF.get(i, 'base')]
    r = np.maximum(poly([(384, 384), (440, 374), (512, 378), (590, 374), (644, 384), (648, 440), (632, 490), (590, 506), (440, 506), (396, 490), (380, 440)], 3),
                   np.maximum(poly([(354, 392), (392, 384), (392, 430), (356, 424)], 1.5), poly([(674, 392), (636, 384), (636, 430), (672, 424)], 1.5)))
    a, c = over(C, R, 5, 14, 1.35, .5); save(f'glasses{i}', a * r, c)

# --- kıyafet: boyun dahil; çenenin altı boyun rengiyle doldurulur ki baş oynayınca boşluk kalmasın
FIX = {'n1': (400, 630, 694), 'v2': (402, 628, 694), 'v3': (424, 604, 694), 'v4': (424, 600, 684), 'v5': (428, 598, 678)}
cut = np.array([np.interp(x, [p[0] for p in JAW], [p[1] for p in JAW]) for x in range(W)], np.float32)
def outfit(i):
    n = O_SRC[i]; a, col = P[n]; col = col.copy()
    top = {'n1': 650, 'v2': 616, 'v4': 606, 'v5': 590}.get(n, 585); t = (1 - sm(top - 14, top, yy)); a = a * (1 - t) + Ab * t; col = col * (1 - t[..., None]) + Cb * t[..., None]
    if n in FIX:                                                # başka karenin sakalı boyuna bulaşmasın
        x0, x1, y1 = FIX[n]; w = (sm(x0, x0 + 10, xx) * (1 - sm(x1 - 10, x1, xx)) * (1 - sm(y1 - 22, y1, yy)))[..., None]; col = col * (1 - w) + B * w
    X = np.arange(W); yc = np.clip(cut, 0, H - 1).astype(int); st = np.stack([col[np.minimum(yc + k, H - 1), X] for k in range(-3, 9)]); row = blur(np.take_along_axis(st, st.sum(2).argsort(0)[2][None, :, None], 0), 4)[0]
    inn = blur(cv2.erode(headM, ell(4)), 1.5); t = (inn * (xx > 392) * (xx < 634))[..., None]
    fade = np.clip((cut[None] - yy) / 90, 0, 1)[..., None]; col = col * (1 - t) + (row[None] * (1 - .25 * fade)) * t
    neck = sm(545, 560, yy) * sm(396, 402, xx) * (1 - sm(626, 632, xx))
    A = a * (1 - inn) + inn * neck * (yy > 540)
    A = A * np.maximum(sm(570, 584, yy), inn * sm(520, 545, yy)) * (sm(0, 7, xx) * (1 - sm(W - 8, W - 1, xx))) * (yy < 1244)
    save(f'outfit{i}', A, col)

with ThreadPoolExecutor(4) as ex:
    for f in [ex.submit(fn, i) for fn, k in ((hair, 10), (beard, 5), (glasses, 10), (outfit, 8)) for i in range(k)]: f.result()
ids = sorted(meta)                                              # oyunun okuduğu liste: görsel + tuvaldeki yeri
with open(f'{OUT}/index.js', 'w', encoding='utf8', newline='\n') as f:
    f.write('// tools/build_layers.py üretir; elle değiştirme\n' + ''.join(f"import {n} from './{n}.webp';\n" for n in ids))
    f.write('export default {\n' + ''.join(f'  {n}: [{n}, {meta[n]}],\n' for n in ids) + '};\n')
print(len(meta), 'katman', round(sum(os.path.getsize(f'{OUT}/{n}.webp') for n in meta) / 1024), 'KB')
