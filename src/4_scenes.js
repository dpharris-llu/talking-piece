
/* ---------- 5. SCENES (pre-conferences, meetings, circles, training) ---------- */
// A scene is transient UI state: {title, sub, lines:[], parts:[], choices:()=>[], ...}
function say(S, who, text, cls){ S.lines.push({who, text, cls: cls || (who===null?'narr':(who==='you'?'you':''))}); }
function sys(S, text){ S.lines.push({who:null,text,cls:'sys'}); }
function good(S, t, why){ S.goods.push({t,why}); }
function bad(S, t, why){ S.bads.push({t,why}); }
function costEnergy(n){ G.energy=clamp(G.energy-n); }
function tagFor(k){ return k ? `<span class="tag">${k}</span>` : ''; }
const PRINCIPLES = {
  voluntary:"Participation is voluntary, especially for the harmed person. Pressure turns a restorative process into another harm.",
  pre:"Pre-conferences come first: hear each story separately, check willingness, and look for safety or power problems before bringing people together.",
  with:"Do things WITH people, not TO them or FOR them (the IIRP social discipline window). Lectures and threats are 'to'.",
  shame:"'Why' questions put people on trial. People carrying shame shut down. 'What happened?' and 'What were you thinking?' open the door instead.",
  forgive:"Forgiveness is a gift the harmed person may or may not give. Asking for it pressures them and centers the person who caused harm.",
  apology:"An apology only repairs harm when it's freely offered and comes after understanding. A forced apology often makes the harmed person feel worse.",
  power:"Restorative meetings need rough equality. With ongoing bullying or a big power imbalance, a face-to-face meeting can re-victimize. Protect first, then work separately.",
  mandated:"Any sign of abuse or danger at home means a mandated report. You can't promise secrecy. Safety comes before any process.",
  silence:"Silence is a tool. Pausing gives people time to find their words, and it tells them you aren't rushing them.",
  reflect:"Reflecting back what you heard helps people feel heard. Being heard is often the biggest need.",
  truths:"Multiple truths: two people can live through the same moment differently, and both stories can be true for them.",
  strengths:"Humans are good, wise, and powerful. Asking what someone can bring treats them as capable of repair, not only as a problem.",
  frame:"A clear opening (purpose, guidelines, the talking piece) helps everyone feel safe enough to speak honestly.",
  close:"A closing round lets everyone leave together, marking that the meeting mattered.",
  selfdet:"Self-determination: people, including students, get to choose how and when they share.",
  care:"Self and community care: facilitators can't hold space for others on empty."
};

function sceneMood(p){
  if(p.calm<25) return P(p.id)&&P(p.id).traits.anger>=6 ? 'about to blow' : 'shutting down';
  if(p.calm<45) return p.open>=50 ? 'tense but talking' : 'arms crossed';
  if(p.open>=65) return 'leaning in'; if(p.open>=45) return 'listening'; return 'guarded';
}

/* ===== MEETINGS ===== */
const PROCS = {
  conv:{label:"Restorative conversation", cost:1, energy:6, desc:"One-on-one with the responsible person, using the restorative questions. Good for lower-level harm, or when the harmed person doesn't want to meet."},
  conf:{label:"Restorative conference", cost:2, energy:10, desc:"A small, guided meeting between the harmed and responsible people."},
  formal:{label:"Formal conference with families", cost:4, energy:16, desc:"A prepared conference with both students and their families or supporters. Deep repair, high stakes."},
  circle:{label:"Peacemaking circle", cost:3, energy:12, desc:"A circle with the class. For harm that rippled through a group, like a chat or a rumour."},
  teacher:{label:"Conversation with the teacher", cost:1, energy:5, desc:"Meet with the teacher who wrote the referral. Subjective referrals often say as much about the adult's day as the student's."},
  shuttle:{label:"Shuttle: letters and messages", cost:2, energy:8, desc:"You carry words back and forth so the harmed person never has to be in the room. The right route when they choose not to meet."},
  pre:{label:"Repair during pre-conferences", cost:0, energy:0, desc:""},
  refer:{label:"Refer out", cost:0.5, energy:2, desc:"Send to the counselor, administration, or child protective services. Right when restorative work isn't safe or isn't enough."}
};
function mkPart(id, role, c){
  const p=P(id);
  if(role==='fam'){ const fp=prepOf(c).fam[id]; return {id:'fam:'+id, of:id, role, label:`${p.fam.name} (${nm(id)}'s ${p.fam.rel})`, calm:fp?65:50, open:(p.fam.stance==='defensive'||p.fam.stance==='skeptical'?35:55)+(fp?(fp.prepared?14:6)+(fp.soft?8:0):-5)}; }
  if(role==='peer'){ return {id, role, label:nm(id), calm:65, open:50}; }
  const t=p.traits; const sd=prepOf(c)[role]; const met=sd&&sd.sessions>0;
  let calm=62 - t.anger*2.5 - t.fear*1.5 + (met? 12 + (sd.breakPlan?5:0) + (sd.expect?3:0) : -10);
  let open=26 + t.trust*3.5 + t.voice*1.5 - t.shame*2 - t.pride*1.2 + (met? Math.max(-6,(sd.trust-40)*0.5) + (sd.prepared?6:0) : 0);
  if(G.energy<30){ calm-=8; }
  return {id, role, label:nm(id), calm:clamp(calm,10,90), open:clamp(open,5,90), bonus:met&&sd.prepared?8:0, brk:!!(met&&sd.breakPlan)};
}
function startMeeting(caseId, proc){
  const c=caseById(caseId); const pk=PROCS[proc]; touch(c);
  spend(pk.cost); costEnergy(pk.energy);
  const S={kind:'meet', proc, c, title:`${pk.label}`, sub:`${CASES[c.type].label}: ${nm(c.R)} & ${nm(c.H)}`, lines:[], goods:[], bads:[],
    parts:[], phase:'open', asked:{}, acc:0, heard:0, last:null, crisis:null, used:{}, agreement:null, holder:null, unsafe:false};
  S.parts.push(mkPart(c.R,'R',c));
  if(proc!=='conv' && proc!=='teacher') S.parts.push(mkPart(c.H,'H',c));
  if(proc==='formal'){ S.parts.push(mkPart(c.R,'fam',c)); if(!isStaff(c.H)) S.parts.push(mkPart(c.H,'fam',c)); }
  if(proc==='circle'){
    const pool=G.sIds.filter(id=>id!==c.R&&id!==c.H&&P(id).hr===P(c.R).hr); shuffle(pool).slice(0,4).forEach(id=>S.parts.push(mkPart(id,'peer',c)));
  }
  const both = S.parts.some(p=>p.role==='H');
  // what goes wrong before anyone speaks
  const pr=prepOf(c), H=nm(c.H), R=nm(c.R);
  S.acc = pr.R.ack; S.twoStories = pr.R.story && pr.H.story;
  if(!pr.R.sessions){ bad(S,`You skipped the pre-conference with ${R}.`, PRINCIPLES.pre); }
  if(both && !pr.H.sessions){ bad(S,`You skipped the pre-conference with ${H}.`, PRINCIPLES.pre); }
  if(both && c.hidden.bully){ S.unsafe=true; const h=part(S,'H'); h.calm-=20; h.open-=25; }
  const consented = pr.H.choice==='meet' || pr.H.choice==='support';
  if(both && (pr.H.choice==='letter'||pr.H.choice==='none')){ const h=part(S,'H'); h.calm-=18; h.open-=20;
    bad(S, `${H} told you they didn't want to meet face to face, and you brought them anyway.`, PRINCIPLES.voluntary); }
  else if(both && c.hidden.unwilling && !(consented && !pr.H.pressured)){ const h=part(S,'H'); h.calm-=18; h.open-=20;
    bad(S, pr.H.pressured ? `${H} only agreed because you pressured them.` : `${H} didn't really want to be here. You never asked.`, PRINCIPLES.voluntary); }
  if(both && pr.H.pressured && !c.hidden.unwilling){ part(S,'H').calm-=8; }
  if(c.hidden.rUnwilling){ const r=part(S,'R'); r.calm-=12; r.open-=15; }
  if(both && pr.H.supporter && (proc==='conf'||proc==='formal') && pr.H.supporter!==c.R && G.ppl[pr.H.supporter]){
    S.parts.push({id:pr.H.supporter, role:'sup', label:nm(pr.H.supporter), calm:66, open:55}); bump(part(S,'H'),9,5);
    good(S,`${H} had ${nm(pr.H.supporter)}, the supporter they chose, beside them.`, PRINCIPLES.prepare); }
  else if(both && pr.H.choice==='support'){ bump(part(S,'H'),-8,-6); bad(S,`${H} asked for a supporter and walked in alone.`, PRINCIPLES.prepare); }
  if(pr.side){ const o=part(S, pr.side==='H'?'R':'H'); if(o){ bump(o,-6,-14); bad(S,`${nm(o.id)} heard you took ${pr.side==='H'?H:R}'s side in a pre-conference. They don't trust the process.`, PRINCIPLES.impartial); } }
  if(pr.breach && both){ bump(part(S,'H'),-10,-10); bad(S,`${H} found out you shared what they told you without asking.`, PRINCIPLES.consent); }
  if(proc==='formal'){ const cold=[c.R,c.H].filter(id=>!isStaff(id)&&!pr.fam[id]); if(cold.length) bad(S,`${cold.map(id=>P(id).fam.name).join(' and ')} walked in without a family pre-conference.`, PRINCIPLES.family);
    for(const id in pr.fam) if(pr.fam[id].forced){ bump(part(S,'R'),-6,-10); } }
  if(c.hidden.mandated && !c.found.mandated){ S.missedMandate=c.hidden.mandated; }
  // opening narration
  const setting = {conv:'your office',conf:'a quiet room off the library',formal:'the conference room, chairs in a circle',circle:`${hrName(P(c.R).hr)}, desks pushed back, chairs in a circle`,teacher:'an empty classroom'}[proc];
  say(S,null,`You meet in ${setting}. ` + S.parts.map(p=>`${p.label}: ${sceneMood(p)}.`).join(' '));
  if(S.unsafe) say(S,null,`${nm(c.H)} won't look up. ${nm(c.R)} leans back easily, glancing at ${nm(c.H)} with a small smile. Something about the room feels off.`);
  if(G.energy<30) say(S,null,'You\'re exhausted. It\'s harder to stay present.');
  S.choices=()=>meetChoices(S);
  UI.scene=S; render();
}
const part = (S, role) => S.parts.find(p=>p.role===role);
function quality(p){ return p.open*0.6 + p.calm*0.4 + ri(-10,10) + (p.bonus||0); }
function bump(p, dc, dopen){ if(!p) return; p.calm=clamp(p.calm+dc,0,100); p.open=clamp(p.open+dopen,0,100); }

const QR = {r1:'What happened?', r2:'What were you thinking about at the time?', r5:'What have you thought about since?', r3:'Who has been affected by what you did? In what way?', r4:'What do you think you need to do to make things right?'};
const QH = {h1:'What did you think when you realized what had happened?', h2:'What impact has this had on you and others?', h3:'What has been the hardest thing for you?', h4:'What do you think needs to happen to make things right?'};

function answerR(S, key){
  const c=S.c, r=part(S,'R'), rp=P(c.R); const q=quality(r); S.asked[key]=true; S.last=r; S.turn=(S.turn||0)+1; S.holder=c.R;
  say(S,'you', `${nm(c.R)}, ${QR[key].charAt(0).toLowerCase()+QR[key].slice(1)}`);
  let lvl = q>=55?2: q>=30?1:0;
  if(key==='r1'){
    if(lvl===2) say(S,c.R,`I ${fill(CASES[c.type].act,c)}. I'm not going to pretend I didn't.`);
    else if(lvl===1) say(S,c.R,`Stuff happened. ${isStaff(c.H)?'They were on me all period.':nm(c.H)+' was part of it too.'}`);
    else say(S,c.R, rp.traits.shame>=6? '...' : 'Why is everybody acting like it\'s just me?');
  } else if(key==='r2'){
    const d=domTrait(rp); if(lvl>=1){ reveal(c.R,d); say(S,c.R, pick(MOTIVE[d])); } else say(S,c.R,'I don\'t know. I wasn\'t thinking.');
  } else if(key==='r5'){
    if(lvl===2) say(S,c.R, rp.traits.shame>=5?'That I messed up. I keep replaying it.':'That it got way bigger than I meant it to.');
    else if(lvl===1) say(S,c.R,'That I didn\'t want to end up here.'); else say(S,c.R,'Nothing.');
  } else if(key==='r3'){
    if(lvl===2) say(S,c.R,`${nm(c.H)}, obviously. And my ${rp.fam.rel}, who had to hear about it. And probably people who saw it.`);
    else if(lvl===1) say(S,c.R,`${nm(c.H)}, I guess.`); else say(S,c.R,'Me. I\'m the one in trouble.');
  } else if(key==='r4'){
    if(lvl>=1) say(S,c.R, fill(pick(CASES[c.type].repair),c)); else say(S,c.R,'I don\'t know. Whatever you want.');
  }
  S.acc += lvl; bump(r, lvl===0?-6:2, lvl===1?5:lvl===2?3:-2);
  if(lvl===0 && rp.traits.anger>=6) bump(r,-8,0);
  afterTurn(S);
}
function answerH(S, key){
  const c=S.c, h=part(S,'H'), hp=P(c.H); const q=quality(h); S.asked[key]=true; S.last=h; S.turn=(S.turn||0)+1; S.holder=c.H;
  say(S,'you', `${nm(c.H)}, ${QH[key].charAt(0).toLowerCase()+QH[key].slice(1)}`);
  let lvl = q>=50?2: q>=28?1:0;
  if(S.unsafe) lvl=Math.min(lvl,0);
  if(key==='h1'){ const d=domTrait(hp,['fear','pride','voice','shame','anger','home','trust']); if(lvl>=1){ reveal(c.H,d); say(S,c.H,pick(HTHOUGHT[d])); } else say(S,c.H, S.unsafe?'*glances at '+nm(c.R)+'* ...It\'s fine. It was a joke.':'I don\'t know.'); }
  if(key==='h2'){ if(lvl>=1) say(S,c.H, fill(pick(CASES[c.type].impact),c)); else say(S,c.H, S.unsafe?'It\'s not a big deal.':'...'); }
  if(key==='h3'){ const d=domTrait(hp,['fear','pride','voice','shame','anger','home','trust']); if(lvl>=1) say(S,c.H, HARDEST[d]); else say(S,c.H,'Can we just be done?'); }
  if(key==='h4'){ if(lvl>=1) say(S,c.H, fill(pick(CASES[c.type].needs),c)); else say(S,c.H, S.unsafe?'Nothing. I\'m fine.':'I don\'t know.'); }
  S.heard += lvl; bump(h, lvl===0?-5:3, lvl>=1?4:-3);
  if(lvl===2){ const r=part(S,'R'); if(r && r.open>=45){ bump(r,0,5); if(key==='h2') say(S,null,`${nm(c.R)} is quiet, listening.`);} }
  afterTurn(S);
}
function afterTurn(S){
  for(const p of S.parts){
    if(p.role==='peer'||p.role==='fam'||p.role==='sup') continue;
    if(!p.crisisDone && p.calm<24){
      const t=P(p.id).traits; S.crisis={p, kind: t.anger>=6 && t.anger>=t.shame ? 'blow' : 'shut'}; p.crisisDone=true;
      if(S.crisis.kind==='blow') say(S,null,`${p.label} shoves back their chair. "${pick(['This is so stupid!','I\'m done. I\'m DONE.','Why am I even here?'])}"`);
      else say(S,null,`${p.label} pulls their hood up and stares at the floor. They've stopped talking.`);
      return;
    }
  }
}
function crisisChoices(S){
  const p=S.crisis.p, ch=[];
  if(p.brk && !S.used.brk) ch.push({label:`Use the break signal you planned with ${p.label} in the pre-conference.`, tag:'Prepared', act:()=>{ S.used.brk=true; say(S,null,`${p.label} gives the signal. You nod, and everyone takes five.`); bump(p,26,10); good(S,'The break plan from the pre-conference worked.', PRINCIPLES.prepare); S.crisis=null; }});
  if(S.crisis.kind==='blow'){
    ch.push({label:`Stay calm and name it: "This is really hard. Take a breath. We can slow down."`, act:()=>{ say(S,'you','This is really hard. Take a breath. We can slow down.'); bump(p,22,8); say(S,null,`${p.label} breathes hard, then sits back down.`); good(S,'You stayed calm and named the feeling during an outburst.', PRINCIPLES.with); S.crisis=null; }});
    ch.push({label:`Call a short break. Walk with them outside for a few minutes.`, act:()=>{ say(S,'you','Let\'s take five. Walk with me.'); S.parts.forEach(q=>bump(q,14,2)); bump(p,10,6); good(S,'You called a break when someone was flooded.', PRINCIPLES.silence); S.crisis=null; }});
    ch.push({label:`Warn them: "One more outburst and this goes to the AP."`, act:()=>{ say(S,'you','One more outburst and this goes to the assistant principal.'); bump(p,-8,-22); P(p.id).traits.trust=Math.max(0,P(p.id).traits.trust-1); bad(S,'You used a threat to regain control.', PRINCIPLES.with); say(S,p.id,'Fine. Whatever.'); S.crisis=null; }});
    ch.push({label:`Ignore it and keep going.`, act:()=>{ S.parts.forEach(q=>{ if(q!==p) bump(q,-10,-4); }); bad(S,'You kept going while someone was flooded. Everyone in the room felt less safe.', PRINCIPLES.frame); S.crisis=null; }});
  } else {
    ch.push({label:`Give silence. Wait with them.`, act:()=>{ say(S,null,'You let the silence sit. Ten seconds. Twenty.'); bump(p,15, P(p.id).traits.voice>=5?16:8); say(S,p.id, P(p.id).traits.voice>=5?'...Nobody ever waits for me to talk.':'...Okay.'); good(S,'You used silence instead of pushing.', PRINCIPLES.silence); S.crisis=null; }});
    if(S.parts.length>1) ch.push({label:`Pass the talking piece to someone else, and say you'll come back to them.`, act:()=>{ say(S,'you','I\'m going to pass the piece around, and we\'ll come back to you when you\'re ready.'); const o=S.parts.find(q=>q!==p&&q.role!=='fam')||S.parts.find(q=>q!==p); if(o){ S.holder=o.id.startsWith('fam:')?null:o.id; say(S,null,`The talking piece goes to ${o.label}.`); } bump(p,14,6); good(S,'You took the spotlight off someone who was shutting down.', PRINCIPLES.selfdet); S.crisis=null; }});
    ch.push({label:`Press: "I need you to answer the question."`, act:()=>{ say(S,'you','I need you to answer the question.'); bump(p,-6,-20); bad(S,'You pressed someone who had shut down.', PRINCIPLES.shame); say(S,null,`${p.label} shrugs.`); S.crisis=null; }});
  }
  return ch;
}
function meetChoices(S){
  if(S.crisis) return crisisChoices(S);
  if(S.done) return [{label:'See how it went', cls:'primary', act:()=>finishMeeting(S)}];
  const c=S.c, ch=[], R=nm(c.R), H=nm(c.H), hasH=!!part(S,'H');
  const peers=S.parts.filter(p=>p.role==='peer'), fams=S.parts.filter(p=>p.role==='fam');
  if(S.phase==='open'){
    ch.push({label: S.proc==='circle' ? `Open the circle: place a centerpiece, co-create guidelines with the class, and explain the talking piece.` : S.parts.length===1 ? `Welcome ${R}. Explain that this is about understanding and repair, not punishment, and that they can take their time.` : `Welcome everyone. Explain that this is about repairing harm, not punishment. Set guidelines and introduce the talking piece.`, tag:'Frame', act:()=>{
      say(S,'you', S.proc==='circle'?'We\'re here because something happened that affected all of us. Let\'s agree on how we\'ll talk to each other. Only the person holding the piece speaks.': S.parts.length===1 ? 'I want to understand what happened, who was affected, and what can make it right. This isn\'t about punishment. Take your time.' : 'We\'re here to understand what happened, who was affected, and what can make it right. Not to punish. Only the person holding the talking piece speaks.');
      S.parts.forEach(p=>bump(p,8,6)); good(S,'You set a clear, safe frame.', PRINCIPLES.frame); S.phase='R'; S.holder=c.R; }});
    ch.push({label:`Get straight to it: "${R}, what happened?"`, act:()=>{ bad(S,'You skipped the opening. No one knew the guidelines or the purpose.', PRINCIPLES.frame); S.parts.forEach(p=>bump(p,-4,-2)); S.phase='R'; S.holder=c.R; answerR(S,'r1'); }});
    if(hasH) ch.push({label:`Open with: "We're here so ${R} can apologize to ${H}."`, act:()=>{ say(S,'you',`We're here so ${R} can apologize to ${H}.`); bump(part(S,'R'),-10,-18); bump(part(S,'H'),-4,-6); bad(S,'You scripted an apology before anyone spoke.', PRINCIPLES.apology); S.phase='R'; S.holder=c.R; }});
    if(S.unsafe) ch.push({label:`Stop. "I'm going to pause this. I want to meet with each of you separately first."`, cls:'secondary', act:()=>{ say(S,'you','I\'m going to pause here. I\'d like to talk with each of you separately first.'); say(S,null,`${H}'s shoulders drop with relief.`); good(S,'You noticed the power imbalance and stopped the meeting.', PRINCIPLES.power); S.stopped=true; S.done=true; }});
    return ch;
  }
  // always-available tools
  const tools=[];
  if(S.last && S.reflAt!==S.turn && (S.reflN||0)<3) tools.push({label:`Reflect back what ${S.last.label} said: "What I'm hearing is..."`, tag:'Listen', act:()=>{ S.reflAt=S.turn; S.reflN=(S.reflN||0)+1; say(S,'you','What I\'m hearing is that this has been a lot more than it looks like from the outside. Did I get that right?'); bump(S.last,6,10); say(S,S.last.id.startsWith('fam:')?null:S.last.id, S.last.open>50?'Yeah. Exactly.':'...Kind of.'); if(S.last.role==='H') S.heard+=1; if(!S.used.reflectGood){ S.used.reflectGood=true; good(S,'You reflected back what you heard.', PRINCIPLES.reflect);} }});
  if(S.last && S.pauseAt!==S.turn && (S.pauseN||0)<3) tools.push({label:`Pause. Let the silence sit.`, tag:'Silence', act:()=>{ S.pauseAt=S.turn; S.pauseN=(S.pauseN||0)+1; say(S,null,'You wait. The room is quiet.'); bump(S.last,8,8); if(S.last.open>55 && S.last.role==='R' && !S.used.pauseR){ S.used.pauseR=true; say(S,c.R,'...I didn\'t think about how it was for them. Honestly.'); S.acc+=1; } if(!S.used.pauseGood){ S.used.pauseGood=true; good(S,'You let silence do its work.', PRINCIPLES.silence);} }});
  if(!S.used.truths && hasH) tools.push({label:`Name that people can live through the same moment differently, and both stories can be true for them.`, tag:'Roots', act:()=>{ S.used.truths=true; say(S,'you','Two people can live through the same moment differently. We don\'t have to agree on one story to hear each other.'); const k=S.twoStories?2:1; S.parts.forEach(p=>bump(p,6*k,5*k)); if(S.twoStories) say(S,null,'You heard both stories separately. Neither of them is surprised the other remembers it differently.'); good(S,'You made room for multiple truths.', PRINCIPLES.truths); }});

  if(S.phase==='R'){
    for(const k of ['r1','r2','r5','r3']) if(!S.asked[k]) ch.push({label:`Ask ${R}: "${QR[k]}"`, tag:'Question', act:()=>answerR(S,k)});
    if(!S.used.why) ch.push({label:`Ask ${R}: "Why would you do something like that?"`, act:()=>{ S.used.why=true; say(S,'you',`Why would you do something like that?`); const r=part(S,'R'); bump(r,-12, P(c.R).traits.shame>=5?-20:-10); say(S,c.R,'I don\'t KNOW. That\'s why I\'m here, right?'); bad(S,'You asked "why", which put them on trial.', PRINCIPLES.shame); afterTurn(S); }});
    if(!S.used.lecture) ch.push({label:`Remind ${R} of the school rules and what they did wrong.`, act:()=>{ S.used.lecture=true; say(S,'you','You know the rules here. What you did is not okay, and you know it.'); bump(part(S,'R'),-6,-16); say(S,null,`${R} nods without looking up. They've heard this before.`); bad(S,'You lectured instead of asking.', PRINCIPLES.with); afterTurn(S); }});
    ch.push(...tools);
    if(S.asked.r1){
      if(hasH) ch.push({label:`Pass the talking piece to ${H}.`, cls:'secondary', act:()=>{ say(S,null,`You pass the talking piece to ${H}.`); S.phase='H'; S.holder=c.H; S.last=null; if(P(c.H).traits.voice>=6) bump(part(S,'H'),4,8); }});
      else ch.push({label:`Move on to making things right.`, cls:'secondary', act:()=>{ S.phase='agree'; S.last=null; }});
    }
    return ch;
  }
  if(S.phase==='H'){
    for(const k of ['h1','h2','h3']) if(!S.asked[k]) ch.push({label:`Ask ${H}: "${QH[k]}"`, tag:'Question', act:()=>answerH(S,k)});
    if(!S.used.forgive) ch.push({label:`Ask ${H}: "Do you think you can forgive ${R}?"`, act:()=>{ S.used.forgive=true; say(S,'you',`Do you think you can forgive ${R}?`); bump(part(S,'H'),-14,-10); S.heard-=1; say(S,c.H,'...I don\'t know. I guess? Do I have to answer that?'); bad(S,'You asked the harmed person to forgive.', PRINCIPLES.forgive); afterTurn(S); }});
    if(!S.used.minimize) ch.push({label:`Reassure ${H}: "I'm sure ${R} didn't mean it that way."`, act:()=>{ S.used.minimize=true; say(S,'you',`I'm sure ${R} didn't mean it that way.`); bump(part(S,'H'),-10,-14); S.heard-=1; bad(S,'You minimized the harm, speaking for the responsible person.', PRINCIPLES.reflect); afterTurn(S); }});
    ch.push(...tools);
    if(S.asked.h1||S.asked.h2){
      if(!S.used.back) ch.push({label:`Pass the talking piece back to ${R}: "What do you want to say after hearing that?"`, tag:'Piece', act:()=>{ S.used.back=true; const r=part(S,'R'); say(S,null,`You pass the talking piece to ${R}.`); S.holder=c.R;
        if(r.open>=50 && r.calm>=35){ const sorry = r.open>=60 && S.acc>=4; say(S,c.R, sorry? `I didn't know it was that bad for you. I'm sorry, ${H}. For real.` : `I... didn't know it was like that.`); S.acc+=2; S.heard+=sorry?2:1; if(sorry){S.freeApology=true; good(S,`${R} apologized freely, on their own.`, PRINCIPLES.apology);} bump(part(S,'H'),8,8); }
        else { say(S,c.R,`They're making it sound worse than it was.`); bump(part(S,'H'),-10,-6); }
        afterTurn(S); }});
      if(fams.length && !S.used.fam) ch.push({label:`Ask the families: "How has this affected you?"`, tag:'Question', act:()=>{ S.used.fam=true; S.holder=null;
        for(const f of fams){ const fp=prepOf(c).fam[f.of]; let st=P(f.of).fam.stance; if(st==='defensive'&&fp&&fp.soft) st='protective'; say(S,null, `${f.label}: "`+(st==='defensive'?`My child is not the only one at fault here.`:st==='overwhelmed'?`I'm working two jobs. I didn't even know this was happening. I'm just... tired.`:`I was scared when the school called. I want to understand, and I want this fixed.`)+'"'); if(st==='defensive') bump(part(S,'H'),-4,-2); else { S.heard+=1; S.acc+=1; } }
        good(S,'You heard from the families. Harm ripples outward.', PRINCIPLES.with); }});
      if(peers.length && !S.used.peers) ch.push({label:`Pass the talking piece around the circle: "How has this affected our class?"`, tag:'Circle', act:()=>{ S.used.peers=true; say(S,null,'The talking piece travels around the circle.');
        for(const pp of peers){ const t=P(pp.id).traits; say(S,pp.id, pick(t.fear>=6?['It makes me scared it could be me next.','I didn\'t say anything because I was scared.']: t.voice>=6?['I saw it and didn\'t say anything. I feel bad about that.','Everyone was laughing and I didn\'t know what to do.']:['It made class feel weird.','I didn\'t think it was a big deal until now.','I want our class to be better than this.'])); reveal(pp.id, t.fear>=6?'fear':'voice'); }
        S.heard+=2; S.acc+=1; S.holder=c.H; say(S,null,`The talking piece comes back to ${H}.`); good(S,'The circle let bystanders name their part.', PRINCIPLES.with); }});
      ch.push({label:`Move toward making things right.`, cls:'secondary', act:()=>{ S.phase='agree'; S.last=null; }});
    }
    return ch;
  }
  if(S.phase==='agree'){
    if(hasH && !S.asked.h4) ch.push({label:`Ask ${H}: "${QH.h4}"`, tag:'Question', act:()=>answerH(S,'h4')});
    if(!S.asked.r4) ch.push({label:`Ask ${R}: "${QR.r4}"`, tag:'Question', act:()=>answerR(S,'r4')});
    if(!S.used.strength) ch.push({label:`Ask ${R}: "What strengths could you bring to making this right?"`, tag:'Roots', act:()=>{ S.used.strength=true; say(S,'you',`${R}, what strengths could you bring to making this right?`); const r=part(S,'R'); bump(r,6,12); say(S,c.R, r.open>=40? pick(['I\'m good at art. Maybe I could help fix it, or make something better.','I\'m loyal. If I say I\'ll do something, I do it.','People listen to me. I could tell them to stop.']) : 'I don\'t know if I have any.'); S.acc+=1; good(S,'You treated them as capable of repair.', PRINCIPLES.strengths); }});
    if(!S.used.relay && !hasH && prepOf(c).H.story && prepOf(c).H.permission===true){ ch.push({label:`Share what ${H} told you they need, with their permission.`, tag:'Relay', act:()=>{ S.used.relay=true; const hn=prepOf(c).H.needs; say(S,'you',`${H} said I could share this. They told me: "${hn.length?CASES[c.type].needs[hn[0]]:fill(pick(CASES[c.type].needs),c)}"`); S.heard+=3; say(S,c.R, part(S,'R').open>=40?'Okay. I can do that.':'...Okay.'); good(S,`You carried ${H}'s voice into the room without making them be there.`, PRINCIPLES.voluntary); }}); }
    if(!S.freeApology && !S.used.force) ch.push({label:`Tell ${R}: "I think you owe ${H} an apology. Go ahead."`, act:()=>{ S.used.force=true; say(S,'you',`I think you owe ${H} an apology. Go ahead.`); say(S,c.R,'...Sorry.'); if(hasH){ say(S,c.H,'That doesn\'t mean anything.'); bump(part(S,'H'),-10,-8); S.heard-=1; } bump(part(S,'R'),-6,-12); bad(S,'You forced an apology.', PRINCIPLES.apology); afterTurn(S); }});
    ch.push(...tools.filter(t=>!t.label.startsWith('Name that')));
    if(S.asked.r4 || S.asked.h4 || S.used.relay) ch.push({label:`Write the agreement together.`, cls:'secondary', act:()=>{ S.phase='build'; S.pickA={}; }});
    return ch;
  }
  if(S.phase==='build'){ return buildChoices(S); }
  if(S.phase==='close'){
    ch.push({label:`Closing round: invite each person to share one word about how they're leaving.`, tag:'Close', act:()=>{ say(S,'you','Let\'s close with one word each: how are you leaving?'); for(const p of S.parts.slice(0,5)){ say(S,p.id.startsWith('fam:')?null:p.id, (p.id.startsWith('fam:')?p.label+': ':'')+ (p.calm>=50&&p.open>=45? pick(['Lighter.','Hopeful.','Relieved.','Okay.','Heard.']) : pick(['Tired.','Fine.','Pass.','Done.']))); } S.parts.forEach(p=>bump(p,5,3)); good(S,'You closed the circle together.', PRINCIPLES.close); S.done=true; }});
    ch.push({label:`Thank everyone and end the meeting.`, act:()=>{ say(S,'you','Thank you all. I\'ll check in soon.'); S.done=true; }});
    return ch;
  }
  return ch;
}
function agreementOptions(S){
  const c=S.c, R=nm(c.R), H=nm(c.H), o=[];
  const found=prepOf(c).H.needs.map(i=>needKey(c,i));
  CASES[c.type].repair.forEach((t,i)=>{ const nk=NEEDMAP[c.type].r[i]; o.push({k:'rep'+i, t:fill(t,c)+(found.includes(nk)?` (meets ${H}'s need: ${NEEDS[nk].label.toLowerCase()})`:''), who:R, v:0.14, need:nk}); });
  o.push({k:'apoff', t:`${R} offers an apology in their own words, when they're ready.`, v:0.06});
  o.push({k:'apreq', t:`${R} must write an apology to ${H} by Friday.`, v:-0.12, badW:'You made an apology a requirement.'});
  o.push({k:'check', t:`You check in with both of them every couple of weeks.`, v:0.12});
  o.push({k:'couns', t:`${R} meets with ${nm(counselor().id)} for support.`, v: P(c.R).traits.home>=6||P(c.R).traits.anger>=7 ? 0.12 : 0.03});
  if(!isStaff(c.H)) o.push({k:'sit', t:`${R} gets a seat change and a separate lunch period for a month.`, v:-0.04, badW:'You added a punishment to the agreement that nobody asked for.'});
  return o;
}
function buildChoices(S){
  const opts=agreementOptions(S), ch=[];
  sysOnce(S,'Agreement: choose 1 to 4 items everyone can live with. Tap to add or remove.');
  for(const o of opts){ const on=!!S.pickA[o.k]; ch.push({label:(on?'✓ ':'+ ')+o.t, cls:on?'on':'', keep:true, act:()=>{ if(on) delete S.pickA[o.k]; else if(Object.keys(S.pickA).length<4) S.pickA[o.k]=true; }}); }
  const n=Object.keys(S.pickA).length;
  ch.push({label:`Read the agreement aloud and check that everyone agrees (${n} item${n===1?'':'s'})`, cls:'primary', disabled:n<1, act:()=>{
    let v=0.42; const items=[];
    const c=S.c, found=prepOf(c).H.needs.map(i=>needKey(c,i)), hidden=hiddenNeeds(c).map(i=>needKey(c,i)); let met=0, hit=0;
    for(const o of opts) if(S.pickA[o.k]){ v+=o.v; items.push(o.t.replace(/ \(meets .*\)$/,'')); if(o.badW) bad(S,o.badW, o.k==='apreq'?PRINCIPLES.apology:PRINCIPLES.with);
      if(o.need && found.includes(o.need)) met++; else if(o.need && hidden.includes(o.need)) hit++; }
    v += met*0.07 + hit*0.03; if(met) good(S,`The agreement answers what ${nm(c.H)} said they need.`, PRINCIPLES.needs); else if(!hit) v-=0.05;
    if(!S.pickA.check) v-=0.05;
    v += Math.min(0.15, S.acc*0.015);
    S.agreement={items, strength:clamp(v,0.1,0.92)};
    say(S,'you','Here\'s what I heard us agree to: '+items.map(t=>t.replace(/\.$/,'')).join('; ')+'. Does that work for everyone?');
    const hp=part(S,'H'); say(S, hp?S.c.H:S.c.R, (hp?hp:part(S,'R')).open>=40?'Yeah. That works.':'...Okay.');
    S.phase='close'; }});
  return ch;
}
function sysOnce(S,t){ if(!S._sys||S._sys!==t){ if(!S.lines.some(l=>l.text===t)) sys(S,t); S._sys=t; } }

function finishMeeting(S){
  const c=S.c, rp=P(c.R), hp=P(c.H);
  const hasH=!!part(S,'H');
  if(S.stopped){
    c.status='prog'; c.carry=0; c.found.bully=true; addNote(c,'⚠ You stopped the conference: power imbalance. Consider a safety plan and separate work.');
    log(`You stopped a conference between ${nm(c.R)} and ${nm(c.H)} when you saw a power imbalance.`);
    showDebrief(S, 'Meeting paused'); return;
  }
  const heardMax = hasH ? 8 : 6, accMax=8;
  let repair = 18 + 42*Math.min(1,Math.max(0,S.heard)/heardMax) + 25*Math.min(1,S.acc/accMax) + (S.agreement? S.agreement.strength*20 : 0);
  repair += S.goods.length*1.5 - S.bads.length*6;
  if(!hasH && !S.used.relay) repair = Math.min(repair, 55);
  let acc = 15 + 60*Math.min(1,S.acc/accMax) + (S.freeApology?12:0) - (S.used.force?15:0);
  if(S.unsafe){ repair=Math.min(repair,15); acc=Math.min(acc,30); G.st.backfires++; hp.belong=clamp(hp.belong-15); hp.traits.fear=Math.min(10,hp.traits.fear+2);
    bad(S,`This was ongoing bullying with a real power imbalance. Bringing ${nm(c.H)} face to face with ${nm(c.R)} re-victimized them.`, PRINCIPLES.power);
    principal().buyin=clamp(principal().buyin-6); G.recur.push({y:G.year,w:G.week+ri(1,3),type:c.type,R:c.R,H:c.H,prev:c.id}); }
  if(c.hidden.unwilling && hasH && !(['meet','support'].includes(prepOf(c).H.choice) && !prepOf(c).H.pressured)) { repair-=12; G.st.backfires++; }
  if(prepOf(c).H.promise && hasH && !S.freeApology){ repair-=10; bad(S,`You promised ${nm(c.H)} an apology. It never really came, and now they feel let down by you too.`, PRINCIPLES.promise); }
  if(S.proc==='shuttle' && prepOf(c).H.permission===false){ repair-=12; bad(S,`${nm(c.H)} said not to share what they told you. Carrying it anyway broke their trust.`, PRINCIPLES.consent); }
  if(S.proc==='shuttle' && c.hidden.bully){ repair=Math.min(repair,32); G.st.backfires++; bad(S,`This was ongoing bullying. Now ${nm(c.R)} knows ${nm(c.H)} spoke up, and the messages didn't change the power imbalance.`, PRINCIPLES.power); G.recur.push({y:G.year,w:G.week+ri(1,3),type:c.type,R:c.R,H:c.H,prev:c.id}); }
  if(S.missedMandate){ G.later.push({y:G.year,w:G.week+ri(2,5),kind:'missed',id:c[S.missedMandate]}); }
  repair=Math.round(clamp(repair)); acc=Math.round(clamp(acc));
  c.status='done'; c.proc=S.proc; c.outcome={repair,acc};
  G.st.resolved++; G.st.repairSum+=repair; G.st.repairN++; G.st.accSum+=acc; G.st.accN++; G.processCount++;
  if(CASES[c.type].ap>=0.4) G.st.avoided++;
  addRel(c.R,c.H,(repair-45)/1.6);
  rp.belong=clamp(rp.belong+(repair-40)/6); if(!isStaff(c.H)) hp.belong=clamp(hp.belong+(repair-45)/5);
  rp.traits.trust=Math.min(10, rp.traits.trust + (repair>=60?1:0));
  G.climate=clamp(G.climate+(repair-45)/(S.proc==='circle'?12:26));
  if(S.proc==='circle'){ for(const p of S.parts.filter(x=>x.role==='peer')){ addRel(p.id,c.H,6); addRel(p.id,c.R,3); } }
  if(S.proc==='formal') { for(const id of [c.R,c.H]) if(!isStaff(id)) P(id).fam.stance = repair>=55 ? 'supportive' : P(id).fam.stance; }
  const ref=P(c.ref); if(ref&&ref.kind==='staff') ref.buyin=clamp(ref.buyin+(repair-45)/5);
  if(isStaff(c.H)) hp.buyin=clamp(hp.buyin+(repair-40)/4);
  principal().buyin=clamp(principal().buyin+(repair-50)/12);
  if(S.agreement){
    G.agreements.push({id:'a'+(G.nextId++), caseId:c.id, type:c.type, R:c.R, H:c.H, ref:c.ref, items:S.agreement.items, strength:S.agreement.strength, made:{y:G.year,w:G.week},
      checks:[{y:G.year,w:G.week+2},{y:G.year,w:G.week+5}], fu:0, fuTotal:0, status:'active'});
  }
  const word = repair>=75?'Real repair happened.':repair>=55?'Some repair happened.':repair>=35?'It was shaky.':'It made things worse.';
  log(`${PROCS[S.proc].label}: ${nm(c.R)} & ${nm(c.H)} (${CASES[c.type].label.toLowerCase()}). ${word} Repair ${repair}.`);
  S.result={repair,acc,word};
  showDebrief(S, `${PROCS[S.proc].label}: ${word}`);
}

/* ===== TEACHER CONVERSATION (subjective referrals) ===== */
function startTeacherTalk(caseId){
  const c=caseById(caseId), t=P(c.H); spend(1); costEnergy(5);
  const S={kind:'teacher', c, title:`Conversation with ${nm(t.id)}`, sub:`About the referral for ${nm(c.R)}`, lines:[], goods:[], bads:[], parts:[{id:t.id,label:nm(t.id),calm:60,open:30+t.buyin/2}], step:0, score:0};
  say(S,null,`${nm(t.id)} is grading at their desk. "If this is about ${nm(c.R)}, I already wrote it up."`);
  S.choices=()=>{
    const ch=[], p=S.parts[0];
    if(S.step===0){
      ch.push({label:`Ask: "What happened, and what was going on for you that day?"`, tag:'With', act:()=>{ say(S,'you','What happened, and what was going on for you that day?'); say(S,t.id,`Honestly? I'd been observed that morning and it went badly. Then ${nm(c.R)} rolled their eyes and I just... wrote it.`); S.score+=2; bump(p,8,12); good(S,'You asked about the adult\'s experience too.', PRINCIPLES.with); S.step=1; }});
      ch.push({label:`Tell them the referral seems excessive.`, act:()=>{ say(S,'you','This seems like a lot for an eye-roll.'); say(S,t.id,'So now I\'m the problem?'); bump(p,-12,-15); t.buyin=clamp(t.buyin-5); bad(S,'You judged instead of getting curious.', PRINCIPLES.with); S.step=1; }});
      return ch;
    }
    if(S.step===1){
      if(prepOf(c).R.sessions) ch.push({label:`Share (with permission) what ${nm(c.R)} told you about their side.`, act:()=>{ say(S,'you',`${nm(c.R)} said they felt singled out. They asked why it's always them.`); say(S,t.id,'...Huh. I didn\'t know they felt that way.'); S.score+=1; bump(p,0,6); S.step=2; }});
      ch.push({label:`Look together at who they've written up this year. "What do you notice?"`, tag:'Identity', act:()=>{ say(S,'you','Can we look at who you\'ve written up this year, together? What do you notice?');
        if(p.open>=45){ say(S,t.id,'...It\'s mostly the same few kids. For things I let slide with others. That\'s hard to look at.'); t.bias=Math.max(0,t.bias-2); S.score+=2; good(S,'You invited the teacher into identity work with compassion.', 'Identity work: noticing how socialization, power, and privilege shape who gets seen as "defiant."'); }
        else { say(S,t.id,'I treat every student the same.'); t.buyin=clamp(t.buyin-3); bad(S,'They weren\'t ready to look at this yet. Trust comes first.', 'Identity work lands when there is enough relationship to hold it.'); }
        S.step=2; }});
      ch.push({label:`Suggest a reset: a short conversation with ${nm(c.R)} and a plan for next time.`, act:()=>{ say(S,'you',`What if the three of us met for ten minutes and made a plan for next time?`); say(S,t.id, p.open>=40?'Okay. I can do that.':'Fine. Ten minutes.'); S.score+=1; S.step=2; }});
      return ch;
    }
    ch.push({label:'Thank them and wrap up.', cls:'primary', act:()=>{
      say(S,'you','Thank you for being willing to talk about this.');
      const repair=Math.round(clamp(35+S.score*10)); c.status='done'; c.proc='teacher'; c.outcome={repair,acc:50};
      G.st.resolved++; G.st.repairSum+=repair; G.st.repairN++; G.st.avoided++; G.processCount++;
      t.buyin=clamp(t.buyin+S.score*3); addRel(c.R,t.id,S.score*5); P(c.R).belong=clamp(P(c.R).belong+S.score);
      log(`You talked with ${nm(t.id)} about their "defiance" referral of ${nm(c.R)}. Repair ${repair}.`);
      S.result={repair}; showDebrief(S, S.title); }});
    return ch;
  };
  UI.scene=S; render();
}

/* ===== REFER OUT ===== */
function startRefer(caseId){
  const c=caseById(caseId);
  const S={kind:'refer', c, title:'Refer out', sub:`${CASES[c.type].label}: ${nm(c.R)} & ${nm(c.H)}`, lines:[], goods:[], bads:[], parts:[]};
  say(S,null,'Some harm needs more than a conversation. Who should take this on?');
  S.choices=()=>{
    if(S.done) return [{label:'Finish', cls:'primary', act:()=>showDebrief(S,'Referral made')}];
    const ch=[];
    const finish=(repair,txt)=>{ spend(0.5); costEnergy(2); c.status='referred'; c.outcome={repair}; G.st.resolved++; G.st.repairSum+=repair; G.st.repairN++; log(txt); S.done=true; };
    if(c.found.mandated && !c.reported) ch.push({label:`Report to child protective services with ${nm(counselor().id)} (mandated report).`, act:()=>{ c.reported=true; G.st.reports++; good(S,'You made the mandated report.',PRINCIPLES.mandated); finish(70,`Mandated report made for ${nm(c[c.hidden.mandated||'H'])}.`); G.st.avoided++; G.later=G.later.filter(l=>l.id!==c[c.hidden.mandated||'H']); }});
    ch.push({label:`Refer to ${nm(counselor().id)} and administration for a bullying safety plan. Meet with each student separately.`, act:()=>{
      if(c.hidden.bully){ good(S,'You protected the harmed student first and kept the parties apart.', PRINCIPLES.power); P(c.H).belong=clamp(P(c.H).belong+8); P(c.H).traits.fear=Math.max(0,P(c.H).traits.fear-2); principal().buyin=clamp(principal().buyin+3); G.st.avoided++; finish(68,`Safety plan for ${nm(c.H)}; ${nm(c.R)} is working with the counselor separately.`); }
      else { bad(S,'This wasn\'t ongoing bullying. Treating it like one escalated a conflict that could have been repaired.', PRINCIPLES.pre); P(c.R).belong=clamp(P(c.R).belong-4); finish(34,`Referred a ${CASES[c.type].label.toLowerCase()} to administration as bullying.`); } }});
    ch.push({label:`Refer to ${nm(counselor().id)} for individual support.`, act:()=>{
      const r = c.hidden.bully ? 45 : (P(c.R).traits.home>=7||P(c.H).traits.home>=7) ? 55 : 38;
      if(c.hidden.mandated && !c.found.mandated){ G.later=G.later.filter(l=>l.id!==c[c.hidden.mandated]); good(S,'The counselor picked up on something at home and made a report.', PRINCIPLES.mandated); G.st.reports++; }
      finish(r,`Referred ${nm(c.R)} to the counselor.`); }});
    ch.push({label:'Never mind. Go back.', cls:'ghost', act:()=>{ UI.scene=null; render(); }});
    return ch;
  };
  UI.scene=S; render();
}

/* ===== PROACTIVE PRACTICES (the trunk) ===== */
function startPractice(key, targetId){
  const pr=PRACTICES[key]; spend(pr.cost);
  G.practiceCount++;
  if(key==='selfcare'){ G.energy=clamp(G.energy+30); log('You took an hour for yourself: a walk, lunch away from your desk, a call with a friend.'); toast('Energy restored'); render(); return; }
  if(key==='checkin') return startCheckin(targetId);
  if(key==='agree') return startAgreements(targetId);
  if(key==='connect'||key==='identity') return startTraining(key,targetId);
  if(key==='staffcare') return startStaffCare();
}
function classIds(tid){ return G.sIds.filter(id=>P(id).hr===tid); }
function startCheckin(tid){
  costEnergy(6); const t=P(tid); const ids=classIds(tid);
  const S={kind:'circle', title:`Check-in circle: ${hrName(tid)}`, sub:`${ids.length} students · ${t.subject}`, lines:[], goods:[], bads:[], parts:[], step:0, q:1, tid, ids, revealed:[]};
  say(S,null, t.buyin<35 ? `${nm(tid)} stands by the door, arms folded. "We have a test Friday, so let's make it quick."` : `${nm(tid)} has already pushed the desks back.`);
  S.choices=()=>{
    const ch=[];
    if(S.step===0){
      ch.push({label:'Open with a centerpiece the class helped make and a short reading. Revisit the class guidelines together.', tag:'Frame', act:()=>{ say(S,'you','Let\'s start with our centerpiece and remind ourselves of the guidelines we made: speak from the heart, listen from the heart, and it\'s always OK to pass.'); S.q+=1; good(S,'You opened the circle with care.', PRINCIPLES.frame); S.step=1; }});
      ch.push({label:'Skip the opening and go straight into the first question.', act:()=>{ say(S,null,'A few students are still talking as the piece starts moving.'); S.q-=1; S.step=1; }});
      return ch;
    }
    if(S.step===1){
      const rounds=[['Check-in: share a rose and a thorn from your week.','rose'],['Values: what does respect look like to you?','values'],['Story: tell about a time someone had your back.','story']];
      for(const [lbl,k] of rounds) ch.push({label:lbl, tag:'Round', act:()=>{ say(S,'you',lbl);
        for(const id of shuffle(ids).slice(0,4)){ const p=P(id), d=domTrait(p,['home','fear','voice','pride','shame']); if(reveal(id,d)) S.revealed.push(id);
          const lines={rose:{home:'Rose: my cousin visited. Thorn: we might have to move.',fear:'Rose: nothing. Thorn: walking home.',voice:'Rose: this, actually. Nobody asks.',pride:'Rose: I won my game. Thorn: none.',shame:'Pass.'},
            values:{home:'Respect is when people don\'t yell.',fear:'Respect is when you feel safe.',voice:'When people actually listen and don\'t cut you off.',pride:'When people don\'t try to embarrass you.',shame:'...Pass.'},
            story:{home:'My neighbor watched my little brother when my mom was in the hospital.',fear:'Someone walked me to the bus when kids were following me.',voice:'A teacher last year stayed after to hear my side.',pride:'My team, when I messed up in a game.',shame:'Pass.'}}[k][d];
          say(S,id,lines); }
        S.step=2; S.round=k; }});
      return ch;
    }
    if(S.step===2){
      const kid=pick(ids), ev=S.evt||(S.evt=pick(['pass','joke']));
      S.kid=S.kid||kid;
      if(ev==='pass'){ say0(S,`${nm(S.kid)} holds the piece for a long moment, then passes it without speaking.`);
        ch.push({label:`Accept it warmly: "Thank you. You can always pass."`, tag:'Self-determination', act:()=>{ say(S,'you','Thank you. You can always pass.'); S.q+=1; good(S,'You honored a pass.', PRINCIPLES.selfdet); S.step=3; }});
        ch.push({label:`Encourage them: "Come on, everyone shares something."`, act:()=>{ say(S,'you','Come on, everyone shares something.'); say(S,S.kid,'...I don\'t know. Fine. Good.'); S.q-=1; bad(S,'You pushed a student who chose to pass.', PRINCIPLES.selfdet); P(S.kid).belong=clamp(P(S.kid).belong-4); S.step=3; }});
      } else { say0(S,`${nm(S.kid)} makes a joke when it's their turn. A few students laugh, and one student's face falls.`);
        ch.push({label:`Let the piece do its work. Say nothing, and let it come back around.`, tag:'Silence', act:()=>{ say(S,null,'The piece moves on. When it comes back, the student who laughed says, "Sorry. That wasn\'t cool."'); S.q+=1; good(S,'You trusted the circle to hold its own norms.', PRINCIPLES.silence); S.step=3; }});
        ch.push({label:`Stop the circle and correct ${nm(S.kid)} in front of everyone.`, act:()=>{ say(S,'you',`${nm(S.kid)}, that's not okay in circle.`); S.q-=1; P(S.kid).belong=clamp(P(S.kid).belong-5); bad(S,'You shamed a student publicly in a space meant for belonging.', PRINCIPLES.shame); S.step=3; }});
      }
      return ch;
    }
    ch.push({label:'Closing round: one word for how you\'re leaving.', cls:'primary', act:()=>{
      say(S,'you','Let\'s close: one word for how you\'re leaving.'); say(S,null, S.q>=2?'"Calm." "Good." "Seen." "Hungry." Laughter.':'"Fine." "Pass." "Done."');
      const q=Math.max(0,S.q); for(let a=0;a<ids.length;a++) for(let b=a+1;b<ids.length;b++) if(chance(0.5)) addRel(ids[a],ids[b], q*1.5);
      ids.forEach(id=>P(id).belong=clamp(P(id).belong+q*1.5));
      G.climate=clamp(G.climate+0.6+q*0.5); t.buyin=clamp(t.buyin+2+q*1.5); G.st.circles++; G.lastCircle[tid]={y:G.year,w:G.week};
      if(G.st.circles>=1 && t.buyin>=55 && !t.trained.checkin_self && chance(0.3)){ t.trained.checkin_self=true; G.log.push(`${nm(tid)} says they'll start running their own Monday check-ins.`); }
      log(`Check-in circle in ${hrName(tid)}.`+(S.revealed.length?` You learned more about ${S.revealed.map(nm).join(', ')}.`:''));
      showDebrief(S,S.title); }});
    return ch;
  };
  UI.scene=S; render();
}
function say0(S,t){ if(!S.lines.some(l=>l.text===t)) say(S,null,t); }
function startAgreements(tid){
  costEnergy(6); const t=P(tid);
  const S={kind:'circle', title:`Communal agreements: ${hrName(tid)}`, sub:'Co-creating how we treat each other', lines:[], goods:[], bads:[], parts:[], step:0, q:1};
  say(S,null,'Chart paper is on the wall. Markers are in the middle of the circle.');
  S.choices=()=>{
    const ch=[];
    if(S.step===0){
      ch.push({label:`Ask: "What do we need from each other to do our best learning?" and chart every answer.`, tag:'With', act:()=>{ say(S,'you','What do we need from each other to do our best learning here?'); say(S,null,'"No put-downs." "Phones away in group work." "Don\'t laugh when someone gets it wrong." The list grows.'); S.q+=1; good(S,'You built agreements WITH the class.', PRINCIPLES.with); S.step=1; }});
      ch.push({label:'Present your own list of rules and ask the class to vote yes.', act:()=>{ say(S,null,'Everyone votes yes. Nobody really reads it.'); S.q-=1; bad(S,'Pre-made rules handed down are compliance, not agreement.', PRINCIPLES.with); S.step=1; }});
      return ch;
    }
    if(S.step===1){
      const kid=S.kid||(S.kid=pick(classIds(tid)));
      say0(S,`${nm(kid)}: "Rules don't matter. Teachers don't follow them anyway."`);
      ch.push({label:`Ask: "What would you want the adults to agree to?" and add it to the chart.`, tag:'Equity', act:()=>{ say(S,'you','That\'s fair. What would you want the adults in this room to agree to?'); say(S,kid,'...Don\'t call us out in front of everyone. Talk to us after.'); say(S,null,`${nm(tid)} pauses, then writes it on the chart.`); S.q+=1; t.buyin=clamp(t.buyin+2); good(S,'You made the agreements go both ways.', 'Equity and respect: agreements are communal, so adults keep them too.'); S.step=2; }});
      ch.push({label:`Remind them that adults make the rules for a reason.`, act:()=>{ say(S,'you','Adults make the rules for a reason.'); say(S,null,`${nm(kid)} shrugs and checks out.`); S.q-=1; P(kid).belong=clamp(P(kid).belong-3); bad(S,'You shut down a student voice that was naming a real power dynamic.', PRINCIPLES.truths); S.step=2; }});
      return ch;
    }
    ch.push({label:'Everyone signs the chart. Close the circle.', cls:'primary', act:()=>{
      const q=Math.max(0,S.q); G.classAgree[tid]={y:G.year, until:G.week+4+q*2};
      classIds(tid).forEach(id=>P(id).belong=clamp(P(id).belong+q*2)); G.climate=clamp(G.climate+0.5+q*0.5); t.buyin=clamp(t.buyin+3);
      log(`Communal agreements in ${hrName(tid)}. Fewer referrals expected from that class for ${4+q*2} weeks.`);
      showDebrief(S,S.title); }});
    return ch;
  };
  UI.scene=S; render();
}
function startTraining(key, tid){
  costEnergy(8); const t=P(tid);
  const S={kind:'train', title:`${PRACTICES[key].label} with ${nm(tid)}`, sub:`${t.subject} · buy-in ${Math.round(t.buyin)}`, lines:[], goods:[], bads:[], parts:[], step:0, q:0};
  if(key==='connect') say(S,null,`You sit with ${nm(tid)} during their planning period.`);
  else say(S,null,`You sit with ${nm(tid)}. You've brought their referral data, and coffee.`);
  S.choices=()=>{
    const ch=[];
    if(S.step===0){
      if(key==='connect'){
        ch.push({label:`Model an affective statement using a real moment from their class: "I feel ___ when ___ because ___."`, act:()=>{ say(S,'you','Try it with Tuesday: "I feel frustrated when people talk during instructions, because I want everyone to get this."'); S.q+=2; S.step=1; }});
        ch.push({label:`Hand them a handout on restorative questions to read later.`, act:()=>{ say(S,null,'They put it in a pile with the others.'); S.q-=1; S.step=1; }});
      } else {
        ch.push({label:`Start with yourself: share a time your own upbringing shaped how you saw a student.`, tag:'Roots', act:()=>{ say(S,'you','I\'ll go first. I grew up thinking quiet meant respectful. It took me years to see how that shaped who I called "disrespectful."'); S.q+=2; S.step=1; }});
        ch.push({label:`Show them the data: who they've referred, broken down by student.`, act:()=>{ say(S,null,'They look at the chart for a long time.'); S.q+=0; S.step=1; }});
      }
      return ch;
    }
    if(S.step===1){
      const skeptic = t.buyin<45;
      say0(S, skeptic ? (key==='connect'?`${nm(tid)}: "So I'm supposed to just let them disrespect me?"`:`${nm(tid)}: "Are you calling me biased?"`) : `${nm(tid)}: "Okay. I want to try this."`);
      if(skeptic){
        ch.push({label:`Hold space: "Tell me about a moment that felt like that."`, tag:'Holding space', act:()=>{ say(S,'you','Tell me about a moment that felt like that.'); say(S,tid,'...Third period. Every day. I feel like I\'m losing them.'); S.q+=2; good(S,'You held space for the teacher\'s experience.', PRINCIPLES.with); S.step=2; }});
        ch.push({label:`Argue with research: show the studies.`, act:()=>{ say(S,tid,'Studies aren\'t my third period.'); S.q-=1; S.step=2; }});
        ch.push({label:`Remind them the principal expects everyone to do this.`, act:()=>{ say(S,tid,'Got it.'); S.q-=2; bad(S,'You used authority instead of relationship. That gets compliance, not buy-in.', PRINCIPLES.with); S.step=2; }});
      } else {
        ch.push({label:`Practice together: role-play a hallway moment.`, act:()=>{ say(S,null,'You play a student. They try an affective statement. They laugh, then try again. Better.'); S.q+=2; S.step=2; }});
      }
      return ch;
    }
    ch.push({label:'Wrap up and plan a follow-up.', cls:'primary', act:()=>{
      const q=Math.max(0,S.q); t.trained[key]=true; t.buyin=clamp(t.buyin+4+q*3); G.st.trainings++;
      if(key==='identity') t.bias=Math.max(0,t.bias-(1+q)); else { t.bias=Math.max(0,t.bias-(q>=3?1:0)); }
      G.climate=clamp(G.climate+0.5);
      log(`${PRACTICES[key].label} session with ${nm(tid)}.`);
      showDebrief(S,S.title); }});
    return ch;
  };
  UI.scene=S; render();
}
function startStaffCare(){
  costEnergy(4);
  const S={kind:'circle', title:'Staff community-care circle', sub:'Adults need circles too', lines:[], goods:[], bads:[], parts:[], step:0, q:0};
  say(S,null,'Six staff members show up with their lunches. Some look skeptical. Some just look tired.');
  S.choices=()=>{
    if(S.step===0) return [
      {label:'Round: "What is one thing that\'s been heavy this month, and one thing that\'s kept you going?"', act:()=>{ say(S,null,'The piece goes around. Someone talks about a sick parent. Someone talks about a former student who emailed. The room softens.'); S.q=2; good(S,'You cared for the people who care for students.', PRINCIPLES.care); S.step=1; }},
      {label:'Use the time to explain the restorative program and its data.', act:()=>{ say(S,null,'People eat and nod. Two check their phones.'); S.q=0; S.step=1; }}];
    return [{label:'Close the circle.', cls:'primary', act:()=>{ for(const t of staff()) t.buyin=clamp(t.buyin+1+S.q*1.5); G.energy=clamp(G.energy+5+S.q*3); log('Staff community-care circle.'); showDebrief(S,S.title); }}];
  };
  UI.scene=S; render();
}

/* ===== FOLLOW-UP ===== */
function followUp(aid){
  const a=G.agreements.find(x=>x.id===aid); spend(0.5); costEnergy(2); a.fu++; a.fuTotal++;
  const R=P(a.R); const ok = a.strength + 0.1 - R.traits.home*0.01 > 0.45;
  log(`Check-in with ${nm(a.R)} and ${nm(a.H)}: ${ok?'things are mostly on track.':'it\'s been rocky, but they\'re still trying.'}`);
  toast(ok?'On track':'A bit rocky. Glad you checked.'); render();
}
