extends RefCounted
# Builds the town: textured streets, detailed houses, yards, a shop, a gas station and street furniture.
# Almost everything is a breakable piece: walls, windows, roofs, porches, fences, trees, lamps, signs, bins, bushes.

var m      # the main game node (materials, pieces, explosives live there)

func _init(main_) -> void:
	m = main_

func build() -> void:
	_ground()
	var palettes := [
		[Color(0.93, 0.86, 0.7), Color(0.42, 0.24, 0.18)],
		[Color(0.68, 0.79, 0.9), Color(0.3, 0.31, 0.34)],
		[Color(0.97, 0.96, 0.92), Color(0.36, 0.22, 0.16)],
		[Color(0.83, 0.62, 0.48), Color(0.28, 0.28, 0.3)],
		[Color(0.74, 0.84, 0.66), Color(0.4, 0.2, 0.16)],
		[Color(0.95, 0.82, 0.55), Color(0.24, 0.26, 0.3)],
	]
	var spots := [
		[Vector3(-22, 0, -19), PI], [Vector3(-40, 0, -19), PI], [Vector3(-58, 0, -19), PI],
		[Vector3(24, 0, -19), PI], [Vector3(42, 0, -19), PI], [Vector3(60, 0, -19), PI],
		[Vector3(-24, 0, 19), 0.0], [Vector3(-60, 0, 19), 0.0], [Vector3(22, 0, 19), 0.0],
	]
	var i := 0
	for s in spots:
		var p: Array = palettes[i % palettes.size()]
		var w := 10 if i % 3 else 11
		var d := 8
		house(s[0], s[1], w, d, 2 if i % 4 == 1 else 1, p[0], p[1], i % 2 == 0, i)
		i += 1
	shop(Vector3(44, 0, 21), 0.0)
	gas_station(Vector3(-40, 0, 24))
	# parked cars along the curbs, using Wreck Rally models
	var civs := ["stinger", "switchblade", "rattler", "fang", "hellfire", "voidrunner", "comet"]   # sports and sleek cars only
	var k := 0
	for x in [-50, -31, 33, 51, -66]:
		parked_car(Vector3(x, 0, -4.6), PI / 2, civs[k % civs.size()])
		k += 1
	for x in [-14, 15, 62, 30]:
		parked_car(Vector3(x, 0, 4.6), -PI / 2, civs[k % civs.size()])
		k += 1
	# street furniture
	for x in range(-70, 74, 12):
		if abs(x) < 12:
			continue
		tree(Vector3(x + 4, 0, -9.4))
		tree(Vector3(x - 4, 0, 9.4))
		lamp(Vector3(x, 0, -8.4 if (x / 12) % 2 == 0 else 8.4), 0.0 if (x / 12) % 2 == 0 else PI)
	for z in range(-64, 68, 14):
		if abs(z) < 14:
			continue
		tree(Vector3(-9.4, 0, z))
		tree(Vector3(9.4, 0, z + 5))
		lamp(Vector3(8.4, 0, z - 4), PI / 2)
	for c in [Vector3(-8.2, 0, -8.2), Vector3(8.2, 0, 8.2)]:
		stop_sign(c)
	for p in [Vector3(-16, 0, -8.6), Vector3(18, 0, 8.6), Vector3(-34, 0, 8.6), Vector3(36, 0, -8.6), Vector3(-8.6, 0, 30), Vector3(8.6, 0, -34)]:
		hydrant(p)
	for p in [Vector3(-27, 0, -8.8), Vector3(29, 0, 8.8), Vector3(-45, 0, 8.8), Vector3(8.8, 0, -24)]:
		bin(p)
	for p in [Vector3(-20, 0, 8.9), Vector3(40, 0, -8.9)]:
		bench(p, 0.0 if p.z < 0 else PI)
	bus_shelter(Vector3(12, 0, -9.0))
	smash_zones()

# ---------------------------------------------------------------- materials
func tm(key: String, tex: String, tint: Color, scale := 1.0, rough := 0.85, metal := 0.0, world := true) -> StandardMaterial3D:
	if m.mats.has(key):
		return m.mats[key]
	var mt := StandardMaterial3D.new()
	mt.albedo_color = tint
	mt.albedo_texture = load("res://tex/%s.png" % tex)
	mt.normal_enabled = true
	mt.normal_texture = load("res://tex/%s_n.png" % tex)
	mt.normal_scale = 0.8
	mt.uv1_triplanar = true
	mt.uv1_world_triplanar = world
	mt.uv1_triplanar_sharpness = 4.0
	mt.uv1_scale = Vector3(scale, scale, scale)
	mt.roughness = rough
	mt.metallic = metal
	mt.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	m.mats[key] = mt
	return mt

func flat(key: String, col: Color, rough := 0.8, metal := 0.0, emit := 0.0) -> StandardMaterial3D:
	return m.mat(key, col, rough, metal, emit)

# ---------------------------------------------------------------- ground
func _ground() -> void:
	var g := Node3D.new()
	m.add_child(g)
	m.solid(g, Vector3(260, 1, 260), Vector3(0, -0.5, 0), tm("grass", "grass", Color(1, 1, 1), 0.12, 0.95))
	var road := tm("asphalt", "asphalt", Color(1, 1, 1), 0.14, 0.88)
	var walk := tm("concrete", "concrete", Color(1, 1, 1), 0.25, 0.9)
	var curb := tm("curb", "concrete", Color(0.85, 0.85, 0.85), 0.5, 0.85)
	m.deco(g, Vector3(260, 0.04, 12), Vector3(0, 0.02, 0), road)
	m.deco(g, Vector3(12, 0.041, 260), Vector3(0, 0.02, 0), road)
	for s in [-1, 1]:
		m.deco(g, Vector3(260, 0.14, 2.6), Vector3(0, 0.07, s * 7.3), walk)
		m.deco(g, Vector3(2.6, 0.141, 260), Vector3(s * 7.3, 0.07, 0), walk)
		m.deco(g, Vector3(260, 0.18, 0.2), Vector3(0, 0.09, s * 6.05), curb)
		m.deco(g, Vector3(0.2, 0.181, 260), Vector3(s * 6.05, 0.09, 0), curb)
	var line := flat("line", Color(0.95, 0.78, 0.2), 0.6)
	var white := flat("paintw", Color(0.92, 0.92, 0.9), 0.6)
	for i in range(-30, 31):
		if abs(i) < 2:
			continue
		m.deco(g, Vector3(2.2, 0.05, 0.16), Vector3(i * 4.2, 0.045, 0), line)
		m.deco(g, Vector3(0.16, 0.051, 2.2), Vector3(0, 0.045, i * 4.2), line)
	for k in range(-4, 5):
		for z in [9.6, -9.6]:
			m.deco(g, Vector3(0.6, 0.052, 2.6), Vector3(k * 1.2, 0.047, z), white)
			m.deco(g, Vector3(2.6, 0.052, 0.6), Vector3(z, 0.047, k * 1.2), white)
	# stop lines and manholes
	for s in [-1, 1]:
		m.deco(g, Vector3(5.6, 0.052, 0.35), Vector3(s * 3.0, 0.047, s * 11.3), white)
	var mh := flat("manhole", Color(0.2, 0.2, 0.21), 0.6, 0.5)
	for p in [Vector3(-30, 0, 2.5), Vector3(25, 0, -2.5), Vector3(2.5, 0, 30), Vector3(-2.5, 0, -40)]:
		var mi := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = 0.45
		cm.bottom_radius = 0.45
		cm.height = 0.02
		mi.mesh = cm
		mi.material_override = mh
		mi.position = p + Vector3(0, 0.05, 0)
		g.add_child(mi)
	# grassy berms keep you in town
	var berm := tm("berm", "grass", Color(0.85, 0.9, 0.8), 0.12, 0.95)
	for s in [-1, 1]:
		m.solid(g, Vector3(260, 3, 4), Vector3(0, 1.0, s * 84), berm)
		m.solid(g, Vector3(4, 3, 260), Vector3(s * 84, 1.0, 0), berm)

# ---------------------------------------------------------------- a house
func _window(piece: Node3D, size: Vector3, frame: Material) -> void:
	# white frame and a cross bar, riding on the glass piece so they fall with it
	var t := 0.08
	var dz := size.z / 2.0 + 0.02
	for sy in [-1, 1]:
		m.deco(piece, Vector3(size.x * 0.82, t, 0.06), Vector3(0, sy * size.y * 0.36, -dz), frame)
		m.deco(piece, Vector3(size.x * 0.82, t, 0.06), Vector3(0, sy * size.y * 0.36, dz), frame)
	for sx in [-1, 1]:
		m.deco(piece, Vector3(t, size.y * 0.8, 0.06), Vector3(sx * size.x * 0.4, 0, -dz), frame)
		m.deco(piece, Vector3(t, size.y * 0.8, 0.06), Vector3(sx * size.x * 0.4, 0, dz), frame)
	m.deco(piece, Vector3(0.05, size.y * 0.72, 0.05), Vector3(0, 0, -dz), frame)
	m.deco(piece, Vector3(size.x * 0.82, 0.12, 0.2), Vector3(0, -size.y * 0.42, -dz - 0.05), frame)

func house(origin: Vector3, yaw: float, w: int, d: int, floors: int, siding: Color, roof_col: Color, target: bool, idx: int) -> void:
	var root := Node3D.new()
	root.position = origin
	root.rotation.y = yaw
	m.add_child(root)
	var h: Dictionary = m.new_group(root, target)
	var sid := tm("sid_%s" % siding.to_html(), "siding", siding, 0.7, 0.8)
	var trim := flat("trim", Color(0.96, 0.96, 0.94), 0.6)
	var glass := flat("glass", Color(0.18, 0.28, 0.38), 0.08, 0.5)
	var door := tm("door_%s" % roof_col.to_html(), "wood", roof_col.lightened(0.15), 1.2, 0.6, 0.0, false)
	var rf := tm("roof_%s" % roof_col.to_html(), "shingle", roof_col.lightened(0.35), 0.55, 0.8)
	var found := tm("found", "concrete", Color(0.75, 0.74, 0.72), 0.5, 0.9)
	var brick := tm("brick", "brick", Color(1, 1, 1), 0.5, 0.9)
	m.deco(root, Vector3(w + 0.4, 0.35, d + 0.4), Vector3(0, 0.175, 0), found)
	var ph := 1.25
	var t := 0.28
	var hgt := floors * 2
	var y0 := 0.35
	# front (local -Z, facing the street) and back walls
	for side in [-1, 1]:
		for x in range(w):
			for y in range(hgt):
				var px := -w / 2.0 + x + 0.5
				var py := y0 + y * ph + ph / 2.0
				var win = (y % 2 == 1) and (x % 3 == 1) and x != w / 2
				var is_door = side == -1 and y == 0 and x == w / 2
				var mt: Material = sid
				if win:
					mt = glass
				elif is_door:
					mt = door
				var pc: RigidBody3D = m.piece(h, root, Vector3(1.0, ph, t), Vector3(px, py, side * d / 2.0), mt, "wall", Vector3.ZERO, 2.0 if win else 3.0)
				if win:
					_window(pc, Vector3(1.0, ph, t), trim)
				elif is_door:
					m.deco(pc, Vector3(0.08, 0.08, 0.08), Vector3(0.3, -0.05, -t / 2.0 - 0.04), flat("brass", Color(0.85, 0.7, 0.3), 0.3, 0.9))
		m.deco(root, Vector3(w + 0.1, 0.14, t + 0.08), Vector3(0, y0 + hgt * ph, side * d / 2.0), trim)
	for side in [-1, 1]:
		for z in range(1, d):
			for y in range(hgt):
				var pz := -d / 2.0 + z
				var py := y0 + y * ph + ph / 2.0
				var win = (y % 2 == 1) and (z % 3 == 2)
				var pc: RigidBody3D = m.piece(h, root, Vector3(t, ph, 1.0), Vector3(side * (w / 2.0 - t / 2.0), py, pz), glass if win else sid, "wall", Vector3.ZERO, 2.0 if win else 3.0)
				if win:
					pc.rotation.y = PI / 2
					(pc.get_child(0) as CollisionShape3D).shape.size = Vector3(1.0, ph, t)
					(pc.get_child(1) as MeshInstance3D).mesh = m.bmesh(Vector3(1.0, ph, t))
					_window(pc, Vector3(1.0, ph, t), trim)
		# corner boards
		for z in [-1, 1]:
			m.deco(root, Vector3(0.16, hgt * ph, 0.16), Vector3(side * (w / 2.0 - 0.02), y0 + hgt * ph / 2.0, z * (d / 2.0 - 0.02)), trim)
	# pitched shingle roof with overhang
	var top := y0 + hgt * ph
	var rise := 2.2
	var halfd := d / 2.0 + 0.7
	var slope := atan2(rise, halfd)
	var slab := sqrt(rise * rise + halfd * halfd) / 2.0
	for side in [-1, 1]:
		for x in range(w + 2):
			for k in range(2):
				var along := (k + 0.5) * slab
				var cz = side * (halfd - cos(slope) * along)
				var cy := top + sin(slope) * along + 0.12
				m.piece(h, root, Vector3(1.0, 0.16, slab + 0.03), Vector3(-w / 2.0 - 0.5 + x, cy, cz), rf, "roof", Vector3(side * slope, 0, 0), 2.0)
		# gutters along the eaves
		m.deco(root, Vector3(w + 2.2, 0.14, 0.16), Vector3(0, top + 0.1, side * (halfd + 0.02)), trim)
	# gable ends
	for sx in [-1, 1]:
		for k in range(3):
			var gw := (d - k * 2.6) * 0.92
			if gw < 1.0:
				continue
			m.piece(h, root, Vector3(t, 0.75, gw), Vector3(sx * (w / 2.0 - t / 2.0), top + 0.38 + k * 0.75, 0), sid, "roof", Vector3.ZERO, 2.0)
	# chimney
	m.piece(h, root, Vector3(0.8, 2.0, 0.8), Vector3(w / 2.0 - 1.6, top + 1.8, 1.0), brick, "roof", Vector3.ZERO, 4.0)
	# porch: deck, steps, posts and a little roof
	var deck := tm("deck", "wood", Color(0.62, 0.48, 0.34), 1.0, 0.8)
	var pw := 4
	m.piece(h, root, Vector3(pw, 0.3, 1.8), Vector3(0, 0.35, -d / 2.0 - 0.9), deck, "porch", Vector3.ZERO, 3.0)
	m.deco(root, Vector3(1.6, 0.18, 0.5), Vector3(0, 0.12, -d / 2.0 - 2.05), found)
	for sx in [-1, 1]:
		m.piece(h, root, Vector3(0.18, 2.2, 0.18), Vector3(sx * (pw / 2.0 - 0.2), 1.6, -d / 2.0 - 1.65), trim, "porch", Vector3.ZERO, 1.5)
	for k in range(pw):
		m.piece(h, root, Vector3(1.0, 0.12, 2.1), Vector3(-pw / 2.0 + k + 0.5, 2.78, -d / 2.0 - 0.95), rf, "porch", Vector3(-0.15, 0, 0), 1.5)
	# attached garage on alternate houses
	if idx % 2 == 0:
		var gx := w / 2.0 + 2.6
		for z in range(int(d * 0.75)):
			m.piece(h, root, Vector3(0.28, 2.6, 1.0), Vector3(gx + 2.3, 1.65, -d / 2.0 + z + 0.5 + d * 0.25), sid, "wall", Vector3.ZERO, 3.0)
		for x in range(5):
			m.piece(h, root, Vector3(1.0, 2.6, 0.28), Vector3(gx - 2.0 + x, 1.65, d / 2.0), sid, "wall", Vector3.ZERO, 3.0)
			var gd := tm("gdoor", "siding", Color(0.95, 0.95, 0.95), 1.6, 0.6, 0.0, false)
			var pc: RigidBody3D = m.piece(h, root, Vector3(1.0, 2.2, 0.16), Vector3(gx - 2.0 + x, 1.45, -d / 2.0 + d * 0.25), gd, "wall", Vector3.ZERO, 2.0)
		for x in range(6):
			m.piece(h, root, Vector3(1.0, 0.2, d * 0.75 + 0.4), Vector3(gx - 2.5 + x, 3.05, d * 0.125), rf, "roof", Vector3(0, 0, 0), 2.0)
		# driveway to the street
		m.deco(root, Vector3(5.0, 0.06, 7.5), Vector3(gx, 0.03, -d / 2.0 + d * 0.25 - 3.9), tm("drive", "concrete", Color(0.92, 0.92, 0.9), 0.3, 0.9))
	# front path
	m.deco(root, Vector3(1.4, 0.05, 6.0), Vector3(0, 0.03, -d / 2.0 - 5.0), tm("path", "concrete", Color(0.95, 0.94, 0.9), 0.4, 0.9))
	_yard(root, h, w, d, idx, origin, yaw)
	if target:
		m.beacon(origin + Vector3(0, top + rise + 3.5, 0))

func _yard(root: Node3D, h: Dictionary, w: int, d: int, i: int, origin: Vector3, yaw: float) -> void:
	var fence := tm("fence", "wood", Color(0.95, 0.93, 0.88), 1.5, 0.75)
	var fw := w + 8
	var g: Dictionary = m.new_group(root, false)
	for x in range(-fw / 2, fw / 2 + 1):
		m.piece(g, root, Vector3(0.95, 1.0, 0.08), Vector3(x, 0.5, d / 2.0 + 3.5), fence, "fence", Vector3.ZERO, 1.0)
	for z in range(-int(d / 2.0) + 1, int(d / 2.0) + 4):
		for side in [-1, 1]:
			m.piece(g, root, Vector3(0.08, 1.0, 0.95), Vector3(side * (fw / 2.0 + 0.5), 0.5, z), fence, "fence", Vector3.ZERO, 1.0)
	# mailbox at the curb
	var mb: RigidBody3D = m.piece(g, root, Vector3(0.38, 0.32, 0.55), Vector3(-w / 2.0 + 1, 1.05, -d / 2.0 - 7.2), flat("mail", Color(0.15, 0.2, 0.55), 0.4, 0.3), "prop", Vector3.ZERO, 1.0)
	m.deco(mb, Vector3(0.08, 0.9, 0.08), Vector3(0, -0.6, 0), fence)
	m.deco(mb, Vector3(0.04, 0.2, 0.12), Vector3(0.21, 0.12, 0.1), flat("flag", Color(0.85, 0.12, 0.1), 0.5))
	# bushes under the front windows and flower beds
	var bed := tm("bed", "dirt", Color(1, 1, 1), 0.6, 0.95)
	m.deco(root, Vector3(w - 1.0, 0.08, 1.0), Vector3(0, 0.04, -d / 2.0 - 0.7), bed)
	for k in range(-2, 3):
		if k == 0:
			continue
		bush(root, Vector3(k * 2.0, 0, -d / 2.0 - 0.7))
	if i % 3 == 0:
		_shed(origin + Vector3(-w / 2.0 + 1.5, 0, d / 2.0 + 1.6).rotated(Vector3.UP, yaw), yaw)
	if i % 2 == 0:
		m.explosive(origin + Vector3(w / 2.0 + (6.0 if i % 2 == 0 else 1.5), 0, d / 2.0 + 1.2).rotated(Vector3.UP, yaw), "propane")
	if i % 3 == 1:
		_pool(root, g, Vector3(-w / 2.0 + 3, 0, d / 2.0 + 1.8))

func _shed(p: Vector3, yaw: float) -> void:
	var sh := Node3D.new()
	sh.position = p
	sh.rotation.y = yaw
	m.add_child(sh)
	var hs: Dictionary = m.new_group(sh, false)
	var wood := tm("shed", "wood", Color(0.62, 0.42, 0.26), 1.0, 0.9)
	for x in range(3):
		for side in [-1, 1]:
			m.piece(hs, sh, Vector3(1.0, 1.2, 0.15), Vector3(x - 1, 0.6, side * 1.0), wood, "wall")
	for z in [-0.5, 0.5]:
		for side in [-1, 1]:
			m.piece(hs, sh, Vector3(0.15, 1.2, 1.0), Vector3(side * 1.5, 0.6, z), wood, "wall")
	for x in range(3):
		m.piece(hs, sh, Vector3(1.0, 0.12, 2.5), Vector3(x - 1, 1.28, 0), tm("shedroof", "metal", Color(0.45, 0.47, 0.5), 2.0, 0.5, 0.6), "roof")

func _pool(root: Node3D, g: Dictionary, p: Vector3) -> void:
	var water := flat("water", Color(0.2, 0.6, 0.85), 0.05, 0.1)
	water.emission_enabled = true
	water.emission = Color(0.05, 0.25, 0.4)
	m.deco(root, Vector3(3.2, 0.05, 2.0), p + Vector3(0, 0.06, 0), water)
	var tile := tm("pooltile", "concrete", Color(0.95, 0.97, 1.0), 0.8, 0.6)
	for s in [-1, 1]:
		m.piece(g, root, Vector3(3.6, 0.25, 0.2), p + Vector3(0, 0.12, s * 1.1), tile, "fence", Vector3.ZERO, 2.0)
		m.piece(g, root, Vector3(0.2, 0.25, 2.4), p + Vector3(s * 1.7, 0.12, 0), tile, "fence", Vector3.ZERO, 2.0)

func bush(root: Node3D, p: Vector3) -> void:
	var g: Dictionary = m.props
	var b: RigidBody3D = m.piece(g, root, Vector3(1.3, 1.0, 1.0), p + Vector3(0, 0.5, 0), flat("bushhide", Color(0.2, 0.4, 0.15)), "bush", Vector3.ZERO, 1.0)
	b.get_child(1).visible = false
	var lv := tm("bushleaf", "leaves", Color(0.25, 0.45, 0.18), 1.5, 0.9, 0.0, false)
	for k in range(3):
		var mi := MeshInstance3D.new()
		var sm := SphereMesh.new()
		sm.radius = randf_range(0.45, 0.6)
		sm.height = sm.radius * 1.7
		mi.mesh = sm
		mi.material_override = lv
		mi.position = Vector3(randf_range(-0.35, 0.35), randf_range(-0.1, 0.15), randf_range(-0.2, 0.2))
		b.add_child(mi)

# ---------------------------------------------------------------- shop and gas station
func shop(origin: Vector3, yaw: float) -> void:
	var root := Node3D.new()
	root.position = origin
	root.rotation.y = yaw
	m.add_child(root)
	var h: Dictionary = m.new_group(root, true)
	var brick := tm("shopbrick", "brick", Color(1, 1, 1), 0.5, 0.9)
	var glass := flat("glass", Color(0.18, 0.28, 0.38), 0.08, 0.5)
	var trim := flat("trim", Color(0.96, 0.96, 0.94), 0.6)
	var w := 16
	var d := 11
	for side in [-1, 1]:
		for x in range(w):
			for y in range(3):
				var win = side == -1 and y < 2 and x > 1 and x < w - 2 and x != w / 2
				var pc: RigidBody3D = m.piece(h, root, Vector3(1.0, 1.35, 0.35), Vector3(-w / 2.0 + x + 0.5, 0.675 + y * 1.35, side * d / 2.0), glass if win else brick, "wall", Vector3.ZERO, 2.0 if win else 5.0)
				if win:
					m.deco(pc, Vector3(0.08, 1.35, 0.4), Vector3(0.46, 0, 0), flat("alum", Color(0.7, 0.72, 0.75), 0.3, 0.8))
	for side in [-1, 1]:
		for z in range(1, d):
			for y in range(3):
				m.piece(h, root, Vector3(0.35, 1.35, 1.0), Vector3(side * (w / 2.0 - 0.17), 0.675 + y * 1.35, -d / 2.0 + z), brick, "wall", Vector3.ZERO, 5.0)
	var flatroof := tm("flatroof", "concrete", Color(0.55, 0.55, 0.57), 0.3, 0.9)
	for x in range(w / 2):
		for z in range(int(d / 2.0) + 1):
			m.piece(h, root, Vector3(2.0, 0.25, 2.0), Vector3(-w / 2.0 + x * 2 + 1, 4.18, -d / 2.0 + z * 2 + 1), flatroof, "roof", Vector3.ZERO, 3.0)
	# rooftop AC units and a parapet
	for x in [-3, 3]:
		var ac: RigidBody3D = m.piece(h, root, Vector3(1.6, 0.9, 1.2), Vector3(x, 4.76, 1.5), tm("acunit", "metal", Color(0.78, 0.8, 0.82), 2.0, 0.4, 0.5), "roof", Vector3.ZERO, 3.0)
		m.deco(ac, Vector3(0.9, 0.05, 0.9), Vector3(0, 0.47, 0), flat("fan", Color(0.15, 0.15, 0.16), 0.5, 0.5))
	m.deco(root, Vector3(w - 2, 0.18, 1.8), Vector3(0, 2.95, -d / 2.0 - 0.9), flat("awning", Color(0.85, 0.18, 0.15), 0.6))
	for k in range(0, w - 2, 2):
		m.deco(root, Vector3(1.0, 0.19, 1.82), Vector3(-w / 2.0 + 1.5 + k, 2.951, -d / 2.0 - 0.9), trim)
	var sign_ = m.deco(root, Vector3(7, 1.1, 0.25), Vector3(0, 4.8, -d / 2.0), flat("sign", Color(1.0, 0.82, 0.25), 0.4, 0.0, 1.4))
	m.beacon(origin + Vector3(0, 8.0, 0))

func gas_station(origin: Vector3) -> void:
	var root := Node3D.new()
	root.position = origin
	m.add_child(root)
	m.deco(root, Vector3(26, 0.06, 18), Vector3(0, 0.03, 0), tm("lot", "concrete", Color(0.8, 0.8, 0.78), 0.2, 0.9))
	var h: Dictionary = m.new_group(root, true)
	var post := tm("post", "metal", Color(0.95, 0.95, 0.96), 1.0, 0.4, 0.3)
	for x in [-6, 6]:
		for z in [-3, 3]:
			m.piece(h, root, Vector3(0.55, 4.4, 0.55), Vector3(x, 2.2, z), post, "wall", Vector3.ZERO, 6.0)
	var canopy := flat("canopy", Color(0.1, 0.45, 0.75), 0.4, 0.2)
	for x in range(-7, 8, 2):
		for z in [-3, 0, 3]:
			var c: RigidBody3D = m.piece(h, root, Vector3(2.0, 0.55, 3.0), Vector3(x, 4.67, z), canopy, "roof", Vector3.ZERO, 3.0)
			m.deco(c, Vector3(1.6, 0.04, 2.4), Vector3(0, -0.3, 0), flat("canlight", Color(1.0, 0.98, 0.9), 0.4, 0.0, 2.5))
	for side in [-1, 1]:
		m.deco(root, Vector3(16.2, 0.2, 0.05), Vector3(0, 4.67, side * 4.53), flat("canstripe", Color(0.95, 0.2, 0.15), 0.4))
	for x in [-3.5, 3.5]:
		for z in [-1.5, 1.5]:
			m.explosive(origin + Vector3(x, 0, z), "pump")
		m.deco(root, Vector3(1.4, 0.25, 4.6), Vector3(x, 0.12, 0), tm("island", "concrete", Color(0.9, 0.9, 0.85), 0.5, 0.9))
	m.explosive(origin + Vector3(8, 0, 6.5), "tank")
	# the little store behind the pumps
	var store := Node3D.new()
	store.position = Vector3(-5, 0, 7)
	root.add_child(store)
	var hs: Dictionary = m.new_group(store, false)
	var brick := tm("brick", "brick", Color(1, 1, 1), 0.5, 0.9)
	var glass := flat("glass", Color(0.18, 0.28, 0.38), 0.08, 0.5)
	for x in range(8):
		for y in range(3):
			var win = y < 2 and x > 0 and x < 7
			m.piece(hs, store, Vector3(1.0, 1.2, 0.3), Vector3(-3.5 + x, 0.6 + y * 1.2, -2.5), glass if win else brick, "wall", Vector3.ZERO, 2.0 if win else 4.0)
			m.piece(hs, store, Vector3(1.0, 1.2, 0.3), Vector3(-3.5 + x, 0.6 + y * 1.2, 2.5), brick, "wall", Vector3.ZERO, 4.0)
	for z in range(1, 5):
		for y in range(3):
			for sx in [-1, 1]:
				m.piece(hs, store, Vector3(0.3, 1.2, 1.0), Vector3(sx * 3.85, 0.6 + y * 1.2, -2.5 + z), brick, "wall", Vector3.ZERO, 4.0)
	for x in range(4):
		for z in range(3):
			m.piece(hs, store, Vector3(2.0, 0.22, 2.0), Vector3(-3 + x * 2, 3.71, -2 + z * 2), tm("flatroof", "concrete", Color(0.55, 0.55, 0.57), 0.3, 0.9), "roof", Vector3.ZERO, 3.0)
	# price sign on a pole
	var ps: RigidBody3D = m.piece(m.props, root, Vector3(0.3, 6.0, 0.3), Vector3(11, 3.0, -7.5), post, "pole", Vector3.ZERO, 4.0)
	m.deco(ps, Vector3(2.4, 1.8, 0.3), Vector3(0, 2.4, 0), flat("pricesign", Color(0.1, 0.45, 0.75), 0.4, 0.0, 0.6))
	m.deco(ps, Vector3(2.0, 0.5, 0.32), Vector3(0, 2.3, 0), flat("pricedigits", Color(1.0, 0.85, 0.3), 0.4, 0.0, 2.0))
	m.beacon(origin + Vector3(0, 8.5, 0))

# ---------------------------------------------------------------- street furniture (all breakable)
func tree(p: Vector3) -> void:
	var t: RigidBody3D = m.piece(m.props, m, Vector3(0.5, 3.2, 0.5), p + Vector3(0, 1.6, 0), tm("bark", "bark", Color(0.55, 0.42, 0.3), 1.5, 0.95, 0.0, false), "tree", Vector3.ZERO, 3.0)
	t.mass = 300
	(t.get_child(1) as MeshInstance3D).visible = false
	var trunk := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.16
	cm.bottom_radius = 0.26
	cm.height = 3.2
	trunk.mesh = cm
	trunk.material_override = m.mats["bark"]
	t.add_child(trunk)
	var lv := tm("leaf", "leaves", Color(0.24, 0.45, 0.17), 1.2, 0.9, 0.0, false)
	var lv2 := tm("leaf2", "leaves", Color(0.32, 0.52, 0.2), 1.2, 0.9, 0.0, false)
	for k in range(4):
		var leaf := MeshInstance3D.new()
		var sm := SphereMesh.new()
		var r := randf_range(1.0, 1.5)
		sm.radius = r
		sm.height = r * 1.7
		leaf.mesh = sm
		leaf.position = Vector3(randf_range(-0.6, 0.6), 1.5 + k * 0.45, randf_range(-0.6, 0.6))
		leaf.material_override = lv if k % 2 == 0 else lv2
		t.add_child(leaf)

func lamp(p: Vector3, yaw: float) -> void:
	var pole := tm("pole", "metal", Color(0.3, 0.32, 0.35), 2.0, 0.4, 0.7, false)
	var l: RigidBody3D = m.piece(m.props, m, Vector3(0.22, 6.0, 0.22), p + Vector3(0, 3.0, 0), pole, "pole", Vector3(0, yaw, 0), 3.0)
	l.mass = 200
	m.deco(l, Vector3(0.12, 0.12, 1.6), Vector3(0, 2.9, 0.7), pole)
	m.deco(l, Vector3(0.45, 0.16, 0.8), Vector3(0, 2.86, 1.45), flat("lamphead", Color(0.95, 0.85, 0.6), 0.4, 0.0, 0.4))
	var ol := OmniLight3D.new()
	ol.position = Vector3(0, 2.5, 1.45)
	ol.omni_range = 14
	ol.light_color = Color(1.0, 0.8, 0.5)
	ol.light_energy = 0.0
	l.add_child(ol)
	m.lamps.append([ol, l])

func stop_sign(p: Vector3) -> void:
	var post := tm("pole", "metal", Color(0.3, 0.32, 0.35), 2.0, 0.4, 0.7, false)
	var s: RigidBody3D = m.piece(m.props, m, Vector3(0.1, 2.6, 0.1), p + Vector3(0, 1.3, 0), post, "pole", Vector3.ZERO, 1.5)
	var oct := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.42
	cm.bottom_radius = 0.42
	cm.height = 0.05
	cm.radial_segments = 8
	oct.mesh = cm
	oct.rotation_degrees.x = 90
	oct.position = Vector3(0, 1.1, 0.06)
	oct.material_override = flat("stopred", Color(0.85, 0.08, 0.06), 0.5)
	s.add_child(oct)

func hydrant(p: Vector3) -> void:
	var h: RigidBody3D = m.piece(m.props, m, Vector3(0.4, 0.8, 0.4), p + Vector3(0, 0.4, 0), flat("hydrant", Color(0.9, 0.15, 0.1), 0.4, 0.3), "hydrant", Vector3.ZERO, 2.0)
	h.mass = 80
	m.deco(h, Vector3(0.55, 0.12, 0.18), Vector3(0, 0.1, 0), m.mats["hydrant"])
	m.deco(h, Vector3(0.3, 0.12, 0.3), Vector3(0, 0.45, 0), flat("hydcap", Color(0.95, 0.85, 0.3), 0.4, 0.4))

func bin(p: Vector3) -> void:
	var b: RigidBody3D = m.piece(m.props, m, Vector3(0.6, 1.0, 0.6), p + Vector3(0, 0.5, 0), tm("binm", "metal", Color(0.2, 0.42, 0.25), 2.0, 0.5, 0.4, false), "prop", Vector3.ZERO, 1.0)
	b.mass = 40
	m.deco(b, Vector3(0.66, 0.08, 0.66), Vector3(0, 0.52, 0), flat("binlid", Color(0.12, 0.25, 0.15), 0.5))

func bench(p: Vector3, yaw: float) -> void:
	var w := tm("benchwood", "wood", Color(0.62, 0.42, 0.24), 1.5, 0.8, 0.0, false)
	var b: RigidBody3D = m.piece(m.props, m, Vector3(2.0, 0.12, 0.5), p + Vector3(0, 0.5, 0), w, "prop", Vector3(0, yaw, 0), 1.5)
	b.mass = 60
	m.deco(b, Vector3(2.0, 0.5, 0.08), Vector3(0, 0.3, 0.24), w)
	for sx in [-0.85, 0.85]:
		m.deco(b, Vector3(0.08, 0.5, 0.5), Vector3(sx, -0.28, 0), flat("iron", Color(0.12, 0.12, 0.13), 0.5, 0.6))

func bus_shelter(p: Vector3) -> void:
	var root := Node3D.new()
	root.position = p
	m.add_child(root)
	var g: Dictionary = m.new_group(root, false)
	var glass := flat("shelterglass", Color(0.5, 0.65, 0.75), 0.05, 0.3)
	var post := tm("pole", "metal", Color(0.3, 0.32, 0.35), 2.0, 0.4, 0.7, false)
	for x in range(3):
		m.piece(g, root, Vector3(1.0, 2.2, 0.06), Vector3(x - 1, 1.1, -0.6), glass, "wall", Vector3.ZERO, 1.0)
	for sx in [-1, 1]:
		m.piece(g, root, Vector3(0.06, 2.2, 1.2), Vector3(sx * 1.5, 1.1, 0), glass, "wall", Vector3.ZERO, 1.0)
	m.piece(g, root, Vector3(3.2, 0.1, 1.5), Vector3(0, 2.25, 0), post, "roof", Vector3.ZERO, 2.0)

func parked_car(p: Vector3, yaw: float, model: String) -> void:
	var rb := RigidBody3D.new()
	rb.position = p + Vector3(0, 0.05, 0)
	rb.rotation.y = yaw
	rb.collision_layer = 1 | 2
	rb.collision_mask = 1 | 2
	m.add_child(rb)
	var ps: PackedScene = load("res://cars/car_%s.glb" % model)
	var mdl: Node3D = ps.instantiate()
	rb.add_child(mdl)
	var cols := [Color(0.62, 0.64, 0.68), Color(0.2, 0.28, 0.45), Color(0.82, 0.8, 0.76), Color(0.25, 0.25, 0.27), Color(0.55, 0.12, 0.1), Color(0.3, 0.42, 0.32)]
	var col: Color = cols[randi() % cols.size()]
	var aabb := AABB()
	var first := true
	for c in m.all_nodes(mdl):
		if c.name.begins_with("opt_") or c.name.begins_with("decal"):
			c.visible = false
		elif c is MeshInstance3D:
			m.paint_mesh(c, col)
			if c.name == "car_body" or c.name.begins_with("wheel_"):
				var b: AABB = m.xf_to(c, rb) * (c as MeshInstance3D).get_aabb()
				aabb = b if first else aabb.merge(b)
				first = false
	var cs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = aabb.size * Vector3(1, 0.85, 1)
	cs.shape = bs
	cs.position = aabb.get_center() + Vector3(0, aabb.size.y * 0.07, 0)
	rb.add_child(cs)
	rb.mass = clamp(aabb.size.x * aabb.size.y * aabb.size.z * 150.0, 800.0, 3000.0)
	rb.add_to_group("explosive")
	var e := {"node": rb, "hp": 8.0, "pos": rb.position, "r": 4.0, "power": 0.8, "kind": "car", "dead": false}
	rb.set_meta("exp", e)
	m.explosives.append(e)


# ---------------------------------------------------------------- smash zones (Dec 12, 2026)
# Two back lanes lined with things to drive through. Every piece here is a swap piece: drawn in one batch per
# material while intact, swapped for pre-cut shards when it breaks (see swap_piece in main.gd).
func smash_zones() -> void:
	var road := tm("asphalt", "asphalt", Color(1, 1, 1), 0.14, 0.88)
	var line := flat("line", Color(0.95, 0.78, 0.2), 0.6)
	for z in [-46.0, 50.0]:
		m.static_box(Vector3(146, 0.04, 8), Vector3(0, 0.021, z), road)
		for i in range(-17, 18):
			if abs(i) > 1:
				m.static_box(Vector3(2.2, 0.05, 0.14), Vector3(i * 4.2, 0.045, z), line)
	picket_fence(-41.2, 0.0)
	picket_fence(45.4, PI)
	for x in [-56, -44, -32, 20, 32, 44]:
		market_stall(Vector3(x, 0, -52.6), x)
	strip_mall(Vector3(35, 0, 54.4))
	car_wash(Vector3(-36, 0, 58.5))
	car_lot(Vector3(-61, 0, 60))
	shelter2(Vector3(-11.2, 0, 41), PI / 2)
	shelter2(Vector3(11.2, 0, -62), -PI / 2)

func _zone(pos: Vector3, yaw: float) -> Array:
	var root := Node3D.new()
	root.position = pos
	root.rotation.y = yaw
	m.add_child(root)
	return [root, m.new_group(root, false)]

func picket_fence(z: float, yaw: float) -> void:
	var z0 = _zone(Vector3(0, 0, z), yaw)
	var wood := tm("picket", "wood", Color(0.97, 0.96, 0.92), 1.6, 0.75)
	var post := tm("picketpost", "wood", Color(0.85, 0.84, 0.8), 1.6, 0.8)
	for x in range(-69, 70, 2):
		if abs(x) < 9:
			continue
		m.swap_piece(z0[1], z0[0], Vector3(1.9, 1.05, 0.07), Vector3(x, 0.55, 0), wood, "fence", Vector3.ZERO, 0.8, 4)
		m.swap_piece(z0[1], z0[0], Vector3(0.14, 1.25, 0.14), Vector3(x + 1, 0.62, 0), post, "fence", Vector3.ZERO, 1.2, 2)

func market_stall(p: Vector3, seed_: int) -> void:
	var z0 = _zone(p, 0.0)
	var r: Node3D = z0[0]
	var g: Dictionary = z0[1]
	var pole := tm("stallpole", "metal", Color(0.35, 0.37, 0.4), 2.0, 0.5, 0.6)
	var cloth := [flat("awnA%d" % (seed_ % 3), [Color(0.82, 0.16, 0.14), Color(0.15, 0.42, 0.75), Color(0.18, 0.55, 0.3)][abs(seed_) % 3], 0.85), flat("awnW", Color(0.95, 0.94, 0.9), 0.85)]
	var wood := tm("stallwood", "wood", Color(0.7, 0.5, 0.32), 1.2, 0.85)
	for sx in [-1.5, 1.5]:
		for sz in [-1.0, 1.0]:
			m.swap_piece(g, r, Vector3(0.1, 2.4, 0.1), Vector3(sx, 1.2, sz), pole, "post", Vector3.ZERO, 1.2, 2)
	for k in range(6):
		m.swap_piece(g, r, Vector3(0.5, 0.05, 2.4), Vector3(-1.25 + k * 0.5, 2.45, 0), cloth[k % 2], "canopy", Vector3(0.12, 0, 0), 0.6, 2)
	m.swap_piece(g, r, Vector3(3.0, 0.9, 0.7), Vector3(0, 0.45, 0.7), wood, "wood", Vector3.ZERO, 2.0, 6)
	var fruit := [flat("fruitR", Color(0.8, 0.12, 0.1), 0.6), flat("fruitO", Color(0.95, 0.55, 0.1), 0.6), flat("fruitG", Color(0.35, 0.65, 0.2), 0.6), flat("fruitY", Color(0.95, 0.85, 0.25), 0.6)]
	for k in range(5):
		m.swap_piece(g, r, Vector3(0.48, 0.3, 0.42), Vector3(-1.1 + k * 0.55, 1.05, 0.7), fruit[(k + abs(seed_)) % 4], "prop", Vector3.ZERO, 0.5, 2)
	for k in range(3):
		m.swap_piece(g, r, Vector3(0.6, 0.45, 0.45), Vector3(-0.9 + k * 0.9, 0.23, -0.6), wood, "wood", Vector3(0, 0.2 * k, 0), 0.8, 4)

func strip_mall(p: Vector3) -> void:
	# three shop fronts: brick piers, big glass panes, a sign band, shelves inside; the back of the building is solid
	var z0 = _zone(p, 0.0)
	var r: Node3D = z0[0]
	var g: Dictionary = z0[1]
	var brick := tm("mallbrick", "brick", Color(0.92, 0.85, 0.8), 0.5, 0.9)
	var glass := flat("mallglass", Color(0.2, 0.32, 0.42), 0.06, 0.5)
	var shelf := tm("shelf", "wood", Color(0.55, 0.4, 0.28), 1.2, 0.85)
	var goods := [flat("goodsA", Color(0.85, 0.75, 0.25), 0.6), flat("goodsB", Color(0.25, 0.5, 0.8), 0.6), flat("goodsC", Color(0.75, 0.25, 0.3), 0.6)]
	var signs := [flat("mallsignA", Color(1.0, 0.45, 0.15), 0.4, 0.0, 1.2), flat("mallsignB", Color(0.2, 0.8, 0.9), 0.4, 0.0, 1.2), flat("mallsignC", Color(0.95, 0.9, 0.3), 0.4, 0.0, 1.2)]
	var floor_ := tm("mallfloor", "concrete", Color(0.75, 0.74, 0.72), 0.4, 0.8)
	var dark := flat("mallback", Color(0.16, 0.16, 0.18), 0.9)
	for u in range(3):
		var cx := -14.0 + u * 14.0
		for side in [-1, 1]:
			for y in range(3):
				m.swap_piece(g, r, Vector3(0.7, 1.35, 0.7), Vector3(cx + side * 6.65, 0.68 + y * 1.35, 0), brick, "brick", Vector3.ZERO, 4.0, 4)
		for k in range(6):
			m.swap_piece(g, r, Vector3(2.0, 2.6, 0.08), Vector3(cx - 5.0 + k * 2.0, 1.3, 0), glass, "glass", Vector3.ZERO, 0.7, 6)
			m.swap_piece(g, r, Vector3(2.0, 1.25, 0.4), Vector3(cx - 5.0 + k * 2.0, 3.25, 0), brick, "brick", Vector3.ZERO, 3.0, 4)
		for k in range(3):
			m.swap_piece(g, r, Vector3(3.6, 0.9, 0.25), Vector3(cx - 4.0 + k * 4.0, 4.3, -0.25), signs[u], "panel", Vector3.ZERO, 1.0, 3)
		for k in range(2):
			var sx := cx - 3.0 + k * 6.0
			m.swap_piece(g, r, Vector3(3.2, 1.7, 0.5), Vector3(sx, 0.85, 2.6), shelf, "wood", Vector3.ZERO, 1.6, 4)
			for j in range(4):
				m.swap_piece(g, r, Vector3(0.7, 0.4, 0.4), Vector3(sx - 1.2 + j * 0.8, 1.9, 2.6), goods[(u + j) % 3], "prop", Vector3.ZERO, 0.4, 2)
	# the solid part: interior floor and back room, sides and the roof
	m.static_box(Vector3(42, 0.06, 4), p + Vector3(0, 0.03, 2.0), floor_)
	_solid_static(Vector3(42.6, 4.6, 5), p + Vector3(0, 2.3, 6.5), brick)
	m.static_box(Vector3(41.6, 3.0, 0.05), p + Vector3(0, 1.5, 3.98), dark)
	for side in [-1, 1]:
		_solid_static(Vector3(0.7, 4.6, 4), p + Vector3(side * 21.0, 2.3, 2.0), brick)
	m.static_box(Vector3(42.6, 0.3, 9.4), p + Vector3(0, 4.75, 4.3), tm("flatroof", "concrete", Color(0.55, 0.55, 0.57), 0.3, 0.9))

func _solid_static(size: Vector3, pos: Vector3, mt: Material) -> void:
	var sb := StaticBody3D.new()
	sb.position = pos
	var cs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = size
	cs.shape = bs
	sb.add_child(cs)
	m.add_child(sb)
	m.static_box(size, pos, mt)

func car_wash(p: Vector3) -> void:
	var z0 = _zone(p, 0.0)
	var r: Node3D = z0[0]
	var g: Dictionary = z0[1]
	m.static_box(Vector3(14, 0.06, 10), p + Vector3(0, 0.03, 0), tm("lot", "concrete", Color(0.8, 0.8, 0.78), 0.2, 0.9))
	var post := tm("washpost", "metal", Color(0.92, 0.92, 0.94), 1.0, 0.4, 0.3)
	var canopy := flat("washcanopy", Color(0.2, 0.62, 0.35), 0.4, 0.2)
	var stripe := flat("washstripe", Color(0.98, 0.85, 0.2), 0.4, 0.0, 0.4)
	var brush := [flat("brushB", Color(0.15, 0.4, 0.9), 0.9), flat("brushR", Color(0.9, 0.2, 0.25), 0.9)]
	for x in [-5.0, 5.0]:
		for z in [-3.5, 3.5]:
			m.swap_piece(g, r, Vector3(0.45, 4.2, 0.45), Vector3(x, 2.1, z), post, "post", Vector3.ZERO, 4.0, 3)
	for x in range(-5, 6, 2):
		for z in [-2.6, 0.0, 2.6]:
			m.swap_piece(g, r, Vector3(2.0, 0.45, 2.6), Vector3(x, 4.4, z), canopy, "canopy", Vector3.ZERO, 2.0, 4)
	for z in [-4.05, 4.05]:
		for x in range(-5, 6, 2):
			m.swap_piece(g, r, Vector3(2.0, 0.5, 0.1), Vector3(x, 4.4, z), stripe, "panel", Vector3.ZERO, 1.0, 2)
	for k in range(4):
		m.swap_piece(g, r, Vector3(0.75, 2.6, 0.75), Vector3(-2.2 if k < 2 else 2.2, 1.4, -1.0 if k % 2 == 0 else 1.0), brush[k % 2], "prop", Vector3.ZERO, 1.2, 4)
	for k in range(2):
		m.swap_piece(g, r, Vector3(4.6, 0.6, 0.6), Vector3(0, 3.6, -1.6 + k * 3.2), brush[(k + 1) % 2], "prop", Vector3.ZERO, 1.2, 4)

func car_lot(p: Vector3) -> void:
	var z0 = _zone(p, 0.0)
	var r: Node3D = z0[0]
	var g: Dictionary = z0[1]
	m.static_box(Vector3(20, 0.06, 13), p + Vector3(0, 0.03, 0), tm("lot", "concrete", Color(0.8, 0.8, 0.78), 0.2, 0.9))
	var models := ["switchblade", "fang", "hellfire", "comet", "phantom", "voidrunner"]
	var k := 0
	for z in [-2.5, 3.5]:
		for x in [-6.0, 0.0, 6.0]:
			parked_car(p + Vector3(x, 0, z), PI * 0.12 * (1 if k % 2 == 0 else -1), models[k])
			k += 1
	# poles with strings of pennants across the front
	var pole := tm("lotpole", "metal", Color(0.85, 0.86, 0.88), 1.0, 0.4, 0.4)
	var pen := [flat("penR", Color(0.9, 0.15, 0.12), 0.7), flat("penY", Color(0.98, 0.82, 0.15), 0.7), flat("penB", Color(0.15, 0.4, 0.9), 0.7), flat("penW", Color(0.95, 0.95, 0.95), 0.7)]
	for x in [-9.5, -3.2, 3.2, 9.5]:
		m.swap_piece(g, r, Vector3(0.14, 4.0, 0.14), Vector3(x, 2.0, -6.2), pole, "post", Vector3.ZERO, 1.5, 2)
	for i in range(30):
		var x := -9.3 + i * 0.64
		var sag := 3.7 - 0.35 * sin(fmod(x + 9.5, 6.33) / 6.33 * PI)
		m.swap_piece(g, r, Vector3(0.36, 0.42, 0.03), Vector3(x, sag, -6.2), pen[i % 4], "flag", Vector3.ZERO, 0.3, 1)
	# a little glass sales hut
	var glass := flat("hutglass", Color(0.35, 0.5, 0.6), 0.05, 0.3)
	var hut := Vector3(8.0, 0, -3.8)
	for x in range(3):
		m.swap_piece(g, r, Vector3(1.0, 2.3, 0.06), hut + Vector3(x - 1.0, 1.15, -1.1), glass, "glass", Vector3.ZERO, 0.6, 4)
		m.swap_piece(g, r, Vector3(1.0, 2.3, 0.06), hut + Vector3(x - 1.0, 1.15, 1.1), glass, "glass", Vector3.ZERO, 0.6, 4)
	for z in [-0.55, 0.55]:
		for sx in [-1.55, 1.55]:
			m.swap_piece(g, r, Vector3(0.06, 2.3, 1.1), hut + Vector3(sx, 1.15, z), glass, "glass", Vector3.ZERO, 0.6, 4)
	m.swap_piece(g, r, Vector3(3.4, 0.16, 2.6), hut + Vector3(0, 2.38, 0), pole, "metal", Vector3.ZERO, 2.0, 4)
	m.swap_piece(g, r, Vector3(1.6, 0.9, 0.7), hut + Vector3(0, 0.45, 0.2), tm("desk", "wood", Color(0.45, 0.3, 0.2), 1.2, 0.85), "wood", Vector3.ZERO, 1.0, 4)

func shelter2(p: Vector3, yaw: float) -> void:
	var z0 = _zone(p, yaw)
	var r: Node3D = z0[0]
	var g: Dictionary = z0[1]
	var glass := flat("shelterglass", Color(0.5, 0.65, 0.75), 0.05, 0.3)
	var post := tm("pole", "metal", Color(0.3, 0.32, 0.35), 2.0, 0.4, 0.7, false)
	var ad := flat("shelterad", Color(0.95, 0.55, 0.2), 0.4, 0.0, 1.5)
	for x in range(4):
		m.swap_piece(g, r, Vector3(1.0, 2.2, 0.06), Vector3(x - 1.5, 1.1, -0.65), glass, "glass", Vector3.ZERO, 0.6, 4)
	for sx in [-1, 1]:
		m.swap_piece(g, r, Vector3(0.06, 2.2, 1.3), Vector3(sx * 2.0, 1.1, 0), glass if sx < 0 else ad, "glass", Vector3.ZERO, 0.6, 4)
		m.swap_piece(g, r, Vector3(0.12, 2.4, 0.12), Vector3(sx * 2.05, 1.2, -0.7), post, "post", Vector3.ZERO, 1.5, 2)
	m.swap_piece(g, r, Vector3(4.3, 0.1, 1.6), Vector3(0, 2.32, 0), post, "metal", Vector3.ZERO, 1.6, 4)
	m.swap_piece(g, r, Vector3(2.6, 0.1, 0.45), Vector3(0, 0.5, -0.35), tm("benchwood", "wood", Color(0.62, 0.42, 0.24), 1.5, 0.8, 0.0, false), "wood", Vector3.ZERO, 0.8, 3)
