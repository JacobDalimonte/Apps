extends RefCounted
# Procedural textures: everything is painted in code so the game needs no image files.
# Each texture comes with a matching normal map so light catches the bumps.

static var cache := {}

static func _img(w: int, h: int) -> Image:
	return Image.create(w, h, true, Image.FORMAT_RGBA8)

static func _noise(seed_: int, freq: float, oct := 4) -> FastNoiseLite:
	var n := FastNoiseLite.new()
	n.seed = seed_
	n.frequency = freq
	n.fractal_octaves = oct
	n.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	return n

static func _finish(img: Image, key: String, bump := 2.0) -> Array:
	img.generate_mipmaps()
	var alb := ImageTexture.create_from_image(img)
	# height from brightness, then a normal map from the height
	var hgt := img.duplicate()
	hgt.convert(Image.FORMAT_RGBA8)
	hgt.clear_mipmaps()
	hgt.bump_map_to_normal_map(bump)
	hgt.generate_mipmaps()
	var nrm := ImageTexture.create_from_image(hgt)
	cache[key] = [alb, nrm]
	return cache[key]

static func get_tex(key: String) -> Array:
	if cache.has(key):
		return cache[key]
	match key:
		"asphalt": return _asphalt()
		"grass": return _grass()
		"concrete": return _concrete()
		"brick": return _brick()
		"siding": return _siding()
		"shingle": return _shingle()
		"wood": return _wood()
		"dirt": return _dirt()
		"metal": return _metal()
		"bark": return _bark()
		"leaves": return _leaves()
	return _concrete()

static func _asphalt() -> Array:
	var s := 512
	var img := _img(s, s)
	var n := _noise(3, 0.02)
	var g := _noise(7, 0.35, 1)
	var crack := _noise(11, 0.008, 3)
	crack.fractal_type = FastNoiseLite.FRACTAL_RIDGED
	for y in range(s):
		for x in range(s):
			var v := 0.17 + n.get_noise_2d(x, y) * 0.04 + g.get_noise_2d(x, y) * 0.05
			if randf() < 0.04:
				v += randf_range(0.05, 0.14)          # bright aggregate specks
			var c := crack.get_noise_2d(x, y)
			if c > 0.78:
				v *= 0.45                              # hairline cracks
			img.set_pixel(x, y, Color(v, v, v * 1.03))
	return _finish(img, "asphalt", 3.0)

static func _grass() -> Array:
	var s := 512
	var img := _img(s, s)
	var n := _noise(5, 0.012)
	var b := _noise(9, 0.25, 1)
	for y in range(s):
		for x in range(s):
			var m := n.get_noise_2d(x, y)
			var blade := b.get_noise_2d(x, y)
			var base := Color(0.2, 0.38, 0.12).lerp(Color(0.3, 0.46, 0.16), m * 0.5 + 0.5)
			base = base.lerp(Color(0.42, 0.42, 0.2), max(0.0, -m - 0.45) * 1.5)      # dry patches
			base = base * (0.85 + blade * 0.3)
			img.set_pixel(x, y, Color(base.r, base.g, base.b))
	return _finish(img, "grass", 2.0)

static func _concrete() -> Array:
	var s := 256
	var img := _img(s, s)
	var n := _noise(13, 0.03)
	for y in range(s):
		for x in range(s):
			var v := 0.6 + n.get_noise_2d(x, y) * 0.06 + randf_range(-0.025, 0.025)
			if x % 128 < 2 or y % 128 < 2:
				v *= 0.6                                # expansion joints
			img.set_pixel(x, y, Color(v, v * 0.99, v * 0.96))
	return _finish(img, "concrete", 2.0)

static func _brick() -> Array:
	var s := 256
	var img := _img(s, s)
	var n := _noise(17, 0.06)
	var bw := 32
	var bh := 16
	for y in range(s):
		var row := y / bh
		var off := (bw / 2) if row % 2 == 1 else 0
		for x in range(s):
			var bx := (x + off) % bw
			var by := y % bh
			var col: Color
			if bx < 2 or by < 2:
				col = Color(0.72, 0.7, 0.66)            # mortar
			else:
				var id := ((x + off) / bw) * 7 + row * 13
				var t := float((id * 37) % 100) / 100.0
				col = Color(0.62, 0.27, 0.19).lerp(Color(0.5, 0.2, 0.14), t)
				col = col * (0.9 + n.get_noise_2d(x, y) * 0.2)
			img.set_pixel(x, y, col)
	return _finish(img, "brick", 4.0)

static func _siding() -> Array:
	var s := 256
	var img := _img(s, s)
	var n := _noise(19, 0.05)
	for y in range(s):
		for x in range(s):
			var band := y % 21
			var v := 0.92 - band * 0.006 + n.get_noise_2d(x, y) * 0.03
			if band < 2:
				v = 0.62                                 # shadow line under each board
			img.set_pixel(x, y, Color(v, v, v))
	return _finish(img, "siding", 3.0)

static func _shingle() -> Array:
	var s := 256
	var img := _img(s, s)
	var n := _noise(23, 0.08)
	for y in range(s):
		var row := y / 16
		var off := 12 if row % 2 else 0
		for x in range(s):
			var tab := (x + off) % 24
			var v := 0.75 + n.get_noise_2d(x, y) * 0.15 + randf_range(-0.05, 0.05)
			if y % 16 < 3 or tab < 2:
				v *= 0.55
			v *= 0.9 + float(((x + off) / 24 * 31 + row * 17) % 10) / 50.0
			img.set_pixel(x, y, Color(v, v, v))
	return _finish(img, "shingle", 4.0)

static func _wood() -> Array:
	var s := 256
	var img := _img(s, s)
	var n := _noise(29, 0.01)
	n.fractal_octaves = 2
	for y in range(s):
		for x in range(s):
			var grain := sin((x * 0.05 + n.get_noise_2d(x * 0.3, y * 4.0) * 6.0) * 6.0) * 0.5 + 0.5
			var v := 0.8 + grain * 0.15
			img.set_pixel(x, y, Color(v, v, v))
	return _finish(img, "wood", 2.0)

static func _dirt() -> Array:
	var s := 256
	var img := _img(s, s)
	var n := _noise(31, 0.04)
	for y in range(s):
		for x in range(s):
			var v := n.get_noise_2d(x, y) * 0.5 + 0.5
			var c := Color(0.42, 0.33, 0.22).lerp(Color(0.3, 0.24, 0.16), v)
			if randf() < 0.05:
				c = c.lightened(0.25)
			img.set_pixel(x, y, c)
	return _finish(img, "dirt", 3.0)

static func _metal() -> Array:
	var s := 128
	var img := _img(s, s)
	var n := _noise(37, 0.05)
	for y in range(s):
		for x in range(s):
			var v := 0.85 + n.get_noise_2d(x, y * 6.0) * 0.08
			img.set_pixel(x, y, Color(v, v, v))
	return _finish(img, "metal", 1.0)

static func _bark() -> Array:
	var s := 128
	var img := _img(s, s)
	var n := _noise(41, 0.06)
	for y in range(s):
		for x in range(s):
			var v := 0.75 + n.get_noise_2d(x * 4.0, y * 0.5) * 0.25
			img.set_pixel(x, y, Color(v, v * 0.95, v * 0.9))
	return _finish(img, "bark", 4.0)

static func _leaves() -> Array:
	var s := 128
	var img := _img(s, s)
	var n := _noise(43, 0.12)
	for y in range(s):
		for x in range(s):
			var v := 0.7 + n.get_noise_2d(x, y) * 0.35 + randf_range(-0.08, 0.08)
			img.set_pixel(x, y, Color(v, v, v))
	return _finish(img, "leaves", 5.0)
