
/* ---------- 10. SAVE / LOAD ---------- */
function saveTo(key){ try{ localStorage.setItem(key, JSON.stringify(G)); return true; }catch(e){ toast('Could not save: storage is full or blocked'); return false; } }
function autosave(){ if(G) saveTo('tp_auto'); }
function slotMeta(key){ const s=localStorage.getItem(key); if(!s) return ''; try{ const g=JSON.parse(s); return `${esc(g.school)} · Year ${g.year}, Week ${g.week}`; }catch(e){ return ''; } }
function migrate(g){ g.later=g.later||[]; g.classAgree=g.classAgree||{}; g.lastCircle=g.lastCircle||{};
  for(const c of g.cases||[]){
    if(!c.prep){ c.prep=newPrep(); const old=c.pre||{};
      for(const w of ['R','H']) if(old[w]){ const sd=c.prep[w]; sd.sessions=1; sd.story=true; sd.trust=50; sd.lastW=c.w; sd.lastY=c.y;
        if(w==='H'){ sd.pressured=!!old.H.pressured; sd.choice = old.H.willing===false ? 'letter' : old.H.willing ? 'meet' : null; if(sd.choice) sd.permission=true; }
        else { sd.willing = old.R.willing==null ? null : !!old.R.willing; sd.ack = old.R.willing ? 1 : 0; } }
      delete c.pre; }
    if(c.actW==null) c.actW=c.w+(c.carry||0);
  }
  return g; }
function loadFrom(key){ const s=localStorage.getItem(key); if(!s){ toast('Nothing saved there'); return; }
  try{ G=migrate(JSON.parse(s)); UI={tab:'week'}; render(); toast('Loaded'); }catch(e){ toast('That save is damaged'); } }
function exportCode(){ return 'TP1:'+btoa(unescape(encodeURIComponent(JSON.stringify(G)))); }
function importCode(code){
  try{ code=code.replace(/\s+/g,''); if(code.startsWith('TP1:')) code=code.slice(4);
    const g=JSON.parse(decodeURIComponent(escape(atob(code)))); if(!g.ppl||!g.sIds) return false; G=migrate(g); UI={tab:'week'}; return true; }catch(e){ return false; }
}

/* ---------- BOOT ---------- */
window.addEventListener('error', e=>{ try{ console.error(e.message); }catch(_){} });
render();
</script>
</body>
</html>
