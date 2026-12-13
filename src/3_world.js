
/* ---------- 3. WORLD GENERATION ---------- */
const P = id => (G && G.ppl[id]) || (typeof SP!=='undefined' ? SP[id] : undefined);
const isStaff = id => P(id) && P(id).kind === 'staff';
function nm(id){ const p=P(id); if(!p) return '?'; return p.kind==='staff' ? p.title+' '+p.last : p.first; }
function full(id){ const p=P(id); return p.kind==='staff' ? p.title+' '+p.first+' '+p.last : p.first+' '+p.last; }
const students = () => G.sIds.map(P);
const staff = () => G.tIds.map(P);
const teachers = () => staff().filter(t=>t.role==='teacher');
const byRole = r => staff().find(t=>t.role===r);
function rkey(a,b){ return a<b ? a+'|'+b : b+'|'+a; }
function rel(a,b){ return G.rel[rkey(a,b)] || 0; }
function addRel(a,b,d){ if(a===b) return; const k=rkey(a,b); G.rel[k]=clamp((G.rel[k]||0)+d,-100,100); if(Math.abs(G.rel[k])<1) delete G.rel[k]; }
function genTraits(){ const t={}; for(const k in TRAITS) t[k]=ri(1,9); return t; }
function domTrait(p, keys){ keys=keys||['anger','pride','home','shame','fear','voice','trust']; let best=keys[0],bv=-1;
  for(const k of keys){ const v = k==='trust' ? 10-p.traits.trust : p.traits[k]; if(v>bv){bv=v;best=k;} } return best; }
function usedNames(){ const s=new Set(); for(const id in G.ppl) s.add(G.ppl[id].first+' '+G.ppl[id].last); return s; }
function newName(){ const used=usedNames(), firsts=new Set(Object.values(G.ppl).map(p=>p.first));
  for(let i=0;i<200;i++){ const f=pick(FIRST), l=pick(LAST); if(!used.has(f+' '+l) && (!firsts.has(f) || i>120)) return [f,l]; } return [pick(FIRST),pick(LAST)]; }
const FAMREL = ["mom","dad","grandmother","grandfather","aunt","uncle","older sister","foster mom","stepdad","guardian"];
const FAMSTANCE = ["supportive","protective","overwhelmed","skeptical","eager to help","defensive"];

function makeStudent(grade){
  const [f,l]=newName(); const id='s'+(G.nextId++);
  const p={id,kind:'student',first:f,last:l,grade,hr:null,traits:genTraits(),known:{},belong:ri(35,65),
    susp:0,refs:0,incidents:[],over:chance(0.25),
    fam:{name:pick(FIRST)+' '+l,rel:pick(FAMREL),stance:pick(FAMSTANCE)}, notes:[]};
  G.ppl[id]=p; G.sIds.push(id); return p;
}
function makeStaff(role, extra){
  const [f,l]=newName(); const id='t'+(G.nextId++);
  const p=Object.assign({id,kind:'staff',role,first:f,last:l,title:pick(TITLES),traits:genTraits(),known:{},
    buyin:ri(20,60),trained:{},bias:ri(2,8),hr:null,subject:null},extra||{});
  G.ppl[id]=p; G.tIds.push(id); return p;
}
function seedFriendships(ids){
  // friend groups of 3-5 within a grade
  const sh=shuffle(ids); let i=0;
  while(i<sh.length){ const n=Math.min(ri(3,5), sh.length-i); const grp=sh.slice(i,i+n); i+=n;
    for(let a=0;a<grp.length;a++) for(let b=a+1;b<grp.length;b++) addRel(grp[a],grp[b],ri(35,70)); }
  // light ties for everyone else in grade
  for(let k=0;k<ids.length*2;k++){ const a=pick(ids), b=pick(ids); if(a!==b && !G.rel[rkey(a,b)]) addRel(a,b,ri(5,20)); }
}
function newGame(opts){
  const seed = (opts.seed>>>0) || ((Date.now() ^ (Math.random()*1e9))>>>0);
  G = {v:VERSION, seed, rng:seed, diff:opts.diff||'standard', school:(opts.school||'').trim(), year:1, week:1,
    hoursMax: opts.diff==='easy'?12:10, hours:0, energy:80, ppl:{}, sIds:[], tIds:[], rel:{}, nextId:1,
    cases:[], agreements:[], recur:[], later:[], chron:[], log:[], hist:[], climate:45, warnings:0, over:false,
    classAgree:{}, lastCircle:{}, practiceCount:0, processCount:0,
    st:{susp:0,avoided:0,repeats:0,resolved:0,backfires:0,repairSum:0,repairN:0,accSum:0,accN:0,kept:0,broken:0,circles:0,trainings:0,reports:0,apCases:0,
        overRefs:0,otherRefs:0,overSusp:0,otherSusp:0}};
  if(!G.school) G.school = pick(SCHOOL_A)+' '+pick(SCHOOL_B);
  // staff
  makeStaff('principal',{buyin:ri(22,32),title:pick(TITLES)});
  makeStaff('ap',{buyin:ri(15,28)});
  makeStaff('counselor',{buyin:ri(60,80)});
  makeStaff('custodian',{buyin:ri(30,55)});
  const subs=shuffle(SUBJECTS);
  for(let i=0;i<6;i++){ const t=makeStaff('teacher',{subject:subs[i],hr:6+Math.floor(i/2)});
    t.buyin = [ri(10,25),ri(25,45),ri(40,60),ri(60,80),ri(25,45),ri(35,55)][i]; }
  // students: ~13-14 per grade
  for(const g of [6,7,8]){ const n=g===7?14:13; for(let i=0;i<n;i++) makeStudent(g); }
  const tch=teachers();
  for(const g of [6,7,8]){
    const ids=G.sIds.filter(id=>P(id).grade===g); const hrs=tch.filter(t=>t.hr===g);
    ids.forEach((id,i)=>P(id).hr=hrs[i%hrs.length].id);
    seedFriendships(ids);
  }
  // rivalries
  for(let k=0;k<7;k++){ const a=pick(G.sIds), b=pick(G.sIds); if(a!==b && P(a).grade===P(b).grade) addRel(a,b,-ri(35,60)); }
  G.hours=G.hoursMax;
  updateBelonging();
  chron(`Welcome to ${G.school}`, [`You are the new restorative practices facilitator. ${principal().title} ${principal().last}, the principal, has given you one year to show that this works.`]);
  startWeek(true);
}
const principal = () => byRole('principal');
const ap = () => byRole('ap');
const counselor = () => byRole('counselor');
const custodian = () => byRole('custodian');

function reveal(id, trait){
  const p=P(id); if(!p || p.known[trait]) return '';
  p.known[trait]=true; return trait;
}
function lvl(v){ return v>=7?'high':v>=4?'moderate':'low'; }
function hrName(tid){ const t=P(tid); return t ? t.title+' '+t.last+"'s homeroom" : ''; }

/* ---------- 4. SCORES ---------- */
function updateBelonging(){
  for(const s of students()){
    let pos=0,neg=0;
    for(const o of G.sIds){ if(o===s.id) continue; const r=rel(s.id,o); if(r>=30) pos++; else if(r<=-30) neg++; }
    const target = clamp(25 + Math.min(pos,6)*9 - neg*10 + (G.climate-50)*0.3 - s.susp*6);
    s.belong = Math.round(s.belong*0.7 + target*0.3);
  }
}
function buyinAvg(){ let s=0,w=0; for(const t of staff()){ const k=t.role==='principal'?3:1; s+=t.buyin*k; w+=k; } return s/w; }
function scores(){
  const st=G.st;
  const repair = (st.repairSum + 50*3)/(st.repairN+3);
  const acc = (st.accSum + 45*3)/(st.accN+3) + Math.min(10, st.kept*2) - Math.min(15, st.broken*3);
  const relS = students().reduce((a,s)=>a+s.belong,0)/G.sIds.length;
  const climate = G.climate;
  const justice = clamp(100*(st.avoided+4)/(st.avoided+st.susp+4) - st.repeats*2);
  const buy = buyinAvg();
  // equity: compare referral rate of "over-referred" students to others
  const nO = students().filter(s=>s.over).length||1, nN=(G.sIds.length-nO)||1;
  const rO=(st.overRefs+st.overSusp*2)/nO, rN=(st.otherRefs+st.otherSusp*2)/nN;
  const ratio = (rO+0.4)/(rN+0.4);
  const equity = clamp(100 - Math.max(0,ratio-1)*45);
  const o = {repair:clamp(repair), acc:clamp(acc), rel:clamp(relS), climate:clamp(climate), justice, buyin:clamp(buy), equity};
  o.well = Math.round(o.repair*.15 + o.acc*.12 + o.rel*.15 + o.climate*.18 + o.justice*.13 + o.buyin*.15 + o.equity*.12);
  for(const k in o) o[k]=Math.round(o[k]);
  return o;
}
const SCORE_INFO = {
  repair:["Repairing harm","Fruit","Did harmed people feel heard and made whole?"],
  acc:["Accountability","Fruit","Did responsible people take ownership, and did agreements hold?"],
  rel:["Healing relationships","Fruit","Belonging across the web of student connections."],
  climate:["Healthy community","Fruit","Trust, safety, and belonging school-wide."],
  justice:["Suspensions avoided","Branches","Harm handled without exclusion, and few repeat incidents."],
  buyin:["Staff buy-in","Trunk","Will the principal and teachers keep the program going?"],
  equity:["Equity","Roots","Do the same students keep getting written up and pushed out?"],
  well:["School well-being","Tree","All of the above, together."]
};

/* ---------- CHRONICLE ---------- */
function chron(title, lines){ G.chron.push({y:G.year,w:G.week,title,lines:lines.slice()}); }
function log(s){ G.log.push(s); }

/* ---------- CASES ---------- */
function fill(t, c){
  return t.replace(/\{R\}/g, nm(c.R)).replace(/\{H\}/g, nm(c.H)).replace(/\{P\}/g,c.place).replace(/\{I\}/g,c.item).replace(/\{U\}/g,c.rumor);
}
function caseById(id){ return G.cases.find(c=>c.id===id); }
function makeCase(type, R, H, ref, extra){
  const T=CASES[type];
  const c={id:'c'+(G.nextId++), type, R, H, ref, y:G.year, w:G.week, place:pick(PLACES), item:pick(ITEMS), rumor:pick(RUMORS),
    hidden:{bully:false,mandated:null,unwilling:false,rUnwilling:false}, found:{}, prep:newPrep(), actW:G.week, status:'new', carry:0,
    prev:null, outcome:null, proc:null, sumIdx:ri(0,T.sum.length-1)};
  Object.assign(c, extra||{});
  const r=P(R), h=P(H);
  if(!isStaff(H)){
    if(['groupchat','exclusion','rumour'].includes(type) && chance(0.2) || type==='fight' && chance(0.1)){
      c.hidden.bully=true; h.traits.fear=Math.max(h.traits.fear,7); r.traits.pride=Math.max(r.traits.pride,6);
      if(chance(0.5)) c.hidden.unwilling=true;
    } else if(chance(0.17)){ c.hidden.unwilling=true; h.traits.fear=Math.max(h.traits.fear,6); }
  }
  if(chance(0.07)){ const who = isStaff(H)||chance(0.5) ? 'R':'H'; c.hidden.mandated=who; P(c[who]).traits.home=9; }
  if(r.traits.trust<=3 && r.traits.pride>=6) c.hidden.rUnwilling=true;
  // equity bookkeeping
  if(r.over) G.st.overRefs++; else G.st.otherRefs++;
  r.refs++;
  G.cases.push(c); return c;
}
function caseText(c){ return fill(CASES[c.type].sum[c.sumIdx], c); }
function pickPair(grade){
  // conflicts follow existing tensions about half the time
  if(chance(0.45)){
    const pairs=[]; for(const k in G.rel){ if(G.rel[k]<=-25){ const [a,b]=k.split('|'); if(a[0]==='s'&&b[0]==='s') pairs.push([a,b]); } }
    if(pairs.length){ const pr=pick(pairs); return chance(0.5)?pr:[pr[1],pr[0]]; }
  }
  const pool=G.sIds.filter(id=>!grade||P(id).grade===grade);
  // more likely responsible: high anger/pride/home, low belonging
  // biased adults notice some students' behaviour more: identity work reduces this
  const bias=teachers().reduce((a,t)=>a+t.bias,0)/teachers().length;
  const R=wpick(pool, id=>{const t=P(id).traits; return 1+t.anger+t.pride*0.5+t.home*0.5+(100-P(id).belong)/20 + (P(id).over? bias*1.1 : 0);});
  const same=pool.filter(id=>id!==R && P(id).grade===P(R).grade);
  return [R, pick(same.length?same:pool.filter(id=>id!==R))];
}
function generateReferrals(){
  const tr=teachers().filter(t=>t.trained.connect).length;
  let n = 2 + (chance(0.55)?1:0) + (G.climate<40?1:0) + (chance(0.25)?1:0) - (tr>=3?1:0) - (G.climate>70?1:0);
  if(G.week===1) n=2;
  n=Math.max(1,Math.min(5,n));
  const made=[];
  // scheduled recurrences first
  const due=G.recur.filter(r=>r.y===G.year && r.w<=G.week);
  G.recur=G.recur.filter(r=>!(r.y===G.year && r.w<=G.week));
  for(const r of due){ if(!P(r.R)||!P(r.H)) continue;
    const c=makeCase(r.type, r.R, r.H, pickRef(r.R, r.type), {prev:r.prev}); G.st.repeats++; made.push(c); n--; }
  for(let i=0;i<n;i++){
    let type = wpick(Object.keys(CASES), k=>({fight:3,theft:2,groupchat:2,cursing:2,vandalism:1.2,exclusion:2,rumour:2,defiance:2})[k]);
    let R,H,ref;
    if(type==='defiance'){
      // biased teachers write up "over-referred" students for subjective things
      const t=wpick(teachers(), t=>1+t.bias - (t.trained.identity?4:0));
      const pool=G.sIds.filter(id=>P(id).grade===t.hr);
      R=wpick(pool, id=>P(id).over? 1+t.bias : 1.5);
      if(t.bias<3 && chance(0.6)) { type='cursing'; }
      H=t.id; ref=t.id;
    } else if(type==='cursing'){
      R=wpick(G.sIds, id=>1+P(id).traits.anger+P(id).traits.home*.5); const hr=P(P(R).hr);
      H = chance(0.6)? hr.id : pick(teachers()).id; ref=H;
    } else if(type==='vandalism'){
      [R]=pickPair(); H=custodian().id; ref=custodian().id;
    } else {
      [R,H]=pickPair(); ref=pickRef(R,type);
    }
    // communal agreements in a homeroom dampen referrals from it
    const ag=G.classAgree[P(R).hr]; if(ag && ag.until>=G.week && ag.y===G.year && chance(0.5)) continue;
    made.push(makeCase(type,R,H,ref));
  }
  return made;
}
function pickRef(R,type){
  if(type==='vandalism') return custodian().id;
  const hr=P(P(R).hr); return chance(0.6)? hr.id : wpick(staff().filter(t=>t.role!=='custodian'), t=>t.role==='teacher'?1+(100-t.buyin)/30:1).id;
}

/* ---------- WEEK FLOW ---------- */
function startWeek(first){
  G.hours=G.hoursMax; G.log=[]; G.weekEvent=null;
  // energy regen
  G.energy=clamp(G.energy+15);
  if(G.energy<25){ G.hours-=1; G.weekEvent=(G.weekEvent||'')+'You are running on empty: you lose an hour this week to exhaustion. ';}
  randomEvent(first);
  const made=generateReferrals();
  G.newThisWeek=made.map(c=>c.id);
}
function randomEvent(first){
  if(first) return;
  const w=G.week;
  if(w===12||w===25){ G.hours-=2; G.weekEvent=(G.weekEvent||'')+'Testing week: schedules are tight. You have 2 fewer hours.'; return; }
  if(w===16){ G.hours-=3; G.weekEvent=(G.weekEvent||'')+'Short week before winter break. You have 3 fewer hours.'; return; }
  if(!chance(0.35)) return;
  const sc=scores();
  const ev=[
    ()=>{const t=wpick(teachers(),t=>100-t.buyin); t.buyin=clamp(t.buyin-5); return `At the staff meeting, ${nm(t.id)} said, "Kids are getting away with everything now." A few teachers nodded.`;},
    ()=>{ if(sc.repair<55) return null; const t=pick(teachers()); t.buyin=clamp(t.buyin+5); return `${nm(t.id)} stopped by: "That kid you met with has been different in my class. What did you do?"`;},
    ()=>{ const s=pick(students()); s.fam.stance='grateful'; principal().buyin=clamp(principal().buyin+3); return `${s.fam.name}, ${nm(s.id)}'s ${s.fam.rel}, emailed the principal to say they appreciate how the school is handling conflict.`;},
    ()=>{ principal().buyin=clamp(principal().buyin-4); return `A parent complained to the principal: "Where are the consequences?" ${nm(principal().id)} forwarded it to you with no comment.`;},
    ()=>{ G.hours+=1; return `A sub covered your lunch duty. You have one extra hour this week.`;},
    ()=>{ G.climate=clamp(G.climate-2); return `A fight at a nearby school is all over social media. Students are on edge.`;},
    ()=>{ const t=pick(teachers()); if(!t.trained.connect) return null; G.climate=clamp(G.climate+2); return `You overheard ${nm(t.id)} using an affective statement in the hallway: "I feel frustrated when..." It worked.`;},
  ];
  for(let i=0;i<5;i++){ const r=pick(ev)(); if(r){ G.weekEvent=(G.weekEvent||'')+r; break; } }
}
function spend(h){ G.hours = Math.round((G.hours-h)*2)/2; }
function canSpend(h){ return G.hours >= h - 1e-9; }

function suspendOrNot(c){
  const T=CASES[c.type];
  const apB=ap().buyin;
  const p = Math.min(0.95, T.ap * (1 - apB/160) * (P(c.R).over ? 1.25 : 1));
  const r=P(c.R);
  G.st.apCases++;
  if(chance(p)){
    G.st.susp++; r.susp++; if(r.over) G.st.overSusp++; else G.st.otherSusp++;
    r.belong=clamp(r.belong-12); addRel(c.R,c.H,-8); G.climate=clamp(G.climate-1.2);
    r.traits.trust=Math.max(0,r.traits.trust-1);
    G.st.repairSum+=22; G.st.repairN++; G.st.accSum+=20; G.st.accN++;
    if(chance(0.45)) G.recur.push({y:G.year,w:G.week+ri(2,6),type:c.type==='defiance'?'cursing':c.type,R:c.R,H:c.H,prev:c.id});
    c.outcome={apResult:'suspended'};
    return `${nm(c.R)} was suspended for ${ri(1,3)} days (${T.label.toLowerCase()}). ${isStaff(c.H)?nm(c.H):nm(c.H)} was not asked what they needed.`;
  } else {
    G.st.repairSum+=32; G.st.repairN++; G.st.accSum+=30; G.st.accN++;
    if(chance(0.3)) G.recur.push({y:G.year,w:G.week+ri(2,6),type:c.type==='defiance'?'cursing':c.type,R:c.R,H:c.H,prev:c.id});
    c.outcome={apResult:'detention'};
    return `${nm(c.R)} got detention from ${nm(ap().id)} (${T.label.toLowerCase()}). The harm itself was not addressed.`;
  }
}

function endWeek(){
  const lines=[]; if(G.weekEvent) lines.push(G.weekEvent);
  lines.push(...G.log);
  // cases not taken -> AP. Cases with progress carry over one week.
  for(const c of G.cases){
    if(c.y!==G.year) continue;
    if((c.status==='new' || c.status==='prog') && apDue(c)){
      c.status='ap'; lines.push('Sent to the AP: '+suspendOrNot(c));
      if(c.prep && c.prep.R.promise){ const rp=P(c.R); rp.ft=clamp(ftOf(c.R)-15); lines.push(`You told ${nm(c.R)} this wouldn't go on their record. It did. They won't forget that.`); }
    } else if(c.status==='prog'){ c.carry++; const act=c.actW==null?c.w:c.actW;
      lines.push(`${CASES[c.type].label} (${nm(c.R)} & ${nm(c.H)}) is still open. ${(G.week+1-act)>=2||(G.week+1-c.w)>=3?'It goes to the AP next Friday unless something happens.':'You have time; keep it moving.'}`); }
  }
  // agreements
  for(const a of G.agreements){
    if(a.status!=='active') continue;
    if(a.checks.length && a.checks[0].y===G.year && a.checks[0].w<=G.week){
      const ck=a.checks.shift();
      const R=P(a.R);
      let hold = a.strength + (a.fu>0?0.12:-0.12) - R.traits.anger*0.012 - R.traits.home*0.01 + (G.climate-50)/400;
      a.fu=0;
      if(chance(clamp(hold,0.05,0.97))){
        if(!a.checks.length){ a.status='kept'; G.st.kept++; addRel(a.R,a.H,10); R.belong=clamp(R.belong+6); G.climate=clamp(G.climate+0.8);
          lines.push(`The agreement between ${nm(a.R)} and ${nm(a.H)} held. They pass each other in the hall now without bracing.`);
          const t=P(a.ref); if(t&&t.kind==='staff') t.buyin=clamp(t.buyin+3);
        } else lines.push(`Check-in: ${nm(a.R)} is keeping the agreement with ${nm(a.H)} so far.`);
      } else {
        a.status='broken'; G.st.broken++; addRel(a.R,a.H,-15); G.climate=clamp(G.climate-0.6);
        lines.push(`The agreement between ${nm(a.R)} and ${nm(a.H)} broke down. ${a.fuTotal?'':'No one had checked in on it.'}`);
        if(chance(0.6)) G.recur.push({y:G.year,w:G.week+ri(1,4),type:a.type==='defiance'?'cursing':a.type,R:a.R,H:a.H,prev:a.caseId});
        principal().buyin=clamp(principal().buyin-2);
      }
    }
  }
  // delayed consequences (missed or hidden disclosures)
  for(const l of G.later.filter(l=>l.y===G.year && l.w<=G.week)){
    if(!P(l.id)) continue;
    if(l.kind==='secret'){ principal().buyin=clamp(principal().buyin-12); counselor().buyin=clamp(counselor().buyin-8); G.climate=clamp(G.climate-3);
      lines.push(`It came out that ${nm(l.id)} had told you they were unsafe at home, and you promised to keep it secret. The counselor made the report. ${nm(principal().id)} is furious: "That is not optional."`); }
    else { principal().buyin=clamp(principal().buyin-5); G.climate=clamp(G.climate-2);
      lines.push(`The counselor learned that ${nm(l.id)} has been unsafe at home for months, and a report was finally made. "Did anyone notice anything?" ${nm(principal().id)} asked. You think back to your meeting.`); }
  }
  G.later=G.later.filter(l=>!(l.y===G.year && l.w<=G.week));
  // circles fade; trained teachers run their own
  for(const t of teachers()){ if(t.trained.checkin_self){ G.climate=clamp(G.climate+0.25); } }
  G.climate = clamp(G.climate + (50-G.climate)*0.03);   // gentle drift toward the middle
  // natural flare-ups between rivals
  for(const k in G.rel){ if(G.rel[k]<=-50 && chance(0.04)){ const [a,b]=k.split('|'); if(a[0]==='s'&&b[0]==='s') G.recur.push({y:G.year,w:G.week+1,type:pick(['fight','rumour','groupchat']),R:a,H:b,prev:null}); } }
  // buy-in drifts toward visible results
  const sc=scores();
  for(const t of staff()){ if(t.role==='counselor') continue; t.buyin=clamp(t.buyin + (sc.repair-50)/60 + (sc.climate-50)/80); }
  updateBelonging();
  const after=scores();
  G.hist.push({y:G.year,w:G.week,...after});
  // principal check-ins
  if(G.week%9===0 && G.week<36){
    const pb=principal().buyin;
    if(pb<25 || after.buyin<28){
      G.warnings++;
      if(G.warnings>=2){ G.over='shutdown'; lines.push(`${nm(principal().id)} called you in: "I gave this a fair shot. Starting Monday, discipline goes back through the AP's office." The restorative program has been shut down.`); }
      else lines.push(`Quarter review: ${nm(principal().id)} is worried. "I'm hearing from teachers that this isn't working. I need to see change by next quarter, or we go back to what we had." (Warning)`);
    } else if(pb>=55) lines.push(`Quarter review: ${nm(principal().id)} said, "I'll be honest, I didn't expect this. Keep going."`);
    else lines.push(`Quarter review: ${nm(principal().id)} is still watching. "Show me data."`);
  }
  lines.push(`Well-being ${after.well} · Repair ${after.repair} · Relationships ${after.rel} · Community ${after.climate} · Buy-in ${after.buyin} · Equity ${after.equity}`);
  chron(`Year ${G.year}, Week ${G.week}`, lines);
  const summary={lines, after};
  // clear finished cases from the active list (keep history in G.cases with status)
  if(!G.over){
    if(G.week>=36){ G.over='yearend'; }
    else { G.week++; startWeek(false); }
  }
  return summary;
}

function newYear(){
  // 8th graders graduate, others move up, new 6th graders arrive.
  const grads=G.sIds.filter(id=>P(id).grade===8);
  for(const id of grads){ delete G.ppl[id]; }
  G.sIds=G.sIds.filter(id=>!grads.includes(id));
  for(const k of Object.keys(G.rel)){ const [a,b]=k.split('|'); if(!G.ppl[a]||!G.ppl[b]) delete G.rel[k]; }
  for(const id of G.sIds){ P(id).grade++; P(id).susp=0; }
  const newbies=[]; for(let i=0;i<13;i++) newbies.push(makeStudent(6).id);
  const tch=teachers();
  for(const g of [6,7,8]){ const ids=G.sIds.filter(id=>P(id).grade===g); const hrs=tch.filter(t=>t.hr===g); ids.forEach((id,i)=>P(id).hr=hrs[i%hrs.length].id); }
  seedFriendships(newbies);
  G.year++; G.week=1; G.over=false; G.warnings=0;
  G.cases=[]; G.recur=[]; G.later=[]; G.agreements=G.agreements.filter(a=>a.status==='active'&&G.ppl[a.R]&&G.ppl[a.H]);
  for(const a of G.agreements) a.checks=a.checks.map(()=>({y:G.year,w:ri(2,4)}));
  G.st={susp:0,avoided:0,repeats:0,resolved:0,backfires:0,repairSum:0,repairN:0,accSum:0,accN:0,kept:0,broken:0,circles:0,trainings:0,reports:0,apCases:0,overRefs:0,otherRefs:0,overSusp:0,otherSusp:0};
  G.climate=Math.round(G.climate*0.8+45*0.2);
  for(const t of staff()) t.buyin=clamp(t.buyin*0.9+5);
  chron(`Year ${G.year} begins`, [`${grads.length} eighth graders moved on to high school. ${newbies.length} new sixth graders arrived. The students and staff who stayed remember last year.`]);
  startWeek(true);
}
