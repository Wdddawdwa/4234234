const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const SANCTIONS_FILE = path.join(__dirname, '..', 'sanctions.json');

function loadSanctions() {
  try {
    if (fs.existsSync(SANCTIONS_FILE)) {
      return JSON.parse(fs.readFileSync(SANCTIONS_FILE, 'utf8'));
    }
  } catch (e) {
    console.error('Fehler beim Laden von sanctions.json:', e.message);
  }
  return {};
}

function saveSanctions(data) {
  try {
    fs.writeFileSync(SANCTIONS_FILE, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error('Fehler beim Speichern von sanctions.json:', e.message);
  }
}

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);

  // Serve HTML
  if (req.method === 'GET' && parsed.pathname === '/') {
    const html = `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Sanction Bot Demo</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:system-ui,-apple-system,Segoe UI,Arial;background:#f5f7fb;padding:20px;line-height:1.6}
    h1{color:#333;margin-bottom:8px}
    p{color:#666;margin-bottom:20px}
    .card{background:#fff;border-radius:8px;padding:16px;margin:12px 0;box-shadow:0 2px 6px rgba(0,0,0,.08)}
    .meta{display:flex;gap:16px;margin-bottom:12px;flex-wrap:wrap}
    .meta>div{display:flex;align-items:center;gap:4px}
    .reason{margin:8px 0;color:#555}
    .actions{margin-top:12px}
    .actions button{padding:8px 16px;border:none;border-radius:4px;cursor:pointer;font-size:14px;margin-right:8px;transition:opacity .2s}
    .actions button:hover{opacity:.85}
    .btn-pay{background:#43b581;color:#fff}
    .btn-remove{background:#f04747;color:#fff}
    .empty{text-align:center;padding:40px;color:#999}
  </style>
</head>
<body>
  <h1>📋 Sanction Bot — Demo-Modus</h1>
  <p>Dies ist eine lokale Demo-Oberfläche ohne Discord-Token. Buttons simulieren "Als bezahlt markieren" und "Entfernen".</p>
  <div id="list">Lade...</div>
  <script>
    async function fetchSanctions(){
      const res=await fetch('/api/sanctions');
      if(!res.ok)return[];
      return res.json();
    }
    function makeCard(s){
      const div=document.createElement('div');
      div.className='card';
      const paid=s.paid?'✅ Bezahlt':'❌ Offen';
      div.innerHTML=\`<div class="meta"><div><strong>\${s.userName}</strong></div><div>💰 \${s.price}</div><div>\${paid}</div></div>
        <div class="reason">📝 \${s.reason||''}</div>
        <div class="actions">
          <button class="btn-pay" data-id="\${s.id}">✅ Als bezahlt markieren</button>
          <button class="btn-remove" data-id="\${s.id}">🗑️ Entfernen</button>
        </div>\`;
      return div;
    }
    async function refresh(){
      const list=document.getElementById('list');
      list.innerHTML='Lade...';
      const items=await fetchSanctions();
      if(items.length===0){list.innerHTML='<div class="empty">Keine Sanktionen aktiv.</div>';return;}
      list.innerHTML='';
      items.forEach(s=>{
        const c=makeCard(s);
        list.appendChild(c);
      });
      document.querySelectorAll('.btn-pay').forEach(b=>b.onclick=async(e)=>{
        const id=e.target.dataset.id;
        await fetch('/api/pay',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})});
        refresh();
      });
      document.querySelectorAll('.btn-remove').forEach(b=>b.onclick=async(e)=>{
        const id=e.target.dataset.id;
        await fetch('/api/remove',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})});
        refresh();
      });
    }
    window.addEventListener('load',()=>refresh());
  </script>
</body>
</html>`;
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }

  // API: Get sanctions
  if (req.method === 'GET' && parsed.pathname === '/api/sanctions') {
    const data = loadSanctions();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(Object.values(data)));
    return;
  }

  // API: Mark as paid
  if (req.method === 'POST' && parsed.pathname === '/api/pay') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const { id } = JSON.parse(body || '{}');
        const data = loadSanctions();
        if (data[id]) {
          data[id].paid = true;
          data[id].paidAt = new Date().toISOString();
          saveSanctions(data);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true }));
        } else {
          res.writeHead(404);
          res.end('not found');
        }
      } catch (e) {
        res.writeHead(400);
        res.end('bad request');
      }
    });
    return;
  }

  // API: Remove sanction
  if (req.method === 'POST' && parsed.pathname === '/api/remove') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const { id } = JSON.parse(body || '{}');
        const data = loadSanctions();
        if (data[id]) {
          delete data[id];
          saveSanctions(data);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true }));
        } else {
          res.writeHead(404);
          res.end('not found');
        }
      } catch (e) {
        res.writeHead(400);
        res.end('bad request');
      }
    });
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
});

const PORT = process.env.DEMO_PORT || 3000;
server.listen(PORT, () => {
  console.log(`\n✅ Demo-Server läuft unter: http://localhost:${PORT}`);
  console.log(`   Zeigt aktuelle Sanktionen und simuliert Button-Aktionen.`);
  console.log(`   Kein Discord-Token nötig. Strg+C zum Beenden.\n`);
});
