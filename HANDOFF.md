# The Talking Piece: hand-off for an AI agent

This document is for an AI coding agent that will take over this project, or rebuild it from scratch. It explains what the game is, why it is built the way it is, how every part works, the decisions the owner has already made, and what is still unfinished. If you only read one section, read **Rules you must not break** and **Rebuilding from scratch**.

- Repository: `dpharris-llu/talking-piece`, branch `main`
- Live: https://dpharris-llu.github.io/talking-piece/ (GitHub Pages serves `index.html` from `main`)
- State at the time of writing: commit `ef23c66`, "Story mode: questions in a side panel, three action buttons, Close and Recap or Thank"

---

## 1. What this is and who it's for

**The Talking Piece** is a single-player browser game about restorative practices in a middle school. The player is the school's restorative practices facilitator. They listen, build trust, prepare people, and run processes that repair harm instead of punishing it.

It is being built as a gift and a product for **David Ryan Castro-Harris, founder of Amplify RJ**. The game uses Amplify RJ's *What is Restorative Justice?* tree as its framework, plus Amplify RJ's logo and colors. The owner's working motto: **"We can build. Then he and I can rebuild."** Keep the code and content easy for a non-programmer and a practitioner to change later.

The tagline, exactly: **"Build Trust. Repair Harm. Keep the circle going."** (This order was a specific correction from the owner.)

It is a learning game, not professional training. The footer says so, and credits Amplify RJ, IIRP (the restorative questions), Howard Zehr (harms, needs, obligations), Kay Pranis (peacemaking circles), and the Indigenous roots of circle practice.

### The two modes

1. **School year** (the original game). A procedurally generated school: one turn is one week, and a year is 36 weeks. Referrals arrive, you have limited hours, and you choose pre-conferences, processes and proactive practices. All the dialogue is generated from templates and character traits.
2. **Story mode** (newer, labeled "preview"). One hand-written incident, "The Essay Video", with hand-written students. You hold pre-conferences in which **every line a student says is authored**, and the answer depends on how much they trust you right now. This is where the owner's attention is now, and it is the model for the game's future.

---

## 2. Rules you must not break

These are the owner's standing instructions plus hard technical constraints.

1. **One self-contained HTML file.** No libraries, no frameworks, no CDN, no build step that the player sees. `index.html` must work offline, opened straight from disk. The logo is embedded as a data URI.
2. **iPad first, desktop too.** The owner plays on a desktop, and the game must also work in iPad Safari, upright and sideways. Every button must be at least 40px tall (the CSS uses `--tap: 48px`). Use taps, not hover. Use no hover-only UI.
3. **Test with iPad emulation (touch taps) before every push.** Playwright, `devices['iPad (gen 7)']`, `locator.tap()`. Also check a desktop viewport, 1440×900.
4. **Push every finished update to GitHub.** Commit to `main` and push. Pages deploys it.
5. **No databases or hosted back ends.** The owner explicitly ruled out Supabase. GitHub Pages is static. Saves live in `localStorage`, and moving between devices uses the export and import save code. Don't add a server, an account system or analytics unless the owner asks.
6. **Privacy.** Never put the owner's personal details (email and so on) in code, commits or requests to outside services.
7. **Pronouns.** For any real person whose pronouns aren't stated, use they/them. Students in the story have stated pronouns: Marcus, Owen and Jalen are he; Sofia is she. Generated characters in the school-year mode use "they".
8. **Story mode must never call `rnd()`, `pick()`, `ri()`, `chance()`, `shuffle()` or `wpick()`.** Those read `G.rng`, and `G` is `null` in story mode, so calling them crashes. Use deterministic cycling instead, for example `[...][S.turn % n]`.
9. **Content is separate from code.** Story dialogue lives in `content/*.json`, never in JS. The engine must not invent dialogue for authored students. Reflections are the one exception: they are paraphrased from the authored answer, or taken from an authored `reflect` override.
10. **Locked facts are ground truth.** `content/scenario.json` has `"status": "locked"`. Every answer a student gives must agree with the facts and with what that student knows.
11. **Plain, warm, practitioner language.** Use no jargon in the UI, and use short sentences. Feedback explains *why*, using the `PRINCIPLES` text.

---

## 3. Repository layout

```
index.html                  the built game: the only file players need (generated, but committed)
README.md                   player-facing description, plus build and test commands
HANDOFF.md                  this document
assets/amplifyrj-logo.png   source logo (embedded in the HTML as a data URI)
src/                        the engine, in parts that get concatenated in order
  1_head.html               <head>, all CSS, <body><div id="app">, opening <script>
  2_data.js                 utilities, seeded RNG, all static data for the school-year mode
  3_world.js                world generation, scores, cases, the week loop, the new year
  4_scenes.js               scene framework, meetings, circles, training, follow-up
  4a_precon.js              school-year pre-conferences (open-ended, needs, consent, choice)
  4b_visual.js              avatars (SVG), the circle stage, icons, months and seasons
  4c_story_data.js          GENERATED from content/ (gitignored); defines STORY_DATA
  4d_story.js               the story-mode engine
  5_ui.js                   render(), screens, tabs, scene views, modals, field guide
  6_save.js                 save, load, migrate, export and import codes, boot (render())
content/                    hand-written story content (see section 7)
  scenario.json             locked facts F01–F16 and the cast
  questions.json            the question bank, by set
  students/marcus.json      Marcus: profile plus 210 answers
  students/sofia.json       Sofia: profile plus 216 answers
  README.md
tools/
  build.sh                  validate → embed → concatenate → syntax check
  validate-content.js       checks every student file against the bank and the facts
  embed-content.js          writes src/4c_story_data.js
tests/                      Playwright scripts (plain node, no test runner)
  story.js                  story mode on an upright iPad and a desktop
  preconference.js          school-year pre-conferences
  talking-piece.js          the talking piece follows whoever holds it
  ipad-playthrough.js       bots play a full year: skilled | random
```

### Build

```
sh tools/build.sh
```

1. `node tools/validate-content.js` must pass, or the build stops and prints the problems.
2. `node tools/embed-content.js > src/4c_story_data.js` bundles all the content JSON into `const STORY_DATA = {scenario, questions, students}`. It escapes `</` so the JSON can't close the script tag.
3. It concatenates, in this exact order: `1_head.html 2_data.js 3_world.js 4_scenes.js 4a_precon.js 4b_visual.js 4c_story_data.js 4d_story.js 5_ui.js 6_save.js` into `index.html`.
4. It extracts the script and runs `node --check` on it.

The parts share one global scope (one `<script>`), so order matters: data before the code that uses it, and `6_save.js` last because it ends with the boot call `render();`.

### Tests

```
node tests/story.js [shotsDir]
node tests/preconference.js [shotsDir]
node tests/talking-piece.js
node tests/ipad-playthrough.js 36 "" skilled
node tests/ipad-playthrough.js 36 "" random
```

Each test prints a JSON report plus `errors: none` (or the page errors). They are checks you read, not assertions: read the output and confirm every value is what you expect. Known baseline: `talking-piece.js` reports `"preFeather": false`, and that was already the case before the latest work.

Testing gotchas:
- Buttons start with an emoji icon, so don't anchor regexes with `^` against a button's text in locators. Anchor on `S.choices()` labels inside `page.evaluate` instead.
- On an upright iPad, story questions sit inside a closed drawer. Tap `.drawerhandle` first. (The `tap` helper in `tests/story.js` does this.)
- If a check calls engine functions directly in `evaluate`, call `render()` afterwards so the DOM matches.
- Playwright and Chromium are preinstalled in the original environment. Don't run `playwright install`.

---

## 4. Core architecture (shared by both modes)

### Globals and state
- `G` is the whole school-year game state. It is plain JSON (fully serializable) and `null` on the title screen and in story mode.
- `UI` holds transient interface state: `{tab, view, scene, modal, story, drawer, ...}`. It is never saved.
- `SG` is story-mode progress, saved separately under `tp_story`.
- `SP` is the registry of story people (`st_marcus`, `st_sofia`, ...), so that `P(id)`, `nm(id)` and `avatar(id)` work when `G` is null:
  `const P = id => (G && G.ppl[id]) || (typeof SP!=='undefined' ? SP[id] : undefined);`

### Seeded randomness
`rnd()` is mulberry32 with its state in `G.rng`, so a save resumes the same random stream. The helpers `ri(a,b)`, `pick(arr)`, `chance(p)`, `shuffle(a)` and `wpick(items, weightFn)` all use it. `clamp(v, 0, 100)` is the default range for meters.

### Rendering
- `render()` rebuilds `#app.innerHTML` from strings on every change. There is no virtual DOM.
- `btn(label, fn, cls, disabled, extra)` pushes `fn` into a `HANDLERS` array and outputs `<button data-h="i">`. One delegated `click` listener on `document` runs `HANDLERS[i]`. `HANDLERS` is reset at the start of each render. Every interactive element is a `btn`.
- `render()` branches in this order: story mode (`UI.story`: scene or hub) → title screen (`!G`) → scene (`UI.scene`) → the tabbed game (`week | people | tree | chron | menu`) with a top bar and a tab bar → then the modal, if any.
- `esc()` escapes all text that goes into HTML. Always use it on content.
- `toast(text)` shows a brief message.

### Scenes (conversations of every kind)
A scene is a transient object in `UI.scene`:
```js
S = { kind:'pre'|'meet'|..., title, sub, lines:[{who, text, cls}], parts:[{id, calm, open, role}],
      goods:[{t, why}], bads:[{t, why}], choices: () => [{label, tag, cls, act, disabled, zone, pinned}], ... }
```
- `say(S, who, text)`: `who` is a person id, `'you'`, or `null` for narration. `sys(S, text)` adds a system line.
- `good(S, t, why)` and `bad(S, t, why)` collect debrief feedback. `why` is usually a `PRINCIPLES.x` string. `goodOnce(S, key, ...)` avoids repeats.
- `S.choices()` is called on every render. A choice's `act()` mutates `S`; then the view re-renders.
- When a scene finishes, `showDebrief(S, title)` sets `UI.scene=null` and opens a debrief modal that lists the goods (green) and bads (red), each with its principle.
- `transcriptHTML(S)` draws chat bubbles (yours on the right) with avatars, and animates new lines.
- `stageSVG(S)` draws the circle stage: participants seated around a centerpiece, with the talking piece (a feather) at the person who last held it.

### Visuals
- Avatars are generated SVG. They are seeded from a hash of the id, so the same person always looks the same. Skin, hair and shirt come from palettes, and the expression reflects mood (`good | neutral | tense | ...`).
- Brand palette (CSS variables): `--brand:#183337` (deep teal), `--brand2:#2c5968`, `--sky:#6ccfff`, `--mint:#dbfffc`. The game supports dark mode via `prefers-color-scheme`, and turns off animation under `prefers-reduced-motion`.
- The week UI has seasons by month (`monthOf(w)`, `seasonOf(w)`), referral "slips" colored by case type (`CASE_LOOK`), and icons for practices and processes.
- It is iPad home-screen ready: `apple-mobile-web-app-capable` and so on, plus `viewport-fit=cover`.

### Saving
- School year: `tp_auto` (autosave after scenes and weeks) and three slots, `tp_slot1..3`. A save code is `'TP1:' + base64(JSON(G))`, and the player can export and import it from the menu and from the title screen's load dialog. **This code is the cross-device mechanism.** `migrate(g)` upgrades old saves. Add to it whenever `G`'s shape changes.
- Story: `tp_story` holds `SG`. `storyLoad()` throws away progress from a different scenario id and adds any newly written students.

---

## 5. School-year mode (the simulation)

### World (`newGame`)
- Staff: a principal (low starting buy-in, 22–32), an AP (15–28), a counselor (60–80), a custodian, and 6 teachers with mixed buy-in. Each teacher has a homeroom (two per grade), a `bias` score (2–8), and a `trained` map.
- Students: 40 in all (13 in grade 6, 14 in grade 7, 13 in grade 8), each with:
  - hidden `traits` (shame, anger, fear, voice "need to be heard", pride, home stress, trust in adults; each 1–9)
  - `belong`, which is belonging
  - `over`: a 25% chance of being an "over-referred" student, used for the equity score
  - a family member, with a relationship and a stance
- Relationships live in `G.rel` under the key `"a|b"`, from −100 to 100. The game seeds friend groups of 3–5 within each grade, light ties, and about 7 rivalries.
- Traits are hidden until revealed (`p.known[trait]`) through good listening.

### The week loop
1. `startWeek()`:
   - It resets hours to `hoursMax` (10 on standard, 12 on gentle) and regains 15 energy.
   - Low energy costs an hour.
   - It fires a random event (testing weeks 12 and 25, a short week at 16, and staff, parent and social-media events).
   - `generateReferrals()` makes 1–5 cases. Scheduled recurrences come first.
2. The player spends hours on pre-conferences, processes (`PROCS`) and proactive practices (`PRACTICES`).
3. `endWeek()`:
   - Untouched or stale cases go to the AP, and `suspendOrNot` usually means suspension, especially for over-referred students. The player's promises can backfire.
   - It checks agreements: they hold or break, depending on strength, follow-up, anger, home stress and climate.
   - Delayed consequences for missed disclosures land now.
   - Climate drifts, rivals flare up, buy-in drifts toward results, and belonging updates.
   - Quarter reviews come at weeks 9, 18 and 27. Two warnings mean the program is shut down.
   - It writes a chronicle entry.
4. Week 36 ends the year with a review. Then `newYear()`: 8th graders graduate, everyone moves up a grade, 13 new 6th graders arrive, and statistics reset.

### Cases (`CASES` in `2_data.js`)
- The types are fight, theft, groupchat, cursing, vandalism, exclusion, rumour and defiance. Each has `ap` (the chance of suspension), `sev`, and template lines for the summary, the act, the impact, the needs and the repair. The templates use `{R}`, `{H}`, `{P}`, `{I}` and `{U}`, filled in by `fill()`.
- Hidden problems you only find by doing the pre-conference well:
  - `bully`: ongoing bullying or a power imbalance, so a face-to-face meeting re-harms the person
  - `mandated`: abuse or danger at home, which needs a report
  - `unwilling`: the harmed person doesn't want to meet
  - `rUnwilling`: the responsible person refuses
- Defiance referrals come from biased teachers, more often about over-referred students. Identity work lowers bias.

### Scores (`scores()`), drawn as the Amplify RJ tree
- repair, accountability and relationships (belonging) are the **fruit**
- climate (healthy community) is also **fruit**
- justice (suspensions avoided, minus repeat incidents) is the **branches**
- staff buy-in (principal weighted ×3) is the **trunk**
- equity (the referral and suspension ratio of over-referred students to everyone else) is the **roots**
- **well-being** is a weighted mix of all of them

### Pre-conferences, school-year version (`4a_precon.js`)
- They are open-ended. A session ends when you close it, when patience runs out (`S.pat`), or at the bell (60 minutes).
- Meters: time, trust (`S.trust`) and patience.
- You can hold several sessions per person across weeks (`c.prep.R` and `c.prep.H` sides), and trust carries over.
- Moves:
  - framing (the voluntary process and the limits of confidentiality)
  - connection
  - their story (each side remembers it differently: `STORY`)
  - reflect back and pause
  - "the hardest part"
  - needs (Zehr; `NEEDS` and `NEEDMAP`, plus hidden needs per case)
  - "has this happened before" and "how are things at home" (this can surface a disclosure that needs a report)
  - affected people and perspective-taking
  - sharing with consent
  - supporter, preparation, a break signal, honest expectations
  - options for the harmed person (meet, meet with a supporter, letters, or nothing)
  - willingness, and messages to carry
- Traps are labeled honestly: getting straight to the point, taking sides, promising outcomes ("they'll apologize", "it won't go on your record"), pushing the harmed person to meet, and keeping someone after they're done.
- There are also family pre-conferences and a **shuttle** process (letters back and forth).

### Meetings (`4_scenes.js`)
- `PROCS`: restorative conversation (1h), conference (2h), formal conference with families (4h), peacemaking circle (3h), a conversation with the referring teacher (1h), shuttle (2h), and refer out (0.5h).
- Each participant has `calm` and `open`, seeded from their traits and from how well they were prepared. The restorative questions (`QR` for the responsible person, `QH` for the harmed person) get answers of three quality levels.
- Crises: an outburst or a shutdown when calm drops below 24, with choices for handling it.
- The talking piece, silence, reflecting, and agreements: the agreement's strength comes from the quality of the meeting, and follow-ups are scheduled later.
- Backfires: forced apologies, pressured forgiveness, skipped pre-conferences, and putting unequal parties face to face.

### Proactive practices (the trunk)
- check-in circle (2h, one homeroom)
- communal agreements (2h; fewer referrals from that homeroom for a few weeks)
- communication for connection (3h; coach a teacher)
- identity work (3h; lowers the teacher's bias)
- staff community-care circle (2h)
- self-care (1h; restores energy)

---

## 6. Story mode

### The scenario: "The Essay Video" (`content/scenario.json`, locked)
- **Monday:** In 4th-period science, Sofia reads her essay, "The Person Who Taught Me to Be Brave", about her grandmother, who died in July. Her voice breaks. Owen records 9 seconds and sends the clip to Marcus. At 9:12pm Marcus posts it to the 34-member chat "7B no teachers" with the caption "sofia crying over her own essay 😭". Jalen replies "again 😂". The post gets 19 reactions, and 27 members view it, Leo among them; Leo stays silent. Priya privately sends Sofia a screenshot ("im sorry"). Amara writes "delete this its not funny"; Marcus replies "relax". At least 4 members save or forward it.
- **Tuesday 7:56am, at the lockers:** Sofia tells Marcus to take it down. He says "It's a joke." She knocks the phone out of his hand and its screen cracks. Jalen films this. Leo reports a "fight" at the front office. A teacher arrives, sees Marcus holding a cracked phone and Sofia crying, and writes a referral naming **Sofia** for "physical aggression / destruction of property". Marcus deletes the post at 8:10, and Owen deletes the original clip at 8:30.
- The player starts knowing only the referral: Sofia's name, the reason, and the place. Everything else is learned by listening. The hub can reveal the facts as spoilers.

Cast and roles:
- **Marcus Bell** is the responsible party.
- **Sofia Reyes** is the harmed party (and the one named on the referral).
- Bystanders:
  - **Owen Kowalski** recorded the clip.
  - **Jalen Brooks** laughed and filmed the confrontation.
  - **Priya Nair** warned Sofia.
  - **Amara Okafor** told Marcus to delete it.
  - **Leo Tran** watched, then reported the fight.
- Parents: one per student, not yet written.

Only Marcus and Sofia are written. The others show as "Not written yet" in the hub.

### Content model
**`questions.json`**: `sets.{common, responsible, harmed, bystander, closing}`, each a list of `{id, q, parent?}`. A question with a `parent` is a follow-up, and it only appears once the parent has been asked. A student's file lists `questionSets`, for example Marcus: `["common","responsible","closing"]`. Ids: `open1…`, `r1–r7c`, `h1–h8c`, `b1–b6b`, `close1–close3a`.

**`students/<id>.json`**:
```jsonc
{
  "id": "marcus", "name": {"first":"Marcus","last":"Bell"}, "pronouns": "he/him", "age": 13, "grade": 7,
  "role": "responsible",                          // responsible | harmed | bystander
  "questionSets": ["common","responsible","closing"],
  "profile": {"who","home","school","wants","fears","carrying"},   // author's notes; not shown in the game
  "relationships": {"sofia": "...", "owen": "...", ...},
  "knows": ["F03","F04",...], "knowsPartly": {"F01": "how much"}, "doesNotKnow": ["F02",...],  // must cover every fact
  "admits": {"H": "...", "S": "...", "L": "..."},  // what they'll own at each trust level (an author's guide)
  "secrets": [{"id":"basketball","text":"...","revealedBy":"r2b","level":"H","pressed":true}],
  "answers": {
    "r1": {
      "H": ["first answer", "answer if pressed"],
      "S": ["...", "..."],
      "L": ["...", "..."],
      "sets":    {"H.first": ["ack+1"], "S.pressed": ["ack+1"]},   // optional game effects
      "reflect": {"H": ["hand-written reflection of the first answer", "...of the pressed one"]}  // optional
    }
  }
}
```
- **Six answers per question**: three trust levels × (first, pressed). H = trusting (trust ≥ 62), S = guarded or suspicious (35–61), L = shut down (below 35). The words match the trust: H is honest and specific, S deflects and minimizes, L is short, bitter or a refusal.
- **Effects in `sets`**, applied by `applySets`:
  - `ack+N` (ownership, up to 3) and `trust+N` / `trust-N`
  - `reveal:<secretId>` and `need:<needKey>` (keys from `NEEDS`: safety, answers, ack, restore, voice, respect, plan)
  - `choice:meet|support|letter|none`, `supporter:<id|mom>` and `permission:yes|partial|no`
  - `willing`, `refuses`, `message` and `offers:<tag>` (for example `offers:pay_screen`)
- **Secrets** must be revealed by exactly the answer named (`revealedBy` + `level` + `pressed`). The validator enforces this.
- The validator also checks that every question in the student's sets has all six non-empty answers, that there are no answers for questions outside their sets, that every fact is classed as known, partly known or not known, and that the student is in the cast.

Marcus's secrets: he was cut from basketball and the chat is the only place things don't feel bad; the phone was a gift from his dad after his parents separated; someone joked about him "retiring" after the cut.
Sofia's secrets: Priya's message was the first since June, and she misses Priya; her mom thinks this is only about the phone; she hasn't cried at home since the funeral, and science class was the first place she felt she could.

### Engine (`src/4d_story.js`)
- **Hub (`storyView`)**:
  - the referral slip and the day counter
  - for each student: trust meter, sessions, questions asked, and notes (secrets learned, needs, ownership, permission, choice, willingness, supporter, offers)
  - "Pre-conference with X" (one session per person per day), **Next day**, reveal facts, restart
- **Session (`startStoryPre`)**:
  - Starting trust by role: responsible 42, harmed 38, bystander 45.
  - Later sessions start from the saved trust minus 3.
  - Meters: time (60 minutes, then the bell), trust, patience (60).
  - `storyTick(S, minutes, dPatience, dTrust)` advances time. Patience at 0 means the student ends the session.
- **Opening**:
  - First session: "Explain who you are..." (good framing) or "Get to the point" (a trap that costs trust).
  - Later sessions: "Check back in".
- **Ask (`askStory`)**: says `answers[q][level][0]` at the *current* trust level and applies the effects for `level.first`.
  - Time cost: 5 minutes, or 3 for a follow-up or a repeat.
  - Patience cost: H −4, S −6, L −9.
  - Trust change: H +2, S +1, L 0.
  - Once asked, a question leaves the list for this session. A fresh list starts each session.
- **Press (`pressStory`)**: "Say more about that." cycles through four phrasings by `S.turn`. It says the pressed answer and applies the `level.pressed` effects.
  - Pressing at L is a bad move: patience −15, trust −6.
  - At S: patience −9, trust −2. At H: patience −4, trust +3.
- **Repeat**: once per question, "Let me ask that again. <q>". It re-asks the last question at the *current* trust level, which is useful after trust has risen.
- **Reflect back (`reflectLine`)**: paraphrases the student's actual last answer.
  - It swaps pronouns (I→you, my→your, ...), drops filler and hedges, keeps the first one or two full sentences, and rotates openers ("So what I'm hearing is…", "It sounds like…", "Let me make sure I've got this:", "So for you,").
  - For "That…" answers it borrows the question's frame (`QFRAME`). A question back gets "what's on your mind". A fragment gets quoted.
  - Low-trust or empty answers get a gentle feeling reflection instead. In that case `fits` is false and the **Reflect back button is hidden**.
  - An authored `reflect` override always wins.
  - Each reflection's `body` is collected in `S.heardBack` for the recap. There are at most 5 reflections per session.
  - Effect: patience +5, trust +6, and a good note.
- **Pause**: "You wait. Ten seconds. Twenty." Patience +3, trust +3. At most 3 per session, and not twice in one turn. The button is always shown, and disabled when it isn't available.
- **End conversation** offers three choices:
  - **Close and Recap**:
    - With reflections: "Thank you for talking with me. Here's what I've heard: A; B; and C. Did I miss anything?" The student replies by trust level, then "Nothing happens without you knowing first. I'll check back tomorrow." Trust +5, and a good note if there were 2 or more reflections.
    - With no reflections: an honest "I'm not sure I've heard enough yet", a bad note explaining why reflecting matters, and trust +2.
  - **Close and Thank**: a warm close with trust +3. If there were 2 or more reflections, the debrief notes that you could have recapped them.
  - **Keep talking** cancels. At the bell, only the two Close options are offered.
- If the student ends it (patience 0): "Let them go, and tell them when you'll check back" (good; trust +2) or "Ask for just one more minute" (bad; trust −10).
- `finishStoryPre` saves trust to `SG`, and the debrief shows the trust level when you finished and who ended the session.

### Story-mode layout (`storySceneView` in `5_ui.js`, CSS at the end of `1_head.html`)
Each choice has a `zone`: `'side'` (the question panel) or `'action'` (the bar under the conversation).
- **Desktop and wide screens**: a two-column grid, with the conversation (stage, meters, transcript, action bar) on the left and a sticky, scrollable **question panel** (380px) on the right.
  - The panel's top shows **Press** and **Repeat**, pinned with a mint background, under the line `After "<last question>"`.
  - Then a "Questions" heading (or "Open the conversation") and the question list. The ordering: follow-ups of the last question first, then siblings, other follow-ups, common questions, role questions, and closing questions last.
  - Closing questions only appear after at least 4 role questions have been asked.
- **Action bar** (always under the conversation): **Reflect back** (only when it fits), **Pause**, **End conversation**. While closing, the bar shows the Close options and the panel is hidden.
- **Upright iPad and narrow screens** (`max-width:760px`, or portrait up to 1100px wide): one column. The panel becomes a **slide-up drawer** fixed to the bottom, showing only the handle ("▴ Questions N") until tapped. Tapping any question closes it again (`UI.drawer`).

---

## 7. Writing content (for the agent who writes the next student)

1. Read `scenario.json`. Decide which facts the student knows, partly knows, and doesn't know, from where they were. Bystanders saw different slices.
2. Write the profile: who they are, home, school, wants, fears, and what they're carrying. This is the source of their voice and their secrets. It is never shown to players.
3. Write the relationships with each cast member, consistent with the other students' files. For example, Owen is Sofia's lab partner and Marcus's drifting childhood friend.
4. Write `admits` per trust level, then 2–3 secrets, each tied to a specific question, level, and first or pressed answer.
5. Answer every question in their sets, six ways each. They are middle schoolers: short, concrete, sometimes funny or defensive, never therapized. At H they get specific and own things; at S they hedge and deflect; at L they give one-liners, blame, or "Can I go?". A pressed answer at L usually closes further, and a pressed answer at H opens deeper.
6. Add `sets` effects where an answer changes the state of things (ownership, a need, a choice, permission, a willingness, a secret).
7. Optionally add `reflect` overrides where automatic paraphrase would read badly.
8. Run `node tools/validate-content.js`, then `sh tools/build.sh`, then play it.

The bystander set (`b1–b6b`) and the `STORY_START_TRUST.bystander` value exist, but no bystander is written yet.

---

## 8. Decisions the owner has made (don't relitigate them)

- **Tagline order**: "Build Trust. Repair Harm. Keep the circle going."
- **Questions in a side panel**, not below the conversation. **Three action buttons**: Reflect back (only if appropriate to the answer), Pause, End conversation. Press and Repeat are pinned at the top of the panel, under the question just asked.
- **End conversation offers "Close and Recap" and "Close and Thank".**
- **The closing recap is the cumulative set of reflections** ("Here's what I've heard: …").
- **Reflecting back must actually reflect the student's words**, not use a generic line.
- **Asked questions leave the list**, there's a **Repeat** option ("Let me ask that again"), and each session starts with a fresh list.
- **The drawer is for upright screens.** The owner mostly plays on a desktop.
- **A full year (future design) = 40 incidents with a rotating group of 15–20 students.**
- **No season outline.** The owner said no to it.
- **No Supabase, Postgres or hosted back end.** Cross-device play uses the save code.
- Students' pronouns are set in their files (see section 2).

---

## 9. What's not done yet (the likely next work)

- **Write the bystanders**: Owen, Jalen, Priya, Amara, Leo. Then the parents, one per student.
- **Story-mode save code**: the export and import code currently covers only the school-year game (`G`). If the owner wants story progress to move between devices, add a code for `SG` (no server).
- **After pre-conferences**: story mode currently ends at pre-conferences. The natural next steps are the processes (shuttle messages, a conference or circle using what each person chose and permitted, agreements, follow-up), built from authored content in the same style.
- **The full-year story vision**: 40 incidents and a rotating group of 15–20 recurring students whose trust and history carry across incidents. It's not designed in detail yet; ask the owner before designing it.
- The `"preFeather": false` check in `tests/talking-piece.js` is a known baseline quirk to investigate.

---

## 10. Rebuilding from scratch (in order)

If you're recreating the app rather than continuing it, build it in this order, testing on an emulated iPad and a desktop at each step.

1. **Shell**: one HTML file, a `<div id="app">`, CSS variables in the Amplify RJ palette, a 48px tap minimum, dark mode and reduced motion. Add `render()`, the `btn()`/`HANDLERS` click delegation, `esc()` and `toast()`.
2. **Seeded RNG** stored in the state, plus the helpers.
3. **World generation**: staff, 40 students with hidden traits, friendships and rivalries, the family member.
4. **Week loop**: hours, energy, referrals from templates, sending to the AP and suspension, the chronicle, quarter reviews, year end and the new year.
5. **Scores and the tree tab**: the seven measures plus well-being, mapped onto roots, trunk, branches and fruit.
6. **Scene framework**: `say`, `good` and `bad`, `choices()`, the transcript, avatars, the circle stage, the debrief with principles.
7. **School-year pre-conferences**: patience, trust, the bell, moves and traps, needs, consent, choice, multiple sessions.
8. **Meetings and practices**, agreements and follow-ups, hidden bullying and disclosures that need a report.
9. **Saving**: autosave, slots, export and import codes, `migrate()`.
10. **Content pipeline**: `content/` JSON → validator → embed → a single-file build.
11. **Story engine**: the hub, sessions, ask, press, repeat, reflect (paraphrase), pause, end conversation with Recap or Thank, effects, saved progress.
12. **Story layout**: the side panel with pinned Press and Repeat, the action bar, and the drawer on upright screens.
13. **Tests**: Playwright with iPad taps for each feature, plus full-year bots (skilled and random) that check saves and button sizes.

The owner cares most that the conversations feel real and that the game teaches what restorative practice actually asks of a facilitator: listen first, never force, keep people's choices theirs, and close well. When in doubt, choose the option a skilled practitioner would recognize as true.
