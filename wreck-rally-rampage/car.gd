extends RigidBody3D
# The player's car: one of the 25 Wreck Rally 3D models, driven with heavy arcade physics.
# Engine force along the nose, strong side grip, steering that scales with speed, and a plough:
# at speed the car smashes through whatever is in front of it.

var main
var model_name := "rattler"
var model: Node3D
var body_shape: CollisionShape3D
var wheels: Array = []          # [node, basis0, is_front]
var guns: Array = []
var fire_t := 0.0
var gun_side := 1
var aim_dir := Vector3(0, 0, -1)
var engine_force := 42000.0
var top_speed := 32.0
var grip := 9.0
var steer_rate := 2.5
var spin := 0.0
var pad_aim := false
var half := Vector3(1.0, 0.7, 2.3)
var wheel_r := 0.35
var paint_col := Color(0.8, 0.1, 0.08)

func _ready() -> void:
	gravity_scale = 1.6
	linear_damp = 0.15
	angular_damp = 4.0
	axis_lock_angular_x = true
	axis_lock_angular_z = true
	contact_monitor = true
	max_contacts_reported = 12
	continuous_cd = true
	collision_layer = 1
	collision_mask = 1 | 2
	var pm := PhysicsMaterial.new()
	pm.friction = 0.0
	pm.bounce = 0.05
	physics_material_override = pm
	_setup_input()
	var G = get_node_or_null("/root/Game")
	if G:
		paint_col = G.paint_of(model_name)
	set_model(model_name)

func set_model(n: String) -> void:
	model_name = n
	if model:
		model.queue_free()
	if body_shape:
		body_shape.queue_free()
	for g in guns:
		g.queue_free()
	wheels.clear()
	guns.clear()
	var ps: PackedScene = load("res://cars/car_%s.glb" % n)
	model = ps.instantiate()
	model.rotation.y = PI / 2          # Wreck Rally models face +X; this game drives along -Z
	add_child(model)
	var aabb := AABB()
	var first := true
	var hood: Node3D = null
	for c in _all(model):
		if c.name == "A_hood":
			hood = c
		elif c.name.begins_with("opt_"):
			c.visible = false
		elif c is MeshInstance3D:
			_paint(c)
			if c.name.begins_with("wheel_"):
				wheels.append([c, (c as Node3D).basis, (c as Node3D).position.x > 0])
			if c.name == "car_body" or c.name.begins_with("wheel_"):
				var b: AABB = (model.transform * _xf_to(c, model)) * (c as MeshInstance3D).get_aabb()
				aabb = b if first else aabb.merge(b)
				first = false
	half = aabb.size / 2.0
	if wheels.size() > 0:
		var wn: MeshInstance3D = wheels[0][0]
		wheel_r = (wn.get_aabb().size.y * wn.scale.y) / 2.0
	body_shape = CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = Vector3(aabb.size.x, aabb.size.y * 0.8, aabb.size.z)
	body_shape.shape = bs
	body_shape.position = Vector3(aabb.get_center().x, aabb.position.y + bs.size.y / 2.0, aabb.get_center().z)
	add_child(body_shape)
	mass = clamp(aabb.size.x * aabb.size.z * aabb.size.y * 260.0, 1400.0, 9000.0)
	engine_force = mass * 13.0
	_apply_stats()
	var hp := Vector3(0, 1.1, -half.z * 0.5)
	if hood:
		hp = model.transform * _xf_to(hood, model).origin
	for s in [-1, 1]:
		var g := Node3D.new()
		g.position = hp + Vector3(s * min(half.x * 0.55, 0.6), 0.12, 0)
		add_child(g)
		_gun_mesh(g)
		guns.append(g)

var gun_dmg := 1.0
var plow := 1.0
var gun_rate := 0.075
var ram := 1.0
var blast_res := 1.0
# Wreck Rally's stats and the car's own upgrades from the Garage
func _apply_stats() -> void:
	var G = get_node_or_null("/root/Game")
	if G == null:
		return
	var c: Dictionary = G.car_info(model_name)
	var e: int = G.up_level(model_name, "engine")
	top_speed = c.spd / 12.5 + e * 1.6 + (3.0 if c.tr == "fire" else 0.0)
	engine_force = mass * (c.acc / 22.0 + e * 1.3) * (1.25 if c.tr == "turbo" else 1.0)
	grip = c.grip + G.up_level(model_name, "tires") * 0.6
	steer_rate = 2.3 + G.up_level(model_name, "tires") * 0.12 + (0.3 if c.tr == "slip" else 0.0)
	gun_dmg = 1.0 + G.up_level(model_name, "guns") * 0.3
	gun_rate = 0.06 if c.tr == "guns" else 0.075
	plow = 1.0 + G.up_level(model_name, "plow") * 0.3 + (0.5 if c.tr == "ram" else 0.0)
	blast_res = 0.35 if c.tr == "blast" else 1.0

func _all(n: Node) -> Array:
	var out := []
	for c in n.get_children():
		out.append(c)
		out.append_array(_all(c))
	return out

func _xf_to(n: Node3D, root: Node3D) -> Transform3D:
	var t := Transform3D.IDENTITY
	var p: Node = n
	while p and p != root:
		t = (p as Node3D).transform * t
		p = p.get_parent()
	return t

func _paint(mi: MeshInstance3D) -> void:
	var m := mi.mesh
	for i in range(m.get_surface_count()):
		var sm: Material = m.surface_get_material(i)
		if sm == null or not (sm is StandardMaterial3D):
			continue
		var nm := String(sm.resource_name).get_slice(".", 0)
		if nm in ["paint", "paintT", "kitP"]:
			var d: StandardMaterial3D = sm.duplicate()
			d.albedo_color = paint_col if nm != "paintT" else paint_col.lightened(0.15)
			d.metallic = 0.45
			d.roughness = 0.3
			mi.set_surface_override_material(i, d)
		elif nm == "glassX":
			var d2: StandardMaterial3D = sm.duplicate()
			d2.albedo_color = Color(0.06, 0.09, 0.12)
			d2.metallic = 0.6
			d2.roughness = 0.08
			d2.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED
			mi.set_surface_override_material(i, d2)

func _gun_mesh(g: Node3D) -> void:
	var steel: StandardMaterial3D = main.mat("gun_steel", Color(0.16, 0.17, 0.19), 0.4, 0.85)
	var base := MeshInstance3D.new()
	base.mesh = main.bmesh(Vector3(0.34, 0.16, 0.5))
	base.material_override = steel
	g.add_child(base)
	var b := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 0.045
	cm.bottom_radius = 0.06
	cm.height = 0.9
	b.mesh = cm
	b.rotation_degrees.x = 90
	b.position = Vector3(0, 0.08, -0.55)
	b.material_override = steel
	g.add_child(b)

func _setup_input() -> void:
	var binds := {
		"gas": [KEY_W, KEY_UP], "brake": [KEY_S, KEY_DOWN], "left": [KEY_A, KEY_LEFT], "right": [KEY_D, KEY_RIGHT],
		"handbrake": [KEY_SPACE], "reset": [KEY_R], "fire_key": [KEY_F], "pause": [KEY_ESCAPE, KEY_P],
	}
	for a in binds:
		if not InputMap.has_action(a):
			InputMap.add_action(a)
			for k in binds[a]:
				var ev := InputEventKey.new()
				ev.physical_keycode = k
				InputMap.action_add_event(a, ev)
	var pads := {"handbrake": JOY_BUTTON_A, "reset": JOY_BUTTON_Y, "pause": JOY_BUTTON_START}
	for a in pads:
		if InputMap.action_get_events(a).any(func(x): return x is InputEventJoypadButton):
			continue
		var ev := InputEventJoypadButton.new()
		ev.button_index = pads[a]
		InputMap.action_add_event(a, ev)

func _pad_axis(ax: int) -> float:
	var v := Input.get_joy_axis(0, ax)
	return 0.0 if abs(v) < 0.18 else v

func _physics_process(delta: float) -> void:
	var fwd := -global_transform.basis.z
	var right := global_transform.basis.x
	var v := linear_velocity
	var fs := v.dot(fwd)
	var ls := v.dot(right)
	var throttle := Input.get_action_strength("gas") - Input.get_action_strength("brake")
	throttle += _pad_axis(JOY_AXIS_TRIGGER_RIGHT) - _pad_axis(JOY_AXIS_TRIGGER_LEFT)
	var steer := Input.get_action_strength("right") - Input.get_action_strength("left") + _pad_axis(JOY_AXIS_LEFT_X)
	throttle = clamp(throttle, -1.0, 1.0)
	steer = clamp(steer, -1.0, 1.0)
	var hb := Input.is_action_pressed("handbrake")
	if global_position.y < 2.0:
		var pull := engine_force * throttle
		if throttle < 0 and fs > 2.0:
			pull = engine_force * 1.6 * throttle
		if abs(fs) > top_speed and sign(fs) == sign(throttle):
			pull = 0.0
		if throttle > 0 and fs < -0.5:
			pull = engine_force * 1.4 * throttle
		apply_central_force(fwd * pull)
		var g := grip * (0.22 if hb else 1.0)
		apply_central_force(-right * ls * mass * g * 0.5)
		if hb:
			apply_central_force(-fwd * fs * mass * 0.5)
		var sf: float = clamp(abs(fs) / 6.0, 0.0, 1.0) * sign(fs if abs(fs) > 0.5 else 1.0)
		var want := -steer * steer_rate * sf * (1.35 if hb else 1.0)
		angular_velocity.y = lerp(angular_velocity.y, want, min(1.0, delta * 6.0))
	if main.paused_game:
		return
	if Input.is_action_just_pressed("reset"):
		global_position = Vector3(global_position.x, 1.5, global_position.z)
		rotation = Vector3(0, rotation.y, 0)
		linear_velocity = Vector3.ZERO
		angular_velocity = Vector3.ZERO
	spin += fs * delta / max(wheel_r, 0.2)
	for w in wheels:
		var n: Node3D = w[0]
		var st := steer * 0.45 if w[2] else 0.0
		n.basis = Basis(Vector3.UP, -st) * w[1] * Basis(Vector3(0, 0, 1), -spin)
	if fs > 4.0:
		var ahead := global_position + fwd * (half.z + 0.6 + fs * 0.05) + Vector3(0, 0.8, 0)
		var n2: int = main.break_at(ahead, max(half.x, 1.0) + 0.3 + fs * 0.04, v * 0.14 + Vector3(0, 1.5, 0), fs * 0.3 * mass / 3000.0 * plow)
		if n2 > 0:
			linear_velocity *= maxf(0.8, 1.0 - n2 * 0.025 * 3000.0 / mass / plow)
	var st2 := PhysicsServer3D.body_get_direct_state(get_rid())
	if st2:
		var speed := v.length()
		for i in range(st2.get_contact_count()):
			var c := st2.get_contact_collider_object(i)
			if c == null:
				continue
			var p := st2.get_contact_collider_position(i)
			if c is RigidBody3D and c.is_in_group("piece"):
				main.break_at(p, 0.9 + speed * 0.05, (v + fwd * 4.0 * throttle) * 0.12 + Vector3(0, 1.0, 0), (speed * 0.35 + absf(throttle) * 0.22) * plow)
			elif c is RigidBody3D and c.is_in_group("explosive") and speed > 6.0:
				main.hit_explosive(c, speed * 0.25)
	_aim_and_fire(delta)

func _aim_and_fire(delta: float) -> void:
	var rx := _pad_axis(JOY_AXIS_RIGHT_X)
	var ry := _pad_axis(JOY_AXIS_RIGHT_Y)
	if abs(rx) + abs(ry) > 0.3:
		pad_aim = true
		aim_dir = Vector3(rx, 0, ry).normalized()
	elif Input.get_last_mouse_velocity().length() > 5.0:
		pad_aim = false
	if not pad_aim and main.cam:
		var mp = get_viewport().get_mouse_position()
		var o = main.cam.project_ray_origin(mp)
		var d = main.cam.project_ray_normal(mp)
		if abs(d.y) > 0.001:
			var t = (1.2 - o.y) / d.y
			var hit = o + d * t
			var a = hit - global_position
			a.y = 0
			if a.length() > 0.5:
				aim_dir = a.normalized()
	var local = global_transform.basis.inverse() * aim_dir
	var yaw: float = clamp(atan2(-local.x, -local.z), -1.2, 1.2)
	for g in guns:
		g.rotation.y = lerp_angle(g.rotation.y, yaw, min(1.0, delta * 14.0))
	fire_t -= delta
	var firing := Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) or Input.is_action_pressed("fire_key") or Input.is_joy_button_pressed(0, JOY_BUTTON_RIGHT_SHOULDER)
	if firing and fire_t <= 0.0 and guns.size() == 2:
		fire_t = gun_rate
		gun_side = -gun_side
		var g: Node3D = guns[0 if gun_side < 0 else 1]
		var dir: Vector3 = (-g.global_transform.basis.z).normalized()
		dir = (dir + Vector3(randf_range(-0.03, 0.03), 0, randf_range(-0.03, 0.03))).normalized()
		var from: Vector3 = g.global_position + dir * 1.1 + Vector3(0, 0.08, 0)
		var q := PhysicsRayQueryParameters3D.create(from, from + dir * 70.0)
		q.exclude = [get_rid()]
		var res := get_world_3d().direct_space_state.intersect_ray(q)
		var end := from + dir * 70.0
		if res:
			end = res.position
			var c = res.collider
			if c is RigidBody3D and c.is_in_group("piece"):
				main.damage_piece(c, gun_dmg, dir * c.mass * 2.0, end)
			elif c is RigidBody3D and c.is_in_group("explosive"):
				main.hit_explosive(c, gun_dmg)
			main.impact(end)
		main.tracer(from, end)
		main.muzzle(from, dir)
		main.sfx("shot", from, -14.0, 0.15)
		main.shake = max(main.shake, 0.08)
