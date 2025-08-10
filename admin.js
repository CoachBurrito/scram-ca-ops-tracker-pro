(function(){
  const VERSION = 'admin v2.0.0';
  document.getElementById('version').textContent = VERSION;
  const els = {
    fromDate: document.getElementById('fromDate'),
    toDate: document.getElementById('toDate'),
    office: document.getElementById('office'),
    loadBtn: document.getElementById('loadBtn'),
    totals: document.getElementById('totals'),
    byOffice: document.getElementById('byOffice'),
    byStaff: document.getElementById('byStaff'),
    byCategory: document.getElementById('byCategory'),
    tableBody: document.querySelector('#rows tbody'),
    exportCsv: document.getElementById('exportCsv'),
    adminKey: document.getElementById('adminKey'),
    saveKey: document.getElementById('saveKey'),
  };
  const ORG = CONFIG.BRAND; document.getElementById('orgName').textContent = ORG.name; document.getElementById('orgTag').textContent = ORG.tagline;
  function setOptions(select, values){ select.innerHTML=''; values.forEach(v=>{ const o=document.createElement('option'); if(typeof v==='string'){ o.value=v; o.textContent=v; } else { o.value=v.id; o.textContent=v.name; } select.appendChild(o); }); }
  setOptions(els.office, [{id:"", name:"All"}].concat(CONFIG.OFFICES));
  function todayISO(){ const d=new Date(); const pad=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;}
  els.fromDate.value = todayISO(); els.toDate.value = todayISO();
  function pill(label, val){ const el=document.createElement('div'); el.className='pill'; el.textContent = `${label}: ${val}`; return el; }
  function fmtDuration(ms){ const s=Math.max(0,Math.round(ms/1000)); const hh=Math.floor(s/3600); const mm=Math.floor((s%3600)/60); const ss=s%60; const pad=n=>String(n).padStart(2,'0'); return `${pad(hh)}:${pad(mm)}:${pad(ss)}`; }
  function csvEscape(v){ if(v==null) return ''; const s=String(v).replace(/"/g,'""'); return /[",\n]/.test(s)?`"${s}"`:s; }
  function downloadCsv(filename, rows){ const csv=rows.map(r => r.map(csvEscape).join(',')).join('\n'); const blob=new Blob([csv], {type:'text/csv;charset=utf-8;'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }
  function summarize(rows){ const byOffice=new Map(), byStaff=new Map(), byCat=new Map(); let total=0; for(const r of rows){ const ms=Number(r.durationMs)||0; total+=ms; byOffice.set(r.office,(byOffice.get(r.office)||0)+ms); byStaff.set(r.user,(byStaff.get(r.user)||0)+ms); byCat.set(r.category,(byCat.get(r.category)||0)+ms); } return {total,byOffice,byStaff,byCat}; }
  async function load(){ const from=els.fromDate.value, to=els.toDate.value, office=els.office.value; const key=localStorage.getItem('opsTracker.adminKey')||''; const url=new URL(CONFIG.SHEETS.WEBAPP_URL); url.searchParams.set('from', from); url.searchParams.set('to', to); if(office) url.searchParams.set('office', office); if(key) url.searchParams.set('key', key);
    const res=await fetch(url.toString(), { method:'GET' }); if(!res.ok){ alert('Failed to load from Google Apps Script. Check WEBAPP_URL and script.'); return; } const rows=await res.json();
    els.tableBody.innerHTML=''; rows.sort((a,b)=> (a.date+a.start).localeCompare(b.date+b.start)); for(const r of rows){ const tr=document.createElement('tr'); tr.innerHTML=`<td>${r.date}</td><td>${r.user}</td><td>${r.office}</td><td>${r.agency||''}</td><td>${r.start}</td><td>${r.end}</td><td>${fmtDuration(Number(r.durationMs)||0)}</td><td>${r.category}</td><td>${r.client||''}</td><td>${r.location||''}</td><td>${r.notes||''}</td>`; els.tableBody.appendChild(tr); }
    const s=summarize(rows); els.totals.innerHTML=''; els.totals.appendChild(pill('Total', fmtDuration(s.total))); els.byOffice.innerHTML=''; [...s.byOffice.entries()].sort((a,b)=>b[1]-a[1]).forEach(([k,v])=> els.byOffice.appendChild(pill(k, fmtDuration(v)))); els.byStaff.innerHTML=''; [...s.byStaff.entries()].sort((a,b)=>b[1]-a[1]).forEach(([k,v])=> els.byStaff.appendChild(pill(k, fmtDuration(v)))); els.byCategory.innerHTML=''; [...s.byCat.entries()].sort((a,b)=>b[1]-a[1]).forEach(([k,v])=> els.byCategory.appendChild(pill(k, fmtDuration(v))));
    els.exportCsv.onclick=function(){ const header=['date','staff','office','agency','start','end','duration_hhmmss','category','client','location','notes','created_at','id']; const rowsOut=[header]; for(const r of rows){ rowsOut.push([r.date,r.user,r.office,r.agency||'',r.start,r.end,fmtDuration(Number(r.durationMs)||0),r.category,r.client||'',r.location||'',r.notes||'',r.createdAt||'',r.id||'']); } downloadCsv(`ops-tracker-admin-${from}-to-${to}.csv`, rowsOut); };
  }
  els.saveKey.addEventListener('click', ()=>{ localStorage.setItem('opsTracker.adminKey', els.adminKey.value); alert('Admin key saved for this browser.'); });
  els.loadBtn.addEventListener('click', load);
})();