
/* ===== PRE-CONFERENCES (rebuilt) =====
   A pre-conference is a separate, unhurried meeting with one person before anyone is brought together.
   It has no fixed end: it ends when you close it, when the person has had enough (patience runs out),
   or when the bell rings (about 60 minutes). You can hold several sessions with the same person across weeks. */
Object.assign(PRINCIPLES, {
  impartial:"Facilitators stay impartial. You can care about both people without taking a side. Once you pick one, the other stops trusting the process.",
  needs:"Harm creates needs (Zehr): safety, answers, acknowledgment, having a voice, things put right. Find out what this person needs instead of guessing.",
  consent:"What someone tells you in a pre-conference is theirs. Ask before you carry it to anyone else.",
  prepare:"No surprises: people should know the questions, who will be there, and how to take a break before they walk in.",
  promise:"Be honest about what a meeting can and can't do. Never promise an outcome you don't control, like an apology.",
  options:"The harmed person chooses how to take part: face to face, with a supporter, through letters, or not at all. Every answer is okay.",
  pacing:"Go at the person's pace. When they've had enough, the session is over, even if you didn't get through your list.",
  family:"Families need their own preparation. A parent who walks in cold often defends or punishes. A prepared one supports."
});
const NEEDS = {
  safety:{label:'Safety'}, answers:{label:'Answers'}, ack:{label:'Acknowledgment'}, restore:{label:'Making it right'},
  voice:{label:'Being heard'}, respect:{label:'Respect'}, plan:{label:'A plan'}
};
// which need each of CASES[type].needs (n) and CASES[type].repair (r) speaks to
const NEEDMAP = {
  fight:{n:['safety','restore','ack'], r:['safety','restore','ack']},
  theft:{n:['restore','answers','safety'], r:['restore','restore','answers']},
  groupchat:{n:['restore','ack','safety'], r:['restore','ack','safety']},
  cursing:{n:['answers','respect','plan'], r:['ack','plan','respect']},
  vandalism:{n:['restore','ack','respect'], r:['restore','restore','respect']},
  exclusion:{n:['safety','respect','plan'], r:['safety','respect','ack']},
  rumour:{n:['restore','voice','respect'], r:['restore','ack','plan']},
  defiance:{n:['plan','answers','respect'], r:['answers','plan','respect']}
};
const LIGHT_NEEDS = ['ack','answers','voice'];
// each side remembers it differently (multiple truths)
const STORY = {
  fight:{R:"They got in my face first. I was defending myself.", H:"I never touched them until they shoved me."},
  theft:{R:"I was going to give it back. I was just messing around.", H:"They took it on purpose. It sat in their locker for two days."},
  groupchat:{R:"It was a joke. Like five people saw it.", H:"The whole grade saw it. People still send me screenshots."},
  cursing:{R:"They called me out in front of everybody first. I'd already asked to go to the nurse.", H:"I asked them to put the phone away. That was all."},
  vandalism:{R:"It was already messed up. We just added to it.", H:"That wall was clean on Monday. I painted it myself in August."},
  exclusion:{R:"I never said nobody could sit with them. People just don't want to.", H:"They told everyone. I heard them say it."},
  rumour:{R:"I only told one person. I didn't think it would spread.", H:"They told everybody. It was all over by lunch."},
  defiance:{R:"I already moved twice that week. It's always me.", H:"I asked three times. They ignored me."}
};
const CHOICE_TEXT = {meet:'meet face to face', support:'meet, with a supporter there', letter:'letters or messages through you, not face to face', none:'nothing for now'};

function newSide(){ return {sessions:0, trust:null, lastW:-9, lastY:0, story:false, ack:0, prepared:false, breakPlan:false, supporter:null,
  permission:null, choice:null, willing:null, needs:[], promise:false, expect:false, pressured:false, message:null, gotMessage:false, confx:false}; }
function newPrep(){ return {R:newSide(), H:newSide(), fam:{}, side:null, breach:false}; }
function prepOf(c){ if(!c.prep) c.prep=newPrep(); return c.prep; }
function touch(c){ if(c.status==='new') c.status='prog'; c.actW=G.week; }
function hiddenNeeds(c){ const h=hstr(c.id+'|needs'); const i=h%3, j=(i+1+((h>>>4)%2))%3; return [i,j]; }
function needKey(c,i){ return NEEDMAP[c.type].n[i]; }
function needsLabel(c, list){ return list.map(i=>NEEDS[needKey(c,i)].label).join(', '); }
function ftOf(id){ const p=P(id); if(p.ft==null) p.ft = isStaff(id) ? clamp(38+p.buyin/3) : clamp(22+p.traits.trust*5); return p.ft; }
function bestFriend(id, not){
  let best=null, bv=10;
  for(const k in G.rel){ const v=G.rel[k]; if(v<=bv) continue; const [a,b]=k.split('|'); const o = a===id?b:b===id?a:null;
    if(o && o!==not && G.ppl[o] && !isStaff(o)){ best=o; bv=v; } }
  return best;
}
function apDue(c){ if(c.status==='new') return true; const act=c.actW==null?c.w:c.actW; return (G.week-act)>=2 || (G.week-c.w)>=3; }

/* --- the session --- */
function startPre(caseId, who){
  const c=caseById(caseId), pr=prepOf(c), sd=pr[who], id=c[who], p=P(id), staff=isStaff(id), t=p.traits;
  spend(1); costEnergy(4); touch(c);
  sd.sessions++; sd.lastW=G.week; sd.lastY=G.year;
  const n=sd.sessions;
  const trust0 = clamp(sd.trust==null ? ftOf(id) : sd.trust-3);
  const pat0 = staff ? 70 : clamp(46 + t.voice*2 - t.anger*2.2 - t.fear + t.trust*1.2 + (n>1?6:0), 24, 80);
  const S={kind:'pre', title:`${n>1?'Pre-conference, session '+n:'Pre-conference'} with ${full(id)}`,
    sub:`${CASES[c.type].label} · ${who==='R'?'responsible':'harmed'}`, c, pr, sd, who, id, other:who==='R'?c.H:c.R, staff, n,
    lines:[], goods:[], bads:[], parts:[{id,calm:pat0,open:trust0}], revealed:[], min:0, pat:pat0, trust:trust0, used:{}, turn:0, opened:false, needAsk:0};
  say(S,null, staff ? `${nm(id)} meets you in their classroom after the last bell.` :
    n>1 ? `${nm(id)} comes back to your office. ` + pick(['They sit down faster this time.','They drop their backpack by the door.','They nod at you.']) :
    `${nm(id)} sits down across from you in your office. ` + pick(['They keep their backpack on.','They look at the door.','They pick at a thread on their sleeve.','They seem curious, a little wary.']));
  S.choices=()=>preChoices(S);
  UI.scene=S; render();
}
function preRevealTrait(S, trait){ if(reveal(S.id, trait)) S.revealed.push(trait); }
function addNote(c, t){ c.notes=c.notes||[]; if(!c.notes.includes(t)) c.notes.push(t); }
function goodOnce(S, key, t, why){ S.used['g_'+key] || (S.used['g_'+key]=true, good(S,t,why)); }
// every move takes time and attention
function tick(S, minutes, dpat, dtrust){
  S.min+=minutes; S.pat=clamp(S.pat+dpat); S.trust=clamp(S.trust+dtrust); S.turn++;
  S.parts[0].calm=S.pat; S.parts[0].open=S.trust;
  if(S.disclosed || S.end) return;
  if(S.pat<=0 && !S.endedBy){ S.endedBy='them';
    if(S.fam){ say(S,null,`${S.label}: "I have to go. Can we talk another time?"`); return; }
    say(S,S.id, S.staff ? 'I\'m sorry, I have to get to a meeting. Can we pick this up another time?' : pick(['Can I go back to class now?','I don\'t want to talk anymore.','Are we done? I\'m done.']));
    say(S,null, S.staff ? 'They\'re already gathering their things.' : 'They\'re already standing up.'); return; }
  if(S.min>=60 && !S.bell){ S.bell=true; sys(S,'The bell rings. You have a minute or two left.'); }
}

function preChoices(S){
  const c=S.c, pr=S.pr, sd=S.sd, p=P(S.id), t=p.traits, R=nm(c.R), H=nm(c.H), O=nm(S.other), isH=S.who==='H', ch=[];
  if(S.disclosed && !S.disclosureHandled) return disclosureChoices(S);
  if(S.end) return [{label:'Finish', cls:'primary', act:()=>finishPre(S)}];
  if(S.endedBy==='them') return [
    {label:`Let them go, and tell them when you'll check back.`, tag:'Respect', act:()=>{ say(S,'you','Thanks for giving me this much. I\'ll find you later this week, and you can always come find me.'); say(S,S.id,'...Okay.'); goodOnce(S,'pace','You let them end it when they\'d had enough.', PRINCIPLES.pacing); S.end=true; }},
    {label:`Ask for "just one more minute."`, act:()=>{ say(S,'you','Just one more minute, I promise.'); say(S,null,`${nm(S.id)} sits back down, but they're gone.`); S.trust=clamp(S.trust-10); bad(S,'They told you they were done and you kept them.', PRINCIPLES.pacing); S.end=true; }}];
  if(S.bell) return [
    {label:`Wrap up quickly: what you heard, what happens next, and when you'll check back.`, cls:'primary', act:()=>wrapUp(S,true)},
    {label:`Let them go.`, act:()=>{ say(S,'you','Go ahead, you\'ll be late.'); S.end=true; }}];
  if(!S.opened){
    if(S.n===1) ch.push({label:`Explain who you are, that this is their choice, and the one thing you can't keep private: if they aren't safe.`, tag:'Frame', act:()=>{
      S.opened=true; sd.confx=true;
      say(S,'you','I\'m not here to hand out punishments. I want to hear your side, and nothing happens next without you agreeing to it. What you tell me stays with me, with one exception: if I learn you\'re not safe, I have to get you help.');
      say(S,S.id, S.staff ? 'Okay. I appreciate you coming to me.' : t.trust>=5 ? 'Okay. That\'s... different.' : 'Adults always say that.');
      good(S,'You explained the process, that it\'s voluntary, and the limits of confidentiality.', PRINCIPLES.voluntary); tick(S,5,2,8); }});
    else ch.push({label:`Check back in: "What's been on your mind since we talked?"`, tag:'Connection', act:()=>{
      S.opened=true; say(S,'you','What\'s been on your mind since we talked?');
      say(S,S.id, S.trust>=50 ? pick(['Honestly, I kept thinking about what you asked.','It\'s been a little better, I guess.','I talked to my '+(S.staff?'partner':p.fam.rel)+' about it.']) : 'Not much.');
      good(S,'You picked up where you left off instead of starting over.', PRINCIPLES.with); tick(S,4,4,6); }});
    ch.push({label:`Start with something human: ask how their week has been.`, tag:'Connection', act:()=>connectMove(S)});
    if(S.n===1) ch.push({label:`Get to the point: "You'll be meeting with ${O} on Thursday to sort this out."`, act:()=>{
      S.opened=true; say(S,'you',`You and ${O} are going to sit down Thursday and sort this out.`);
      say(S,S.id, isH ? (S.staff?'Oh. I wasn\'t asked.':'Do I have to? I don\'t want to be in a room with them.') : 'Whatever.');
      bad(S,'You told them they would be meeting instead of asking. That removed their choice.', PRINCIPLES.voluntary);
      if(isH) sd.pressured=true; tick(S,2,-8,-14); }});
    return ch;
  }
  const heard = S.used.story || sd.story;
  // --- listening ---
  if(!S.used.connect && S.turn<=2) ch.push({label:`Ask how their week has been.`, tag:'Connection', act:()=>connectMove(S)});
  if(!S.used.story) ch.push({label: sd.story ? `Ask whether anything looks different to them now.` : `Ask for their side: "What happened, from where you sit?"`, tag:'Listen', act:()=>storyMove(S)});
  if(S.lastSub && S.reflAt!==S.turn && (S.reflN||0)<3) ch.push({label:`Reflect back what you heard: "So what I'm hearing is..."`, tag:'Listen', act:()=>reflectMove(S)});
  if(S.lastSub && S.pauseAt!==S.turn && (S.pauseN||0)<2) ch.push({label:`Pause. Let them fill the silence.`, tag:'Silence', act:()=>pauseMove(S)});
  if(heard && !S.used.hardest) ch.push({label:`Ask: "What's been the hardest part of this for you?"`, tag:'Listen', act:()=>hardestMove(S)});
  if(isH && heard && S.needAsk<2 && sd.needs.length<2) ch.push({label: sd.needs.length ? `Ask: "Is there anything else you'd need?"` : `Ask: "What do you need, for this to feel more resolved?"`, tag:'Needs', act:()=>needsMove(S)});
  if(!S.staff && !S.used.before) ch.push({label:`Ask whether anything like this has happened before.`, act:()=>beforeMove(S)});
  if(!S.staff && !S.used.home) ch.push({label:`Ask how things are going outside of school.`, act:()=>homeMove(S)});
  // --- responsibility (R) ---
  if(!isH && heard && !S.used.affected) ch.push({label:`Ask: "Who do you think has been affected by this?"`, tag:'Question', act:()=>affectedMove(S)});
  if(!isH && heard && !S.used.persp) ch.push({label:`Ask: "What do you think this has been like for ${H}?"`, tag:'Question', act:()=>perspMove(S)});
  if(!isH && pr.H.story && !S.used.shareH){
    if(pr.H.permission===true) ch.push({label:`Share what ${H} told you, with their permission.`, tag:'Consent', act:()=>shareHMove(S,true)});
    else ch.push({label:`Tell ${R} what ${H} told you about how it hit them.`, act:()=>shareHMove(S,false)});
  }
  // --- consent, impartiality ---
  if(isH && heard && sd.permission==null && !S.used.perm) ch.push({label:`Ask: "Is it okay if I share some of what you told me with ${R}?"`, tag:'Consent', act:()=>permMove(S)});
  if(heard && !S.used.side && !pr.side) ch.push({label: isH ? `Agree with them: "${R} was completely out of line."` : `Agree with them: "Sounds like ${H} kind of had it coming."`, act:()=>{
    S.used.side=true; pr.side=S.who; say(S,'you', isH?`${R} was completely out of line.`:`Honestly, it sounds like ${H} kind of had it coming.`);
    say(S,S.id, isH?'Right? Thank you.':'See? That\'s what I\'m saying.');
    bad(S,`You took ${nm(S.id)}'s side. Word travels, and ${O} will hear that you're not neutral.`, PRINCIPLES.impartial); tick(S,2,3,5); }});
  // --- preparing ---
  if(heard && !S.staff && !sd.supporter && !S.used.sup) ch.push({label:`Ask: "If you ever did meet, who would you want there with you?"`, tag:'Prepare', act:()=>supporterMove(S)});
  if(heard && !sd.prepared) ch.push({label:`Walk them through the questions you'd ask at a meeting, so nothing is a surprise.`, tag:'Prepare', act:()=>prepareMove(S)});
  if(heard && !sd.breakPlan) ch.push({label:`Ask what it looks like when things get to be too much, and agree on a signal for a break.`, tag:'Prepare', act:()=>breakMove(S)});
  if(heard && !sd.expect && !S.used.expect) ch.push({label:`Be honest about what a meeting can and can't do.`, tag:'Honesty', act:()=>expectMove(S)});
  if(heard && !sd.promise && !S.used.promise && !S.used.expect) ch.push({label: isH ? `Reassure them: "Don't worry. ${R} will apologize to you."` : `Reassure them: "Do this and it won't go on your record."`, act:()=>{
    S.used.promise=true; sd.promise=true; say(S,'you', isH?`Don't worry. ${R} will apologize to you.`:`Do this and it won't go on your record.`);
    say(S,S.id, isH?'...Really? Okay.':'For real? Okay.');
    bad(S,'You promised an outcome you don\'t control.', PRINCIPLES.promise); tick(S,2,3,4); }});
  // --- deciding ---
  if(isH && heard && !S.used.choice) ch.push({label:`Lay out the options: meet, meet with a supporter, letters or messages through you, or nothing for now. Any answer is okay.`, tag:'Choice', act:()=>choiceMove(S)});
  if(isH && heard && !S.used.choice && !S.used.push && !sd.choice) ch.push({label:`Encourage them: "It would really help ${R} if you agreed to meet."`, act:()=>{
    S.used.push=true; S.used.choice=true; sd.pressured=true; sd.choice='meet';
    say(S,'you',`It would really help ${R} if you agreed to meet.`); say(S,S.id,'...I guess. If I have to.');
    bad(S,'You asked the harmed person to meet for the responsible person\'s sake. That is pressure.', PRINCIPLES.voluntary); tick(S,3,-6,-8); }});
  if(!isH && heard && !S.used.willing && sd.willing!==true) ch.push({label:`Ask whether they'd be willing to meet ${H}, hear them out, and help make it right.`, tag:'Choice', act:()=>willingMove(S)});
  // --- early repair ---
  if(!isH && sd.ack>=2 && !sd.message && !S.used.msg) ch.push({label:`Ask: "Is there anything you'd want ${H} to know?"`, tag:'Repair', act:()=>messageMove(S)});
  if(isH && pr.R.message && !sd.gotMessage) ch.push({label:`Share the message ${R} asked you to carry.`, tag:'Repair', act:()=>carryMove(S)});
  // --- closing ---
  if(S.turn>=2){
    ch.push({label:`Wrap up: say what you heard, what happens next, and when you'll check back.`, cls:'secondary', act:()=>wrapUp(S,false)});
    ch.push({label:`"That's all I need. You can go."`, cls:'ghost', act:()=>{ say(S,'you','That\'s all I need. You can go.'); say(S,null,`${nm(S.id)} leaves without looking back.`); S.trust=clamp(S.trust-5); S.end=true; }});
  }
  return ch;
}

/* --- moves --- */
function connectMove(S){
  const p=P(S.id); S.used.connect=true; S.opened=true;
  say(S,'you', S.n>1 ? 'How\'s your week been, apart from all this?' : 'Before anything else, how\'s your week been?');
  if(S.staff){ say(S,S.id, pick(['Long. Report cards are due.','Honestly? I\'m tired.','Better now that it\'s Friday-adjacent.'])); }
  else { const d=domTrait(p,['home','fear','voice','pride']); preRevealTrait(S,d);
    say(S,S.id, {home:'Long. Stuff at home is kind of a lot.',fear:'I don\'t know. I\'ve been kind of on edge.',voice:'Honestly? You\'re the first person who asked.',pride:'Fine. I\'m fine.'}[d]); }
  goodOnce(S,'connect','You connected before you asked about the harm.', PRINCIPLES.with);
  tick(S,5,5,6);
}
function storyMove(S){
  const c=S.c, p=P(S.id), t=p.traits, sd=S.sd; S.used.story=true; S.lastSub=true;
  const again = sd.story; const claim = STORY[c.type][S.who];
  say(S,'you', again ? 'Does any of it look different to you now?' : 'What happened, from where you sit?');
  if(S.who==='R'){
    const th = 38 + t.pride*1.5 + (c.hidden.bully?8:0);
    const d=domTrait(p); preRevealTrait(S,d);
    if(S.trust>=th){
      say(S,S.id, `I ${fill(CASES[c.type].act,c)}. ` + pick(MOTIVE[d]) + (again ? ' I\'ve been thinking about it.' : ''));
      if(!again) say(S,S.id, claim);
      sd.ack=Math.max(sd.ack, again?2:1);
    } else {
      say(S,S.id, claim + ' ' + pick(['Everybody\'s making it bigger than it was.','Ask them what they did first.','I don\'t know. Stuff happened.']));
    }
    if(c.hidden.bully){ say(S,S.id,'It\'s just jokes. Everybody does it to them.'); c.found.bullyHint=true; addNote(c,`${nm(S.id)} called it "just jokes. Everybody does it." That could be a pattern.`); }
  } else {
    const d=domTrait(p,['fear','pride','voice','shame','anger','trust']); preRevealTrait(S,d);
    if(S.trust>=35 || S.staff){ say(S,S.id, fill(pick(CASES[c.type].impact),c) + ' ' + pick(HTHOUGHT[d])); say(S,S.id, claim); }
    else { say(S,S.id, claim + ' ...I don\'t really want to get into it.'); }
  }
  if(!again){ addNote(c, `${nm(S.id)}'s account: "${claim}"`); addNote(c, `${nm(S.id)}: ${TRAITS[domTrait(p)].hint}.`); }
  sd.story=true;
  if(S.pr.R.story && S.pr.H.story) goodOnce(S,'truths','You\'ve now heard both stories separately. They don\'t match, and they don\'t have to.', PRINCIPLES.truths);
  tick(S,10,-7,3);
}
function reflectMove(S){
  const c=S.c, sd=S.sd; S.reflAt=S.turn; S.reflN=(S.reflN||0)+1;
  say(S,'you', S.who==='H' ? 'So what I\'m hearing is that this has been a lot heavier than anyone saw. Did I get that right?' : 'So what I\'m hearing is that there\'s more going on than what\'s on the referral. Is that fair?');
  tick(S,3,5,6);
  if(S.who==='H' && S.trust>=55 && sd.needs.length<2 && !S.used.reflNeed){
    S.used.reflNeed=true; const hn=hiddenNeeds(c).filter(i=>!sd.needs.includes(i));
    if(hn.length){ const i=hn[0]; sd.needs.push(i); say(S,S.id,'Yeah. Exactly. And honestly? ' + CASES[c.type].needs[i]); addNote(c,`${nm(c.H)} needs: ${NEEDS[needKey(c,i)].label.toLowerCase()}.`); }
  } else say(S,S.id, S.trust>=50 ? 'Yeah. Exactly.' : '...Kind of.');
  goodOnce(S,'reflect','You reflected back what you heard.', PRINCIPLES.reflect);
}
function pauseMove(S){
  const p=P(S.id), sd=S.sd; S.pauseAt=S.turn; S.pauseN=(S.pauseN||0)+1;
  say(S,null,'You wait. Ten seconds. Twenty.');
  if(p.traits.voice>=5 || S.staff){
    if(S.who==='R' && S.trust>=50 && sd.ack>=1 && sd.ack<3){ say(S,S.id,`...I keep thinking about how ${nm(S.c.H)} looked.`); sd.ack++; }
    else say(S,S.id, S.staff ? '...I think I took it more personally than I let on.' : '...Nobody ever waits for me to finish.');
    tick(S,2,3,5);
  } else { say(S,S.id,'...'); tick(S,2,3,1); }
  goodOnce(S,'pause','You let silence do its work.', PRINCIPLES.silence);
}
function hardestMove(S){
  const p=P(S.id); S.used.hardest=true; S.lastSub=true;
  say(S,'you','What\'s been the hardest part of this for you?');
  const d=domTrait(p,['fear','pride','voice','shame','anger','home','trust']);
  if(S.trust>=40 || S.staff){ preRevealTrait(S,d); say(S,S.id, HARDEST[d]); tick(S,7,-5,4); }
  else { say(S,S.id,'I don\'t know.'); tick(S,7,-6,0); }
}
function needsMove(S){
  const c=S.c, sd=S.sd; S.needAsk++; S.lastSub=true; const first=!sd.needs.length;
  say(S,'you', first ? 'What do you need, for this to feel more resolved?' : 'Is there anything else you\'d need?');
  const hn=hiddenNeeds(c).filter(i=>!sd.needs.includes(i));
  if(hn.length && (S.trust >= (first?40:52) || S.staff)){
    const i=hn[0]; sd.needs.push(i); say(S,S.id, CASES[c.type].needs[i]);
    addNote(c,`${nm(c.H)} needs: ${NEEDS[needKey(c,i)].label.toLowerCase()}.`);
    goodOnce(S,'needs','You asked what they need instead of deciding for them.', PRINCIPLES.needs); tick(S,7,-5,3);
  } else { say(S,S.id, first ? 'I don\'t know. I just want it to be over.' : 'I don\'t know. Maybe? I\'d have to think.'); tick(S,7,-6,1); }
}
function beforeMove(S){
  const c=S.c; S.used.before=true; S.lastSub=true;
  say(S,'you','Has anything like this happened before?');
  if(c.hidden.bully && S.who==='H'){
    if(S.trust>=40){ say(S,S.id,`...It's been every day since the start of the year. ${nm(c.R)} and their friends. If I tell, it gets worse.`);
      c.found.bully=true; addNote(c,`⚠ Ongoing bullying: ${nm(c.H)} describes daily targeting by ${nm(c.R)} and a group. There's a real power imbalance.`);
      good(S,'You uncovered a pattern of ongoing bullying.', PRINCIPLES.power); tick(S,6,-4,4); }
    else { say(S,S.id,'...No. It\'s fine.'); say(S,null,'They hesitated before they said it.'); addNote(c,`${nm(c.H)} hesitated when you asked if it had happened before.`); tick(S,4,-5,0); }
  } else if(c.hidden.bully && S.who==='R'){
    say(S,S.id,'I mean, we mess with them sometimes. It\'s not a big deal.'); c.found.bullyHint=true;
    addNote(c,`${nm(c.R)} admits to "messing with" ${nm(c.H)} repeatedly.`); tick(S,4,-4,0);
  } else if(c.prev){
    const pc=caseById(c.prev); say(S,S.id,`Yeah. ${pc?'Back in week '+pc.w+'. ':''}It never really got fixed.`);
    addNote(c,'This conflict has happened before.'); tick(S,4,-3,2);
  } else { say(S,S.id, pick(['No. This was the first time.','Not really. We used to be cool, actually.','No, we don\'t really know each other.'])); tick(S,4,-3,1); }
}
function homeMove(S){
  const c=S.c, p=P(S.id), sd=S.sd; S.used.home=true; S.lastSub=true;
  say(S,'you','How are things going outside of school?');
  preRevealTrait(S,'home');
  if(c.hidden.mandated===S.who && S.trust >= (sd.confx?44:52)){
    say(S,null,`${nm(S.id)} goes quiet for a long moment.`);
    say(S,S.id, sd.confx ? 'You said if I wasn\'t safe you\'d have to tell someone. ...I think I want you to. It gets scary at home when an adult there has been drinking. I stay at school late so I don\'t have to go back.'
      : 'Can I tell you something if you promise not to tell? It gets... scary at home when an adult there has been drinking. I stay at school late so I don\'t have to go back.');
    say(S,null,'They pull their sleeve down over a bruise.');
    S.disclosed=true; tick(S,8,0,2); return;
  }
  if(c.hidden.mandated===S.who){ say(S,S.id,'Fine.'); say(S,null,'They answered a little too fast.'); if(G.diff==='easy') addNote(c,'Hint: something may be wrong at home. More trust might help them share.'); tick(S,4,-4,0); return; }
  if(p.traits.home>=7){ say(S,S.id, pick(['My parents are fighting a lot. And we might have to move.','My mom works nights now, so I watch my little brothers.','My grandpa\'s sick. Everyone\'s stressed.'])); addNote(c,`${nm(S.id)} is carrying a lot at home.`); tick(S,6,-2,5); }
  else { say(S,S.id, pick(['Pretty normal.','Good, actually. My cousin\'s staying with us.','Fine. Boring.'])); tick(S,4,-2,2); }
}
function disclosureChoices(S){
  const c=S.c;
  return [
    {label:`Gently: "Thank you for telling me. I can't keep this secret, because my job is to make sure you're safe. I'm going to talk with ${nm(counselor().id)} and make a report today, and I'll be with you through it."`, act:()=>{
      S.disclosureHandled='report'; c.found.mandated=true; c.reported=true; G.st.reports++;
      say(S,'you','Thank you for trusting me with that. I can\'t keep it secret, because keeping you safe matters most. I\'ll be with you the whole way.');
      say(S,S.id, S.sd.confx ? '...Okay. You did say that.' : '...You said... okay. Will I get in trouble?'); say(S,'you','No. You did the right thing by telling me.');
      if(!S.sd.confx){ S.trust=clamp(S.trust-8); bad(S,'You hadn\'t explained the limits of confidentiality up front, so the report felt like a betrayal. Say it at the start next time.', PRINCIPLES.mandated); }
      good(S,'You made the mandated report and stayed with them.', PRINCIPLES.mandated);
      counselor().buyin=clamp(counselor().buyin+6); principal().buyin=clamp(principal().buyin+3);
      sys(S,'The restorative process pauses. The case is now referred for safety support.'); S.end=true; }},
    {label:`Promise: "This stays between us. I won't tell anyone."`, act:()=>{
      S.disclosureHandled='secret'; c.found.mandated=true; c.secret=true;
      say(S,'you','I promise this stays between us.'); say(S,S.id,'...Okay.');
      bad(S,'You promised secrecy about possible abuse. That breaks your duty as a mandated reporter and leaves the student unsafe.', PRINCIPLES.mandated);
      G.st.backfires++; G.later.push({y:G.year,w:G.week+ri(2,4),kind:'secret',id:S.id}); }},
    {label:`Steer back: "Let's focus on what happened with ${nm(S.other)}."`, act:()=>{
      S.disclosureHandled='ignore'; c.found.mandated=true;
      say(S,'you',`Let's focus on what happened with ${nm(S.other)}.`); say(S,null,`${nm(S.id)} nods and stops talking. The moment is gone.`);
      bad(S,'They disclosed possible abuse and you moved on. That is a mandated report you didn\'t make.', PRINCIPLES.mandated);
      G.st.backfires++; G.later.push({y:G.year,w:G.week+ri(2,4),kind:'missed',id:S.id}); S.trust=clamp(S.trust-15); }}];
}
function affectedMove(S){
  const c=S.c, p=P(S.id), sd=S.sd; S.used.affected=true; S.lastSub=true;
  say(S,'you','Who do you think has been affected by this?');
  if(p.traits.pride>=7 && S.trust<60){ preRevealTrait(S,'pride'); say(S,S.id,`${nm(c.H)}, maybe. But they were fine. They're being dramatic.`); tick(S,6,-7,0); return; }
  if(S.trust>=42){
    if(p.traits.shame>=6){ preRevealTrait(S,'shame'); say(S,S.id,`${nm(c.H)}. And me, I guess. I feel like everyone thinks I'm the bad kid now.`); }
    else say(S,S.id,`${nm(c.H)}. And probably their family. And mine, when they find out.`);
    sd.ack=Math.min(3,sd.ack+1); tick(S,6,-5,3);
  } else { say(S,S.id,'Me. I\'m the one in trouble.'); tick(S,6,-6,0); }
}
function perspMove(S){
  const c=S.c, sd=S.sd; S.used.persp=true; S.lastSub=true;
  say(S,'you',`What do you think this has been like for ${nm(c.H)}?`);
  if(S.trust>=52){ say(S,S.id, pick(['...Probably bad. Like, everyone saw.','I don\'t know. Embarrassing? Scary, maybe.','Probably like how I felt last year, when it was me.'])); sd.ack=Math.min(3,sd.ack+1); tick(S,7,-6,3);
    goodOnce(S,'persp','You helped them step into the other person\'s shoes.', PRINCIPLES.with); }
  else { say(S,S.id,'How would I know? Ask them.'); tick(S,7,-10,-2); }
}
function shareHMove(S, permitted){
  const c=S.c, p=P(S.id), sd=S.sd; S.used.shareH=true; S.lastSub=true;
  say(S,'you', `${permitted?nm(c.H)+' said I could share this. ':''}They told me: "${fill(CASES[c.type].impact[hstr(c.id)%CASES[c.type].impact.length],c)}"`);
  if(S.trust>=40 || p.traits.shame>=5){ say(S,S.id,'...I didn\'t know it was like that for them.'); sd.ack=Math.min(3,sd.ack+(p.traits.shame>=5||S.trust>=58?2:1)); tick(S,8,-4,2); }
  else { say(S,S.id,'That\'s their side.'); sd.ack=Math.min(3,sd.ack+1); tick(S,8,-6,0); }
  if(permitted) good(S,`You carried ${nm(c.H)}'s words with their permission.`, PRINCIPLES.consent);
  else { S.pr.breach=true; bad(S,`You shared what ${nm(c.H)} told you without asking them first.`, PRINCIPLES.consent);
    if(c.hidden.bully){ G.recur.push({y:G.year,w:G.week+ri(1,2),type:'rumour',R:c.R,H:c.H,prev:c.id}); bad(S,`${nm(c.R)} now knows ${nm(c.H)} talked. In a bullying situation that can bring retaliation.`, PRINCIPLES.power); } }
}
function permMove(S){
  const c=S.c, sd=S.sd; S.used.perm=true;
  say(S,'you',`Is it okay if I share some of what you told me with ${nm(c.R)}?`);
  if(c.hidden.bully){ say(S,S.id,'No! Please. If they know I talked to you, it gets worse.'); sd.permission=false; c.found.bullyHint=true; addNote(c,`${nm(c.H)} is afraid of retaliation if ${nm(c.R)} learns they spoke up. They said no to sharing.`); }
  else if(S.trust>=35 || S.staff){ say(S,S.id,'Yeah. I want them to know.'); sd.permission=true; }
  else { say(S,S.id,'...Only the part about how it affected me. Not the rest.'); sd.permission=true; }
  goodOnce(S,'perm','You asked before carrying their words to anyone.', PRINCIPLES.consent); tick(S,3,0,4);
}
function supporterMove(S){
  const c=S.c, sd=S.sd; S.used.sup=true;
  say(S,'you','If you ever did meet, who would you want there with you?');
  const f=bestFriend(S.id, S.other); const sup = f || counselor().id; sd.supporter=sup;
  say(S,S.id, f ? `${nm(f)}, probably. They always have my back.` : `Maybe ${nm(counselor().id)}? I don't really have anyone.`);
  addNote(c,`${nm(S.id)} would want ${nm(sup)} with them.`); goodOnce(S,'sup','You asked who would help them feel safe.', PRINCIPLES.prepare); tick(S,4,0,3);
}
function prepareMove(S){
  const sd=S.sd; sd.prepared=true;
  say(S,'you', S.who==='R' ? 'If we meet, I\'ll ask you what happened, what you were thinking, who was affected, and what you can do to make it right. You don\'t have to have perfect answers.'
    : 'If we meet, I\'ll ask you what you thought when it happened, how it\'s affected you, what\'s been hardest, and what you need. You can pass on any question.');
  say(S,S.id, S.who==='R' ? 'So you\'d ask me what I was thinking. Okay. I\'ll think about it.' : 'I can pass? Okay. That helps.');
  goodOnce(S,'prep','You walked them through the questions. No surprises.', PRINCIPLES.prepare); tick(S,10,-4,3);
}
function breakMove(S){
  const p=P(S.id), t=p.traits, sd=S.sd; sd.breakPlan=true;
  say(S,'you','What does it look like when this starts to get to be too much for you? Let\'s pick a signal, so you can take a break any time.');
  if(t.anger>=6){ preRevealTrait(S,'anger'); say(S,S.id,'I get hot. My hands shake. If I tap the table, that means I need to walk.'); }
  else if(t.fear>=6){ preRevealTrait(S,'fear'); say(S,S.id,'I go quiet. If I look at you, can we stop for a second?'); }
  else say(S,S.id, S.staff?'I\'ll just say I need a minute.':'I\'ll just say "pass." Is that okay?');
  goodOnce(S,'break','You planned for hard moments before they happen.', PRINCIPLES.prepare); tick(S,6,-1,3);
}
function expectMove(S){
  const c=S.c, sd=S.sd; S.used.expect=true; sd.expect=true;
  say(S,'you', S.who==='H' ? `I can't promise how ${nm(c.R)} will respond, or that they'll apologize. I can promise you'll be heard, you'll have a say in what happens, and you can stop any time.`
    : `This isn't a way out of consequences, and it isn't a trial either. You'll hear how this affected people, and you'll get a say in making it right.`);
  say(S,S.id, S.who==='H' ? '...Okay. At least that\'s honest.' : 'Okay. That\'s fair, I guess.');
  goodOnce(S,'expect','You were honest about what a meeting can and can\'t do.', PRINCIPLES.promise); tick(S,5,-1,4);
}
function choiceMove(S){
  const c=S.c, p=P(S.id), t=p.traits, sd=S.sd; S.used.choice=true;
  say(S,'you',`There are a few ways this can go. You could sit down with ${nm(c.R)} with me there. You could bring someone you trust. I could carry letters or messages back and forth, so you never have to be in the room. Or we can leave it for now. Any of those is okay.`);
  let choice;
  if(S.staff) choice='meet';
  else if(c.hidden.bully) choice='none';
  else if(c.hidden.unwilling) choice = S.trust>=62 && t.fear<8 ? 'support' : S.trust>=35 ? 'letter' : 'none';
  else choice = t.fear>=6 ? 'support' : 'meet';
  sd.choice=choice;
  const line = {meet: S.staff?'Yes. I\'d like to talk with them.':'...Yeah. Okay. If you\'re there.',
    support: sd.supporter ? `Only if ${nm(sd.supporter)} can be there too.` : 'Only if someone I trust is there with me.',
    letter:'I don\'t want to be in a room with them. But... maybe they could write something? And I could write back?',
    none:'I just want it to stop. Please don\'t make me sit with them.'}[choice];
  say(S,S.id,line);
  if(choice==='letter'||choice==='none'){ c.found.unwilling=true; addNote(c,`${nm(c.H)} does not want to meet face to face${choice==='letter'?', but would trade letters or messages':''}. Honor that.`); }
  else { c.found.hWilling=true; addNote(c,`${nm(c.H)} chose to ${CHOICE_TEXT[choice]}.`); }
  if(choice==='support' && !sd.supporter && !S.used.sup) sys(S,'They want a supporter. Ask who.');
  good(S,'You offered real options and let them choose.', PRINCIPLES.options); tick(S,8,-3,4);
}
function willingMove(S){
  const c=S.c, sd=S.sd; S.used.willing=true;
  say(S,'you',`Would you be willing to meet ${nm(c.H)}, hear them out, and help make it right? It's okay to say not yet.`);
  const need = c.hidden.rUnwilling ? 55 : 40;
  if(sd.ack>=1 && S.trust>=need){ say(S,S.id,'...Yeah. I\'ll do it.'); sd.willing=true; c.found.rWilling=true; c.hidden.rUnwilling=false; addNote(c,`${nm(c.R)} is willing to meet.`); tick(S,4,-2,3); }
  else { say(S,S.id, sd.ack<1 ? 'Why would I? I didn\'t even do anything that bad.' : 'Not yet. Just give me the suspension.'); sd.willing=false; c.found.rUnwilling=true;
    addNote(c,`${nm(c.R)} refuses to meet for now. ${sd.ack<1?'They don\'t see the harm yet.':'More trust might change that.'}`); tick(S,4,-5,0); }
}
function messageMove(S){
  const c=S.c, sd=S.sd; S.used.msg=true;
  say(S,'you',`Is there anything you'd want ${nm(c.H)} to know? I can carry it, in your words, if you want.`);
  const text = `I'm sorry I ${fill(CASES[c.type].act,c).replace(/\bmy\b/g,'my')}. I didn't get how bad it was for you. I'm not going to do it again.`;
  sd.message=text; say(S,S.id, `Can you tell them... "${text}"`);
  addNote(c,`${nm(c.R)} asked you to carry a message to ${nm(c.H)}.`);
  good(S,'They chose their own words. Nobody scripted this apology.', PRINCIPLES.apology); tick(S,6,-2,4);
}
function carryMove(S){
  const c=S.c, sd=S.sd, pr=S.pr; sd.gotMessage=true; S.lastSub=true;
  say(S,'you',`${nm(c.R)} asked me to tell you this, in their words: "${pr.R.message}"`);
  const hn=hiddenNeeds(c).map(i=>needKey(c,i));
  if(c.hidden.bully){ say(S,S.id,'They\'re just saying that because they got caught.'); tick(S,5,-3,2); return; }
  if(hn.every(k=>LIGHT_NEEDS.includes(k)) && S.trust>=45){
    say(S,null,`${nm(S.id)} is quiet for a while.`);
    say(S,S.id,'Honestly? That\'s kind of all I needed to hear. I don\'t think I need a whole meeting.');
    S.early=true; good(S,'Repair happened before anyone sat in a room together.', PRINCIPLES.needs); tick(S,5,4,8);
  } else {
    const rest=hiddenNeeds(c).filter(i=>!LIGHT_NEEDS.includes(needKey(c,i)));
    const i=rest[0]; if(i!=null && !sd.needs.includes(i)){ sd.needs.push(i); addNote(c,`${nm(c.H)} needs: ${NEEDS[needKey(c,i)].label.toLowerCase()}.`); }
    say(S,S.id,'Okay. That helps a little.' + (i!=null?' But ' + CASES[c.type].needs[i].charAt(0).toLowerCase()+CASES[c.type].needs[i].slice(1):''));
    tick(S,5,2,5);
  }
}
function wrapUp(S, quick){
  const sd=S.sd;
  say(S,'you', quick ? 'Okay, quickly: thank you. I heard you. I\'ll find you this week, and nothing happens without you knowing.' :
    'Thank you for talking with me. Here\'s what I heard... Nothing happens without you knowing about it first. I\'ll check back with you this week.');
  say(S,null, S.trust>=50 ? `${nm(S.id)} looks a little lighter on the way out.` : `${nm(S.id)} nods and heads out.`);
  S.trust=clamp(S.trust+4); goodOnce(S,'wrap','You closed well: what you heard, what\'s next, when you\'ll check back.', PRINCIPLES.close); S.end=true;
}

function finishPre(S){
  const c=S.c, sd=S.sd, p=P(S.id);
  sd.trust=Math.round(S.trust); p.ft=Math.round((ftOf(S.id)+S.trust)/2);
  if(S.disclosureHandled==='report'){ c.status='referred'; c.outcome={referred:'report'}; G.st.resolved++; G.st.avoided++;
    G.st.repairSum+=70; G.st.repairN++;
    log(`You made a mandated report after ${nm(S.id)} disclosed that they're unsafe at home. The counselor is following up.`);
    chron(`Year ${G.year}, Week ${G.week}: report`, [`${nm(S.id)} disclosed possible abuse during a pre-conference. You reported it the same day.`]);
  } else if(S.early){
    const repair=Math.round(clamp(58 + S.pr.R.ack*5 + sd.needs.length*5 + (S.pr.side?-10:0) + (S.pr.breach?-8:0)));
    resolveCase(c, repair, 50+S.pr.R.ack*10, 'pre', [`${nm(c.R)} follows through on what they told ${nm(c.H)}.`, 'You check in with both of them every couple of weeks.'], 0.62);
    log(`${nm(c.H)} heard ${nm(c.R)}'s message through you, and it was enough. Repaired during pre-conferences. Repair ${repair}.`);
    S.result={repair, word:'Repaired without a meeting.'};
  } else log(`Pre-conference with ${nm(S.id)}, session ${S.n} (${CASES[c.type].label.toLowerCase()}). ${S.endedBy==='them'?'They ended it.':S.bell?'The bell ended it.':'You closed it.'}`);
  if(S.revealed.length) S.goods.push({t:`You learned more about ${nm(S.id)}: `+S.revealed.map(t=>TRAITS[t].label.toLowerCase()).join(', ')+'.', why:''});
  const ended = S.endedBy==='them' ? `${nm(S.id)} ended it` : S.bell ? 'The bell ended it' : 'You closed it';
  showDebrief(S, S.early ? 'Repaired before a meeting' : `${S.title} · ${ended} after ${Math.min(60,S.min)} min`);
}
// shared bookkeeping when a case closes outside a full meeting
function resolveCase(c, repair, acc, proc, items, strength){
  const rp=P(c.R), hp=P(c.H);
  c.status='done'; c.proc=proc; c.outcome={repair,acc};
  G.st.resolved++; G.st.repairSum+=repair; G.st.repairN++; G.st.accSum+=acc; G.st.accN++; G.processCount++;
  if(CASES[c.type].ap>=0.4) G.st.avoided++;
  addRel(c.R,c.H,(repair-45)/1.6); rp.belong=clamp(rp.belong+(repair-40)/6); if(!isStaff(c.H)) hp.belong=clamp(hp.belong+(repair-45)/5);
  G.climate=clamp(G.climate+(repair-45)/26);
  const ref=P(c.ref); if(ref&&ref.kind==='staff') ref.buyin=clamp(ref.buyin+(repair-45)/5);
  if(items) G.agreements.push({id:'a'+(G.nextId++), caseId:c.id, type:c.type, R:c.R, H:c.H, ref:c.ref, items, strength, made:{y:G.year,w:G.week},
    checks:[{y:G.year,w:G.week+2},{y:G.year,w:G.week+5}], fu:0, fuTotal:0, status:'active'});
}

/* --- family pre-conference (before a formal conference) --- */
const FAM_LINES = {
  supportive:'I just want to help them do better. Tell me what you need from me.',
  protective:'I\'ll be honest. I\'m worried my kid is getting blamed for everything.',
  overwhelmed:'I work doubles. I didn\'t even know about this until you called.',
  skeptical:'We\'ve done meetings before. Nothing changes.',
  'eager to help':'Whatever you need, I\'ll be there.',
  defensive:'My child is not the only one at fault here.',
  grateful:'Thank you for calling, honestly. Most people only call when it\'s bad.'
};
function startFamPre(caseId, sid){
  const c=caseById(caseId), pr=prepOf(c), st=P(sid), f=st.fam; spend(0.5); costEnergy(3); touch(c);
  const harmed = sid===c.H; const label=`${f.name} (${nm(sid)}'s ${f.rel})`;
  const hard = ['defensive','skeptical','protective'].includes(f.stance);
  const S={kind:'pre', fam:true, title:`Family pre-conference: ${f.name}`, sub:`${nm(sid)}'s ${f.rel} · on the phone, then in person`, c, pr, sid, harmed, label,
    lines:[], goods:[], bads:[], parts:[{id:'fam:'+sid, of:sid, role:'fam', label, calm:60, open:hard?30:50}], revealed:[], min:0, pat:60, trust:hard?30:50, used:{}, turn:0, opened:true, n:1, sd:{}, who:'fam', id:'fam:'+sid};
  const F=(t)=>say(S,null,`${label}: "${t}"`);
  say(S,null,`${f.name} picks up on the second ring.`);
  S.choices=()=>{
    const ch=[];
    if(S.end) return [{label:'Finish', cls:'primary', act:()=>{
      pr.fam[sid]={prepared:!!S.used.prep, trust:Math.round(S.trust), soft:S.trust>=55, forced:!!S.used.apol};
      log(`Family pre-conference with ${f.name} (${nm(sid)}'s ${f.rel}).`); showDebrief(S, S.title); }}];
    if(S.endedBy==='them') return [{label:'Thank them for their time.', cls:'primary', act:()=>{ say(S,'you','Thank you for your time. I\'ll call again before anything is scheduled.'); S.end=true; }}];
    if(!S.used.listen) ch.push({label:`Listen first: "What's been on your mind since the school called?"`, tag:'Listen', act:()=>{ S.used.listen=true;
      say(S,'you','What\'s been on your mind since the school called?');
      F(harmed ? (hard?'Someone hurt my child, and nobody told me anything for two days.':'My kid came home quiet. I want to know they\'ll be okay.') : FAM_LINES[f.stance]||FAM_LINES.supportive);
      good(S,'You listened to the family before explaining anything.', PRINCIPLES.family); tick(S,8,-2,12); }});
    if(!S.used.explain) ch.push({label:`Explain what a conference is for: repairing harm, not punishment. Everyone gets a voice, including the family.`, tag:'Frame', act:()=>{ S.used.explain=true;
      say(S,'you','A conference isn\'t a hearing. We talk about what happened, who was affected, and what would make it right, and you get a voice in that too.');
      F(S.trust>=45?'Okay. That\'s not what I expected.':'We\'ll see.'); tick(S,6,-2,8); }});
    if(!S.used.hope) ch.push({label:`Ask: "What are you hoping comes out of this?"`, tag:'Needs', act:()=>{ S.used.hope=true;
      say(S,'you','What are you hoping comes out of this?');
      F(harmed?'That my child feels safe walking in here again.':'That my kid learns something and doesn\'t get written off.'); tick(S,6,-2,6); }});
    if(S.used.explain && !S.used.prep) ch.push({label:`Walk them through what you'll ask them: "How has this affected you and your family?"`, tag:'Prepare', act:()=>{ S.used.prep=true;
      say(S,'you','At the conference I\'ll ask you how this has affected you and your family, and what you\'d like to see happen. Your child will get questions too, and they can pass.');
      F('Okay. I can think about that.'); good(S,'The family knows what to expect.', PRINCIPLES.prepare); tick(S,8,-2,5); }});
    if(!S.used.lect) ch.push({label:`Tell them how serious this is and what could happen to ${nm(sid)}.`, act:()=>{ S.used.lect=true;
      say(S,'you',`I want you to understand how serious this is. ${harmed?'':'This could mean a suspension.'}`);
      F(harmed?'I know how serious it is. It\'s my kid.':'So you\'ve already decided.'); bad(S,'You led with consequences. The family braced instead of preparing.', PRINCIPLES.with); tick(S,4,-15,-14); }});
    if(!harmed && !S.used.apol) ch.push({label:`Ask them to make sure ${nm(sid)} apologizes at the conference.`, act:()=>{ S.used.apol=true;
      say(S,'you',`It would help if you made sure ${nm(sid)} apologizes.`); F('Oh, they will.');
      bad(S,'You recruited the family to force an apology.', PRINCIPLES.apology); tick(S,3,0,2); }});
    if(S.turn>=1) ch.push({label:`Wrap up: thank them and say when you'll be in touch.`, cls:'secondary', act:()=>{ say(S,'you','Thank you. I\'ll call before anything is scheduled, and you can call me anytime.'); S.trust=clamp(S.trust+4); S.end=true; }});
    return ch;
  };
  UI.scene=S; render();
}

/* --- shuttle: letters and messages, for when the harmed person chooses not to meet --- */
function startShuttle(caseId){
  const c=caseById(caseId), pr=prepOf(c); const pk=PROCS.shuttle; spend(pk.cost); costEnergy(pk.energy); touch(c);
  const R=nm(c.R), H=nm(c.H);
  const S={kind:'shuttle', proc:'shuttle', c, title:pk.label, sub:`${CASES[c.type].label}: ${R} & ${H}`, lines:[], goods:[], bads:[],
    parts:[mkPart(c.R,'R',c)], step:0, asked:{}, acc:pr.R.ack, heard:0, used:{relay:true}, agreement:null, holder:null, phase:'shuttle'};
  if(!pr.H.sessions) bad(S,`You never met with ${H} first. You don't know what they need or whether they want this.`, PRINCIPLES.pre);
  if(!pr.R.sessions) bad(S,`You skipped the pre-conference with ${R}.`, PRINCIPLES.pre);
  if(pr.H.choice==='letter') good(S,`${H} chose letters. You honored that.`, PRINCIPLES.options);
  say(S,null,`Over the next few days you carry words between them. ${H} never has to be in the room with ${R}.`);
  S.choices=()=>{
    const r=part(S,'R');
    if(S.done) return [{label:'See how it went', cls:'primary', act:()=>finishMeeting(S)}];
    if(S.phase==='build') return buildChoices(S);
    if(S.phase==='close') return [{label:`Close the loop: tell each of them what was agreed and when you'll check in.`, cls:'primary', act:()=>{ say(S,'you','Here\'s what we agreed. I\'ll check in with each of you in two weeks.'); good(S,'You closed the loop with both of them.', PRINCIPLES.close); S.done=true; }}];
    const ch=[];
    if(S.step===0){
      ch.push({label:`Sit with ${H}: "What do you want ${R} to know? I'll carry it in your words."`, tag:'Voice', act:()=>{
        say(S,'you',`What do you want ${R} to know? I'll carry it in your words, and only what you say I can.`);
        say(S,c.H, fill(pick(CASES[c.type].impact),c)); S.heard+=2 + (pr.H.needs.length?1:0);
        if(pr.H.needs.length) say(S,c.H, CASES[c.type].needs[pr.H.needs[0]]);
        good(S,`${H}'s own words went to ${R}.`, PRINCIPLES.selfdet); S.step=1; }});
      ch.push({label:`Save time: write a short summary of ${H}'s side yourself.`, act:()=>{
        say(S,null,`You write: "${H} was upset by what happened."`); S.heard+=0; bad(S,`You spoke for ${H}. Their voice never reached ${R}.`, PRINCIPLES.selfdet); S.step=1; }});
      return ch;
    }
    if(S.step===1){
      ch.push({label:`Bring ${H}'s words to ${R} and let them sit with it.`, tag:'Listen', act:()=>{
        say(S,null,`${R} reads it twice.`); S.holder=null;
        if(quality(r)>=42){ say(S,c.R,'...I didn\'t know it was like that.'); S.acc+=2; } else { say(S,c.R,'That\'s their side.'); S.acc+=1; }
        if(c.hidden.bully){ S.bullyShuttle=true; }
        S.step=2; }});
      return ch;
    }
    if(S.step===2){
      ch.push({label:`Ask ${R} to write back in their own words: what happened, what they've thought about since, and what they'll do.`, tag:'With', act:()=>{
        say(S,'you','Write back in your own words. What happened, what you\'ve thought about since, and what you\'ll do now.');
        if(S.acc>=3){ S.letter=`I ${fill(CASES[c.type].act,c)}. I've thought about it a lot since. I didn't get what it did to you. ${fill(pick(CASES[c.type].repair),c)}`; S.acc+=2; S.freeApology=S.acc>=5; }
        else { S.letter='Sorry about what happened.'; S.acc+=1; }
        say(S,c.R, S.letter); S.step=3; }});
      ch.push({label:`Tell ${R} what to write: an apology.`, act:()=>{
        say(S,'you',`Write ${H} an apology.`); S.letter='Sorry.'; say(S,c.R,'"Sorry."'); S.used.force=true;
        bad(S,'You dictated the apology.', PRINCIPLES.apology); S.step=3; }});
      return ch;
    }
    if(S.step===3){
      ch.push({label:`Carry ${R}'s letter to ${H}.`, tag:'Repair', act:()=>{
        say(S,null,`${H} reads it slowly.`);
        if(S.used.force || S.acc<3){ say(S,c.H,'That\'s it?'); S.heard+=1; }
        else { say(S,c.H, pick(['...Okay. I believe that, actually.','I didn\'t think they\'d say all that.','That helps. It really does.'])); S.heard+=3; }
        S.step=4; }});
      return ch;
    }
    ch.push({label:`Write the agreement through both of them.`, cls:'secondary', act:()=>{ S.phase='build'; S.pickA={}; }});
    return ch;
  };
  UI.scene=S; render();
}
