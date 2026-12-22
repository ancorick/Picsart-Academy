"""The wardrobe's bottoms: see wardrobe.py"""
import numpy as np
from geo import P, A, nrm, smin, smax, lathe, fillet, dens, frame, slope, closed_strip, vnormals, grad, ell, tube, rcone, leg_f, hand_f
from wardrobe import *
from wardrobe import T, H, sm, bump


WAIST = .548
LONG = (.062, .130)      # the hem of long trousers for walk.py's tuck: at the heel, and so much higher over the toe


# ---------- what trousers are made of ----------
def pants_f(outer, inner, front, back, hem=.034, toe=.130, folds=1., hip=.0165, top=.47, round_=.085, n=2.5, crease=0.):
    """The outside of a pair of trousers, standing: the hips, and two legs told by their sides at the heights ZS.
    Returns (f of the whole, the hem's height at a point)"""
    zs = A(0, .05, .10, .20, .30, .40, .50); fit = lambda y: np.polyfit(zs, A(*y), 4); pv = np.polyval
    o_, i_, f_, b_ = map(fit, (outer, inner, front, back))
    mid = lambda z: (pv(o_, z) + pv(i_, z)) / 2

    def leg(p):
        z = np.clip(p[..., 2], 0, .5); a = (pv(o_, z) - pv(i_, z)) / 2; b = (pv(b_, z) - pv(f_, z)) / 2; c = (pv(b_, z) + pv(f_, z)) / 2
        r = (np.abs((np.abs(p[..., 0]) - mid(z)) / a) ** n + np.abs((p[..., 1] - c) / b) ** n) ** (1 / n); return (r - 1) * np.minimum(a, b)

    def low(p):      # the hem: over the toe in front, all but on the floor at the heel
        return hem + toe * sm((-.120 - p[..., 1]) / .140)

    def out(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax_ = np.abs(x); up = z - low(p); a = np.arctan2(ax_ - .262, -(y + .03))
        # the cloth resting on the shoe folds over it; and creases at the knee and at the hip
        w = folds * (.0075 * np.sin(up * 74 + 2.4 * np.cos(a)) * bump(up - .100, .045) * (.45 + .55 * np.maximum(np.cos(a), -.4)) + .0045 * np.sin((z + .10 * np.sin(a)) * 62) * bump(z - .335, .040) * np.maximum(np.cos(a - .5), 0))
        l = leg(p) - w
        if crease:
            d = ax_ - mid(np.clip(z, 0, .5)); l = l - crease * np.exp(-np.sqrt(d * d + 9e-6) / .013) * sm((.505 - z) / .06)
        l = smax(l, (z - top + .30 * (ax_ - .2425)) * .957, round_)
        return smax(smin(T.f(p) - hip, l, .070), z - WAIST, .014)
    return out, low


STRAIGHT = dict(outer=(.500, .500, .499, .495, .488, .478, .455), inner=(.046, .046, .047, .050, .055, .060, .064),
                front=(-.300, -.298, -.292, -.270, -.254, -.248, -.246), back=(.216, .217, .215, .204, .192, .184, .176))
SLIM = dict(outer=(.494, .494, .492, .482, .468, .450, .425), inner=(.050, .050, .051, .056, .063, .070, .074),
            front=(-.292, -.290, -.283, -.258, -.242, -.236, -.234), back=(.210, .211, .208, .194, .180, .172, .165))


def legs_of(out, low, step=.0040, hemr=.0022):
    def f(p):
        z = p[..., 2]; up = z - low(p); d = out(p) - hemr * sm(up / .004) * sm((.026 - up) / .004) * 1.0 + .0030 * bump(up - .027, .0030)
        return smax(d, -up, .010)
    return mesh(f, (-.56, -.46, .0), (.56, .40, .57), step)


def cuffs(out, low, h=.060, thick=.0135):
    """the hems turned up: a band round each, so high"""
    def f(p):
        up = p[..., 2] - low(p); return np.maximum(smax(out(p) - thick - .0035 * bump(up - h * .55, h * .4), np.maximum(-up - .004, up - h), .010), -out(p) - .012)
    return mesh(f, (-.56, -.40, .0), (.56, .30, .30), .0040)


def along_leg(cloth, y0, z0, z1, n=14, x=.55):
    """a line down the outer side of a leg"""
    z = np.linspace(z0, z1, n); p = np.stack([0 * z + x, y0(z) if callable(y0) else 0 * z + y0, z], -1)
    for _ in range(8): p[:, 2] = z; p[:, 1] = y0(z) if callable(y0) else y0; q = lie(cloth, p)[0]; p[:, 0] = q[:, 0]
    return p


# ---------- 11. the jeans ----------


def jeans():
    o = {}; out, low = pants_f(**STRAIGHT); o['_tuck'] = LONG
    x_ = lambda p: np.abs(p[..., 0])

    def cloth(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = out(p)
        band = .0060 * sm((z - .505) / .006)                                         # the waistband
        side = -.0035 * bump(y + .030 - .10 * (z - .3), .0040) * (x_(p) > .24)        # the outer seam
        fly = .0030 * sm((.034 - x) / .004) * sm((x + .002) / .004) * sm((z - .405) / .02) * sm((.505 - z) / .004) * (y < 0)
        return d - band - side - fly
    o['Jeans'] = (legs_of(cloth, low), 'Pants', 'denim', 0)
    o['Cuffs'] = (cuffs(cloth, low), 'Pants', 'denim_in', 0)
    # the back pockets: patches
    def patch(p):
        x = x_(p) - .170; z = p[..., 2]; d = np.maximum(np.maximum(np.abs(x) - .070, z - .498), .392 + .28 * np.abs(x) * 1. - .02 - z)
        f = cloth(p); return np.maximum(smax(f - .0085, d, .008), np.maximum(-.010 - f, -p[..., 1]))
    o['Pockets'] = (mesh(patch, (-.27, .06, .33), (.27, .44, .52), .0036), 'Pants', 'denim', 0)
    # belt loops and the button
    def loops(p):
        a = np.arctan2(x_(p), -(p[..., 1] - P['torso_y'])); f = cloth(p); d = np.minimum.reduce([np.abs(a - k) * .37 for k in (.42, 1.5, 2.45)]) - .0095
        return np.maximum(smax(f - .0080, np.maximum(d, np.abs(p[..., 2] - .526) - .029), .006), -.008 - f)
    o['Loops'] = (mesh(loops, (-.46, -.46, .485), (.46, .40, .565), .0034), 'Pants', 'denim', 0)
    L = lambda pts, off=.0018, **k: stitch(cloth, pts, off, **k)
    rows, m = [], lambda pts: [pts, [(-x, y, z) for x, y, z in pts]]
    fx = -.38
    for line in (*m([(.150, fx, .500), (.165, fx, .462), (.215, fx, .438), (.300, -.25, .432)]), *m([(.150, fx + .0, .491), (.158, fx, .456), (.212, fx, .429), (.300, -.25, .423)])):   # the front pockets
        rows.append(L(curve(line, 10)))
    rows.append(L(curve([(.036, fx, .500), (.036, fx, .445), (.020, fx, .415), (.004, fx, .405)], 8)))                                   # the fly
    a = np.linspace(-np.pi, np.pi, 90)
    for z in (.5125, .5375):                                                                                                          # the waistband
        hp = np.array([(.40 * np.sin(q), P['torso_y'] - .37 * np.cos(q), z) for q in a])
        for _ in range(8): hp[:, 2] = z; hp = np.concatenate([lie(cloth, hp)[0][:, :2], hp[:, 2:]], 1)
        rows.append(L(hp))
    for q in (1, -1):
        rows.append(L(along_leg(cloth, lambda z: -.044 + .10 * (z - .3), .49, .115) * A(q, 1, 1)))                                    # beside the outer seam
        rows.append(stitch(patch, curve([(.112 * q, .33, .489), (.112 * q, .33, .405), (.170 * q, .33, .385), (.228 * q, .30, .405), (.228 * q, .30, .489)], 6), .0012))
    o['Thread'] = (join(rows), 'Pants', 'thread', 0)
    b, n = lie(cloth, [(.014, -.40, .527)], .002); o['Button'] = (lathe(fillet([(.001, -.004), (.0175, -.004), (.0175, .006), (.012, .009), (.001, .0075)], [0, .001, .004, .002, 0], 5), b[0], n[0], nu=40), 'Pants', 'brass', 0)
    return o


# ---------- 12. the cargo trousers ----------
def cargo():
    o = {'_tuck': LONG}; out, low = pants_f(**STRAIGHT, folds=1.5)
    x_ = lambda p: np.abs(p[..., 0])

    def cloth(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; up = z - low(p)
        band = .0055 * sm((z - .505) / .006); knee = -.0050 * bump(z - .235 - .05 * y, .0040) * (y < 0) - .0050 * bump(z - .345 - .05 * y, .0040) * (y < 0)
        gather = .0060 * sm((.050 - up) / .02) * np.cos(30 * np.arctan2(x_(p) - .27, -(y + .04)))      # drawn together at the hem
        fly = .0030 * sm((.034 - x) / .004) * sm((x + .002) / .004) * sm((z - .405) / .02) * sm((.505 - z) / .004) * (y < 0)
        return out(p) - band - knee - fly + .012 * sm((.045 - up) / .035) - gather * .6
    o['Cargo'] = (legs_of(cloth, low), 'Pants', 'twill', 0)

    def box(z0, z1, w, up):      # on the thigh's outer side: full pockets under flaps
        def f(p):
            y, z = p[..., 1] + .030, p[..., 2]; d = np.maximum(np.abs(y) - w, np.maximum(z0 - z, z - z1)); g = cloth(p); return np.maximum(smax(g - up, d, .012), np.maximum(-.012 - g, .30 - x_(p)))
        return f
    pocket, flap = box(.175, .318, .092, .034), box(.268, .330, .098, .044)
    pleat = lambda p: pocket(p) + .008 * bump(p[..., 1] + .030, .006)
    o['Pockets'] = (mesh(pleat, (-.60, -.17, .15), (.60, .11, .35), .0036), 'Pants', 'twill', 0)
    o['Flaps'] = (mesh(flap, (-.60, -.17, .25), (.60, .11, .35), .0034), 'Pants', 'twill', 0)

    def patch(p):
        x = x_(p) - .170; z = p[..., 2]; d = np.maximum(np.abs(x) - .068, np.maximum(z - .492, .400 - z)); f = cloth(p) - .006 * sm((z - .455) / .004); return np.maximum(smax(f - .0085, d, .008), np.maximum(-.014 - f, -p[..., 1]))
    o['Behind'] = (mesh(patch, (-.27, .06, .36), (.27, .44, .52), .0036), 'Pants', 'twill', 0)

    def loops(p):
        a = np.arctan2(x_(p), -(p[..., 1] - P['torso_y'])); f = cloth(p); d = np.minimum.reduce([np.abs(a - k) * .37 for k in (.42, 1.5, 2.45)]) - .0095
        return np.maximum(smax(f - .0080, np.maximum(d, np.abs(p[..., 2] - .526) - .029), .006), -.008 - f)
    o['Loops'] = (mesh(loops, (-.46, -.46, .485), (.46, .40, .565), .0034), 'Pants', 'twill', 0)
    dots = []
    for q in (1, -1):
        for y in (-.095, .035):
            p = along_leg(flap, y, .286, .285, 4)[:1] * A(q, 1, 1); b, n = lie(flap, p, .0005); dots.append(lathe(fillet([(.001, -.004), (.0125, -.004), (.0125, .004), (.001, .0055)], [0, .001, .003, 0], 5), b[0], n[0], nu=28))
    b, n = lie(cloth, [(.014, -.40, .527)], .002); dots.append(lathe(fillet([(.001, -.004), (.0165, -.004), (.0165, .005), (.001, .0065)], [0, .001, .003, 0], 5), b[0], n[0], nu=36))
    o['Snaps'] = (join(dots), 'Pants', 'steel', 0)
    # the hem's cords
    ties = []
    for q in (1, -1):
        for d in (-.020, .018):
            g = lambda p: cloth(p); y = -.03 + d; p = along_leg(g, y, .062, .020 if d < 0 else .028, 6); p, n = lie(g, p, .008); ties.append(along(p * A(q, 1, 1), n * A(q, 1, 1), .0055, .0055, 8))
    o['Ties'] = (join(ties), 'Pants', 'black', 0)
    return o


# ---------- 14. the shorts ----------
def shorts():
    H0 = .262; o = {'_tuck': (H0 + .034, 0.)}
    wide = dict(STRAIGHT, outer=(.528, .528, .526, .520, .508, .490, .460), inner=(.030, .030, .032, .036, .046, .056, .064), front=(-.290, -.290, -.290, -.286, -.272, -.260, -.250), back=(.236, .236, .234, .228, .212, .196, .182))
    out, low = pants_f(**wide, hem=H0, toe=0., folds=.8)

    def cloth(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; a = np.arctan2(x, -(y - P['torso_y'])); up = z - H0
        band = sm((z - .497) / .006) * (.0070 + .0040 * np.cos(64 * a)); gather = .0040 * np.cos(21 * a + 1.3 * np.sin(4 * a)) * sm((.497 - z) / .006) * sm((z - .43) / .05)
        return out(p) - band - gather + .0035 * bump(up - .030, .0035)
    m = legs_of(cloth, low); x, y, z = np.abs(m['v']).T[0], m['v'][:, 1], m['v'][:, 2]
    s = np.abs(y + .030 - .06 * (z - .3)); on = (x > .30) * (z < .492) * sm((.034 - s) / .003); line = 0 * on + sm((.0215 - np.abs(s - .0)) / .003) * (x > .30) * (z < .492)      # a white band down the side, an edge of the shorts' own in it
    o['Shorts'] = (dye(m, 1 - on + line * 0, dec((236, 236, 240)) * on[:, None]), 'Pants', 'twill', 0)
    # the drawstring
    c = []
    for q, l in ((1, .400), (-1, .418)):
        p, n = lie(cloth, curve([(.004 * q, -.42, .520), (.020 * q, -.42, .500), (.040 * q, -.42, .460), (.036 * q, -.42, l)], 10), .0075); c.append(along(p, n, .0075, .0075, 12))
        t = np.linspace(0, 2 * np.pi, 33)[:-1]; e, n = lie(cloth, [(.022 * q, -.42, .521)], .008); w = e[0] + .024 * np.cos(t)[:, None] * A(1, 0, 0) + .013 * np.sin(t)[:, None] * A(0, 0, 1) + .005 * n[0]; c.append(along(w, n[0], .0068, .0060, 10, closed=True))
    o['Cord'] = (join(c), 'Pants', 'cord', 0)
    return o


# ---------- 15. the trousers of a suit ----------
def dress_trousers(mat='cloth', band=None):
    """straight, creased; band: a stripe of this down the sides (a tuxedo's)"""
    o = {}; out, low = pants_f(**SLIM, folds=.55, crease=.0125)

    def cloth(p):
        z = p[..., 2]; return out(p) - .0045 * sm((z - .508) / .005) + (.0030 * bump(p[..., 1] + .03 - .10 * (z - .3), .0035) * (np.abs(p[..., 0]) > .24) if not band else 0)
    o['Trousers'] = (legs_of(cloth, low, hemr=0.), 'Pants', mat, 0)
    if band:
        def stripe(p):
            y, z = p[..., 1], p[..., 2]; f = cloth(p); return np.maximum(smax(f - .0045, np.maximum(np.abs(y + .03 - .10 * (z - .3)) - .020, np.maximum(z - .49, low(p) + .004 - z)), .004), np.maximum(-.008 - f, .25 - np.abs(p[..., 0])))
        o['Stripe'] = (mesh(stripe, (-.53, -.10, .02), (.53, .06, .50), .0036), 'Pants', band, 0)
    return o


def trousers():
    o = dress_trousers('cloth'); o['_tuck'] = LONG; out, low = pants_f(**SLIM, folds=.55, crease=.0125)

    def belt(p):
        z = p[..., 2]; f = T.f(p); return np.maximum(smax(f - .0305, np.abs(z - .527) - .0195, .005), .012 - f)
    o['Belt'] = (mesh(belt, (-.46, -.46, .49), (.46, .40, .56), .0036), 'Pants', 'dark', 0)

    def buckle(p):
        f = T.f(p) - .034; d = np.maximum(np.abs(p[..., 0]) / 1.25, np.abs(p[..., 2] - .527)) - .026; return np.maximum(smax(np.abs(d + .0065) - .0065, np.abs(f) - .0075, .004), p[..., 1])
    o['Buckle'] = (mesh(buckle, (-.05, -.46, .49), (.05, -.36, .565), .0022), 'Pants', 'steel', 0)

    def loops(p):
        a = np.arctan2(np.abs(p[..., 0]), -(p[..., 1] - P['torso_y'])); f = T.f(p); d = np.minimum.reduce([np.abs(a - k) * .37 for k in (.40, 1.45, 2.5)]) - .0080; return np.maximum(smax(f - .0365, np.maximum(d, np.abs(p[..., 2] - .527) - .027), .005), .015 - f)
    o['Loops'] = (mesh(loops, (-.46, -.46, .485), (.46, .40, .565), .0034), 'Pants', 'cloth', 0)
    # the slanting pockets in front, two cut ones behind
    f0 = lambda p: out(p)
    def slits(p):
        x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; f = f0(p); u = A(.075, .090) / np.hypot(.075, .090)
        a = (x - .275) * u[1] + (z - .435) * u[0]; b = (x - .275) * u[0] - (z - .435) * u[1]; fr = np.maximum(np.abs(a) - .0055, np.abs(b) - .055)
        bk = np.maximum(np.abs(z - .440) - .0055, np.abs(x - .175) - .055); d = np.where(y < -.02, fr, bk); return np.maximum(smax(f - .0060, d, .004), -.008 - f)
    o['Slits'] = (mesh(slits, (-.50, -.40, .36), (.50, .36, .51), .0032), 'Pants', 'cloth', 0)
    return o


# ---------- 16. the pleated skirt ----------
def skirt():
    o = {'_tuck': (.285, 0.)}; N, z0, z1 = 22, .528, .235; nu = N * 36; t = np.linspace(0, 2 * np.pi, nu, endpoint=False); a = t
    rz = np.linspace(0, 1, 46)

    def ring(k, off):      # k: 0 at the waist, 1 at the hem
        z = z0 + (z1 - z0) * k; e = 2.25; c, s = np.cos(a), np.sin(a); rx, ry = .392 + .122 * k ** .85 + off, .366 + .098 * k ** .85 + off
        r = (np.abs(s / rx) ** e + np.abs(c / ry) ** e) ** (-1 / e); q = (a * N / (2 * np.pi)) % 1      # knife pleats: a slow rise, a quick fall
        saw = np.where(q < .80, q / .80, (1 - q) / .20); saw = sm(saw) * .35 + saw * .65; r = r + (saw - .45) * (.010 + .030 * k)
        return np.stack([r * s, P['torso_y'] - r * c, 0 * a + z + .004 * k * np.sin(3 * a)], -1)
    rows = [ring(k, 0.) for k in rz] + [ring(1., -.004) - A(0, 0, .003), ring(1., -.009)] + [ring(k, -.012) for k in rz[::-1]]
    S = np.stack(rows, 1); v = S.reshape(-1, 3); f = np.concatenate([(lambda i, j: np.stack([i * S.shape[1] + j, ((i + 1) % nu) * S.shape[1] + j, ((i + 1) % nu) * S.shape[1] + (j + 1) % S.shape[1], i * S.shape[1] + (j + 1) % S.shape[1]], -1))(*(x.ravel() for x in np.meshgrid(np.arange(nu), np.arange(S.shape[1]), indexing='ij')))])
    n = vnormals(v, f); mid = v - A(0, P['torso_y'], 0)
    if (n[: 1 * S.shape[1]][:20] * mid[:20] * A(1, 1, 0)).sum() < 0: f = f[:, ::-1]; n = -n
    o['Skirt'] = (dict(v=v, n=n, f=f), 'Skirt', 'twill', 0)

    def band(p):
        z = p[..., 2]; g = T.f(p); return np.maximum(smax(g - .0300, np.abs(z - .533) - .0230, .008), -.006 - g)
    o['Band'] = (mesh(band, (-.46, -.46, .50), (.46, .40, .57), .0036), 'Skirt', 'twill', 0)
    b = []
    for z in (.533,):
        for x in (.27,):
            q, n = lie(lambda p: T.f(p), [(x, -.34, z)], .031); b.append(lathe(fillet([(.001, -.004), (.0150, -.004), (.0150, .004), (.011, .006), (.001, .0045)], [0, .001, .003, .001, 0], 5), q[0], n[0], nu=36))
    o['Button'] = (join(b), 'Skirt', 'steel', 0)
    return o


# ---------- 17. the overalls ----------
def overalls():
    o = {'_tuck': LONG}; out, low = pants_f(**STRAIGHT); x_ = lambda p: np.abs(p[..., 0]); G = .036

    def cloth(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; side = -.0035 * bump(y + .030 - .10 * (z - .3), .0040) * (x_(p) > .24)
        w = smax(np.maximum(T.f(p) - G + .0040 * bump(z - .592, .0035) + .010 * sm((z - .60) / .03), .44 - z), z - .628, .012); return smax(smin(smax(out(p) - side, z - .545, .02), w, .05), z - .632, .010)
    m = mesh(lambda p: smax(cloth(p), low(p) - p[..., 2], .010), (-.56, -.50, .0), (.56, .42, .65), .0042); o['Legs'] = (m, 'Pants', 'denim', 0); o['Cuffs'] = (cuffs(cloth, low), 'Pants', 'denim_in', 0)
    # the bib in front, the back's piece, both on the body
    def plate(x0, x1, top, sgn):
        def f(p):
            x, y, z = x_(p), p[..., 1], p[..., 2]; g = T.f(p); w = x0 + (x1 - x0) * sm((z - .60) / (top - .60)); d = np.maximum(np.maximum(x - w, z - top), .585 - z); edge = .0045 * bump(d + .016, .0030)
            return np.maximum(smax(g - G - .004 + edge, d, .012), np.maximum(-g + .012, y * sgn + .02))
        return f
    bib, back = plate(.262, .168, .872, 1), plate(.240, .070, .850, -1)
    o['Bib'] = (mesh(bib, (-.30, -.47, .56), (.30, .0, .90), .0036), None, 'denim', 0); o['Back'] = (mesh(back, (-.30, -.02, .56), (.30, .42, .88), .0036), None, 'denim', 0)

    def pocket(p):
        x, z = x_(p), p[..., 2]; g = T.f(p); d = np.maximum(np.maximum(x - .098, z - .812), .672 + .10 * x - z); return np.maximum(smax(g - G - .015 - .004 * sm((z - .790) / .004), d, .008), np.maximum(.03 - g, p[..., 1]))
    o['Pocket'] = (mesh(pocket, (-.12, -.47, .64), (.12, -.30, .84), .0032), None, 'denim', 0)
    # the straps: from the bib's corners over the shoulders, crossing behind
    st, sf = [], lambda p: T.f(p)
    for q in (1, -1):
        c = curve([(.128 * q, -.42, .835), (.150 * q, -.40, .93), (.196 * q, -.28, 1.03), (.232 * q, -.10, 1.085), (.225 * q, .06, 1.085), (.165 * q, .22, 1.02), (.080 * q, .32, .925), (.030 * q, .35, .835)], 12); p, n = lie(sf, c, G + .010); st.append(along(spread(p, .012), lie(sf, spread(p, .012), G + .010)[1], .0300, .0075, 20, m=4.))
    o['Straps'] = (join(st), None, 'denim', 0)
    br = []
    for q in (1, -1):
        p, n = lie(sf, [(.132 * q, -.42, .842)], G + .020); x, y, _ = frame(n[0]); t = np.linspace(0, 2 * np.pi, 41)[:-1]; e = 4.; g = (np.abs(np.cos(t)) ** e + np.abs(np.sin(t)) ** e) ** (-1 / e)
        br.append(along(p[0] + .036 * (g * np.cos(t))[:, None] * x + .024 * (g * np.sin(t))[:, None] * y, n[0], .0050, .0050, 10, closed=True)); br.append(lathe(fillet([(.001, -.012), (.0165, -.012), (.0165, .004), (.011, .008), (.001, .0065)], [0, .001, .004, .002, 0], 5), p[0], n[0], nu=36))
        for z in (.545, .590): u, k = lie(cloth, along_leg(cloth, -.055, z, z - .001, 4)[:1] * A(q, 1, 1), .001); br.append(lathe(fillet([(.001, -.004), (.0135, -.004), (.0135, .005), (.001, .0065)], [0, .001, .003, 0], 5), u[0], k[0], nu=28))
    o['Buckles'] = (join(br), None, 'brass', 0)
    rows = [stitch(lambda p: T.f(p) - G - .004, curve([(.150 * q, -.42, .855), (.0, -.44, .858)], 8), .001) for q in (1, -1)]
    rows += [stitch(pocket, curve([(-.086, -.43, .776), (-.0, -.43, .776), (.086, -.43, .776)], 8), .001), stitch(pocket, curve([(-.086, -.43, .785), (-.086, -.43, .694), (0, -.43, .684), (.086, -.43, .694), (.086, -.43, .785)], 8), .001)]
    rows += [stitch(cloth, along_leg(cloth, lambda z: -.044 + .10 * (z - .3), .56, .115) * A(q, 1, 1), .0018) for q in (1, -1)]
    o['Thread'] = (join(rows[:4]), None, 'thread', 0); o['Seams'] = (join(rows[4:]), 'Pants', 'thread', 0)
    return o
