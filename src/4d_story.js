
/* ===== STORY MODE: hand-written scenarios from content/ =====
   A student's answer depends on two things: how much they trust you right now
   (high, suspicious or low) and whether you press for more. Every line comes
   from content/students/*.json; this file is only the engine. */
const SP = {};               // story people, so nm(), full() and avatar() work without a generated school
const SG_KEY = 'tp_story';
let SG = null;               // story progress (saved separately from the school-year game)
const LVL_NAME = {H:'trusting', S:'guarded', L:'shut down'};
const STORY_START_TRUST = {responsible:42, harmed:38, bystander:45};

(function registerStoryPeople(){
  const cast = STORY_DATA.scenario.cast.students;
  for(const k in cast){ const [first,...rest]=cast[k].name.split(' ');
    SP['st_'+k] = {id:'st_'+k, kind:'student', first, last:rest.join(' '), fam:{name:'',rel:''}, traits:{anger:0,shame:0,fear:0,voice:0,pride:0,home:0,trust:5}, known:{}, story:k}; }
})();
function trustLevel(t){ return t>=62 ? 'H' : t>=35 ? 'S' : 'L'; }
function storyStudent(k){ return STORY_DATA.students[k]; }
function storyQuestions(k){ const s=storyStudent(k); return s.questionSets.flatMap(set=>STORY_DATA.questions[set].map(q=>Object.assign({set},q))); }
function newStoryState(){
  const people={};
  for(const k in STORY_DATA.students){ const s=storyStudent(k);
    people[k]={sessions:0, trust:STORY_START_TRUST[s.role]||40, lastDay:0, asked:{}, ack:0, revealed:[], needs:[], choice:null, supporter:null, permission:null, willing:null, message:false, offers:[]}; }
  return {v:1, scenario:STORY_DATA.scenario.id, day:1, people};
}
function storySave(){ try{ localStorage.setItem(SG_KEY, JSON.stringify(SG)); }catch(e){} }
function storyLoad(){ try{ const s=JSON.parse(localStorage.getItem(SG_KEY)||'null'); if(s && s.scenario===STORY_DATA.scenario.id){
  for(const k in STORY_DATA.students) if(!s.people[k]) s.people[k]=newStoryState().people[k]; return s; } }catch(e){} return null; }
function startStoryMode(){ SG = storyLoad() || newStoryState(); UI = {story:true}; UI.scrollTop=true; render(); }

/* --- the hub --- */
function storyView(){
  const sc=STORY_DATA.scenario, cast=sc.cast.students;
  const ref=sc.facts.find(f=>f.id==='F14');
  let h=`<div class="wrap"><div class="row" style="align-items:center"><div class="grow"><div class="tiny muted">Story mode · preview</div><h2 style="margin:0">${esc(sc.title)}</h2></div>
    ${btn('Title screen',()=>{ storySave(); UI={tab:'week'}; render(); },'ghost small')}</div>`;
  h+=`<div class="card slip"><div class="slipband" style="background:${CASE_LOOK.groupchat.col}"><span class="slipicon">📝</span><b>Referral</b><span class="stamp">DAY ${SG.day}</span></div>
    <div class="slipbody"><p><b>Student:</b> Sofia Reyes, grade 7<br><b>Reason:</b> Physical aggression / destruction of property<br><b>Where:</b> 7th-grade lockers, Tuesday, about 8:00 am</p>
    <p class="small muted">That is all you know. Who else was involved, and what really happened, you'll have to learn by listening.</p></div></div>`;
  h+=`<h2 class="sect">🗣️ Pre-conferences</h2><p class="small muted">One session with each person per day. Trust carries over between sessions. Answers change with trust: <b>trusting</b>, <b>guarded</b> or <b>shut down</b>. You can always press for more, but pressing someone who doesn't trust you closes them off.</p><div class="people">`;
  for(const k in cast){
    const s=storyStudent(k), id='st_'+k;
    if(!s){ h+=`<div class="person" style="opacity:.55">${avatar(id,46,'neutral')}<b>${esc(cast[k].name)}</b><br><span class="small muted">Not written yet</span></div>`; continue; }
    const st=SG.people[k], lv=trustLevel(st.trust), metToday=st.lastDay===SG.day;
    const label = k==='sofia' ? 'named on the referral' : st.sessions ? (s.role==='responsible'?'posted the video':'') : 'came up in the referral';
    h+=`<div class="prepbox"><div class="row">${avatar(id,52,lv==='H'?'good':lv==='S'?'neutral':'tense')}<div class="grow"><b>${esc(cast[k].name)}</b> <span class="small muted">· ${esc(label)}</span>
      <div class="mt"><span class="tiny">Trust in you: ${LVL_NAME[lv]}</span><span class="meter"><span style="width:${Math.round(st.trust)}%"></span></span></div>
      <span class="tiny muted">${st.sessions} session${st.sessions===1?'':'s'} · ${Object.keys(st.asked).length} of ${storyQuestions(k).length} questions asked</span></div></div>
      ${storyNotes(k)}
      ${metToday?`<p class="tiny muted">You met today. Come back tomorrow.</p>`:btn(`${st.sessions?'Another session':'Pre-conference'} with ${esc(cast[k].name.split(' ')[0])}`,()=>startStoryPre(k),'primary')}</div>`;
  }
  h+=`</div>`;
  h+=`<div class="card row">${btn('Next day →',()=>{ SG.day++; storySave(); toast('Day '+SG.day); render(); },'primary')}
    ${btn(UI.storyFacts?'Hide what actually happened':'Reveal what actually happened (spoilers)',()=>{ UI.storyFacts=!UI.storyFacts; render(); },'small')}
    ${btn('Restart the story',()=>{ SG=newStoryState(); storySave(); UI.storyFacts=false; toast('Story restarted'); render(); },'small danger')}</div>`;
  if(UI.storyFacts) h+=`<div class="card"><h3>What actually happened</h3><ul class="list small">${sc.facts.map(f=>`<li><b>${esc(f.when)}</b>, ${esc(f.where)}: ${esc(f.text)}</li>`).join('')}</ul></div>`;
  return h+`</div>`;
}
function storyNotes(k){
  const s=storyStudent(k), st=SG.people[k]; const li=[];
  for(const r of st.revealed){ const sec=s.secrets.find(x=>x.id===r); if(sec) li.push('🔑 '+sec.text); }
  if(st.needs.length) li.push('Needs: '+st.needs.map(n=>(NEEDS[n]?NEEDS[n].label:n)).join(', '));
  if(s.role==='responsible' && st.sessions) li.push('Owns what happened: '+['not yet','a little','mostly','fully'][Math.min(3,st.ack)]);
  if(st.permission) li.push('Permission to share: '+{partial:'some of it',no:'no',yes:'yes'}[st.permission]);
  if(st.choice) li.push('Their choice: '+CHOICE_TEXT[st.choice]);
  if(st.willing!=null) li.push('Willing to meet: '+(st.willing?'yes':'not now'));
  if(st.supporter) li.push('Would want with them: '+(SP['st_'+st.supporter]?SP['st_'+st.supporter].first:st.supporter==='mom'?'their mom':st.supporter));
  if(st.message) li.push('Has something they want the other person to know');
  if(st.offers.includes('pay_screen')) li.push('Offered to pay for the phone screen');
  return li.length ? `<ul class="checks" style="columns:1">${li.map(t=>`<li class="ok">${esc(t)}</li>`).join('')}</ul>` : '';
}

/* --- the session --- */
function startStoryPre(k){
  const s=storyStudent(k), st=SG.people[k], id='st_'+k;
  st.sessions++; st.lastDay=SG.day;
  const trust0 = clamp(st.sessions>1 ? st.trust-3 : st.trust);
  const S={kind:'pre', story:true, k, id, s, st, title:`${st.sessions>1?'Session '+st.sessions+' with':'Pre-conference with'} ${s.name.first} ${s.name.last}`,
    sub:`${STORY_DATA.scenario.title} · day ${SG.day}`, lines:[], goods:[], bads:[], parts:[{id, calm:60, open:trust0}],
    min:0, pat:60, trust:trust0, used:{}, asked:{}, repeated:{}, turn:0, opened:false, last:null, lastPressed:false, n:st.sessions, revealed:[]};
  say(S,null, st.sessions>1 ? `${s.name.first} comes back to your office.` : `${s.name.first} sits down across from you in your office.`);
  S.choices=()=>storyChoices(S);
  UI.scene=S; UI.scrollTop=true; render();
}
function storyTick(S, minutes, dpat, dtrust){
  S.min+=minutes; S.pat=clamp(S.pat+dpat); S.trust=clamp(S.trust+dtrust); S.turn++;
  S.parts[0].calm=S.pat; S.parts[0].open=S.trust;
  if(S.end) return;
  if(S.pat<=0 && !S.endedBy){ S.endedBy='them'; say(S,S.id, trustLevel(S.trust)==='L' ? 'I\'m done. Can I go back to class?' : 'Can we stop? I don\'t want to talk anymore.'); say(S,null,'They\'re already standing up.'); return; }
  if(S.min>=60 && !S.bell){ S.bell=true; sys(S,'The bell rings. You have a minute or two left.'); }
}
function applySets(S, list){
  const st=S.st;
  for(const e of list||[]){
    const [key,val]=e.includes(':')?e.split(':'):[e.replace(/[+-]\d+$/,''), e.match(/[+-]\d+$/)?e.match(/[+-]\d+$/)[0]:null];
    if(key==='ack') st.ack=Math.min(3,st.ack+(+val||1));
    else if(key==='trust') S.trust=clamp(S.trust+(+val||0));
    else if(key==='reveal' && !st.revealed.includes(val)){ st.revealed.push(val); const sec=S.s.secrets.find(x=>x.id===val); S.goods.push({t:`You learned something they haven't told anyone: ${sec?sec.text:val}`, why:''}); }
    else if(key==='need' && !st.needs.includes(val)){ st.needs.push(val); goodOnce(S,'need','You found out what they need.', PRINCIPLES.needs); }
    else if(key==='choice') st.choice=val;
    else if(key==='supporter') st.supporter=val;
    else if(key==='permission') st.permission=val;
    else if(key==='willing') st.willing=true;
    else if(key==='refuses') st.willing=false;
    else if(key==='message') st.message=true;
    else if(key==='offers' && !st.offers.includes(val)) st.offers.push(val);
  }
}
function askStory(S, q, again){
  const a=S.s.answers[q.id], lv=trustLevel(S.trust);
  S.st.asked[q.id]=S.st.asked[q.id]||lv; S.asked[q.id]=true; S.last=q; S.lastPressed=false; S.lastLvl=lv;
  if(again){ S.repeated[q.id]=true; say(S,'you', 'Let me ask that again. '+q.q); }
  else say(S,'you', q.q);
  say(S,S.id, a[lv][0]); S.lastAns={q, lv, i:0, text:a[lv][0]};
  applySets(S, a.sets && a.sets[lv+'.first']);
  storyTick(S, again?3:q.parent?3:5, {H:-4,S:-6,L:-9}[lv], {H:2,S:1,L:0}[lv]);
}
function pressStory(S){
  const q=S.last, a=S.s.answers[q.id], lv=trustLevel(S.trust);
  S.lastPressed=true;
  say(S,'you', ['Say more about that.','Tell me more.','What else?','Can you help me understand that?'][S.turn%4]);
  say(S,S.id, a[lv][1]); S.lastAns={q, lv, i:1, text:a[lv][1]};
  applySets(S, a.sets && a.sets[lv+'.pressed']);
  if(lv==='L'){ bad(S,`You pressed ${S.s.name.first} when they didn't trust you yet. They closed off.`, PRINCIPLES.pacing); }
  storyTick(S, 3, {H:-4,S:-9,L:-15}[lv], {H:3,S:-2,L:-6}[lv]);
}
function storyChoices(S){
  // zone 'side' = the question panel; zone 'action' = the buttons under the conversation
  const s=S.s, ch=[], first=s.name.first, lv=trustLevel(S.trust);
  const A=(o)=>Object.assign({zone:'action'},o), Q=(o)=>Object.assign({zone:'side'},o);
  if(S.end) return [A({label:'Finish', cls:'primary', act:()=>finishStoryPre(S)})];
  if(S.endedBy) return [
    A({label:`Let them go, and tell them when you'll check back.`, cls:'primary', act:()=>{ say(S,'you','Thanks for giving me this much. I\'ll check back tomorrow.'); goodOnce(S,'pace','You let them end it when they\'d had enough.', PRINCIPLES.pacing); S.trust=clamp(S.trust+2); S.end=true; }}),
    A({label:`Ask for "just one more minute."`, act:()=>{ say(S,'you','Just one more minute.'); say(S,null,`${first} sits back down, but they're gone.`); S.trust=clamp(S.trust-10); bad(S,'They told you they were done and you kept them.', PRINCIPLES.pacing); S.end=true; }})];
  if(S.bell || S.ending){
    const opts=[A({label:'Close and Recap', cls:'primary', act:()=>storyWrap(S,'recap')}), A({label:'Close and Thank', act:()=>storyWrap(S,'thank')})];
    if(!S.bell) opts.push(A({label:'Keep talking', cls:'ghost', act:()=>{ S.ending=false; }}));
    return opts;
  }
  if(!S.opened){
    if(S.n===1) ch.push(Q({label:`Explain who you are, that this is their choice, and the one thing you can't keep private: if they aren't safe.`, tag:'Frame', act:()=>{
      S.opened=true; say(S,'you','I\'m not here to hand out punishments. I want to hear your side, and nothing happens next without you knowing about it. What you tell me stays with me, unless I learn you\'re not safe.');
      good(S,'You explained the process, that it\'s voluntary, and the limits of confidentiality.', PRINCIPLES.voluntary); storyTick(S,4,2,10); }}));
    else ch.push(Q({label:`Check back in: "What's been on your mind since we talked?"`, tag:'Connection', act:()=>{
      S.opened=true; say(S,'you','What\'s been on your mind since we talked?'); say(S,S.id, {H:'Kind of a lot, honestly.',S:'Not much.',L:'Nothing.'}[lv]); storyTick(S,3,3,6); }}));
    ch.push(Q({label:`Start with something human: ask how their day is going.`, tag:'Connection', act:()=>{
      S.opened=true; S.used.connect=true; say(S,'you','Before anything else, how\'s your day going?'); say(S,S.id, {H:'Honestly? Not great.',S:'Fine.',L:'Why do you care?'}[lv]);
      goodOnce(S,'connect','You connected before asking about the harm.', PRINCIPLES.with); storyTick(S,3,5,6); }}));
    if(S.n===1) ch.push(Q({label:`Get to the point: "We need to talk about what happened at the lockers."`, act:()=>{
      S.opened=true; say(S,'you','We need to talk about what happened at the lockers.'); bad(S,'You skipped the opening. They don\'t know who you are or why they\'re here.', PRINCIPLES.frame); storyTick(S,1,-8,-8); }}));
    return ch;
  }
  // side panel: press and repeat pinned under the question just asked, then the questions
  if(S.last && !S.lastPressed) ch.push(Q({label:`Press: "Say more about that."`, tag:'Press', pinned:true, act:()=>pressStory(S)}));
  if(S.last && !S.repeated[S.last.id]) ch.push(Q({label:`Repeat: "Let me ask that again."`, tag:'Repeat', pinned:true, act:()=>askStory(S,S.last,true)}));
  const qs=storyQuestions(S.k), asked=S.asked;
  const avail=qs.filter(q=>!asked[q.id] && (!q.parent || asked[q.parent]));
  const roleTop=qs.filter(q=>!q.parent && q.set!=='common' && q.set!=='closing');
  const roleAsked=roleTop.filter(q=>asked[q.id]).length;
  const order=q=> (S.last && q.parent===S.last.id) ? 0 : (S.last && q.parent && q.parent===S.last.parent) ? 1 : q.parent ? 2 : q.set==='common' ? 3 : q.set==='closing' ? 5 : 4;
  avail.filter(q=>q.set!=='closing' || roleAsked>=Math.min(4,roleTop.length)).sort((a,b)=>order(a)-order(b)).forEach(q=>{
    ch.push(Q({label:`Ask: "${q.q}"`, tag: q.parent?'Follow-up':q.set==='closing'?'Closing':'Question', act:()=>askStory(S,q)})); });
  // action bar: reflect back (only when the answer gives you something to reflect), pause, end conversation
  const r = S.last ? reflectLine(Object.assign({}, S, {reflN:(S.reflN||0)+1})) : null;
  if(r && r.fits && S.reflAt!==S.turn && (S.reflN||0)<5) ch.push(A({label:'Reflect back', tag:'Listen', act:()=>{
    S.reflAt=S.turn; S.reflN=(S.reflN||0)+1; const r=reflectLine(S); say(S,'you', r.text); S.heardBack=S.heardBack||[]; if(r.body && !S.heardBack.includes(r.body)) S.heardBack.push(r.body);
    say(S,S.id, r.kind==='feeling' ? {H:'Yeah. I guess.',S:'...Maybe.',L:'Whatever.'}[lv] : {H:'Yeah. Exactly.',S:'...Kind of.',L:'Whatever.'}[lv]); goodOnce(S,'reflect','You reflected back what you heard.', PRINCIPLES.reflect); storyTick(S,2,5,6); }}));
  ch.push(A({label:'Pause', tag:'Silence', disabled: !(S.last && S.pauseAt!==S.turn && (S.pauseN||0)<3), act:()=>{
    S.pauseAt=S.turn; S.pauseN=(S.pauseN||0)+1; say(S,null,'You wait. Ten seconds. Twenty.'); goodOnce(S,'pause','You let silence do its work.', PRINCIPLES.silence); storyTick(S,2,3,3); }}));
  ch.push(A({label:'End conversation', cls:'secondary', act:()=>{ S.ending=true; }}));
  return ch;
}
function heardSummary(list){
  if(list.length===1) return list[0];
  return list.slice(0,-1).join('; ') + '; and ' + list[list.length-1];
}
function storyWrap(S, mode){
  const heard=S.heardBack||[], lv=trustLevel(S.trust);
  if(mode==='thank'){
    say(S,'you','Thank you for talking with me. I know this wasn\'t easy. Nothing happens without you knowing first, and I\'ll check back tomorrow.');
    if(heard.length>=2) S.goods.push({t:`You closed warmly. You'd reflected ${heard.length} things you could have given back in a recap.`, why:'A recap shows the person they were heard, and lets them correct anything you got wrong.'});
    S.trust=clamp(S.trust+3);
  } else if(heard.length){
    say(S,'you',`Thank you for talking with me. Here's what I've heard: ${heardSummary(heard)}. Did I miss anything?`);
    say(S,S.id, {H:'No. That\'s it. That\'s actually it.',S:'...Yeah. Pretty much.',L:'I guess.'}[lv]);
    say(S,'you','Nothing happens without you knowing first. I\'ll check back tomorrow.');
    if(heard.length>=2) good(S,`Your recap gave back everything you'd reflected (${heard.length} things). They heard that you were listening.`, PRINCIPLES.reflect);
    S.trust=clamp(S.trust+5);
  } else {
    say(S,'you','Thank you for talking with me. I\'m not sure I\'ve heard enough yet to sum it up. Nothing happens without you knowing first. I\'ll check back tomorrow.');
    bad(S,'You never reflected anything back, so the recap had nothing to give them. Reflecting during the session is what makes a real recap possible.', PRINCIPLES.reflect);
    S.trust=clamp(S.trust+2);
  }
  say(S,null, trustLevel(S.trust)==='H' ? `${S.s.name.first} looks a little lighter on the way out.` : `${S.s.name.first} nods and heads out.`);
  goodOnce(S,'wrap','You closed the conversation instead of just letting it stop.', PRINCIPLES.close); S.end=true;
}
function finishStoryPre(S){
  S.st.trust=Math.round(S.trust); storySave();
  const ended = S.endedBy ? `${S.s.name.first} ended it` : S.bell ? 'The bell ended it' : 'You closed it';
  S.goods.push({t:`Trust when you finished: ${LVL_NAME[trustLevel(S.trust)]}.`, why:''});
  showDebrief(S, `${S.title} · ${ended} after ${Math.min(60,S.min)} min`);
}

/* --- reflecting back: paraphrase what they actually said --- */
const REFL_OPEN = ['So what I\'m hearing is', 'It sounds like', 'Let me make sure I\'ve got this:', 'So for you,'];
const FILLER = /^(yeah|yes|no|okay|ok|nah|honestly|i mean|i guess|actually|so|well|um|like|whatever|right|fine|sure|maybe)[.,!?…\s]*$/i;
function swapPerson(t){
  const map = [[/\bI'm\b/g,"you're"],[/\bI've\b/g,"you've"],[/\bI'd\b/g,"you'd"],[/\bI'll\b/g,"you'll"],[/\bI was\b/g,'you were'],[/\bI wasn't\b/g,"you weren't"],[/\bI am\b/g,'you are'],
    [/\bI\b/g,'you'],[/\bme\b/gi,'you'],[/\bmy\b/gi,'your'],[/\bmine\b/gi,'yours'],[/\bmyself\b/gi,'yourself'],[/\bam I\b/gi,'are you']];
  for(const [re,to] of map) t=t.replace(re,to);
  return t.replace(/\byou was\b/g,'you were').replace(/\byou wasn't\b/g,"you weren't");
}
const SUBJECT_START = /^(I|I'm|I've|I'd|I'll|my|me|it|it's|that|that's|this|she|she's|he|he's|they|they're|we|everybody|everyone|people|somebody|someone|nobody|nothing|there|the|her|his|their|because|when|before|after|since|if|all|both|one|some|now)\b/i;
// when an answer completes the question's sentence ("That it was funny."), borrow the question's frame
const QFRAME = [[/what were you thinking at the time/i,'you were thinking'],[/what did you think would happen/i,'you thought'],[/thought about since/i,'you\'ve been thinking'],
  [/what would you want them to know/i,'you want them to know'],[/worried might happen/i,'you\'re worried'],[/what did you think when you realized/i,'you thought'],
  [/what have you heard/i,'you\'ve heard'],[/what went through your head/i,'you were thinking'],[/what would you need to hear/i,'you need to hear'],[/when did you first realize/i,'you realized it']];
function questionText(id){ for(const k in STORY_DATA.questions){ const q=STORY_DATA.questions[k].find(x=>x.id===id); if(q) return q.q; } return ''; }
function lowerFirst(t, names){ const w=t.split(/[\s,']/)[0]; return (names.includes(w) || w==='I' || /^I'/.test(w)) ? t : t.charAt(0).toLowerCase()+t.slice(1); }
function reflectLine(S){
  const A=S.lastAns, opener=REFL_OPEN[(S.reflN-1)%REFL_OPEN.length];
  const authored = A && S.s.answers[A.q.id].reflect && S.s.answers[A.q.id].reflect[A.lv];
  if(authored && authored[A.i]) return {kind:'words', fits:true, text:authored[A.i], body:authored[A.i].replace(/^(so what i'm hearing is( that)?|it sounds like|let me make sure i've got this:|so for you,)\s*/i,'').replace(/[.?!]\s*(did i get that right|is that right)\?$/i,'').replace(/[.?!]+$/,'')};
  const names = Object.values(SP).map(p=>p.first);
  const raw = A ? A.text.replace(/["“”*]/g,'').replace(/^\.\.\.\s*|…/g,'').trim() : '';
  const sentences = raw.split(/(?<=[.!?])\s+/).map(x=>x.replace(/^\.\.\.\s*/,'').trim()).filter(x=>x && !FILLER.test(x));
  const clean = x => x.replace(/^(honestly|i mean|okay|ok|actually|yeah|no|so|well|um|and|but|just|like)[,.]?\s+/i,'').replace(/[.!]+$/,'').replace(/,\s*(I guess|honestly|probably|I think|or whatever|I don't know)$/i,'').trim();
  const statements = sentences.filter(x=>!/\?$/.test(x) && !/\byou\b|\byour\b/i.test(x)).map(clean).filter(Boolean);
  const full = statements.filter(x=>x.split(/\s+/).length>=3 && (SUBJECT_START.test(x) || names.includes(x.split(/[\s,']/)[0])));
  const lowL = A && A.lv==='L';
  if(full.length && full.join(' ').split(/\s+/).length >= (lowL?6:3)){
    let pick=[full[0]]; if(full[1] && full[1].split(/\s+/).length>=3 && (full[0]+' '+full[1]).split(/\s+/).length<=24) pick.push(full[1]);
    let body = pick.map(x=>lowerFirst(swapPerson(x.replace(/^that\s+/i,'')), names)).join(', and ');
    let op = opener;
    const fr = /^(that|when)\b/i.test(full[0]) && QFRAME.find(([re])=>re.test(questionText(A.q.id)));
    if(fr){ body = `${fr[1]} ${/^when\b/i.test(full[0])?'':''}${body}`; op = opener==='So what I\'m hearing is' ? 'It sounds like' : opener; }
    if(!fr && /^(because|when|if|before|after|since)\b/i.test(body)) op = 'Let me make sure I\'ve got this:';
    const sep = /:$/.test(op) || op==='So for you,' ? ' ' : op.startsWith('So what') ? ' that ' : ' ';
    return {kind:'words', fits:true, text:`${op}${sep}${body}. Did I get that right?`, body};
  }
  const qs = sentences.filter(x=>/\?$/.test(x));
  if(qs.length && !lowL){
    const q = qs[0];
    if(/\byou\b|\byour\b/i.test(q)) return {kind:'feeling', fits:true, text:'Sounds like you want to know where you stand before you say more. That\'s fair.', body:'you want to know where you stand'};
    const qq=lowerFirst(swapPerson(q), names); return {kind:'feeling', fits:true, text:`Sounds like that's what's on your mind: ${qq}`, body:`you're wondering, ${qq.replace(/\?$/,'')}`};
  }
  if(statements.length && !lowL && statements[0].split(/\s+/).length>=2) return {kind:'words', fits:true, text:`I heard you say, "${statements[0]}." Is that right?`, body:`you said, "${statements[0]}"`};
  return {kind:'feeling', text: lowL ? 'Sounds like you\'re pretty done with all of this right now. That\'s okay.' : 'Sounds like you don\'t want to get into that right now. That\'s okay.',
    body: lowL ? 'you\'re pretty done with all of this right now' : 'there are parts you don\'t want to get into yet'};
}
