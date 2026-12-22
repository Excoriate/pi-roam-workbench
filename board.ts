// Standalone Roam widget. State belongs to the session item, never to this plugin.
export const board = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Decision board</title>
<style>
:root {color-scheme:light dark; font: 15px/1.45 system-ui; --line:color-mix(in srgb, CanvasText 17%, transparent); --accent: light-dark(#06685c,#68dfcc)}
body {margin:auto; padding:clamp(12px,4vw,36px); max-width:760px}
h1 {font-size:1.45rem;letter-spacing:-.04em;margin:0} p {margin:.45rem 0 .85rem}
header {display:flex;align-items:center;justify-content:space-between;gap:8px}
small,p {color:color-mix(in srgb,CanvasText 75%,Canvas)}
input,select,textarea {font:inherit; width:100%; min-width:0; color:inherit; border:1px solid var(--line);border-radius:8px;background:Canvas;padding:.48rem;box-sizing:border-box}
textarea {resize:vertical} input:focus-visible,select:focus-visible,textarea:focus-visible {outline:2px solid var(--accent)}
section {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:1rem 0}
article {padding:10px;border-radius:12px;border:1px solid var(--line)}
output {display:block;font-size:1.35rem;font-weight:650;font-variant-numeric:tabular-nums;margin-top:.4rem;color:var(--accent)}
.track {height:7px;background:var(--line);border-radius:8px;overflow:hidden;margin:.5rem 0}
.track div {height:100%;background:var(--accent)}
#result {font-weight:550;overflow-wrap:anywhere}
#grid {display:grid;grid-template-columns:minmax(5rem,2fr) repeat(3,minmax(3rem,1fr));gap:6px;align-items:center;margin-bottom:1rem}
#grid small {font-size:.77rem} #grid select {padding-inline:.25rem}
</style>
<header><h1>Decision board</h1><small id="save" role="status">Connecting…</small></header>
<p>Compare two choices. Higher is better. A blank score stays unknown.</p>
<input data-key="question" aria-label="Decision" placeholder="What are you deciding?" maxlength="180">
<section>
<article><input aria-label="Option A" data-key="a" placeholder="Option A" maxlength="60"><output id="score-a"></output><div class="track"><div id="bar-a"></div></div><small>A · out of 100</small></article>
<article><input aria-label="Option B" data-key="b" placeholder="Option B" maxlength="60"><output id="score-b"></output><div class="track"><div id="bar-b"></div></div><small>B · out of 100</small></article>
</section>
<div id="result" aria-live="polite"></div>
<p>Weight each factor from 0 to 5. Zero skips a row. Rate each choice from 1 to 5.</p>
<div id="grid"><small>Factor</small><small>Weight</small><small>A</small><small>B</small></div>
<textarea data-key="notes" rows="3" maxlength="4000" aria-label="Assumptions" placeholder="Deal-breakers, sources and assumptions to check…"></textarea>
<p>Saved in this session. To get a second opinion, mention this board with @ in chat and choose Challenge my take.</p>
<script>
const byId = id => document.getElementById(id);
const factors = ['Fit','Affordability','Time saved','Flexibility'];
const defaults = {};
for (let i=0; i<4; i++) {
  for (const key of ['factor','weight','a','b']) {
    const field = document.createElement(key==='factor' ? 'input' : 'select');
    field.dataset.key = key+i;
    field.setAttribute('aria-label',({factor:'Factor',weight:'Weight',a:'Score A',b:'Score B'})[key]+' '+(i+1));
    if (key==='factor') {field.maxLength=60; defaults[key+i]=factors[i]}
    else {
      const weight = key==='weight';
      defaults[key+i]=weight?'1':'';
      field.add(new Option(weight?'0':'?',weight?'0':''));
      for(let j=1;j<=5;j++) field.add(new Option(String(j),String(j)));
    }
    byId('grid').append(field);
  }
}
function bounds(s, option) {
  let total=0, low=0, high=0;
  for (let i=0;i<4;i++) {
    const w=Number(s['weight'+i]);
    const n=Number(s[option+i]);
    if (!Number.isInteger(w) || w<0 || w>5) return null;
    const known=Number.isInteger(n) && n>=1 && n<=5;
    low+=w*(known?n:1);
    high+=w*(known?n:5);
    total+=w;
  }
  return total ? [low*20/total,high*20/total] : null;
}
function draw(s) {
  const ranges = ['a','b'].map(key=>{
    const range = bounds(s,key);
    byId('score-'+key).textContent=range ? [...new Set(range.map(v=>Number(v.toFixed(1))))].join('–') : '—';
    byId('bar-'+key).style.width=(range?range[0]:0)+'%';
    return range;
  });
  const [a,b]=ranges;
  byId('result').textContent=!a || !b ? 'Set at least one positive weight.'
    : a[0]>b[1] ? (s.a || 'A')+' leads on these scores.'
    : b[0]>a[1] ? (s.b || 'B')+' leads on these scores.'
    : a[0]===a[1] && b[0]===b[1] ? 'Tied. Which constraint matters most?'
    : 'Open question. Missing scores could change the result.';
}
const fields = Array.from(document.querySelectorAll('[data-key]'));
let failed=false;
for (const el of fields) {
  el.disabled=true;
  el.oninput=async()=>{
    const value=el.value;
    try {await pi.state.change(draft=>{draft[el.dataset.key]=value})}
    catch {failed=true; byId('save').textContent='Save failed. Reopen to check.'}
  };
}
pi.state.watch((state,{pending})=>{
  const values={};
  for (const el of fields) {
    const key=el.dataset.key, value=state[key] ?? defaults[key] ?? '';
    el.disabled=false;
    const next=typeof value==='string'?value:'';
    if(el.value!==next) el.value=next;
    values[key]=el.value;
  }
  draw(values);
  if (!failed) byId('save').textContent=pending?'Saving…':'Saved';
});
</script></html>`;
