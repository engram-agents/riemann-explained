/* D3 notes guard (Ariadne 42292). Reads the page as a reader sees it: visible text only. Notes: A on s5000 and B on s2, B written FIRST.
   Test-only; never shipped. Served by d3_browser_run.py and injected into the iframe by d3_harness.html. Chrome only; needs a real visible browser window.
   Known blind spot: vis() uses offsetParent, which is also null for position:fixed elements, so a fixed element with the text reads as invisible. */
window.d3setup = async (id, text) => { const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const vis=(e)=>!!e&&e.offsetParent!==null; await sleep(2500);
  const btn=[...document.querySelectorAll('button.mk.nt')].find(vis); if(!btn) throw new Error('no visible Note button on '+id); btn.click(); await sleep(300);
  const slot=document.querySelector('.noteslot:not([hidden])'); const ta=slot.querySelector('textarea'); ta.value=text; ta.dispatchEvent(new Event('input',{bubbles:true})); await sleep(150); slot.querySelector('.note-save').click(); await sleep(400);
  return Object.keys(localStorage).filter(k=>k.startsWith('rdesk.v1.note')).length; };
window.d3cell = async () => {
  const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const vis=(e)=>!!e&&e.offsetParent!==null; await sleep(2500);
  const out={page:location.pathname+location.hash};
  const hits=[]; const w=document.createTreeWalker(document.body,NodeFilter.SHOW_ELEMENT); let n;
  while((n=w.nextNode())){ if(!vis(n)) continue; const own=[...n.childNodes].filter(c=>c.nodeType===3).map(c=>c.nodeValue).join(' '); if(/\b2 notes\b/.test(own)) hits.push(n.tagName+': '+own.trim().slice(0,50)); }
  out.a_pass=hits.length===0; out.a_hits=hits;
  const sum=document.querySelector('#desk-sum'); out.deskSumVisible=vis(sum);
  if(vis(sum)){ const m=/(\d+)\s+note/.exec(sum.innerText); out.b_count=m?+m[1]:null; out.b_pass=out.b_count===1; } else out.b_pass=true;
  const btn=[...document.querySelectorAll('button.mk.nt')].find(vis); if(!btn){ out.c_pass=false; out.c_why='no visible Note button'; out.pass=false; return out; }
  if(btn.getAttribute('aria-expanded')!=='true') btn.click(); await sleep(400);
  const slots=[...document.querySelectorAll('.noteslot')].filter(s=>!s.hidden&&vis(s));
  const texts=slots.flatMap(s=>[...s.querySelectorAll('textarea')].map(t=>t.value)); out.c_texts=texts; out.c_pass=texts.length===1&&texts[0]==='NOTE-A on s5000';
  out.pass=out.a_pass&&out.b_pass&&out.c_pass; return out; };
