extends Node3D
# Title screen and Garage, in Wreck Rally's style: a lit showroom turntable on the left, slanted tabs and panels on the right.

const RED := Color(0.89, 0.15, 0.11)
const CYAN := Color(0.37, 0.89, 0.95)
const GOLD := Color(1.0, 0.75, 0.2)
const PANEL := Color(0.06, 0.08, 0.1, 0.88)
const INK := Color(0.93, 0.95, 0.97)
const MUTED := Color(0.62, 0.68, 0.74)

var G
var ui: Control
var font_title: FontFile
var font_body: FontFile
var font_bold: FontFile
var turntable: Node3D
var show_model: Node3D
var show_id := ""
var preview_paint := ""
var cars_i := 0
var tab := "race"
var title_mode := true
var money_lbl: Label
var content: Control
var tab_btns := {}
var up_sel := "engine"
var cam: Camera3D
var spin := 0.0

func _ready() -> void:
	G = get_node("/root/Game")
	font_title = load("res://fonts/RussoOne.woff2")
	font_body = load("res://fonts/Barlow-600.woff2")
	font_bold = load("res://fonts/Barlow-800.woff2")
	_stage()
	cars_i = G.car_index(G.data.car)
	_show_car(G.data.car)
	_build_title()

# ---------------------------------------------------------------- the 3D showroom
func _stage() -> void:
	var we := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.05, 0.055, 0.07)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.35, 0.38, 0.45)
	env.ambient_light_energy = 0.6
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.glow_enabled = true
	env.glow_intensity = 0.8
	env.glow_hdr_threshold = 1.0
	env.ssao_enabled = true
	env.fog_enabled = true
	env.fog_light_color = Color(0.05, 0.055, 0.07)
	env.fog_density = 0.02
	we.environment = env
	add_child(we)
	cam = Camera3D.new()
	cam.fov = 32
	add_child(cam)
	cam.position = Vector3(5.6, 2.6, 8.8)
	cam.look_at(Vector3(3.4, 0.6, 0), Vector3.UP)
	# floor with a glowing ring like Wreck Rally's showroom
	var floor_ := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(60, 60)
	floor_.mesh = pm
	var fm := StandardMaterial3D.new()
	fm.albedo_color = Color(0.08, 0.085, 0.1)
	fm.roughness = 0.25
	fm.metallic = 0.4
	floor_.material_override = fm
	add_child(floor_)
	turntable = Node3D.new()
	add_child(turntable)
	var disc := MeshInstance3D.new()
	var cm := CylinderMesh.new()
	cm.top_radius = 3.6
	cm.bottom_radius = 3.7
	cm.height = 0.12
	disc.mesh = cm
	var dm := StandardMaterial3D.new()
	dm.albedo_color = Color(0.11, 0.12, 0.14)
	dm.roughness = 0.35
	dm.metallic = 0.6
	disc.material_override = dm
	disc.position.y = 0.06
	turntable.add_child(disc)
	var ring := MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 3.62
	tm.outer_radius = 3.78
	ring.mesh = tm
	var rm := StandardMaterial3D.new()
	rm.albedo_color = RED
	rm.emission_enabled = true
	rm.emission = RED
	rm.emission_energy_multiplier = 3.0
	ring.material_override = rm
	ring.position.y = 0.1
	add_child(ring)
	for p in [[Vector3(-4, 6, 5), Color(1, 0.95, 0.9), 2.2], [Vector3(5, 4, -4), Color(0.6, 0.8, 1.0), 1.4], [Vector3(0, 3, -6), Color(1.0, 0.3, 0.2), 1.2]]:
		var sl := SpotLight3D.new()
		sl.position = p[0]
		sl.light_color = p[1]
		sl.light_energy = p[2] * 8.0
		sl.spot_range = 20
		sl.spot_angle = 40
		sl.shadow_enabled = true
		add_child(sl)
		sl.look_at(Vector3(0, 0.5, 0), Vector3.UP)

func _show_car(id: String, paint := "") -> void:
	if show_model:
		show_model.queue_free()
	show_id = id
	var ps: PackedScene = load("res://cars/car_%s.glb" % id)
	show_model = ps.instantiate()
	turntable.add_child(show_model)
	show_model.position.y = 0.12
	var col: Color = Color("#" + paint) if paint != "" else G.paint_of(id)
	for c in _all(show_model):
		if c.name.begins_with("opt_") or c.name.begins_with("A_"):
			if c is Node3D:
				c.visible = false
		elif c is MeshInstance3D:
			_paint(c, col)

func _all(n: Node) -> Array:
	var out := []
	for c in n.get_children():
		out.append(c)
		out.append_array(_all(c))
	return out

func _paint(mi: MeshInstance3D, col: Color) -> void:
	var m := mi.mesh
	for i in range(m.get_surface_count()):
		var sm: Material = m.surface_get_material(i)
		if sm == null or not (sm is StandardMaterial3D):
			continue
		var nm := String(sm.resource_name).get_slice(".", 0)
		if nm in ["paint", "paintT", "kitP"]:
			var d: StandardMaterial3D = sm.duplicate()
			d.albedo_color = col
			d.metallic = 0.5
			d.roughness = 0.25
			d.clearcoat_enabled = true
			d.clearcoat = 0.8
			mi.set_surface_override_material(i, d)
		elif nm == "glassX":
			var d2: StandardMaterial3D = sm.duplicate()
			d2.albedo_color = Color(0.05, 0.08, 0.11)
			d2.roughness = 0.05
			d2.metallic = 0.7
			d2.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED
			mi.set_surface_override_material(i, d2)

func _process(delta: float) -> void:
	spin += delta * 0.35
	turntable.rotation.y = spin
	# title shows the car centred; the garage moves it left of the panel
	var want := Vector3(5.6, 2.6, 8.8) if not title_mode else Vector3(0.0, 2.4, 9.6)
	var look := Vector3(3.4, 0.6, 0) if not title_mode else Vector3(0, 0.7, 0)
	cam.position = cam.position.lerp(want, min(1.0, delta * 4.0))
	cam.look_at(cam.position.lerp(look, 1.0), Vector3.UP)
	if money_lbl:
		money_lbl.text = G.fmt_money(G.data.money)

# ---------------------------------------------------------------- styling helpers
func _box(col: Color, skew := 0.0, radius := 4, border := Color(0, 0, 0, 0)) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = col
	sb.skew = Vector2(skew, 0)
	sb.set_corner_radius_all(radius)
	sb.content_margin_left = 18
	sb.content_margin_right = 18
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	if border.a > 0:
		sb.border_color = border
		sb.set_border_width_all(2)
	return sb

func _label(text: String, size: int, col := INK, font: FontFile = null) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_override("font", font if font else font_body)
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	return l

func _btn(text: String, cb: Callable, col := Color(0.15, 0.17, 0.2), size := 26, w := 0) -> Button:
	var b := Button.new()
	b.text = text
	b.add_theme_font_override("font", font_title)
	b.add_theme_font_size_override("font_size", size)
	b.add_theme_color_override("font_color", INK)
	b.add_theme_color_override("font_hover_color", Color(1, 1, 1))
	b.add_theme_color_override("font_disabled_color", Color(0.5, 0.52, 0.55))
	b.add_theme_stylebox_override("normal", _box(col, -0.25))
	b.add_theme_stylebox_override("hover", _box(col.lightened(0.15), -0.25))
	b.add_theme_stylebox_override("pressed", _box(col.darkened(0.2), -0.25))
	b.add_theme_stylebox_override("focus", _box(Color(0, 0, 0, 0), -0.25, 4, CYAN))
	b.add_theme_stylebox_override("disabled", _box(Color(0.12, 0.13, 0.15), -0.25))
	if w > 0:
		b.custom_minimum_size.x = w
	b.pressed.connect(cb)
	return b

func _clear_ui() -> void:
	if ui:
		ui.queue_free()
	ui = Control.new()
	ui.set_anchors_preset(Control.PRESET_FULL_RECT)
	var cl := CanvasLayer.new()
	add_child(cl)
	cl.add_child(ui)
	money_lbl = null

# ---------------------------------------------------------------- title
func _build_title() -> void:
	title_mode = true
	_clear_ui()
	var vb := VBoxContainer.new()
	vb.set_anchors_preset(Control.PRESET_CENTER_TOP)
	vb.position = Vector2(-480, 60)
	vb.custom_minimum_size = Vector2(960, 0)
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	ui.add_child(vb)
	var t := _label("WRECK RALLY", 120, RED, font_title)
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	t.add_theme_constant_override("outline_size", 14)
	t.add_theme_color_override("font_outline_color", Color(0.1, 0.02, 0.02))
	vb.add_child(t)
	var s := _label("Everything breaks. Except you. Mostly.", 28, MUTED)
	s.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(s)
	var hb := HBoxContainer.new()
	hb.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	hb.position = Vector2(-470, -150)
	hb.add_theme_constant_override("separation", 28)
	ui.add_child(hb)
	var play := _btn("PLAY", _build_garage, RED, 40, 300)
	hb.add_child(play)
	hb.add_child(_btn("SETTINGS", func(): _build_garage(); _set_tab("settings"), Color(0.15, 0.17, 0.2), 32, 280))
	hb.add_child(_btn("QUIT", func(): get_tree().quit(), Color(0.15, 0.17, 0.2), 32, 200))
	play.grab_focus()

# ---------------------------------------------------------------- garage
func _build_garage() -> void:
	title_mode = false
	_clear_ui()
	# top bar
	var top := HBoxContainer.new()
	top.position = Vector2(40, 24)
	top.size = Vector2(1520, 70)
	top.add_theme_constant_override("separation", 18)
	ui.add_child(top)
	var g := _label("GARAGE", 64, INK, font_title)
	g.add_theme_constant_override("outline_size", 8)
	g.add_theme_color_override("font_outline_color", RED.darkened(0.5))
	top.add_child(g)
	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top.add_child(sp)
	var mp := PanelContainer.new()
	mp.add_theme_stylebox_override("panel", _box(PANEL, -0.2))
	money_lbl = _label("", 38, Color(0.55, 0.95, 0.35), font_title)
	mp.add_child(money_lbl)
	top.add_child(mp)
	top.add_child(_btn("MENU", _build_title, Color(0.15, 0.17, 0.2), 30))
	# red rule under the bar
	var rule := ColorRect.new()
	rule.color = RED
	rule.position = Vector2(40, 104)
	rule.size = Vector2(1520, 4)
	ui.add_child(rule)
	# tabs
	var tabs := HBoxContainer.new()
	tabs.position = Vector2(860, 124)
	tabs.add_theme_constant_override("separation", 10)
	ui.add_child(tabs)
	tab_btns.clear()
	for t in [["race", "RACE"], ["cars", "CARS"], ["upgrades", "UPGRADES"], ["settings", "SETTINGS"]]:
		var b := _btn(t[1], _set_tab.bind(t[0]), Color(0.15, 0.17, 0.2), 24)
		b.custom_minimum_size = Vector2(160, 54)
		tabs.add_child(b)
		tab_btns[t[0]] = b
	content = PanelContainer.new()
	content.position = Vector2(860, 196)
	content.size = Vector2(700, 670)
	(content as PanelContainer).add_theme_stylebox_override("panel", _box(PANEL, 0.0, 6))
	ui.add_child(content)
	_set_tab(tab)

func _set_tab(t: String) -> void:
	tab = t
	for k in tab_btns:
		var on: bool = k == t
		var col: Color = (RED if k == "race" else Color(0.92, 0.9, 0.85)) if on else Color(0.15, 0.17, 0.2)
		var b: Button = tab_btns[k]
		b.add_theme_stylebox_override("normal", _box(col, -0.25))
		b.add_theme_color_override("font_color", Color(0.08, 0.08, 0.1) if on and k != "race" else INK)
	for c in content.get_children():
		c.queue_free()
	preview_paint = ""
	if t != "cars":
		_show_car(G.data.car)
	match t:
		"race": _tab_race()
		"cars": _tab_cars()
		"upgrades": _tab_upgrades()
		"settings": _tab_settings()

func _vbox(sep := 12) -> VBoxContainer:
	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", sep)
	content.add_child(vb)
	return vb

func _tab_race() -> void:
	var vb := _vbox(14)
	vb.add_child(_label("SCRAP CITY", 22, CYAN, font_title))
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", _box(Color(0.12, 0.05, 0.05, 0.9), 0.0, 6, RED))
	var cv := VBoxContainer.new()
	card.add_child(cv)
	cv.add_child(_label("ELM STREET RAMPAGE", 40, RED, font_title))
	var d := _label("Flatten the marked buildings. Walls, roofs, fences, trees, lamps, cars: it all comes apart. The gas station goes up like a bomb.", 22, INK)
	d.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	cv.add_child(d)
	var r := _label("Pays $5 a piece, $250 a blast and $1,500 a building.", 22, GOLD)
	cv.add_child(r)
	vb.add_child(card)
	for m in [["STORY LADDER", "Rivals, worlds and bosses. Coming in the next build."], ["ARCADE RACES", "Circuits with guns. Coming soon."]]:
		var c2 := PanelContainer.new()
		c2.add_theme_stylebox_override("panel", _box(Color(0.1, 0.11, 0.13, 0.9), 0.0, 6))
		var v2 := VBoxContainer.new()
		c2.add_child(v2)
		v2.add_child(_label(m[0], 28, MUTED, font_title))
		v2.add_child(_label(m[1], 20, MUTED))
		vb.add_child(c2)
	var sp := Control.new()
	sp.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(sp)
	var car_l := _label("Driving: " + G.car_info(G.data.car).name, 22, MUTED)
	vb.add_child(car_l)
	var go := _btn("SMASH IT", _start_city, RED, 44)
	go.custom_minimum_size = Vector2(0, 84)
	vb.add_child(go)
	go.grab_focus()

func _start_city() -> void:
	G.save_game()
	get_tree().change_scene_to_file("res://main.tscn")

func _tab_cars() -> void:
	var id: String = G.ROSTER[cars_i].id
	var c: Dictionary = G.car_info(id)
	_show_car(id, preview_paint)
	var vb := _vbox(10)
	var head := HBoxContainer.new()
	head.add_theme_constant_override("separation", 14)
	vb.add_child(head)
	var badge := PanelContainer.new()
	badge.add_theme_stylebox_override("panel", _box(G.CLASS_COL[c.cls], -0.2))
	badge.add_child(_label(G.CLASS[c.cls], 40, Color(1, 1, 1), font_title))
	head.add_child(badge)
	var nv := VBoxContainer.new()
	nv.add_child(_label(String(c.name).to_upper(), 44, INK, font_title))
	var tr: Array = G.TRAITS[c.tr]
	nv.add_child(_label("%s: %s" % [tr[0], tr[1]], 20, GOLD))
	head.add_child(nv)
	var bl := _label(c.blurb, 22, MUTED)
	bl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vb.add_child(bl)
	var st: Dictionary = G.stats(id)
	for k in st:
		var row := HBoxContainer.new()
		var l := _label(k.to_upper(), 20, MUTED, font_bold)
		l.custom_minimum_size.x = 110
		row.add_child(l)
		var bar := ProgressBar.new()
		bar.max_value = 100
		bar.value = st[k]
		bar.show_percentage = false
		bar.custom_minimum_size = Vector2(440, 18)
		bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		var bg := StyleBoxFlat.new()
		bg.bg_color = Color(0.15, 0.16, 0.18)
		var fg := StyleBoxFlat.new()
		fg.bg_color = RED
		bar.add_theme_stylebox_override("background", bg)
		bar.add_theme_stylebox_override("fill", fg)
		row.add_child(bar)
		row.add_child(_label(" %d" % int(st[k]), 20, INK, font_bold))
		vb.add_child(row)
	# paint swatches
	vb.add_child(_label("PAINT", 20, CYAN, font_title))
	var sw := HBoxContainer.new()
	sw.add_theme_constant_override("separation", 6)
	vb.add_child(sw)
	for hex in G.PAINTS:
		var b := Button.new()
		b.custom_minimum_size = Vector2(46, 40)
		var cur: bool = (preview_paint if preview_paint != "" else G.data.paint.get(id, c.col)) == hex
		b.add_theme_stylebox_override("normal", _box(Color("#" + hex), -0.2, 3, CYAN if cur else Color(0, 0, 0, 0)))
		b.add_theme_stylebox_override("hover", _box(Color("#" + hex).lightened(0.2), -0.2, 3, Color(1, 1, 1)))
		b.add_theme_stylebox_override("focus", _box(Color("#" + hex), -0.2, 3, Color(1, 1, 1)))
		b.pressed.connect(func(): preview_paint = hex; _set_tab_keep())
		sw.add_child(b)
	var sp := Control.new()
	sp.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(sp)
	# bottom: arrows, price, buy/drive
	var bot := HBoxContainer.new()
	bot.add_theme_constant_override("separation", 12)
	vb.add_child(bot)
	bot.add_child(_btn("<", func(): cars_i = (cars_i - 1 + G.ROSTER.size()) % G.ROSTER.size(); preview_paint = ""; _set_tab_keep(), Color(0.15, 0.17, 0.2), 30, 70))
	bot.add_child(_btn(">", func(): cars_i = (cars_i + 1) % G.ROSTER.size(); preview_paint = ""; _set_tab_keep(), Color(0.15, 0.17, 0.2), 30, 70))
	var main_btn: Button
	if not G.owns(id):
		bot.add_child(_label("  " + G.fmt_money(c.price) + "  ", 32, Color(0.55, 0.95, 0.35), font_title))
		main_btn = _btn("BUY", func(): if G.buy_car(id): _set_tab_keep(), RED, 32)
		main_btn.disabled = G.data.money < c.price
	elif preview_paint != "" and preview_paint != G.data.paint.get(id, c.col):
		var owned_paint: bool = G.data.paint_owned.get(id + ":" + preview_paint, false)
		main_btn = _btn("USE PAINT" if owned_paint else "BUY PAINT  $250", func(): if G.buy_paint(id, preview_paint): preview_paint = ""; _set_tab_keep(), RED, 28)
	elif G.data.car == id:
		main_btn = _btn("DRIVING", func(): pass, Color(0.2, 0.35, 0.22), 30)
	else:
		main_btn = _btn("DRIVE THIS CAR", func(): G.data.car = id; G.save_game(); _set_tab_keep(), RED, 30)
	main_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	main_btn.custom_minimum_size.y = 70
	bot.add_child(main_btn)
	main_btn.grab_focus()

func _set_tab_keep() -> void:
	var keep: String = preview_paint
	for c in content.get_children():
		c.queue_free()
	preview_paint = keep
	match tab:
		"cars": _tab_cars()
		"upgrades": _tab_upgrades()
		"settings": _tab_settings()
		_: _tab_race()

func _tab_upgrades() -> void:
	var id: String = G.data.car
	var vb := _vbox(10)
	vb.add_child(_label(G.car_info(id).name.to_upper() + " LOADOUT", 30, INK, font_title))
	var first: Button = null
	for u in G.UPGRADES:
		var lvl: int = G.up_level(id, u.k)
		var b := Button.new()
		b.custom_minimum_size = Vector2(0, 62)
		var on: bool = up_sel == u.k
		b.add_theme_stylebox_override("normal", _box(Color(0.12, 0.2, 0.24) if on else Color(0.1, 0.11, 0.13), 0.0, 4, CYAN if on else Color(0, 0, 0, 0)))
		b.add_theme_stylebox_override("hover", _box(Color(0.14, 0.22, 0.27), 0.0, 4, CYAN))
		b.add_theme_stylebox_override("focus", _box(Color(0.14, 0.22, 0.27), 0.0, 4, CYAN))
		b.pressed.connect(func(): up_sel = u.k; _set_tab_keep())
		var hb := HBoxContainer.new()
		hb.set_anchors_preset(Control.PRESET_FULL_RECT)
		hb.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var nl := _label("  " + u.name, 26, INK, font_title)
		nl.custom_minimum_size.x = 300
		nl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		hb.add_child(nl)
		var pips := ""
		for i in range(u.max):
			pips += "■ " if i < lvl else "□ "
		var pl := _label(pips, 24, CYAN)
		pl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		pl.custom_minimum_size.x = 200
		hb.add_child(pl)
		var pr := _label("MAX" if lvl >= u.max else G.fmt_money(G.up_price(u.k, lvl)), 24, GOLD if lvl >= u.max else Color(0.55, 0.95, 0.35), font_bold)
		pr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		hb.add_child(pr)
		b.add_child(hb)
		vb.add_child(b)
		if on:
			first = b
	var info: Dictionary = G.UPGRADES[0]
	for u in G.UPGRADES:
		if u.k == up_sel:
			info = u
	var d := _label(info.desc + " Every car keeps its own parts.", 22, MUTED)
	d.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vb.add_child(d)
	var sp := Control.new()
	sp.size_flags_vertical = Control.SIZE_EXPAND_FILL
	vb.add_child(sp)
	var lvl2: int = G.up_level(id, info.k)
	var buy := _btn("MAXED OUT" if lvl2 >= info.max else "BUY " + info.name.to_upper() + "  " + G.fmt_money(G.up_price(info.k, lvl2)), func(): if G.buy_upgrade(id, info.k): _set_tab_keep(), RED, 28)
	buy.disabled = lvl2 >= info.max or G.data.money < G.up_price(info.k, lvl2)
	buy.custom_minimum_size.y = 70
	vb.add_child(buy)
	if first:
		first.grab_focus()

func _tab_settings() -> void:
	var vb := _vbox(16)
	var s: Dictionary = G.data.settings
	vb.add_child(_label("SETTINGS", 30, INK, font_title))
	var vr := HBoxContainer.new()
	var vl := _label("Volume", 24, INK)
	vl.custom_minimum_size.x = 200
	vr.add_child(vl)
	var sl := HSlider.new()
	sl.min_value = 0
	sl.max_value = 1
	sl.step = 0.05
	sl.value = s.volume
	sl.custom_minimum_size = Vector2(380, 30)
	sl.value_changed.connect(func(v): s.volume = v; G.apply_settings(); G.save_game())
	vr.add_child(sl)
	vb.add_child(vr)
	var fs := CheckButton.new()
	fs.text = "Full Screen"
	fs.add_theme_font_override("font", font_body)
	fs.add_theme_font_size_override("font_size", 24)
	fs.button_pressed = s.fullscreen
	fs.toggled.connect(func(v): s.fullscreen = v; G.apply_settings(); G.save_game())
	vb.add_child(fs)
	var sh := HBoxContainer.new()
	var shl := _label("Shadows", 24, INK)
	shl.custom_minimum_size.x = 200
	sh.add_child(shl)
	for q in [[0, "Low"], [1, "Medium"], [2, "High"]]:
		var b := _btn(q[1], func(): s.shadows = q[0]; G.save_game(); _set_tab_keep(), RED if int(s.shadows) == q[0] else Color(0.15, 0.17, 0.2), 20, 120)
		sh.add_child(b)
	vb.add_child(sh)
	vb.add_child(_label("CONTROLS", 22, CYAN, font_title))
	var ctl := _label("Drive: W A S D, or triggers and left stick\nAim: mouse, or right stick\nFire: left click, or RB\nHandbrake: Space, or A\nReset car: R, or Y\nPause: Esc, or Start", 22, MUTED)
	vb.add_child(ctl)
	vb.add_child(_label("CREDITS", 22, CYAN, font_title))
	var cr := _label("Effects by Kenney (kenney.nl, CC0). Sounds from the Superpowers asset packs (CC0). Russo One and Barlow fonts (SIL Open Font License). Cars from Wreck Rally.", 18, MUTED)
	cr.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vb.add_child(cr)

func _unhandled_input(ev: InputEvent) -> void:
	if title_mode:
		return
	if ev.is_action_pressed("ui_cancel"):
		_build_title()
	if tab == "cars":
		if ev is InputEventKey and ev.pressed and not ev.echo:
			if ev.keycode == KEY_Q:
				cars_i = (cars_i - 1 + G.ROSTER.size()) % G.ROSTER.size()
				preview_paint = ""
				_set_tab_keep()
			elif ev.keycode == KEY_E:
				cars_i = (cars_i + 1) % G.ROSTER.size()
				preview_paint = ""
				_set_tab_keep()

# test hook: KD_MENU_SHOT=<dir> saves the title and every Garage tab
var _shot_t := 0.0
var _shot_i := 0
func _physics_process(delta: float) -> void:
	var dir := OS.get_environment("KD_MENU_SHOT")
	if dir == "":
		return
	_shot_t += delta
	var plan := [[1.5, "title", func(): pass], [3.0, "race", func(): _build_garage()], [4.5, "cars", func(): _set_tab("cars")], [6.0, "cars2", func(): cars_i = 15; preview_paint = "19c7d4"; _set_tab_keep()], [7.5, "upgrades", func(): _set_tab("upgrades")], [9.0, "settings", func(): _set_tab("settings")]]
	if _shot_i < plan.size() and _shot_t > plan[_shot_i][0]:
		get_viewport().get_texture().get_image().save_png(dir + "/" + plan[_shot_i][1] + ".png")
		_shot_i += 1
		if _shot_i < plan.size():
			plan[_shot_i][2].call()
	if _shot_i >= plan.size():
		get_tree().quit()
