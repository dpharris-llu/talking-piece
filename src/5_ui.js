
/* ---------- 9. UI ---------- */
let HANDLERS=[];
function btn(label, fn, cls, dis, extra){ const i=HANDLERS.push(fn)-1; return `<button data-h="${i}" class="${cls||''}" ${dis?'disabled':''} ${extra||''}>${label}</button>`; }
document.addEventListener('click', e=>{
  const b=e.target.closest('[data-h]'); if(!b || b.disabled) return;
  const fn=HANDLERS[+b.dataset.h]; if(fn){ e.preventDefault(); fn(e); }
});
function toast(t){ const d=document.createElement('div'); d.className='toast'; d.textContent=t; document.body.appendChild(d); setTimeout(()=>d.remove(),2200); }
const PIECE_SVG = `<svg class="piece" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="20" rx="3" fill="var(--accent)"/><circle cx="12" cy="7" r="1.6" fill="var(--paper)"/></svg>`;
const HERO_SVG = `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--accent2)" stroke-width="3" stroke-dasharray="4 7"/>
 ${Array.from({length:10},(_,i)=>{const a=i/10*Math.PI*2; return `<circle cx="${60+44*Math.cos(a)}" cy="${60+44*Math.sin(a)}" r="6" fill="var(--chip)" stroke="var(--muted)"/>`;}).join('')}
 <rect x="54" y="30" width="12" height="60" rx="6" fill="var(--accent)"/><circle cx="60" cy="42" r="3" fill="var(--paper)"/><path d="M54 70h12" stroke="var(--paper)" stroke-width="2"/></svg>`;

function render(){
  HANDLERS=[];
  const app=$('#app');
  let h='';
  if(UI.story){ if(UI.scene){ try{ h=sceneView(UI.scene); }catch(err){ console.error(err); h=`<div class="wrap"><div class="card"><h2>Something went wrong</h2><p class="small muted">${esc(err.message)}</p>${btn('Back to the story',()=>{UI.scene=null;render();},'primary')}</div></div>`; } } else h=storyView(); }
  else if(!G){ h=titleScreen(); }
  else if(UI.scene){ try{ h=sceneView(UI.scene); }catch(err){ console.error(err); h=`<div class="wrap"><div class="card"><h2>Something went wrong</h2><p class="small muted">${esc(err.message)}</p>${btn('Back to the week',()=>{UI.scene=null;render();},'primary')}</div></div>`; } }
  else {
    h = topbar() + `<div class="wrap">` + ({week:weekTab, people:peopleTab, tree:treeTab, chron:chronTab, menu:menuTab}[UI.tab]||weekTab)() + `</div>` + tabsBar();
  }
  if(UI.modal) h += modalView(UI.modal);
  app.innerHTML=h;
  if(UI.scene){ const t=$('.transcript'); if(t) t.scrollTop=t.scrollHeight; }
  if(UI.scrollTop){ window.scrollTo(0,0); UI.scrollTop=false; }
}
function go(tab){ UI.tab=tab; UI.view=null; UI.scrollTop=true; render(); }

function titleScreen(){
  const auto=localStorage.getItem('tp_auto'); let meta='';
  if(auto){ try{ const g=JSON.parse(auto); meta=`${esc(g.school)} · Year ${g.year}, Week ${g.week}`; }catch(e){} }
  UI.newDiff = UI.newDiff || 'standard';
  const ring=Array.from({length:8},(_,i)=>{const a=i/8*Math.PI*2-Math.PI/2; return `<div class="ringseat" style="left:${50+42*Math.cos(a)}%;top:${50+42*Math.sin(a)}%">${avatar('demo'+i+'x',46,i%3?'good':'neutral')}</div>`;}).join('');
  return `<div class="wrap"><div class="title-hero"><div class="ring">${ring}<div class="orbit"><div class="orbiter">${FEATHER}</div></div><div class="fire">🔥</div></div><div class="logo-pill" style="margin-top:18px"><img class="logo" src="${LOGO_URI}" alt="Amplify RJ, Restorative Justice" width="200"></div><div class="presents">presents</div><h1 class="title" style="margin-top:4px">The Talking Piece</h1>
  <p class="muted">A year as a restorative practices facilitator at a middle school.<br>Build Trust. Repair Harm. Keep the circle going.</p></div>
  ${auto?`<div class="card"><h3>Continue</h3><p class="muted small">${meta}</p>${btn('Continue',()=>{ loadFrom('tp_auto'); },'primary')}</div>`:''}
  <div class="card"><h3>New school year</h3>
   <label class="small muted">School name (leave blank for a random one)</label>
   <input type="text" id="schoolName" maxlength="40" placeholder="e.g. Cedar Middle School" autocomplete="off">
   <p class="small muted" style="margin-top:12px">Difficulty</p>
   <div class="seg">${btn('Standard: 10 hours/week',()=>{UI.newDiff='standard';keepName();render();},UI.newDiff==='standard'?'on':'')}${btn('Gentle: 12 hours/week, more hints',()=>{UI.newDiff='easy';keepName();render();},UI.newDiff==='easy'?'on':'')}</div>
   <p></p>${btn('Begin the year',()=>{ const n=($('#schoolName')||{}).value||''; newGame({diff:UI.newDiff, school:n}); UI.tab='week'; UI.modal={kind:'intro'}; autosave(); render(); },'primary')}
  </div>
  <div class="card"><h3>Story mode <span class="chip">preview</span></h3><p class="small muted">${esc(STORY_DATA.scenario.title)}: one incident, hand-written students. Practice pre-conferences where every answer depends on how much they trust you.</p>${btn('Play the story',()=>startStoryMode(),'primary')}</div>
  <div class="card row">${btn('Load or import a save',()=>{ UI.modal={kind:'load'}; render(); })}${btn('Field guide',()=>{ UI.modal={kind:'guide'}; render(); })}</div>
  <p class="tiny muted" style="text-align:center">Grounded in restorative justice practice. The framework is from Amplify RJ, with circle practice that has Indigenous roots, and work by Zehr, IIRP, and Pranis. For learning and reflection, not clinical or legal guidance.</p></div>`;
}
let _keptName='';
function keepName(){ const i=$('#schoolName'); if(i) _keptName=i.value; setTimeout(()=>{ const j=$('#schoolName'); if(j) j.value=_keptName; },0); }

function hoursDots(){ let s=''; const max=Math.max(G.hoursMax,Math.ceil(G.hours)); for(let i=0;i<max;i++) s+=`<i class="${i<Math.floor(G.hours)?'':'used'}"></i>`; return s; }
function topbar(){
  const sc=scores();
  return `<div class="topbar season-${seasonOf(G.week)}"><div class="inner"><img class="brandlogo" src="${LOGO_URI}" alt="Amplify RJ"><span class="brand">${esc(G.school)}</span>
   <span class="chip">${monthOf(G.week)} · Week ${G.week}/36</span>
   <span class="hours" title="hours left">${hoursDots()}</span><span class="small"><b>${G.hours}</b> h left</span>
   <span class="chip ${G.energy<30?'bad':G.energy<55?'warn':'good'}">Energy ${Math.round(G.energy)}</span>
   <span class="chip">Well-being <b>${sc.well}</b></span></div></div>`;
}
function tabsBar(){
  const t=(k,icon,l)=>btn(`<b>${icon}</b>${l}`,()=>go(k),UI.tab===k?'on':'');
  return `<nav class="tabs">${t('week','◎','This week')}${t('people','☺','People')}${t('tree','❦','The tree')}${t('chron','✎','Chronicle')}${t('menu','☰','Menu')}</nav>`;
}

/* ----- WEEK TAB ----- */
function openCases(){ return G.cases.filter(c=>c.status==='new'||c.status==='prog'); }
function weekTab(){
  if(G.over==='shutdown') return `<div class="card hint"><h2>The program has been shut down</h2><p>Discipline is back in the AP's office. You can explore the people, the tree, and the chronicle, then start again.</p><div class="row">${btn('Review',()=>{UI.modal={kind:'review'};render();},'primary')}${btn('New school',()=>{ G=null; UI={tab:'week'}; render(); })}</div></div>`;
  if(UI.view && UI.view.case) return caseView(caseById(UI.view.case));
  let h='';
  const sc=scores(), d=deltas()||{};
  h+=`<div class="hero season-${seasonOf(G.week)}"><div class="row"><div class="grow"><div class="eyebrow">${({fall:'🍂',winter:'❄️',spring:'🌱'})[seasonOf(G.week)]} Year ${G.year} · ${monthOf(G.week)}</div><div class="bigweek">Week ${G.week}</div>
     <div class="small">${G.hours} hours · energy ${Math.round(G.energy)}</div><div class="tokens">${Array.from({length:Math.max(G.hoursMax,Math.ceil(G.hours))},(_,i)=>`<span class="tok ${i<Math.floor(G.hours)?'':'spent'}">${FEATHER}</span>`).join('')}</div>
     <div class="energy"><span style="width:${G.energy}%"></span></div></div>
     ${btn(`<div class="minitree">${treeSVG(sc)}</div><div class="tiny" style="text-align:center">Well-being <b>${sc.well}</b> ${deltaTag(d.well)}</div>`,()=>go('tree'),'ghost treebtn')}</div>
     ${yearStrip()}
     <div class="fruitrow">${['repair','acc','rel','climate','buyin'].map(k=>`<span class="fruit"><b>${sc[k]}</b>${deltaTag(d[k])}<br><span class="tiny">${SCORE_INFO[k][0]}</span></span>`).join('')}</div></div>`;
  if(G.weekEvent) h+=`<div class="card hint event"><span class="evicon">📣</span> ${esc(G.weekEvent)}</div>`;
  const oc=openCases();
  h+=`<h2 class="sect">📥 Referrals <span class="muted small">(${oc.length})</span></h2>`;
  if(!oc.length) h+=`<p class="muted">No open referrals. Use your time for proactive practices.</p>`;
  for(const c of oc){
    const pr=prepOf(c); const pre=['H','R'].map(w=>pr[w].sessions?`<span class="chip good">Pre: ${esc(nm(c[w]))} ✓${pr[w].sessions>1?'×'+pr[w].sessions:''}</span>`:'').join('') + (pr.H.choice?`<span class="chip">${esc(nm(c.H))}: ${esc(CHOICE_TEXT[pr.H.choice].split(',')[0])}</span>`:'');
    const warn=(c.notes||[]).some(n=>n.startsWith('⚠'))?'<span class="chip bad">⚠ safety concern</span>':'';
    const L=CASE_LOOK[c.type];
    h+=btn(`<div class="slipband" style="background:${L.col}"><span class="slipicon">${L.icon}</span><b>${CASES[c.type].label}</b>${c.prev?' <span class="chip">repeat</span>':''}
       <span class="stamp ${c.status!=='new'&&apDue(c)?'urgent':''}">${c.status==='new'?'NEW':apDue(c)?'AP FRIDAY':'IN PROGRESS'}</span></div>
      <div class="slipbody"><div class="pair">${avatar(c.R,52,'tense')}<div class="arrow">→</div>${avatar(c.H,52,isStaff(c.H)?'neutral':'down')}
        <div class="pairnames"><b>${esc(nm(c.R))}</b> <span class="muted tiny">responsible</span><br><b>${esc(nm(c.H))}</b> <span class="muted tiny">harmed</span></div></div>
      <p>${esc(caseText(c))}</p>
      <div>${pre}${warn}<span class="chip">Referred by ${esc(nm(c.ref))}</span></div><div class="open">Open case →</div></div>`,
      ()=>{ UI.view={case:c.id}; UI.scrollTop=true; render(); },'slip '+(c.status==='prog'?'prog':''));
  }
  const done=G.cases.filter(c=>c.y===G.year&&c.w<=G.week&&(c.status==='done'||c.status==='referred')&&c.doneW===undefined);
  // follow-ups
  const ags=G.agreements.filter(a=>a.status==='active');
  if(ags.length){
    h+=`<h2 class="sect">🤝 Agreements to follow up</h2><p class="small muted">Checking in (0.5 h) makes agreements more likely to hold.</p>`;
    for(const a of ags){ const nx=a.checks[0];
      h+=`<div class="card"><div class="row"><div class="pair small">${avatar(a.R,40,'neutral')}${avatar(a.H,40,'neutral')}</div><div class="grow"><b>${esc(nm(a.R))} &amp; ${esc(nm(a.H))}</b> <span class="muted small">· ${CASES[a.type].label} · made week ${a.made.w}</span><br>
       <span class="small">${a.items.map(esc).join(' · ')}</span><br><span class="tiny muted">Next check: week ${nx?nx.w:'-'}${a.fu?' · you checked in this week ✓':''}</span></div>
       ${btn('Check in · 0.5 h',()=>followUp(a.id),'small',a.fu>0||!canSpend(0.5))}</div></div>`; }
  }
  h+=`<h2 class="sect">🌳 Proactive practices</h2><p class="small muted">The trunk of the tree. These build community before harm happens.</p><div class="people">`;
  for(const k in PRACTICES){ const p=PRACTICES[k];
    h+=btn(`<span class="picon">${PRACTICE_ICON[k]}</span><b>${p.label}</b> <span class="chip">${p.cost} h</span><br><span class="small muted">${p.desc}</span>`, ()=>{
      if(p.who==='class'||p.who==='teacher'){ UI.modal={kind:'pickTarget', key:k}; render(); } else startPractice(k);
    }, 'person', !canSpend(p.cost)); }
  h+=`</div><p></p>`;
  h+=`<div class="card"><div class="row"><div class="grow small">${oc.filter(c=>c.status==='new').length?`<b>${oc.filter(c=>c.status==='new').length}</b> untouched referral(s) will go to ${esc(nm(ap().id))}, the assistant principal, at the end of the week.`:'Ready when you are.'}</div>
    ${btn('End week →',()=>{ doEndWeek(); },'primary')}</div></div>`;
  return h;
}
function doEndWeek(){
  const s=endWeek(); UI.view=null; UI.modal={kind:'weekend', s}; autosave(); UI.scrollTop=true; render();
}
function caseView(c){
  if(!c){ UI.view=null; return weekTab(); }
  const T=CASES[c.type], R=nm(c.R), H=nm(c.H);
  let h=btn('← Back to the week',()=>{UI.view=null;render();},'ghost small');
  h+=`<div class="card casecard" style="border-left-color:${CASE_LOOK[c.type].col}"><h2>${CASE_LOOK[c.type].icon} ${T.label}</h2><div class="pair">${avatar(c.R,64,'tense')}<div class="arrow">→</div>${avatar(c.H,64,isStaff(c.H)?'neutral':'down')}</div><p>${esc(caseText(c))}</p>
   <div class="row">${btn(`<b>${esc(full(c.R))}</b><br><span class="small muted">responsible</span>`,()=>{UI.modal={kind:'person',id:c.R};render();},'small')}
   ${btn(`<b>${esc(full(c.H))}</b><br><span class="small muted">harmed</span>`,()=>{UI.modal={kind:'person',id:c.H};render();},'small')}</div>
   <p class="small muted">Referred by ${esc(full(c.ref))}. If nothing is done, the AP will likely ${T.ap>=0.6?'suspend':T.ap>=0.3?'suspend or give detention':'give detention'}.</p>`;
  if(c.prev){ const pc=caseById(c.prev); h+=`<p class="small warn">This has happened before${pc?` (week ${pc.w}, ${CASES[pc.type].label.toLowerCase()}${pc.outcome&&pc.outcome.apResult?', handled by the AP':''})`:''}.</p>`; }
  h+=`</div>`;
  if(c.notes&&c.notes.length) h+=`<div class="card"><h3>Case notes</h3><ul class="list">${c.notes.map(n=>`<li class="${n.startsWith('⚠')?'bad':''}">${esc(n)}</li>`).join('')}</ul></div>`;
  h+=prepPanel(c);
  h+=`<div class="card"><h3>2 · Choose a process</h3>`;
  const pr=prepOf(c);
  if(G.diff==='easy' && !pr.H.sessions && !pr.R.sessions) h+=`<p class="small warn">Hint: you haven't met with anyone separately yet.</p>`;
  if(pr.H.choice) h+=`<p class="small"><b>${esc(H)} chose:</b> ${esc(CHOICE_TEXT[pr.H.choice])}.</p>`;
  const procs=['conv','shuttle','conf','formal']; if(T.circleOK) procs.push('circle'); if(T.subjective) procs.unshift('teacher'); procs.push('refer');
  for(const k of procs){ const p=PROCS[k];
    let lbl=p.label; if(k==='conv') lbl+=` with ${R}`; if(k==='teacher') lbl=`Conversation with ${nm(c.H)}`;
    const f2f=['conf','formal','circle'].includes(k), warnTxt = f2f && (pr.H.choice==='letter'||pr.H.choice==='none') ? `<br><span class="small warn">⚠ ${esc(H)} chose not to meet face to face.</span>` : '';
    h+=btn(`<span class="picon">${PROC_ICON[k]}</span><b>${esc(lbl)}</b> <span class="chip">${p.cost} h</span><br><span class="small muted">${p.desc}</span>${warnTxt}`,()=>{
      if(k==='refer') startRefer(c.id); else if(k==='shuttle') startShuttle(c.id); else if(k==='teacher') startTeacherTalk(c.id); else startMeeting(c.id,k);
    },'choice', !canSpend(p.cost));
  }
  h+=btn(`<b>Send to the assistant principal now</b> <span class="chip">0 h</span><br><span class="small muted">Traditional discipline. Frees up your time, but the harm usually goes unaddressed.</span>`,()=>{
    c.status='ap'; const r=suspendOrNot(c); log('Sent to the AP: '+r); UI.view=null; autosave(); toast('Sent to the AP'); render(); },'choice');
  h+=`</div>`;
  return h;
}

function preMeters(S){
  const m=(lbl,v,cls)=>`<div class="mt"><span class="tiny">${lbl}</span><span class="meter ${cls||''}"><span style="width:${Math.round(clamp(v))}%"></span></span></div>`;
  return `<div class="meters">${m(`⏱ ${Math.min(60,S.min)} of 60 min`, S.min/60*100,'time')}${S.fam?'':m('🤝 Trust in you',S.trust)}${m('🔋 Patience',S.pat,'pat')}</div>`;
}
function prepPanel(c){
  const pr=prepOf(c), H=nm(c.H), R=nm(c.R);
  let h=`<div class="card"><h3>1 · Preparation</h3><p class="small muted">Meet each person on their own, as many times as it takes. Hear their story, find out what they need, get them ready, and let them choose what happens next. A session ends when you close it, when they've had enough, or when the bell rings.</p>`;
  for(const w of ['H','R']){ const id=c[w], sd=pr[w]; const thisWeek = sd.lastY===G.year && sd.lastW===G.week;
    const ck=(ok,t)=>`<li class="${ok?'ok':''}">${ok?'✓':'○'} ${esc(t)}</li>`;
    let list = ck(sd.story,'Heard their story');
    if(w==='H'){ list += ck(sd.needs.length>0, 'Needs: '+(sd.needs.length?needsLabel(c,sd.needs):'not found yet'));
      list += ck(sd.permission===true, 'Permission to share: '+(sd.permission===true?'yes':sd.permission===false?'no':'not asked'));
      list += ck(!!sd.choice, 'Their choice: '+(sd.choice?CHOICE_TEXT[sd.choice]:'not asked yet')); }
    else { list += ck(sd.ack>=2, 'Owns what happened: '+['not yet','a little','mostly','fully'][sd.ack]);
      list += ck(sd.willing===true, 'Willing to meet: '+(sd.willing==null?'not asked':sd.willing?'yes':'not yet'));
      if(sd.message) list += ck(true, `Has a message for ${H}`); }
    if(!isStaff(id)) list += ck(!!sd.supporter, 'Supporter: '+(sd.supporter?nm(sd.supporter):'not asked'));
    list += ck(sd.prepared,'Knows the questions') + ck(sd.breakPlan,'Break signal agreed');
    const tr = sd.trust==null ? null : sd.trust;
    h+=`<div class="prepbox"><div class="row">${avatar(id,46,tr==null?'neutral':tr>=55?'good':tr>=35?'neutral':'tense')}<div class="grow"><b>${esc(nm(id))}</b> <span class="muted small">${w==='R'?'responsible':'harmed'} · ${sd.sessions} session${sd.sessions===1?'':'s'}</span>
      ${tr==null?'':`<div class="mt"><span class="tiny">Trust in you</span><span class="meter"><span style="width:${tr}%"></span></span></div>`}</div></div>
      ${sd.sessions?`<ul class="checks">${list}</ul>`:''}
      ${thisWeek ? `<p class="tiny muted">You met this week. Give it a few days before the next session.</p>` :
        btn(`${sd.sessions?'Another session':'Pre-conference'} with ${esc(nm(id))} · 1 h`,()=>startPre(c.id,w),'', !canSpend(1))}</div>`;
  }
  if(pr.R.story && pr.H.story) h+=`<div class="prepbox stories"><b>Two stories</b><p class="small">${esc(R)}: “${esc(STORY[c.type].R)}”<br>${esc(H)}: “${esc(STORY[c.type].H)}”</p><p class="tiny muted">${esc(PRINCIPLES.truths)}</p></div>`;
  const warns=[]; if(pr.H.promise) warns.push(`You promised ${H} an apology.`); if(pr.R.promise) warns.push(`You promised ${R} this wouldn't go on their record.`);
  if(pr.side) warns.push(`You took ${nm(c[pr.side])}'s side.`); if(pr.breach) warns.push(`You shared ${H}'s words without permission.`);
  if(warns.length) h+=`<p class="small warn">⚠ ${warns.map(esc).join(' ')}</p>`;
  const fams=[c.R,c.H].filter(id=>!isStaff(id));
  if(fams.length){ h+=`<p class="small muted" style="margin-bottom:4px">Before a formal conference, prepare the families too:</p><div class="row">`;
    for(const id of fams){ const f=P(id).fam;
      h+= pr.fam[id] ? `<span class="chip good">✓ Talked with ${esc(f.name)}</span>` : btn(`Family pre-conference: ${esc(f.name)} (${esc(nm(id))}'s ${esc(f.rel)}) · 0.5 h`,()=>startFamPre(c.id,id),'small',!canSpend(0.5)); }
    h+=`</div>`; }
  return h+`</div>`;
}

/* ----- SCENE ----- */
function transcriptHTML(S){
  let h=`<div class="transcript">`;
  const seen=S._seen||0;
  S.lines.forEach((l,i)=>{
    const nw = i>=seen ? ' new' : ''; const dl = i>=seen ? ` style="animation-delay:${Math.min(4,i-seen)*0.18}s"` : '';
    if(l.cls==='narr'||l.cls==='sys') h+=`<div class="line ${l.cls}${nw}"${dl}>${esc(l.text)}</div>`;
    else if(l.who==='you') h+=`<div class="msg you${nw}"${dl}><div class="bubble">${esc(l.text)}</div>${avatar('you',34,'good')}</div>`;
    else { const part=(S.parts||[]).find(p=>p.id===l.who);
      h+=`<div class="msg${nw}"${dl}>${avatar(l.who,34,moodOf(part))}<div class="bubble"><b>${esc(nm(l.who))}</b><br>${esc(l.text)}</div></div>`; }
  });
  S._seen=S.lines.length;
  return h+`</div>`;
}
function choiceBtn(S, c, after){
  return btn(`<span class="cicon">${choiceIcon(c)}</span><span>${esc(c.label)}${tagFor(c.tag)}</span>`, ()=>{ c.act(); if(after) after(); if(UI.scene===S) render(); }, 'choice ichoice '+(c.cls||'')+(c.pinned?' pinned':''), c.disabled);
}
function sceneView(S){
  if(S.story) return storySceneView(S);
  let h=`<div class="wrap"><div class="row"><div class="grow"><h2 style="margin:0">${esc(S.title)}</h2><div class="small muted">${esc(S.sub||'')}</div></div>
    <span class="chip">${G.hours} h left</span></div>`;
  h+=stageSVG(S);
  if(S.kind==='pre') h+=preMeters(S);
  h+=transcriptHTML(S)+`<div class="choices">`;
  for(const c of S.choices()) h+=choiceBtn(S,c);
  h+=`</div></div>`;
  return h;
}
function storySceneView(S){
  const all=S.choices(), side=all.filter(c=>c.zone==='side'), act=all.filter(c=>c.zone!=='side');
  let h=`<div class="wrap wide"><div class="row"><div class="grow"><h2 style="margin:0">${esc(S.title)}</h2><div class="small muted">${esc(S.sub||'')}</div></div></div>
    <div class="storylayout ${side.length?'':'noside'}"><div class="convo">${stageSVG(S)}${preMeters(S)}${transcriptHTML(S)}
    <div class="actionbar">${act.map(c=>choiceBtn(S,c)).join('')}</div></div>`;
  if(side.length){
    const pinned=side.filter(c=>c.pinned), qs=side.filter(c=>!c.pinned);
    h+=`<aside class="qpanel ${UI.drawer?'open':''}">${btn(`<span>${UI.drawer?'▾':'▴'} Questions <span class="chip">${qs.length}</span></span>`,()=>{ UI.drawer=!UI.drawer; render(); },'drawerhandle')}
      <div class="qlist">${S.last&&pinned.length?`<div class="tiny muted pinhead">After "${esc(S.last.q)}"</div>`:''}${pinned.map(c=>choiceBtn(S,c,()=>{UI.drawer=false;})).join('')}
      <h3 class="qhead">${S.opened?'Questions':'Open the conversation'}</h3>${qs.map(c=>choiceBtn(S,c,()=>{UI.drawer=false;})).join('')}</div></aside>`;
  }
  return h+`</div></div>`;
}
function showDebrief(S, title){ UI.scene=null; UI.view=UI.view; UI.modal={kind:'debrief', S, title}; autosave(); render(); }

/* ----- PEOPLE TAB ----- */
function peopleTab(){
  UI.pview=UI.pview||'students';
  let h=`<h2>People</h2><div class="seg">${['students','staff','web'].map(k=>btn({students:'Students',staff:'Staff',web:'Relationship web'}[k],()=>{UI.pview=k;render();},UI.pview===k?'on':'')).join('')}</div><p></p>`;
  if(UI.pview==='students'){
    for(const g of [6,7,8]){
      h+=`<h3>Grade ${g}</h3><div class="people">`;
      for(const s of students().filter(s=>s.grade===g).sort((a,b)=>a.first.localeCompare(b.first))){
        const k=Object.keys(s.known).length;
        h+=btn(`<div class="row" style="flex-wrap:nowrap">${avatar(s.id,46,s.belong<35?'down':s.belong>65?'good':'neutral')}<div class="grow"><b>${esc(s.first)} ${esc(s.last)}</b></div></div><span class="tiny muted">Belonging</span><div class="meter"><span style="width:${s.belong}%;background:${s.belong<35?'var(--bad)':s.belong<55?'var(--warn)':'var(--good)'}"></span></div>
          <span class="tiny muted">${k?k+' trait'+(k>1?'s':'')+' known':'Not known yet'}${s.susp?` · suspended ×${s.susp}`:''}</span>`,()=>{UI.modal={kind:'person',id:s.id};render();},'person');
      }
      h+=`</div>`;
    }
  } else if(UI.pview==='staff'){
    h+=`<div class="people">`;
    for(const t of staff()){
      h+=btn(`<div class="row" style="flex-wrap:nowrap">${avatar(t.id,46,t.buyin>60?'good':t.buyin<30?'tense':'neutral')}<b class="grow">${esc(t.title+' '+t.first+' '+t.last)}</b></div><span class="small muted">${roleLabel(t)}</span><div class="meter"><span style="width:${t.buyin}%"></span></div><span class="tiny muted">Buy-in ${Math.round(t.buyin)}${Object.keys(t.trained).filter(k=>PRACTICES[k]).map(k=>' · '+PRACTICES[k].label).join('')}</span>`,()=>{UI.modal={kind:'person',id:t.id};render();},'person');
    }
    h+=`</div>`;
  } else h+=webView();
  return h;
}
function roleLabel(t){ return {principal:'Principal',ap:'Assistant principal (discipline)',counselor:'Counselor',custodian:'Custodian',teacher:`${t.subject} · grade ${t.hr} homeroom`}[t.role]; }
function webView(){
  const ss=students(); const N=ss.length, cx=280, cy=280, R=240; const pos={};
  ss.sort((a,b)=>a.grade-b.grade||a.hr.localeCompare(b.hr)).forEach((s,i)=>{ const a=i/N*Math.PI*2-Math.PI/2; pos[s.id]=[cx+R*Math.cos(a), cy+R*Math.sin(a)]; });
  let lines='';
  for(const k in G.rel){ const [a,b]=k.split('|'); if(!pos[a]||!pos[b]) continue; const v=G.rel[k];
    if(v>=35) lines+=`<line x1="${pos[a][0]}" y1="${pos[a][1]}" x2="${pos[b][0]}" y2="${pos[b][1]}" stroke="var(--good)" stroke-opacity="${Math.min(.9,v/100)}" stroke-width="${1+v/40}"/>`;
    else if(v<=-25) lines+=`<line x1="${pos[a][0]}" y1="${pos[a][1]}" x2="${pos[b][0]}" y2="${pos[b][1]}" stroke="var(--bad)" stroke-opacity="${Math.min(.9,-v/90)}" stroke-width="${1+(-v)/40}" stroke-dasharray="5 4"/>`; }
  let dots='';
  for(const s of ss){ const [x,y]=pos[s.id]; const i=HANDLERS.push(()=>{UI.modal={kind:'person',id:s.id};render();})-1;
    dots+=`<g data-h="${i}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="13" fill="${s.belong<35?'var(--bad)':s.belong<55?'var(--warn)':'var(--accent2)'}" stroke="var(--paper)" stroke-width="2"/>
     <text x="${x}" y="${y+4}" font-size="10" text-anchor="middle" fill="#fff" font-weight="700">${esc(s.first.slice(0,2))}</text></g>`; }
  return `<p class="small muted">Green lines are friendships, red dashed lines are conflicts. Dot color is belonging. Tap a student.</p>
   <svg class="web" viewBox="0 0 560 560">${lines}${dots}</svg>`;
}
function personModal(id){
  const p=P(id); if(!p) return '';
  let h=`<div class="row">${avatar(id,88,p.kind==='student'?(p.belong<35?'down':p.belong>65?'good':'neutral'):(p.buyin>60?'good':p.buyin<30?'tense':'neutral'))}<h2 class="grow">${esc(full(id))}</h2></div>`;
  if(p.kind==='student'){
    h+=`<p class="muted">Grade ${p.grade} · ${esc(hrName(p.hr))}<br>Family: ${esc(p.fam.name)} (${esc(p.fam.rel)}), seems ${esc(p.fam.stance)}</p>
     <p class="small">Belonging</p><div class="meter"><span style="width:${p.belong}%"></span></div>`;
  } else {
    h+=`<p class="muted">${roleLabel(p)}</p><p class="small">Buy-in</p><div class="meter"><span style="width:${p.buyin}%"></span></div>`;
    const tr=Object.keys(p.trained).filter(k=>PRACTICES[k]); if(tr.length) h+=`<p class="small">Trained: ${tr.map(k=>PRACTICES[k].label).join(', ')}</p>`;
  }
  const known=Object.keys(p.known);
  h+=`<h3>What you've learned</h3>`;
  if(!known.length) h+=`<p class="muted small">Nothing yet. Pre-conferences, conversations, and circles help you get to know people.</p>`;
  else h+=`<ul class="list">${known.map(k=>`<li><b>${TRAITS[k].label}: ${lvl(p.traits[k])}.</b> <span class="small muted">${TRAITS[k].hint}</span></li>`).join('')}</ul>`;
  if(p.kind==='student'){
    const ties=G.sIds.filter(o=>o!==id).map(o=>[o,rel(id,o)]).filter(x=>Math.abs(x[1])>=30).sort((a,b)=>b[1]-a[1]);
    const fr=ties.filter(x=>x[1]>0).slice(0,5), en=ties.filter(x=>x[1]<0);
    h+=`<h3>Relationships</h3><p class="small">${fr.length?'Close to: '+fr.map(x=>esc(nm(x[0]))).join(', '):'No close friends yet.'}</p>`;
    if(en.length) h+=`<p class="small bad">Conflict with: ${en.map(x=>esc(nm(x[0]))).join(', ')}</p>`;
  }
  const cs=G.cases.filter(c=>c.R===id||c.H===id);
  if(cs.length){ h+=`<h3>History</h3><ul class="list small">${cs.map(c=>`<li>Week ${c.w}: ${CASES[c.type].label} (${c.R===id?'responsible':'harmed'}): ${c.status==='ap'?(c.outcome&&c.outcome.apResult)||'AP':c.status==='done'?'restorative process, repair '+(c.outcome?c.outcome.repair:'?'):c.status==='referred'?'referred out':'open'}</li>`).join('')}</ul>`; }
  return h;
}

/* ----- TREE TAB ----- */
function hashR(n){ let x=Math.sin(n*9301+49297)*233280; return x-Math.floor(x); }
function treeSVG(sc){
  const trunkW=14+Math.min(26,G.practiceCount*1.4), nb=Math.min(9,2+Math.floor(G.processCount/2));
  const leaves=Math.round((sc.rel+sc.climate)/200*60), fruit=Math.round((sc.repair+sc.acc)/200*18*Math.min(1,(G.processCount+1)/6));
  const rootN=3+Math.round(sc.equity/20)+Math.min(4,G.st.trainings);
  let s=`<svg viewBox="0 0 400 360" style="width:100%;max-width:520px;display:block;margin:0 auto">`;
  s+=`<rect x="0" y="0" width="400" height="360" fill="#dbfffc"/><ellipse cx="200" cy="234" rx="150" ry="8" fill="#16562d"/>`;
  for(let i=0;i<rootN;i++){ const dx=(i-(rootN-1)/2)*(150/Math.max(1,rootN-1)), ex=Math.max(15,Math.min(385,200+dx*1.6+(hashR(i)-.5)*24)), ey=290+hashR(i+7)*60;
    s+=`<path d="M200 232 C ${200+dx*.5} 260, ${ex-dx*.3} ${ey-30}, ${ex} ${ey}" stroke="#64421f" stroke-width="${3+hashR(i+3)*3}" fill="none" stroke-linecap="round"/>`; }
  s+=`<path d="M${200-trunkW/2} 232 C ${200-trunkW/2+3} 190, ${200-trunkW/2.5} 150, ${200-trunkW/3} 120 L ${200+trunkW/3} 120 C ${200+trunkW/2.5} 150, ${200+trunkW/2-3} 190, ${200+trunkW/2} 232 Z" fill="#64421f"/>`;
  const tips=[];
  for(let i=0;i<nb;i++){ const a=-Math.PI/2+(i-(nb-1)/2)*(1.9/Math.max(1,nb-1)), L=70+hashR(i+11)*40;
    const sx=200, sy=125+hashR(i+5)*25, ex=sx+Math.cos(a)*L*1.3, ey=sy+Math.sin(a)*L; tips.push([ex,ey]);
    s+=`<path d="M${sx} ${sy} Q ${(sx+ex)/2} ${sy-10}, ${ex} ${ey}" stroke="#64421f" stroke-width="${Math.max(3,trunkW/4)}" fill="none" stroke-linecap="round"/>`; }
  for(let i=0;i<leaves;i++){ const t=tips[i%tips.length]; const x=t[0]+(hashR(i+20)-.5)*70, y=t[1]+(hashR(i+40)-.5)*55;
    s+=`<circle cx="${x}" cy="${y}" r="${7+hashR(i)*5}" fill="${['#447939','#16562d','#688f81'][i%3]}" opacity=".9"/>`; }
  for(let i=0;i<fruit;i++){ const t=tips[i%tips.length]; const x=t[0]+(hashR(i+60)-.5)*60, y=t[1]+(hashR(i+80)-.5)*45;
    s+=`<circle cx="${x}" cy="${y}" r="5" fill="#7b3f8c" stroke="#fff" stroke-width="1"/>`; }
  s+=`</svg>`;
  return s;
}
function treeTab(){
  const sc=scores();
  let h=`<h2>The tree</h2><p class="small muted">Roots are mindset and values (equity, staff learning). The trunk is proactive practice. Branches are restorative processes. Fruit and leaves are outcomes.</p>`;
  h+=`<div class="card">${treeSVG(sc)}</div><div class="scoregrid">`;
  for(const k of ['well','repair','acc','rel','climate','justice','buyin','equity']){ const [l,part,d]=SCORE_INFO[k];
    h+=`<div class="score"><div class="tiny muted">${part}</div><div class="v">${sc[k]}</div><div><b>${l}</b></div><div class="d muted">${d}</div><div class="meter"><span style="width:${sc[k]}%"></span></div></div>`; }
  h+=`</div>`;
  h+=`<div class="card"><h3>Well-being over the year</h3>${spark(G.hist.filter(x=>x.y===G.year).map(x=>x.well))}</div>`;
  const st=G.st;
  h+=`<div class="card"><h3>This year's numbers</h3><div class="kv small">
   <span>Harm handled restoratively</span><b>${st.resolved}</b>
   <span>Suspensions avoided</span><b>${st.avoided}</b>
   <span>Suspensions (AP)</span><b>${st.susp}</b>
   <span>Repeat incidents</span><b>${st.repeats}</b>
   <span>Agreements kept / broken</span><b>${st.kept} / ${st.broken}</b>
   <span>Proactive circles</span><b>${st.circles}</b>
   <span>Staff learning sessions</span><b>${st.trainings}</b>
   <span>Mandated reports made</span><b>${st.reports}</b>
   <span>Times the process caused harm</span><b class="${st.backfires?'bad':''}">${st.backfires}</b>
   <span>Principal's buy-in</span><b>${Math.round(principal().buyin)}</b>
  </div></div>`;
  return h;
}
function spark(arr){
  if(arr.length<2) return `<p class="muted small">The line appears after two weeks.</p>`;
  const w=600,hh=120, n=arr.length; const pts=arr.map((v,i)=>`${(i/(n-1))*(w-20)+10},${hh-10-(v/100)*(hh-20)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${hh}" preserveAspectRatio="none"><line x1="10" x2="${w-10}" y1="${hh/2}" y2="${hh/2}" stroke="var(--line)" stroke-dasharray="4 4"/><polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="3"/></svg>`;
}

/* ----- CHRONICLE TAB ----- */
function chronText(entries){ return entries.map(e=>`== ${e.title} ==\n`+e.lines.map(l=>'- '+l).join('\n')).join('\n\n'); }
function chronTab(){
  let h=`<div class="row"><h2 class="grow">Chronicle</h2>${btn('Copy all',()=>copyText(`The Talking Piece: ${G.school}\n\n`+chronText(G.chron)),'small secondary')}</div>`;
  for(const e of G.chron.slice().reverse()){
    h+=`<div class="card"><div class="row"><b class="grow">${esc(e.title)}</b>${btn('Copy',()=>copyText(chronText([e])),'small ghost')}</div><ul class="list small">${e.lines.map(l=>`<li>${esc(l)}</li>`).join('')}</ul></div>`;
  }
  return h;
}
function copyText(t){
  const done=()=>toast('Copied');
  if(navigator.clipboard && window.isSecureContext){ navigator.clipboard.writeText(t).then(done,()=>fallbackCopy(t)); }
  else fallbackCopy(t);
}
function fallbackCopy(t){
  const ta=document.createElement('textarea'); ta.value=t; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.top='0'; ta.style.opacity='0'; document.body.appendChild(ta);
  ta.focus(); ta.select(); ta.setSelectionRange(0, t.length); let ok=false; try{ ok=document.execCommand('copy'); }catch(e){}
  ta.remove(); if(ok) toast('Copied'); else { UI.modal={kind:'text', title:'Copy this text', text:t}; render(); }
}

/* ----- MENU TAB ----- */
function menuTab(){
  let h=`<h2>Menu</h2><div class="card"><h3>Save</h3><p class="small muted">The game saves automatically after every action. You can also save to a slot.</p>`;
  for(const k of [1,2,3]){ const m=slotMeta('tp_slot'+k);
    h+=`<div class="row" style="margin:6px 0"><span class="grow">Slot ${k}: <span class="muted small">${m||'empty'}</span></span>${btn('Save here',()=>{ saveTo('tp_slot'+k); toast('Saved to slot '+k); render(); },'small')}${m?btn('Load',()=>{ loadFrom('tp_slot'+k); },'small'):''}</div>`; }
  h+=`</div><div class="card"><h3>Back up or move a game</h3><p class="small muted">Safari can clear saved data for sites you haven't visited in a while. Export a code, keep it in Notes, and import it later or on another device.</p>
   <div class="row">${btn('Export save code',()=>{ UI.modal={kind:'text', title:'Your save code', text:exportCode(), note:'Copy this and keep it in Notes or email it to yourself.'}; render(); })}${btn('Import save code',()=>{UI.modal={kind:'load'};render();})}</div></div>`;
  h+=`<div class="card row">${btn('Field guide',()=>{UI.modal={kind:'guide'};render();})}${btn('How to play',()=>{UI.modal={kind:'intro'};render();})}${btn('Title screen',()=>{ autosave(); G=null; UI={tab:'week'}; render(); })}</div>`;
  h+=`<div class="card"><h3>Start over</h3>${btn('Start a new game',()=>{ UI.modal={kind:'confirmNew'}; render(); },'danger')}</div>`;
  h+=`<div class="card row"><div class="logo-pill"><img class="logo" src="${LOGO_URI}" alt="Amplify RJ" width="150"></div><div class="grow small muted">The Talking Piece is an Amplify RJ learning game about restorative ways of being.</div></div>`;
  h+=`<p class="tiny muted">The Talking Piece v${VERSION} · Seed ${G.seed}</p>`;
  return h;
}

/* ----- MODALS ----- */
function closeModal(){ UI.modal=null; render(); }
function modalView(M){
  let b='';
  if(M.kind==='intro') b=`<h2>How to play</h2>
   <p>You're the new restorative practices facilitator at <b>${esc(G?G.school:'a middle school')}</b>. Each turn is one school week, and the year is 36 weeks.</p>
   <ul class="list">
    <li><b>Referrals arrive each week.</b> You have about ${G?G.hoursMax:10} hours. Cases you don't take go to the assistant principal, which often means suspension.</li>
    <li><b>Pre-conference first.</b> Meet each person separately. Listen, check willingness, and watch for safety or power problems.</li>
    <li><b>Some cases aren't for restorative work.</b> Ongoing bullying with a power imbalance, or any sign of abuse, needs protection and referral, not a face-to-face meeting.</li>
    <li><b>Run the meeting.</b> Choose questions, when to pause, when to pass the talking piece, and how to respond when someone shuts down or blows up.</li>
    <li><b>Make agreements, then follow up.</b> Agreements can hold or break.</li>
    <li><b>Grow the trunk.</b> Check-in circles, communal agreements, and staff learning prevent harm and win buy-in. Take care of your own energy too.</li>
    <li>If staff buy-in collapses, the principal can shut the program down.</li>
   </ul>${btn('Begin',closeModal,'primary')}`;
  else if(M.kind==='debrief'){
    const S=M.S;
    b=`<h2>${esc(M.title)}</h2>`;
    if(S.result && S.result.repair!==undefined) b+=`<div class="row"><span class="chip">Repair ${S.result.repair}</span>${S.result.acc!==undefined?`<span class="chip">Accountability ${S.result.acc}</span>`:''}${S.agreement?`<span class="chip">Agreement made</span>`:''}</div>`;
    if(S.goods.length) b+=`<h3 class="good">What helped</h3><ul class="list">${S.goods.map(g=>`<li>${esc(g.t)}${g.why?`<br><span class="small muted">${esc(g.why)}</span>`:''}</li>`).join('')}</ul>`;
    if(S.bads.length) b+=`<h3 class="bad">What hurt</h3><ul class="list">${S.bads.map(g=>`<li>${esc(g.t)}<br><span class="small muted">${esc(g.why)}</span></li>`).join('')}</ul>`;
    if(!S.goods.length&&!S.bads.length) b+=`<p class="muted">Nothing remarkable either way.</p>`;
    if(S.agreement) b+=`<h3>Agreement</h3><ul class="list small">${S.agreement.items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul><p class="small muted">Follow-ups in weeks ${G.week+2} and ${G.week+5}.</p>`;
    b+=btn('Continue',closeModal,'primary');
  }
  else if(M.kind==='weekend'){
    const s=M.s;
    const d=deltas()||{}; const sc=s.after;
    const ic=l=>/still open/.test(l)?'⏳':/AP|suspend|detention/.test(l)?'🏛️':/held|keeping/.test(l)?'✅':/broke/.test(l)?'💔':/review|Quarter/.test(l)?'📋':/Well-being/.test(l)?'📊':/report|unsafe/.test(l)?'🛟':/circle|Circle/.test(l)?'⭕':'•';
    b=`<div class="eyebrow">Friday</div><h2>${G.over==='shutdown'?'The program is over':`End of week ${G.over==='yearend'?36:G.week-1}`}</h2>
     <div class="fruitrow">${['well','repair','acc','rel','climate','buyin','equity'].map(k=>`<span class="fruit"><b>${sc[k]}</b>${deltaTag(d[k])}<br><span class="tiny">${SCORE_INFO[k][0]}</span></span>`).join('')}</div>
     <ul class="journal">${s.lines.filter(l=>!/^Well-being/.test(l)).map(l=>`<li><span>${ic(l)}</span><span>${esc(l)}</span></li>`).join('')}</ul>`;
    if(G.over==='yearend') b+=btn('See the end-of-year review',()=>{UI.modal={kind:'review'};render();},'primary');
    else if(G.over==='shutdown') b+=`<p>You can review the chronicle, then start again.</p>`+btn('See the review',()=>{UI.modal={kind:'review'};render();},'primary');
    else b+=btn(`Start week ${G.week}`,closeModal,'primary');
  }
  else if(M.kind==='review'){
    const sc=scores(); const w=sc.well;
    const verdict = G.over==='shutdown' ? 'The program was shut down. The work was real, but the adults weren\'t ready to hold it.' :
      w>=75?'A school becoming a community. People here know how to make things right.':w>=60?'Real roots. The tree is growing, and staff are starting to believe.':w>=45?'A hard, honest year. Some repair, some setbacks. The ground is ready.':'A difficult year. Punishment still runs the building, but you planted seeds.';
    b=`<h2>${G.over==='shutdown'?'Program review':`End of Year ${G.year}`}</h2><p><b>${esc(verdict)}</b></p>${treeSVG(sc)}<div class="scoregrid">`;
    for(const k of ['well','repair','acc','rel','climate','justice','buyin','equity']) b+=`<div class="score"><div class="v">${sc[k]}</div><div class="small">${SCORE_INFO[k][0]}</div></div>`;
    b+=`</div><p class="small">Handled restoratively: <b>${G.st.resolved}</b> · Suspensions avoided: <b>${G.st.avoided}</b> · Suspensions: <b>${G.st.susp}</b> · Repeats: <b>${G.st.repeats}</b> · Agreements kept: <b>${G.st.kept}</b> · Reports made: <b>${G.st.reports}</b></p>`;
    if(!UI.reviewLogged){ chron(`Year ${G.year} review`, [verdict, `Well-being ${sc.well}. Repair ${sc.repair}, accountability ${sc.acc}, relationships ${sc.rel}, community ${sc.climate}, suspensions-avoided ${sc.justice}, buy-in ${sc.buyin}, equity ${sc.equity}.`]); UI.reviewLogged=true; autosave(); }
    b+=`<div class="row">${G.over!=='shutdown'?btn(`Begin Year ${G.year+1}`,()=>{ UI.reviewLogged=false; newYear(); UI.modal=null; autosave(); render(); },'primary'):''}
      ${btn('Copy the chronicle',()=>copyText(`The Talking Piece: ${G.school}\n\n`+chronText(G.chron)))}
      ${btn('New school',()=>{ UI.reviewLogged=false; G=null; UI={tab:'week'}; render(); })}
      ${G.over==='shutdown'?btn('Look around first',()=>{ UI.modal=null; UI.tab='tree'; render(); },'ghost'):''}</div>`;
  }
  else if(M.kind==='person') b=personModal(M.id)+btn('Close',closeModal,'primary');
  else if(M.kind==='pickTarget'){
    const pr=PRACTICES[M.key];
    b=`<h2>${pr.label}</h2><p class="muted">${pr.desc}</p>`;
    if(pr.who==='class'){
      b+=`<h3>Which homeroom?</h3>`;
      for(const t of teachers()){ const lc=G.lastCircle[t.id], ag=G.classAgree[t.id];
        const lowB=classIds(t.id).filter(id=>P(id).belong<40).length;
        b+=btn(`<b>${esc(hrName(t.id))}</b> · grade ${t.hr}<br><span class="small muted">${classIds(t.id).length} students · ${lowB} with low belonging · teacher buy-in ${Math.round(t.buyin)}${lc&&lc.y===G.year?` · last circle week ${lc.w}`:''}${ag&&ag.y===G.year&&ag.until>=G.week?' · agreements active':''}</span>`,()=>{ UI.modal=null; startPractice(M.key,t.id); },'choice');
      }
    } else {
      b+=`<h3>Which teacher?</h3>`;
      for(const t of teachers()){ const done=t.trained[M.key];
        b+=btn(`<b>${esc(t.title+' '+t.last)}</b> · ${t.subject}<br><span class="small muted">Buy-in ${Math.round(t.buyin)}${done?' · already done (a refresher still helps)':''}</span>`,()=>{ UI.modal=null; startPractice(M.key,t.id); },'choice');
      }
    }
    b+=btn('Cancel',closeModal,'ghost');
  }
  else if(M.kind==='text'){ b=`<h2>${esc(M.title)}</h2>${M.note?`<p class="small muted">${esc(M.note)}</p>`:''}<textarea id="txt" readonly>${esc(M.text)}</textarea><div class="row">${btn('Select all',()=>{ const t=$('#txt'); t.focus(); t.select(); t.setSelectionRange(0,t.value.length); })}${btn('Copy',()=>{ const t=$('#txt'); copyText(t.value); })}${btn('Close',closeModal,'primary')}</div>`; }
  else if(M.kind==='load'){ b=`<h2>Load a game</h2>`;
    const slots=['tp_auto','tp_slot1','tp_slot2','tp_slot3'];
    for(const k of slots){ const m=slotMeta(k); if(m) b+=`<div class="row" style="margin:6px 0"><span class="grow">${k==='tp_auto'?'Autosave':'Slot '+k.slice(-1)}: <span class="small muted">${m}</span></span>${btn('Load',()=>{ UI.modal=null; loadFrom(k); },'small')}</div>`; }
    b+=`<h3>Import a save code</h3><textarea id="imp" placeholder="Paste your save code here"></textarea><div class="row">${btn('Import',()=>{ const v=$('#imp').value.trim(); if(importCode(v)){ UI.modal=null; UI.tab='week'; autosave(); render(); toast('Game loaded'); } else toast('That code didn\'t work'); },'primary')}${btn('Cancel',closeModal,'ghost')}</div>`; }
  else if(M.kind==='confirmNew'){ b=`<h2>Start a new game?</h2><p>Your current game stays in the autosave until you take your first action in the new one. Save to a slot first if you want to keep it.</p><div class="row">${btn('Yes, new game',()=>{ G=null; UI={tab:'week'}; render(); },'danger')}${btn('Cancel',closeModal,'ghost')}</div>`; }
  else if(M.kind==='guide') b=guideHTML()+btn('Close',closeModal,'primary');
  return `<div class="modal"><div class="sheet">${b}</div></div>`;
}

function guideHTML(){
  return `<div class="logo-pill" style="margin-bottom:10px"><img class="logo" src="${LOGO_URI}" alt="Amplify RJ, Restorative Justice" width="180"></div><h2>Field guide</h2>
  <p class="small muted">A short companion to the game. The practices here are real. The school and everyone in it are fictional.</p>
  <h3>The tree: what is restorative justice?</h3>
  <p>Amplify RJ describes restorative justice as more than repairing harm, using a tree:</p>
  <ul class="list">
   <li><b>Roots: restorative mindset.</b> Seven core assumptions: ${ROOTS.assumptions.join('; ')}. Values: ${ROOTS.values.join(', ')}.</li>
   <li><b>Trunk: proactive restorative practices.</b> Self and community care, check-in practices, communal agreements, identity work (socialization, power, and privilege), social and emotional learning, communication for connection, and holding space.</li>
   <li><b>Branches: restorative justice processes.</b> Restorative conversations, peacemaking circles, and restorative conferences.</li>
   <li><b>Fruit and leaves: restorative outcomes.</b> Accountability, repairing harm, healing relationships, and healthy community.</li>
  </ul>
  <h3>The restorative questions</h3>
  <p><b>To the person who caused harm:</b> What happened? What were you thinking about at the time? What have you thought about since? Who has been affected by what you did, and how? What do you think you need to do to make things right?</p>
  <p><b>To the person harmed:</b> What did you think when you realized what had happened? What impact has this had on you and others? What has been the hardest thing for you? What do you think needs to happen to make things right?</p>
  <p class="small muted">These are the widely used restorative questions associated with the International Institute for Restorative Practices (IIRP).</p>
  <h3>Three questions behind it all</h3>
  <p>Howard Zehr frames restorative justice around harms, needs, and obligations: Who has been harmed? What are their needs? Whose obligations are these? It also asks who has a stake in the situation and how they can be involved.</p>
  <h3>Circles</h3>
  <p>Peacemaking circles, as taught by Kay Pranis and others, draw on Indigenous traditions. They use a talking piece (only the holder speaks), a centerpiece, guidelines made together, and an opening and closing that mark the space as different. Everyone can pass.</p>
  <h3>Pre-conferences and voluntariness</h3>
  <p>Before any meeting, talk with each person separately, as many times as it takes (one session per person per week). A session has no script and no fixed end: <b>you</b> close it, <b>they</b> end it when their patience runs out, or <b>the bell</b> ends it after about an hour. Watch the three meters: time, trust in you, and patience. Reflecting and silence restore patience; hard questions use it up.</p>
<p>What a good pre-conference does: hears each story (they won't match), finds what the harmed person actually needs, checks for bullying and safety at home, asks permission before carrying anyone's words, helps the responsible person see the harm, walks both through the questions, plans a break signal, names a supporter, is honest about what a meeting can and can't promise, and lets the harmed person choose: meet, meet with a supporter, letters through you, or nothing for now. Sometimes a message carried between them is all the repair that's needed. Before a formal conference, prepare the families too.</p>
  <h3>When restorative meetings are not the answer</h3>
  <ul class="list"><li>Ongoing bullying or a big power imbalance: protect first. Make a safety plan and work with each person separately.</li>
   <li>Any sign of abuse or danger: this is a mandated report. Never promise secrecy.</li>
   <li>When someone isn't ready, wait. Pushing re-harms.</li></ul>
  <h3>What backfires</h3>
  <ul class="list"><li>Forcing an apology</li><li>Rushing or skipping pre-conferences</li><li>Pressuring the harmed person to forgive</li><li>Bringing unequal parties face to face</li><li>Lecturing, threatening, or asking "why"</li></ul>
  <h3>Affective statements</h3>
  <p>"I feel ___ when ___ because ___." Simple statements of how behavior affects us are the small, everyday end of restorative practice.</p>
  <h3>Equity</h3>
  <p>Subjective referrals ("defiance," "disrespect") often fall hardest on the same students. Identity work helps adults notice how their own socialization shapes who they see as a problem.</p>
  <p class="tiny muted">The framework is from Amplify RJ's "What is Restorative Justice?" Also drawn from the work of Howard Zehr, the IIRP, and Kay Pranis, and from the Indigenous traditions restorative practice grows from. This is a learning game, not professional training. In real situations, follow your school's policies and your legal duties as a mandated reporter.</p>`;
}
