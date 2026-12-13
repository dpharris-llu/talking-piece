# The Talking Piece

A single-player browser game about a year as the restorative practices facilitator at a middle school. Repair harm, build trust, and keep the circle going.

**Play:** open `index.html` in any browser. Once GitHub Pages is on, it will be at `https://dpharris-llu.github.io/talking-piece/`.

On iPad: open the Pages link in Safari, tap Share → **Add to Home Screen**, and it opens full screen like an app.

## What's in the game

- **A procedurally generated school** for each game: about 40 students in grades 6–8, 10 staff, and families. Everyone has hidden traits (shame, anger, fear, need to be heard, pride, home stress, trust in adults) that you learn through pre-conferences and circles.
- **One turn = one school week**, and the year is 36 weeks. You get about 10 hours a week. Referrals you don't take go to the assistant principal, which often means suspension.
- **Pre-conferences, then a process:** restorative conversation, restorative conference, formal conference with families, peacemaking circle, conversation with the referring teacher, or refer out.
- **Cases that aren't for restorative work:** ongoing bullying with a power imbalance, and disclosures that need a mandated report. You only find these if you do the pre-conference well.
- **Branching meetings** that use the restorative questions, the talking piece, silence, reflecting back, and handling shutdowns and outbursts. Forcing apologies, pressuring forgiveness, skipping pre-conferences, and bringing unequal parties face to face all backfire.
- **Agreements and follow-up:** agreements can hold or break, and old conflicts can return later in the year.
- **The tree,** based on Amplify RJ's *What is Restorative Justice?* framework. Roots are mindset and values, the trunk is proactive practices, branches are processes, and fruit is the outcomes. Scores: repairing harm, accountability, healing relationships, healthy community, suspensions avoided, staff buy-in, and equity, combined into school well-being.
- **Proactive practices:** check-in circles, communal agreements, communication for connection, identity work, staff community-care circles, and self-care (you have an energy meter).
- **A chronicle** of every week you can copy, 3 save slots plus autosave, and export/import save codes.
- **An end-of-year review,** then a new year: 8th graders graduate, everyone else moves up, and 6th graders arrive.

## Files

- `index.html`: the whole game. One file, no libraries, works offline.
- `tests/ipad-playthrough.js`: a Playwright test that plays a full year on an emulated iPad using touch taps, then checks save/export/import, every tab, and button sizes.

```
node tests/ipad-playthrough.js 36 "" skilled   # a bot that plays well
node tests/ipad-playthrough.js 36 "" random    # a bot that taps anything
```

## Sources

The framework is from Amplify RJ's "What is Restorative Justice?" tree. The restorative questions are associated with the International Institute for Restorative Practices (IIRP). The game also draws on Howard Zehr's harms, needs, and obligations, Kay Pranis's peacemaking circles, and the Indigenous traditions that circle practice comes from. This is a learning game, not professional training.

## Building

The game ships as one file, `index.html`, built from `src/` (the engine) and `content/` (the hand-written stories):

    sh tools/build.sh

The build checks the content first (`node tools/validate-content.js`), then bundles everything. Tests run in Playwright with iPad emulation: `tests/story.js`, `tests/preconference.js`, `tests/talking-piece.js`, and `tests/ipad-playthrough.js [weeks] [shotsDir] [skilled|random]`.
