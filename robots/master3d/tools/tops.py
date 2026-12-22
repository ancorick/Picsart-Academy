"""The wardrobe's tops: see wardrobe.py"""
import numpy as np
from geo import P, A, nrm, smin, smax, lathe, fillet, dens, frame, slope, closed_strip, vnormals, grad, ell, tube, rcone, leg_f, hand_f
from wardrobe import *
from wardrobe import T, H, sm, bump


# ---------- 1. the hoodie ----------
def hoodie():
    o = {}; z1 = BANDZ[1]
    off = lambda z: .031 + .020 * bump(z - .578, .055) + .003 * bump(z - .80, .10)

    def cloth(p):      # the outside of the body's cloth, without its edges
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; a = np.arctan2(x, -(y - P['torso_y']))
        low = sm((.66 - z) / .10) * sm((z - z1 + .004) / .03)
        fold = .0038 * low * np.cos(19 * a + 1.7 * np.sin(3 * a)) + .0045 * bump(z - .60 - .03 * np.sin(2 * a + .6), .018) * np.sin(3 * a + .5)
        arm = np.abs(np.abs(a) - 1.35); fold = fold + .0055 * bump(arm - .55, .5) * np.sin((z - .55 * np.abs(np.abs(a) - 1.35)) * 46) * sm((z - .66) / .06) * sm((.93 - z) / .06)
        return T.f(p) - off(z) - fold * (.2 + .8 * sm((np.abs(a) - .42) / .30))

    def body(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; f = T.f(p)
        cut = np.maximum(z1 - .012 - z, .20 - np.where(z > .95, np.hypot(x, y), 9.))
        return np.maximum(smax(cloth(p), cut, .014), -f - .02)
    o['Body'] = (mesh(body, (-.47, -.47, .47), (.47, .41, 1.15), .0042), None, 'fleece', 0)
    o['Band'] = (knit_band(), None, 'rib', 0)

    # the kangaroo pocket: a thick piece of its own, its slanting sides open and bound with the ribs' knit, which is of
    # another shade in any colour
    def slant(x, z): return ((np.abs(x) - .232) * .110 + (z - .592) * .100) / np.hypot(.110, .100)      # from (.232, .592) up to (.132, .702)

    def pocket(p):
        x, z = p[..., 0], p[..., 2]; s = slant(x, z); d = np.maximum(np.maximum(np.maximum(.524 - z, z - .702), np.abs(x) - .232), s); f = cloth(p)
        sew = .0045 * np.maximum(bump(z - .682, .0036), bump(z - .546, .0036) * 0) * (d < -.004) + .0050 * bump(s + .030, .0036)
        return np.maximum(smax(f - .0215 - .006 * bump(s + .012, .014) + sew, d, .012), -.012 - f)
    m = mesh(pocket, (-.26, -.50, .50), (.26, -.20, .73), .0031); x, z = m['v'][:, 0], m['v'][:, 2]; s = slant(x, z); on = sm((s + .030) / .003)
    d = np.maximum(np.maximum(np.maximum(.524 - z, z - .702), np.abs(x) - .232), s); line = bump(d + .012, .0042) * (1 - on)      # (a lighter seam round it: it is seen in black too)
    o['Pocket'] = (dye(m, 1 - .44 * on - .35 * line, (.040 * on + .055 * line)[:, None] * np.ones(3)), None, 'fleece', 0)

    # the hood: down on the back, its thick edges come round the neck, over the shoulders, and meet on the chest
    a = np.linspace(0, 2 * np.pi, 73)[:-1]; c, s = np.cos(a), np.sin(a); fr = sm((c + .10) / 1.10); bk = sm((-c - .1) / .9)
    ring = np.stack([s * (.322 - .030 * fr ** 2), np.where(c > 0, -.352 * c, -.300 * c), 1.082 - .096 * fr ** 1.6 - .002 * bk], -1); rr = .064 - .010 * fr + .004 * bk
    ring = np.vstack([ring, ring[:1]]); rr = np.r_[rr, rr[:1]]

    def hood(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax_ = np.abs(x)
        d = tube(p, ring, rr) - .0050 * np.sin(ax_ * 34 + z * 40) * sm((y + .22) / .1)
        bag = smin(ell(p, (0, .285, .985), (.335, .130, .130)), ell(p, (0, .322, .862), (.185, .096, .135)), .11)
        bag = bag + .0055 * bump(x, .0055) * (y > .3)                                     # the seam down its middle
        bag = bag + .0060 * np.sin((z - .55 * ax_ ** 1.3) * 62) * sm((ax_ - .02) / .06) * sm((y - .30) / .05)   # its folds
        d = smin(d, bag, .055)
        d = smax(d, -ell(p, (0, .195, 1.150), (.215, .125, .100)), .03)                       # its opening
        d = smax(d, z - 1.150 + .06 * sm((-.1 - y) / .2), .02)                                  # under the head
        gap = np.where((y < -.12), .0085 + .62 * np.maximum(z - .955, 0) - ax_, -.3)                    # the two edges meet in front
        return np.maximum(smax(d, gap, .012), -(T.f(p) + .010))
    m = mesh(hood, (-.42, -.44, .70), (.42, .48, 1.18), .0042); v, n = m['v'], m['n']; r = np.hypot(v[:, 0], v[:, 1])
    inside = sm((-(n[:, 0] * v[:, 0] + n[:, 1] * v[:, 1]) / r + .05) / .35) * sm((v[:, 2] - .955) / .03) * (T.f(v) > .012)      # its lining, darker
    o['Hood'] = (dye(m, 1 - .52 * inside, .022 * inside[:, None] * np.ones(3)), None, 'fleece', 0)

    # the strings, out of metal eyelets, with metal ends
    surf = lambda p: np.minimum(cloth(p), hood(p)); cords, ends, eyes = [], [], []
    for q, low in ((1, .782), (-1, .752)):
        p0 = A(.060 * q, -.42, .962); pts, n = lie(surf, curve([p0, (.066 * q, -.42, .92), (.070 * q, -.41, .86), (.067 * q, -.40, low)], 14), .0092)
        cords.append(along(pts, n, .0096, .0096, 14)); d = nrm(pts[-1] - pts[-3])
        ends.append(along(np.linspace(pts[-1] - d * .008, pts[-1] + d * .036, 14), n[-1], .0118, .0118, 16))
        e, m = lie(surf, [p0], .001); t = np.linspace(0, 2 * np.pi, 33)[:-1]; x, y, _ = frame(m[0])
        eyes.append(along(e[0] + .0150 * (np.cos(t)[:, None] * x + np.sin(t)[:, None] * y), m[0], .0052, .0046, 12, closed=True))
    o['Strings'] = (join(cords), None, 'cord', 0); o['Tips'] = (join(ends + eyes), None, 'steel', 0)
    S, C = long_sleeve(); o['Sleeve'] = (S, 'UpperArm', 'fleece', 1); o['Cuff'] = (C, 'UpperArm', 'rib', 1); o['Armhole'] = (armhole(), 'UpperArm', 'fleece', 1)
    return o


# ---------- 2. the T-shirt ----------
WHITE = dec((238, 238, 242))


def tee():
    o = {}; HEM = .452

    def cloth(p):
        z = p[..., 2]; a = round_(p); return hanging(p) - .024 - .010 * bump(z - .60, .07) - body_folds(p, .59, .9) - .0040 * np.cos(9 * a + 1.) * sm((.56 - z) / .08) * (.35 + .65 * sm((np.abs(a) - .5) / .4))

    def body(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = np.hypot(x, (y + .012) * .97); hem = HEM + .006 * np.cos(2 * round_(p))
        return np.maximum(smax(cloth(p) + .0032 * bump(z - hem - .024, .0032), np.maximum(hem - z, .214 - np.where(z > .9, r, 9.)), .010), -T.f(p) - .02)
    o['Body'] = (mesh(body, (-.47, -.47, .43), (.47, .41, 1.14), .0042), None, 'twill', 0)
    o['Collar'] = (crew(.022, .020, .0018, .008), None, 'twill', 0)
    # the print: Picsart Academy, its letters from pink to violet in a white edge: it reads on any colour
    zc = .790; g = plan('Picsart\nAcademy', .062, gap=.98)

    def print_(p):
        f = cloth(p); d = g(p[..., 0], p[..., 2] - zc) - .0125; return np.maximum(smax(f - .0045, d, .004), np.maximum(-.006 - f, p[..., 1]))
    m = mesh(print_, (-.24, -.46, .66), (.24, -.30, .92), .0025, relax=3); x, z = m['v'][:, 0], m['v'][:, 2]; ink = sm(.5 - g(x, z - zc) / .0022); t = sm((x + .19) / .38)[:, None]
    o['Print'] = (dye(m, 0., WHITE * (1 - ink[:, None]) + ink[:, None] * (dec((240, 36, 140)) * (1 - t) + dec((92, 46, 214)) * t)), None, 'twill', 0)
    o['Sleeve'] = (short_sleeve(), 'UpperArm', 'twill', 1); o['Armhole'] = (armhole(.018), 'UpperArm', 'twill', 1)
    return o


# ---------- 3. the sweatshirt ----------
def sweatshirt():
    o = {}; z1 = BANDZ[1]

    def cloth(p):
        z = p[..., 2]; a = round_(p); low = sm((.66 - z) / .10) * sm((z - z1 + .004) / .03); return T.f(p) - .030 - .021 * bump(z - .578, .055) - body_folds(p) - .0036 * low * np.cos(17 * a + 1.7 * np.sin(3 * a)) * (.3 + .7 * sm((np.abs(a) - .4) / .3))

    def vee(p):      # the knitted corner under the collar
        x, z = np.abs(p[..., 0]), p[..., 2]; return np.maximum(x * .80 - (z - .905) * .60, z - 1.0) * (p[..., 1] < 0) + 9. * (p[..., 1] >= 0)

    def body(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = np.hypot(x, (y + .012) * .97); ax_ = np.abs(x)
        rag = np.abs((ax_ - .250) * .93 + (z - 1.0) * .36 * np.where(y < 0, 1, .8)); sew = .0045 * bump(rag, .0042) * (z > .70) + .0050 * bump(vee(p), .0040)      # the sleeves' slanting seams
        return np.maximum(smax(cloth(p) + sew, np.maximum(z1 - .012 - z, .214 - np.where(z > .9, r, 9.)), .012), -T.f(p) - .02)
    m = mesh(body, (-.47, -.47, .47), (.47, .41, 1.14), .0042); q = sm(-vee(m['v']) / .004); o['Body'] = (dye(m, 1 - .44 * q, .034 * q[:, None] * np.ones(3)), None, 'fleece', 0)
    o['Band'] = (knit_band(), None, 'rib', 0); o['Collar'] = (crew(.030, .027, .0030, .010), None, 'rib', 0)
    S, C = long_sleeve(); o['Sleeve'] = (S, 'UpperArm', 'fleece', 1); o['Cuff'] = (C, 'UpperArm', 'rib', 1); o['Armhole'] = (armhole(), 'UpperArm', 'fleece', 1)
    return o


# ---------- 4. the checked shirt ----------
def check(u, v, p=.118):
    """a tartan: how much of the colour, and the light threads added, at u across and v up"""
    band = lambda t: sm((.5 - np.abs((t / p) % 1 - .5) - .27) / .02 + .5)      # (dark stripes, as wide as the light ones)
    thin = lambda t, at: sm((.040 - np.abs((t / p - at) % 1 - .5)) / .012)
    d = band(u) * .5 + band(v) * .5; k = 1 - .74 * d; w = np.maximum(thin(u, .5), thin(v, .5)); y = np.maximum(thin(u, 0), thin(v, 0)) * .8
    return k * (1 - .55 * w) * (1 - .5 * y), (w * .34 + y * .10 * (1 - d))[:, None] * np.ones(3)


def shirt():
    o = {}; W = .0205; tail = lambda a: .432 + .046 * sm((np.abs(np.sin(a)) - .55) / .45)      # longer in front and behind

    def cloth(p):
        z = p[..., 2]; a = round_(p); return hanging(p) - .026 - .010 * bump(z - .60, .07) - body_folds(p, .59, 1.1) - .0045 * np.cos(8 * a + 1.) * sm((.57 - z) / .09) * (.35 + .65 * sm((np.abs(a) - .4) / .4))

    def body(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; a = round_(p); hem = tail(a); front = y < 0
        plk = .0065 * sm((W + .004 - np.abs(x)) / .003) * front - .0030 * bump(np.abs(x) - W + .005, .0024) * front      # the placket
        return np.maximum(smax(cloth(p) - plk + .0030 * bump(z - hem - .018, .0030), np.maximum(hem - z, .205 - np.where(z > .9, np.hypot(x, y), 9.)), .010), -T.f(p) - .02)
    own = lambda m, u, v, s=1.: dye(m, *(lambda q: (q[0] * s, q[1] * s))(check(u, v)))
    m = mesh(body, (-.47, -.47, .41), (.47, .41, 1.14), .0038); o['Body'] = (own(m, round_(m['v']) * .3755 + .059, m['v'][:, 2]), None, 'cloth', 0)

    def pocket(p):
        x, z = p[..., 0] - .175, p[..., 2]; d = np.maximum(np.maximum(np.abs(x) - .066, z - .850), .706 + .25 * np.abs(x) - z); f = cloth(p); return np.maximum(smax(f - .0085 - .003 * sm((z - .828) / .003), d, .007), np.maximum(-.01 - f, p[..., 1]))
    m = mesh(pocket, (.09, -.46, .68), (.27, -.22, .88), .0032); o['Pocket'] = (own(m, (m['v'][:, 0] + m['v'][:, 2]) * .7, (m['v'][:, 0] - m['v'][:, 2]) * .7, .86), None, 'cloth', 0)      # (cut on the bias, as the collar: it is seen on it)
    leaf = collar([(.006, 1.045), (.040, .985), (.122, .915), (.182, .990), (.262, 1.055), (.262, 1.10), (.02, 1.10)], .028, .014); m = mesh(leaf, (-.42, -.44, .88), (.42, .38, 1.15), .0036); a = round_(m['v']); o['Collar'] = (own(m, (a * .3 + m['v'][:, 2]) * .7, (a * .3 - m['v'][:, 2]) * .7, .86), None, 'cloth', 0)
    b = []
    for z in (.500, .592, .684, .776, .868): q, n = lie(body, [(.0, -.44, z)], .0010); b.append(lathe(fillet([(.001, -.004), (.0135, -.004), (.0135, .0035), (.0105, .0050), (.009, .0032), (.001, .0030)], [0, .001, .002, .001, .001, 0], 5), q[0], n[0], nu=32))
    o['Buttons'] = (join(b), None, 'linen', 0)
    S, C = long_sleeve(g=.024, blouse=.014, cuff=.015, rib=0., cl=.062); own(S, sleeve_ways(S['v'])[1] * .125, sleeve_ways(S['v'])[0]); own(C, sleeve_ways(C['v'])[1] * .125 + .05, sleeve_ways(C['v'])[0] + .05); o['Sleeve'] = (S, 'UpperArm', 'cloth', 1); o['Cuff'] = (C, 'UpperArm', 'cloth', 1)
    m = armhole(); o['Armhole'] = (own(m, m['v'][:, 1], m['v'][:, 2]), 'UpperArm', 'cloth', 1)
    return o


# ---------- 6. the bomber ----------
def bomber():
    o = {}; z1 = BANDZ[1]; V = lambda p: np.where(p[..., 1] < 0, .004 + .52 * np.maximum(p[..., 2] - .952, 0) - np.abs(p[..., 0]), -.3)      # open at the neck

    def cloth(p):
        z = p[..., 2]; a = round_(p); low = sm((.70 - z) / .12) * sm((z - z1 + .004) / .03)
        puff = .0065 * low * np.cos(15 * a + 1.6 * np.sin(3 * a)) + .0050 * np.sin((z + .05 * np.sin(2 * a)) * 58) * bump(z - .60, .06); return T.f(p) - .036 - .030 * bump(z - .585, .060) - body_folds(p, .64, 1.3) - puff * (.35 + .65 * sm((np.abs(a) - .25) / .3))

    def body(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; f = cloth(p); lip = .007 * bump(np.abs(x) - .018, .010) * (y < 0) - .012 * sm((.008 - np.abs(x)) / .004) * (y < 0)
        return np.maximum(smax(f - lip, np.maximum(np.maximum(z1 - .012 - z, .212 - np.where(z > .9, np.hypot(x, y), 9.)), V(p)), .012), -T.f(p) - .02)
    o['Body'] = (mesh(body, (-.49, -.49, .47), (.49, .43, 1.14), .0042), None, 'nylon', 0)
    m = knit_band(g=.036); o['Band'] = (m, None, 'rib', 0)

    def stand(p):      # the knitted collar, standing
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = np.hypot(x, y); a = np.arctan2(x, -y); up = 1.128 - .034 * sm((-y - .02) / .2); return smax(np.abs(r - .226 - .05 * (1.10 - z)) - .0150 - .0022 * np.cos(76 * a), np.maximum(np.maximum(1.00 - z, z - up), V(p) + .004), .010)
    o['Collar'] = (mesh(stand, (-.27, -.27, .98), (.27, .27, 1.15), .0034), None, 'rib', 0)

    def lining(p):      # orange, seen where it is open
        f = T.f(p); return np.maximum(smax(f - .014, np.maximum(np.maximum(.935 - p[..., 2], .200 - np.hypot(p[..., 0], p[..., 1])), np.abs(p[..., 0]) - .13), .006), np.maximum(-.01 - f, p[..., 1]))
    m = mesh(lining, (-.15, -.40, .90), (.15, -.10, 1.12), .0036); o['Lining'] = (dye(m, 0., dec((236, 112, 38))), None, 'twill', 0)
    # the zip
    z = np.arange(.468, .950, .0105); q, n = lie(T.f, np.stack([0 * z, 0 * z - .44, z], -1), .040); f2 = lambda p: np.minimum(cloth(p), T.f(p) - .036); teeth = []
    q, n = lie(lambda p: cloth(p) * (p[..., 2] > z1) + (T.f(p) - .036) * (p[..., 2] <= z1), np.stack([0 * z, 0 * z - .44, z], -1), .002)
    for i, (c, m_) in enumerate(zip(q, n)): x = A(1, 0, 0) * (.0052 if i % 2 else -.0052); teeth.append(along(np.linspace(c + x - A(.0085, 0, 0), c + x + A(.0085, 0, 0), 5), m_, .0036, .0046, 8, m=3.))
    c, m_ = q[-1], n[-1]; d = nrm(q[-3] - q[-1]); teeth.append(along(np.linspace(c - d * .010, c + d * .014, 7), m_, .0130, .0085, 14, m=3.)); teeth.append(along(np.linspace(c + d * .010 + m_ * .010, c + d * .058 + m_ * .010, 10), m_, .0085, .0042, 12, m=3.))
    o['Zip'] = (join(teeth), None, 'steel', 0)

    def welt(p):      # slanting pockets with a flap over them
        x, z = np.abs(p[..., 0]) - .232, p[..., 2] - .665; u = A(.34, .94); a, b = x * u[1] + z * u[0], -x * u[0] + z * u[1]; f = cloth(p); d = np.maximum(np.abs(a) - .022, np.abs(b) - .074); return np.maximum(smax(f - .0135, d, .009), np.maximum(-.012 - f, p[..., 1]))
    o['Pockets'] = (mesh(welt, (-.32, -.47, .56), (.32, -.16, .77), .0034), None, 'nylon', 0)
    b = [lathe(fillet([(.001, -.004), (.0110, -.004), (.0110, .004), (.001, .0055)], [0, .001, .003, 0], 5), *(t[0] for t in lie(welt, [(.232 * s, -.40, .665)], .0005)), nu=28) for s in (1, -1)]; o['Snaps'] = (join(b), None, 'steel', 0)
    S, C = long_sleeve(g=.030, blouse=.022, cuff=.013); o['Sleeve'] = (S, 'UpperArm', 'nylon', 1); o['Cuff'] = (C, 'UpperArm', 'rib', 1); o['Armhole'] = (armhole(.024), 'UpperArm', 'nylon', 1)
    # the little zipped pocket on the left sleeve
    e, tp, ax, L = arm_axis(); x, y, _ = frame(ax); U = P['arm']; r = (U['a'] * 1.055 + .030); c = tp + ax * .055 + x * (r + .004); v = nrm(ax * .8 + y * .6); o['Tab'] = (along(np.linspace(c - v * .040, c + v * .040, 12), x, .0060, .0050, 10), 'UpperArm', 'steel', 3)
    return o


# ---------- 7. the denim jacket ----------
def denim_jacket():
    o = {}; Z0, Z1 = .452, .512

    def cloth(p):
        z = p[..., 2]; return T.f(p) - .031 - .014 * bump(z - .575, .05) - body_folds(p, .60, .9)
    lines = {}

    def seams(p):      # the yokes, and the two seams that run from the pockets down to the waist
        x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; fr = np.minimum(np.abs(z - .872), np.maximum(np.abs(x - (.105 + .24 * (z - .52))), z - .872)); bk = np.minimum(np.abs(z - .900 + .10 * x), np.maximum(np.abs(x - (.115 + .26 * (z - .52))), z - .900)); return np.where(y < 0, fr, bk)

    def body(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; f = cloth(p); front = y < 0; plk = .0070 * sm((.026 - x) / .003) * sm((x + .030) / .003) * front
        return np.maximum(smax(f - plk + .0050 * bump(seams(p), .0038) * (z > Z1), np.maximum(np.maximum(Z1 - .012 - z, .210 - np.where(z > .9, np.hypot(x, y), 9.)), np.where(front, .30 * np.maximum(z - 1.0, 0) - np.abs(x) - .0, -.3)), .010), -T.f(p) - .02)
    o['Body'] = (mesh(body, (-.47, -.47, .47), (.47, .41, 1.14), .0040), None, 'denim', 0)

    def band(p):
        x, z = p[..., 0], p[..., 2]; f = T.f(p); return np.maximum(smax(f - .040 - .0050 * sm((.030 - x) / .003) * sm((x + .034) / .003) * (p[..., 1] < 0), np.abs(z - (Z0 + Z1) / 2) - (Z1 - Z0) / 2, .012), -f - .015)
    o['Band'] = (mesh(band, (-.46, -.48, Z0 - .02), (.46, .42, Z1 + .02), .0036), None, 'denim', 0)

    def patch(up, z0, z1, point):
        def f(p):
            x, z = np.abs(p[..., 0]) - .188, p[..., 2]; d = np.maximum(np.maximum(np.abs(x) - .068, z - z1), z0 + point * np.abs(x) - z); g = cloth(p); return np.maximum(smax(g - up, d, .008), np.maximum(-.012 - g, p[..., 1]))
        return f
    pocket, flap = patch(.0085, .712, .866, .16), patch(.0175, .796, .868, .40)
    o['Pockets'] = (mesh(pocket, (-.28, -.47, .69), (.28, -.20, .89), .0034), None, 'denim', 0); o['Flaps'] = (mesh(flap, (-.28, -.47, .77), (.28, -.20, .89), .0032), None, 'denim', 0)
    leaf = collar([(.010, 1.030), (.045, .965), (.165, .895), (.232, .985), (.285, 1.045), (.285, 1.10), (.02, 1.10)], .034, .016, .004); o['Collar'] = (mesh(leaf, (-.43, -.46, .87), (.43, .40, 1.15), .0036), None, 'denim', 0)
    b = []
    for f, p in ((body, (0, -.44, .585)), (body, (0, -.44, .680)), (body, (0, -.44, .775)), (body, (0, -.44, .870)), (band, (0, -.44, .482)), (flap, (.188, -.40, .815)), (flap, (-.188, -.40, .815))):
        q, n = lie(f, [p], .0010); b.append(lathe(fillet([(.001, -.004), (.0165, -.004), (.0165, .0045), (.0125, .0070), (.001, .0058)], [0, .001, .003, .002, 0], 5), q[0], n[0], nu=36))
    o['Buttons'] = (join(b), None, 'brass', 0)
    rows = []; fx = -.42
    for q in (1, -1):
        rows += [stitch(body, curve([(q * (.105 + .24 * (z - .52)) + q * .011, fx, z) for z in np.linspace(.53, .705, 5)], 6), .0014), stitch(body, curve([(q * (.105 + .24 * (z - .52)) - q * .011, fx, z) for z in np.linspace(.53, .705, 5)], 6), .0014)]
        rows += [stitch(body, curve([(q * (.115 + .26 * (z - .52)) + q * .011, .36, z) for z in np.linspace(.53, .878, 7)], 6), .0014)]
        rows += [stitch(flap, curve([(q * (.188 - .058), fx, .858), (q * (.188 - .057), fx, .829), (q * .188, fx, .807), (q * (.188 + .057), fx * .85, .829), (q * (.188 + .058), fx * .85, .858)], 7), .0012)]
        rows += [stitch(body, curve([(q * x, fx, .884) for x in np.linspace(.035, .285, 6)], 6), .0014)]
    rows += [stitch(body, curve([(x, .34, .889 - .10 * abs(x)) for x in np.linspace(-.30, .30, 13)], 5), .0014), stitch(body, [(.019, fx, z) for z in np.linspace(.525, .955, 24)], .0014), stitch(body, [(-.022, fx, z) for z in np.linspace(.525, .955, 24)], .0014)]
    a = np.linspace(-np.pi, np.pi, 90)
    for z in (Z0 + .012, Z1 - .012):
        hp = np.array([(.40 * np.sin(q), P['torso_y'] - .37 * np.cos(q), z) for q in a])
        for _ in range(8): hp[:, 2] = z; hp = np.concatenate([lie(band, hp)[0][:, :2], hp[:, 2:]], 1)
        rows.append(stitch(band, hp, .0014))
    o['Thread'] = (join(rows), None, 'thread', 0)
    S, C = long_sleeve(g=.024, blouse=.012, cuff=.016, rib=0., cl=.058); o['Sleeve'] = (S, 'UpperArm', 'denim', 1); o['Cuff'] = (C, 'UpperArm', 'denim', 1); o['Armhole'] = (armhole(), 'UpperArm', 'denim', 1)
    # a brass button on each cuff, a row of thread round it
    e, tp, ax, L = arm_axis(); x, y, _ = frame(ax); t = np.linspace(0, 2 * np.pi, 72); U = P['arm']; ca, cb = U['a'] * P['ring']['k'] + .0165, U['b'] * P['ring']['k'] + .0165; th = []
    for h_ in (L + .043 - .050, L + .043 - .012):
        q = tp + ax * h_ + ca * np.cos(t)[:, None] * x + cb * np.sin(t)[:, None] * y; q = q + (np.tan(np.radians(P['ring']['back'])) * ((q - e) @ y))[:, None] * ax; n = nrm(np.cos(t)[:, None] * x + np.sin(t)[:, None] * y); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
        for u in np.arange(0, s[-1] - .016, .026): v = np.stack([np.interp(np.linspace(u, u + .016, 5), s, q[:, j]) for j in range(3)], -1); w = np.stack([np.interp(np.linspace(u, u + .016, 5), s, n[:, j]) for j in range(3)], -1); th.append(along(v, w, .0035, .0026, 8))
    o['CuffThread'] = (join(th), 'UpperArm', 'thread', 1)
    return o


# ---------- 9. the sweater with the deer ----------
DEER = """
..#...#...#...#.
..##..#...#..##.
...#.##...##.#..
...###.....###..
.....#.....#....
......#.#.#.....
......#####.....
.....#######....
......#####.....
.......###......
"""
DEER_SIDE = """
#.#.#............
#.#.#............
.###.............
..##.............
####.............
######...........
...###........#..
....###########..
....##########...
....##########...
....#########....
....##.....##....
....#.#....#.#...
....#.#....#.#...
...##.##..##.##..
"""
FLAKE = """
...#...
.#.#.#.
..###..
#######
..###..
.#.#.#.
...#...
"""


def deer_sweater():
    o = {}; z1 = BANDZ[1]; cell = .0130; N = 192      # stitches round the body

    def cloth(p):
        z = p[..., 2]; return T.f(p) - .034 - .016 * bump(z - .578, .055) - body_folds(p, .60, .6)
    rows = np.zeros((60, N), bool); art = lambda s: np.array([[c == '#' for c in l.ljust(max(map(len, s.split())), '.')] for l in s.split()])[::-1]      # rows from below
    D, K = art(DEER_SIDE), art(FLAKE)
    for i in range(N):      # two zigzags, dots over them
        for j0 in (2, 30): rows[j0 + abs(i % 6 - 3), i] = 1; rows[j0 + abs(i % 6 - 3) + 1, i] = 1
        for j0 in (0, 8, 28, 37): rows[j0, i] |= i % 3 == 0
    n = 8; w = N // n
    for q in range(n):
        x0 = q * w + 3; F = D if q % 2 else D[:, ::-1]
        for (j, i) in np.argwhere(F): rows[11 + j, (x0 + i) % N] = 1
    for q in range(16):
        for (j, i) in np.argwhere(K): rows[40 + j, (q * 12 + i + 3) % N] = 1

    def ink(u, z):      # the pattern at so many stitches round, and a height; each stitch a little v
        v = (z - .532) / cell; f = u % 1; v = v + .30 * np.abs(f - .5) * 2 - .15; i, j = np.floor(u).astype(int) % N, np.floor(v).astype(int); return rows[np.clip(j, 0, 59), i] & (j >= 0) & (j < 60)
    st = lambda p: round_(p) / (2 * np.pi) * N + 24.5

    def body(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = np.hypot(x, (y + .012) * .97); u = st(p); knit = .0024 * np.cos(2 * np.pi * u) * sm((z - z1) / .02) + .0012 * np.cos(2 * np.pi * ((z - .532) / cell + .30 * np.abs(u % 1 - .5) * 2))
        return np.maximum(smax(cloth(p) - knit, np.maximum(z1 - .012 - z, .214 - np.where(z > .9, r, 9.)), .012), -T.f(p) - .02)
    m = mesh(body, (-.47, -.47, .47), (.47, .41, 1.14), .0033, relax=4); v = m['v']; u = st(v); q = np.mean([ink(u + a, v[:, 2] + b) for a in (-.15, .15) for b in (-.002, .002)], 0); q = q * (T.f(v) > .012); o['Body'] = (dye(m, 1 - q, None, q), None, 'knit', 0)
    o['Band'] = (knit_band(ribs=72, rib=.0036), None, 'knit', 0); o['Collar'] = (crew(.034, .027, .0036, .012), None, 'knit', 0)
    S, C = long_sleeve(g=.026, blouse=.018, ribs=26, rib=.0034); t, a = sleeve_ways(S['v']); k = a / (2 * np.pi) * 60; j = (t - .055) / cell; i = np.floor(k).astype(int); jj = np.floor(j).astype(int); z = (jj == np.abs(i % 6 - 3)) | (jj == np.abs(i % 6 - 3) + 1) | ((jj == -2) | (jj == 6)) & (i % 3 == 0); o['Sleeve'] = (dye(S, 1. - z, None, z * 1.), 'UpperArm', 'knit', 1); o['Cuff'] = (C, 'UpperArm', 'knit', 1); o['Armhole'] = (armhole(.024), 'UpperArm', 'knit', 1)
    return o


# ---------- 10. the basketball vest ----------
def jersey():
    o = {}; HEM = .445; g = plan('10', .205, wide=1.02)
    hole = lambda p: (np.hypot((p[..., 2] - .905) / .235, (p[..., 1] - .0) / .215) - 1) * .215 + 9. * (np.abs(p[..., 0]) < .19)      # the arms' openings
    neck = lambda p: .238 + .030 * sm(-p[..., 1] / .2) - np.where(p[..., 2] > .88, np.hypot(p[..., 0], (p[..., 1] + .025) * .86), 9.)
    cloth = lambda p: hanging(p) - .025 - .010 * bump(p[..., 2] - .60, .07) - body_folds(p, .60, .8) - .0045 * np.cos(9 * round_(p) + 1.) * sm((.57 - p[..., 2]) / .09) * (.35 + .65 * sm((np.abs(round_(p)) - .5) / .4))

    def edges(p):      # how far inside its edges
        return np.maximum(np.maximum(neck(p), -hole(p)), HEM - p[..., 2])

    def body(p):
        e = edges(p); f = cloth(p) - .0060 * sm((e + .026) / .004); return np.maximum(smax(f, e, .009), -T.f(p) - .004)
    m = mesh(body, (-.47, -.47, .42), (.47, .41, 1.12), .0040); v = m['v']; e = edges(v)
    band = sm((e + .0255) / .003); q = band
    o['Body'] = (dye(m, 1 - q, None, q), None, 'silk', 0)

    def number(p):
        x, y = p[..., 0], p[..., 1]; f = cloth(p); d = g(np.where(y < 0, x, -x), p[..., 2] - np.where(y < 0, .748, .790)) - .003; return np.maximum(smax(f - .0050, d, .004), np.maximum(-.008 - f, np.abs(x) - .24))
    m = join([mesh(number, (-.26, -.47, .62), (.26, -.20, .88), .0028, relax=4), mesh(number, (-.26, .20, .66), (.26, .43, .92), .0028, relax=4)]); o['Number'] = (dye(m, 0., None, 1.), None, 'silk', 0)
    return o
