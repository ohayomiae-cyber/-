"""작은 3D 모형을 저해상도로 찍어 도트로 바꾸는 렌더러.
포즈(관절 각도)만 바꾸면 새 애니메이션 프레임이 나옵니다."""
import numpy as np
from pix import rgb, OUT, U

def V(*a): return np.array(a, float)

def rot(deg):
    """아래(0도) 기준, 앞(+x)이 양수인 방향 벡터"""
    r = np.radians(deg)
    return V(np.sin(r), -np.cos(r), 0)

class Model:
    def __init__(self):
        self.p = []; self.g = 0            # g: 부위 번호. 서로 다른 부위가 겹치는 경계에 안쪽 외곽선이 생긴다

    def cone(self, a, b, ra, rb, mat, k=0):
        self.p.append(('c', np.array(a, float), np.array(b, float), ra, rb, mat, k, self.g)); return self

    def ball(self, c, r, mat, k=0, ang=0):
        r = np.array(r, float) if np.ndim(r) else V(r, r, r)
        self.p.append(('e', np.array(c, float), r, ang, 0, mat, k, self.g)); return self

    def box(self, c, half, mat, ang=0, rnd=.3, k=0):
        self.p.append(('b', np.array(c, float), np.array(half, float), ang, rnd, mat, k, self.g)); return self

    def _d(self, q, P):
        t, a, b, r0, r1, m, k, _ = q
        if t == 'c':
            ab = b - a; L = max(1e-6, ab @ ab)
            h = np.clip((P - a) @ ab / L, 0, 1)
            return np.linalg.norm(P - a - h[:, None] * ab, axis=1) - (r0 + (r1 - r0) * h)
        q0 = P - a
        if r0:
            s, c = np.sin(np.radians(r0)), np.cos(np.radians(r0))
            q0 = np.stack([q0[:, 0] * c + q0[:, 1] * s, -q0[:, 0] * s + q0[:, 1] * c, q0[:, 2]], 1)
        if t == 'e':
            k0 = np.linalg.norm(q0 / b, axis=1); k1 = np.linalg.norm(q0 / (b * b), axis=1) + 1e-9
            return k0 * (k0 - 1) / k1
        d = np.abs(q0) - (b - r1)
        return np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(1), 0) - r1

    def field(self, P, want=False):
        best = np.full(len(P), 1e9); mat = np.zeros(len(P), int)
        for i, q in enumerate(self.p):
            d = self._d(q, P); k = q[6]
            if want: mat = np.where(d < best, i, mat)
            if k:
                h = np.clip(.5 + .5 * (best - d) / k, 0, 1)
                best = best * (1 - h) + d * h - k * h * (1 - h)
            else: best = np.minimum(best, d)
        return (best, mat) if want else best

def render(model, w, h, ox, oy, mats, yaw=0, ss=3, light=(.35, .8, .55), zmax=40, outline=OUT, steps=28, pitch=0, displace=None, info=False):
    """(ox, oy) = 원점(발)이 놓일 픽셀. mats[이름] = dict(ramp, th, glow, rim)"""
    lw, lh = w, h; w, h = int(w * U + .5), int(h * U + .5); xs = (np.arange(w * ss) + .5) / ss / U - ox; ys = oy - (np.arange(h * ss) + .5) / ss / U
    X, Y = np.meshgrid(xs, ys)
    O = np.stack([X.ravel(), Y.ravel(), np.full(X.size, float(zmax))], 1)
    cy, sy = np.cos(np.radians(yaw)), np.sin(np.radians(yaw))
    cp, sp = np.cos(np.radians(pitch)), np.sin(np.radians(pitch))
    Ry = np.array([[cy, 0, -sy], [0, 1, 0], [sy, 0, cy]]); Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
    R = Rx @ Ry                      # 모형 → 화면
    D = np.array([0, 0, -1.]) @ R; O = O @ R
    f = model.field if displace is None else (lambda P, want=False: (lambda r: (r[0] + displace(P, r[1], model), r[1]) if want else r[0] + displace(P, r[1], model))(model.field(P, True)))
    t = np.zeros(len(O)); live = np.ones(len(O), bool)
    for _ in range(steps):
        i = np.nonzero(live)[0]
        if not len(i): break
        d = f(O[i] + D * t[i, None])
        t[i] += d * .9
        live[i[(d < .03) | (t[i] > zmax * 2.2)]] = False
    Pt = O + D * t[:, None]
    d, m = f(Pt, True)
    hit = (d < .12) & (t < zmax * 2.2)
    code = np.full(len(O), -1); part = np.full(len(O), -1)
    i = np.nonzero(hit)[0]
    names = list(mats)
    if len(i):
        e = .15; Q = Pt[i]; g = np.zeros((len(i), 3))
        for ax in range(3):
            v = np.zeros(3); v[ax] = e
            g[:, ax] = f(Q + v) - f(Q - v)
        n = g @ R.T; n /= np.linalg.norm(n, axis=1)[:, None] + 1e-9
        L = np.array(light, float); L /= np.linalg.norm(L)
        lam = np.clip(n @ L, 0, 1) * .85 + .15 * np.clip(n[:, 2], 0, 1)
        for j, idx in enumerate(i):
            nm = model.p[m[idx]][5]; mt = mats[nm]; ramp = mt['ramp']
            if mt.get('glow'): tone = len(ramp) - 1 if n[j, 2] > .55 else len(ramp) - 2
            else:
                tone = int(np.searchsorted(mt.get('th') or np.linspace(.18, .85, len(ramp) - 1), lam[j]))
                if mt.get('rim') and n[j, 0] < -.86 and n[j, 1] > -.3: tone = 7
            if mt.get('fold') and tone < 7 and tone > 0:                       # 부위에 붙어 다니는 주름
                q = model.p[m[idx]]
                if q[0] == 'c':
                    ab = q[2] - q[1]; hh = np.clip((Q[j] - q[1]) @ ab / max(1e-6, ab @ ab), 0, 1); v = Q[j] - q[1] - hh * ab; an = np.arctan2(v[2], v[0] * ab[1] - v[1] * ab[0] if abs(ab[1]) + abs(ab[0]) > 1e-6 else v[0])
                    if np.sin(an * 2 + hh * 5.5 + m[idx] * 1.9) + .5 * np.sin(hh * 9 - an * 3 + m[idx]) > mt['fold']: tone -= 1
            code[idx] = names.index(nm) * 8 + tone; part[idx] = model.p[m[idx]][7]
    code = code.reshape(h * ss, w * ss); part = part.reshape(h * ss, w * ss); dep = t.reshape(h * ss, w * ss)
    out = np.zeros((h, w, 4), np.uint8); mat = np.full((h, w), -1); prt = np.full((h, w), -1); zz = np.zeros((h, w))
    for y in range(h):
        for x in range(w):
            c = code[y * ss:y * ss + ss, x * ss:x * ss + ss].ravel(); c = c[c >= 0]
            if len(c) * 2 <= ss * ss: continue
            v = np.bincount(c).argmax(); mt = mats[names[v // 8]]; mat[y, x] = v // 8
            q = part[y * ss:y * ss + ss, x * ss:x * ss + ss].ravel(); d_ = dep[y * ss:y * ss + ss, x * ss:x * ss + ss].ravel()[q >= 0]; q = q[q >= 0]; prt[y, x] = np.bincount(q).argmax(); zz[y, x] = d_[q == prt[y, x]].mean()
            out[y, x] = (*rgb(mt['rim'] if v % 8 == 7 else mt['ramp'][v % 8]), 255)
    proj = lambda p: (lambda s: (float(s[0] + ox), float(oy - s[1])))(R @ np.array(p, float))
    if outline:
        s = out[..., 3] > 0; g = np.zeros_like(s)
        g[1:] |= s[:-1]; g[:-1] |= s[1:]; g[:, 1:] |= s[:, :-1]; g[:, :-1] |= s[:, 1:]
        for y, x in zip(*np.nonzero(s)):                     # 앞 부위에 가려지는 쪽을 어둡게
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                a, b = y + dy, x + dx
                if 0 <= a < h and 0 <= b < w and prt[a, b] >= 0 and prt[a, b] != prt[y, x] and zz[y, x] > zz[a, b] + .5: out[y, x] = (*rgb(outline), 255); break
        out[g & ~s] = (*rgb(outline), 255)
        for y, x in zip(*np.nonzero(g & ~s)):                # 재질이 제 외곽선 색을 가지면 그 색으로
            nb = [mat[y + dy, x + dx] for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)) if 0 <= y + dy < h and 0 <= x + dx < w and mat[y + dy, x + dx] >= 0]
            c = [mats[names[i]].get('line') for i in nb]
            if c and all(c): out[y, x] = (*rgb(c[0]), 255)
    if info: return out, proj, lambda x, y: names[mat[y, x]] if 0 <= x < w and 0 <= y < h and mat[y, x] >= 0 else ''
    return out, proj
