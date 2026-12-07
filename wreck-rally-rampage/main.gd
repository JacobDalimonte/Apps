extends Node3D
# Wreck Rally Rampage: a top-down 3D test block.
# One suburban street, breakable houses, a gas station, explosive props and a heavy armoured truck.

const CarScript = preload("res://car.gd")

const PIECE_LAYER := 2
const ACTIVE_CAP := 420          # most loose debris pieces simulated at once
const SETTLE_TIME := 7.0         # seconds before loose debris settles into rubble

var car: RigidBody3D
var cam: Camera3D
var sun: DirectionalLight3D
var env: Environment
var hud_label: Label
var hud_goal: Label
var hud_tip: Label
var mats := {}
var box_meshes := {}
var houses: Array = []           # each: {node, pieces, walls, roof, total, alive_walls, target, done, burning, beacon}
var active: Array = []           # loose pieces: [body, time]
var explosives: Array = []       # each: {node, hp, pos, r, power, kind, dead}
var fires: Array = []            # each: {node, t, pos}
var lamps: Array = []
var shake := 0.0
var cam_pos := Vector3.ZERO
var targets_done := 0
var targets_total := 0
var smashed := 0
var night := 0.0
var shot_mode := false
var shot_t := 0.0
var shots_taken := 0

func _ready() -> void:
	randomize()
	shot_mode = OS.get_environment("KD_SHOT") != ""
	_setup_env()
	_build_ground()
	_build_town()
	_spawn_car(Vector3(-22, 1.2, 2) if (shot_mode or OS.get_environment("KD_TEST") != "") else Vector3(0, 1.2, 14))
	_build_hud()
	cam = Camera3D.new()
	cam.fov = 42
	cam.far = 400
	add_child(cam)
	cam.current = true
	cam_pos = car.global_position
	_update_goal()

# ---------------------------------------------------------------- look
func _setup_env() -> void:
	var we := WorldEnvironment.new()
	env = Environment.new()
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = Color(0.32, 0.5, 0.78)
	sm.sky_horizon_color = Color(0.78, 0.82, 0.86)
	sm.ground_bottom_color = Color(0.2, 0.2, 0.22)
	sm.ground_horizon_color = Color(0.7, 0.72, 0.74)
	sky.sky_material = sm
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.9
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 1.05
	env.glow_enabled = true
	env.glow_intensity = 0.7
	env.glow_bloom = 0.08
	env.glow_hdr_threshold = 1.2
	env.ssao_enabled = true
	env.ssao_radius = 1.6
	env.ssao_intensity = 1.6
	env.fog_enabled = true
	env.fog_light_color = Color(0.6, 0.66, 0.74)
	env.fog_density = 0.0025
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.25
	env.adjustment_contrast = 1.05
	we.environment = env
	add_child(we)
	sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-52, -35, 0)
	sun.light_energy = 1.35
	sun.light_color = Color(1.0, 0.96, 0.88)
	sun.shadow_enabled = true
	sun.shadow_blur = 1.2
	sun.directional_shadow_max_distance = 90
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	add_child(sun)

func mat(key: String, col: Color, rough := 0.85, metal := 0.0, emit := 0.0) -> StandardMaterial3D:
	if mats.has(key):
		return mats[key]
	var m := StandardMaterial3D.new()
	m.albedo_color = col
	m.roughness = rough
	m.metallic = metal
	if emit > 0.0:
		m.emission_enabled = true
		m.emission = col
		m.emission_energy_multiplier = emit
	mats[key] = m
	return m

func bmesh(size: Vector3) -> BoxMesh:
	var k := "%.2f_%.2f_%.2f" % [size.x, size.y, size.z]
	if box_meshes.has(k):
		return box_meshes[k]
	var b := BoxMesh.new()
	b.size = size
	box_meshes[k] = b
	return b

func deco(parent: Node3D, size: Vector3, pos: Vector3, m: Material, rot := Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = bmesh(size)
	mi.material_override = m
	mi.position = pos
	mi.rotation = rot
	parent.add_child(mi)
	return mi

func solid(parent: Node3D, size: Vector3, pos: Vector3, m: Material) -> StaticBody3D:
	var sb := StaticBody3D.new()
	sb.position = pos
	var cs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = size
	cs.shape = bs
	sb.add_child(cs)
	deco(sb, size, Vector3.ZERO, m)
	parent.add_child(sb)
	return sb

# ---------------------------------------------------------------- ground and streets
func _build_ground() -> void:
	var g := Node3D.new()
	add_child(g)
	var grass := mat("grass", Color(0.24, 0.42, 0.16), 0.95)
	var road := mat("road", Color(0.11, 0.11, 0.12), 0.9)
	var walk := mat("walk", Color(0.5, 0.49, 0.46), 0.9)
	var line := mat("line", Color(0.95, 0.82, 0.25), 0.6)
	var white := mat("white", Color(0.92, 0.92, 0.9), 0.6)
	solid(g, Vector3(240, 1, 240), Vector3(0, -0.5, 0), grass)
	# low grassy berms keep you in town
	for s in [-1, 1]:
		solid(g, Vector3(240, 3, 4), Vector3(0, 1.0, s * 82), mat("berm", Color(0.28, 0.45, 0.2), 0.95))
		solid(g, Vector3(4, 3, 240), Vector3(s * 82, 1.0, 0), mat("berm", Color(0.28, 0.45, 0.2), 0.95))
	# main street along X, cross street along Z
	deco(g, Vector3(240, 0.04, 12), Vector3(0, 0.02, 0), road)
	deco(g, Vector3(12, 0.041, 240), Vector3(0, 0.02, 0), road)
	for s in [-1, 1]:
		deco(g, Vector3(240, 0.12, 2.4), Vector3(0, 0.06, s * 7.2), walk)
		deco(g, Vector3(2.4, 0.121, 240), Vector3(s * 7.2, 0.06, 0), walk)
	for i in range(-28, 29):
		if abs(i) < 2:
			continue
		deco(g, Vector3(2.2, 0.05, 0.18), Vector3(i * 4.2, 0.045, 0), line)
		deco(g, Vector3(0.18, 0.051, 2.2), Vector3(0, 0.045, i * 4.2), line)
	# crosswalk stripes
	for k in range(-4, 5):
		deco(g, Vector3(0.6, 0.052, 3.0), Vector3(k * 1.2, 0.047, 9.8), white)
		deco(g, Vector3(0.6, 0.052, 3.0), Vector3(k * 1.2, 0.047, -9.8), white)

# ---------------------------------------------------------------- town layout
func _build_town() -> void:
	var palettes := [
		[Color(0.86, 0.80, 0.66), Color(0.45, 0.2, 0.16)],
		[Color(0.62, 0.74, 0.84), Color(0.25, 0.27, 0.3)],
		[Color(0.92, 0.9, 0.86), Color(0.36, 0.22, 0.14)],
		[Color(0.78, 0.55, 0.42), Color(0.3, 0.3, 0.32)],
		[Color(0.7, 0.78, 0.62), Color(0.42, 0.18, 0.15)],
		[Color(0.88, 0.76, 0.48), Color(0.26, 0.28, 0.3)],
	]
	# houses along the main street, both sides, both directions from the crossing
	var spots := [
		[Vector3(-22, 0, -18), PI], [Vector3(-38, 0, -18), PI], [Vector3(-54, 0, -18), PI],
		[Vector3(22, 0, -18), PI], [Vector3(38, 0, -18), PI],
		[Vector3(-22, 0, 18), 0.0], [Vector3(-38, 0, 18), 0.0], [Vector3(22, 0, 18), 0.0],
		[Vector3(54, 0, -18), PI], [Vector3(-54, 0, 18), 0.0],
	]
	var i := 0
	for s in spots:
		var p: Array = palettes[i % palettes.size()]
		var w := 9 if i % 3 else 11
		var d = 7 + (i % 2)
		_build_house(s[0], s[1], w, d, 2 if i % 4 == 1 else 1, p[0], p[1], i % 2 == 0)
		_build_yard(s[0], s[1], w, d, i)
		i += 1
	_build_shop(Vector3(40, 0, 20), 0.0)
	_build_gas_station(Vector3(-24, 0, 36))
	# parked cars along the curb
	for x in [-46, -30, 30, 46, -62]:
		_parked_car(Vector3(x, 0, -4.4), 0.0)
	for x in [-14, 16, 60]:
		_parked_car(Vector3(x, 0, 4.4), PI)
	# trees and street lamps
	for x in range(-66, 70, 12):
		if abs(x) < 12:
			continue
		_tree(Vector3(x + 3, 0, -9.6))
		_tree(Vector3(x - 3, 0, 9.6))
		_lamp(Vector3(x, 0, -8.6 if (x / 12) % 2 == 0 else 8.6))
	for z in range(-60, 64, 14):
		if abs(z) < 14:
			continue
		_tree(Vector3(-9.6, 0, z))
		_tree(Vector3(9.6, 0, z + 5))

func _new_house(root: Node3D, target: bool) -> Dictionary:
	var h := {"node": root, "pieces": [], "walls": 0, "alive_walls": 0, "roof": [], "total": 0, "target": target, "done": false, "burning": -1.0, "beacon": null, "collapsed": false}
	houses.append(h)
	return h

func _piece(h: Dictionary, parent: Node3D, size: Vector3, pos: Vector3, m: Material, kind: String, rot := Vector3.ZERO, hp := 3.0) -> RigidBody3D:
	var rb := RigidBody3D.new()
	rb.freeze = true
	rb.freeze_mode = RigidBody3D.FREEZE_MODE_STATIC
	rb.collision_layer = 1 | PIECE_LAYER
	rb.collision_mask = 1 | PIECE_LAYER
	rb.mass = max(8.0, size.x * size.y * size.z * 600.0)
	rb.position = pos
	rb.rotation = rot
	var cs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = size
	cs.shape = bs
	rb.add_child(cs)
	var mi := MeshInstance3D.new()
	mi.mesh = bmesh(size)
	mi.material_override = m
	rb.add_child(mi)
	rb.set_meta("house", h)
	rb.set_meta("kind", kind)
	rb.set_meta("hp", hp)
	rb.set_meta("col", (m as StandardMaterial3D).albedo_color)
	rb.add_to_group("piece")
	parent.add_child(rb)
	h.pieces.append(rb)
	h.total += 1
	if kind == "wall":
		h.walls += 1
		h.alive_walls += 1
	elif kind == "roof":
		h.roof.append(rb)
	return rb

func _build_house(origin: Vector3, yaw: float, w: int, d: int, floors: int, siding: Color, roof_col: Color, target: bool) -> void:
	var root := Node3D.new()
	root.position = origin
	root.rotation.y = yaw
	add_child(root)
	var h := _new_house(root, target)
	var sid := mat("sid_%s" % siding.to_html(), siding, 0.8)
	var trim := mat("trim", Color(0.95, 0.95, 0.93), 0.6)
	var glass := mat("glass", Color(0.32, 0.45, 0.58), 0.15, 0.3)
	var door := mat("door_%s" % roof_col.to_html(), roof_col.darkened(0.1), 0.6)
	var rf := mat("roof_%s" % roof_col.to_html(), roof_col, 0.75)
	var found := mat("found", Color(0.5, 0.49, 0.47), 0.9)
	deco(root, Vector3(w + 0.4, 0.3, d + 0.4), Vector3(0, 0.15, 0), found)
	var ph := 1.25            # panel height
	var t = 0.28             # wall thickness
	var hgt := floors * 2
	# front (facing the street, -Z in local space) and back walls
	for side in [-1, 1]:
		for x in range(w):
			for y in range(hgt):
				var px := -w / 2.0 + x + 0.5
				var py := 0.3 + y * ph + ph / 2.0
				var win = (y % 2 == 1) and (x % 3 == 1) and x != w / 2
				var is_door = side == -1 and y == 0 and x == w / 2
				var m: Material = sid
				if win:
					m = glass
				elif is_door:
					m = door
				_piece(h, root, Vector3(1.0, ph, t), Vector3(px, py, side * d / 2.0), m, "wall", Vector3.ZERO, 2.0 if win else 3.0)
		# trim band along the top of each wall
		deco(root, Vector3(w + 0.1, 0.12, t + 0.06), Vector3(0, 0.3 + hgt * ph, side * d / 2.0), trim)
	# side walls
	for side in [-1, 1]:
		for z in range(1, d - 0 - 1 + 1):
			if z >= d:
				continue
			for y in range(hgt):
				var pz := -d / 2.0 + z
				var py := 0.3 + y * ph + ph / 2.0
				var win = (y % 2 == 1) and (z % 3 == 2)
				_piece(h, root, Vector3(t, ph, 1.0), Vector3(side * (w / 2.0 - t / 2.0), py, pz), glass if win else sid, "wall", Vector3.ZERO, 2.0 if win else 3.0)
	# pitched roof from slabs
	var top := 0.3 + hgt * ph
	var rise := 2.0
	var half := d / 2.0 + 0.5
	var slope := atan2(rise, half)
	var slab_len := sqrt(rise * rise + half * half) / 2.0
	for side in [-1, 1]:
		for x in range(w + 1):
			for k in range(2):
				var along := (k + 0.5) * slab_len
				var cz = side * (half - cos(slope) * along)
				var cy := top + sin(slope) * along + 0.1
				_piece(h, root, Vector3(1.0, 0.18, slab_len + 0.02), Vector3(-w / 2.0 + x, cy, cz), rf, "roof", Vector3(side * slope, 0, 0), 2.0)
	# chimney
	_piece(h, root, Vector3(0.7, 1.6, 0.7), Vector3(w / 2.0 - 1.5, top + 1.6, 1.0), mat("brick", Color(0.55, 0.25, 0.2), 0.9), "roof", Vector3.ZERO, 4.0)
	if target:
		targets_total += 1
		var b := MeshInstance3D.new()
		var cyl := CylinderMesh.new()
		cyl.top_radius = 0.0
		cyl.bottom_radius = 0.7
		cyl.height = 1.2
		b.mesh = cyl
		b.material_override = mat("beacon", Color(1.0, 0.35, 0.15), 0.4, 0.0, 3.0)
		b.position = origin + Vector3(0, top + rise + 3.2, 0)
		b.rotation_degrees.x = 180
		add_child(b)
		h.beacon = b

func _build_yard(origin: Vector3, yaw: float, w: int, d: int, i: int) -> void:
	var root := Node3D.new()
	root.position = origin
	root.rotation.y = yaw
	add_child(root)
	var h := _new_house(root, false)
	var fence := mat("fence", Color(0.9, 0.88, 0.82), 0.7)
	# picket fence around the back and sides of the lot
	var fw := w + 5
	for x in range(-fw / 2, fw / 2 + 1):
		_piece(h, root, Vector3(0.9, 0.9, 0.1), Vector3(x, 0.45, d / 2.0 + 3.0), fence, "fence", Vector3.ZERO, 1.0)
	for z in range(-int(d / 2.0) + 1, int(d / 2.0) + 3):
		for side in [-1, 1]:
			_piece(h, root, Vector3(0.1, 0.9, 0.9), Vector3(side * (fw / 2.0 + 0.5), 0.45, z), fence, "fence", Vector3.ZERO, 1.0)
	# mailbox at the curb
	_piece(h, root, Vector3(0.35, 0.3, 0.5), Vector3(-w / 2.0 + 1, 1.0, -d / 2.0 - 5.2), mat("mail", Color(0.2, 0.25, 0.6), 0.5), "fence", Vector3.ZERO, 1.0)
	_piece(h, root, Vector3(0.08, 0.9, 0.08), Vector3(-w / 2.0 + 1, 0.45, -d / 2.0 - 5.2), fence, "fence", Vector3.ZERO, 1.0)
	# propane tank behind every other house
	if i % 2 == 0:
		_propane(origin + Vector3(w / 2.0 + 1.5, 0, 0).rotated(Vector3.UP, yaw))
	# a shed in some back yards
	if i % 3 == 0:
		var sh := Node3D.new()
		sh.position = origin + Vector3(-w / 2.0 + 1.5, 0, d / 2.0 + 1.5).rotated(Vector3.UP, yaw)
		sh.rotation.y = yaw
		add_child(sh)
		var hs := _new_house(sh, false)
		var wood := mat("shed", Color(0.55, 0.38, 0.24), 0.9)
		for x in range(3):
			for side in [-1, 1]:
				_piece(hs, sh, Vector3(1.0, 1.1, 0.15), Vector3(x - 1, 0.55, side * 1.0), wood, "wall")
		for z in [-0.5, 0.5]:
			for side in [-1, 1]:
				_piece(hs, sh, Vector3(0.15, 1.1, 1.0), Vector3(side * 1.5, 0.55, z), wood, "wall")
		for x in range(3):
			_piece(hs, sh, Vector3(1.0, 0.12, 2.4), Vector3(x - 1, 1.2, 0), mat("shedroof", Color(0.3, 0.3, 0.32), 0.8), "roof")

func _build_shop(origin: Vector3, yaw: float) -> void:
	var root := Node3D.new()
	root.position = origin
	root.rotation.y = yaw
	add_child(root)
	var h := _new_house(root, true)
	targets_total += 1
	var brick := mat("shopbrick", Color(0.62, 0.3, 0.22), 0.9)
	var glass := mat("glass", Color(0.32, 0.45, 0.58), 0.15, 0.3)
	var w := 14
	var d = 10
	for side in [-1, 1]:
		for x in range(w):
			for y in range(3):
				var win = side == -1 and y < 2 and x > 1 and x < w - 2
				_piece(h, root, Vector3(1.0, 1.3, 0.35), Vector3(-w / 2.0 + x + 0.5, 0.65 + y * 1.3, side * d / 2.0), glass if win else brick, "wall", Vector3.ZERO, 2.0 if win else 5.0)
	for side in [-1, 1]:
		for z in range(1, d):
			for y in range(3):
				_piece(h, root, Vector3(0.35, 1.3, 1.0), Vector3(side * (w / 2.0 - 0.17), 0.65 + y * 1.3, -d / 2.0 + z), brick, "wall", Vector3.ZERO, 5.0)
	for x in range(w / 2):
		for z in range(d / 2):
			_piece(h, root, Vector3(2.0, 0.25, 2.0), Vector3(-w / 2.0 + x * 2 + 1, 4.05, -d / 2.0 + z * 2 + 1), mat("flatroof", Color(0.35, 0.35, 0.37), 0.9), "roof", Vector3.ZERO, 3.0)
	# awning and sign
	deco(root, Vector3(w - 2, 0.15, 1.6), Vector3(0, 2.9, -d / 2.0 - 0.8), mat("awning", Color(0.85, 0.2, 0.18), 0.6))
	deco(root, Vector3(6, 1.0, 0.2), Vector3(0, 4.6, -d / 2.0), mat("sign", Color(1.0, 0.85, 0.3), 0.4, 0.0, 1.5))
	var b := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.0
	cyl.bottom_radius = 0.7
	cyl.height = 1.2
	b.mesh = cyl
	b.material_override = mat("beacon", Color(1.0, 0.35, 0.15), 0.4, 0.0, 3.0)
	b.position = origin + Vector3(0, 7.5, 0)
	b.rotation_degrees.x = 180
	add_child(b)
	h.beacon = b

func _build_gas_station(origin: Vector3) -> void:
	var root := Node3D.new()
	root.position = origin
	add_child(root)
	deco(root, Vector3(22, 0.06, 16), Vector3(0, 0.03, 0), mat("conc", Color(0.55, 0.55, 0.54), 0.9))
	# canopy on four posts, breakable
	var h := _new_house(root, true)
	targets_total += 1
	var post := mat("post", Color(0.9, 0.9, 0.92), 0.5, 0.2)
	for x in [-6, 6]:
		for z in [-3, 3]:
			_piece(h, root, Vector3(0.5, 4.2, 0.5), Vector3(x, 2.1, z), post, "wall", Vector3.ZERO, 6.0)
	for x in range(-7, 8, 2):
		for z in [-3, 0, 3]:
			_piece(h, root, Vector3(2.0, 0.5, 3.0), Vector3(x, 4.45, z), mat("canopy", Color(0.12, 0.5, 0.78), 0.5), "roof", Vector3.ZERO, 3.0)
	deco(root, Vector3(15.0, 0.06, 8.6), Vector3(0, 4.17, 0), mat("canlight", Color(1.0, 0.98, 0.9), 0.4, 0.0, 1.6))
	# pumps: each one explodes
	for x in [-3.5, 3.5]:
		for z in [-1.5, 1.5]:
			_explosive(origin + Vector3(x, 0, z), "pump")
	# big fuel tank behind the station
	_explosive(origin + Vector3(0, 0, 9.5), "tank")
	var b := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.0
	cyl.bottom_radius = 0.7
	cyl.height = 1.2
	b.mesh = cyl
	b.material_override = mat("beacon", Color(1.0, 0.35, 0.15), 0.4, 0.0, 3.0)
	b.position = origin + Vector3(0, 8.0, 0)
	b.rotation_degrees.x = 180
	add_child(b)
	h.beacon = b

# ---------------------------------------------------------------- props
func _tree(p: Vector3) -> void:
	var t = StaticBody3D.new()
	t.position = p
	add_child(t)
	var cs := CollisionShape3D.new()
	var sh := CylinderShape3D.new()
	sh.radius = 0.3
	sh.height = 3.0
	cs.shape = sh
	cs.position.y = 1.5
	t.add_child(cs)
	var trunk := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.18
	cm.bottom_radius = 0.26
	cm.height = 2.4
	trunk.mesh = cm
	trunk.position.y = 1.2
	trunk.material_override = mat("bark", Color(0.36, 0.25, 0.16), 0.95)
	t.add_child(trunk)
	for k in range(3):
		var leaf := MeshInstance3D.new()
		var sm := SphereMesh.new()
		var r := randf_range(1.2, 1.7)
		sm.radius = r
		sm.height = r * 1.8
		leaf.mesh = sm
		leaf.position = Vector3(randf_range(-0.5, 0.5), 2.8 + k * 0.6, randf_range(-0.5, 0.5))
		leaf.material_override = mat("leaf%d" % (k % 2), Color(0.22, 0.45, 0.18) if k % 2 == 0 else Color(0.28, 0.52, 0.2), 0.9)
		t.add_child(leaf)

func _lamp(p: Vector3) -> void:
	var n := Node3D.new()
	n.position = p
	add_child(n)
	var pole := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.08
	cm.bottom_radius = 0.1
	cm.height = 5.5
	pole.mesh = cm
	pole.position.y = 2.75
	pole.material_override = mat("pole", Color(0.25, 0.27, 0.3), 0.5, 0.6)
	n.add_child(pole)
	var head := deco(n, Vector3(0.7, 0.18, 0.35), Vector3(0, 5.5, 0), mat("lamphead", Color(1.0, 0.86, 0.55), 0.4, 0.0, 0.0))
	var l := OmniLight3D.new()
	l.position.y = 5.1
	l.omni_range = 14
	l.light_color = Color(1.0, 0.8, 0.5)
	l.light_energy = 0.0
	n.add_child(l)
	lamps.append([l, head])

func _propane(p: Vector3) -> void:
	_explosive(p, "propane")

func _explosive(p: Vector3, kind: String) -> void:
	var rb := RigidBody3D.new()
	rb.freeze = true
	rb.freeze_mode = RigidBody3D.FREEZE_MODE_STATIC
	rb.position = p
	add_child(rb)
	var size := Vector3(0.9, 1.6, 0.9)
	var col := Color(0.95, 0.95, 0.95)
	var hp := 6.0
	var power := 1.0
	if kind == "pump":
		size = Vector3(0.9, 1.8, 0.6)
		col = Color(0.85, 0.15, 0.15)
		hp = 5.0
	elif kind == "tank":
		size = Vector3(6.0, 2.4, 2.4)
		col = Color(0.9, 0.9, 0.88)
		hp = 14.0
		power = 2.2
	var cs := CollisionShape3D.new()
	if kind == "pump":
		var bs := BoxShape3D.new()
		bs.size = size
		cs.shape = bs
	else:
		var cy := CylinderShape3D.new()
		cy.radius = size.z / 2.0
		cy.height = size.x if kind == "tank" else size.y
		cs.shape = cy
		if kind == "tank":
			cs.rotation_degrees.z = 90
	cs.position.y = size.y / 2.0
	rb.add_child(cs)
	var mi := MeshInstance3D.new()
	if kind == "pump":
		mi.mesh = bmesh(size)
	else:
		var cm := CapsuleMesh.new()
		cm.radius = size.z / 2.0
		cm.height = size.x if kind == "tank" else size.y
		mi.mesh = cm
		if kind == "tank":
			mi.rotation_degrees.z = 90
	mi.position.y = size.y / 2.0
	mi.material_override = mat("exp_" + kind, col, 0.45, 0.3)
	rb.add_child(mi)
	if kind != "pump":
		var stripe := MeshInstance3D.new()
		stripe.mesh = bmesh(Vector3(0.25, size.z * 1.02, size.z * 1.02) if kind == "tank" else Vector3(size.x * 1.02, 0.18, size.z * 1.02))
		stripe.material_override = mat("hazard", Color(1.0, 0.55, 0.1), 0.5)
		stripe.position.y = size.y / 2.0
		rb.add_child(stripe)
	rb.add_to_group("explosive")
	var e := {"node": rb, "hp": hp, "pos": p + Vector3(0, size.y / 2.0, 0), "r": 4.5 * power, "power": power, "kind": kind, "dead": false}
	rb.set_meta("exp", e)
	explosives.append(e)

func _parked_car(p: Vector3, yaw: float) -> void:
	var rb := RigidBody3D.new()
	rb.position = p + Vector3(0, 0.7, 0)
	rb.rotation.y = yaw
	rb.mass = 900
	rb.collision_layer = 1 | PIECE_LAYER
	rb.collision_mask = 1 | PIECE_LAYER
	add_child(rb)
	var cs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = Vector3(1.9, 1.2, 4.2)
	cs.shape = bs
	rb.add_child(cs)
	var cols := [Color(0.75, 0.12, 0.12), Color(0.15, 0.3, 0.6), Color(0.85, 0.85, 0.82), Color(0.2, 0.2, 0.22), Color(0.9, 0.7, 0.2)]
	var col: Color = cols[randi() % cols.size()]
	var body := mat("pcar_%s" % col.to_html(), col, 0.35, 0.4)
	deco(rb, Vector3(1.9, 0.7, 4.2), Vector3(0, -0.15, 0), body)
	deco(rb, Vector3(1.7, 0.55, 2.2), Vector3(0, 0.45, 0.2), mat("glass", Color(0.32, 0.45, 0.58), 0.15, 0.3))
	deco(rb, Vector3(1.72, 0.08, 2.0), Vector3(0, 0.74, 0.2), body)
	for x in [-0.85, 0.85]:
		for z in [-1.35, 1.35]:
			var wmi := MeshInstance3D.new()
			var cm := CylinderMesh.new()
			cm.top_radius = 0.38
			cm.bottom_radius = 0.38
			cm.height = 0.3
			wmi.mesh = cm
			wmi.rotation_degrees.z = 90
			wmi.position = Vector3(x, -0.38, z)
			wmi.material_override = mat("tire", Color(0.08, 0.08, 0.08), 0.9)
			rb.add_child(wmi)
	rb.add_to_group("explosive")
	var e := {"node": rb, "hp": 8.0, "pos": rb.position, "r": 4.0, "power": 0.8, "kind": "car", "dead": false}
	rb.set_meta("exp", e)
	explosives.append(e)

# ---------------------------------------------------------------- player
func _spawn_car(p: Vector3) -> void:
	car = RigidBody3D.new()
	car.set_script(CarScript)
	car.position = p
	car.main = self
	add_child(car)

# ---------------------------------------------------------------- destruction
func damage_piece(rb: RigidBody3D, amount: float, impulse: Vector3, at: Vector3) -> void:
	if not is_instance_valid(rb):
		return
	if not rb.freeze:
		rb.apply_impulse(impulse * 0.3, at - rb.global_position)
		return
	var hp: float = rb.get_meta("hp") - amount
	rb.set_meta("hp", hp)
	if hp <= 0.0:
		release(rb, impulse, at)

func release(rb: RigidBody3D, impulse: Vector3, at: Vector3) -> void:
	if not rb.freeze:
		return
	rb.freeze = false
	rb.sleeping = false
	rb.apply_impulse(impulse, at - rb.global_position)
	rb.angular_velocity = Vector3(randf_range(-3, 3), randf_range(-3, 3), randf_range(-3, 3))
	active.append([rb, 0.0])
	smashed += 1
	if randf() < 0.35:
		_dust(rb.global_position, rb.get_meta("col"))
	var h: Dictionary = rb.get_meta("house")
	if rb.get_meta("kind") == "wall":
		h.alive_walls -= 1
		_check_house(h)
	if active.size() > ACTIVE_CAP:
		_settle(active.pop_front()[0])

func break_at(p: Vector3, radius: float, push: Vector3, dmg: float) -> int:
	var before := smashed
	var q := PhysicsShapeQueryParameters3D.new()
	var sph := SphereShape3D.new()
	sph.radius = radius
	q.shape = sph
	q.transform = Transform3D(Basis(), p)
	q.collision_mask = PIECE_LAYER
	var hits := get_world_3d().direct_space_state.intersect_shape(q, 96)
	for hit in hits:
		var c = hit.collider
		if c is RigidBody3D and c.is_in_group("piece"):
			var off: Vector3 = c.global_position - p
			var fall = 1.0 - clamp(off.length() / max(radius, 0.01), 0.0, 1.0)
			damage_piece(c, dmg * (0.4 + fall), (push + off.normalized() * push.length() * 0.5) * c.mass * (0.4 + fall), p)
		elif c is RigidBody3D and c.is_in_group("explosive"):
			hit_explosive(c, dmg)
	return smashed - before

func _check_house(h: Dictionary) -> void:
	if h.walls == 0:
		return
	var left := float(h.alive_walls) / float(h.walls)
	if not h.collapsed and left < 0.6:
		h.collapsed = true
		_collapse(h)
	if h.target and not h.done and left < 0.4:
		h.done = true
		targets_done += 1
		if h.beacon:
			h.beacon.queue_free()
			h.beacon = null
		_update_goal()

func _collapse(h: Dictionary) -> void:
	# without enough walls the roof comes down, and upper walls go with it
	for rb in h.pieces:
		if is_instance_valid(rb) and rb.freeze:
			var k: String = rb.get_meta("kind")
			if k == "roof" or (k == "wall" and rb.position.y > 1.7 and randf() < 0.75):
				release(rb, Vector3(randf_range(-1, 1), -0.5, randf_range(-1, 1)) * rb.mass * 0.8, rb.global_position)
	shake = max(shake, 0.6)

func _settle(rb: RigidBody3D) -> void:
	if is_instance_valid(rb) and not rb.freeze:
		rb.freeze = true

func hit_explosive(rb: RigidBody3D, dmg: float) -> void:
	if not rb.has_meta("exp"):
		return
	var e: Dictionary = rb.get_meta("exp")
	if e.dead:
		return
	e.hp -= dmg
	if e.hp <= 0.0:
		e.dead = true
		var delay := randf_range(0.08, 0.3)
		get_tree().create_timer(delay).timeout.connect(_explode.bind(e))

func _explode(e: Dictionary) -> void:
	var rb: RigidBody3D = e.node
	if not is_instance_valid(rb):
		return
	var p: Vector3 = rb.global_position + Vector3(0, 0.8, 0)
	var r: float = e.r
	_boom_fx(p, e.power)
	break_at(p, r, Vector3(0, 3.2, 0) * e.power, 6.0 * e.power)
	# push everything loose nearby and set off neighbours
	for other in explosives:
		if other.dead or other == e or not is_instance_valid(other.node):
			continue
		if other.node.global_position.distance_to(p) < r * 1.4:
			hit_explosive(other.node, 100.0)
	for a in active:
		var b: RigidBody3D = a[0]
		if is_instance_valid(b):
			var off := b.global_position - p
			if off.length() < r * 1.6:
				b.apply_central_impulse((off.normalized() + Vector3.UP * 0.6) * b.mass * 4.5 * e.power * (1.0 - off.length() / (r * 1.6)))
	if is_instance_valid(car):
		var off := car.global_position - p
		if off.length() < r * 1.5:
			car.apply_central_impulse((off.normalized() + Vector3.UP * 0.3) * car.mass * 5.0 * e.power * (1.0 - off.length() / (r * 1.5)))
	# fire keeps burning where it went up, and sets the nearest house alight
	_fire(p, 10.0 + 6.0 * e.power, e.power)
	for h in houses:
		if h.burning < 0.0 and h.node.global_position.distance_to(p) < r + 8.0 and h.walls > 30:
			h.burning = 0.0
	if e.kind == "car":
		rb.freeze = false
		rb.apply_central_impulse(Vector3(randf_range(-2, 2), 9, randf_range(-2, 2)) * rb.mass)
		rb.angular_velocity = Vector3(randf_range(-4, 4), randf_range(-2, 2), randf_range(-4, 4))
		for c in rb.get_children():
			if c is MeshInstance3D:
				c.material_override = mat("burnt", Color(0.09, 0.08, 0.08), 0.95)
	else:
		rb.queue_free()
	shake = max(shake, 1.2 * e.power)

# ---------------------------------------------------------------- effects
func _quad_mat(key: String, col: Color, additive: bool) -> StandardMaterial3D:
	if mats.has(key):
		return mats[key]
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD if additive else BaseMaterial3D.BLEND_MODE_MIX
	m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
	m.vertex_color_use_as_albedo = true
	m.albedo_color = col
	m.albedo_texture = _soft_tex()
	mats[key] = m
	return m

var _soft: Texture2D
func _soft_tex() -> Texture2D:
	if _soft:
		return _soft
	var img := Image.create(64, 64, false, Image.FORMAT_RGBA8)
	for y in range(64):
		for x in range(64):
			var d = Vector2(x - 31.5, y - 31.5).length() / 32.0
			var a: float = clamp(1.0 - d, 0.0, 1.0)
			img.set_pixel(x, y, Color(1, 1, 1, a * a))
	_soft = ImageTexture.create_from_image(img)
	return _soft

func _particles(p: Vector3, amount: int, life: float, mat_: Material, size: float, vel: float, grav: float, spread: float, col_ramp: Gradient, one_shot := true, scale_end := 1.6) -> GPUParticles3D:
	var gp := GPUParticles3D.new()
	gp.amount = amount
	gp.lifetime = life
	gp.one_shot = one_shot
	gp.explosiveness = 0.9 if one_shot else 0.0
	gp.position = p
	var pm := ParticleProcessMaterial.new()
	pm.direction = Vector3.UP
	pm.spread = spread
	pm.initial_velocity_min = vel * 0.4
	pm.initial_velocity_max = vel
	pm.gravity = Vector3(0, grav, 0)
	pm.damping_min = 1.0
	pm.damping_max = 3.0
	pm.scale_min = 0.6
	pm.scale_max = 1.2
	var sc := Curve.new()
	sc.add_point(Vector2(0, 0.5))
	sc.add_point(Vector2(1, scale_end))
	var sct := CurveTexture.new()
	sct.curve = sc
	pm.scale_curve = sct
	var gt := GradientTexture1D.new()
	gt.gradient = col_ramp
	pm.color_ramp = gt
	gp.process_material = pm
	var q := QuadMesh.new()
	q.size = Vector2(size, size)
	q.material = mat_
	gp.draw_pass_1 = q
	add_child(gp)
	gp.emitting = true
	if one_shot:
		get_tree().create_timer(life + 0.5).timeout.connect(gp.queue_free)
	return gp

func _grad(cols: Array) -> Gradient:
	var g := Gradient.new()
	var offs := PackedFloat32Array()
	var cs := PackedColorArray()
	for i in range(cols.size()):
		offs.append(float(i) / max(1, cols.size() - 1))
		cs.append(cols[i])
	g.offsets = offs
	g.colors = cs
	return g

func _dust(p: Vector3, col: Color) -> void:
	var c := col.lerp(Color(0.6, 0.58, 0.55), 0.5)
	_particles(p, 6, 1.6, _quad_mat("dust", Color(1, 1, 1), false), 1.4, 2.0, -0.3, 60, _grad([Color(c.r, c.g, c.b, 0.55), Color(c.r, c.g, c.b, 0.0)]))

func _boom_fx(p: Vector3, power: float) -> void:
	_particles(p, 40, 0.9, _quad_mat("fire", Color(1, 1, 1), true), 2.6 * power, 9.0 * power, 2.0, 180, _grad([Color(1, 0.95, 0.7, 1), Color(1, 0.55, 0.15, 0.9), Color(0.6, 0.15, 0.05, 0.0)]))
	_particles(p, 30, 3.0, _quad_mat("smoke", Color(1, 1, 1), false), 3.2 * power, 4.0 * power, 1.2, 120, _grad([Color(0.2, 0.18, 0.16, 0.8), Color(0.3, 0.3, 0.3, 0.0)]), true, 2.6)
	_particles(p, 60, 1.2, _quad_mat("spark", Color(1, 1, 1), true), 0.25, 18.0 * power, -14.0, 180, _grad([Color(1, 0.9, 0.5, 1), Color(1, 0.4, 0.1, 0.0)]), true, 0.6)
	var l := OmniLight3D.new()
	l.position = p + Vector3(0, 1.5, 0)
	l.light_color = Color(1.0, 0.6, 0.25)
	l.light_energy = 12.0 * power
	l.omni_range = 18.0 * power
	add_child(l)
	var tw := create_tween()
	tw.tween_property(l, "light_energy", 0.0, 0.7)
	tw.tween_callback(l.queue_free)

func _fire(p: Vector3, t: float, power: float) -> void:
	var f := _particles(p, 24, 1.1, _quad_mat("fire", Color(1, 1, 1), true), 1.8 * power, 2.5, 3.0, 25, _grad([Color(1, 0.9, 0.6, 0.9), Color(1, 0.45, 0.1, 0.7), Color(0.4, 0.1, 0.05, 0.0)]), false)
	var s := _particles(p + Vector3(0, 1.5, 0), 14, 3.5, _quad_mat("smoke", Color(1, 1, 1), false), 2.4, 2.0, 1.5, 20, _grad([Color(0.15, 0.14, 0.13, 0.6), Color(0.3, 0.3, 0.3, 0.0)]), false, 3.0)
	var l := OmniLight3D.new()
	l.position = p + Vector3(0, 1.2, 0)
	l.light_color = Color(1.0, 0.55, 0.2)
	l.light_energy = 3.0
	l.omni_range = 9.0
	add_child(l)
	fires.append({"nodes": [f, s, l], "t": t, "l": l})

func muzzle(p: Vector3, dir: Vector3) -> void:
	var l := OmniLight3D.new()
	l.position = p + dir * 0.6
	l.light_color = Color(1.0, 0.8, 0.4)
	l.light_energy = 4.0
	l.omni_range = 6.0
	add_child(l)
	get_tree().create_timer(0.05).timeout.connect(l.queue_free)

func tracer(a: Vector3, b: Vector3) -> void:
	var mi := MeshInstance3D.new()
	var len := a.distance_to(b)
	mi.mesh = bmesh(Vector3(0.07, 0.07, 1.0))
	mi.material_override = mat("tracer", Color(1.0, 0.8, 0.35), 0.3, 0.0, 6.0)
	add_child(mi)
	mi.global_position = (a + b) / 2.0
	mi.look_at(b, Vector3.UP)
	mi.scale = Vector3(1, 1, len)
	var tw := create_tween()
	tw.tween_property(mi, "scale", Vector3(0.2, 0.2, len), 0.06)
	tw.tween_callback(mi.queue_free)

func impact(p: Vector3) -> void:
	_particles(p, 8, 0.4, _quad_mat("spark", Color(1, 1, 1), true), 0.18, 7.0, -12.0, 120, _grad([Color(1, 0.9, 0.5, 1), Color(1, 0.4, 0.1, 0.0)]), true, 0.6)

# ---------------------------------------------------------------- hud
func _build_hud() -> void:
	var cl := CanvasLayer.new()
	add_child(cl)
	var panel := PanelContainer.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.05, 0.06, 0.08, 0.72)
	sb.set_corner_radius_all(8)
	sb.content_margin_left = 16
	sb.content_margin_right = 16
	sb.content_margin_top = 10
	sb.content_margin_bottom = 10
	panel.add_theme_stylebox_override("panel", sb)
	panel.position = Vector2(20, 18)
	cl.add_child(panel)
	var vb := VBoxContainer.new()
	panel.add_child(vb)
	hud_goal = Label.new()
	hud_goal.add_theme_font_size_override("font_size", 26)
	hud_goal.add_theme_color_override("font_color", Color(1.0, 0.62, 0.25))
	vb.add_child(hud_goal)
	hud_label = Label.new()
	hud_label.add_theme_font_size_override("font_size", 18)
	vb.add_child(hud_label)
	hud_tip = Label.new()
	hud_tip.add_theme_font_size_override("font_size", 15)
	hud_tip.add_theme_color_override("font_color", Color(0.75, 0.8, 0.85))
	hud_tip.text = "Drive: WASD, or triggers and left stick   Aim: mouse or right stick   Fire: left click or RB   Handbrake: Space or A   Reset: R or Y"
	hud_tip.position = Vector2(20, 0)
	hud_tip.anchor_top = 1.0
	hud_tip.anchor_bottom = 1.0
	hud_tip.offset_top = -36
	cl.add_child(hud_tip)

func _update_goal() -> void:
	if hud_goal:
		hud_goal.text = "Flatten The Marked Buildings  %d / %d" % [targets_done, targets_total] if targets_done < targets_total else "Street Flattened!  Press R To Keep Going"

# ---------------------------------------------------------------- loop
func _physics_process(delta: float) -> void:
	for a in active:
		a[1] += delta
	var keep: Array = []
	for a in active:
		var b: RigidBody3D = a[0]
		if not is_instance_valid(b):
			continue
		if a[1] > SETTLE_TIME and (b.sleeping or b.linear_velocity.length() < 0.6):
			_settle(b)
		elif b.global_position.y < -20:
			b.queue_free()
		else:
			keep.append(a)
	active = keep

func _process(delta: float) -> void:
	# burning houses come down piece by piece
	for h in houses:
		if h.burning >= 0.0 and not h.done:
			h.burning += delta
			if randf() < delta * 6.0:
				var live := []
				for rb in h.pieces:
					if is_instance_valid(rb) and rb.freeze:
						live.append(rb)
				if live.size() > 0:
					var rb: RigidBody3D = live[randi() % live.size()]
					rb.get_child(1).material_override = mat("char", Color(0.12, 0.1, 0.09), 0.95)
					if h.burning > 4.0:
						release(rb, Vector3(0, -1, 0) * rb.mass, rb.global_position)
				if randf() < delta * 1.2 and h.burning < 14.0:
					_fire(h.node.global_position + Vector3(randf_range(-3, 3), 1.5, randf_range(-3, 3)), 6.0, 0.8)
	var keepf: Array = []
	for f in fires:
		f.t -= delta
		if f.t <= 0.0:
			for n in f.nodes:
				if is_instance_valid(n):
					n.queue_free()
		else:
			if is_instance_valid(f.l):
				f.l.light_energy = 2.4 + sin(Time.get_ticks_msec() * 0.03 + f.t * 7.0) * 0.8
			keepf.append(f)
	fires = keepf
	# day turns to dusk as the street comes down
	var want: float = clamp(float(targets_done) / max(1.0, float(targets_total)), 0.0, 1.0)
	night = lerp(night, want, delta * 0.4)
	sun.light_energy = lerp(1.35, 0.25, night)
	sun.light_color = Color(1.0, 0.96, 0.88).lerp(Color(1.0, 0.5, 0.3), night)
	sun.rotation_degrees.x = lerp(-52.0, -14.0, night)
	env.ambient_light_energy = lerp(0.9, 0.25, night)
	env.background_energy_multiplier = lerp(1.0, 0.25, night)
	for lp in lamps:
		lp[0].light_energy = clamp((night - 0.3) * 3.0, 0.0, 1.0) * 2.2
	# camera: high and angled, leading a little ahead of the truck
	if is_instance_valid(car):
		var lead: Vector3 = car.linear_velocity * 0.35
		lead.y = 0
		var tgt: Vector3 = car.global_position + lead
		cam_pos = cam_pos.lerp(tgt, min(1.0, delta * 3.0))
		var sh := Vector3(randf_range(-1, 1), randf_range(-1, 1), randf_range(-1, 1)) * shake * 0.35
		cam.global_position = cam_pos + Vector3(0, 30, 17) + sh
		cam.look_at(cam_pos + sh * 0.5, Vector3.UP)
		shake = max(0.0, shake - delta * 2.2)
		hud_label.text = "Speed %d km/h    Smashed %d    Debris %d" % [int(car.linear_velocity.length() * 3.6), smashed, active.size()]
	if shot_mode:
		_shot_step(delta)
	if OS.get_environment("KD_TEST") != "":
		shot_t += delta
		Input.action_press("gas") if shot_t > 0.5 and shot_t < 7.0 else Input.action_release("gas")
		if int(shot_t * 2) != int((shot_t - delta) * 2):
			print("t %.1f pos %s spd %.1f smashed %d active %d fps %d" % [shot_t, str(car.global_position.snapped(Vector3(0.1,0.1,0.1))), car.linear_velocity.length(), smashed, active.size(), Engine.get_frames_per_second()])
		if shot_t > 9.0:
			get_tree().quit()

# ---------------------------------------------------------------- automatic screenshots for checking
var shot_station := false
func _shot_step(delta: float) -> void:
	Engine.max_physics_steps_per_frame = 40
	shot_t += delta
	if shot_t > 0.6 and shot_t < 3.6:
		Input.action_press("gas")
	else:
		Input.action_release("gas")
	var dir := OS.get_environment("KD_SHOT")
	var plan := [[1.7, "a_approach"], [2.15, "b_impact"], [2.6, "c_through"], [4.2, "d_after"], [5.6, "e_boom"], [7.5, "f_fire"]]
	if shot_t > 4.4 and not shot_station:
		shot_station = true
		car.global_position = Vector3(-24, 1.2, 18)
		car.linear_velocity = Vector3.ZERO
		car.rotation = Vector3.ZERO
		cam_pos = car.global_position
		for e in explosives:
			if e.kind == "tank":
				hit_explosive(e.node, 999.0)
	if shots_taken < plan.size() and shot_t > plan[shots_taken][0]:
		var img := get_viewport().get_texture().get_image()
		img.save_png(dir + "/" + plan[shots_taken][1] + ".png")
		print("shot ", plan[shots_taken][1], " t ", shot_t, " active ", active.size(), " smashed ", smashed)
		shots_taken += 1
	if shots_taken >= plan.size():
		get_tree().quit()
