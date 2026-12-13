# Content

The story lives here, separate from the game engine, so it can be written and rebuilt without touching code.

- `scenario.json`: the locked facts (what actually happened) and the cast.
- `questions.json`: the pre-conference question bank, written once and answered by id.
- `students/*.json`: one file per student. Each has a profile, relationships, what they know, what they'll admit, their secrets, and six answers per question:
  high trust, suspicious and low trust, each with a first answer and an answer if pressed.

Check everything with `node tools/validate-content.js`. It confirms that every question has all six answers, that each student says what they know about every fact, and that every secret is revealed somewhere.

Played in Story mode (title screen → Play the story). Students without a file show as "not written yet".
