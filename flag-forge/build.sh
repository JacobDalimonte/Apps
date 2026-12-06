#!/bin/sh
# Joins the parts into index.html
cd "$(dirname "$0")"
{ cat src/part1.html; printf '<script src="lib/three.min.js"></script>\n<script>\n{\n'; cat src/core.js src/sky.js src/part3.js; printf '}\n</script>\n</body>\n</html>\n'; } > index.html
