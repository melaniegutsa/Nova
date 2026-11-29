// A plain page for Mel to see the names players typed and remove any that aren't OK.
export const adminPage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Nova names</title>
<style>
:root{--bg:#f7f3ff;--ink:#2A1650;--soft:#6b5a8e;--card:#fff;--line:#e4dcf5;--warn:#b4235a}
@media (prefers-color-scheme:dark){:root{--bg:#160c2c;--ink:#efe8ff;--soft:#b7a8d8;--card:#22143f;--line:#3a2a5e;--warn:#ff7aa8}}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,sans-serif}
main{max-width:640px;margin:0 auto;padding:24px 16px}h1{font-size:22px;margin:0 0 4px}p{color:var(--soft);margin:0 0 16px}
form{display:flex;gap:8px;margin-bottom:16px}input{flex:1;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);font:inherit}
button{padding:10px 14px;border:0;border-radius:10px;background:var(--ink);color:var(--bg);font:inherit;cursor:pointer}
ul{list-style:none;padding:0;margin:0}li{display:flex;align-items:center;gap:12px;padding:12px;background:var(--card);border:1px solid var(--line);border-radius:12px;margin-bottom:8px}
li b{flex:1;overflow-wrap:anywhere}li small{color:var(--soft)}li button{background:transparent;color:var(--warn);border:1px solid var(--warn)}
</style></head><body><main>
<h1>Nova names</h1><p>Names players typed themselves, newest first. Removing one gives that player a new made-up name.</p>
<form id="f"><input id="k" type="password" placeholder="Admin key" autocomplete="current-password"><button>Show names</button></form>
<p id="t"></p><ul id="l"></ul></main>
<script>
const $=s=>document.querySelector(s);let key='';
const call=(m,b)=>fetch('/api/admin/names',{method:m,headers:{'x-admin-key':key,'content-type':'application/json'},body:b?JSON.stringify(b):undefined}).then(r=>r.json());
async function show(){const d=await call('GET');if(d.error){$('#t').textContent=d.error;return}
$('#t').textContent=d.totals.players+' players, '+(d.totals.on_board||0)+' on the leaderboard. '+d.names.length+' typed names.';
$('#l').replaceChildren(...d.names.map(n=>{const li=document.createElement('li');const b=document.createElement('b');b.textContent=n.name;
const s=document.createElement('small');s.textContent=n.points+' pts \\u00b7 '+new Date(n.updated).toLocaleDateString('en-NZ');
const x=document.createElement('button');x.textContent='Remove';x.onclick=async()=>{const r=await call('POST',{id:n.id});if(r.ok){b.textContent=r.name+' (was '+n.name+')';x.remove()}};
li.append(b,s,x);return li}))}
$('#f').onsubmit=e=>{e.preventDefault();key=$('#k').value.trim();show()};
</script></body></html>`;
