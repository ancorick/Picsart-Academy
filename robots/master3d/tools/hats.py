"""The wardrobe's hats and hair: see wardrobe.py"""
import numpy as np
from geo import P, A, nrm, smin, smax, lathe, fillet, dens, frame, slope, closed_strip, vnormals, grad, ell, tube, rcone, leg_f, hand_f
from wardrobe import *
from wardrobe import T, H, sm, bump


# ---------- 31. the cap ----------
HOLE = (0, .030)          # the antenna's foot


def cap():
    o = {}; ln = lambda y: 1.812 - .045 * sm((y + .10) / .60)       # its lower edge: over the visor, a little lower behind
    az = lambda p: np.arctan2(p[..., 0], -(p[..., 1] - .02))

    def shell(p):
        z = p[..., 2]; k = sm((z - 1.80) / .22); return H.f(p) - .022 - .032 * k * sm((2.30 - z) / .10) - .014 * bump(z - 2.00, .10) * (1 + .7 * sm(-p[..., 1] / .4))

    def crown(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; a = az(p); r = np.hypot(x - HOLE[0], y - HOLE[1]); f = shell(p)
        s = (a * 6 / (2 * np.pi) + .5) % 1 - .5; seam = .0060 * bump(s * 2 * np.pi / 6 * np.maximum(r, .08), .0060) * sm((r - .10) / .03)
        rows = .0022 * bump((np.abs(s) * 2 * np.pi / 6 * np.maximum(r, .08)) - .017, .0032) * sm((r - .12) / .03)
        band = .0030 * bump(z - ln(y) - .040, .0035)
        eye = np.minimum.reduce([np.hypot((np.abs(a) - k) * .55, z - 1.985) for k in (np.pi / 3 * 1. , np.pi * 2 / 3)]); eye = .010 * sm((.011 - eye) / .004)
        d = f + seam + rows + band + eye
        up = z - ln(y); hole = np.where(y > 0, (np.hypot(x / .165, (up - .046) / .125) - 1) * .125, 9.); hole = np.maximum(hole, .046 - up)      # the opening behind, over its strap
        d = d - .006 * bump(hole - .012, .008) * (y > 0)
        return np.maximum(smax(smax(smax(d, -up, .012), .093 - r, .010), -hole, .008), -.010 - H.f(p))
    o['Crown'] = (mesh(crown, (-.72, -.72, 1.73), (.72, .72, 2.26), .0055), None, 'twill', 0)
    # the round eyelet the antenna stands in
    b = A(HOLE[0], HOLE[1], 2.170); t = np.linspace(0, 2 * np.pi, 65)[:-1]; q, n = lie(shell, np.stack([b[0] + .097 * np.cos(t), b[1] + .097 * np.sin(t), 0 * t + 2.21], -1), .000)
    o['Eyelet'] = (along(q, A(0, 0, 1), .0125, .0100, 16, closed=True), None, 'twill', 0)

    # the peak
    def peak(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; e0 = -.45; n = 2.5
        r = (np.abs(x / .425) ** n + np.abs(np.minimum(y - e0, 0) / .470) ** n) ** (1 / n); d = (r - 1) * .42
        u = np.clip((e0 - y) / .47, 0, 1.2); zc = 1.836 - .085 * u ** 1.5 - .42 * x * x * (1 - .25 * u) * sm(H.f(p) / .13)      # (at the crown it is at the crown's edge all along)
        rows = sum(.0022 * bump(d + k, .0035) for k in (.030, .058, .086, .114))
        return np.maximum(smax(d, np.abs(z - zc) - .0135 + rows * (z > zc), .012), -.004 - H.f(p))
    o['Peak'] = (mesh(peak, (-.46, -.96, 1.64), (.46, -.36, 1.87), .0046), None, 'twill', 0)
    # a small badge in front, sewn on: PA
    f0 = lambda p: shell(p)
    g = letters('PA', .134, .032)

    def badge(grow, up):
        def f(p):
            d = g(p[..., 0], p[..., 2] - 1.950) - grow; f = f0(p); return np.maximum(smax(f - up, d, .005), np.maximum(-.006 - f, p[..., 1]))
        return mesh(f, (-.19, -.76, 1.84), (.19, -.40, 2.06), .0032)
    o['Badge'] = (badge(0., .0115), None, 'cotton', 0); o['Edging'] = (badge(.0115, .0065), None, 'navy', 0)
    return o


# ---------- what the hats are made of ----------
az = lambda p: np.arctan2(p[..., 0], -(p[..., 1] - .02))      # the way round the head, 0 in front
rr = lambda p: np.hypot(p[..., 0] - HOLE[0], p[..., 1] - HOLE[1])
LO, HI = (-.80, -.80, 1.66), (.80, .80, 2.34)


def fluff(c, r, n=260, seed=1, squash=1.):
    """a ball of soft tufts"""
    g = np.random.default_rng(seed); k = np.arange(n) + .5; f = np.arccos(1 - 2 * k / n); t = np.pi * (1 + 5 ** .5) * k; d = np.stack([np.cos(t) * np.sin(f), np.sin(t) * np.sin(f), np.cos(f)], -1) + g.normal(0, .05, (n, 3)); d = nrm(d); R = r * (1 + g.uniform(-.09, .07, n))

    def ball(p):
        q = p - A(*c); q = q * A(1, 1, 1 / squash); l = np.linalg.norm(q, axis=-1); u = q / np.maximum(l, 1e-6)[..., None]; i = np.argmax(u @ d.T, -1); a = np.arccos(np.clip((u * d[i]).sum(-1), -1, 1)); return l - R[i] + r * 1.15 * a ** 1.5
    return mesh(ball, A(*c) - r * 1.2, A(*c) + r * 1.2, .0048, relax=2)


# ---------- 32. the woollen hat ----------
def beanie():
    o = {}; ln = lambda y: 1.812 - .050 * sm((y + .05) / .55)

    def crown(p):
        z = p[..., 2]; r = rr(p); a = az(p); g = H.f(p) - .046 - .040 * sm((z - 1.9) / .2) * sm((2.32 - z) / .12); n = 26; w = 2 * np.pi / n * np.maximum(r, .09)
        rib = np.abs((a * n / (2 * np.pi)) % 1 - .5) * w; f = g + .0095 * np.exp(-(rib / .0085) ** 2) * sm((r - .10) / .06) + .0016 * np.cos(z * 250 + 3 * np.cos((a * n) % (2 * np.pi)))
        return np.maximum(smax(smax(f, ln(p[..., 1]) + .03 - z, .012), .094 - r, .014), -.008 - H.f(p))
    o['Crown'] = (mesh(crown, LO, HI, .0056, relax=4), None, 'knit', 0)

    def cuff(p):
        z = p[..., 2]; a = az(p); u = z - ln(p[..., 1]); n = 58; rib = .0062 * np.cos(n * a); return np.maximum(smax(H.f(p) - .082 - rib - .006 * bump(u - .08, .05), np.abs(u - .078) - .078, .026), -.008 - H.f(p))
    o['Cuff'] = (mesh(cuff, LO, HI, .0052, relax=4), None, 'knit', 0)
    o['Pompom'] = (fluff((0, .285, 2.285), .150, 520), None, 'fur', 0)
    return o


# ---------- 33. the bucket hat ----------
def panama():
    o = {}; z0 = 1.862

    def shell(p):      # straight walls going in a little, a flat top
        z = p[..., 2]; w = np.interp(z, [1.80, 1.90, 2.05, 2.24], [.648, .628, .592, .535]); q = (np.abs(p[..., 0] / w) ** 2.2 + np.abs((p[..., 1] - .012) / (w * .945)) ** 2.2) ** (1 / 2.2); return smax(np.minimum((q - 1) * w * .96, H.f(p) - .024), z - 2.226, .055)

    def crown(p):
        z = p[..., 2]; r = rr(p); a = az(p); f = shell(p); top = np.abs(r - .455); rows = .0060 * bump(top, .0055) * (z > 2.15) + .0020 * (bump(top - .020, .003) + bump(z - z0 - .045, .003)); s = np.abs((a / np.pi * 1. + .5) % 1 - .5) * np.pi * np.maximum(r, .1); rows += .0045 * bump(s, .0050) * (z < 2.12)
        return np.maximum(smax(smax(f + rows, z0 - .01 - z, .008), .094 - r, .012), -.008 - H.f(p))
    o['Crown'] = (mesh(crown, LO, HI, .0052, relax=4), None, 'twill', 0)

    def brim(p):
        z = p[..., 2]; k = H.f(p); a = az(p); wave = .008 * np.sin(3 * a + .7); zc = z0 + .006 - .60 * np.maximum(k - .03, 0) - .5 * np.maximum(k - .03, 0) ** 2 + wave * sm(k / .15); d = np.abs(z - zc) - .0130; rows = sum(.0024 * bump(k - q, .0034) for q in (.062, .088, .114, .140, .166))
        return np.maximum(smax(d + rows * (z > zc), k - .190, .014), -.006 - k)
    o['Brim'] = (mesh(brim, (-.90, -.90, 1.64), (.90, .90, 1.93), .0052, relax=4), None, 'twill', 0)
    ey = [];      # two eyelets at each side
    for q in (-1, 1):
        for b in (-.14, .0):
            p, n = lie(shell, [(q * .60, b, 1.955)], .002); x, y, _ = frame(n[0]); t = np.linspace(0, 2 * np.pi, 25)[:-1]; ey.append(along(p[0] + .013 * (np.cos(t)[:, None] * x + np.sin(t)[:, None] * y), n[0], .0050, .0045, 8, closed=True))
    o['Eyelets'] = (join(ey), None, 'steel', 0)
    g = plan('PA', .052); lab = lambda p: np.maximum(smax(shell(p) - .0055, np.maximum(np.abs(p[..., 0] - .235) - .058, np.abs(p[..., 2] - 1.960) - .040), .004), np.maximum(-.006 - shell(p), p[..., 1])); m = mesh(lab, (.16, -.72, 1.90), (.31, -.38, 2.02), .0024, relax=3); ink = sm(.5 - g(m['v'][:, 0] - .235, m['v'][:, 2] - 1.960) / .0024)[:, None]
    o['Label'] = (dye(m, 0., dec((240, 240, 243)) * (1 - ink) + dec((34, 36, 58)) * ink), None, 'cotton', 0)
    return o


# ---------- 34. the beret ----------
def beret():
    o = {}; k = np.radians(9); ln = lambda y: 1.815 - .045 * sm((y + .10) / .60)

    def cake(p):
        q = p - A(.065, .055, 2.075); x, z = q[..., 0] * np.cos(k) - q[..., 2] * np.sin(k), q[..., 0] * np.sin(k) + q[..., 2] * np.cos(k); y = q[..., 1]; r = np.hypot(x / 1.03, y); a = np.arctan2(y, x)
        g = np.where(z > 0, .165, .150); d = (((r / .715) ** 2.5 + (np.abs(z) / g) ** 2.5) ** (1 / 2.5) - 1) * .150; return d + .010 * np.sin(5 * a + 1.2) * bump(r - .60, .13) * sm((.09 - z) / .14) + .007 * np.sin(3 * a + .4 + r * 5) * sm((r - .2) / .3)

    def felt(p):
        z = p[..., 2]; r = rr(p); f = smin(cake(p), smax(H.f(p) - .040, ln(p[..., 1]) + .02 - z, .02), .05); return np.maximum(smax(f, .094 - r, .020), -.008 - H.f(p))
    o['Felt'] = (mesh(felt, (-.85, -.85, 1.74), (.95, .90, 2.36), .0062), None, 'fleece', 0)
    band = lambda p: np.maximum(smax(H.f(p) - .046, np.abs(p[..., 2] - ln(p[..., 1]) - .030) - .030, .014), -.008 - H.f(p)); m = mesh(band, LO, (.80, .80, 1.95), .0050, relax=4); o['Band'] = (dye(m, .45), None, 'leather', 0)
    return o


# ---------- 35. the graduate's cap ----------
def graduate():
    o = {}; ln = lambda y: 1.818 - .055 * sm((y + .10) / .60); Z = 2.262; c45 = np.sqrt(.5)

    def cap_(p):
        z = p[..., 2]; r = rr(p); f = smax(smin(H.f(p) - .036, (r - .42 + .5 * (z - 2.10)) * .9, .10), z - 2.250, .02) + .004 * bump(z - ln(p[..., 1]) - .055, .0045); return np.maximum(smax(smax(f, ln(p[..., 1]) - z, .012), .094 - r, .010), -.008 - H.f(p))
    o['Cap'] = (mesh(cap_, LO, HI, .0056, relax=4), None, 'cloth', 0)

    def board(p):
        x, y = p[..., 0], p[..., 1] - .02; u, v = (x - y) * c45, (x + y) * c45; q = np.maximum(np.abs(u), np.abs(v)); s = np.abs(p[..., 2] - Z + .020 * np.maximum(q - .2, 0)) - .0165; e = np.stack([np.abs(u), np.abs(v)], -1) - .500 + .030; w = np.linalg.norm(np.maximum(e, 0), axis=-1) + np.minimum(e.max(-1), 0) - .030
        return smax(smax(s + .0028 * bump(w + .022, .0035), w, .012), .050 - rr(p), .008)
    o['Board'] = (mesh(board, (-.76, -.74, 2.21), (.76, .78, 2.30), .0048, relax=4), None, 'cloth', 0)
    a = A(.085, -.02, Z + .024); hang = A(.668, -.085, Z); cord = curve([a, (.24, -.045, Z + .022), (.46, -.075, Z + .018), (.630, -.085, Z + .016), (.676, -.087, Z - .020), (.680, -.088, Z - .085)], 12); o['Cord'] = (along(cord, A(0, 0, 1), .0100, .0100, 12), None, 'gold_thread', 0)
    t = np.linspace(0, 2 * np.pi, 49)[:-1]; o['Knob'] = (along(np.stack([.082 * np.cos(t), HOLE[1] + .082 * np.sin(t), 0 * t + Z + .018], -1), A(0, 0, 1), .0130, .0110, 12, closed=True), None, 'gold_thread', 0)
    b = cord[-1]; out = [lathe(fillet([(.001, 0), (.024, 0), (.027, .046), (.001, .046)], [0, .010, .010, 0], 5), b - A(0, 0, .040), A(0, 0, 1), nu=28)]; w = np.linspace(0, 2 * np.pi, 13)[:-1]
    for i, q in enumerate(np.r_[w, w[::2] + .3]):
        r0, r1 = (.018, .036) if i < 12 else (.008, .018); out.append(along(curve([b + A(r0 * np.cos(q), r0 * np.sin(q), -.036), b + A(.9 * r1 * np.cos(q), .9 * r1 * np.sin(q), -.10), b + A(r1 * np.cos(q), r1 * np.sin(q), -.205 - .008 * (i % 3))], 6), A(np.cos(q), np.sin(q), 0), .0085, .0080, 8))
    o['Tassel'] = (join(out), None, 'gold_thread', 0)
    return o


# ---------- 36. Santa's hat ----------
def santa():
    o = {}; ln = lambda y: 1.815 - .050 * sm((y + .05) / .55); way = curve([(.0, .17, 1.98), (.10, .37, 2.170), (.30, .46, 2.300), (.53, .43, 2.285), (.690, .36, 2.160), (.745, .30, 2.030)], 8); s = np.linspace(0, 1, len(way)); rad = np.interp(s, [0, .2, .4, .6, .8, 1], [.37, .235, .165, .120, .090, .064])

    def felt(p):
        z = p[..., 2]; r = rr(p); a = az(p); t = tube(p, way, rad); f = smin(H.f(p) - .044, t, .07); f = f + .008 * np.sin(p[..., 0] * 34 + p[..., 1] * 12) * bump(t, .05) * sm((p[..., 0] - .10) / .2); return np.maximum(smax(smax(f, ln(p[..., 1]) + .02 - z, .01), .094 - r, .022), -.008 - H.f(p))
    o['Felt'] = (mesh(felt, (-.78, -.78, 1.74), (.90, .80, 2.55), .0062), None, 'fleece', 0)

    def trim(p):
        z = p[..., 2]; a = az(p); u = z - ln(p[..., 1]) - .066; q = np.hypot((H.f(p) - .046) / .058, u / .070); A_, B_ = 17 * a + 26 * u + .5 * np.sin(7 * a), 17 * a - 26 * u + .5 * np.sin(5 * a + 2); n = .017 * (1 - np.sqrt(np.abs(np.sin(A_) * np.sin(B_)) + .01)); return np.maximum((q - 1) * .058 + n, -.008 - H.f(p))
    o['Trim'] = (mesh(trim, (-.80, -.80, 1.68), (.80, .80, 1.99), .0052, relax=3), None, 'fur', 0); o['Pompom'] = (fluff((.765, .28, 1.945), .105, 360, 3), None, 'fur', 0)
    return o


# ---------- 38. the cat's ears ----------
def cat_ears():
    o = {}; t = np.linspace(-1, 1, 80); q = np.stack([np.sin(t * 1.33), 0 * t - .175 + .10 * t ** 2, np.cos(t * 1.33)], -1); p = H.surf(nrm(q), 0 * t + .010); p = spread(p, .012); n = nrm(p - A(0, 0, P['helmet_z'])); o['Band'] = (along(p, n, .0330, .0125, 18, m=3.2), None, 'silk', 0)
    out, inn = [], []; c = H.surf(nrm(A(.42, -.115, .57))[None], A(.004))[0]; up = nrm(A(.36, .02, .93)); fw = nrm(A(.20, -1., .06)); fw = nrm(fw - up * (fw @ up)); sd = np.cross(up, fw); sd = sd * np.sign(sd[0])

    def parts(p): q = p - c; return q @ sd, q @ up, q @ fw

    def form(u, v, g=0.):      # a rounded triangle
        w = .165 * np.clip(1 - (v + .03) / .315, 0, 1) ** .80; return smax((np.abs(u) - w) * .86 - g, -.10 - v, .02)

    dish = lambda u, v: form(u, v - .004) + .034; face = lambda u, v: .034 - .040 * sm(-dish(u, v) / .040)      # its front, hollowed

    def ear(p):
        u, v, w = parts(p); f = smax(form(u, v), -.052 * (1 - .55 * sm(v / .28)) - w, .030); return smax(f, w - face(u, v), .010)
    lo, hi = c - A(.24, .20, .16), c + A(.30, .20, .34); m = mesh(ear, lo, hi, .0040, relax=5); o['Ears'] = (join([m, mirror(m)]), None, 'plush', 0)

    def inner(p): u, v, w = parts(p); g = w - face(u, v); return smax(np.maximum(g - .0070, -g - .030), dish(u, v) + .026, .005)
    m = mesh(inner, lo, hi, .0036, relax=4); o['Inner'] = (join([m, mirror(m)]), None, 'pinkish', 0)
    return o


# ---------- 39. hair with a fringe ----------
def hair_edge(a, y):
    """how low hair comes, by the way round: over the visor, down before the ears, over the ears' pads, down behind"""
    b = np.abs(a); return np.interp(b, [0, .86, .98, 1.16, 1.27, 1.33, 1.50, 1.80, 1.92, 2.05, 2.4, np.pi], [1.700, 1.680, 1.60, 1.40, 1.46, 1.80, 1.815, 1.80, 1.60, 1.27, 1.215, 1.205])


def bangs():
    o = {}

    def cap_(p):
        z = p[..., 2]; r = rr(p); a = az(p); sw = np.where(np.abs(a) < 1.02, .42 * (2.10 - z), 0) * sm((1.12 - np.abs(a)) / .2)      # the fringe is combed aside
        b = a - sw * sm((2.15 - z) / .3) + .05 * np.sin(z * 9 + 2 * a); n = 15; u = (b * n / (2 * np.pi) + 50) % 1 - .5; lock = np.abs(u); i = np.floor(b * n / (2 * np.pi) + 50)
        fine = .0040 * np.cos(b * 71) + .0026 * np.cos(b * 128 + 1); deep = .0200 * sm((lock - .30) / .20) ** 1.5; vol = .056 + .030 * sm((z - 1.75) / .2) * sm((2.30 - z) / .15) + .020 * bump(z - 1.42, .20) * (np.abs(a) > 1.8)
        e = hair_edge(a, p[..., 1]) + .115 * lock ** 1.4 * (1 + .6 * np.sin(i * 2.4)) - .012 * np.sin(i * 1.7) * (np.abs(a) < 1); f = H.f(p) - vol + (deep + fine) * sm((r - .10) / .12)
        d = smax(f, (e - z) * .75, .040); return np.maximum(smax(d, .096 - r, .030), -.004 - H.f(p))
    o['Hair'] = (mesh(cap_, (-.80, -.80, 1.14), (.80, .82, 2.34), .0062, relax=4), None, 'hair', 0)
    return o


# ---------- 40. curls ----------
def curls():
    o = {}; g = np.random.default_rng(7); N = 330; k = np.arange(N) + .5; f = np.arccos(1 - 2 * k / N); t = np.pi * (1 + 5 ** .5) * k; d = np.stack([np.cos(t) * np.sin(f), np.sin(t) * np.sin(f), np.cos(f)], -1); q = H.surf(d, np.full(N, .040)); a = np.abs(az(q)); z = q[:, 2]
    low = np.interp(a, [0, .95, 1.15, 1.30, 1.85, 2.05, 2.4, np.pi], [1.875, 1.865, 1.80, 1.86, 1.86, 1.55, 1.42, 1.40]); ok = (z > low) & (rr(q) > .185); q, a = q[ok], a[ok]; out = []; nu, nv = 44, 56

    for c in q:
        n = nrm(c - A(0, 0, P['helmet_z'])); n = nrm(n + g.normal(0, .42, 3)); x, y, _ = frame(n); r = g.uniform(.100, .135); s = g.choice([-1, 1]); u = np.linspace(0, 2 * np.pi, nu, endpoint=False)[:, None]; v = np.linspace(.03, 2.3, nv)[None]; u0 = g.uniform(0, 6.3)
        ph = s * u + v * 2 * np.pi / .80 + u0; R = r * (1 + (.105 * np.cos(ph) + .022 * np.cos(4 * ph + 1) + .016 * np.cos(7 * ph)) * sm(v / .30)); S = c + (R * np.sin(v))[..., None] * (np.cos(u)[..., None] * x + np.sin(u)[..., None] * y) + (R * np.cos(v) * .92)[..., None] * n; out.append(closed_strip(S, c + n * r * .92, c - n * r * .5))
    o['Curls'] = (join(out), None, 'hair', 0)
    base = lambda p: np.maximum(smax(smax(H.f(p) - .052, (np.interp(np.abs(az(p)), [0, .95, 1.15, 1.30, 1.85, 2.05, 2.4, np.pi], [1.84, 1.83, 1.78, 1.83, 1.83, 1.50, 1.36, 1.34]) - p[..., 2]) * .75, .03), .096 - rr(p), .02), -.004 - H.f(p)); o['Under'] = (dye(mesh(base, (-.75, -.75, 1.28), (.75, .75, 2.28), .0070, relax=4), .55), None, 'hair', 0)
    return o
