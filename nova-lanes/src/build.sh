#!/bin/bash
# joins the parts into ../index.html
cd "$(dirname "$0")"
python3 - <<'P'
p1=open('p1.html').read().replace('/*FONTS*/',open('fonts.css').read())
js=''.join(open(f).read()+'\n' for f in ['a_core.js','b_world.js','c_ships.js','d_fx.js','e_cap.js','e_loot.js','e_rocks.js','e_weapons.js','m_events.js','n_bases.js','j_voice.js','f_game.js','g_play.js','h_ui.js','l_hangar.js','o_rep.js','k_story.js','i_loop.js'])
open('../index.html','w').write(p1+js+'</script>\n</body>\n</html>\n')
open('/tmp/nl_mod.mjs','w').write(js)
P
