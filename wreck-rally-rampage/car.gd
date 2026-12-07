extends RigidBody3D
# The player's armoured truck: heavy, planted, pushes through anything.
# Arcade handling: engine force along the nose, strong side grip, steering that scales with speed.

var main
var wheels: Array = []
var turret: Node3D
var guns: Array = []
var fire_t := 0.0
var gun_side := 1
var aim_dir := Vector3(0, 0, -1)
var engine_force := 52000.0
var top_speed := 30.0          # m/s, about 108 km/h
var grip := 9.0
var steer_rate := 2.4
var spin := 0.0
var pad_aim := false

func _ready() -> void:
	mass = 3200.0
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
	var cs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = Vector3(2.5, 1.5, 5.6)
	cs.shape = bs
	cs.position.y = 0.45
	add_child(cs)
	var blade := CollisionShape3D.new()
	var bb := BoxShape3D.new()
	bb.size = Vector3(3.6, 1.2, 0.5)
	blade.shape = bb
	blade.position = Vector3(0, 0.45, -3.2)
	add_child(blade)
	_build_look()
	_setup_input()

func _m(k: String, c: Color, r := 0.6, me := 0.3, e := 0.0) -> StandardMaterial3D:
	return main.mat(k, c, r, me, e)

func _box(size: Vector3, pos: Vector3, m: Material, parent: Node3D = self, rot := Vector3.ZERO) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = main.bmesh(size)
	mi.material_override = m
	mi.position = pos
	mi.rotation = rot
	parent.add_child(mi)
	return mi

func _build_look() -> void:
	var paint := _m("car_paint", Color(0.78, 0.1, 0.08), 0.35, 0.45)
	var steel := _m("car_steel", Color(0.22, 0.23, 0.25), 0.45, 0.8)
	var dark := _m("car_dark", Color(0.08, 0.08, 0.09), 0.7, 0.3)
	var glass := _m("car_glass", Color(0.1, 0.16, 0.22), 0.1, 0.6)
	var haz := _m("hazard", Color(1.0, 0.55, 0.1), 0.5)
	var head := _m("car_head", Color(1.0, 0.95, 0.8), 0.2, 0.0, 4.0)
	var tail := _m("car_tail", Color(1.0, 0.1, 0.05), 0.3, 0.0, 3.0)
	# chassis and armoured body
	_box(Vector3(2.3, 0.45, 5.4), Vector3(0, -0.05, 0), steel)
	_box(Vector3(2.5, 0.9, 3.0), Vector3(0, 0.6, 1.1), paint)       # rear armour box
	_box(Vector3(2.4, 0.7, 1.7), Vector3(0, 0.45, -1.7), paint)      # hood
	_box(Vector3(2.3, 1.0, 1.5), Vector3(0, 1.1, -0.35), paint)      # cab
	_box(Vector3(2.0, 0.42, 0.06), Vector3(0, 1.22, -1.11), glass, self, Vector3(-0.25, 0, 0))
	for s in [-1, 1]:
		_box(Vector3(0.06, 0.32, 0.9), Vector3(s * 1.16, 1.2, -0.35), glass)
		_box(Vector3(0.08, 0.7, 2.8), Vector3(s * 1.28, 0.6, 1.1), steel)     # side armour plates
		for k in range(4):
			_box(Vector3(0.1, 0.1, 0.1), Vector3(s * 1.33, 0.85, 0.0 + k * 0.75), _m("rivet", Color(0.6, 0.6, 0.62), 0.3, 0.9))
		_box(Vector3(0.3, 0.14, 0.08), Vector3(s * 0.85, 0.5, -2.57), head)
		_box(Vector3(0.35, 0.16, 0.06), Vector3(s * 0.9, 0.55, 2.63), tail)
	# dozer blade with hazard stripes
	_box(Vector3(3.6, 1.1, 0.22), Vector3(0, 0.1, -3.2), steel, self, Vector3(0.18, 0, 0))
	for k in range(7):
		_box(Vector3(0.28, 1.12, 0.05), Vector3(-1.5 + k * 0.5, 0.1, -3.33), haz if k % 2 == 0 else dark, self, Vector3(0.18, 0, 0))
	for s in [-1, 1]:
		_box(Vector3(0.18, 0.18, 0.9), Vector3(s * 0.8, 0.0, -2.75), steel)
	# roof lightbar
	_box(Vector3(1.8, 0.12, 0.3), Vector3(0, 1.67, -0.6), dark)
	for k in range(4):
		_box(Vector3(0.3, 0.12, 0.26), Vector3(-0.6 + k * 0.4, 1.77, -0.6), _m("lb", Color(1.0, 0.7, 0.2), 0.3, 0.0, 3.0))
	# big wheels
	for x in [-1.3, 1.3]:
		for z in [-1.7, 1.7]:
			var w := Node3D.new()
			w.position = Vector3(x, -0.15, z)
			add_child(w)
			var t = MeshInstance3D.new()
			var cm := CylinderMesh.new()
			cm.top_radius = 0.72
			cm.bottom_radius = 0.72
			cm.height = 0.6
			t.mesh = cm
			t.rotation_degrees.z = 90
			t.material_override = _m("tire", Color(0.06, 0.06, 0.06), 0.95, 0.0)
			w.add_child(t)
			var r := MeshInstance3D.new()
			var rm := CylinderMesh.new()
			rm.top_radius = 0.42
			rm.bottom_radius = 0.42
			rm.height = 0.62
			r.mesh = rm
			r.rotation_degrees.z = 90
			r.material_override = _m("rim", Color(0.8, 0.8, 0.82), 0.25, 0.9)
			w.add_child(r)
			for k in range(5):
				_box(Vector3(0.64, 0.08, 0.14), Vector3(0, 0, 0), _m("lug", Color(0.15, 0.15, 0.16), 0.4, 0.8), w, Vector3(k * PI / 5, 0, 0))
			wheels.append(w)
	# turret with twin guns on the rear armour box
	turret = Node3D.new()
	turret.position = Vector3(0, 1.15, 1.0)
	add_child(turret)
	_box(Vector3(1.0, 0.35, 1.0), Vector3(0, 0.12, 0), steel, turret)
	_box(Vector3(0.7, 0.3, 0.8), Vector3(0, 0.42, 0.05), paint, turret)
	for s in [-1, 1]:
		var g := MeshInstance3D.new()
		var cm := CylinderMesh.new()
		cm.top_radius = 0.07
		cm.bottom_radius = 0.09
		cm.height = 1.3
		g.mesh = cm
		g.rotation_degrees.x = 90
		g.position = Vector3(s * 0.22, 0.42, -0.85)
		g.material_override = steel
		turret.add_child(g)
		guns.append(g)

func _setup_input() -> void:
	var binds := {
		"gas": [KEY_W, KEY_UP], "brake": [KEY_S, KEY_DOWN], "left": [KEY_A, KEY_LEFT], "right": [KEY_D, KEY_RIGHT],
		"handbrake": [KEY_SPACE], "reset": [KEY_R], "fire_key": [KEY_F],
	}
	for a in binds:
		if not InputMap.has_action(a):
			InputMap.add_action(a)
			for k in binds[a]:
				var ev := InputEventKey.new()
				ev.physical_keycode = k
				InputMap.action_add_event(a, ev)
	var pads := {"handbrake": JOY_BUTTON_A, "reset": JOY_BUTTON_Y}
	for a in pads:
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
	# inputs: keyboard plus controller (left stick steers, triggers drive)
	var throttle := Input.get_action_strength("gas") - Input.get_action_strength("brake")
	throttle += _pad_axis(JOY_AXIS_TRIGGER_RIGHT) - _pad_axis(JOY_AXIS_TRIGGER_LEFT)
	var steer := Input.get_action_strength("right") - Input.get_action_strength("left") + _pad_axis(JOY_AXIS_LEFT_X)
	throttle = clamp(throttle, -1.0, 1.0)
	steer = clamp(steer, -1.0, 1.0)
	var hb := Input.is_action_pressed("handbrake")
	var grounded := global_position.y < 1.6
	if grounded:
		var pull := engine_force * throttle
		if throttle < 0 and fs > 2.0:
			pull = engine_force * 1.6 * throttle          # brakes bite harder than the engine
		if abs(fs) > top_speed and sign(fs) == sign(throttle):
			pull = 0.0
		if throttle > 0 and fs < -0.5:
			pull = engine_force * 1.4 * throttle
		apply_central_force(fwd * pull)
		# side grip: kills sliding, less with the handbrake for big skids
		var g := grip * (0.25 if hb else 1.0)
		apply_central_force(-right * ls * mass * g * 0.5)
		if hb:
			apply_central_force(-fwd * fs * mass * 0.6)
		# steering scales with speed and flips in reverse
		var sf: float = clamp(abs(fs) / 6.0, 0.0, 1.0) * sign(fs if abs(fs) > 0.5 else 1.0)
		var want := -steer * steer_rate * sf * (1.35 if hb else 1.0)
		angular_velocity.y = lerp(angular_velocity.y, want, min(1.0, delta * 6.0))
	if Input.is_action_just_pressed("reset"):
		global_position = Vector3(global_position.x, 1.5, global_position.z)
		rotation = Vector3(0, rotation.y, 0)
		linear_velocity = Vector3.ZERO
		angular_velocity = Vector3.ZERO
	# wheels roll with the ground speed, fronts steer
	spin += fs * delta / 0.72
	for i in range(wheels.size()):
		var w: Node3D = wheels[i]
		w.rotation = Vector3(-spin, (steer * 0.45 if w.position.z < 0 else 0.0), 0)
	# the blade ploughs ahead: at speed, walls in front give way before the truck stops dead
	if fs > 4.0:
		var n: int = main.break_at(global_position + fwd * (3.6 + fs * 0.05) + Vector3(0, 0.8, 0), 1.4 + fs * 0.04, v * 0.14 + Vector3(0, 1.5, 0), fs * 0.3)
		if n > 0:
			linear_velocity *= maxf(0.8, 1.0 - n * 0.025)      # every wall we go through costs speed
	# smashing: anything we hit hard enough breaks around the contact point
	var st := PhysicsServer3D.body_get_direct_state(get_rid())
	if st:
		var speed := v.length()
		for i in range(st.get_contact_count()):
			var c := st.get_contact_collider_object(i)
			if c == null:
				continue
			var p := st.get_contact_collider_position(i)
			if c is RigidBody3D and c.is_in_group("piece"):
				# hitting fast smashes through; pushing on the gas grinds through slower
				var push := absf(throttle) * 0.22
				main.break_at(p, 0.9 + speed * 0.05, (v + fwd * 4.0 * throttle) * 0.12 + Vector3(0, 1.0, 0), speed * 0.35 + push)
			elif c is RigidBody3D and c.is_in_group("explosive") and speed > 6.0:
				main.hit_explosive(c, speed * 0.25)
				if c.freeze == false:
					c.apply_central_impulse(v.normalized() * speed * 120.0)
	_aim_and_fire(delta)

func _aim_and_fire(delta: float) -> void:
	# aim with the mouse on the ground, or the right stick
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
	turret.rotation.y = lerp_angle(turret.rotation.y, atan2(-local.x, -local.z), min(1.0, delta * 14.0))
	fire_t -= delta
	var firing := Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) or Input.is_action_pressed("fire_key") or Input.is_joy_button_pressed(0, JOY_BUTTON_RIGHT_SHOULDER)
	if firing and fire_t <= 0.0:
		fire_t = 0.075
		gun_side = -gun_side
		var g: MeshInstance3D = guns[0 if gun_side < 0 else 1]
		var from := g.global_position + (-g.global_transform.basis.y) * 0.0
		var dir := (-turret.global_transform.basis.z).normalized()
		dir = (dir + Vector3(randf_range(-0.03, 0.03), 0, randf_range(-0.03, 0.03))).normalized()
		from = turret.global_position + Vector3(0, 0.42, 0) + turret.global_transform.basis.x * 0.22 * gun_side + dir * 1.4
		var q := PhysicsRayQueryParameters3D.create(from, from + dir * 70.0)
		q.exclude = [get_rid()]
		var res := get_world_3d().direct_space_state.intersect_ray(q)
		var end := from + dir * 70.0
		if res:
			end = res.position
			var c = res.collider
			if c is RigidBody3D and c.is_in_group("piece"):
				main.damage_piece(c, 1.0, dir * c.mass * 2.0, end)
			elif c is RigidBody3D and c.is_in_group("explosive"):
				main.hit_explosive(c, 1.0)
			main.impact(end)
		main.tracer(from, end)
		main.muzzle(from, dir)
		main.shake = max(main.shake, 0.08)
