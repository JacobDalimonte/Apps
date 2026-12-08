#!/bin/bash
# joins the parts into ../index.html
cd "$(dirname "$0")"
python3 - <<'P'
p1=open('p1.html').read().replace('/*FONTS*/',open('fonts.css').read())
js=''.join(open(f).read()+'\n' for f in ['a_core.js','b_world.js','c_actors.js','d_fx.js','e_game.js','f_ui.js'])
open('../index.html','w').write(p1+js+'</script>\n</body>\n</html>\n')
open('/tmp/sf_mod.mjs','w').write(js)
P
node --check /tmp/sf_mod.mjs && echo SYNTAX_OK
