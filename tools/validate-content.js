// Checks every student file against the question bank and the locked facts.
// Usage: node tools/validate-content.js
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'content');
const scenario = JSON.parse(fs.readFileSync(path.join(dir, 'scenario.json')));
const bank = JSON.parse(fs.readFileSync(path.join(dir, 'questions.json'))).sets;
const factIds = new Set(scenario.facts.map(f => f.id));
const LEVELS = ['H', 'S', 'L'];
let problems = 0; const warn = (who, msg) => { problems++; console.log(`  ✗ ${who}: ${msg}`); };

for (const file of fs.readdirSync(path.join(dir, 'students')).filter(f => f.endsWith('.json'))) {
  const s = JSON.parse(fs.readFileSync(path.join(dir, 'students', file)));
  const who = s.id || file;
  if (!scenario.cast.students[s.id]) warn(who, 'not in the scenario cast');
  const qs = (s.questionSets || []).flatMap(k => bank[k] || (warn(who, `unknown question set ${k}`), []));
  const ids = new Set(qs.map(q => q.id));
  let total = 0;
  for (const q of qs) {
    const a = s.answers && s.answers[q.id];
    if (!a) { warn(who, `no answers for ${q.id} "${q.q}"`); continue; }
    for (const L of LEVELS) {
      if (!Array.isArray(a[L]) || a[L].length !== 2) { warn(who, `${q.id} needs ${L}: [first, pressed]`); continue; }
      a[L].forEach((t, i) => { if (!t || !t.trim()) warn(who, `${q.id} ${L} ${i ? 'pressed' : 'first'} is empty`); else total++; });
    }
  }
  for (const k of Object.keys(s.answers || {})) if (!ids.has(k)) warn(who, `answer for ${k}, which isn't in their question sets`);
  for (const f of [...(s.knows || []), ...Object.keys(s.knowsPartly || {}), ...(s.doesNotKnow || [])]) if (!factIds.has(f)) warn(who, `unknown fact ${f}`);
  const covered = new Set([...(s.knows || []), ...Object.keys(s.knowsPartly || {}), ...(s.doesNotKnow || [])]);
  for (const f of factIds) if (!covered.has(f)) warn(who, `doesn't say whether they know ${f}`);
  for (const sec of s.secrets || []) {
    const a = s.answers[sec.revealedBy];
    const tag = 'reveal:' + sec.id, key = `${sec.level}.${sec.pressed ? 'pressed' : 'first'}`;
    if (!a || !a.sets || !(a.sets[key] || []).includes(tag)) warn(who, `secret "${sec.id}" should be revealed by ${sec.revealedBy} at ${key}`);
  }
  console.log(`${s.name.first} ${s.name.last} (${s.role}): ${qs.length} questions, ${total} of ${qs.length * 6} answers written`);
}
console.log(problems ? `${problems} problem(s)` : 'All content checks passed.');
process.exit(problems ? 1 : 0);
