"""Random flag generator: builds a random spec across many categories and draws it flat (PNG)."""
import math, random, json
from PIL import Image, ImageDraw, ImageChops

PALETTES = {
    "classic": ["#C8102E", "#FFFFFF", "#012169", "#007A3D", "#FCD116", "#000000", "#FF8200", "#75AADB", "#8D153A", "#0033A0", "#D52B1E", "#009B3A"],
    "pastel": ["#F7B7C8", "#B5D8F7", "#C9F2C7", "#FFF1A8", "#D9C2F0", "#FFD3A5", "#FFFFFF", "#A8E6E2"],
    "neon": ["#FF2E88", "#00F0FF", "#B6FF00", "#FFE600", "#9D00FF", "#FF5F00", "#0A0A0A", "#FFFFFF"],
    "earthy": ["#6B4226", "#A0522D", "#556B2F", "#DAA520", "#F5DEB3", "#2F4F4F", "#8B0000", "#EEE8D5"],
    "ocean": ["#03045E", "#0077B6", "#00B4D8", "#90E0EF", "#CAF0F8", "#FFFFFF", "#F4D35E", "#023E8A"],
    "sunset": ["#FF5E5B", "#FFB400", "#FF7B00", "#6A0572", "#AB83A1", "#FFE5B4", "#2D0A3E", "#FFFFFF"],
    "forest": ["#1B4332", "#2D6A4F", "#52B788", "#B7E4C7", "#FFFFFF", "#7F5539", "#E9C46A", "#081C15"],
    "royal": ["#4B0082", "#D4AF37", "#800020", "#FFFFFF", "#000080", "#C0C0C0", "#0B0B0B", "#B22222"],
    "ice": ["#FFFFFF", "#DFF3FF", "#9AD0EC", "#1B6CA8", "#0B2545", "#C0C0C0", "#7FDBFF"],
    "fire": ["#7F0000", "#D00000", "#FF4800", "#FFAA00", "#FFE066", "#000000", "#FFFFFF"],
    "candy": ["#FF6FB5", "#FFFFFF", "#6FD3FF", "#FFE45C", "#A36BFF", "#5CFFB0", "#FF8A5C"],
    "mono": ["#000000", "#FFFFFF", "#555555", "#AAAAAA", "#222222", "#DDDDDD"],
    "random": None,
}
LAYOUTS = ["solid", "h_stripes", "v_stripes", "nordic_cross", "cross", "saltire", "union", "diag_band",
           "diag_split", "hoist_triangle", "chevron", "quartered", "canton", "pall", "serrated", "checkered",
           "sunburst", "hoist_bar", "rhombus", "diag_stripes", "pinwheel", "nested", "center_band", "bordered"]
EMBLEMS = ["none", "star5", "star6", "star7", "star8", "disc", "ring", "diamond", "crescent", "crescent_star", "sun",
           "heart", "shield", "leaf", "bolt", "crown", "mountain", "greek_cross", "tree", "wheel", "triangle", "waves", "eye"]
ARRANGE = ["single"] * 6 + ["row", "column", "arc", "ring", "grid", "scatter", "constellation"]
POSITIONS = ["center", "hoist", "canton", "fly", "top", "bottom", "offset_hoist"]
SHAPES = ["rectangle"] * 14 + ["swallowtail", "pennant", "burgee", "square", "rounded", "triangle_tail"]
RATIOS = {"1:2": 0.5, "2:3": 2 / 3, "3:5": 0.6, "10:19": 10 / 19, "4:5": 0.8, "1:1": 1.0, "5:8": 0.625}
STRIPE_PATTERNS = ["equal", "wide_center", "alternating", "graduated", "thin_edges"]
FIMB = ["none", "none", "white", "black", "gold"]
BORDERS = ["none", "none", "none", "thin", "thick", "dashed"]
EMB_COLOUR = ["auto", "auto", "white", "gold", "palette"]

SCENE = {
    "time": ["day", "sunset", "night", "overcast", "golden_hour", "studio", "dawn", "storm"],
    "wind": ["calm", "breeze", "windy", "gale"],
    "fabric": ["cotton", "satin", "nylon", "worn", "tattered", "velvet"],
    "pole": ["steel", "gold", "wood", "white", "black"],
    "finial": ["ball", "spear", "eagle_none", "star"],
    "camera": ["hero_low", "eye_level", "close_up", "three_quarter", "wide"],
    "backdrop": ["sky", "clouds", "plain", "city_glow", "field"],
}

CATEGORIES = {
    "shape": SHAPES, "ratio": list(RATIOS), "layout": LAYOUTS, "stripes": list(range(2, 14)),
    "stripe_pattern": STRIPE_PATTERNS, "palette": list(PALETTES), "colours": [2, 3, 4, 5],
    "emblem": EMBLEMS, "arrangement": ARRANGE, "emblem_count": [2, 3, 3, 4, 5, 6, 7, 9, 12, 13],
    "emblem_size": ["small", "medium", "large", "huge"], "position": POSITIONS, "emblem_colour": EMB_COLOUR,
    "fimbriation": FIMB, "border": BORDERS, "mirror": [False, False, False, True],
    **SCENE,
}

SYL = ["vor", "ka", "lin", "dar", "mo", "zen", "tal", "ri", "an", "bel", "sor", "gu", "ny", "el", "pra", "qua", "vel", "thor", "is", "ma", "ko", "ru"]
END = ["ia", "land", "stan", "ora", "eth", "mark", "ica", "ova", "ar", "is", "ana"]
FORMS = ["Republic of {}", "Kingdom of {}", "United Isles of {}", "{}", "Free State of {}", "Grand Duchy of {}",
         "Federation of {}", "{} Commonwealth", "Principality of {}", "People's Union of {}", "Empire of {}"]
MW1 = ["Unity", "Courage", "Light", "Harbour", "Freedom", "Honour", "Stone", "Wind", "Hope", "Truth", "Fire", "Peace", "Strength"]
MW2 = ["Above All", "Forever", "and Bread", "Through Storms", "for All", "We Rise", "Endures", "Before Gold", "in Every Heart"]


def rand_spec(seed=None, fixed=None):
    rng = random.Random(seed)
    s = {k: rng.choice(v) for k, v in CATEGORIES.items()}
    if s["palette"] == "random":
        s["colour_list"] = ["#%02X%02X%02X" % tuple(rng.randrange(256) for _ in range(3)) for _ in range(6)]
    else:
        s["colour_list"] = PALETTES[s["palette"]][:]
    rng.shuffle(s["colour_list"])
    s["colour_list"] = s["colour_list"][:max(s["colours"], 2)]
    # keep emblem counts sensible for single arrangements
    if s["arrangement"] == "single":
        s["emblem_count"] = 1
    s["shape_ratio"] = RATIOS[s["ratio"]]
    if s["shape"] == "square":
        s["shape_ratio"] = 1.0
    name = "".join(rng.choice(SYL) for _ in range(rng.randint(1, 2))) + rng.choice(END)
    s["country"] = rng.choice(FORMS).format(name.capitalize())
    s["motto"] = f"{rng.choice(MW1)} {rng.choice(MW2)}"
    s["seed"] = seed
    if fixed:
        s.update(fixed)
    return s


# ---------- drawing helpers ----------
def hexrgb(h):
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def lum(c):
    r, g, b = [x / 255 for x in hexrgb(c)]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def star_pts(cx, cy, r, n=5, inner=0.38, rot=-90):
    pts = []
    for i in range(n * 2):
        a = math.radians(rot + i * 180 / n)
        rr = r if i % 2 == 0 else r * inner
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts


def band(p0, p1, w):
    (x0, y0), (x1, y1) = p0, p1
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy) or 1
    nx, ny = -dy / L * w / 2, dx / L * w / 2
    return [(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)]


class Painter:
    def __init__(self, W, H):
        self.W, self.H = W, H
        self.im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def poly(self, pts, col):
        self.d.polygon([(round(x), round(y)) for x, y in pts], fill=col)

    def rect(self, x0, y0, x1, y1, col):
        self.d.rectangle([round(x0), round(y0), round(x1), round(y1)], fill=col)

    def ell(self, cx, cy, rx, ry, col):
        self.d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=col)

    def masked(self, mask, col):
        layer = Image.new("RGBA", self.im.size, col)
        self.im.paste(layer, (0, 0), mask)

    def line(self, pts, col, w):
        self.d.line([(round(x), round(y)) for x, y in pts], fill=col, width=max(1, round(w)), joint="curve")


def stripe_sizes(n, pattern, rng):
    if pattern == "wide_center" and n >= 3:
        s = [1] * n; s[n // 2] = 2 if n > 3 else 2; return s
    if pattern == "graduated":
        return [1 + i * 0.35 for i in range(n)]
    if pattern == "thin_edges" and n >= 3:
        return [0.4] + [1] * (n - 2) + [0.4]
    return [1] * n


def draw_flag(s, W=1800, ss=2, line_art=False):
    rng = random.Random(str(s.get("seed")) + "draw")
    H = round(W * s["shape_ratio"])
    W2, H2 = W * ss, H * ss
    p = Painter(W2, H2)
    cols = s["colour_list"]
    if line_art:
        cols = ["#FFFFFF"] * len(cols)
    c0, c1 = cols[0], cols[1 % len(cols)]
    c2 = cols[2 % len(cols)]
    lay = s["layout"]
    n = s["stripes"]
    U = min(W2, H2)
    fimb = {"white": "#FFFFFF", "black": "#111111", "gold": "#D4AF37"}.get(s["fimbriation"])
    fw = U * 0.03
    pattern = s["stripe_pattern"]

    def stripes(horizontal=True, x0=0, y0=0, x1=W2, y1=H2, k=n):
        sizes = stripe_sizes(k, pattern, rng)
        tot = sum(sizes); acc = 0
        for i, sz in enumerate(sizes):
            if pattern == "alternating":
                col = cols[i % 2]
            else:
                col = cols[i % len(cols)]
            if horizontal:
                a = y0 + (y1 - y0) * acc / tot; b = y0 + (y1 - y0) * (acc + sz) / tot
                p.rect(x0, a, x1, b, col)
                if fimb and i and not line_art: p.rect(x0, a - fw / 4, x1, a + fw / 4, fimb)
            else:
                a = x0 + (x1 - x0) * acc / tot; b = x0 + (x1 - x0) * (acc + sz) / tot
                p.rect(a, y0, b, y1, col)
                if fimb and i and not line_art: p.rect(a - fw / 4, y0, a + fw / 4, y1, fimb)
            acc += sz

    def crossbar(cx, cy, w, col):
        if fimb:
            p.rect(0, cy - w / 2 - fw, W2, cy + w / 2 + fw, fimb); p.rect(cx - w / 2 - fw, 0, cx + w / 2 + fw, H2, fimb)
        p.rect(0, cy - w / 2, W2, cy + w / 2, col); p.rect(cx - w / 2, 0, cx + w / 2, H2, col)

    def saltire(w, col):
        for a, b in [((0, 0), (W2, H2)), ((0, H2), (W2, 0))]:
            if fimb: p.poly(band(a, b, w + 2 * fw), fimb)
        for a, b in [((0, 0), (W2, H2)), ((0, H2), (W2, 0))]:
            p.poly(band(a, b, w), col)

    def outline(pts, col=None):
        if fimb: p.line(list(pts) + [pts[0]], fimb, fw)

    emblem_anchor = None  # (cx, cy, size) override
    p.rect(0, 0, W2, H2, c0)
    if lay == "solid":
        pass
    elif lay == "h_stripes":
        stripes(True)
    elif lay == "v_stripes":
        stripes(False)
    elif lay == "center_band":
        stripes(True, k=3) if pattern != "wide_center" else stripes(True, k=3)
    elif lay == "nordic_cross":
        crossbar(W2 * 0.36, H2 / 2, U * 0.2, c1)
        if len(cols) > 2: p.rect(0, H2 / 2 - U * 0.05, W2, H2 / 2 + U * 0.05, c2); p.rect(W2 * 0.36 - U * 0.05, 0, W2 * 0.36 + U * 0.05, H2, c2)
        emblem_anchor = (W2 * 0.36, H2 / 2, U * 0.09)
    elif lay == "cross":
        crossbar(W2 / 2, H2 / 2, U * 0.2, c1); emblem_anchor = (W2 / 2, H2 / 2, U * 0.1)
    elif lay == "saltire":
        saltire(U * 0.18, c1); emblem_anchor = (W2 / 2, H2 / 2, U * 0.1)
    elif lay == "union":
        saltire(U * 0.14, c2); crossbar(W2 / 2, H2 / 2, U * 0.14, c1); emblem_anchor = (W2 / 2, H2 / 2, U * 0.07)
    elif lay == "diag_band":
        b = band((0, H2), (W2, 0), U * 0.32)
        if fimb: p.poly(band((0, H2), (W2, 0), U * 0.32 + 2 * fw), fimb)
        p.poly(b, c1)
    elif lay == "diag_split":
        p.poly([(0, 0), (W2, 0), (0, H2)], c1); outline([(W2, 0), (0, H2)] + [(W2, 0)])
    elif lay == "hoist_triangle":
        if len(cols) > 2: stripes(True, k=min(n, 3))
        pts = [(0, 0), (W2 * rng.choice([0.33, 0.45, 0.6]), H2 / 2), (0, H2)]
        p.poly(pts, cols[-1]); outline(pts)
        emblem_anchor = (pts[1][0] * 0.36, H2 / 2, U * 0.12)
    elif lay == "chevron":
        stripes(True, k=2) if len(cols) > 2 else None
        tip = W2 * 0.42
        if fimb: p.poly([(0, -fw * 2), (tip + fw * 2, H2 / 2), (0, H2 + fw * 2)], fimb)
        p.poly([(0, 0), (tip, H2 / 2), (0, H2)], c1)
        p.poly([(0, H2 * 0.2), (tip * 0.6, H2 / 2), (0, H2 * 0.8)], cols[-1])
        emblem_anchor = (tip * 0.2, H2 / 2, U * 0.08)
    elif lay == "quartered":
        p.rect(0, 0, W2 / 2, H2 / 2, c1); p.rect(W2 / 2, H2 / 2, W2, H2, c1)
        if len(cols) > 2: p.rect(W2 / 2, 0, W2, H2 / 2, c2)
        if fimb: crossbar(W2 / 2, H2 / 2, 0, fimb)
    elif lay == "canton":
        stripes(True, k=max(n, 3))
        cw, ch = W2 * 0.42, H2 * (0.5 if n < 7 else 7 / 13)
        if fimb: p.rect(0, 0, cw + fw, ch + fw, fimb)
        p.rect(0, 0, cw, ch, cols[-1] if len(cols) > 2 else c1)
        emblem_anchor = (cw / 2, ch / 2, ch * 0.32)
    elif lay == "pall":
        w = U * 0.2
        for a, b in [((0, 0), (W2 * 0.4, H2 / 2)), ((0, H2), (W2 * 0.4, H2 / 2)), ((W2 * 0.4, H2 / 2), (W2, H2 / 2))]:
            if fimb: p.poly(band(a, b, w + 2 * fw), fimb)
        for a, b in [((0, 0), (W2 * 0.4, H2 / 2)), ((0, H2), (W2 * 0.4, H2 / 2)), ((W2 * 0.4, H2 / 2), (W2, H2 / 2))]:
            p.poly(band(a, b, w), c1)
        p.poly([(0, H2 * 0.2), (W2 * 0.28, H2 / 2), (0, H2 * 0.8)], cols[-1])
    elif lay == "serrated":
        x = W2 * 0.3; k = rng.choice([5, 7, 9]); pts = [(0, 0), (x, 0)]
        for i in range(k * 2 + 1):
            pts.append((x + (U * 0.08 if i % 2 else 0), H2 * i / (k * 2)))
        pts += [(0, H2)]
        p.poly(pts, c1)
        emblem_anchor = (W2 * 0.65, H2 / 2, U * 0.14)
    elif lay == "checkered":
        k = rng.choice([4, 6, 8]); cs = H2 / k
        for i in range(math.ceil(W2 / cs)):
            for j in range(k):
                if (i + j) % 2: p.rect(i * cs, j * cs, (i + 1) * cs, (j + 1) * cs, c1)
    elif lay == "sunburst":
        cx, cy = (0, H2) if rng.random() < .5 else (W2 / 2, H2 / 2)
        k = rng.choice([12, 16, 24]); R = W2 * 2
        for i in range(k):
            if i % 2:
                a0, a1 = 2 * math.pi * i / k, 2 * math.pi * (i + 1) / k
                p.poly([(cx, cy), (cx + R * math.cos(a0), cy + R * math.sin(a0)), (cx + R * math.cos(a1), cy + R * math.sin(a1))], c1)
        emblem_anchor = (cx if cx else U * 0.18, cy if cx else H2 - U * 0.18, U * 0.14)
    elif lay == "hoist_bar":
        stripes(True, k=min(n, 3)); p.rect(0, 0, W2 * 0.27, H2, cols[-1])
        if fimb: p.rect(W2 * 0.27, 0, W2 * 0.27 + fw, H2, fimb)
        emblem_anchor = (W2 * 0.135, H2 / 2, U * 0.11)
    elif lay == "rhombus":
        m = U * 0.08; pts = [(W2 / 2, m), (W2 - m * 1.4, H2 / 2), (W2 / 2, H2 - m), (m * 1.4, H2 / 2)]
        outline(pts); p.poly(pts, c1); p.ell(W2 / 2, H2 / 2, H2 * 0.26, H2 * 0.26, c2)
        emblem_anchor = (W2 / 2, H2 / 2, H2 * 0.16)
    elif lay == "diag_stripes":
        k = n * 2; step = (W2 + H2) / k
        for i in range(k + 2):
            if i % 2:
                x = i * step - H2
                p.poly([(x, H2), (x + step, H2), (x + step + H2, 0), (x + H2, 0)], cols[(i // 2) % len(cols[1:]) + 1] if len(cols) > 1 else c1)
    elif lay == "pinwheel":
        cx, cy = W2 / 2, H2 / 2
        tri = [[(0, 0), (W2 / 2, 0), (cx, cy)], [(W2, 0), (W2, H2 / 2), (cx, cy)], [(W2, H2), (W2 / 2, H2), (cx, cy)], [(0, H2), (0, H2 / 2), (cx, cy)]]
        for i, t in enumerate(tri): p.poly(t, cols[i % len(cols)] if i % 2 == 0 else c1)
    elif lay == "nested":
        k = min(len(cols), 4) + 1
        for i in range(1, k):
            m = U * 0.11 * i
            p.rect(m, m, W2 - m, H2 - m, cols[i % len(cols)])
    elif lay == "bordered":
        m = U * 0.12; p.rect(m, m, W2 - m, H2 - m, c1)

    # ---- emblems ----
    em = s["emblem"]
    if em != "none":
        size_f = {"small": 0.09, "medium": 0.15, "large": 0.24, "huge": 0.34}[s["emblem_size"]]
        pos = s["position"]
        anchors = {"center": (W2 / 2, H2 / 2), "hoist": (W2 * 0.25, H2 / 2), "canton": (W2 * 0.2, H2 * 0.27),
                   "fly": (W2 * 0.75, H2 / 2), "top": (W2 / 2, H2 * 0.28), "bottom": (W2 / 2, H2 * 0.72),
                   "offset_hoist": (W2 * 0.45, H2 / 2)}
        cx, cy = anchors[pos]; r = U * size_f
        if s["shape"] in ("pennant", "triangle_tail", "burgee", "swallowtail"):
            cx = min(cx, W2 * (0.3 if s["shape"] == "pennant" else 0.45)); r = min(r, H2 * (0.2 if s["shape"] == "pennant" else 0.3))
        if emblem_anchor and rng.random() < 0.7:
            cx, cy, r = emblem_anchor
            r = r * {"small": 0.8, "medium": 1, "large": 1.3, "huge": 1.6}[s["emblem_size"]]
        cnt = s["emblem_count"]; arr = s["arrangement"]
        if arr == "single": cnt = 1
        pts = []
        if cnt == 1:
            pts = [(cx, cy, r)]
        else:
            rr = r * max(0.25, 1.4 / math.sqrt(cnt))
            span = r * 2.6
            if arr == "row": pts = [(cx - span / 2 + span * i / (cnt - 1), cy, rr) for i in range(cnt)]
            elif arr == "column": pts = [(cx, cy - span / 2 + span * i / (cnt - 1), rr) for i in range(cnt)]
            elif arr == "arc":
                R_ = span * 0.6
                pts = [(cx + R_ * math.cos(math.radians(200 + 140 * i / (cnt - 1))), cy + R_ * 0.55 + R_ * math.sin(math.radians(200 + 140 * i / (cnt - 1))), rr) for i in range(cnt)]
            elif arr == "ring": pts = [(cx + r * 1.1 * math.cos(2 * math.pi * i / cnt - math.pi / 2), cy + r * 1.1 * math.sin(2 * math.pi * i / cnt - math.pi / 2), rr * 0.8) for i in range(cnt)]
            elif arr == "grid":
                c = math.ceil(math.sqrt(cnt * 1.5)); rws = math.ceil(cnt / c); g = rr * 2.4
                pts = [(cx - (c - 1) * g / 2 + (i % c) * g + (g / 2 if (i // c) % 2 else 0) * 0, cy - (rws - 1) * g / 2 + (i // c) * g, rr) for i in range(cnt)]
            else:  # scatter / constellation, no overlaps
                tries = 0
                while len(pts) < cnt and tries < 400:
                    tries += 1
                    q = rr * rng.uniform(0.6, 1.1)
                    a_, b_ = cx + rng.uniform(-1, 1) * span * 0.7, cy + rng.uniform(-1, 1) * span * 0.45
                    if all(math.hypot(a_ - x_, b_ - y_) > (q + r_) * 1.1 for x_, y_, r_ in pts):
                        pts.append((a_, b_, q))
        if len(pts) > 1:
            dmin = min(math.hypot(a[0] - b[0], a[1] - b[1]) for i_, a in enumerate(pts) for b in pts[i_ + 1:])
            pts = [(a, b, min(q, dmin * 0.46)) for a, b, q in pts]
        m_ = U * 0.04
        pts = [(max(m_ + q, min(W2 - m_ - q, a)), max(m_ + q, min(H2 - m_ - q, b)), q) for a, b, q in pts]
        # emblem colour
        under = p.im.getpixel((int(max(0, min(W2 - 1, cx))), int(max(0, min(H2 - 1, cy)))))
        ul = (0.2126 * under[0] + 0.7152 * under[1] + 0.0722 * under[2]) / 255
        ec = s["emblem_colour"]
        if ec == "white": col = "#FFFFFF"
        elif ec == "gold": col = "#E8B923"
        else:
            cands = cols + ["#FFFFFF", "#E8B923", "#111111"]
            if ec == "palette": cands = cols
            col = max(cands, key=lambda c: abs(lum(c) - ul) + rng.random() * 0.05)
        if line_art: col = "#FFFFFF"
        for (x, y, rr) in pts:
            draw_emblem(p, em, x, y, rr, col, under, rng)
        if s.get("emblem") == "star5" and arr == "constellation" and cnt > 2 and not line_art:
            pass

    # ---- border ----
    bw = {"thin": U * 0.03, "thick": U * 0.08, "dashed": U * 0.05}.get(s["border"])
    if bw:
        bc = cols[-1] if not line_art else "#FFFFFF"
        if s["border"] == "dashed":
            seg = bw * 2
            for x in range(0, W2, int(seg * 2)):
                p.rect(x, 0, x + seg, bw, bc); p.rect(x, H2 - bw, x + seg, H2, bc)
            for y in range(0, H2, int(seg * 2)):
                p.rect(0, y, bw, y + seg, bc); p.rect(W2 - bw, y, W2, y + seg, bc)
        else:
            for r_ in [(0, 0, W2, bw), (0, H2 - bw, W2, H2), (0, 0, bw, H2), (W2 - bw, 0, W2, H2)]: p.rect(*r_, bc)

    im = p.im
    if s.get("mirror"):
        im = im.transpose(Image.FLIP_LEFT_RIGHT)

    # ---- line art: edges only ----
    if line_art:
        pass

    # ---- shape mask ----
    mask = Image.new("L", (W2, H2), 0); md = ImageDraw.Draw(mask)
    sh = s["shape"]
    if sh == "swallowtail": md.polygon([(0, 0), (W2, 0), (W2 * 0.72, H2 / 2), (W2, H2), (0, H2)], fill=255)
    elif sh == "pennant": md.polygon([(0, 0), (W2, H2 / 2), (0, H2)], fill=255)
    elif sh == "burgee": md.polygon([(0, 0), (W2, H2 * 0.18), (W2 * 0.78, H2 / 2), (W2, H2 * 0.82), (0, H2)], fill=255)
    elif sh == "triangle_tail": md.polygon([(0, 0), (W2 * 0.8, 0), (W2, H2 / 2), (W2 * 0.8, H2), (0, H2)], fill=255)
    elif sh == "rounded": md.rounded_rectangle([0, 0, W2, H2], radius=U * 0.08, fill=255)
    else: md.rectangle([0, 0, W2, H2], fill=255)
    a = ImageChops.multiply(im.split()[3], mask); im.putalpha(a)
    im = im.resize((W, H), Image.LANCZOS)
    return im


def draw_emblem(p, em, x, y, r, col, under, rng):
    d = p.d
    if em.startswith("star"):
        k = int(em[4]); inner = {5: 0.38, 6: 0.5, 7: 0.45, 8: 0.4}[k]
        p.poly(star_pts(x, y, r, k, inner), col)
    elif em == "disc": p.ell(x, y, r, r, col)
    elif em == "ring":
        m = Image.new("L", p.im.size, 0); md = ImageDraw.Draw(m)
        md.ellipse([x - r, y - r, x + r, y + r], fill=255); md.ellipse([x - r * 0.72, y - r * 0.72, x + r * 0.72, y + r * 0.72], fill=0)
        p.masked(m, col)
    elif em == "diamond": p.poly([(x, y - r), (x + r * 0.7, y), (x, y + r), (x - r * 0.7, y)], col)
    elif em in ("crescent", "crescent_star"):
        m = Image.new("L", p.im.size, 0); md = ImageDraw.Draw(m)
        md.ellipse([x - r, y - r, x + r, y + r], fill=255)
        o = r * 0.32; rr = r * 0.82
        md.ellipse([x - rr + o, y - rr, x + rr + o, y + rr], fill=0)
        p.masked(m, col)
        if em == "crescent_star": p.poly(star_pts(x + r * 0.55, y, r * 0.32), col)
    elif em == "sun":
        k = 16
        for i in range(k):
            a = 2 * math.pi * i / k
            p.poly([(x + r * 0.55 * math.cos(a - 0.12), y + r * 0.55 * math.sin(a - 0.12)), (x + r * math.cos(a), y + r * math.sin(a)), (x + r * 0.55 * math.cos(a + 0.12), y + r * 0.55 * math.sin(a + 0.12))], col)
        p.ell(x, y, r * 0.5, r * 0.5, col)
    elif em == "heart":
        pts = []
        for i in range(60):
            t = 2 * math.pi * i / 60
            pts.append((x + r * 0.06 * 16 * math.sin(t) ** 3, y - r * 0.06 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) - r * 0.1))
        p.poly(pts, col)
    elif em == "shield":
        pts = [(x - r * 0.7, y - r * 0.8), (x + r * 0.7, y - r * 0.8), (x + r * 0.7, y - r * 0.1)]
        for i in range(11):
            t = i / 10; pts.append((x + r * 0.7 * math.cos(t * math.pi / 2) * (1 - t * 0.0), y - r * 0.1 + r * 0.9 * math.sin(t * math.pi / 2)))
        pts += [(x - px + x, py) for px, py in reversed(pts[3:])]
        p.poly(pts, col)
        c2 = under[:3]
        p.poly(star_pts(x, y - r * 0.1, r * 0.3), "#%02X%02X%02X" % c2)
    elif em == "leaf":
        pts = []
        for i in range(41):
            t = i / 40; pts.append((x + r * 0.55 * math.sin(math.pi * t), y + r - 2 * r * t))
        for i in range(41):
            t = 1 - i / 40; pts.append((x - r * 0.55 * math.sin(math.pi * t), y + r - 2 * r * t))
        p.poly(pts, col)
        p.line([(x, y + r * 1.15), (x, y - r * 0.6)], "#%02X%02X%02X" % under[:3], r * 0.06)
    elif em == "bolt":
        p.poly([(x + r * 0.15, y - r), (x - r * 0.5, y + r * 0.1), (x - r * 0.02, y + r * 0.1), (x - r * 0.2, y + r), (x + r * 0.5, y - r * 0.15), (x + r * 0.02, y - r * 0.15)], col)
    elif em == "crown":
        p.poly([(x - r, y + r * 0.5), (x - r, y - r * 0.4), (x - r * 0.5, y + r * 0.05), (x, y - r * 0.7), (x + r * 0.5, y + r * 0.05), (x + r, y - r * 0.4), (x + r, y + r * 0.5)], col)
        for dx in (-1, 0, 1): p.ell(x + dx * r * (1 if dx else 0), y - r * (0.4 if dx else 0.7) - r * 0.12, r * 0.12, r * 0.12, col)
    elif em == "mountain":
        p.poly([(x - r, y + r * 0.6), (x - r * 0.25, y - r * 0.7), (x + r * 0.15, y - r * 0.05), (x + r * 0.45, y - r * 0.45), (x + r, y + r * 0.6)], col)
    elif em == "greek_cross":
        w = r * 0.38; p.rect(x - r, y - w, x + r, y + w, col); p.rect(x - w, y - r, x + w, y + r, col)
    elif em == "tree":
        for i, (wf, yf) in enumerate([(1, 0.35), (0.8, -0.15), (0.55, -0.6)]):
            p.poly([(x - r * wf * 0.8, y + r * yf + r * 0.25), (x, y + r * yf - r * 0.6), (x + r * wf * 0.8, y + r * yf + r * 0.25)], col)
        p.rect(x - r * 0.1, y + r * 0.55, x + r * 0.1, y + r, col)
    elif em == "wheel":
        m = Image.new("L", p.im.size, 0); md = ImageDraw.Draw(m)
        md.ellipse([x - r, y - r, x + r, y + r], fill=255); md.ellipse([x - r * 0.85, y - r * 0.85, x + r * 0.85, y + r * 0.85], fill=0)
        for i in range(12):
            a = math.pi * i / 6; md.line([(x, y), (x + r * math.cos(a), y + r * math.sin(a))], fill=255, width=max(1, int(r * 0.07)))
        md.ellipse([x - r * 0.15, y - r * 0.15, x + r * 0.15, y + r * 0.15], fill=255)
        p.masked(m, col)
    elif em == "triangle":
        p.poly([(x, y - r), (x + r * 0.9, y + r * 0.6), (x - r * 0.9, y + r * 0.6)], col)
    elif em == "waves":
        for k in range(3):
            yy = y - r * 0.5 + k * r * 0.5
            pts = [(x - r + 2 * r * i / 40, yy + r * 0.15 * math.sin(i / 40 * 4 * math.pi)) for i in range(41)]
            p.line(pts, col, r * 0.16)
    elif em == "eye":
        m = Image.new("L", p.im.size, 0); md = ImageDraw.Draw(m)
        pts = [(x - r + 2 * r * i / 30, y - r * 0.55 * math.sin(math.pi * i / 30)) for i in range(31)] + [(x + r - 2 * r * i / 30, y + r * 0.55 * math.sin(math.pi * i / 30)) for i in range(31)]
        md.polygon(pts, fill=255); md.ellipse([x - r * 0.4, y - r * 0.4, x + r * 0.4, y + r * 0.4], fill=0)
        md.ellipse([x - r * 0.2, y - r * 0.2, x + r * 0.2, y + r * 0.2], fill=255)
        p.masked(m, col)


if __name__ == "__main__":
    import sys
    for i in range(int(sys.argv[1]) if len(sys.argv) > 1 else 8):
        s = rand_spec(seed=1000 + i)
        draw_flag(s, 900).save(f"/tmp/test_{i}.png")
        print(i, s["layout"], s["emblem"], s["arrangement"], s["shape"], s["palette"])
