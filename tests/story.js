// Story mode: plays pre-conferences with the hand-written students.
// Runs on an iPad held upright (questions in a slide-up drawer) and on a desktop (questions in a side panel).
// Usage: node tests/story.js [shotsDir]
const { chromium, devices } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPad (gen 7)'] }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.evaluate(() => localStorage.clear()); await p.reload();
  const dir = process.argv[2];
  const strip = t => t.replace(/^[^A-Za-z"]+/, '');
  // tap a button; if it is inside the closed question drawer, open the drawer first. Stop at the first page error.
  const tap = async re => {
    const l = p.locator('button:not([disabled])', { hasText: re }).first();
    const inPanel = await l.evaluate(el => !!el.closest('.qpanel'));
    if (inPanel && await p.locator('.drawerhandle').isVisible() && !(await p.locator('.qpanel.open').count())) { await p.locator('.drawerhandle').tap(); await p.waitForTimeout(350); }
    const l2 = p.locator('button:not([disabled])', { hasText: re }).first(); await l2.scrollIntoViewIfNeeded(); await l2.tap();
    if (errs.length) throw new Error(`page error after tapping ${re}: ${errs.join(' | ')}`);
  };
  const labels = () => p.evaluate(() => UI.scene ? UI.scene.choices().filter(c => !c.disabled).map(c => c.label) : []);
  const has = async re => (await labels()).some(t => re.test(t));
  const out = {};
  await tap(/Play the story/);
  out.hub = await p.locator('h2').first().textContent();

  // Marcus: open well, ask, reflect, press while trust is high
  await tap(/Pre-conference with Marcus/);
  out.drawerClosedAtStart = await p.locator('.drawerhandle').isVisible() && !(await p.locator('.qpanel.open').count());
  await tap(/Explain who you are/);
  out.actionBar = (await p.locator('.actionbar button').allTextContents()).map(strip);
  for (const re of [/^Ask: "What happened\?"/, /^Reflect back/, /^Press:/, /^Ask: "What happened before that\?"/, /^Reflect back/, /^Ask: "What were you thinking at the time\?"/, /^Ask: "What was going on for you that day/, /^Press:/]) {
    if (await has(re)) await tap(new RegExp(re.source.slice(1)));
  }
  out.pinnedUnderQuestion = await p.locator('.qpanel .pinned').count();
  if (dir) { await p.locator('.drawerhandle').tap(); await p.waitForTimeout(400); await p.screenshot({ path: path.join(dir, 'story-ipad-drawer.png') }); await p.locator('.drawerhandle').tap(); await p.waitForTimeout(400); await p.screenshot({ path: path.join(dir, 'story-ipad-upright.png') }); }
  out.repeat = await p.evaluate(() => {
    const S = UI.scene, q = S.last; const before = S.choices().some(c => /^Repeat/.test(c.label));
    S.trust = 80; S.choices().find(c => /^Repeat/.test(c.label)).act();
    const said = S.lines.slice(-2).map(l => l.text);
    return { offered: before, line: said[0].startsWith('Let me ask that again.'), answeredAtHigh: said[1] === S.s.answers[q.id].H[0],
      goneAfter: !S.choices().some(c => /^Repeat/.test(c.label)), notInList: !S.choices().some(c => c.label === `Ask: "${q.q}"`) };
  });
  await p.evaluate(() => render());
  out.marcusRevealed = await p.evaluate(() => UI.scene.st.revealed);
  out.reflectOnlyWhenItFits = await p.evaluate(() => { const S = UI.scene, keep = S.lastAns, keepAt = S.reflAt;
    S.lastAns = { q: { id: 'r1' }, lv: 'L', i: 0, text: 'No.' }; S.reflAt = -1; const noShort = !S.choices().some(c => c.label === 'Reflect back');
    S.lastAns = { q: { id: 'r1' }, lv: 'H', i: 0, text: S.s.answers.r1.H[0] }; const yesLong = S.choices().some(c => c.label === 'Reflect back');
    S.lastAns = keep; S.reflAt = keepAt; return { noShort, yesLong }; });
  await tap(/End conversation/);
  out.closeOptions = (await p.locator('.actionbar button').allTextContents()).map(strip);
  out.panelHiddenWhileClosing = !(await p.locator('.qpanel').count());
  await tap(/Close and Recap/);
  out.recap = await p.evaluate(() => (UI.scene.lines.find(l => l.who === 'you' && /Here's what I've heard/.test(l.text)) || {}).text || null);
  await tap(/^\W*Finish/);
  await tap(/Continue/);

  // Sofia with low trust
  await p.evaluate(() => { SG.people.sofia.trust = 20; storySave(); render(); });
  await tap(/Pre-conference with Sofia/);
  await tap(/Get to the point/);
  await tap(/Ask: "What happened\?"/);
  let guard = 0;
  while (guard++ < 15) {
    if (await has(/Let them go, and tell|Close and Recap/)) break;
    if (await has(/^Press/)) await tap(/Press:/); else await tap(/Ask: /);
  }
  out.sofiaEndedBy = await p.evaluate(() => UI.scene.endedBy || (UI.scene.bell ? 'bell' : 'none'));
  await tap(/Let them go, and tell|Close and Thank/); await tap(/^\W*Finish/);
  out.sofiaBadsShown = await p.locator('.modal h3.bad').count() > 0;
  await tap(/Continue/);

  await tap(/Next day/);
  out.dayAfter = await p.evaluate(() => SG.day);
  await p.reload(); await tap(/Play the story/);
  out.persisted = await p.evaluate(() => SG.people.marcus.sessions === 1 && SG.people.sofia.sessions === 1);
  out.closeAndThank = await p.evaluate(() => { startStoryPre('marcus'); const S = UI.scene; const go = re => { const c = S.choices().find(c => re.test(c.label)); if (!c) throw new Error('no ' + re + ' in ' + S.choices().map(c => c.label).join(' | ')); c.act(); };
    S.trust = 80; go(/./); const fresh = S.choices().some(c => c.label === 'Ask: "What happened?"');
    go(/^Ask: "What happened\?"/); go(/^Reflect/); go(/^Ask: "What happened before that\?"/); go(/^Reflect/); go(/^End conversation/); go(/^Close and Thank/);
    const noRecap = !S.lines.some(l => /Here's what I've heard/.test(l.text)); const tip = S.goods.some(g => /could have given back/.test(g.t));
    UI.scene = null; SG.people.marcus.sessions--; render(); return { fresh, noRecap, tip }; });
  await tap(/Reveal what actually happened/); out.spoilers = await p.locator('text=Owen recorded').count();
  await tap(/Title screen/); out.titleBack = await p.locator('text=Begin the year').count() > 0;
  out.smallButtons = await p.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 40).map(b => b.textContent.slice(0, 30)));

  // Desktop
  const d = await b.newContext({ viewport: { width: 1440, height: 900 } }); const dp = await d.newPage(); dp.on('pageerror', e => errs.push(e.message));
  await dp.goto('file://' + path.resolve(__dirname, '../index.html'));
  await dp.evaluate(() => { localStorage.clear(); startStoryMode(); SG.people.marcus.trust = 70; startStoryPre('marcus');
    const S = UI.scene; const go = re => { S.choices().find(c => re.test(c.label)).act(); render(); };
    go(/Explain who you are/); go(/^Ask: "What happened\?"/); go(/^Reflect/); go(/^Ask: "What happened before that\?"/); });
  out.desktop = await dp.evaluate(() => { const c = document.querySelector('.convo').getBoundingClientRect(), q = document.querySelector('.qpanel').getBoundingClientRect();
    return { panelRightOfConversation: q.left > c.right - 1, panelVisible: q.width > 300 && q.top < 200, drawerHandleHidden: getComputedStyle(document.querySelector('.drawerhandle')).display === 'none' }; });
  if (dir) { await dp.waitForTimeout(600); await dp.screenshot({ path: path.join(dir, 'story-desktop.png') }); }

  console.log(JSON.stringify(out, null, 1));
  console.log('errors:', errs.length ? errs : 'none');
  await b.close();
})();
