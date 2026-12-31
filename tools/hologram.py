"""Nexus Prime - Generateur de visage holographique en maillage filaire.

Construit un maillage 3D parametratique d'un visage (grille spherique deformee :
orbites, nez, levres, menton, machoire) puis exporte :
  - assets/hologram.json : points du maillage (anime en canvas dans le navigateur)
  - assets/avatar.svg    : vue de face statique (logo / favicon / avatar)
  - preview.png          : rendu de verification (matplotlib)
"""
import json
import math
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent
OUT = HERE / "assets"
OUT.mkdir(parents=True, exist_ok=True)

NU = 44  # points autour de la tete
NV = 28  # points du haut vers le bas


def gauss(x, y, cx, cy, sx, sy):
    return math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2))


def relief(x, y):
    """Deplacement en z du relief facial (moitie avant de la tete)."""
    d = 0.0
    d -= 0.26 * gauss(x, y, -0.30, 0.10, 0.15, 0.11)  # orbite gauche
    d -= 0.26 * gauss(x, y, 0.30, 0.10, 0.15, 0.11)   # orbite droite
    d += 0.12 * gauss(x, y, -0.30, 0.28, 0.20, 0.07)   # sourcils
    d += 0.12 * gauss(x, y, 0.30, 0.28, 0.20, 0.07)
    d += 0.46 * gauss(x, y, 0.00, -0.05, 0.085, 0.20)  # nez
    d += 0.14 * gauss(x, y, 0.00, -0.37, 0.13, 0.055)  # levres
    d += 0.11 * gauss(x, y, 0.00, -0.62, 0.17, 0.11)  # menton
    d += 0.06 * gauss(x, y, -0.46, -0.15, 0.14, 0.14)  # pommettes
    d += 0.06 * gauss(x, y, 0.46, -0.15, 0.14, 0.14)
    return d


def surface_point(tx, ty):
    """Point de la surface avant correspondant a (tx, ty) en (x, y)."""
    q = max(0.0, 1 - (tx / 0.78) ** 2 - ty ** 2)
    return (tx, ty, 0.82 * math.sqrt(q) + relief(tx, ty))


def build_mesh():
    pts = []
    for j in range(NV):
        v = math.pi * j / (NV - 1)
        sv, cv = math.sin(v), math.cos(v)
        for i in range(NU):
            u = 2 * math.pi * i / NU
            x = 0.78 * sv * math.cos(u)
            y = 1.00 * cv
            z = 0.82 * sv * math.sin(u)
            if y < 0:  # machoire qui se resserre
                x *= 1 - 0.5 * min(1.0, -y)
            if y > 0.35:  # crane legerement elargi
                x *= 1.06
            if z > 0:  # relief du visage sur la moitie avant
                z += relief(x, y)
            pts.append((x, y, z))
    edges = []
    for j in range(NV - 1):
        for i in range(NU):
            a = j * NU + i
            edges.append((a, j * NU + (i + 1) % NU))  # ligne horizontale
            edges.append((a, a + NU))                  # ligne verticale
    for i in range(NU):  # couture du bas
        edges.append(((NV - 1) * NU + i, (NV - 1) * NU + (i + 1) % NU))
    return np.array(pts), edges


def rotate_y(pts, theta):
    c, s = math.cos(theta), math.sin(theta)
    return np.array([(x * c + z * s, y, -x * s + z * c) for x, y, z in pts])


def build_triangles():
    tris = []
    for j in range(NV - 1):
        for i in range(NU):
            a = j * NU + i
            b = j * NU + (i + 1) % NU
            c = a + NU
            d = b + NU
            tris.append([a, b, c])
            tris.append([b, d, c])
    return tris


def write_json(pts):
    eyes = [surface_point(-0.30, 0.10), surface_point(0.30, 0.10)]
    rounded = [[round(float(x), 4), round(float(y), 4), round(float(z), 4)]
               for x, y, z in pts]
    data = {
        "nu": NU,
        "nv": NV,
        "points": rounded,
        "eyes": [[round(float(x), 4), round(float(y), 4), round(float(z), 4)]
                 for x, y, z in eyes],
        "triangles": build_triangles(),
    }
    (OUT / "hologram.json").write_text(json.dumps(data, separators=(",", ":")))


def project_front(p, scale=85.0, cx=100.0, cy=100.0):
    return cx + scale * p[0], cy - scale * p[1]


def depth_color(z, zmin=-0.95, zmax=0.95):
    """Couleur du fil : sombre a l'arriere, cyan vif a l'avant."""
    t = max(0.0, min(1.0, (z - zmin) / (zmax - zmin)))
    r = int(18 + t * (0x6f - 18))
    g = int(60 + t * (0xe6 - 60))
    b = int(110 + t * (0xff - 110))
    return f"#{r:02x}{g:02x}{b:02x}"


def write_svg(pts, edges):
    theta = 0.62  # vue en trois quarts pour voir le relief
    pts = rotate_y(pts, theta)
    eyes = rotate_y(np.array([surface_point(-0.30, 0.10), surface_point(0.30, 0.10)]), theta)
    buckets = {}
    for a, b in edges:
        z = 0.5 * (pts[a][2] + pts[b][2])
        key = round(z * 8) / 8  # quantification en 1/8 pour regrouper les traits
        buckets.setdefault(key, []).append((a, b))

    def path(group):
        parts = []
        for a, b in group:
            x1, y1 = project_front(pts[a])
            x2, y2 = project_front(pts[b])
            parts.append(f"M{x1:.1f},{y1:.1f}L{x2:.1f},{y2:.1f}")
        return "".join(parts)

    layers = "".join(
        f'<path d="{path(group)}" stroke="{depth_color(k)}" stroke-width="{0.7 + 0.5 * max(0.0, min(1.0, (k + 0.95) / 1.9)):.2f}" fill="none" opacity="{0.35 + 0.6 * max(0.0, min(1.0, (k + 0.95) / 1.9)):.2f}"/>'
        for k in sorted(buckets) for group in [buckets[k]]
    )
    scan = "".join(
        f'<line x1="0" y1="{y}" x2="200" y2="{y}" stroke="#9feaff" stroke-width="0.5" opacity="0.06"/>'
        for y in range(4, 200, 7)
    )
    ex = "".join(f'<ellipse cx="{project_front(e)[0]:.1f}" cy="{project_front(e)[1]:.1f}" rx="6" ry="3.6" fill="#d8f6ff" opacity="0.95" filter="url(#glow)"/>' for e in eyes if e[2] > 0)

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <defs>
    <radialGradient id="bg" cx="50%" cy="38%" r="75%">
      <stop offset="0%" stop-color="#12283f"/>
      <stop offset="100%" stop-color="#04060c"/>
    </radialGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="1.6" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="200" height="200" rx="34" fill="url(#bg)"/>
  <g filter="url(#glow)">{layers}</g>
  {scan}
  {ex}
</svg>
'''
    (OUT / "avatar.svg").write_text(svg)


def write_preview(pts, edges):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.collections import LineCollection

    pts = rotate_y(pts, 0.62)
    segs, cols = [], []
    for a, b in edges:
        z = 0.5 * (pts[a][2] + pts[b][2])
        x1, y1 = pts[a][0], -pts[a][1]
        x2, y2 = pts[b][0], -pts[b][1]
        segs.append([(x1, y1), (x2, y2)])
        t = max(0.0, min(1.0, (z + 0.95) / 1.9))
        cols.append((0.07 + 0.36 * t, 0.24 + 0.62 * t, 0.43 + 0.57 * t, 0.3 + 0.7 * t))
    fig, ax = plt.subplots(figsize=(6, 6), dpi=100)
    fig.patch.set_facecolor("#04060c")
    ax.set_facecolor("#04060c")
    ax.add_collection(LineCollection(segs, colors=cols, linewidths=1.0))
    ax.set_xlim(-1.05, 1.05)
    ax.set_ylim(-1.15, 1.15)
    ax.set_aspect("equal")
    ax.axis("off")
    fig.savefig(HERE / "preview.png", facecolor="#04060c", bbox_inches="tight", pad_inches=0.1)
    plt.close(fig)


def write_solid_preview(pts, tris):
    """Apercu de la tete pleine (ombrage Lambert) pour verification visuelle."""
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from matplotlib.patches import Polygon
    from matplotlib.collections import PatchCollection

    pts = rotate_y(pts, 0.62)
    L = np.array([-0.4, 0.6, 0.7])
    L = L / np.linalg.norm(L)

    items = []
    for a, b, c in tris:
        p, q, r = pts[a], pts[b], pts[c]
        n = np.cross(q - p, r - p)
        norm = np.linalg.norm(n)
        if norm == 0:
            continue
        n = n / norm
        depth = (p[2] + q[2] + r[2]) / 3
        inten = abs(float(np.dot(n, L)))
        items.append((depth, [(p[0], -p[1]), (q[0], -q[1]), (r[0], -r[1])], inten))
    items.sort(key=lambda it: it[0])
    faces = [it[1] for it in items]
    shades = [it[2] for it in items]

    fig, ax = plt.subplots(figsize=(6, 6), dpi=100)
    fig.patch.set_facecolor("#04060c")
    ax.set_facecolor("#04060c")
    patches = [Polygon(f, closed=True) for f in faces]
    pc = PatchCollection(patches, match_original=False)
    colors = []
    for s in shades:
        r = int(8 + 60 * s)
        g = int(16 + 150 * s)
        b = int(30 + 190 * s)
        colors.append((r / 255, g / 255, b / 255, 0.96))
    pc.set_facecolor(colors)
    pc.set_edgecolor((0.35, 0.85, 1.0, 0.18))
    pc.set_linewidth(0.4)
    ax.add_collection(pc)
    ax.set_xlim(-1.1, 1.1)
    ax.set_ylim(-1.2, 1.2)
    ax.set_aspect("equal")
    ax.axis("off")
    fig.savefig(HERE / "preview_solid.png", facecolor="#04060c", bbox_inches="tight", pad_inches=0.1)
    plt.close(fig)


def main():
    pts, edges = build_mesh()
    write_json(pts)
    write_svg(pts, edges)
    write_preview(pts, edges)
    write_solid_preview(pts, build_triangles())
    print(f"points={len(pts)} edges={len(edges)} triangles={len(build_triangles())}")
    print("json octets:", (OUT / 'hologram.json').stat().st_size)
    print("svg octets:", (OUT / 'avatar.svg').stat().st_size)


if __name__ == "__main__":
    main()
