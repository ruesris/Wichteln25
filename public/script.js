function $id(id){ return document.getElementById(id); }

// Schneeflocken (keine Bilder)
function createSnow() {
  const container = $id('snow');
  for (let i=0;i<60;i++){
    const f = document.createElement('div');
    f.className='flake';
    f.textContent='❄';
    f.style.left = Math.random()*100+'vw';
    f.style.fontSize = (8 + Math.random()*16)+'px';
    f.style.animationDuration = (5 + Math.random()*6)+'s';
    f.style.opacity = 0.6 + Math.random()*0.4;
    container.appendChild(f);
  }
}
createSnow();

// Register
$id('registerBtn').addEventListener('click', async ()=>{
  const name = $id('name').value.trim();
  const address = $id('address').value.trim();
  if(!name || !address){ $id('regMsg').textContent='Bitte alle Felder ausfüllen.'; return; }

  const res = await fetch('/api/register', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ name, address })
  });
  const data = await res.json();
  if (data.ok) {
    $id('regMsg').textContent = 'Eingetragen! Deine ID:';
    $id('yourId').textContent = data.id;
  } else {
    $id('regMsg').textContent = data.message || 'Fehler';
  }
});

// Show my person
$id('showBtn').addEventListener('click', async ()=>{
  const id = $id('idQuery').value.trim();
  if(!id){ $id('result').textContent='Bitte ID eingeben.'; return; }
  const res = await fetch('/api/result?id=' + encodeURIComponent(id));
  const d = await res.json();
  if (!d.ok) $id('result').textContent = d.message;
  else $id('result').textContent = `${d.name} — ${d.address}`;
});

// Admin login
$id('adminLoginBtn').addEventListener('click', async ()=>{
  const pw = $id('adminPw').value;
  if (!pw) return alert('Admin Passwort eingeben');
  const res = await fetch('/api/admin?pw=' + encodeURIComponent(pw));
  const d = await res.json();
  if (!d.ok) return alert('Falsches Passwort');
  $id('adminControls').style.display = 'block';
  showUsers(d.users, pw);
});

function showUsers(users, pw){
  const list = $id('adminList');
  list.innerHTML = '';
  users.forEach(u=>{
    const el = document.createElement('div');
    el.style.margin='6px 0';
    el.style.padding='6px';
    el.style.background='rgba(255,255,255,0.03)';
    el.textContent = `${u.name} — ${u.address}  (id: ${u.id}) `;
    const del = document.createElement('button');
    del.textContent = 'Löschen';
    del.style.marginLeft = '8px';
    del.onclick = async ()=>{
      if(!confirm('Wirklich löschen?')) return;
      const r = await fetch(`/api/admin/delete?pw=${encodeURIComponent(pw)}&id=${encodeURIComponent(u.id)}`, { method:'DELETE' });
      const j = await r.json();
      if (j.ok) { el.remove(); alert('Gelöscht'); }
      else alert('Fehler beim Löschen');
    };
    el.appendChild(del);
    list.appendChild(el);
  });
}

// draw all
$id('drawAllBtn').addEventListener('click', async ()=>{
  const pw = $id('adminPw').value;
  if (!pw) return alert('Admin Passwort eingeben');
  const res = await fetch('/api/admin/drawall?pw=' + encodeURIComponent(pw));
  const d = await res.json();
  alert(d.message || (d.ok ? 'Fertig' : 'Fehler'));
});

// reload users
$id('reloadBtn').addEventListener('click', async ()=>{
  const pw = $id('adminPw').value;
  if (!pw) return alert('Admin Passwort eingeben');
  const res = await fetch('/api/admin?pw=' + encodeURIComponent(pw));
  const d = await res.json();
  if (d.ok) showUsers(d.users, pw);
});
