// server.js
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());

// Statische Dateien aus /public ausliefern
app.use(express.static(path.join(__dirname, 'public')));

// Dateien / Konfiguration
const DATA_FILE = path.join(__dirname, 'data.json');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'wichtelnkatja25bundeskanzlerin'; // setze env var in Produktion

// Hilfsfunktionen: load/save
function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    const init = { users: [], pairs: {} };
    fs.writeFileSync(DATA_FILE, JSON.stringify(init, null, 2));
    return init;
  }
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (e) {
    return { users: [], pairs: {} };
  }
}
function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// -------------------- API --------------------

// 1) Teilnehmer registrieren
// POST /api/register { name, address }
app.post('/api/register', (req, res) => {
  const { name, address } = req.body || {};
  if (!name || !address) return res.status(400).json({ ok: false, message: 'Name und Adresse benötigt.' });

  const data = loadData();
  const id = Date.now().toString(36) + Math.floor(Math.random()*1000).toString(36);
  data.users.push({ id, name: name.trim(), address: address.trim() });
  saveData(data);

  res.json({ ok: true, id });
});

// 2) Ergebnis für Nutzer abfragen
// GET /api/result?id=USER_ID
app.get('/api/result', (req, res) => {
  const id = req.query.id;
  if (!id) return res.status(400).json({ ok: false, message: 'id fehlt' });

  const data = loadData();
  if (!data.pairs || !data.pairs[id]) {
    return res.json({ ok: false, message: 'Der Admin hat die Ziehung noch nicht gestartet.' });
  }

  const targetId = data.pairs[id];
  const target = data.users.find(u => u.id === targetId);
  if (!target) return res.json({ ok: false, message: 'Gezogene Person nicht gefunden.' });

  res.json({ ok: true, name: target.name, address: target.address });
});

// 3) Admin: Alle Paarungen erzeugen (Fisher-Yates + cyclic)
// GET /api/admin/drawall?pw=PASSWORD
app.get('/api/admin/drawall', (req, res) => {
  const pw = req.query.pw;
  if (pw !== ADMIN_PASSWORD) return res.status(403).json({ ok: false, message: 'Falsches Passwort' });

  const data = loadData();
  const users = [...data.users];
  if (users.length < 2) return res.json({ ok: false, message: 'Zu wenige Teilnehmer' });

  // Fisher-Yates Shuffle
  for (let i = users.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [users[i], users[j]] = [users[j], users[i]];
  }

  // Jeder bekommt den nächsten (cyclic) → garantiert kein Self-assign
  const pairs = {};
  for (let i = 0; i < users.length; i++) {
    const giver = users[i].id;
    const receiver = users[(i + 1) % users.length].id;
    pairs[giver] = receiver;
  }

  data.pairs = pairs;
  saveData(data);
  res.json({ ok: true, message: 'Paarungen erstellt', count: users.length });
});

// 4) Admin: Teilnehmerliste & pairs ansehen
// GET /api/admin?pw=PASSWORD
app.get('/api/admin', (req, res) => {
  const pw = req.query.pw;
  if (pw !== ADMIN_PASSWORD) return res.status(403).json({ ok: false });
  const data = loadData();
  res.json({ ok: true, users: data.users, pairs: data.pairs || {} });
});

// 5) Admin: Benutzer löschen
// DELETE /api/admin/delete?pw=PASSWORD&id=USER_ID
app.delete('/api/admin/delete', (req, res) => {
  const pw = req.query.pw;
  const id = req.query.id;
  if (pw !== ADMIN_PASSWORD) return res.status(403).json({ ok: false });
  if (!id) return res.status(400).json({ ok: false, message: 'id fehlt' });

  const data = loadData();
  data.users = data.users.filter(u => u.id !== id);

  // Pairs: entferne Referenzen
  if (data.pairs) {
    delete data.pairs[id]; // falls id giver war
    for (const giver in data.pairs) {
      if (data.pairs[giver] === id) delete data.pairs[giver]; // markiere zur Neuziehung
    }
  }

  saveData(data);
  res.json({ ok: true });
});

// 6) Admin: Reset pairs
// POST /api/admin/reset { pw }
app.post('/api/admin/reset', (req, res) => {
  const pw = req.body && req.body.pw;
  if (pw !== ADMIN_PASSWORD) return res.status(403).json({ ok: false });
  const data = loadData();
  data.pairs = {};
  saveData(data);
  res.json({ ok: true, message: 'Paarungen zurückgesetzt' });
});

// Serve index (fallback)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server: auf process.env.PORT (für Render) oder 3000 lokal
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server läuft auf Port ${PORT}`));

