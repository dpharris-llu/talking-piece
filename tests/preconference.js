// Checks the rebuilt pre-conference: open-ended sessions, the three ways a session ends,
// needs, consent, choice, multiple sessions, early repair, and how preparation carries into meetings.
// Usage: node tests/preconference.js [shotsDir]
const { chromium, devices } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPad (gen 7)'] }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  const r = await p.evaluate(() => {
    const out = {}; newGame({ seed: 7 }); G.hours = 40;
    const labels = S => S.choices().map(x => x.label);
    const pick = (S, re) => { const ch = S.choices().find(x => re.test(x.label)); if (!ch) throw new Error('no choice ' + re + ' in: ' + labels(S).join(' | ')); ch.act(); };
    const has = (S, re) => S.choices().some(x => re.test(x.label));
    const fresh = () => { const c = G.cases.find(x => x.status === 'new' && !isStaff(x.H)) || makeCase('rumour', G.sIds[0], G.sIds[1], G.tIds[0]);
      c.hidden = { bully: false, mandated: null, unwilling: false, rUnwilling: false }; return c; };
    // 1. A skilled session with the harmed person, closed by the facilitator
    let c = fresh(); const hp = P(c.H); hp.traits.trust = 7; hp.traits.fear = 2; hp.traits.anger = 2; hp.traits.voice = 6; hp.ft = null;
    startPre(c.id, 'H'); let S = UI.scene;
    out.openingHasConfidentiality = /can't keep private/.test(labels(S)[0]);
    pick(S, /^Explain who you are/); pick(S, /Ask for their side/); pick(S, /^Reflect back/);
    if (has(S, /What do you need/)) pick(S, /What do you need/);
    if (has(S, /anything else you'd need/)) pick(S, /anything else you'd need/);
    pick(S, /Is it okay if I share/); pick(S, /Lay out the options/);
    out.meters = preMeters(S).includes('Trust in you');
    out.minutesUsed = S.min; out.trustAfter = Math.round(S.trust);
    pick(S, /^Wrap up/); pick(S, /^Finish/);
    const sh = c.prep.H;
    out.H = { sessions: sh.sessions, story: sh.story, needs: sh.needs.length, permission: sh.permission, choice: sh.choice };
    UI.modal = null;
    out.cannotMeetTwiceSameWeek = prepPanel(c).includes('You met this week');
    // 2. Responsible person: ownership grows, willingness, a message to carry
    const rp = P(c.R); rp.traits.trust = 7; rp.traits.pride = 2; rp.traits.shame = 6; rp.traits.anger = 2; rp.traits.voice = 6; rp.ft = null;
    startPre(c.id, 'R'); S = UI.scene;
    pick(S, /^Explain who you are/); pick(S, /^Start with something human|Ask how their week/); pick(S, /Ask for their side/);
    pick(S, /^Reflect back/); pick(S, /Share what .* told you, with their permission/);
    if (has(S, /Who do you think has been affected/)) pick(S, /Who do you think has been affected/);
    out.Rack = c.prep.R.ack;
    if (has(S, /anything you'd want/)) pick(S, /anything you'd want/);
    if (!S.end && !S.endedBy && !S.bell && has(S, /willing to meet/)) pick(S, /willing to meet/);
    const end = S.choices().find(x => /^Wrap up|^Let them go, and tell|^Finish/.test(x.label)); end.act(); if (!S.end) pick(S, /^Finish/); else pick(S, /^Finish/);
    out.R = { ack: c.prep.R.ack, willing: c.prep.R.willing, message: !!c.prep.R.message };
    UI.modal = null;
    // 3. Next week: second session with H, carry the message (possible early repair)
    G.week++;
    out.secondSessionLabel = /Another session/.test(prepPanel(c));
    startPre(c.id, 'H'); S = UI.scene;
    out.secondOpening = labels(S)[0];
    pick(S, /Check back in/);
    if (has(S, /Share the message/)) { pick(S, /Share the message/); out.early = !!S.early; }
    const e2 = S.choices().find(x => /^Wrap up|^Let them go, and tell/.test(x.label)); if (e2) e2.act(); pick(S, /^Finish/);
    out.caseStatusAfter = c.status; UI.modal = null;
    // 4. Patience runs out: the person ends it
    let c2 = fresh(); const p2 = P(c2.R); p2.traits.anger = 9; p2.traits.voice = 0; p2.traits.trust = 1; p2.traits.fear = 4; p2.traits.pride = 8; p2.ft = null;
    startPre(c2.id, 'R'); S = UI.scene; pick(S, /^Get to the point/); pick(S, /Ask for their side/);
    let guard = 0; while (!S.endedBy && !S.bell && !S.end && guard++ < 20) { const ch = S.choices().find(x => !/^Wrap up|That's all|^Reflect|^Pause|Agree with|Reassure/.test(x.label)); ch.act(); }
    out.angryEndedBy = S.endedBy || (S.bell ? 'bell' : 'none'); out.angryMinutes = S.min;
    out.endOptions = labels(S);
    S.choices()[0].act(); pick(S, /^Finish/); UI.modal = null;
    // 5. The bell: a patient, talkative person and a long session
    let c3 = fresh(); const p3 = P(c3.H); p3.traits.voice = 10; p3.traits.anger = 0; p3.traits.fear = 0; p3.traits.trust = 9; p3.ft = null;
    startPre(c3.id, 'H'); S = UI.scene; pick(S, /^Explain who you are/);
    guard = 0; while (!S.endedBy && !S.bell && !S.end && guard++ < 40) { const ch = S.choices().find(x => /^Reflect|^Pause/.test(x.label)) || S.choices().find(x => !/^Wrap up|That's all|Agree with|Reassure|Encourage/.test(x.label)); ch.act(); }
    out.bell = !!S.bell; out.bellMinutes = S.min; out.bellOptions = labels(S);
    S.choices()[0].act(); pick(S, /^Finish/); UI.modal = null;
    // 6. Meetings use the preparation: unprepared vs prepared conference opening
    let c4 = fresh(); startMeeting(c4.id, 'conf'); out.unpreparedBads = UI.scene.bads.map(b => b.t); UI.scene = null;
    let c5 = fresh(); const pr5 = prepOf(c5); Object.assign(pr5.H, { sessions: 1, story: true, trust: 65, prepared: true, breakPlan: true, choice: 'support', supporter: bestFriend(c5.H, c5.R) || counselor().id, permission: true, needs: [hiddenNeeds(c5)[0]] });
    Object.assign(pr5.R, { sessions: 1, story: true, trust: 60, prepared: true, ack: 2, willing: true });
    startMeeting(c5.id, 'conf'); S = UI.scene;
    out.preparedBads = S.bads.map(b => b.t); out.preparedGoods = S.goods.map(g => g.t); out.supporterSeated = S.parts.some(x => x.role === 'sup'); out.accHeadStart = S.acc;
    out.stageOk = stageSVG(S).length > 100;
    UI.scene = null;
    // 7. Shuttle route when the harmed person chose letters
    let c6 = fresh(); const pr6 = prepOf(c6); Object.assign(pr6.H, { sessions: 1, story: true, trust: 55, choice: 'letter', permission: true, needs: [hiddenNeeds(c6)[0]] }); Object.assign(pr6.R, { sessions: 1, story: true, trust: 55, ack: 2 });
    startShuttle(c6.id); S = UI.scene;
    pick(S, /^Sit with/); pick(S, /^Bring/); pick(S, /write back in their own words/); pick(S, /^Carry/); pick(S, /^Write the agreement through/);
    pick(S, /^\+ /); pick(S, /^Read the agreement/); pick(S, /^Close the loop/); pick(S, /^See how it went/);
    out.shuttle = { status: c6.status, repair: c6.outcome && c6.outcome.repair }; UI.modal = null;
    // 8. Family pre-conference
    let c7 = fresh(); startFamPre(c7.id, c7.R); S = UI.scene; pick(S, /^Listen first/); pick(S, /^Explain what a conference/); pick(S, /^Walk them through/); pick(S, /^Wrap up/); pick(S, /^Finish/);
    out.fam = prepOf(c7).fam[c7.R]; UI.modal = null;
    // 9. Old-save migration
    const old = JSON.parse(JSON.stringify(G)); const oc = old.cases.find(x => x.status === 'new'); delete oc.prep; delete oc.actW; oc.pre = { H: { q: 2, willing: false, pressured: false } };
    const mg = migrate(old); const mc = mg.cases.find(x => x.id === oc.id); out.migrated = { choice: mc.prep.H.choice, sessions: mc.prep.H.sessions, actW: mc.actW, noPre: !('pre' in mc) };
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  // visual: a live session and the preparation panel, on the iPad
  const dir = process.argv[2];
  if (dir) {
    await p.evaluate(() => { newGame({ seed: 11 }); G.hours = 20; const c = G.cases.find(x => !isStaff(x.H)) || G.cases[0]; c.hidden.bully = false; c.hidden.mandated = null;
      const hp = P(c.H); hp.traits.trust = 7; hp.traits.fear = 3; hp.traits.voice = 6; hp.ft = null; UI.tab = 'week'; UI.view = { case: c.id }; render(); window._c = c.id; });
    await p.locator('button', { hasText: /Pre-conference with/ }).first().tap();
    for (const re of [/Explain who you are/, /Ask for their side/, /Reflect back/, /What do you need|anything else you'd need/]) await p.locator('.wrap button.choice', { hasText: re }).first().tap();
    await p.screenshot({ path: path.join(dir, 'pc-session.png') });
    for (const re of [/Is it okay if I share/, /Lay out the options/, /Wrap up/, /Finish/]) await p.locator('.wrap button.choice', { hasText: re }).first().tap();
    await p.locator('.modal button', { hasText: 'Continue' }).first().tap();
    await p.locator('button', { hasText: /Pre-conference with/ }).first().tap();
    for (const re of [/Explain who you are/, /Ask for their side/, /Reflect back/]) await p.locator('.wrap button.choice', { hasText: re }).first().tap();
    const sh = await p.locator('.wrap button.choice', { hasText: /Share what .* told you, with/ }).count(); if (sh) await p.locator('.wrap button.choice', { hasText: /Share what .* told you, with/ }).first().tap();
    const w = p.locator('.wrap button.choice', { hasText: /Wrap up|Let them go, and tell/ }); await w.first().tap();
    await p.locator('.wrap button.choice', { hasText: /Finish/ }).first().tap();
    await p.screenshot({ path: path.join(dir, 'pc-debrief.png') });
    await p.locator('.modal button', { hasText: 'Continue' }).first().tap();
    await p.evaluate(() => window.scrollTo(0, 0));
    const card = p.locator('.card', { hasText: '1 · Preparation' }); await card.scrollIntoViewIfNeeded();
    await card.screenshot({ path: path.join(dir, 'pc-panel.png') });
  }
  console.log('errors:', errs.length ? errs : 'none');
  await b.close();
})();
