extends Node3D
# Wreck Rally Rampage: a top-down 3D destruction game.
# A suburban town where almost everything breaks: houses wall by wall, fences, trees, lamps, signs, cars.

const CarScript = preload("res://car.gd")
const TownScript = preload("res://town.gd")

const PIECE_LAYER := 2
const ACTIVE_CAP := 450          # most loose debris pieces simulated at once
const SETTLE_TIME := 6.0         # seconds before loose debris settles into rubble
const PAY_PIECE := 5
const PAY_BLAST := 250
const PAY_TARGET := 1500

var car: RigidBody3D
var G
var earned := 0
var hud_money: Label
var paused_game := false
var pause_ui: CanvasLayer
var end_ui: CanvasLayer
var sounds := {}
var players: Array = []
var sfx_t := {}
var engine_snd: AudioStreamPlayer
var fonts := {}
var cam: Camera3D
var sun: DirectionalLight3D
var env: Environment
var hud_label: Label
var hud_goal: Label
var hud_tip: Label
var hud_car: Label
var mats := {}
var box_meshes := {}
var houses: Array = []           # breakable groups: {node, pieces, walls, alive_walls, roof, target, done, burning, beacon, collapsed}
var props: Dictionary            # loose street furniture shares one group
var active: Array = []           # loose pieces: [body, time]
var explosives: Array = []
var fires: Array = []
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
var testing := false
var perf := false                # KD_PERF=1: drives a fixed route through every smash zone and prints render and physics counts
var perf_t := 0.0
var perf_wp := 0
var perf_log := {"draws": [], "prims": [], "objs": [], "phys": [], "loose": [], "fps": [], "nodes": []}
const PERF_ROUTE := [Vector2(-40, 3), Vector2(-14, 3), Vector2(-3, -18), Vector2(-3, -40), Vector2(-20, -46), Vector2(-44, -50), Vector2(-62, -44),
	Vector2(-56, -40), Vector2(-30, -41), Vector2(-4, -46), Vector2(22, -50), Vector2(46, -50), Vector2(60, -44), Vector2(40, -41), Vector2(6, -44),
	Vector2(3, -20), Vector2(3, 20), Vector2(-3, 44), Vector2(-24, 50), Vector2(-44, 52), Vector2(-60, 48), Vector2(-30, 47), Vector2(4, 48),
	Vector2(24, 52), Vector2(46, 52), Vector2(62, 47)]

func _ready() -> void:
	randomize()
	G = get_node_or_null("/root/Game")
	process_mode = Node.PROCESS_MODE_ALWAYS
	_load_sfx()
	shot_mode = OS.get_environment("KD_SHOT") != ""
	testing = OS.get_environment("KD_TEST") != ""
	perf = OS.get_environment("KD_PERF") != ""
	_setup_env()
	if G:
		var q := int(G.data.settings.get("shadows", 2))
		sun.shadow_enabled = q > 0
		RenderingServer.directional_shadow_atlas_set_size(1024 if q == 1 else 4096, true)
	props = new_group(self, false)
	TownScript.new(self).build()
	finalize_batches()
	_spawn_car(Vector3(-66, 1.2, 2) if perf else (Vector3(-24, 1.2, 2) if (shot_mode or testing) else Vector3(0, 1.2, 14)))
	if perf:
		car.rotation.y = -PI / 2
	_build_hud()
	cam = Camera3D.new()
	cam.fov = 38
	cam.far = 500
	add_child(cam)
	cam.current = true
	cam_pos = car.global_position
	_update_goal()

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


# ---------------------------------------------------------------- breakable groups and pieces
func new_group(root: Node3D, target: bool) -> Dictionary:
	var h := {"node": root, "pieces": [], "walls": 0, "alive_walls": 0, "roof": [], "total": 0, "target": target, "done": false, "burning": -1.0, "beacon": null, "collapsed": false}
	houses.append(h)
	if target:
		targets_total += 1
	return h

func piece(h: Dictionary, parent: Node, size: Vector3, pos: Vector3, mt: Material, kind: String, rot := Vector3.ZERO, hp := 3.0) -> RigidBody3D:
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
	mi.material_override = mt
	rb.add_child(mi)
	rb.set_meta("house", h)
	rb.set_meta("kind", kind)
	rb.set_meta("hp", hp)
	rb.set_meta("col", (mt as StandardMaterial3D).albedo_color if mt is StandardMaterial3D else Color(0.6, 0.6, 0.6))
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

# ---------------------------------------------------------------- swap pieces (XCOM style)
# Smash-zone pieces have no mesh of their own: every intact piece of one material is drawn by a single MultiMesh,
# and static decoration is merged the same way. When a piece breaks it is swapped for a few pre-cut shards taken
# from a fixed pool of bodies; shards that settle are baked into a static rubble MultiMesh and go back to the pool.
const SHARD_POOL := 96           # most shards simulated at once
const SHARD_LIFE := 3.5          # seconds before a shard settles into rubble
const RUBBLE_CAP := 600          # rubble pieces kept per material (oldest reused)
const SHARD_LAYER := 4
var swap_batches := {}           # material id -> {"mat", "rbs": [], "mm": MultiMesh}
var static_batches := {}         # material id -> {"mat", "xf": []}
var rubble := {}                 # material id -> {"mm": MultiMesh, "i": int}
var shard_pool: Array = []       # {"rb", "mi", "cs", "t", "on", "mat"}
var shard_next := 0
var unit_box: BoxMesh

func swap_piece(h: Dictionary, parent: Node3D, size: Vector3, pos: Vector3, mt: Material, kind: String, rot := Vector3.ZERO, hp := 2.0, shards := 4) -> RigidBody3D:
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
	rb.set_meta("house", h)
	rb.set_meta("kind", kind)
	rb.set_meta("hp", hp)
	rb.set_meta("swap", true)
	rb.set_meta("size", size)
	rb.set_meta("shards", shards)
	rb.set_meta("mat", mt)
	rb.set_meta("col", (mt as StandardMaterial3D).albedo_color if mt is StandardMaterial3D else Color(0.6, 0.6, 0.6))
	rb.add_to_group("piece")
	parent.add_child(rb)
	h.pieces.append(rb)
	h.total += 1
	var key := mt.get_instance_id()
	if not swap_batches.has(key):
		swap_batches[key] = {"mat": mt, "rbs": [], "mm": null}
	swap_batches[key].rbs.append(rb)
	return rb

# decoration that never breaks, merged into one MultiMesh per material (pos and rot are in world space)
func static_box(size: Vector3, pos: Vector3, mt: Material, rot := Vector3.ZERO) -> void:
	var key := mt.get_instance_id()
	if not static_batches.has(key):
		static_batches[key] = {"mat": mt, "xf": []}
	static_batches[key].xf.append(Transform3D(Basis.from_euler(rot) * Basis.from_scale(size), pos))

func finalize_batches() -> void:
	unit_box = BoxMesh.new()
	for key in swap_batches:
		var b: Dictionary = swap_batches[key]
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = unit_box
		mm.instance_count = b.rbs.size()
		for i in range(b.rbs.size()):
			var rb: RigidBody3D = b.rbs[i]
			mm.set_instance_transform(i, Transform3D(rb.global_transform.basis * Basis.from_scale(rb.get_meta("size")), rb.global_transform.origin))
			rb.set_meta("bi", [mm, i])
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		mmi.material_override = b.mat
		add_child(mmi)
		b.mm = mm
	for key in static_batches:
		var b: Dictionary = static_batches[key]
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = unit_box
		mm.instance_count = b.xf.size()
		for i in range(b.xf.size()):
			mm.set_instance_transform(i, b.xf[i])
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		mmi.material_override = b.mat
		add_child(mmi)
	for i in range(SHARD_POOL):
		var rb := RigidBody3D.new()
		rb.collision_layer = 0
		rb.collision_mask = 0
		rb.freeze = true
		rb.freeze_mode = RigidBody3D.FREEZE_MODE_KINEMATIC
		rb.position = Vector3(0, -50, 0)
		rb.continuous_cd = false
		var cs := CollisionShape3D.new()
		cs.shape = BoxShape3D.new()
		rb.add_child(cs)
		var mi := MeshInstance3D.new()
		mi.mesh = unit_box
		mi.visible = false
		rb.add_child(mi)
		add_child(rb)
		shard_pool.append({"rb": rb, "mi": mi, "cs": cs, "t": 0.0, "on": false, "mat": null, "size": Vector3.ONE})

func _swap_break(rb: RigidBody3D, impulse: Vector3) -> void:
	var size: Vector3 = rb.get_meta("size")
	var mt: Material = rb.get_meta("mat")
	var xf: Transform3D = rb.global_transform
	var bi: Array = rb.get_meta("bi")
	(bi[0] as MultiMesh).set_instance_transform(bi[1], Transform3D(Basis.from_scale(Vector3.ZERO), xf.origin))
	# cut the piece along its two longest sides into a grid of shards
	var n: int = rb.get_meta("shards")
	var axes := [0, 1, 2]
	axes.sort_custom(func(a, b): return size[a] > size[b])
	var ga := 2 if n >= 4 else n
	var gb := int(ceil(float(n) / float(ga)))
	var cut := Vector3.ONE
	cut[axes[0]] = ga
	cut[axes[1]] = gb
	var cell := size / cut
	var push: Vector3 = impulse / maxf(1.0, rb.mass)
	for ia in range(ga):
		for ib in range(gb):
			var loc := -size * 0.5 + cell * 0.5
			loc[axes[0]] += cell[axes[0]] * ia
			loc[axes[1]] += cell[axes[1]] * ib
			var jit := Vector3(randf_range(0.7, 1.0), randf_range(0.7, 1.0), randf_range(0.7, 1.0))
			_shard(xf * loc, xf.basis.get_rotation_quaternion(), cell * jit * 0.92, mt, push)
	rb.queue_free()

func _shard(p: Vector3, q: Quaternion, size: Vector3, mt: Material, v: Vector3) -> void:
	var s: Dictionary = shard_pool[shard_next]
	shard_next = (shard_next + 1) % SHARD_POOL
	if s.on:
		_shard_rest(s)
	var rb: RigidBody3D = s.rb
	(s.cs.shape as BoxShape3D).size = size
	s.mi.scale = size
	s.mi.material_override = mt
	s.mi.visible = true
	s.mat = mt
	s.size = size
	s.t = 0.0
	s.on = true
	rb.global_transform = Transform3D(Basis(q), p)
	rb.collision_layer = SHARD_LAYER
	rb.collision_mask = 1
	rb.mass = max(2.0, size.x * size.y * size.z * 400.0)
	rb.freeze = false
	rb.sleeping = false
	rb.linear_velocity = v * 0.6 + Vector3(randf_range(-2, 2), randf_range(1.5, 4.0), randf_range(-2, 2))
	rb.angular_velocity = Vector3(randf_range(-6, 6), randf_range(-6, 6), randf_range(-6, 6))

# a settled shard becomes static rubble drawn by its material's rubble MultiMesh; the body goes back to the pool
func _shard_rest(s: Dictionary) -> void:
	var rb: RigidBody3D = s.rb
	if rb.global_position.y > -5.0:
		var key: int = s.mat.get_instance_id()
		if not rubble.has(key):
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.mesh = unit_box
			mm.instance_count = RUBBLE_CAP
			mm.visible_instance_count = 0
			var mmi := MultiMeshInstance3D.new()
			mmi.multimesh = mm
			mmi.material_override = s.mat
			add_child(mmi)
			rubble[key] = {"mm": mm, "i": 0}
		var r: Dictionary = rubble[key]
		var xf := rb.global_transform
		r.mm.set_instance_transform(r.i % RUBBLE_CAP, Transform3D(xf.basis * Basis.from_scale(s.size), xf.origin))
		r.i += 1
		r.mm.visible_instance_count = min(r.i, RUBBLE_CAP)
	rb.freeze = true
	rb.collision_layer = 0
	rb.collision_mask = 0
	rb.global_position = Vector3(0, -50, 0)
	s.mi.visible = false
	s.on = false

func _shards_step(delta: float) -> void:
	for s in shard_pool:
		if not s.on:
			continue
		s.t += delta
		var rb: RigidBody3D = s.rb
		if rb.global_position.y < -10.0 or (s.t > SHARD_LIFE and (rb.sleeping or rb.linear_velocity.length() < 0.5)) or s.t > SHARD_LIFE * 2.5:
			_shard_rest(s)

func beacon(p: Vector3) -> void:
	var h: Dictionary = houses[houses.size() - 1]
	for i in range(houses.size() - 1, -1, -1):
		if houses[i].target and houses[i].beacon == null:
			h = houses[i]
			break
	var b := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.0
	cyl.bottom_radius = 0.8
	cyl.height = 1.4
	b.mesh = cyl
	b.material_override = mat("beacon", Color(1.0, 0.35, 0.15), 0.4, 0.0, 3.0)
	b.position = p
	b.rotation_degrees.x = 180
	add_child(b)
	h.beacon = b

func all_nodes(n: Node) -> Array:
	var out := []
	for c in n.get_children():
		out.append(c)
		out.append_array(all_nodes(c))
	return out

func xf_to(n: Node3D, root: Node3D) -> Transform3D:
	var t := Transform3D.IDENTITY
	var p: Node = n
	while p and p != root:
		t = (p as Node3D).transform * t
		p = p.get_parent()
	return t

func paint_mesh(mi: MeshInstance3D, col: Color) -> void:
	var mm := mi.mesh
	for i in range(mm.get_surface_count()):
		var sm: Material = mm.surface_get_material(i)
		if sm == null or not (sm is StandardMaterial3D):
			continue
		var nm := String(sm.resource_name).get_slice(".", 0)
		if nm in ["paint", "paintT", "kitP"]:
			var d: StandardMaterial3D = sm.duplicate()
			d.albedo_color = col
			d.metallic = 0.4
			d.roughness = 0.35
			mi.set_surface_override_material(i, d)
		elif nm == "glassX":
			var d2: StandardMaterial3D = sm.duplicate()
			d2.albedo_color = Color(0.06, 0.09, 0.12)
			d2.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED
			d2.roughness = 0.08
			mi.set_surface_override_material(i, d2)

func _char(n: Node) -> void:
	if n is MeshInstance3D:
		n.material_override = mat("burnt", Color(0.09, 0.08, 0.08), 0.95)
	for c in n.get_children():
		_char(c)

func _spawn_car(p: Vector3) -> void:
	car = RigidBody3D.new()
	car.set_script(CarScript)
	car.position = p
	car.main = self
	car.model_name = G.data.car if G else "rattler"
	car.process_mode = Node.PROCESS_MODE_PAUSABLE
	add_child(car)

func _geyser(p: Vector3) -> void:
	var w := _particles(p + Vector3(0, 0.3, 0), 40, 1.6, _quad_mat("water", Color(1, 1, 1), false), 0.6, 11.0, -12.0, 8, _grad([Color(0.85, 0.92, 1.0, 0.9), Color(0.7, 0.85, 1.0, 0.0)]), false, 2.0)
	fires.append({"nodes": [w], "t": 9.0, "l": null})

var _scorch_tex: Texture2D
func _scorch(p: Vector3, r: float) -> void:
	if _scorch_tex == null:
		var img := Image.create(128, 128, false, Image.FORMAT_RGBA8)
		for y in range(128):
			for x in range(128):
				var d := Vector2(x - 63.5, y - 63.5).length() / 64.0
				var a: float = clamp(1.0 - d, 0.0, 1.0)
				a = pow(a, 0.6) * (0.75 + randf() * 0.25)
				img.set_pixel(x, y, Color(0.04, 0.035, 0.03, a))
		_scorch_tex = ImageTexture.create_from_image(img)
	var dc := Decal.new()
	dc.texture_albedo = _scorch_tex
	dc.size = Vector3(r * 2.0, 3.0, r * 2.0)
	dc.position = Vector3(p.x, 0.5, p.z)
	dc.rotation.y = randf() * TAU
	add_child(dc)


func explosive(p: Vector3, kind: String) -> void:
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
	if rb.has_meta("swap"):
		_release_swap(rb, impulse)
		return
	rb.freeze = false
	rb.sleeping = false
	rb.apply_impulse(impulse, at - rb.global_position)
	rb.angular_velocity = Vector3(randf_range(-3, 3), randf_range(-3, 3), randf_range(-3, 3))
	active.append([rb, 0.0])
	smashed += 1
	earned += PAY_PIECE
	var kd: String = rb.get_meta("kind")
	if kd == "wall" and randf() < 0.3:
		sfx("glass", rb.global_position, -10.0, 0.06)
	elif kd in ["pole", "metal", "hydrant"]:
		sfx("metal", rb.global_position, -8.0, 0.08)
	else:
		sfx("wood", rb.global_position, -9.0, 0.05)
	if randf() < 0.35:
		_dust(rb.global_position, rb.get_meta("col"))
	var kind: String = rb.get_meta("kind")
	if kind == "bush":
		_particles(rb.global_position, 18, 1.2, _quad_mat("leafbits", Color(1, 1, 1), false), 0.35, 6.0, -6.0, 120, _grad([Color(0.3, 0.55, 0.2, 1), Color(0.25, 0.45, 0.15, 0.0)]), true, 0.8)
		rb.queue_free()
		return
	if kind == "hydrant":
		_geyser(rb.global_position - Vector3(0, 0.4, 0))
	if kind in ["tree", "pole"]:
		rb.apply_impulse(impulse.normalized() * rb.mass * 3.0 + Vector3(0, rb.mass * 0.5, 0), Vector3(0, 1.5, 0))
		for c in rb.get_children():
			if c is OmniLight3D:
				c.visible = false
	var h: Dictionary = rb.get_meta("house")
	if kind == "wall":
		h.alive_walls -= 1
		check_group(h)
	if active.size() > ACTIVE_CAP:
		var old = active.pop_front()[0]
		if is_instance_valid(old):
			_settle(old)

func _release_swap(rb: RigidBody3D, impulse: Vector3) -> void:
	rb.set_meta("hp", 999.0)
	rb.remove_from_group("piece")
	smashed += 1
	earned += PAY_PIECE
	var kd: String = rb.get_meta("kind")
	var p := rb.global_position
	if kd == "glass":
		sfx("glass", p, -8.0, 0.05)
	elif kd in ["post", "metal"]:
		sfx("metal", p, -8.0, 0.08)
	else:
		sfx("wood", p, -9.0, 0.05)
	if randf() < 0.4:
		_dust(p, rb.get_meta("col"))
	_swap_break(rb, impulse)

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

func check_group(h: Dictionary) -> void:
	if h.walls == 0:
		return
	var left := float(h.alive_walls) / float(h.walls)
	if not h.collapsed and left < 0.6:
		h.collapsed = true
		_collapse(h)
	if h.target and not h.done and left < 0.4:
		h.done = true
		targets_done += 1
		earned += PAY_TARGET
		_popup("+%s  Building Flattened" % _money(PAY_TARGET))
		if targets_done >= targets_total:
			get_tree().create_timer(2.0).timeout.connect(_show_end)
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
	_scorch((e.node as Node3D).global_position, 3.0 + 2.0 * e.power)
	var rb: RigidBody3D = e.node
	if not is_instance_valid(rb):
		return
	var p: Vector3 = rb.global_position + Vector3(0, 0.8, 0)
	var r: float = e.r
	_boom_fx(p, e.power)
	earned += PAY_BLAST
	sfx("boom", p, 0.0, 0.0)
	break_at(p, r, Vector3(0, 3.2, 0) * e.power, 6.0 * e.power)
	# push everything loose nearby and set off neighbours
	for other in explosives:
		if other.dead or other == e or not is_instance_valid(other.node):
			continue
		if other.node.global_position.distance_to(p) < r * 1.4:
			hit_explosive(other.node, 100.0)
	for a in active:
		var b = a[0]
		if is_instance_valid(b):
			var off: Vector3 = b.global_position - p
			if off.length() < r * 1.6:
				b.apply_central_impulse((off.normalized() + Vector3.UP * 0.6) * b.mass * 4.5 * e.power * (1.0 - off.length() / (r * 1.6)))
	if is_instance_valid(car):
		var off := car.global_position - p
		if off.length() < r * 1.5:
			car.apply_central_impulse((off.normalized() + Vector3.UP * 0.3) * car.mass * 5.0 * e.power * (1.0 - off.length() / (r * 1.5)))
	# fire keeps burning where it went up, and sets the nearest house alight
	_fire(p, 10.0 + 6.0 * e.power, e.power)
	for h in houses:
		if h.burning < 0.0 and is_instance_valid(h.node) and h.node.global_position.distance_to(p) < r + 8.0 and h.walls > 30:
			h.burning = 0.0
	if e.kind == "car":
		rb.freeze = false
		rb.apply_central_impulse(Vector3(randf_range(-2, 2), 9, randf_range(-2, 2)) * rb.mass)
		rb.angular_velocity = Vector3(randf_range(-4, 4), randf_range(-2, 2), randf_range(-4, 4))
		for c in rb.get_children():
			_char(c)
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
	_flip(p + Vector3(0, 1.0, 0), "explosion", 3, 6, 0.8, 4.5 * power, 5.0 * power, true)
	_flip(p + Vector3(0, 0.6, 0), "fireball", 3, 4, 1.0, 3.5 * power, 7.0 * power, true)
	_flip(p + Vector3(0, 2.0, 0), "blacksmoke", 5, 10, 3.5, 4.5 * power, 3.5 * power, false)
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
	hud_goal.add_theme_font_override("font", _font("RussoOne"))
	hud_goal.add_theme_font_size_override("font_size", 26)
	hud_goal.add_theme_color_override("font_color", Color(1.0, 0.62, 0.25))
	vb.add_child(hud_goal)
	hud_label = Label.new()
	hud_label.add_theme_font_size_override("font_size", 18)
	vb.add_child(hud_label)
	hud_money = Label.new()
	hud_money.add_theme_font_override("font", _font("RussoOne"))
	hud_money.add_theme_font_size_override("font_size", 34)
	hud_money.add_theme_color_override("font_color", Color(0.55, 0.95, 0.35))
	vb.add_child(hud_money)
	hud_car = Label.new()
	hud_car.add_theme_font_size_override("font_size", 16)
	hud_car.add_theme_color_override("font_color", Color(0.6, 0.85, 1.0))
	vb.add_child(hud_car)
	hud_tip = Label.new()
	hud_tip.add_theme_font_size_override("font_size", 15)
	hud_tip.add_theme_color_override("font_color", Color(0.75, 0.8, 0.85))
	hud_tip.text = "Drive: WASD, or triggers and left stick   Aim: mouse or right stick   Fire: left click or RB   Handbrake: Space or A   Reset: R or Y   Pause: Esc or Start"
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
	if paused_game:
		return
	_shards_step(delta)
	for a in active:
		a[1] += delta
	var keep: Array = []
	for a in active:
		var b = a[0]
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
	if paused_game:
		if Input.is_action_just_pressed("pause"):
			_toggle_pause()
		return
	# burning houses come down piece by piece
	for h in houses:
		if h.burning >= 0.0 and not h.done:
			h.burning += delta
			if randf() < delta * 6.0:
				var live := []
				for rb in h.pieces:
					if is_instance_valid(rb) and rb.freeze and not rb.has_meta("swap"):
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
	# camera: high, nearly straight down like Wreck Rally, easing a little ahead of the car
	if is_instance_valid(car):
		var ct: Transform3D = car.get_global_transform_interpolated()
		var lead: Vector3 = car.linear_velocity * 0.3
		lead.y = 0
		var spd: float = car.linear_velocity.length()
		var tgt: Vector3 = ct.origin + lead
		cam_pos = cam_pos.lerp(tgt, min(1.0, delta * 3.2))
		var sh := Vector3(randf_range(-1, 1), 0, randf_range(-1, 1)) * shake * 0.35
		var height: float = 34.0 + clamp(spd - 10.0, 0.0, 22.0) * 0.45
		cam.global_position = cam_pos + Vector3(0, height, height * 0.16) + sh
		cam.look_at(cam_pos + sh * 0.5, Vector3(0, 0, -1))
		shake = max(0.0, shake - delta * 2.2)
		hud_label.text = "Speed %d km/h    Smashed %d" % [int(spd * 3.6), smashed]
		hud_car.text = String(G.car_info(G.data.car).name) if G else ""
		hud_money.text = _money(earned)
		if engine_snd:
			engine_snd.pitch_scale = lerp(engine_snd.pitch_scale, 0.7 + clamp(spd / 30.0, 0.0, 1.6), min(1.0, delta * 5.0))
			engine_snd.volume_db = -16.0 + clamp(spd / 30.0, 0.0, 1.0) * 5.0
	if Input.is_action_just_pressed("pause") and not shot_mode:
		_toggle_pause()
	if shot_mode:
		_shot_step(delta)
	if perf:
		_perf_step(delta)
	if OS.get_environment("KD_TEST") != "":
		shot_t += delta
		Input.action_press("gas") if shot_t > 0.5 and shot_t < 7.0 else Input.action_release("gas")
		if int(shot_t * 2) != int((shot_t - delta) * 2):
			print("t %.1f pos %s spd %.1f smashed %d active %d fps %d" % [shot_t, str(car.global_position.snapped(Vector3(0.1,0.1,0.1))), car.linear_velocity.length(), smashed, active.size(), Engine.get_frames_per_second()])
		if shot_t > 9.0:
			get_tree().quit()

func _perf_step(delta: float) -> void:
	perf_t += delta
	Input.action_press("fire_key")
	if perf_wp < PERF_ROUTE.size() and is_instance_valid(car):
		var w: Vector2 = PERF_ROUTE[perf_wp]
		var to := Vector3(w.x, 0, w.y) - car.global_position
		to.y = 0
		if to.length() < 6.0:
			perf_wp += 1
		var fwd := -car.global_transform.basis.z
		var ang := atan2(fwd.cross(to.normalized()).y, fwd.dot(to.normalized()))
		var st: float = clamp(-ang * 2.0, -1.0, 1.0)
		Input.action_release("left")
		Input.action_release("right")
		if st > 0.05:
			Input.action_press("right", st)
		elif st < -0.05:
			Input.action_press("left", -st)
		Input.action_press("gas", 0.0 if car.linear_velocity.length() > 15.0 else (0.55 if abs(ang) > 0.8 else 1.0))
		if car.linear_velocity.length() < 0.8 and perf_t > 3.0 and int(perf_t * 2) % 6 == 0:
			car.global_position.y = 1.5
			car.rotation = Vector3(0, atan2(-to.x, -to.z), 0)
	if perf_t > 1.0:
		perf_log.draws.append(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))
		perf_log.prims.append(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))
		perf_log.objs.append(Performance.get_monitor(Performance.RENDER_TOTAL_OBJECTS_IN_FRAME))
		perf_log.phys.append(Performance.get_monitor(Performance.PHYSICS_3D_ACTIVE_OBJECTS))
		var sh := 0
		for s in shard_pool:
			if s.on:
				sh += 1
		perf_log.loose.append(active.size() + sh)
		perf_log.fps.append(Performance.get_monitor(Performance.TIME_FPS))
		perf_log.nodes.append(Performance.get_monitor(Performance.OBJECT_NODE_COUNT))
	if int(perf_t) != int(perf_t - delta):
		print("perf t %d wp %d/%d smashed %d loose %d draws %d pos %s spd %.1f" % [int(perf_t), perf_wp, PERF_ROUTE.size(), smashed, perf_log.loose.back() if perf_log.loose.size() else 0, perf_log.draws.back() if perf_log.draws.size() else 0, str(car.global_position.snapped(Vector3.ONE)), car.linear_velocity.length()])
	if perf_t > float(OS.get_environment("KD_PERF")) or perf_wp >= PERF_ROUTE.size():
		var out := "PERF route %d/%d  smashed %d  " % [perf_wp, PERF_ROUTE.size(), smashed]
		for k in perf_log:
			var a: Array = perf_log[k].duplicate()
			a.sort()
			if a.size():
				out += "%s med %d max %d  " % [k, a[a.size() / 2], a.back()]
		print(out)
		get_tree().quit()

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
		car.global_position = Vector3(-40, 1.2, 10)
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


# ---------------------------------------------------------------- Kenney flipbook effects
func _flip(p: Vector3, tex: String, frames: int, amount: int, life: float, size: float, vel: float, additive: bool) -> void:
	var key := "flip_" + tex
	if not mats.has(key):
		var mt := StandardMaterial3D.new()
		mt.albedo_texture = load("res://fx/%s.png" % tex)
		mt.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mt.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		mt.vertex_color_use_as_albedo = true
		mt.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
		mt.particles_anim_h_frames = frames
		mt.particles_anim_v_frames = frames
		mt.particles_anim_loop = false
		if additive:
			mt.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		mats[key] = mt
	var ps := GPUParticles3D.new()
	ps.amount = amount
	ps.lifetime = life
	ps.one_shot = true
	ps.explosiveness = 0.85
	ps.position = p
	var pm := ParticleProcessMaterial.new()
	pm.direction = Vector3(0, 1, 0)
	pm.spread = 180
	pm.initial_velocity_min = vel * 0.3
	pm.initial_velocity_max = vel
	pm.gravity = Vector3(0, 1.5 if not additive else 0.0, 0)
	pm.damping_min = vel * 0.8
	pm.damping_max = vel * 1.2
	pm.scale_min = 0.7
	pm.scale_max = 1.3
	pm.angle_min = 0
	pm.angle_max = 360
	pm.anim_speed_min = 1.0
	pm.anim_speed_max = 1.0
	pm.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_SPHERE
	pm.emission_sphere_radius = size * 0.25
	if not additive:
		var g := Gradient.new()
		g.set_color(0, Color(1, 1, 1, 0.85))
		g.set_color(1, Color(1, 1, 1, 0.0))
		var gt := GradientTexture1D.new()
		gt.gradient = g
		pm.color_ramp = gt
	ps.process_material = pm
	var q := QuadMesh.new()
	q.size = Vector2(size, size)
	q.material = mats[key]
	ps.draw_pass_1 = q
	add_child(ps)
	ps.emitting = true
	get_tree().create_timer(life + 0.5).timeout.connect(ps.queue_free)

# ---------------------------------------------------------------- sound
func _load_sfx() -> void:
	for n in ["shot", "boom1", "boom2", "boom3", "glass1", "glass2", "hit1", "hit2", "metal1", "metal2", "scrape", "wood1", "wood2", "wood3", "wood4", "wood5"]:
		var base: String = String(n).rstrip("0123456789")
		if not sounds.has(base):
			sounds[base] = []
		sounds[base].append(load("res://sfx/%s.ogg" % n))
	for i in range(16):
		var a := AudioStreamPlayer.new()
		add_child(a)
		players.append(a)
	engine_snd = AudioStreamPlayer.new()
	var es: AudioStreamOggVorbis = load("res://sfx/engine.ogg")
	es.loop = true
	engine_snd.stream = es
	engine_snd.volume_db = -16.0
	engine_snd.process_mode = Node.PROCESS_MODE_PAUSABLE
	add_child(engine_snd)
	engine_snd.play()

# one-shot sound, quieter the further it is from the car, with a per-sound cooldown so a collapse does not roar
func sfx(name_: String, at: Vector3, vol: float, gap: float) -> void:
	if not sounds.has(name_) or testing:
		return
	var now := Time.get_ticks_msec() / 1000.0
	if now - float(sfx_t.get(name_, -9.0)) < gap:
		return
	sfx_t[name_] = now
	var d := 0.0
	if is_instance_valid(car):
		d = car.global_position.distance_to(at)
	var a: AudioStreamPlayer = null
	for p in players:
		if not p.playing:
			a = p
			break
	if a == null:
		return
	var list: Array = sounds[name_]
	a.stream = list[randi() % list.size()]
	a.volume_db = vol - clamp(d / 3.0, 0.0, 18.0)
	a.pitch_scale = randf_range(0.9, 1.1)
	a.play()

# ---------------------------------------------------------------- money, pause and the end screen
func _money(n: int) -> String:
	return G.fmt_money(n) if G else "$%d" % n

func _font(n: String) -> FontFile:
	if not fonts.has(n):
		fonts[n] = load("res://fonts/%s.woff2" % n)
	return fonts[n]

var pop_cl: CanvasLayer
func _popup(t: String) -> void:
	if pop_cl == null:
		pop_cl = CanvasLayer.new()
		add_child(pop_cl)
	var l := Label.new()
	l.text = t
	l.add_theme_font_override("font", _font("RussoOne"))
	l.add_theme_font_size_override("font_size", 44)
	l.add_theme_color_override("font_color", Color(1.0, 0.8, 0.25))
	l.add_theme_constant_override("outline_size", 10)
	l.add_theme_color_override("font_outline_color", Color(0.1, 0.03, 0.02))
	l.set_anchors_preset(Control.PRESET_CENTER_TOP)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.position = Vector2(-400, 150)
	l.size = Vector2(800, 60)
	pop_cl.add_child(l)
	var tw := create_tween()
	tw.tween_property(l, "position:y", 110.0, 1.6)
	tw.parallel().tween_property(l, "modulate:a", 0.0, 1.6).set_delay(0.8)
	tw.tween_callback(l.queue_free)

func _menu_panel(title: String, sub: String, items: Array) -> CanvasLayer:
	var cl := CanvasLayer.new()
	cl.layer = 10
	cl.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(cl)
	var dim := ColorRect.new()
	dim.color = Color(0, 0, 0, 0.55)
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	cl.add_child(dim)
	var vb := VBoxContainer.new()
	vb.set_anchors_preset(Control.PRESET_CENTER)
	vb.position = Vector2(-260, -230)
	vb.custom_minimum_size = Vector2(520, 0)
	vb.add_theme_constant_override("separation", 14)
	dim.add_child(vb)
	var t := Label.new()
	t.text = title
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	t.add_theme_font_override("font", _font("RussoOne"))
	t.add_theme_font_size_override("font_size", 72)
	t.add_theme_color_override("font_color", Color(0.89, 0.15, 0.11))
	t.add_theme_constant_override("outline_size", 10)
	t.add_theme_color_override("font_outline_color", Color(0.1, 0.02, 0.02))
	vb.add_child(t)
	if sub != "":
		var s := Label.new()
		s.text = sub
		s.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		s.add_theme_font_override("font", _font("Barlow-600"))
		s.add_theme_font_size_override("font_size", 28)
		vb.add_child(s)
	var first: Button = null
	for it in items:
		var b := Button.new()
		b.text = it[0]
		b.custom_minimum_size = Vector2(0, 66)
		b.add_theme_font_override("font", _font("RussoOne"))
		b.add_theme_font_size_override("font_size", 30)
		for st in [["normal", 0.0], ["hover", 0.15], ["pressed", -0.15], ["focus", 0.15]]:
			var sb := StyleBoxFlat.new()
			var base: Color = it[2] if it.size() > 2 else Color(0.15, 0.17, 0.2)
			sb.bg_color = base.lightened(st[1]) if st[1] >= 0 else base.darkened(-st[1])
			sb.skew = Vector2(-0.25, 0)
			sb.set_corner_radius_all(4)
			if st[0] == "focus":
				sb.border_color = Color(0.37, 0.89, 0.95)
				sb.set_border_width_all(3)
			b.add_theme_stylebox_override(st[0], sb)
		b.pressed.connect(it[1])
		vb.add_child(b)
		if first == null:
			first = b
	first.call_deferred("grab_focus")
	return cl

func _toggle_pause() -> void:
	if end_ui:
		return
	paused_game = not paused_game
	get_tree().paused = paused_game
	if paused_game:
		pause_ui = _menu_panel("PAUSED", "Earned so far: " + _money(earned), [
			["RESUME", _toggle_pause, Color(0.89, 0.15, 0.11)],
			["RESTART", func(): _leave("res://main.tscn")],
			["GARAGE", func(): _leave("res://menu.tscn")],
			["QUIT GAME", func(): _leave("")],
		])
	elif pause_ui:
		pause_ui.queue_free()
		pause_ui = null

func _show_end() -> void:
	if end_ui:
		return
	end_ui = _menu_panel("STREET FLATTENED", "Smashed %d pieces.  Earned %s" % [smashed, _money(earned)], [
		["KEEP SMASHING", func(): end_ui.queue_free(); end_ui = null, Color(0.89, 0.15, 0.11)],
		["GARAGE", func(): _leave("res://menu.tscn")],
		["PLAY AGAIN", func(): _leave("res://main.tscn")],
	])

var left_scene := false
func _leave(to: String) -> void:
	if left_scene:
		return
	left_scene = true
	if G:
		G.data.smashed_total = int(G.data.get("smashed_total", 0)) + smashed
		G.add_money(earned)
	get_tree().paused = false
	if to == "":
		get_tree().quit()
	else:
		get_tree().change_scene_to_file(to)

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST and not left_scene and G:
		left_scene = true
		G.add_money(earned)
