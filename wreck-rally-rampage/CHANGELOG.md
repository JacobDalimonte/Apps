# Wreck Rally Rampage (PC) Changelog

Versions stay below 1.0 until Jacob says it is ready.

## 0.2.0 — 2026-12-12 · More To Smash, Built The XCOM Way
- Two new back lanes, Market Lane (south) and Lot Row (north), joined to the cross street.
- New smash zones along them:
  - Two long picket fences, one down each lane.
  - Six market stalls with striped awnings, counters, fruit boxes and crates.
  - A strip mall with three shop fronts. The glass, brick piers and lit sign bands all break, and the car can burst in through the shelves and goods.
  - A car wash with a green canopy and spinning-brush columns.
  - A car lot of six sports cars, pennant strings and a glass sales hut.
  - Two more glass bus shelters on the cross street.
- How the new zones break (XCOM style): while intact, each material is drawn as one batch. When a piece breaks, it is swapped for 1 to 6 pre-cut shards from a fixed pool of 96 bodies. After about 3.5 s, shards settle into static rubble that is still drawn, and the bodies go back to the pool. The number of moving pieces stays capped however much you smash.
- The lane surfaces, lines, the mall's back room and the lot pads are merged into one batch per material.
- Parked cars around town are now sports and sleek cars only (Stinger, Switchblade, Rattler, Fang, Hellfire, Voidrunner, Comet).
- Measured on the same 60 s `KD_PERF` route (Godot 4.5.1, Compatibility renderer under xvfb, 640×360). Software rendering, so draw counts are meaningful but fps is not.

  | | Draw calls (median / worst) | Primitives (median / worst) | Pieces smashed | Loose pieces (median / worst) |
  |---|---|---|---|---|
  | 0.1.0 | 2113 / 3979 | 666k / 1.30M | 105 | 10 / 33 |
  | 0.2.0 | 2230 / 4115 | 757k / 1.36M | 256 | 39 / 97 (capped) |

  About 600 new breakable pieces cost about 5% more draw calls. Most draw calls still come from the houses, which use one mesh per piece; converting them to the same batching is the next step.
- Test hook: `KD_PERF=<seconds>` drives a fixed route through every zone with the guns firing, then prints draw calls, primitives, objects, loose pieces and fps.

## 0.1.0 — 2026-12-07 · First Test Block
- Top-down town where houses, fences, trees, lamps and signs break, plus a shop, a gas station, explosives, a garage and menus (see README).
