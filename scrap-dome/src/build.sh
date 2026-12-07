#!/bin/bash
# joins the parts into ../index.html
cd "$(dirname "$0")"
python3 - <<'P'
p1=open('p1.html').read().replace('/*FONTS*/',open('fonts.css').read())
js=''.join(open(f).read()+'\n' for f in ['a_core.js','b_world.js','c_cars.js','d_fx.js','h_v8.js','j_wpn.js','i_city.js','k_shops.js','e_game.js','f_ui.js','g_loop.js'])
vox=open('voxi.txt').read().strip().replace('const VOXI=','')
js=js.replace('/*VOXI*/{}',vox)
js=js.replace('/*FXI*/{}',open('sfx.json').read())
import hashlib
v=hashlib.md5(open('../w3.js','rb').read()).hexdigest()[:8]
js=js.replace("import './w3.js';","import './w3.js?v="+v+"';")
open('../index.html','w').write(p1+js+'</script>\n</body>\n</html>\n')
open('/tmp/sd_mod.mjs','w').write(js)
P
