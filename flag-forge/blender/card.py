import json, sys
from PIL import Image, ImageDraw, ImageFont
F = "/usr/share/fonts/truetype/dejavu/"
def card(base):
    s = json.load(open(base + ".json"))
    r = Image.open(base + "_3d.png").convert("RGB"); W, H = r.size
    bar = int(W * 0.17)
    c = Image.new("RGB", (W, H + bar), (18, 20, 26)); c.paste(r, (0, 0))
    fl = Image.open(base + "_flat.png"); th = int(bar * 0.62); tw = int(th / s["shape_ratio"])
    fl = fl.resize((tw, th), Image.LANCZOS); pad = int(bar * 0.19)
    sh = Image.new("RGBA", (tw, th), (0, 0, 0, 0)); c.paste(fl, (pad, H + pad), fl)
    d = ImageDraw.Draw(c); x = pad * 2 + tw
    d.text((x, H + pad * 0.8), s["country"], font=ImageFont.truetype(F + "DejaVuSerif-Bold.ttf", int(bar * 0.2)), fill=(245, 240, 230))
    d.text((x, H + pad * 0.8 + bar * 0.27), "“" + s["motto"] + "”", font=ImageFont.truetype(F + "DejaVuSerif-Italic.ttf", int(bar * 0.12)), fill=(212, 175, 55))
    tags = [s["layout"], s["emblem"] if s["emblem"] != "none" else "no emblem", s["palette"], s["shape"], s["time"], s["wind"], s["fabric"]]
    d.text((x, H + pad * 0.8 + bar * 0.47), "  ·  ".join(t.replace("_", " ").title() for t in tags), font=ImageFont.truetype(F + "DejaVuSans.ttf", int(bar * 0.09)), fill=(160, 166, 180))
    c.save(base + "_card.jpg", quality=92)
if __name__ == "__main__":
    for b in sys.argv[1:]: card(b)
