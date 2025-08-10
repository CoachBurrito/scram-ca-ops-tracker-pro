(function(){
  const VERSION = 'pro v2.0.0';
  const S = CONFIG.SHEETS;
  const ORG = CONFIG.BRAND;
  document.getElementById('version').textContent = VERSION;
  document.getElementById('orgName').textContent = ORG.name;
  document.getElementById('orgTag').textContent = ORG.tagline;
  document.getElementById('orgContact').textContent = ORG.contact;

  const els = {
    userName: document.getElementById('userName'),
    saveUserBtn: document.getElementById('saveUserBtn'),
    timerOffice: document.getElementById('timerOffice'),
    timerAgency: document.getElementById('timerAgency'),
    timerCategory: document.getElementById('timerCategory'),
    timerClient: document.getElementById('timerClient'),
    timerLocation: document.getElementById('timerLocation'),
    timerNotes: document.getElementById('timerNotes'),
    startBtn: document.getElementById('startBtn'),
    stopBtn: document.getElementById('stopBtn'),
    elapsed: document.getElementById('elapsed'),
    timerStatus: document.getElementById('timerStatus'),
    entryDate: document.getElementById('entryDate'),
    startTime: document.getElementById('startTime'),
    endTime: document.getElementById('endTime'),
    entryOffice: document.getElementById('entryOffice'),
    entryAgency: document.getElementById('entryAgency'),
    entryCategory: document.getElementById('entryCategory'),
    entryClient: document.getElementById('entryClient'),
    entryLocation: document.getElementById('entryLocation'),
    entryNotes: document.getElementById('entryNotes'),
    addEntryBtn: document.getElementById('addEntryBtn'),
    entriesTableBody: document.querySelector('#entriesTable tbody'),
    todaySummary: document.getElementById('todaySummary'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    clearTodayBtn: document.getElementById('clearTodayBtn'),
    fromDate: document.getElementById('fromDate'),
    toDate: document.getElementById('toDate'),
    reportOffice: document.getElementById('reportOffice'),
    runReportBtn: document.getElementById('runReportBtn'),
    reportTableBody: document.querySelector('#reportTable tbody'),
    reportSummary: document.getElementById('reportSummary'),
    exportReportCsvBtn: document.getElementById('exportReportCsvBtn'),
    syncNowBtn: document.getElementById('syncNowBtn'),
    syncStatus: document.getElementById('syncStatus'),
  };

  const STORAGE_KEY = 'opsTracker.entries';
  const USER_KEY = 'opsTracker.user';
  const TIMER_KEY = 'opsTracker.timer';
  const SYNC_KEY = 'opsTracker.syncedIds';

  function getUser(){ return localStorage.getItem(USER_KEY) || ''; }
  function setUser(name){ localStorage.setItem(USER_KEY, name || ''); }
  function loadEntries(){ try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch(e){ return []; } }
  function saveEntries(entries){ localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); }
  function loadSynced(){ try { return JSON.parse(localStorage.getItem(SYNC_KEY) || '[]'); } catch(e){ return []; } }
  function saveSynced(ids){ localStorage.setItem(SYNC_KEY, JSON.stringify(ids)); }
  function toDateStr(d){ const pad=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; }
  function toTimeStr(d){ const pad=n=>String(n).padStart(2,'0'); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
  function fromDateTime(dateStr, timeStr){ const [y,m,d]=dateStr.split('-').map(Number); const [hh,mm]=timeStr.split(':').map(Number); return new Date(y, m-1, d, hh, mm, 0, 0); }
  function fmtDuration(ms){ const s=Math.max(0,Math.round(ms/1000)); const hh=Math.floor(s/3600); const mm=Math.floor((s%3600)/60); const ss=s%60; const pad=n=>String(n).padStart(2,'0'); return `${pad(hh)}:${pad(mm)}:${pad(ss)}`; }
  function todayISO(){ return toDateStr(new Date()); }
  function setOptions(select, values){ select.innerHTML = ''; values.forEach(v => { const opt=document.createElement('option'); if(typeof v==='string'){ opt.value=v; opt.textContent=v; } else { opt.value=v.id; opt.textContent=v.name; } select.appendChild(opt); }); }
  function officeById(id){ return CONFIG.OFFICES.find(o=>o.id===id); }
  function initSelects(){ setOptions(els.timerOffice, CONFIG.OFFICES); setOptions(els.entryOffice, CONFIG.OFFICES); setOptions(els.timerCategory, CONFIG.CATEGORIES); setOptions(els.entryCategory, CONFIG.CATEGORIES); updateAgencies(els.timerOffice.value, els.timerAgency); updateAgencies(els.entryOffice.value, els.entryAgency); setOptions(els.reportOffice, [{id:"", name:"All"}].concat(CONFIG.OFFICES)); }
  function updateAgencies(officeId, select){ const off=officeById(officeId) || {agencies:[]}; setOptions(select, off.agencies || []); }

  let timer=null, tickInterval=null;
  function loadTimer(){ try{ timer=JSON.parse(localStorage.getItem(TIMER_KEY) || 'null'); }catch(e){ timer=null; } if(timer && timer.startTs){ els.startBtn.disabled=true; els.stopBtn.disabled=false; els.timerOffice.value=timer.office||CONFIG.OFFICES[0].id; updateAgencies(els.timerOffice.value, els.timerAgency); if(timer.agency) els.timerAgency.value=timer.agency; els.timerCategory.value=timer.category||CONFIG.CATEGORIES[0]; els.timerClient.value=timer.client||''; els.timerLocation.value=timer.location||''; els.timerNotes.value=timer.notes||''; updateElapsed(); tickInterval=setInterval(updateElapsed,1000); els.timerStatus.textContent=`Started at ${new Date(timer.startTs).toLocaleTimeString()}`; } }
  function saveTimer(){ timer ? localStorage.setItem(TIMER_KEY, JSON.stringify(timer)) : localStorage.removeItem(TIMER_KEY); }
  function updateElapsed(){ if(!timer||!timer.startTs){ els.elapsed.textContent='00:00:00'; return; } els.elapsed.textContent = fmtDuration(Date.now()-timer.startTs); }

  function validate(obj){
    const offId = obj.office;
    const rules = Object.assign({}, CONFIG.VALIDATION.default, CONFIG.VALIDATION[offId] || {});
    const always = new Set(rules.alwaysRequired || []);
    const byCat = rules.requiredForCategory || {};
    const need = new Set([...always]); (byCat[obj.category] || []).forEach(f => need.add(f));
    const missing = []; need.forEach(field => { if(!obj[field] || (typeof obj[field]==='string' && obj[field].trim()==='')) missing.push(field); });
    return missing;
  }

  function init(){
    els.userName.value = getUser(); els.saveUserBtn.addEventListener('click', ()=> setUser(els.userName.value.trim())); initSelects();
    els.timerOffice.addEventListener('change', ()=> updateAgencies(els.timerOffice.value, els.timerAgency));
    els.entryOffice.addEventListener('change', ()=> updateAgencies(els.entryOffice.value, els.entryAgency));
    const d=new Date(); els.entryDate.value=todayISO(); els.startTime.value=toTimeStr(d); const end=new Date(d.getTime()+60*60*1000); els.endTime.value=toTimeStr(end);
    loadTimer(); els.startBtn.addEventListener('click', startTimer); els.stopBtn.addEventListener('click', stopTimer);
    els.addEntryBtn.addEventListener('click', addManualEntry);
    els.exportCsvBtn.addEventListener('click', exportToday); els.clearTodayBtn.addEventListener('click', clearToday);
    els.fromDate.value=todayISO(); els.toDate.value=todayISO(); els.runReportBtn.addEventListener('click', runReport); els.syncNowBtn.addEventListener('click', syncNewEntries);
    renderToday();
  }

  function startTimer(){ if(timer) return; const user=getUser().trim(); if(!user){ alert('Enter your name (top right) before starting the timer.'); return; }
    const proto={ user, office:els.timerOffice.value, agency:els.timerAgency.value, category:els.timerCategory.value, client:els.timerClient.value.trim(), location:els.timerLocation.value.trim(), notes:els.timerNotes.value.trim() };
    const missing=validate(proto); if(missing.length){ alert('Missing required: ' + missing.join(', ')); return; }
    timer=Object.assign({}, proto, { startTs: Date.now() }); saveTimer(); els.startBtn.disabled=true; els.stopBtn.disabled=false; updateElapsed(); tickInterval=setInterval(updateElapsed,1000); els.timerStatus.textContent=`Started at ${new Date(timer.startTs).toLocaleTimeString()}`; }

  async function stopTimer(){ if(!timer) return; const endTs=Date.now(); const start=new Date(timer.startTs); const end=new Date(endTs);
    const entry={ id:crypto.randomUUID(), user:timer.user, date:toDateStr(start), start:toTimeStr(start), end:toTimeStr(end), durationMs:endTs - timer.startTs, office:timer.office, agency:timer.agency, category:timer.category, client:timer.client, location:timer.location||'', notes:timer.notes||'', createdAt:new Date().toISOString() };
    const entries=loadEntries(); entries.push(entry); saveEntries(entries); clearInterval(tickInterval); tickInterval=null; timer=null; saveTimer(); els.startBtn.disabled=false; els.stopBtn.disabled=true; els.elapsed.textContent='00:00:00'; els.timerStatus.textContent='Saved.'; renderToday(); }

  async function addManualEntry(){ const user=getUser().trim(); if(!user){ alert('Enter your name (top right) before adding entries.'); return; }
    const date=els.entryDate.value, start=els.startTime.value, end=els.endTime.value; if(!date||!start||!end){ alert('Date, Start, and End are required.'); return; }
    const startDt=fromDateTime(date,start); const endDt=fromDateTime(date,end); if(endDt<=startDt){ alert('End must be after Start.'); return; }
    const proto={ user, office:els.entryOffice.value, agency:els.entryAgency.value, category:els.entryCategory.value, client:els.entryClient.value.trim(), location:els.entryLocation.value.trim(), notes:els.entryNotes.value.trim() };
    const missing=validate(proto); if(missing.length){ alert('Missing required: ' + missing.join(', ')); return; }
    const entry=Object.assign({}, proto, { id:crypto.randomUUID(), date, start, end, durationMs:endDt - startDt, createdAt:new Date().toISOString() });
    const entries=loadEntries(); entries.push(entry); saveEntries(entries); els.entryClient.value=''; els.entryLocation.value=''; els.entryNotes.value=''; renderToday(); }

  function renderToday(){ const entries=loadEntries().filter(e => e.date===todayISO() && e.user===getUser()); renderEntriesTable(entries, els.entriesTableBody, true); renderSummary(entries, els.todaySummary); }
  function renderEntriesTable(entries, tbody, allowDelete){ tbody.innerHTML=''; entries.sort((a,b)=> (a.date+a.start).localeCompare(b.date+b.start)); for(const e of entries){ const tr=document.createElement('tr'); tr.innerHTML=`<td>${e.date}</td><td>${e.start}</td><td>${e.end}</td><td>${fmtDuration(e.durationMs)}</td><td>${escapeHtml(officeById(e.office)?.name || e.office)}</td><td>${escapeHtml(e.agency||'')}</td><td>${escapeHtml(e.category)}</td><td>${escapeHtml(e.client||'')}</td><td>${escapeHtml(e.location||'')}</td><td>${escapeHtml(e.notes||'')}</td><td>${allowDelete?'<div class="row-actions"><button data-id="'+e.id+'" class="danger-outline small">Delete</button></div>':''}</td>`; if(allowDelete){ tr.querySelector('button').addEventListener('click', ()=>{ const list=loadEntries().filter(x=>x.id!==e.id); saveEntries(list); renderToday(); }); } tbody.appendChild(tr); } }
  function renderSummary(entries, container){ container.innerHTML=''; const byCat=new Map(), byOffice=new Map(); let total=0; for(const e of entries){ total+=e.durationMs; byCat.set(e.category,(byCat.get(e.category)||0)+e.durationMs); byOffice.set(e.office,(byOffice.get(e.office)||0)+e.durationMs); } const pill=(l,ms)=>{ const el=document.createElement('div'); el.className='pill'; el.textContent=`${l}: ${fmtDuration(ms)}`; return el; }; container.appendChild(pill('Total', total)); [...byOffice.entries()].sort((a,b)=>b[1]-a[1]).forEach(([o,ms])=> container.appendChild(pill(officeById(o)?.name || o, ms))); [...byCat.entries()].sort((a,b)=>b[1]-a[1]).forEach(([c,ms])=> container.appendChild(pill(c, ms))); }
  function clearToday(){ if(!confirm('Clear all of YOUR entries for today? This only affects this device.')) return; const entries=loadEntries().filter(e => !(e.date===todayISO() && e.user===getUser())); saveEntries(entries); renderToday(); }
  function csvEscape(v){ if(v==null) return ''; const s=String(v).replace(/"/g,'""'); return /[",\n]/.test(s)?`"${s}"`:s; }
  function downloadCsv(filename, rows){ const csv=rows.map(r => r.map(csvEscape).join(',')).join('\n'); const blob=new Blob([csv], {type:'text/csv;charset=utf-8;'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }
  function exportToday(){ const user=getUser() || 'staff'; const entries=loadEntries().filter(e => e.date===todayISO() && e.user===getUser()); const header=['date','staff','office','agency','start','end','duration_hhmmss','category','client','location','notes','created_at','id']; const rows=[header]; for(const e of entries){ rows.push([e.date,e.user,e.office,e.agency||'',e.start,e.end,fmtDuration(e.durationMs),e.category,e.client||'',e.location||'',e.notes||'',e.createdAt,e.id]); } downloadCsv(`ops-tracker-${user}-${todayISO()}.csv`, rows); }
  function runReport(){ const from=els.fromDate.value, to=els.toDate.value, off=els.reportOffice.value; if(!from||!to){ alert('Select a From and To date.'); return; } if(to<from){ alert('To must be on or after From.'); return; } let entries=loadEntries().filter(e => e.date>=from && e.date<=to); if(off) entries=entries.filter(e => e.office===off); renderEntriesTable(entries, els.reportTableBody, false); els.reportSummary.innerHTML=''; const byUser=new Map(), byOffice=new Map(), byCat=new Map(); let total=0; for(const e of entries){ total+=e.durationMs; byUser.set(e.user,(byUser.get(e.user)||0)+e.durationMs); byOffice.set(e.office,(byOffice.get(e.office)||0)+e.durationMs); byCat.set(e.category,(byCat.get(e.category)||0)+e.durationMs); } const pill=(l,ms)=>{ const d=document.createElement('div'); d.className='pill'; d.textContent=`${l}: ${fmtDuration(ms)}`; return d; }; els.reportSummary.appendChild(pill('Total', total)); [...byOffice.entries()].sort((a,b)=>b[1]-a[1]).forEach(([o,ms])=> els.reportSummary.appendChild(pill(officeById(o)?.name || o, ms))); [...byUser.entries()].sort((a,b)=>b[1]-a[1]).forEach(([u,ms])=> els.reportSummary.appendChild(pill(u, ms))); [...byCat.entries()].sort((a,b)=>b[1]-a[1]).forEach(([c,ms])=> els.reportSummary.appendChild(pill(c, ms))); els.exportReportCsvBtn.onclick=function(){ const header=['date','staff','office','agency','start','end','duration_hhmmss','category','client','location','notes','created_at','id']; const rows=[header]; for(const e of entries){ rows.push([e.date,e.user,e.office,e.agency||'',e.start,e.end,fmtDuration(e.durationMs),e.category,e.client||'',e.location||'',e.notes||'',e.createdAt,e.id]); } downloadCsv(`ops-tracker-report-${from}-to-${to}.csv`, rows); }; }
  async function syncNewEntries(){ if(!S.WEBAPP_URL){ alert('Add your Google Sheets WEBAPP_URL in config.js first.'); return; } const synced=new Set(loadSynced()); const pending=loadEntries().filter(e => !synced.has(e.id)); if(!pending.length){ els.syncStatus.textContent='Nothing to sync.'; return; } els.syncStatus.textContent='Syncing…'; let ok=0, fail=0; for(const e of pending){ try{ const r=await fetch(S.WEBAPP_URL, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(e) }); if(r.ok){ ok++; synced.add(e.id); saveSynced([...synced]); } else { fail++; } }catch(err){ fail++; } } els.syncStatus.textContent = `Synced ${ok} entries${fail?`, ${fail} failed`:''}.`; }
  function escapeHtml(s){ return (s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  window.addEventListener('DOMContentLoaded', init);
})();