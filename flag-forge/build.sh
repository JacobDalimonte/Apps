#!/bin/sh
# Joins the parts into index.html
cd "$(dirname "$0")"
{ cat src/part1.html; printf '<script src="lib/three.min.js"></script>\n<script>\n{\n'; cat src/icons.js src/core.js src/sky.js src/world.js src/scene3d.js src/ui.js; printf '}\n</script>\n</body>\n</html>\n'; } > index.html
