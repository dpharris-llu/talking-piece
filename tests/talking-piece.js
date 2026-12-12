// Checks that the talking piece follows whoever actually holds it. Usage: node tests/talking-piece.js
const { chromium, devices } = require('playwright');
(async()=>{ const b=await chromium.launch(); const c=await b.newContext({...devices['iPad (gen 7)']}); const p=await c.newPage();
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '');
 const r = await p.evaluate(()=>{
   const out={}; newGame({seed:42});
   const pick=(S,re)=>{ const ch=S.choices().find(x=>re.test(x.label)); if(!ch) throw new Error('no choice '+re+' in: '+S.choices().map(x=>x.label).join(' | ')); ch.act(); };
   // 1. One-on-one conversation: force a shutdown, check options and holder
   let cs=G.cases.find(x=>x.status==='new'); cs.hidden={bully:false,mandated:null,unwilling:false,rUnwilling:false};
   startMeeting(cs.id,'conv'); let S=UI.scene;
   out.convOpening=S.choices()[0].label;
   pick(S,/^Welcome/); out.convHolderAfterOpen=S.holder===cs.R;
   P(cs.R).traits.anger=1; P(cs.R).traits.shame=9; S.parts[0].calm=10; pick(S,/What happened\?/);
   out.convCrisis=!!S.crisis; out.convOptions=S.choices().map(x=>x.label.slice(0,40));
   out.convNoPassOption=!S.choices().some(x=>/someone else/.test(x.label));
   out.stageHasFeatherInConv = stageSVG(S).includes('holdpiece');
   UI.scene=null;
   // 2. Conference: holder follows who is asked and the pass back
   cs=G.cases.find(x=>x.status==='new'); cs.hidden={bully:false,mandated:null,unwilling:false,rUnwilling:false};
   startMeeting(cs.id,'conf'); S=UI.scene; S.parts.forEach(q=>{q.calm=80;q.open=80;});
   pick(S,/^Welcome/); pick(S,/What happened\?/); out.holderR=S.holder===cs.R;
   pick(S,/^Pass the talking piece to /); out.holderH=S.holder===cs.H;
   pick(S,/What impact/); pick(S,/Pass the talking piece back/); out.holderBack=S.holder===cs.R;
   // crisis pass in a two-person conference moves the piece to the other person
   S.parts[0].calm=10; S.parts[0].crisisDone=false; P(cs.R).traits.anger=1; P(cs.R).traits.shame=9; afterTurn(S);
   if(S.crisis){ pick(S,/someone else/); out.crisisPassTo = S.holder===cs.H; } else out.crisisPassTo='no crisis';
   UI.scene=null;
   // 3. Pre-conference shows no feather
   cs=G.cases.find(x=>x.status==='new') || G.cases[0]; cs.status='new';
   startPre(cs.id,'H'); S=UI.scene; pick(S,/^Explain who you are/); pick(S,/their side/);
   out.preFeather = stageSVG(S).includes('holdpiece');
   UI.scene=null; render();
   return out; });
 console.log(JSON.stringify(r,null,1)); console.log('errors', errs); await b.close(); })();
