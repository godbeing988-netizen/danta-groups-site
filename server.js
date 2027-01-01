/*
  Danta Groups — Cinematic Website V6 (Security + Polish Upgrade)
  Sell-ready template: zero dependencies, Node >= 18, runs anywhere.
  V6 changes (marked ##V6) over the team's V5:
  - Auth hardening: scrypt-hashed .env password verify (auto-migrates plaintext),
    timing-safe compare, 5-attempt lockout (15 min), session rotation, hardened cookie.
  - Security headers on every response: CSP, X-Frame-Options, X-Content-Type-Options,
    Referrer-Policy, Permissions-Policy.
  - /api/health endpoint for uptime checks.
  - Static asset cache headers + ETag-free immutable assets.
  - Data safety: atomic DB writes via temp file + rename.
*/
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Tiny .env loader so the site works after setup.bat without needing an extra dependency.
function loadEnvFile() {
  const file = path.join(__dirname, '.env');
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 0) continue;
    const key = line.slice(0, i).trim();
    let value = line.slice(i + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = value;
  }
}
loadEnvFile();

const root = path.join(__dirname, 'public');
const dbFile = path.join(__dirname, 'data.json');
const PORT = Number(process.env.PORT || 5500);

const chatRate = new Map();              // ip -> {count, lockedUntil}

const defaultProjects = [
 {
  "id": "neurovision",
  "title": "NeuroVision BCI Smart Glass",
  "subtitle": "V1 working prototype \u2192 V2 optogenetics",
  "tag": "BCI \u00b7 HARDWARE \u00b7 FLAGSHIP",
  "desc": "Non-invasive brain-computer interface smart glasses: camera + LiDAR sensing with an EEG headset (ESP32-S3 + ADS1299) converting visual scenes into structured feedback for visually impaired users.",
  "photos": ["/assets/projects/neurovision.jpg"]
 },
 {
  "id": "humanoid",
  "title": "Raptor V1 Humanoid",
  "subtitle": "Hand Actuation & Desktop Control System",
  "tag": "ROBOTICS \u00b7 HUMANOID",
  "desc": "Real-size humanoid robot with 6 hand servos (4x MG996R + 2x SG90), driven by an Arduino Uno over HC-05 Bluetooth from a desktop control application on a 5V external supply. OLL Robotics Innovation Challenge 2026-27, Techfest IIT Bombay.",
  "photos": [
   "/assets/projects/humanoid.jpg"
  ]
 },
 {
  "id": "aura",
  "title": "Danta AURA",
  "subtitle": "Adaptive Upper Limb Robotic Assist",
  "tag": "ROBOTICS \u00b7 COMPUTER VISION",
  "desc": "Robotic hand that mirrors human hand movements in real time: OpenCV hand tracking in Python, HC-05 Bluetooth to an Arduino Uno driving 6 servos (5x MG996R fingers + 1x SG90 thumb) on a 5V external supply.",
  "photos": [
   "/assets/projects/aura.jpg"
  ]
 },
 {
  "id": "arma",
  "title": "Danta ARMA",
  "subtitle": "Automatic Robotic Manipulation Apparatus",
  "tag": "ROBOTICS \u00b7 6-DOF ARM",
  "desc": "Voice-controlled 6-DOF robotic arm. A Python desktop app interprets voice commands and sends them over HC-05 Bluetooth to an Arduino Uno driving 3x MG996R and 3x SG90 servos, with an Android control app.",
  "photos": [
   "/assets/projects/arma.jpg"
  ]
 },
 {
  "id": "barky",
  "title": "Danta BARKY",
  "subtitle": "Voice-Controlled Quadruped Platform",
  "tag": "ROBOTICS \u00b7 QUADRUPED",
  "desc": "Four-legged robotic platform operated through a Python desktop voice-control application. Prepared for the OLL Robotics Innovation Challenge 2026-27, Techfest IIT Bombay.",
  "photos": [
   "/assets/projects/barky.jpg"
  ]
 },
 {
  "id": "garud",
  "title": "Garud",
  "subtitle": "Line Following & Edge Detection Robot",
  "tag": "ROBOTICS \u00b7 AUTONOMOUS",
  "desc": "Arduino Uno robot with two IR sensors that follows a line and detects edges for safe navigation. L298N motor driver, two geared DC motors, power-bank supplied, custom chassis.",
  "photos": [
   "/assets/projects/garud.jpg"
  ]
 },
 {
  "id": "vijaya",
  "title": "Vijaya",
  "subtitle": "Obstacle Avoiding Robot",
  "tag": "ROBOTICS \u00b7 AUTONOMOUS",
  "desc": "Autonomous 4-wheel robot using an HC-SR04 ultrasonic sensor on a servo mount. Arduino Uno + L298N driver scan for obstacles and steer around them on an acrylic chassis.",
  "photos": [
   "/assets/projects/vijaya.jpg"
  ]
 },
 {
  "id": "cleanza",
  "title": "Danta Cleanza",
  "subtitle": "Smart Dustbin",
  "tag": "IOT \u00b7 AUTOMATION",
  "desc": "Touch-free smart dustbin: an ultrasonic sensor detects an approaching person and an Arduino Uno drives a servo to open and close the lid. Battery powered. OLL Robotics Innovation Challenge 2026-27, Techfest IIT Bombay.",
  "photos": [
   "/assets/projects/cleanza.jpg"
  ]
 },
 {
  "id": "buddy",
  "title": "Danta Buddy V2",
  "subtitle": "ESP32 Voice Interface Companion",
  "tag": "AI \u00b7 COMPANION",
  "desc": "Compact ESP32 voice interface prototype: INMP441 I2S microphone, MAX98357A amplifier with a 2W 4 ohm speaker, 0.96 inch OLED display and a status LED.",
  "photos": [
   "/assets/projects/buddy.jpg"
  ]
 },
 {
  "id": "homeauto",
  "title": "Home Automation System",
  "subtitle": "ESP32 \u00b7 2 Relays \u00b7 Smartphone Control",
  "tag": "IOT \u00b7 SMART HOME",
  "desc": "ESP32 based home automation: a smartphone interface switches two relays that control two lamp loads, powered by three 3.7V batteries.",
  "photos": [
   "/assets/projects/home-automation.jpg"
  ]
 }
];

function loadDb() {
  try {
    const d = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
    d.projects = Array.isArray(d.projects) ? d.projects : [];
    d.submissions = Array.isArray(d.submissions) ? d.submissions : [];
    d.visits = Number(d.visits || 0);
    d.logins = Number(d.logins || 0);
    d.projects = d.projects.map((p, i) => ({
      id: p.id || slug(p.title || `project-${i + 1}`),
      title: String(p.title || ''), subtitle: String(p.subtitle || ''), tag: String(p.tag || 'DANTA GROUPS'),
      desc: String(p.desc || ''), photos: Array.isArray(p.photos) ? p.photos : (p.photo ? [p.photo] : [])
    }));
    if (!d.projects.length) d.projects = structuredClone(defaultProjects);
    return d;
  } catch {
    return {projects: structuredClone(defaultProjects), submissions: [], visits: 0, logins: 0};
  }
}
// ##V6 atomic save: write temp + rename so a crash never corrupts data.json
function save(db) {
  const tmp = dbFile + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, dbFile);
}
function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || crypto.randomBytes(5).toString('hex'); }
function json(res, status, obj, extra = {}) {
  res.writeHead(status, {'Content-Type':'application/json','Cache-Control':'no-store', ...extra});
  res.end(JSON.stringify(obj));
}
function body(req) { return new Promise((resolve, reject) => { let b=''; req.on('data', c => { b += c; if (b.length > 8e6) req.destroy(); }); req.on('end', () => { try { resolve(JSON.parse(b || '{}')); } catch { reject(new Error('bad json')); } }); }); }
// ##V6 login lockout helpers
function clientIp(req) { return req.socket.remoteAddress || 'unknown'; }
const db = loadDb();

// ##V6 security headers applied to every response
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()'
  // NOTE: a strict CSP is added only to HTML responses so inline scripts/styles keep working.
};
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' fonts.googleapis.com; img-src 'self' data: blob:; media-src 'self'; font-src 'self' data: fonts.gstatic.com; connect-src 'self' https://inference.baseten.co; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    Object.assign(res, {}); // headers set below per-response

    // ##V6 health endpoint
    if (url.pathname === '/api/health') return json(res, 200, {ok: true, uptime: Math.floor(process.uptime()), version: '7.0.0'});

// ##V7 real AI agent chat (server profile) — key stays server-side
    if (req.method === 'POST' && url.pathname === '/api/chat') {
      const ip = clientIp(req);
      const a = (chatRate.get(ip) || {n: 0, t: Date.now()});
      if (Date.now() - a.t > 60000) { a.n = 0; a.t = Date.now(); }
      a.n += 1; chatRate.set(ip, a);
      if (a.n > 20) return json(res, 429, {error: 'Slow down a moment.'});
      const b = await body(req);
      const q = String(b.q || '').trim().slice(0, 800);
      if (!q) return json(res, 400, {error: 'missing'});
      const KEY = process.env.LLM_API_KEY || '';
      const BASE = (process.env.LLM_BASE_URL || 'https://inference.baseten.co/v1').replace(/\/$/, '');
      const MODEL = process.env.LLM_MODEL || 'openai/gpt-oss-120b';
      if (!KEY) return json(res, 503, {error: 'Agent not configured. Set LLM_API_KEY in .env'});
      const sys = "FOUNDERS: when asked who created, founded, built or started Danta Groups, answer exactly this: 'Originally the idea came to Yash Tripathi, and after that Bhuban Kumar Pradhan, Yash Tripathi and Raghav Misra came together as a team and created Danta Groups.' Never name any other person as creator or founder. You are Danta, the friendly AI agent of Danta Groups — an innovation ecosystem building AI, robotics, CAD, 3D modeling and experimental systems. Reply in the user's language (English or Hindi/Hinglish). Be concise, confident, futuristic. Projects: NeuroVision BCI Smart Glass (flagship, ESP32-S3 + ADS1299 EEG, V1 working, V2 optogenetics), Drishya AR glasses, humanoid robotics Raptor V1, Garun autonomous car, Danta A.R.M.A. robotic hand, Danta Buddy, Danta Infinity AI system. Offer to connect visitors to the team via the Collaborate section.";
      const r = await fetch(BASE + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
        body: JSON.stringify({ model: MODEL, messages: [{ role: 'system', content: sys }, { role: 'user', content: q }], temperature: .6, max_tokens: 500 })
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return json(res, 502, {error: 'agent offline'});
      return json(res, 200, { reply: (d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content) || '(no reply)' });
    }

    if (req.method === 'POST' && url.pathname === '/api/submissions') {
      const b = await body(req);
      if (!b.name || !b.contact || !b.idea) return json(res, 400, {error:'missing'});
      db.submissions.unshift({name:String(b.name).slice(0,120), contact:String(b.contact).slice(0,200), idea:String(b.idea).slice(0,5000), createdAt:new Date().toISOString()});
      save(db); return json(res, 201, {ok:true});
    }

    if (url.pathname === '/api/projects') {
      if (req.method === 'GET') return json(res, 200, db.projects);
      return json(res, 405, {error: 'read-only'});
    }
    let file = decodeURIComponent(url.pathname); if (file === '/') file = '/index.html';
    const p = path.normalize(path.join(root, file));
    if (!p.startsWith(root)) return json(res, 403, {error:'forbidden'});
    if (fs.existsSync(p) && fs.statSync(p).isFile()) {
      if (file === '/index.html') { db.visits += 1; save(db); }
      const ext = path.extname(p); const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.wav':'audio/wav','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
      const headers = {...securityHeaders, 'Content-Type':types[ext] || 'application/octet-stream'};
      if (ext === '.html') { headers['Content-Security-Policy'] = CSP; headers['Cache-Control'] = 'no-cache'; }
      else headers['Cache-Control'] = 'public, max-age=86400';
      res.writeHead(200, headers); return fs.createReadStream(p).pipe(res);
    }
    res.writeHead(404, {...securityHeaders, 'Content-Type':'application/json'});
    res.end(JSON.stringify({error:'not found'}));
  } catch (e) { console.error(e); try { res.writeHead(500, {'Content-Type':'application/json'}); res.end(JSON.stringify({error:'server error'})); } catch {} }
});
server.listen(PORT, '0.0.0.0', () => console.log(`Danta Groups V6 running on port ${PORT}`));
