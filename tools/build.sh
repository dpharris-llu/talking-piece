#!/bin/sh
# Builds index.html from src/ and content/. Usage: sh tools/build.sh
set -e
R=$(cd "$(dirname "$0")/.." && pwd); S=$R/src
node "$R/tools/validate-content.js" >/dev/null || { node "$R/tools/validate-content.js"; exit 1; }
node "$R/tools/embed-content.js" > "$S/4c_story_data.js"
cat "$S/1_head.html" "$S/2_data.js" "$S/3_world.js" "$S/4_scenes.js" "$S/4a_precon.js" "$S/4b_visual.js" "$S/4c_story_data.js" "$S/4d_story.js" "$S/5_ui.js" "$S/6_save.js" > "$R/index.html"
sed -n '/<script>/,/<\/script>/p' "$R/index.html" | sed '1d;$d' > /tmp/tp-check.js && node --check /tmp/tp-check.js && rm -f /tmp/tp-check.js
wc -c "$R/index.html"
