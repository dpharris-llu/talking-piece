// Story mode: plays pre-conferences with the hand-written students using iPad taps.
// Usage: node tests/story.js [shotsDir]
const { chromium, devices } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPad (gen 7)'] }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.evaluate(() => localStorage.clear()); await p.reload();
  const dir = process.argv[2];
  const tap = async re => { const l = p.locator('button:not([disabled])', { hasText: re }).first(); await l.scrollIntoViewIfNeeded(); await l.tap(); };
  const choices = async () => (await p.locator('.wrap button.choice').allTextContents()).map(t => t.replace(/^[\u{1F000}-\u{1FFFF}☀-➿️]+/u, ''));
  const out = {};
  await tap(/Play the story/);
  out.hub = await p.locator('h2').first().textContent();
  if (dir) await p.screenshot({ path: path.join(dir, 'story-hub.png') });

  // Marcus: open well, ask, reflect, press while trust is high
  await tap(/Pre-conference with Marcus/);
  await tap(/Explain who you are/);
  await tap(/Start with something human|Ask: "What happened\?"/);
  for (const re of [/Ask: "What happened\?"/, /Reflect back/, /Press:/, /Ask: "What happened before that\?"/, /Reflect back/, /Ask: "What were you thinking at the time\?"/, /Ask: "What was going on for you that day/, /Press:/]) {
    const c = await choices(); if (c.some(t => re.test(t))) await tap(re);
  }
  if (dir) await p.screenshot({ path: path.join(dir, 'story-marcus.png') });
  out.repeat = await p.evaluate(() => {
    const S = UI.scene, q = S.last; const before = S.choices().some(c => /^Repeat/.test(c.label));
    S.trust = 80; S.choices().find(c => /^Repeat/.test(c.label)).act();
    const said = S.lines.slice(-2).map(l => l.text);
    return { offered: before, line: said[0].startsWith('Let me ask that again.'), answeredAtHigh: said[1] === S.s.answers[q.id].H[0],
      goneAfter: !S.choices().some(c => /^Repeat/.test(c.label)), notInList: !S.choices().some(c => c.label === `Ask: "${q.q}"`), canPressAgain: S.choices().some(c => /^Press/.test(c.label)) };
  });
  const said = await p.locator('.transcript').textContent();
  out.reflect = await p.evaluate(() => { const s = storyStudent('marcus');
    const r = (qid, lv, i, n) => reflectLine({ s, reflN: n, lastAns: { q: { id: qid }, lv, i, text: s.answers[qid][lv][i] } }).text;
    return { paraphrase: r('r1','H',0,1), shutDown: r('r1','L',1,2), question: r('open2a','H',0,3) }; });
  out.marcusUsesContent = /Owen sent it to me|Somebody sent me a video|Ask Sofia/.test(said);
  out.marcusTrust = await p.evaluate(() => Math.round(UI.scene.trust));
  out.marcusRevealed = await p.evaluate(() => UI.scene.st.revealed);
  for (let i = 0; i < 40; i++) {
    const c = await choices();
    if (c.some(t => /^Finish/.test(t))) { await tap(/Finish/); break; }
    if (c.some(t => /Wrap up|Let them go, and tell/.test(t))) { await tap(/Wrap up|Let them go, and tell/); continue; }
    await p.locator('.wrap button.choice').first().tap();
  }
  if (dir) await p.screenshot({ path: path.join(dir, 'story-debrief.png') });
  await tap(/Continue/);
  out.metToday = await p.locator('text=You met today').count() > 0;

  // Sofia with low trust: pressing should close her off and end the session
  await p.evaluate(() => { SG.people.sofia.trust = 20; storySave(); render(); });
  await tap(/Pre-conference with Sofia/);
  await tap(/Get to the point/);
  await tap(/Ask: "What happened\?"/);
  const lowFirst = (await p.locator('.transcript .msg .bubble').last().textContent());
  out.sofiaLowFirst = lowFirst;
  let guard = 0;
  while (guard++ < 15) {
    const c = await choices();
    if (c.some(t => /Let them go, and tell|Wrap up quickly/.test(t))) break;
    if (c.some(t => /^Press/.test(t))) await tap(/Press:/); else await tap(/Ask: /);
  }
  out.sofiaEndedBy = await p.evaluate(() => UI.scene && (UI.scene.endedBy || (UI.scene.bell ? 'bell' : 'none')));
  await tap(/Let them go, and tell|Wrap up quickly/); await tap(/Finish/);
  out.sofiaBadsShown = await p.locator('.modal h3.bad').count() > 0;
  await tap(/Continue/);

  // Next day and persistence
  await tap(/Next day/);
  out.dayAfter = await p.evaluate(() => SG.day);
  await p.reload(); await tap(/Play the story/);
  out.persisted = await p.evaluate(() => SG.people.marcus.sessions === 1 && SG.people.sofia.sessions === 1);
  out.freshListNextSession = await p.evaluate(() => { startStoryPre('marcus'); const S = UI.scene; S.choices().find(c => /Check back in/.test(c.label)).act();
    const ok = S.choices().some(c => c.label === 'Ask: "What happened?"'); UI.scene = null; SG.people.marcus.sessions--; SG.people.marcus.lastDay = 0; render(); return ok; });
  out.closing = await p.evaluate(() => { startStoryPre('marcus'); const S = UI.scene; const go = re => S.choices().find(c => re.test(c.label)).act();
    S.trust = 80; go(/Check back in/); go(/^Ask: "What happened\?"/); go(/^Reflect/); go(/^Ask: "What were you thinking at the time\?"/); go(/^Reflect/); go(/^Wrap up/);
    const line = S.lines.find(l => l.who === 'you' && /Here's what I've heard/.test(l.text)); const n = S.heardBack.length;
    UI.scene = null; SG.people.marcus.sessions--; SG.people.marcus.lastDay = 0; render(); return { n, line: line && line.text }; });
  out.spoilers = await (async () => { await tap(/Reveal what actually happened/); return p.locator('text=Owen recorded 9 seconds').count(); })();
  // the school-year game still starts after story mode
  await tap(/Title screen/); out.titleBack = await p.locator('text=Begin the year').count() > 0;
  const small = await p.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 40).map(b => b.textContent.slice(0, 30)));
  out.smallButtons = small;
  console.log(JSON.stringify(out, null, 1));
  console.log('errors:', errs.length ? errs : 'none');
  await b.close();
})();
