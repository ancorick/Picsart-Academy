"""The wardrobe's jewellery: see wardrobe.py"""
import numpy as np
from geo import P, A, nrm, smin, smax, lathe, fillet, dens, frame, slope, closed_strip, vnormals, grad, ell, tube, rcone, leg_f, hand_f
from wardrobe import *
from wardrobe import T, H, sm, bump


# ---------- 42. the heavy chain ----------
def necklace_path(front=.905, off=.044, n=400, wide=.250, back=1.066):
    """a chain's way round the neck, down to `front` on the chest, lying `off` over the body (over what is worn there too)"""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); c, s = np.cos(a), np.sin(a); k = sm((c + .25) / 1.25)
    z = back + (front - back) * k ** 1.35; wide = wide - .030 * sm(-c / .5); off = off - .016 * sm(-c / .5); x = wide * s * (1 - .10 * k); p = np.stack([x, np.where(c > 0, -.32, .2) * np.abs(c), z], -1)
    d = nrm(p - A(0, P['torso_y'], P['torso_z']))
    for _ in range(30):      # its point of the body at that x and that height
        q = T.surf(d, off); d = nrm(d + (np.stack([x, q[:, 1], z], -1) - q) * A(1, 0, 1))
    q = T.surf(d, off); m = nrm(T.surf(d, off + .01) - q)
    # (behind, off the neck)
    r = np.hypot(q[:, 0], q[:, 1]); q[:, :2] *= np.maximum(1, .212 / np.maximum(r, 1e-6))[:, None]; return q, m


def chain():
    o = {}; q, m = necklace_path(); cl = np.vstack([q, q[:1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(cl, axis=0), axis=1))]; N = int(round(s[-1] / .0455 / 2)) * 2; links = []
    for i in range(N):
        u = (i + .0) * s[-1] / N; at = lambda v: np.array([np.interp(v % s[-1], s, cl[:, j]) for j in range(3)]); c = at(u); t = nrm(at(u + .01) - at(u - .01)); n = nrm(np.array([np.interp(u, s, np.r_[m[:, j], m[0, j]]) for j in range(3)])); n = nrm(n - t * (n @ t)); w = np.cross(t, n)
        k = np.radians(24); a = np.linspace(0, 2 * np.pi, 33)[:-1]; b = nrm(w * np.cos(k) + n * np.sin(k)); up = np.cross(t, b)
        e = 2.7; g = (np.abs(np.cos(a)) ** e + np.abs(np.sin(a)) ** e) ** (-1 / e); links.append(along(c + (.0360 * g * np.cos(a))[:, None] * t + (.0265 * g * np.sin(a))[:, None] * b, up, .0098, .0112, 12, closed=True, m=2.6))
    o['Links'] = (join(links), None, 'metal', 0)
    g = letters('PA', .190, .046); z0 = .772; f = lambda p: T.f(p)

    def pend(p):
        d = g(p[..., 0], p[..., 2] - z0); h_ = T.f(p) - .052; return smax(smax(d, np.abs(h_) - .0175, .008), h_ - .0175 + .006 * sm((d + .006) / .008), .002)
    o['Letters'] = (mesh(pend, (-.20, -.50, .65), (.20, -.30, .89), .0030), None, 'metal', 0)
    # the two rings it hangs by
    rings = []
    for x in (-.110, .070):
        zt = z0 + .095; pts = []; t = np.linspace(0, 2 * np.pi, 33)[:-1]
        i = np.argmin(np.abs(q[:, 0] - x) + (q[:, 1] > 0) * 9); zc = (zt - .012 + q[i, 2]) / 2; h_ = max((q[i, 2] - zt + .012) / 2 + .004, .016)
        y = lie(f, [(x, -.40, zc)], .052)[0][0, 1]; rings.append(along(np.stack([0 * t + x, y + .020 * np.cos(t), zc + h_ * np.sin(t)], -1), A(1, 0, 0), .0068, .0068, 10, closed=True))
    o['Rings'] = (join(rings), None, 'metal', 0)
    return o


def beads(p, n, r, up):
    """balls along a way, close together: r for each"""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; out = []; u = 0.; t = np.linspace(.04, np.pi - .04, 18)
    while u < s[-1]:
        q = np.array([np.interp(u, s, p[:, j]) for j in range(3)]); m = np.array([np.interp(u, s, n[:, j]) for j in range(3)]); k = r(u / s[-1]) if callable(r) else r
        out.append(lathe([(k * np.sin(a), -k * np.cos(a)) for a in t], q + m * up, A(0, 0, 1), nu=22)); u += k * 2.04
    return join(out)


close = lambda q, m: (np.vstack([q, q[:1]]), np.vstack([m, m[:1]]))


# ---------- 41. the thin chain ----------
def necklace():
    """a fine chain of small links, a little round plate on it"""
    q, m = necklace_path(front=.880, off=.046); c, cm = close(q, m); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; N = int(round(s[-1] / .0215 / 2)) * 2; out = []; a = np.linspace(0, 2 * np.pi, 21)[:-1]
    for i in range(N):
        at = lambda v, w: np.array([np.interp(v % s[-1], s, w[:, j]) for j in range(3)]); u = i * s[-1] / N; p = at(u, c); t = nrm(at(u + .01, c) - at(u - .01, c)); n = nrm(at(u, cm)); n = nrm(n - t * (n @ t)); w = np.cross(t, n); k = np.radians(35 if i % 2 else -35); b = w * np.cos(k) + n * np.sin(k)
        out.append(along(p + (.0165 * np.cos(a))[:, None] * t + (.0115 * np.sin(a))[:, None] * b, np.cross(t, b), .0056, .0056, 9, closed=True))
    i = np.argmin(q[:, 2]); p, n = q[i], m[i]; d = lie(T.f, [p - A(0, 0, .062)], .052); out.append(lathe(fillet([(.001, -.006), (.049, -.006), (.049, .006), (.041, .006), (.038, .003), (.001, .003)], [0, .004, .004, .002, .002, 0], 5), d[0][0], d[1][0], nu=48)); out.append(along(np.stack([0 * a, .0105 * np.cos(a), .0125 * np.sin(a)], -1) + p - A(0, 0, .008), A(1, 0, 0), .0038, .0038, 8, closed=True))
    return {'Links': (join(out), None, 'metal', 0)}


# ---------- 43. the heart ----------
def heart():
    q, m = necklace_path(front=.892, off=.046); o = {'Cord': (along(q, m, .0082, .0082, 12, closed=True), None, 'gold', 0)}; z0 = .700; h = .160

    def flat(x, z):      # a heart's outline, its point at z0
        x, z = np.abs(x) / h, (z - z0) / h; a = np.where(z + x > 1, np.hypot(x - .25, z - .75) - .35355, np.minimum(np.hypot(x, z - 1), np.hypot(x - .5 * np.maximum(x + z, 0), z - .5 * np.maximum(x + z, 0))) * np.where(x > z, 1, -1)); return a * h

    def gem_(p):
        d = flat(p[..., 0], p[..., 2]); g = T.f(p) - .064; return np.maximum(smax(d, np.abs(g) - .030 * np.sqrt(np.clip(-d / .052, 0, 1) * (2 - np.clip(-d / .052, 0, 1)) + .02), .012), p[..., 1])
    o['Heart'] = (mesh(gem_, (-.14, -.56, .66), (.14, -.28, .92), .0032, relax=5), None, 'wet', 0); a = np.linspace(0, 2 * np.pi, 25)[:-1]; p = q[np.argmin(q[:, 2])]; o['Ring'] = (along(np.stack([0 * a, .016 * np.cos(a) - .004, .022 * np.sin(a)], -1) + p - A(0, 0, .014), A(1, 0, 0), .0055, .0055, 10, closed=True), None, 'gold', 0)
    return o


# ---------- 44. the pearls ----------
def pearls():
    q, m = necklace_path(front=.945, off=.030); i = np.argmax(q[:, 1]); q, m = np.roll(q, -i, 0), np.roll(m, -i, 0); c, cm = close(q, m); return {'Pearls': (beads(c, cm, lambda u: .0205 + .0125 * bump(u - .5, .22), .012), None, 'pearl', 0)}


# ---------- 45. the hoops ----------
def hoops():
    """a ring through the lower edge of each ear's pad"""
    a = np.linspace(0, 2 * np.pi, 65)[:-1]; R = .118; c = A(.735, .070, 1.250); q = np.stack([.10 * R * np.sin(a) * 0 + 0 * a, R * np.sin(a), R * np.cos(a)], -1); k = np.radians(24); q = q @ A([np.cos(k), np.sin(k), 0], [-np.sin(k), np.cos(k), 0], [0, 0, 1]); u = nrm(q); ring = along(c + q, u, .0230, .0210, 18, closed=True)
    stud = lathe([(.027 * np.sin(t), -.027 * np.cos(t)) for t in np.linspace(.04, np.pi - .04, 18)], c + A(.012, 0, R + .012), A(0, 0, 1), nu=22); M = join([ring, stud]); return {'Hoops': (join([M, mirror(M)]), None, 'metal', 0)}


# ---------- 46. the bracelets ----------
def bracelets():
    """three on the right wrist: a smooth ring, a twisted one, one of beads"""
    from extras import wrist
    (w, _, _), down, e, ax, x, y = wrist(); a = np.linspace(0, 2 * np.pi, 121)[:-1]; out = []

    def way(d, off):
        lo, hi = np.full(120, .05), np.full(120, .30); u = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y
        for _ in range(34):
            r = (lo + hi) / 2; t = d + np.tan(np.radians(P['ring']['back'])) * (r * np.sin(a)); p = e + t[:, None] * ax + r[:, None] * u; i = w(p) < off; lo, hi = np.where(i, r, lo), np.where(i, hi, r)
        return p, u
    p, u = way(.062, .016); out.append(along(p, u, .0135, .0120, 14, closed=True)); p, u = way(.098, .018)
    for q in (0, np.pi): t = np.cos(a * 15 + q)[:, None], np.sin(a * 15 + q)[:, None]; out.append(along(p + .0085 * (t[0] * u + t[1] * ax), u, .0085, .0085, 10, closed=True))
    p, u = way(.136, .014); out.append(beads(*close(p, u), .0150, 0.)); return {'Rings': (join(out), 'Forearm', 'metal', 4)}


# ---------- 48. the crown ----------
def crown():
    """a ring with five points round the antenna, a ball on each, stones on the ring"""
    o = {}; Z = 2.112; c0 = A(0, .03); W, D = .335, .318

    def ring(p):
        x, y, z = p[..., 0] / W, (p[..., 1] - c0[1]) / D, p[..., 2] - Z; r = np.hypot(x, y); a = np.arctan2(x, -y); u = np.abs((a * 5 / (2 * np.pi) + .5) % 1 - .5) * 2; top = .100 + .135 * (1 - u) ** 1.25; flare = 1 + .28 * np.maximum(z, 0); d = np.abs(r / flare - 1) * .32 - .0125 - .0060 * bump(z - .012, .012) - .0055 * bump(z - .088, .008); return smax(smax(d, (z - top) * .62, .008), -z - .055, .008)
    o['Ring'] = (mesh(ring, (-.52, -.50, 2.03), (.52, .56, 2.38), .0046, relax=5), None, 'metal', 0); b, g = [], []; t = np.linspace(.04, np.pi - .04, 18)
    for i in range(5):
        a = i * 2 * np.pi / 5; q = lambda z, k=1.: A(W * np.sin(a) * (1 + .28 * z) * k, c0[1] - D * np.cos(a) * (1 + .28 * z) * k, Z + z); b.append(lathe([(.030 * np.sin(s), -.030 * np.cos(s)) for s in t], q(.250), A(0, 0, 1), nu=26))
        for da, r in ((0, .030), (np.pi / 5, .021)): a_ = a + da; n = A(np.sin(a_), -np.cos(a_), 0); g.append(lathe([(r * np.sin(s), .55 * r * (1 - np.cos(s)) - .006) for s in np.linspace(np.pi - .04, .04, 14)][::-1], A(W * np.sin(a_) * 1.05, c0[1] - D * np.cos(a_) * 1.05, Z + .050), n, nu=28))
    o['Balls'] = (join(b), None, 'metal', 0); o['Gems'] = (join(g), None, 'gem', 0); return o


# ---------- 49. the halo ----------
def halo():
    a = np.linspace(0, 2 * np.pi, 145)[:-1]; c = A(0, .055, 2.318); k = np.radians(19); q = np.stack([.400 * np.cos(a), .385 * np.sin(a) * np.cos(k), .385 * np.sin(a) * np.sin(k)], -1); return {'Ring': (along(c + q, A(0, 0, 1), .0300, .0270, 22, closed=True), None, 'halo', 0)}


# ---------- 50. the star on the antenna ----------
def star():
    """a plump star round the antenna's ball"""
    c = A(0, .06, 2.440); R = .200; k = np.pi / 5

    def f(p):
        x, y, z = p[..., 0] - c[0], p[..., 1] - c[1], p[..., 2] - c[2]; a = np.arctan2(x, z); r = np.hypot(x, z); b = np.abs((a / (2 * k) + .5) % 1 - .5) * 2 * k; u, v = r * np.cos(b), r * np.sin(b); r1 = R * .52; e = A(r1 * np.cos(k) - R, r1 * np.sin(k)); L = np.hypot(*e); n = A(e[1], -e[0]) / L; d = (u - R) * n[0] + v * n[1]; t = np.clip(-d / .11, 0, 1)
        return smin(smax(d, np.abs(y) - .022 - .085 * np.sqrt(t * (2 - t)), .030), np.sqrt(x * x + y * y + z * z) - .098, .02)
    return {'Star': (mesh(f, c - A(.26, .16, .26), c + A(.26, .16, .26), .0042, relax=5), 'AntennaBall', 'metal', 0)}
