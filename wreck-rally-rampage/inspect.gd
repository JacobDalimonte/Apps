extends SceneTree
func _init() -> void:
	var ps: PackedScene = load("res://cars/car_rattler.glb")
	var n := ps.instantiate()
	_walk(n, 0)
	quit()
func _walk(n: Node, d: int) -> void:
	if d < 4:
		var s := "  ".repeat(d) + n.name + " " + n.get_class()
		if n is Node3D: s += " pos " + str((n as Node3D).position.snapped(Vector3(0.01,0.01,0.01)))
		if n.has_meta("extras"): s += " EXTRAS"
		if n is MeshInstance3D:
			var m: Mesh = n.mesh
			var mats := []
			for i in m.get_surface_count(): mats.append(m.surface_get_material(i).resource_name if m.surface_get_material(i) else "-")
			s += " mats " + str(mats) + " aabb " + str(m.get_aabb())
		print(s)
	for c in n.get_children(): _walk(c, d + 1)
