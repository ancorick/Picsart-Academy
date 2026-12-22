"""The wardrobe's shoes: see wardrobe.py"""
import numpy as np
from geo import P, A, nrm, smin, smax, lathe, fillet, dens, frame, slope, closed_strip, vnormals, grad, ell, tube, rcone, leg_f, hand_f
from wardrobe import *
from wardrobe import T, H, sm, bump


# ---------- 18. the sneakers ----------
def shoe_f():
    """the boot's own outside (leg_f's), and its toe's middle line"""
    white, _, _ = leg_f(); return white


def sole_shape(p, grow):
    """the sole's outline as a distance across the floor: the boot's at its widest, bigger by `grow`"""
    white = shoe_f(); q = np.stack([p[..., 0], p[..., 1], 0 * p[..., 2] + .062], -1); return white(q) - grow


def sneakers():
    o = {}; boot = shoe_f(); lo, hi = (.03, -.42, -.01), (.53, .26, .34)
    top = lambda p: .186 + .085 * sm((-.115 - p[..., 1]) / .075) - .016 * bump(p[..., 1] + .01, .07) + .014 * sm((p[..., 1] - .12) / .06)   # the opening's edge

    def upper(p):
        y, z = p[..., 1], p[..., 2]; f = boot(p); e = top(p) - z
        pad = .005 * bump(e - .022, .020)                                              # the padded collar
        toe = .0052 * sm((-.272 - .35 * (z - .1) - y) / .005)                             # the toe cap
        heel = .0052 * sm((y - .088 - .55 * np.maximum(z - .10, 0)) / .005) * sm((.150 - z) / .005)
        return np.maximum(smax(f - .0165 - pad - toe - heel, -e, .012), np.maximum(-f - .012, .030 - z))
    o['Upper'] = (mesh(upper, lo, hi, .0040), 'Leg', 'leather', 1)

    def mid(p):
        z = p[..., 2]; y = p[..., 1]; h_ = .058 + .020 * sm((-.27 - y) / .06) + .010 * sm((y - .10) / .08)
        d = sole_shape(p, .0315 - .0045 * bump(z - .036, .0045))
        return np.maximum(smax(d, np.maximum(z - h_, .011 - z), .012), -.05 - d)
    o['Midsole'] = (mesh(mid, lo, (.53, .26, .11), .0036), 'Leg', 'foam', 1)

    def out_(p):
        d = sole_shape(p, .0300); g = .0065 * sm(np.sin(p[..., 1] * 105 + 6 * np.abs(p[..., 0] - .28)) * 1.6 - .3) * (d < -.024)
        return smax(d, np.abs(p[..., 2] - .0055) - .0085 + g * (p[..., 2] < 0), .005)
    o['Outsole'] = (mesh(out_, lo, (.53, .26, .04), .0030), 'Leg', 'rubber', 1)
    mx = lambda y: .300 - .10 * (y + .158)        # the toe's middle

    def tongue(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; f = boot(p); d = np.abs(x - mx(y)) - .060
        return np.maximum(smax(f - .027, np.maximum(np.maximum(d, z - .300), np.maximum(y + .16, -.318 - y)), .016), -f - .01)
    o['Tongue'] = (mesh(tongue, (.20, -.40, .10), (.42, -.12, .33), .0036), 'Leg', 'leather', 1)
    out = lambda p: smin(upper(p), tongue(p), .01); laces = []
    rows = [(-.300, .19), (-.272, .21), (-.243, .225), (-.226, .247)]
    for y, z in rows:
        x = np.linspace(-.066, .066, 15); q, n = lie(out, np.stack([mx(y) + x, 0 * x + y - .03, 0 * x + z + .01], -1), .0050); laces.append(along(q, n, .0092, .0062, 12, m=2.6))
    # the bow
    c, n = lie(out, [(mx(-.23), -.262, .254)], .012); c, n = c[0], n[0]; s = A(1, 0, 0); u = nrm(np.cross(n, s)); u = u * np.sign(u[2])
    laces.append(along(np.linspace(c - s * .013, c + s * .013, 7), n, .013, .011, 12))
    for q in (1, -1):
        t = np.linspace(.0, 2 * np.pi, 41)[:-1]; w = c + s * q * (.046 - .046 * np.cos(t))[:, None] + u * (.024 * np.sin(t) - .012 * (1 - np.cos(t)))[:, None] + n * (.004 + .006 * (1 - np.cos(t)))[:, None]
        laces.append(along(w, n, .0078, .0062, 10, closed=True))
        e = curve([c, c + s * q * .028 - u * .030 + n * .004, c + s * q * .040 - u * .066 + n * .002], 8); laces.append(along(e, n, .0078, .0060, 10))
    o['Laces'] = (join(laces), 'Leg', 'cotton', 1)

    def stripe(p):      # a light band leaning back on both sides
        y, z = p[..., 1], p[..., 2]; f = boot(p); c_ = y + .060 + .62 * (z - .06); d = np.abs(c_) - .024 + .10 * (z - .06)
        return np.maximum(smax(f - .0215, np.maximum(d, z - .163), .005), np.maximum(-f, .05 - z))
    o['Stripe'] = (mesh(stripe, lo, (.53, .10, .20), .0036), 'Leg', 'foam', 1)
    return o


# ---------- what the others are made of ----------
LO, HI = (.03, -.46, -.01), (.54, .26, .34)
MX = lambda y: .300 - .10 * (y + .158)        # the toe's middle line


def foot_f(long=1., narrow=0., low=0.):
    """the boot's outside again, smooth (without the line of its toe, which a shoe covers); its toe
    so many times longer, and narrower and lower towards its tip"""
    zs = A(0, .05, .10, .20, .30, .40, .50); al = lambda y: np.polyfit(zs, A(*y), 4); pv = np.polyval
    cx, hw = al((.276, .275, .2715, .2625, .253, .240, .225)), al((.196, .198, .195, .1825, .167, .150, .130)); yf, yb = al((-.205, -.207, -.207, -.207, -.206, -.200, -.19)), al((.182, .190, .188, .156, .138, .128, .115)); n = 2.35

    def tube_(p):
        z = np.clip(p[..., 2], 0, .5); a = pv(hw, z); b = (pv(yb, z) - pv(yf, z)) / 2; c = (pv(yb, z) + pv(yf, z)) / 2
        r = (np.abs((p[..., 0] - pv(cx, z)) / a) ** n + np.abs((p[..., 1] - c) / b) ** n) ** (1 / n); return (r - 1) * np.minimum(a, b)

    def dome(p):
        q = p - A(.300, -.158, .035); q = np.stack([q[..., 0] + .10 * q[..., 1], q[..., 1], q[..., 2]], -1); u = np.abs(q / A(.180, .196, .188)); return ((u ** 2.12).sum(-1) ** (1 / 2.12) - 1) * .18

    def f(p):
        a = tube_(p)
        if long > 1:
            t = np.maximum(-.158 - p[..., 1], 0); e = (t / (.196 * long)) ** 2; m = MX(p[..., 1]); p = np.stack([m + (p[..., 0] - m) * (1 + narrow * e), np.where(t > 0, -.158 - t / long, p[..., 1]), .035 + (p[..., 2] - .035) * (1 + low * e * (p[..., 2] > .035))], -1)
        b = dome(p); u = np.clip((p[..., 2] - .025) / .11, 0, 1); d = smin(a, b, .07 - .05 * u * u * (3 - 2 * u))
        return smax(d, .010 - p[..., 2], .065)
    return f


def flat(f, grow, z=.062):
    """the shoe's outline on the floor, bigger by grow"""
    return lambda p: f(np.stack([p[..., 0], p[..., 1], 0 * p[..., 2] + z], -1)) - grow


def slab(f, grow, z0, z1, r=.010, waist=0.):
    """a sole: that outline between two heights; waist: a groove round its middle"""
    g = flat(f, grow); return lambda p: np.maximum(smax(g(p) + waist * bump(p[..., 2] - (z0 + z1) / 2, .005), np.abs(p[..., 2] - (z0 + z1) / 2) - (z1 - z0) / 2, r), -9.)


def lacing(out, rows, half, r=(.0085, .0058), bow=None, off=.0045, y_=-.03):
    """laces across the tongue at rows (y, z), and the bow over the last"""
    L = []
    for i, (y, z) in enumerate(rows):
        x = np.linspace(-half, half, 13); q, n = lie(out, np.stack([MX(y) + x, 0 * x + y + y_, 0 * x + z + .01], -1), off); L.append(along(q, n, *r, 12, m=2.6))
    if bow:
        c, n = lie(out, [(MX(bow[0]), bow[0] + y_, bow[1])], off + .007); c, n = c[0], n[0]; s = A(1, 0, 0); u = nrm(np.cross(n, s)); u = u * np.sign(u[2]); k = bow[2]
        L.append(along(np.linspace(c - s * .012 * k, c + s * .012 * k, 7), n, .012 * k, .010 * k, 12))
        for q in (1, -1):
            t = np.linspace(0, 2 * np.pi, 41)[:-1]; w = c + s * q * k * (.044 - .044 * np.cos(t))[:, None] + u * k * (.022 * np.sin(t) - .012 * (1 - np.cos(t)))[:, None] + n * (.004 + .005 * (1 - np.cos(t)))[:, None]; L.append(along(w, n, r[0] * .85, r[1], 10, closed=True))
            e = curve([c, c + (s * q * .027 - u * .028) * k + n * .004, c + (s * q * .038 - u * .062) * k + n * .002], 8); L.append(along(e, n, r[0] * .85, r[1], 10))
    return join(L)


def eyelets(out, rows, half, r=.0085, off=.001, y_=-.03):
    o = []
    for y, z in rows:
        for q in (1, -1): p, n = lie(out, [(MX(y) + q * half, y + y_ + .35 * half * .3, z)], off); x, w, _ = frame(n[0]); t = np.linspace(0, 2 * np.pi, 25)[:-1]; o.append(along(p[0] + r * (np.cos(t)[:, None] * x + np.sin(t)[:, None] * w), n[0], .0034, .0030, 8, closed=True))
    return join(o)


ROWS = [(-.300, .19), (-.272, .21), (-.243, .225), (-.226, .247)]


def tongue_f(f, top=.300, up=.026, half=.058):
    def g(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = np.abs(x - MX(y)) - half; e = f(p); return np.maximum(smax(e - up, np.maximum(np.maximum(d, z - top), np.maximum(y + .16, -.318 - y)), .016), -e - .01)
    return g


# ---------- 51. the canvas shoes ----------
def keds():
    o = {}; f = foot_f(); top = lambda p: .165 + .100 * sm((-.115 - p[..., 1]) / .080) + .016 * sm((p[..., 1] - .12) / .06)

    def upper(p):
        y, z = p[..., 1], p[..., 2]; g = f(p); e = top(p) - z; seam = .0030 * bump(e - .014, .0028) + .0030 * bump(y + .145 - .55 * (z - .10), .0030) * (z < .20)
        return np.maximum(smax(g - .0135 + seam, -e, .010), np.maximum(-g - .012, .030 - z))
    o['Upper'] = (mesh(upper, LO, HI, .0042), 'Leg', 'twill', 1)
    o['Sole'] = (mesh(slab(f, .0270, -.002, .066, .010), LO, (.54, .26, .10), .0036), 'Leg', 'foam', 1)
    o['Line'] = (mesh(slab(f, .0285, .044, .0535, .003), LO, (.54, .26, .08), .0028), 'Leg', 'leather', 1)

    def cap(p):      # the rubber toe
        y, z = p[..., 1], p[..., 2]; g = f(p); return np.maximum(smax(g - .0215, y + .262 + .20 * (z - .10), .010), np.maximum(-g - .01, .04 - z))
    o['Toe'] = (mesh(cap, (.08, -.42, .02), (.54, -.22, .24), .0036), 'Leg', 'foam', 1)
    t = tongue_f(f, .292, .023); o['Tongue'] = (mesh(t, (.20, -.40, .10), (.42, -.12, .33), .0036), 'Leg', 'twill', 1); out = lambda p: smin(upper(p), t(p), .01)
    R = ROWS[1:]; o['Laces'] = (lacing(out, R, .062, (.0100, .0050), (-.232, .254, .95)), 'Leg', 'cotton', 1); o['Eyelets'] = (eyelets(out, R, .074), 'Leg', 'steel', 1)

    def tab(p):      # the strip and the label at the heel
        x, y, z = p[..., 0] - .275, p[..., 1], p[..., 2]; g = f(p); return np.maximum(smax(g - .0175, np.maximum(np.maximum(np.abs(x) - .026, z - .176), .05 - z), .005), np.maximum(-g, .05 - y))
    o['Tab'] = (mesh(tab, (.22, .08, .04), (.33, .26, .19), .0034), 'Leg', 'foam', 1)
    return o


# ---------- 57. the sneakers with a light in the sole ----------
def lights():
    o = {}; f = foot_f(); top = lambda p: .205 + .080 * sm((-.115 - p[..., 1]) / .075) - .014 * bump(p[..., 1] + .01, .07) + .020 * sm((p[..., 1] - .12) / .06)

    def upper(p):
        y, z = p[..., 1], p[..., 2]; g = f(p); e = top(p) - z; pad = .007 * bump(e - .024, .022); wave = .0050 * sm(np.sin((y - .55 * z) * 62) * 3) * sm((e - .055) / .01) * sm((y + .235) / .01) * sm((z - .095) / .01) * sm((.10 - y) / .02)
        heel = .0070 * sm((y - .095 - .3 * np.maximum(z - .10, 0)) / .009); toe = .0055 * sm((-.262 - .35 * (z - .1) - y) / .009)
        return np.maximum(smax(g - .0170 - pad - wave - heel - toe, -e, .012), np.maximum(-g - .012, .040 - z))
    o['Upper'] = (mesh(upper, LO, HI, .0040), 'Leg', 'leather', 1)
    h_ = lambda y: .080 + .018 * sm((-.27 - y) / .06) + .016 * sm((y - .08) / .08); g = flat(f, 0.)

    def mid(p):
        y, z = p[..., 1], p[..., 2]; d = g(p) - .0340 + .0085 * sm((.0150 - np.abs(z - .044)) / .003); return np.maximum(smax(d, np.maximum(z - h_(y), .010 - z), .012), -.055 - g(p))
    o['Midsole'] = (mesh(mid, LO, (.54, .26, .13), .0036), 'Leg', 'foam', 1)
    o['Strip'] = (mesh(slab(f, .0325, .0305, .0575, .006), LO, (.54, .26, .08), .0032), 'Leg', 'strip', 1)
    o['Outsole'] = (mesh(slab(f, .0320, -.002, .013, .005), LO, (.54, .26, .03), .0034), 'Leg', 'rubber', 1)
    t = tongue_f(f, .312, .030, .062); o['Tongue'] = (mesh(t, (.20, -.40, .10), (.42, -.12, .34), .0036), 'Leg', 'leather', 1); out = lambda p: smin(upper(p), t(p), .01)
    o['Laces'] = (lacing(out, ROWS[1:], .064, (.0105, .0060)), 'Leg', 'black', 1)
    return o


# ---------- 56. the roller skates ----------
def rollers():
    o = {}; f = foot_f(); top = lambda p: .255 + .040 * sm((-.115 - p[..., 1]) / .075) + .016 * sm((p[..., 1] - .10) / .06)

    def upper(p):
        y, z = p[..., 1], p[..., 2]; g = f(p); e = top(p) - z; pad = .008 * bump(e - .024, .022); toe = .0060 * sm((-.262 - .35 * (z - .1) - y) / .009); heel = .0060 * sm((y - .080 - .3 * np.maximum(z - .12, 0)) / .009) * sm((.21 - z) / .009)
        return np.maximum(smax(g - .0165 - pad - toe - heel, -e, .012), np.maximum(-g - .012, .022 - z))
    o['Upper'] = (mesh(upper, LO, HI, .0040), 'Leg', 'leather', 1); o['Sole'] = (mesh(slab(f, .0260, -.012, .040, .010), (.03, -.46, -.03), (.54, .26, .06), .0036), 'Leg', 'foam', 1)
    t = tongue_f(f, .322, .028); o['Tongue'] = (mesh(t, (.20, -.40, .10), (.42, -.12, .35), .0036), 'Leg', 'leather', 1); out = lambda p: smin(upper(p), t(p), .01); o['Laces'] = (lacing(out, ROWS + [(-.222, .272)], .064, (.0092, .0062), (-.222, .286, .95)), 'Leg', 'cotton', 1)
    def star(p):      # a star on the outer side
        y, z = p[..., 1] - .010, p[..., 2] - .150; a = np.arctan2(y, z); r = np.hypot(y, z); k = np.cos(np.abs((a / (2 * np.pi / 5) + .5) % 1 - .5) * 2 * np.pi / 5 * 1.0); w = np.abs((a / (2 * np.pi / 5) + .5) % 1 - .5) * 2; d = r - (.052 - .029 * w); g = f(p)
        return np.maximum(smax(g - .0225, d, .005), np.maximum(-g, .28 - p[..., 0]))
    o['Star'] = (mesh(star, (.38, -.08, .07), (.54, .10, .23), .0030), 'Leg', 'foam', 1)
    box = lambda x, y, z, a, b, c, r=.008: lambda p: (lambda q: np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r)(np.abs(p - A(x, y, z)) - A(a, b, c) + r)
    m = [mesh(box(.290, -.085, -.020, .055, .205, .010), (.22, -.31, -.045), (.36, .14, .0), .0040, relax=2)]; wheels, hubs = [], []
    for y in (-.215, .060):
        x0 = MX(y) - .008; m += [mesh(box(x0, y, -.042, .026, .030, .022), (x0 - .05, y - .05, -.08), (x0 + .05, y + .05, -.01), .0040, relax=2), lathe(dens(A([.001, -.105], [.0085, -.105], [.0085, .105], [.001, .105]), .01), (x0, y, -.064), (1, 0, 0), nu=20)]
        for q in (1, -1):
            c = (x0 + q * .092, y, -.064); wheels.append(lathe(dens(fillet([(.020, -.030), (.048, -.030), (.048, .030), (.020, .030)], [0, .014, .014, 0], 7), .008), c, (1, 0, 0), nu=56)); hubs.append(lathe(fillet([(.001, -.0315), (.021, -.0315), (.021, .0315), (.001, .0315)], [0, .004, .004, 0], 4), c, (1, 0, 0), nu=32))
    m += [lathe(fillet([(.001, -.022), (.026, -.022), (.030, .018), (.001, .018)], [0, .008, .004, 0], 5), (MX(-.33), -.318, -.030), nrm(A(0, .45, 1)), nu=32)]
    o['Plate'] = (join(m[:-1]), 'Leg', 'steel', 1); o['Stop'] = (m[-1], 'Leg', 'leather', 1); o['Wheels'] = (join(wheels), 'Leg', 'leather', 1); o['Hubs'] = (join(hubs), 'Leg', 'steel', 1)
    return o


# ---------- 52. the leather shoes ----------
def shoes():
    o = {}; f = foot_f(1.18, .42, .30); top = lambda p: .140 + .075 * sm((-.125 - p[..., 1]) / .075) + .018 * sm((p[..., 1] - .10) / .07)

    def upper(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; g = f(p); e = top(p) - z; cap_ = y + .262 + .28 * (z - .10); line = .0045 * bump(cap_, .0038) + .0018 * bump(cap_ - .010, .0022)
        quarter = .0045 * sm((y + .170 - .75 * (z - .13) + 1.2 * np.maximum(np.abs(x - MX(y)) - .055, 0) * 0) / .004) * sm((np.abs(x - MX(y)) - .020) / .004); edge = -.0028 * bump(e - .010, .0026)
        return np.maximum(smax(g - .0110 + line - quarter - edge, -e, .007), np.maximum(-g - .012, .022 - z))
    o['Upper'] = (mesh(upper, LO, HI, .0038), 'Leg', 'gloss', 1)
    welt = slab(f, .0210, .014, .0265, .005); heel = lambda p: smax(slab(f, .0185, -.001, .020, .004)(p), np.where(p[..., 1] > .0, .055 - p[..., 1], p[..., 1] + .105), .006)
    o['Sole'] = (mesh(welt, LO, (.54, .26, .05), .0032), 'Leg', 'dark', 1); o['Heel'] = (mesh(heel, LO, (.54, .26, .04), .0032), 'Leg', 'black', 1)
    out = upper; o['Laces'] = (lacing(out, [(-.236, .196), (-.216, .210), (-.200, .224)], .032, (.0060, .0045), (-.198, .226, .62)), 'Leg', 'black', 1)
    return o


# ---------- 19. the winter boots ----------
def winter_boots():
    o = {}; f = foot_f(); T_ = lambda p: .262 + .022 * sm((-.10 - p[..., 1]) / .08)

    def upper(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; g = f(p); e = T_(p) - z; quilt = .0060 * bump(z - .215 - .02 * np.cos(9 * np.arctan2(x - .26, -y)) * 0, .0045) * (y > -.20) + .0060 * bump(z - .165, .0045) * (y > -.215)
        toe = .0070 * sm((-.235 - .55 * (z - .1) - y) / .010); heel = .0065 * sm((y - .070 - .4 * np.maximum(z - .09, 0)) / .010) * sm((.160 - z) / .010); rand = .0060 * sm((.092 - z) / .005)
        return np.maximum(smax(g - .0250 - .006 * bump(z - .19, .03) + quilt - toe - heel - rand, -e, .014), np.maximum(-g - .012, .040 - z))
    o['Upper'] = (mesh(upper, LO, (.56, .28, .34), .0042), 'Leg', 'leather', 1); g0 = flat(f, 0.)

    def sole(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; a = np.arctan2(x - .28, -(y + .08)); lug = .0095 * sm(np.cos(a * 22) * 3 + .4) * sm((.030 - z) / .004); d = g0(p) - .0365 - lug * 0 + .0085 * sm(.5 - np.cos(a * 22) * 3) * sm((.032 - z) / .004); return np.maximum(smax(d, np.maximum(z - .064 - .010 * sm((y - .06) / .05), -.001 - z), .010), -.06 - g0(p))
    o['Sole'] = (mesh(sole, (.02, -.46, -.01), (.56, .28, .10), .0034), 'Leg', 'black', 1); o['Welt'] = (mesh(slab(f, .0385, .058, .069, .004), (.02, -.46, .04), (.56, .28, .09), .0032), 'Leg', 'gum', 1)

    def fur(p):      # tufts round the top
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; g = f(p); a = np.arctan2(x - .255, -(y + .03)); zc = T_(p) + .012; tuft = .0075 * np.sin(a * 21 + 3 * np.sin(z * 60)) * np.sin(z * 105 + 2.2 * np.sin(a * 9)) + .0040 * np.sin(a * 47 + z * 190)
        return np.maximum(np.hypot(np.maximum(np.abs(g - .022) - .012, 0), np.maximum(np.abs(z - zc) - .016, 0)) - .0170 - tuft, -g - .012)
    o['Fur'] = (mesh(fur, (.02, -.32, .20), (.52, .22, .37), .0036, relax=3), 'Leg', 'fur', 1)
    t = tongue_f(f, .300, .034, .060); out = lambda p: smin(upper(p), t(p), .01); R = [(-.262, .205), (-.243, .225), (-.226, .247), (-.222, .268)]; o['Tongue'] = (mesh(t, (.20, -.40, .10), (.42, -.12, .33), .0036), 'Leg', 'leather', 1); o['Laces'] = (lacing(out, R, .066, (.0092, .0070), None, .0050), 'Leg', 'cream', 1); o['Hooks'] = (eyelets(out, R, .078, .0085, .002), 'Leg', 'brass', 1)
    return o


# ---------- 53. the rubber boots ----------
def rain_boots():
    o = {}; f = foot_f(); top = .345

    def upper(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; g = f(p); wide = .020 + .014 * sm((z - .18) / .14); rim = .0075 * sm((z - top + .034) / .004); band = .0055 * sm((.074 - z) / .004) + .0045 * sm((y - .128) / .010) * sm((.20 - z) / .010); toe = .0045 * sm((-.290 - y) / .010) * (z < .22)
        return np.maximum(smax(g - wide - rim - band - toe, z - top, .010), np.maximum(-g - .012, .012 - z))
    m = mesh(upper, (.0, -.46, 0), (.56, .28, .37), .0042); z = m['v'][:, 2]; k = 1 - .30 * sm((.0755 - z) / .003) - .22 * sm((z - top + .033) / .003); o['Boot'] = (dye(m, k), 'Leg', 'wet', 1)
    g0 = flat(f, 0.)

    def sole(p):
        a = np.arctan2(p[..., 0] - .28, -(p[..., 1] + .08)); d = g0(p) - .0290 + .0075 * sm(.5 - np.cos(a * 26) * 3); return np.maximum(smax(d, np.abs(p[..., 2] - .009) - .0100, .005), -.06 - g0(p))
    m = mesh(sole, (.02, -.46, -.01), (.56, .28, .04), .0034); o['Sole'] = (dye(m, .5), 'Leg', 'wet', 1)
    return o


# ---------- 54. the cowboy boots ----------
def cowboy_boots():
    o = {}; f = foot_f(1.42, 1.15, .55); side = lambda p: np.arctan2(p[..., 0] - .255, -(p[..., 1] + .03)); top = lambda p: .338 + .040 * np.cos(2 * side(p)) - .006

    def upper(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; g = f(p); a = side(p); wide = .0150 + .020 * sm((z - .16) / .16); e = top(p) - z; pipe = .0055 * bump(e - .006, .007); vamp = z - .168 - .045 * np.cos(2 * a) * (np.abs(a) < np.pi / 2) ; over = .0050 * sm(-vamp / .004); seam = .0055 * bump(np.minimum(np.abs(a - np.pi / 2), np.abs(a + np.pi / 2)) * .17, .0040) * (vamp > 0)
        return np.maximum(smax(g - wide - pipe - over - seam, -e, .010), np.maximum(-g - .012, .026 + .022 * sm((y + .150) / .05) - z))
    m = mesh(upper, (.0, -.50, 0), (.56, .28, .40), .0040); o['Boot'] = (m, 'Leg', 'leather', 1)
    # the sole, the heel under it at the back, the arch dark between them
    o['Sole'] = (mesh(slab(f, .0190, -.002, .030, .006), (.02, -.50, -.01), (.56, -.09, .05), .0032), 'Leg', 'dark', 1); g0 = flat(f, 0.); o['Arch'] = (mesh(slab(f, .0100, .004, .060, .006), (.02, -.20, -.01), (.56, .28, .08), .0036), 'Leg', 'black', 1)
    heel = lambda p: smax(smax(g0(p) - .0215 + .20 * np.maximum(.050 - p[..., 2], 0), np.maximum(p[..., 2] - .050, -.001 - p[..., 2]), .005), .040 - .3 * (.05 - p[..., 2]) * -1 - p[..., 1], .006)
    o['Heel'] = (mesh(heel, (.02, .0, -.01), (.56, .28, .07), .0032), 'Leg', 'dark', 1)

    def at(a, z):      # the boot's outside there, straight out from its middle
        lo_, hi_ = np.full(np.shape(a), .06), np.full(np.shape(a), .34); d = np.stack([np.sin(a), -np.cos(a), 0 * a], -1); c = np.stack([0 * a + .255, 0 * a - .03, z], -1)
        for _ in range(30): m = (lo_ + hi_) / 2; q = upper(c + d * m[:, None]) < 0; lo_, hi_ = np.where(q, m, lo_), np.where(q, hi_, m)
        return c + d * (lo_ + .0005)[:, None]
    rows = []; v = np.linspace(-1, 1, 40)
    for a0 in (0, np.pi):      # pointed arches on the shaft, one in the other, in front and behind
        for k in range(3): w = 1.02 - .27 * k; rows.append(stitch(upper, at(a0 + v * w, .338 - .022 * k - (.120 - .030 * k) * (1 - np.abs(v)) ** 1.3 + .010 * np.cos(v * 9)), .0012, .0036, .013, .007))
    y = lambda x: MX(-.30) + x; rows += [stitch(upper, curve([(y(-.075), -.255, .20), (y(-.045), -.330, .17), (y(0), -.292, .19), (y(.045), -.330, .17), (y(.075), -.255, .20)], 10), .0012, .0036, .013, .007)]
    o['Thread'] = (join(rows), 'Leg', 'cream', 1)
    tabs = []
    for q in (1, -1): p0 = A(.255 + q * .200, -.03, .315); s, n = lie(upper, [p0 - A(0, 0, .035), p0 - A(0, 0, .010), p0 + A(0, 0, .010)], .003); w = np.vstack([s, s[-1] + A(q * .004, 0, .030), s[-1] + A(-q * .012, 0, .036), s[-1] + A(-q * .022, 0, .010)]); tabs.append(along(curve(w, 8), A(q, 0, 0), .0140, .0040, 14, m=4.))
    o['Tabs'] = (join(tabs), 'Leg', 'leather', 1)
    return o


# ---------- 55. the sandals ----------
def sandals():
    o = {}; f = foot_f(); lo, hi = (.02, -.46, -.01), (.56, .28, .30)
    o['Bed'] = (mesh(slab(f, .0290, .012, .044, .010), lo, (.56, .28, .07), .0034), 'Leg', 'gum', 1); o['Sole'] = (mesh(slab(f, .0300, -.002, .016, .005), lo, (.56, .28, .03), .0034), 'Leg', 'black', 1)

    ring = lambda p: p[..., 2] - .197 + .25 * (p[..., 1] + .03)      # the ankle's strap: higher in front

    def strap(d, thick=.0135):      # a strap where d < 0, its edges sewn
        def g(p):
            q = d(p); e = f(p); return np.maximum(smax(e - thick + .0028 * bump(q + .009, .0024), q, .006), -e - .006)
        return g
    toe = strap(lambda p: np.maximum(np.abs(p[..., 1] + .272 + .10 * (p[..., 0] - .28)) - .036, .03 - p[..., 2])); ankle = strap(lambda p: np.abs(ring(p)) - .0215, .0155)
    mid = strap(lambda p: np.maximum(np.maximum(np.abs(p[..., 0] - MX(p[..., 1])) - .019, ring(p)), np.maximum(np.maximum(p[..., 1] + .19, -.262 - p[..., 1]), .10 - p[..., 2])), .0145); heel = strap(lambda p: np.maximum(np.maximum(np.abs(p[..., 1] - .070 - .25 * (p[..., 2] - .1)) - .021, ring(p)), .03 - p[..., 2]))
    o['Straps'] = (join([mesh(g, lo, hi, .0036) for g in (toe, ankle, mid, heel)]), 'Leg', 'leather', 1)
    b = []
    for g, p in ((toe, (.455, -.290, .120)), (ankle, (.50, -.07, .207))):
        q, n = lie(g, [p], .0035); x, w, _ = frame(n[0]); t = np.linspace(0, 2 * np.pi, 41)[:-1]; e = 4.; k = (np.abs(np.cos(t)) ** e + np.abs(np.sin(t)) ** e) ** (-1 / e); b.append(along(q[0] + .026 * (k * np.cos(t))[:, None] * x + .030 * (k * np.sin(t))[:, None] * w, n[0], .0046, .0044, 10, closed=True)); b.append(along(np.linspace(q[0] - w * .030, q[0] + w * .010, 6), n[0], .0036, .0036, 8))
    o['Buckles'] = (join(b), 'Leg', 'brass', 1)
    return o


# ---------- 20. the slippers with ears ----------
def bunnies():
    o = {}; f = foot_f(); top = lambda p: .158 + .085 * sm((-.115 - p[..., 1]) / .06) + .014 * sm((p[..., 1] - .12) / .06); pile = lambda p: .0026 * np.sin(p[..., 0] * 150 + 2 * np.sin(p[..., 2] * 70)) * np.sin(p[..., 1] * 140 + 2 * np.sin(p[..., 0] * 60)) * np.sin(p[..., 2] * 150)
    fat = lambda p: .024 + .016 * sm((-.16 - p[..., 1]) / .10)

    def upper(p):
        z = p[..., 2]; g = f(p); e = top(p) - z; return np.maximum(smax(g - fat(p) - .010 * bump(e - .018, .018) - pile(p), -e, .020), np.maximum(-g - .012, .022 - z))
    o['Slipper'] = (mesh(upper, (.0, -.46, 0), (.56, .28, .32), .0038, relax=3), 'Leg', 'plush', 1); o['Sole'] = (mesh(slab(f, .0340, -.001, .026, .008), (.0, -.46, -.01), (.56, .28, .05), .0036), 'Leg', 'cream', 1)
    cx = MX(-.26)

    def ear(q, inner):      # up from the toe, leaning forward a little, one with its tip bent
        a, b, c = A(cx + q * .055, -.262, .232), A(cx + q * .072, -.300, .330), A(cx + q * (.082 if q < 0 else .105), -.306 - (.030 if q > 0 else 0), .420 if q < 0 else .395); ax = curve([a, b, c], 14)[::4]; r = np.interp(np.linspace(0, 1, len(ax)), [0, .25, .6, .9, 1], [.026, .036, .040, .028, .018])
        def g(p):
            u = p.copy(); u[..., 1] = (p[..., 1] - np.interp(p[..., 2], ax[:, 2], ax[:, 1])) * 1.9 + np.interp(p[..., 2], ax[:, 2], ax[:, 1]); d = tube(u, ax, r); front = p[..., 1] - np.interp(p[..., 2], ax[:, 2], ax[:, 1])
            if inner: return np.maximum(tube(u, ax, r * .62) - .002, np.maximum(front + .0145, -front - .026))
            return d - pile(p) * .7 + .006 * sm(-tube(u, ax, r * .62) / .006) * (front < 0)
        return g
    lo, hi = (cx - .16, -.40, .19), (cx + .18, -.20, .47); o['Ears'] = (join([mesh(ear(q, 0), lo, hi, .0036, relax=3) for q in (1, -1)]), 'Leg', 'plush', 1); o['Inside'] = (join([mesh(lambda p, q=q: np.maximum(tube(np.stack([p[..., 0], p[..., 1] * 1., p[..., 2]], -1), *EAR(cx, q)), -9.), lo, hi, .0034, relax=3) for q in (1, -1)]), 'Leg', 'pinkish', 1)
    b = []
    for q in (1, -1): p, n = lie(upper, [(cx + .010 + q * .062, -.40, .165)], .0); g = np.linspace(.03, np.pi - .03, 16); b.append(lathe([(.0165 * np.sin(k), -.0125 * np.cos(k)) for k in g], p[0], n[0], nu=24))
    o['Eyes'] = (join(b), 'Leg', 'screen', 1); p, n = lie(upper, [(cx + .010, -.42, .135)], .002); g = np.linspace(.03, np.pi - .03, 16); o['Nose'] = (lathe([(.0170 * np.sin(k), -.0130 * np.cos(k)) for k in g], p[0], n[0], 1.25, .85, nu=24), 'Leg', 'pinkish', 1)
    c = A(.272, .232, .110); tail = lambda p: np.linalg.norm(p - c, axis=-1) - .046 - pile(p) * 1.6; o['Tail'] = (mesh(tail, c - .07, c + .07, .0036, relax=3), 'Leg', 'fur', 1)
    return o


def EAR(cx, q):
    """the pink inside of an ear: a line along its front, and how thick"""
    a, b, c = A(cx + q * .058, -.276, .262), A(cx + q * .072, -.316, .330), A(cx + q * (.081 if q < 0 else .102), -.322 - (.026 if q > 0 else 0), .398 if q < 0 else .378); ax = curve([a, b, c], 14)[::4]; return ax, np.interp(np.linspace(0, 1, len(ax)), [0, .5, 1], [.010, .0185, .010])
