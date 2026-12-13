// Bundles content/ into one JS constant for the single-file game. Used by tools/build.sh.
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'content');
const read = f => JSON.parse(fs.readFileSync(path.join(dir, f)));
const students = {};
for (const f of fs.readdirSync(path.join(dir, 'students')).filter(f => f.endsWith('.json')).sort()) {
  const s = read('students/' + f); students[s.id] = s;
}
const data = { scenario: read('scenario.json'), questions: read('questions.json').sets, students };
process.stdout.write('\n/* ===== STORY CONTENT (generated from content/ by tools/embed-content.js; do not edit here) ===== */\nconst STORY_DATA = ' + JSON.stringify(data).replace(/<\//g, '<\\/') + ';\n');
