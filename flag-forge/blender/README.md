# Flag Forge — Blender Renderer

These scripts made the Blender renders in the gallery.

- `flaggen.py` — the random flag generator (all the categories) that draws the flat flag PNG
- `render3d.py` — builds a waving flag on a pole in Blender and renders it with Cycles
- `card.py` — adds the country name and motto under each render
- `batch.py` — makes a batch: `python3 batch.py out 10 5000 64 1280` (folder, how many, first seed, samples, width)

Needs Python with `pip install bpy pillow numpy` (Blender as a Python module).
