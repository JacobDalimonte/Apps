import sys, json, os, subprocess
from flaggen import rand_spec, draw_flag, CATEGORIES
from PIL import Image, ImageDraw, ImageFont
out = sys.argv[1]; n = int(sys.argv[2]); seed0 = int(sys.argv[3]); samples = sys.argv[4]; width = sys.argv[5]
fixed = json.loads(sys.argv[6]) if len(sys.argv) > 6 else {}
os.makedirs(out, exist_ok=True)
for i in range(n):
    s = rand_spec(seed=seed0 + i, fixed=fixed)
    base = f"{out}/flag_{seed0+i}"
    json.dump(s, open(base + ".json", "w"), indent=1)
    draw_flag(s, 2000).save(base + "_flat.png")
    subprocess.run(["python3", "render3d.py", base + ".json", base + "_flat.png", base + "_3d.png", samples, width], capture_output=True)
    import card; card.card(base)
    print(i, s["country"], "|", s["layout"], s["emblem"], s["time"], s["camera"], s["wind"], s["fabric"], flush=True)
