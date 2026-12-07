extends Node
# Game: the car roster, the save file, money, upgrades and settings. Loaded once and kept for the whole run.

const SAVE := "user://wreck_rally_save.json"
const CLASS := ["D", "C", "B", "A", "S"]
const CLASS_COL := [Color(0.55, 0.58, 0.62), Color(0.2, 0.62, 0.32), Color(0.2, 0.45, 0.85), Color(0.55, 0.3, 0.85), Color(0.95, 0.65, 0.1)]
const TRAITS := {
	"luck": ["Lucky", "Cash pickups pay double"], "guns": ["Trigger Happy", "Guns fire 25% faster"],
	"ram": ["Battering Ram", "Ramming does 50% more damage"], "slip": ["Slipstreamer", "Turns sharper at speed"],
	"fire": ["Afterburner", "Extra top speed"], "drift": ["Drift King", "Handbrake slides hold grip better"],
	"wall": ["Bull Bar", "Walls only do half damage"], "turbo": ["Turbo", "Faster off the line"],
	"blast": ["Blast Proof", "Explosions barely move it"],
}
# Wreck Rally's roster (the Hook, Thunder Bus, Juggernaut and Stretch are retired from the PC game)
const ROSTER := [
	{"id": "rustbucket", "name": "Rustbucket", "tr": "luck", "price": 0, "spd": 330, "acc": 260, "grip": 7.0, "hp": 100, "cls": 0, "col": "d42a1e", "blurb": "It runs. Mostly."},
	{"id": "gnat", "name": "Gnat", "tr": "drift", "price": 2000, "spd": 350, "acc": 330, "grip": 8.4, "hp": 80, "cls": 0, "col": "e3261b", "blurb": "Tiny, twitchy and made of tin."},
	{"id": "scoop", "name": "Scoop", "tr": "luck", "price": 3500, "spd": 350, "acc": 280, "grip": 7.1, "hp": 195, "cls": 1, "col": "f4c6d8", "blurb": "Plays one song. It does not know any other songs."},
	{"id": "stinger", "name": "Stinger", "tr": "guns", "price": 4000, "spd": 375, "acc": 300, "grip": 7.6, "hp": 125, "cls": 1, "col": "e3261b", "blurb": "Quick, light and angry."},
	{"id": "soccer-mom", "name": "Soccer Mom", "tr": "luck", "price": 5000, "spd": 365, "acc": 285, "grip": 7.2, "hp": 205, "cls": 1, "col": "7aa0c8", "blurb": "Nine cup holders. She does not trust any of the brakes."},
	{"id": "cabbie", "name": "Cabbie", "tr": "drift", "price": 6500, "spd": 385, "acc": 310, "grip": 7.8, "hp": 150, "cls": 1, "col": "ffd23f", "blurb": "The meter is running. The meter is always running."},
	{"id": "brick", "name": "Brick", "tr": "wall", "price": 7000, "spd": 360, "acc": 280, "grip": 7.0, "hp": 230, "cls": 1, "col": "c41c12", "blurb": "A delivery van with a grudge."},
	{"id": "mule", "name": "Mule", "tr": "ram", "price": 9000, "spd": 385, "acc": 305, "grip": 7.3, "hp": 215, "cls": 1, "col": "c48a2a", "blurb": "Hauls hay. Hauls cars. Mostly hauls."},
	{"id": "bulldog", "name": "Bulldog", "tr": "ram", "price": 12000, "spd": 405, "acc": 330, "grip": 7.4, "hp": 185, "cls": 2, "col": "c41c12", "blurb": "A truck that hits like a wall."},
	{"id": "dune-bug", "name": "Dune Bug", "tr": "slip", "price": 14000, "spd": 420, "acc": 400, "grip": 8.2, "hp": 130, "cls": 2, "col": "ff7a1a", "blurb": "Mostly roll cage. Some car."},
	{"id": "switchblade", "name": "Switchblade", "tr": "drift", "price": 16000, "spd": 425, "acc": 375, "grip": 8.4, "hp": 140, "cls": 2, "col": "e8e8e8", "blurb": "Folds into corners like it owes them money."},
	{"id": "rattler", "name": "Rattler", "tr": "turbo", "price": 20000, "spd": 440, "acc": 400, "grip": 7.6, "hp": 165, "cls": 2, "col": "d42a1e", "blurb": "All engine, no manners."},
	{"id": "hearse", "name": "Hearse", "tr": "blast", "price": 25000, "spd": 430, "acc": 345, "grip": 7.9, "hp": 235, "cls": 3, "col": "1a1a1e", "blurb": "There is somebody in the back. Do not look in the back."},
	{"id": "fang", "name": "Fang", "tr": "slip", "price": 30000, "spd": 455, "acc": 385, "grip": 8.6, "hp": 155, "cls": 3, "col": "f0301f", "blurb": "Low, sharp and very fast."},
	{"id": "garbage-king", "name": "Garbage King", "tr": "wall", "price": 52000, "spd": 425, "acc": 330, "grip": 7.6, "hp": 390, "cls": 3, "col": "3f7a4a", "blurb": "Tuesday is his day. Every day is Tuesday."},
	{"id": "hellfire", "name": "Hellfire", "tr": "fire", "price": 70000, "spd": 510, "acc": 435, "grip": 9.2, "hp": 200, "cls": 4, "col": "b3120a", "blurb": "The fastest thing on four wheels."},
	{"id": "voidrunner", "name": "Voidrunner", "tr": "turbo", "price": 120000, "spd": 560, "acc": 470, "grip": 9.7, "hp": 225, "cls": 4, "col": "5b2bd8", "blurb": "Nobody built it. It was just in the garage one day."},
	{"id": "comet", "name": "Comet", "tr": "fire", "price": 160000, "spd": 585, "acc": 485, "grip": 9.9, "hp": 235, "cls": 4, "col": "f2f2f2", "blurb": "It has been to space. It will not talk about it."},
	{"id": "warhorse", "name": "Warhorse", "tr": "blast", "price": 185000, "spd": 520, "acc": 430, "grip": 8.6, "hp": 440, "cls": 4, "col": "4a5a3a", "blurb": "A tank that took a driving course and failed it on purpose."},
	{"id": "rocket-sled", "name": "Rocket Sled", "tr": "turbo", "price": 220000, "spd": 630, "acc": 500, "grip": 9.4, "hp": 210, "cls": 4, "col": "e3261b", "blurb": "Steering was added later. Reluctantly."},
	{"id": "phantom", "name": "Phantom", "tr": "slip", "price": 260000, "spd": 610, "acc": 520, "grip": 10.2, "hp": 260, "cls": 4, "col": "19c7d4", "blurb": "Nobody has seen it park. Nobody has seen it leave."},
]
const PAINTS := ["d42a1e", "ff7a1a", "ffd23f", "3fae4a", "19c7d4", "2f6fe0", "5b2bd8", "e05aa8", "f2f2f2", "8a8f96", "1a1a1e", "6b4a2e"]
const PAINT_PRICE := 250
const UPGRADES := [
	{"k": "engine", "name": "Engine", "max": 4, "base": 600, "desc": "More top speed and pull off the line."},
	{"k": "tires", "name": "Tires", "max": 4, "base": 500, "desc": "More grip and sharper steering."},
	{"k": "armor", "name": "Armor", "max": 4, "base": 700, "desc": "Take more punishment before you wreck."},
	{"k": "guns", "name": "Gun Damage", "max": 5, "base": 900, "desc": "Every level adds 30% damage to your twin hood guns."},
	{"k": "plow", "name": "Plow Power", "max": 4, "base": 800, "desc": "Smash through walls and keep more speed doing it."},
]

var data := {}

func _ready() -> void:
	load_game()
	apply_settings()

func defaults() -> Dictionary:
	return {"money": 10000000, "owned": ["rustbucket"], "car": "rustbucket", "paint": {}, "paint_owned": {}, "up": {},
		"best": {}, "smashed_total": 0, "settings": {"volume": 0.8, "fullscreen": true, "shadows": 2}}

func load_game() -> void:
	data = defaults()
	if FileAccess.file_exists(SAVE):
		var f := FileAccess.open(SAVE, FileAccess.READ)
		var j = JSON.parse_string(f.get_as_text())
		if j is Dictionary:
			for k in j:
				data[k] = j[k]
	# test money while the game is being built
	data.money = max(float(data.money), 10000000.0)

func save_game() -> void:
	var f := FileAccess.open(SAVE, FileAccess.WRITE)
	f.store_string(JSON.stringify(data))

func car_info(id: String) -> Dictionary:
	for c in ROSTER:
		if c.id == id:
			return c
	return ROSTER[0]

func car_index(id: String) -> int:
	for i in range(ROSTER.size()):
		if ROSTER[i].id == id:
			return i
	return 0

func owns(id: String) -> bool:
	return id in data.owned

func paint_of(id: String) -> Color:
	return Color("#" + String(data.paint.get(id, car_info(id).col)))

func up_level(id: String, k: String) -> int:
	return int(data.up.get(id, {}).get(k, 0))

func up_price(k: String, lvl: int) -> int:
	for u in UPGRADES:
		if u.k == k:
			return int(u.base * pow(2.0, lvl))
	return 0

func buy_car(id: String) -> bool:
	var c := car_info(id)
	if owns(id) or data.money < c.price:
		return false
	data.money -= c.price
	data.owned.append(id)
	data.car = id
	save_game()
	return true

func buy_upgrade(id: String, k: String) -> bool:
	var lvl := up_level(id, k)
	var mx := 4
	for u in UPGRADES:
		if u.k == k:
			mx = u.max
	if lvl >= mx:
		return false
	var p := up_price(k, lvl)
	if data.money < p:
		return false
	data.money -= p
	if not data.up.has(id):
		data.up[id] = {}
	data.up[id][k] = lvl + 1
	save_game()
	return true

func buy_paint(id: String, hex: String) -> bool:
	var key := id + ":" + hex
	if not data.paint_owned.get(key, false):
		if data.money < PAINT_PRICE:
			return false
		data.money -= PAINT_PRICE
		data.paint_owned[key] = true
	data.paint[id] = hex
	save_game()
	return true

# stats as 0..100 bars, including upgrades
func stats(id: String) -> Dictionary:
	var c := car_info(id)
	return {
		"Speed": clamp((c.spd - 300.0) / 3.6 + up_level(id, "engine") * 4.0, 5, 100),
		"Pull": clamp((c.acc - 240.0) / 3.0 + up_level(id, "engine") * 4.0, 5, 100),
		"Grip": clamp((c.grip - 6.5) * 25.0 + up_level(id, "tires") * 5.0, 5, 100),
		"Armor": clamp(c.hp / 4.6 + up_level(id, "armor") * 6.0, 5, 100),
	}

func add_money(n: int) -> void:
	data.money += n
	save_game()

func apply_settings() -> void:
	var s: Dictionary = data.settings
	AudioServer.set_bus_volume_db(0, linear_to_db(max(0.001, float(s.volume))))
	if not OS.has_feature("editor") and DisplayServer.get_name() != "headless":
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN if s.fullscreen else DisplayServer.WINDOW_MODE_MAXIMIZED)

func fmt_money(n: float) -> String:
	var s := str(int(n))
	var out := ""
	var k := 0
	for i in range(s.length() - 1, -1, -1):
		out = s[i] + out
		k += 1
		if k % 3 == 0 and i > 0:
			out = "," + out
	return "$" + out
