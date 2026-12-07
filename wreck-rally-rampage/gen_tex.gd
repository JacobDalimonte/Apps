extends SceneTree
# Run once at build time: paints every texture and saves albedo and normal PNGs into res://tex/
func _init() -> void:
	var T = load("res://tex.gd")
	DirAccess.make_dir_recursive_absolute("res://tex")
	for k in ["asphalt", "grass", "concrete", "brick", "siding", "shingle", "wood", "dirt", "metal", "bark", "leaves"]:
		var pair: Array = T.get_tex(k)
		pair[0].get_image().save_png("res://tex/%s.png" % k)
		pair[1].get_image().save_png("res://tex/%s_n.png" % k)
		print("tex ", k)
	quit()
