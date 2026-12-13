// Plays The Talking Piece end to end on an emulated iPad, using taps only.
// Usage: node tests/ipad-playthrough.js [weeks] [screenshotDir]
const { chromium, devices } = require('playwright');
const path = require('path');
const WEEKS = +(process.argv[2] || 36);
const SHOTS = process.argv[3] || null;
const POLICY = process.argv[4] || 'random';
const GOOD = /Explain who you are|Check back in|Ask for their side|Ask whether anything looks|Ask: "What do you need|Ask: "Is there anything else|Ask: "Is it okay if I share|Ask: "Who do you think|Ask: "What do you think this|Ask: "What's been the hardest|Ask: "If you ever did meet|Share what .* told you, with|Walk them through|agree on a signal|Be honest about|Lay out the options|Ask whether they'd be willing|Ask: "Is there anything you'd want|Share the message|Let them go, and tell|Listen first|Explain what a conference|Ask: "What are you hoping|Sit with|Bring .*'s words|Ask .* to write back|Carry .*'s letter|Close the loop|Use the break signal|Write the agreement through|whether anything like this|outside of school|what they would need to feel safe|who they think was affected|Explain the options|Gently: "Thank you|Welcome everyone|Open the circle|Stop\. "I'm going|Ask .*: "What|Pass the talking piece|Move toward|Move on to|Write the agreement|Closing round|Stay calm|Give silence|Reflect back|Pause\.|Name that people|strengths|Share what|Thank them|Accept it warmly|Let the piece|Ask: "What|Model an affective|Start with yourself|Hold space|Practice together|Round:|Everyone signs|Wrap up|Finish|See how it went|You check in|Read the agreement/;
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPad (gen 7)'], deviceScaleFactor: 1 });
  const page = await ctx.newPage(); global.__page = page;
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '../index.html'));
  const shot = async n => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, n + '.png'), fullPage: false }); };
  // Real touch at the element's centre (Playwright's actionability check misfires when a tap re-renders the page).
  const sig = () => page.evaluate(() => document.getElementById('app').innerHTML.length + ':' + (typeof HANDLERS !== 'undefined' ? HANDLERS.length : 0) + ':' + (window.G ? G.week : '-'));
  const touch = async (loc) => {
    await loc.evaluate(e => e.scrollIntoView({ block: 'center' }));
    const before = await sig(); const bb = await loc.boundingBox();
    await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
    await page.waitForTimeout(60);
    // Emulated touches occasionally don't synthesise a click (e.g. right after typing); retry once with Playwright's tap.
    if (before === await sig() && await loc.count()) { try { await loc.tap({ force: true, timeout: 3000 }); } catch (_) {} }
  };
  const tapText = async (t) => { await touch(page.locator('button:not([disabled])', { hasText: t }).first()); };
  let rand = 12345; const r = n => { rand = (rand * 1103515245 + 12345) & 0x7fffffff; return rand % n; };

  await shot('01-title');
  await page.locator('#schoolName').fill('Test Middle School');
  await tapText('Begin the year');
  await shot('02-intro');
  await tapText('Begin');
  await shot('03-week');

  async function playScene() {
    for (let i = 0; i < 150; i++) {
      if (await page.locator('.modal').count()) return;
      if (!(await page.locator('.transcript').count())) return 'left';
      const btns = page.locator('.wrap button.choice:not([disabled])');
      const n = await btns.count();
      if (!n) throw new Error('scene with no choices: ' + (await page.locator('.transcript').textContent()).slice(-300));
      // prefer primary/secondary buttons sometimes so scenes progress
      if (POLICY === 'skilled') {
        const texts = (await btns.allTextContents()).map(t => t.replace(/^[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F]+/u, ''));
        // agreement builder: pick a repair item + check-ins, then read it
        const onCount = await page.locator('.wrap button.choice.on').count();
        let idx = -1;
        if (texts.some(t => t.startsWith('+ ') || t.startsWith('✓ '))) {
          if (onCount < 2) idx = texts.findIndex(t => t.startsWith('+ ') && (onCount === 0 ? !/apology|must|seat/.test(t) : /check in/.test(t)));
          if (idx < 0) idx = texts.findIndex(t => /Read the agreement/.test(t));
        } else {
          const order = texts.map((t, i) => [t, i]).filter(([t]) => GOOD.test(t) && !/Pass the talking piece back/.test(t) || /Pass the talking piece to|Move toward|Write the agreement|Read the agreement|Closing round|Finish|See how it went/.test(t));
          // prefer questions before moving on
          const q = order.find(([t]) => /Ask .*: "What|Ask whether|Ask how|Ask what|Ask who|Ask for their|Explain/.test(t) && !/Do you think|Why/.test(t));
          idx = q ? q[1] : order.length ? order[0][1] : 0;
        }
        await btns.nth(idx < 0 ? 0 : idx).tap(); continue;
      }
      const prim = page.locator('.wrap button.choice.primary:not([disabled])');
      if (await prim.count() && r(3) === 0) { await prim.first().tap(); continue; }
      await btns.nth(r(n)).tap();
    }
    const t = await page.locator('h2').first().textContent(); const ch = await page.locator('.wrap button.choice').allTextContents(); throw new Error('scene did not end in 150 steps: ' + t + ' / ' + ch.join(' | ').slice(0, 400));
  }
  async function closeDebrief() { if (await page.locator('.modal').count()) await tapText('Continue'); }

  let shotScene = false;
  for (let w = 0; w < WEEKS; w++) {
    // handle open cases
    for (let k = 0; k < 4; k++) {
      const open = page.locator('button', { hasText: 'Open case' });
      if (!(await open.count())) break;
      await open.nth(r(await open.count())).tap();
      // pre-conferences
      for (const who of [0, 1]) {
        const pre = page.locator('button:not([disabled])', { hasText: 'Pre-conference with' });
        if (await pre.count() && (POLICY === 'skilled' || r(4) !== 0)) {
          await pre.first().tap();
          if (!shotScene) { await shot('04-preconference'); }
          await playScene(); await closeDebrief();
          const back = page.locator('button', { hasText: 'Back to the week' });
          if (!(await back.count())) break; // case resolved by referral
        }
      }
      const back = page.locator('button', { hasText: 'Back to the week' });
      if (!(await back.count())) continue;
      if (!shotScene) await shot('05-case');
      const procs = page.locator('.wrap button.choice:not([disabled])');
      const n = await procs.count();
      if (n <= 1) { await back.tap(); break; }
      if (POLICY === 'skilled') {
        const texts = await procs.allTextContents(); const notes = (await page.locator('.wrap').textContent());
        let want = /bullying|power imbalance|unsafe at home/.test(notes) ? /Refer out/ : /does not want to meet/.test(notes) ? /Shuttle/ : /refuses/.test(notes) ? /Restorative conversation/ : /Conversation with/.test(texts.join()) ? /Conversation with/ : /Peacemaking circle/.test(texts.join()) ? /Peacemaking circle/ : /Restorative conference/;
        let i = texts.findIndex(t => want.test(t)); if (i < 0) i = texts.findIndex(t => /Restorative conversation/.test(t)); if (i < 0) i = n - 1;
        await procs.nth(i).tap();
        if (/Refer out/.test(texts[i])) { const rb = page.locator('.wrap button.choice', { hasText: /mandated report|bullying safety plan/ }); await rb.first().tap(); }
      } else await procs.nth(r(n)).tap();
      if (await page.locator('.transcript').count()) {
        if (!shotScene) { await shot('06-meeting'); }
        await playScene();
        if (!shotScene) { await shot('07-debrief'); shotScene = true; }
        await closeDebrief();
      }
      if (await page.locator('button', { hasText: 'Back to the week' }).count()) await tapText('Back to the week');
    }
    // follow-ups
    const fu = page.locator('button:not([disabled])', { hasText: 'Check in' });
    if (await fu.count()) await fu.first().tap();
    // a proactive practice
    const prac = page.locator('.people button.person:not([disabled])');
    if (await prac.count() && (POLICY === 'skilled' ? true : r(2) === 0)) {
      await prac.nth(r(await prac.count())).tap();
      if (await page.locator('.modal button.choice').count()) await page.locator('.modal button.choice').first().tap();
      if (await page.locator('.transcript').count()) { await playScene(); await closeDebrief(); }
    }
    if (w === 3) await shot('08-week-later');
    await tapText('End week');
    if (w === 0) await shot('09-weekend');
    const next = page.locator('.modal button', { hasText: /Start week|end-of-year review|See the review/ });
    const label = await next.first().textContent();
    await next.first().tap();
    if (/review/.test(label)) { console.log('year-end scores', await page.evaluate(() => JSON.stringify({ sc: scores(), st: G.st }))); await shot('10-review'); console.log('Reached review at loop', w + 1, label); break; }
  }
  // check other tabs
  if (await page.locator('.modal button', { hasText: 'Look around' }).count()) await tapText('Look around');
  if (await page.locator('.modal').count()) {
    const beg = page.locator('.modal button', { hasText: 'Begin Year' });
    if (await beg.count()) { await beg.tap(); console.log('Started year 2'); }
  }
  for (const [t, n] of [['People', '11-people'], ['The tree', '12-tree'], ['Chronicle', '13-chronicle'], ['Menu', '14-menu']]) {
    await page.locator('.tabs button', { hasText: t }).tap(); await shot(n);
  }
  await page.locator('.tabs button', { hasText: 'People' }).tap();
  await page.locator('.seg button', { hasText: 'Relationship web' }).tap(); await shot('15-web');
  await page.locator('svg.web g').first().tap(); await shot('16-profile'); await tapText('Close');
  // save, export, import round trip
  await page.locator('.tabs button', { hasText: 'Menu' }).tap();
  await page.locator('button', { hasText: 'Save here' }).first().tap();
  await tapText('Export save code');
  const code = await page.locator('#txt').inputValue();
  await tapText('Close');
  const before = await page.evaluate(() => JSON.stringify([G.year, G.week, G.sIds.length, G.chron.length]));
  await page.evaluate(() => { localStorage.removeItem('tp_auto'); });
  await page.reload();
  if (await page.locator('.modal').count()) console.log('modal after reload:', (await page.locator('.modal').textContent()).slice(0, 200));
  await tapText('Load or import');
  await page.locator('#imp').fill(code);
  await tapText(/^Import$/);
  const after = await page.evaluate(() => JSON.stringify([G.year, G.week, G.sIds.length, G.chron.length]));
  console.log('save round trip', before === after ? 'OK' : 'MISMATCH ' + before + ' vs ' + after);
  const st = await page.evaluate(() => ({ year: G.year, week: G.week, scores: scores(), st: G.st, students: G.sIds.length }));
  console.log(JSON.stringify(st));
  // tap target sizes
  const small = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height < 40; }).map(b => b.textContent.slice(0, 30)));
  console.log('buttons under 40px tall:', small.length, small.slice(0, 5));
  console.log('ERRORS:', errors.length ? errors : 'none');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})().catch(async e => { console.error('TEST FAILED:', e.message.split('\n')[0]); try { await global.__page.screenshot({ path: '/tmp/claude-0/s/615183841462/scratchpad/fail.png' }); console.error('modal text:', (await global.__page.locator('.modal').allTextContents()).join('').slice(0, 300)); } catch (_) {} process.exit(2); });
