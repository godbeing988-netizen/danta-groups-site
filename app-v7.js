/* ============================================================
   DANTA GROUPS V7 — WHITE EDITION interaction layer
   1. Pointer-reactive floating dot field (desktop + touch)
   2. Real AI agent chat (server /api/chat profile, Baseten demo fallback)
   3. Static project fallback: NeuroVision + Drishya + "More upcoming" card
   ============================================================ */

const vtReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const vtEsc = x => String(x ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));

/* ---------------- 1. POINTER-REACTIVE DOT FIELD ---------------- */
(function vtDots() {
  const cv = document.createElement('canvas');
  cv.id = 'vtDotField';
  cv.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;';
  document.body.prepend(cv);
  const ctx = cv.getContext('2d');
  let W, H, dots = [], ptr = { x: -9999, y: -9999, active: false };

  function size() {
    W = cv.width = innerWidth * devicePixelRatio;
    H = cv.height = innerHeight * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }
  size(); addEventListener('resize', size);

  const N = Math.min(110, Math.floor(innerWidth * innerHeight / 16000));
  const COLORS = ['37,99,235', '124,58,237', '6,182,212', '148,163,184'];
  for (let i = 0; i < N; i++) {
    dots.push({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25,
      r: 1.2 + Math.random() * 2.6, c: COLORS[i % 4], a: .18 + Math.random() * .3
    });
  }

  addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.active = true; }, { passive: true });
  addEventListener('pointerleave', () => { ptr.active = false; ptr.x = ptr.y = -9999; });
  addEventListener('touchstart', e => { const t = e.touches[0]; ptr.x = t.clientX; ptr.y = t.clientY; ptr.active = true; }, { passive: true });
  addEventListener('touchmove', e => { const t = e.touches[0]; ptr.x = t.clientX; ptr.y = t.clientY; }, { passive: true });
  addEventListener('touchend', () => { ptr.active = false; ptr.x = ptr.y = -9999; });

  function frame() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const R = 130; // pointer influence radius
    for (const d of dots) {
      if (ptr.active) {
        const dx = d.x - ptr.x, dy = d.y - ptr.y;
        const dist = Math.hypot(dx, dy);
        if (dist < R) {
          const f = (1 - dist / R);
          d.vx += (dx / (dist || 1)) * f * .18;
          d.vy += (dy / (dist || 1)) * f * .18;
        }
      }
      d.vx *= .985; d.vy *= .985;
      d.x += d.vx; d.y += d.vy;
      if (d.x < -20) d.x = innerWidth + 20; if (d.x > innerWidth + 20) d.x = -20;
      if (d.y < -20) d.y = innerHeight + 20; if (d.y > innerHeight + 20) d.y = -20;

      const near = ptr.active ? Math.max(0, 1 - Math.hypot(d.x - ptr.x, d.y - ptr.y) / R) : 0;
      const glow = d.a + near * .55;
      const rad = d.r + near * 1.6;
      if (near > .1) {
        ctx.beginPath();
        ctx.arc(d.x, d.y, rad * 3.2, 0, 7);
        ctx.fillStyle = `rgba(${d.c},${.05 + near * .1})`;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(d.x, d.y, rad, 0, 7);
      ctx.fillStyle = `rgba(${d.c},${glow})`;
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  if (!vtReduced) frame(); else {
    for (const d of dots) { ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fillStyle = `rgba(${d.c},${d.a})`; ctx.fill(); }
  }
})();

/* ---------------- 2. PROJECT FALLBACK (NeuroVision + Drishya + upcoming) ---------------- */
const vtDefaults = [
 {
  "id": "neurovision",
  "title": "NeuroVision BCI Smart Glass",
  "subtitle": "V1 working prototype \u2192 V2 optogenetics",
  "tag": "BCI \u00b7 HARDWARE \u00b7 FLAGSHIP",
  "img": "neurovision",
  "desc": "Non-invasive brain-computer interface smart glasses: camera + LiDAR sensing with an EEG headset (ESP32-S3 + ADS1299) converting visual scenes into structured feedback for visually impaired users."
 },
 {
  "id": "humanoid",
  "title": "Raptor V1 Humanoid",
  "subtitle": "Hand Actuation & Desktop Control System",
  "tag": "ROBOTICS \u00b7 HUMANOID",
  "img": "humanoid",
  "desc": "Real-size humanoid robot with 6 hand servos (4x MG996R + 2x SG90), driven by an Arduino Uno over HC-05 Bluetooth from a desktop control application on a 5V external supply. OLL Robotics Innovation Challenge 2026-27, Techfest IIT Bombay."
 },
 {
  "id": "palla",
  "title": "PALLA",
  "subtitle": "Non-invasive anaemia pre-screening, in the browser",
  "tag": "AI \u00b7 HEALTH TECH \u00b7 3D",
  "img": "palla",
  "link": "https://palla-anemia.surge.sh",
  "desc": "Browser-based anaemia pre-screening: a 3D body scan, then a phone photo of the eye, nail and palm is scored locally for redness, saturation and lightness. Weighted per site (eye 0.5, nail 0.3, palm 0.2) into a risk band with a live chart. No upload, no account, everything runs on the device."
 },
 {
  "id": "aura",
  "title": "Danta AURA",
  "subtitle": "Adaptive Upper Limb Robotic Assist",
  "tag": "ROBOTICS \u00b7 COMPUTER VISION",
  "img": "aura",
  "desc": "Robotic hand that mirrors human hand movements in real time: OpenCV hand tracking in Python, HC-05 Bluetooth to an Arduino Uno driving 6 servos (5x MG996R fingers + 1x SG90 thumb) on a 5V external supply."
 },
 {
  "id": "arma",
  "title": "Danta ARMA",
  "subtitle": "Automatic Robotic Manipulation Apparatus",
  "tag": "ROBOTICS \u00b7 6-DOF ARM",
  "img": "arma",
  "desc": "Voice-controlled 6-DOF robotic arm. A Python desktop app interprets voice commands and sends them over HC-05 Bluetooth to an Arduino Uno driving 3x MG996R and 3x SG90 servos, with an Android control app."
 },
 {
  "id": "barky",
  "title": "Danta BARKY",
  "subtitle": "Voice-Controlled Quadruped Platform",
  "tag": "ROBOTICS \u00b7 QUADRUPED",
  "img": "barky",
  "desc": "Four-legged robotic platform operated through a Python desktop voice-control application. Prepared for the OLL Robotics Innovation Challenge 2026-27, Techfest IIT Bombay."
 },
 {
  "id": "garud",
  "title": "Garud",
  "subtitle": "Line Following & Edge Detection Robot",
  "tag": "ROBOTICS \u00b7 AUTONOMOUS",
  "img": "garud",
  "desc": "Arduino Uno robot with two IR sensors that follows a line and detects edges for safe navigation. L298N motor driver, two geared DC motors, power-bank supplied, custom chassis."
 },
 {
  "id": "vijaya",
  "title": "Vijaya",
  "subtitle": "Obstacle Avoiding Robot",
  "tag": "ROBOTICS \u00b7 AUTONOMOUS",
  "img": "vijaya",
  "desc": "Autonomous 4-wheel robot using an HC-SR04 ultrasonic sensor on a servo mount. Arduino Uno + L298N driver scan for obstacles and steer around them on an acrylic chassis."
 },
 {
  "id": "cleanza",
  "title": "Danta Cleanza",
  "subtitle": "Smart Dustbin",
  "tag": "IOT \u00b7 AUTOMATION",
  "img": "cleanza",
  "desc": "Touch-free smart dustbin: an ultrasonic sensor detects an approaching person and an Arduino Uno drives a servo to open and close the lid. Battery powered. OLL Robotics Innovation Challenge 2026-27, Techfest IIT Bombay."
 },
 {
  "id": "buddy",
  "title": "Danta Buddy V2",
  "subtitle": "ESP32 Voice Interface Companion",
  "tag": "AI \u00b7 COMPANION",
  "img": "buddy",
  "desc": "Compact ESP32 voice interface prototype: INMP441 I2S microphone, MAX98357A amplifier with a 2W 4 ohm speaker, 0.96 inch OLED display and a status LED."
 },
 {
  "id": "homeauto",
  "title": "Home Automation System",
  "subtitle": "ESP32 \u00b7 2 Relays \u00b7 Smartphone Control",
  "tag": "IOT \u00b7 SMART HOME",
  "img": "home-automation",
  "desc": "ESP32 based home automation: a smartphone interface switches two relays that control two lamp loads, powered by three 3.7V batteries."
 }
];
const vtUpcoming = `
  <article class="project-card project-upcoming">
    <div class="project-media"><img src="/assets/projects/card-upcoming.jpg" alt="More upcoming Danta Groups projects" loading="lazy"><div class="media-count">IN PROGRESS</div></div>
    <div class="project-body">
      <div class="tag" style="color:var(--blue)">MORE UPCOMING PROJECTS</div>
      <h3>Under Construction</h3>
      <p>Humanoid robotics (Raptor V1), autonomous vehicles (Garun), robotic manipulation (A.R.M.A.), companion systems (Buddy) and the Infinity AI system are being documented for release. Watch this space.</p>
    </div>
  </article>`;

(async function vtProjectFallback() {
  const grid = document.querySelector('#projectsGrid');
  if (!grid) return;
  await new Promise(r => setTimeout(r, 1200));
  if (grid.children.length && !/No projects published/.test(grid.textContent)) {
    grid.insertAdjacentHTML('beforeend', vtUpcoming);
    return;
  }
  grid.innerHTML = vtDefaults.map((p, i) => `
    <article class="project-card" data-tilt>
      ${p.img ?  `<div class="project-media vt-zoom" data-full="/assets/projects/${p.img}.jpg" data-cap="${vtEsc(p.title)}"><img src="/assets/projects/card-${p.img}.jpg" alt="${vtEsc(p.title)}" loading="lazy"><div class="media-count">TAP FOR FULL SHEET</div></div>` : `<div class="project-media project-placeholder"><div class="placeholder-orb">VT</div><div class="media-count">BUILD VISUAL</div></div>`}
      <div class="project-body">
        <div class="tag">BUILD ${String(i + 1).padStart(2, '0')} // ${vtEsc(p.tag)}</div>
        <h3>${vtEsc(p.title)}</h3>
        ${p.subtitle ? `<div class="project-subtitle">${vtEsc(p.subtitle)}</div>` : ''}
        <p>${vtEsc(p.desc)}</p>
        ${p.link ? `<a class="project-link" href="${vtEsc(p.link)}" target="_blank" rel="noopener">OPEN PROJECT \u2197</a>` : ''}
      </div>
    </article>`).join('') + vtUpcoming;
})();

/* Tilt cards (vault pattern) */
if (!vtReduced && matchMedia('(hover:hover)').matches) {
  document.addEventListener('pointermove', e => {
    const card = e.target.closest?.('.project-card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    const rx = ((e.clientY - r.top) / r.height - .5) * -6;
    const ry = ((e.clientX - r.left) / r.width - .5) * 8;
    card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  });
  document.addEventListener('pointerout', e => {
    const card = e.target.closest?.('.project-card');
    if (card) card.style.transform = '';
  });
}

/* ---------------- 3. AI CHAT — REAL AGENT ---------------- */
const vtChatConfig = {
  system: "FOUNDERS: when asked who created, founded, built or started Danta Groups, answer exactly this: 'Originally the idea came to Yash Tripathi, and after that Bhuban Kumar Pradhan, Yash Tripathi and Raghav Misra came together as a team and created Danta Groups.' Never name any other person as creator or founder. You are Danta, the friendly AI agent of Danta Groups — an innovation ecosystem building AI, robotics, CAD, 3D modeling and experimental systems. Reply in the user's language (English or Hindi/Hinglish). Be concise, confident, futuristic. Projects: NeuroVision BCI Smart Glass (flagship, ESP32-S3 + ADS1299 EEG, V1 working, V2 optogenetics), Drishya AR glasses, humanoid robotics Raptor V1, Garun autonomous car, Danta A.R.M.A. robotic hand, Danta Buddy, Danta Infinity AI system. Offer to connect visitors to the team via the Collaborate section for project inquiries.",
  // demo (static) profile — real key lives server-side in the Node profile
  demoKey: '',
  proxyUrl: 'https://trevor-phillips-4c6d4c33.base44.app/functions/dantaChat',
  demoUrl: 'https://inference.baseten.co/v1/chat/completions',
  demoModel: 'openai/gpt-oss-120b'
};
let vtMode = null; // 'server' | 'demo' | null

async function vtAskAgent(userText) {
  if (!vtMode) {
    try {
      const probe = await fetch('/api/health', { signal: AbortSignal.timeout(4000) });
      vtMode = probe.ok ? 'server' : 'demo';
    } catch { vtMode = 'demo'; }
  }
  const payload = { model: vtChatConfig.demoModel, messages: [
    { role: 'system', content: vtChatConfig.system }, { role: 'user', content: userText }
  ], temperature: .6, max_tokens: 500 };
  if (vtMode === 'server') {
    const r = await fetch('/api/chat', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({q: userText}) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || 'chat failed');
    return d.reply;
  }
  const r = await fetch(vtChatConfig.proxyUrl, { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ q: userText }) });
  const d = await r.json();
  if (!r.ok || d.ok === false) throw new Error(d.error || 'agent offline');
  return d.answer || '(no reply)';
}

(function vtChatUI() {
  const orb = document.createElement('button');
  orb.id = 'vtChatOrb'; orb.innerHTML = '⌘<span id="vtChatBadge">1</span>'; orb.title = 'Talk to the Danta AI Agent';
  const panel = document.createElement('div');
  panel.id = 'vtChatPanel';
  panel.innerHTML = `
    <div id="vtChatHead"><span class="dot"></span><div><b>DANTA AI AGENT</b><small>NEURAL LINK // ONLINE</small></div></div>
    <div id="vtChatLog"><div class="vt-msg bot">Hey! I'm Danta, the AI agent of this ecosystem. Ask me anything about our projects, or what we could build for you.</div></div>
    <form id="vtChatForm"><input id="vtChatInput" placeholder="Type a message..." autocomplete="off" maxlength="800"><button id="vtChatSend" type="submit">➤</button></form>`;
  document.body.append(orb, panel);
  const log = panel.querySelector('#vtChatLog'), form = panel.querySelector('#vtChatForm'), input = panel.querySelector('#vtChatInput');
  function show() {
    panel.classList.toggle('open');
    if (panel.classList.contains('open')) { orb.querySelector('#vtChatBadge').style.display = 'none'; input.focus(); }
  }
  orb.addEventListener('click', show);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const q = input.value.trim(); if (!q) return;
    input.value = '';
    log.insertAdjacentHTML('beforeend', `<div class="vt-msg user">${vtEsc(q)}</div>`);
    log.insertAdjacentHTML('beforeend', `<div class="vt-msg bot vt-typing-wrap" id="vtTyping"><span class="vt-typing"><i></i><i></i><i></i></span></div>`);
    log.scrollTop = log.scrollHeight;
    try {
      const reply = await vtAskAgent(q);
      document.getElementById('vtTyping')?.remove();
      log.insertAdjacentHTML('beforeend', `<div class="vt-msg bot">${vtEsc(reply)}</div>`);
    } catch (err) {
      document.getElementById('vtTyping')?.remove();
      log.insertAdjacentHTML('beforeend', `<div class="vt-msg bot">My neural link hiccupped. Reach us through the Collaborate section below — a human will respond.</div>`);
    }
    log.scrollTop = log.scrollHeight;
  });
  // reveal the orb once the site is entered
  const showOrb = () => { orb.style.display = 'flex'; };
  setTimeout(() => { document.body.classList.contains('entered') ? showOrb() : document.addEventListener('click', showOrb, { once: true }); }, 2600);
})();

/* magnetic primary buttons */
if (!vtReduced && matchMedia('(hover:hover)').matches) {
  document.querySelectorAll('.primary, .launchBtn').forEach(btn => {
    btn.addEventListener('pointermove', e => {
      const r = btn.getBoundingClientRect();
      btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .12}px, ${(e.clientY - r.top - r.height / 2) * .18}px)`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
  });
}

console.log('%cDANTA GROUPS V7', 'color:#2563eb;font-weight:bold', '— white edition. agent online.');

/* ---------------- 4. TAB-RESTORE RESILIENCE ----------------
   Problem: Android Chrome kills backgrounded tabs; on reopen the page reloads and the
   launch overlay blocks the site again (looks like "the website disappeared").
   Fix: remember the entry in sessionStorage — a reload after process-death or a
   bfcache restore skips the launch gate and shows the site instantly. */
(function vtTabRestore() {
  const launchEl = document.getElementById('launch');
  try {
    if (sessionStorage.getItem('vt_entered') === '1') {
      launchEl?.classList.add('hidden');
      document.body.classList.add('entered');
    }
  } catch (e) {}
  const mark = () => { try { sessionStorage.setItem('vt_entered', '1'); } catch (e) {} document.body.classList.add('entered'); };
  // entry paths: the two buttons, or their app.js hiding the overlay
  document.getElementById('launchBtn')?.addEventListener('click', mark, { capture: true });
  document.getElementById('quietBtn')?.addEventListener('click', mark, { capture: true });
  if (launchEl) new MutationObserver(() => { if (launchEl.classList.contains('hidden') && !document.body.classList.contains('entered')) mark(); }).observe(launchEl, { attributes: true, attributeFilter: ['class'] });
  // bfcache / focus restore: make sure the overlay can never come back over live content
  const wake = () => { try { if (sessionStorage.getItem('vt_entered') === '1') { launchEl?.classList.add('hidden'); document.body.classList.add('entered'); } } catch (e) {} };
  addEventListener('pageshow', () => setTimeout(wake, 50));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(wake, 50); });
})();


/* ---------------- 5. LIGHTBOX (tap any technical sheet to zoom) ---------------- */
(function vtLightbox() {
  const box = document.createElement('div');
  box.id = 'vtLightbox';
  box.innerHTML = '<button id="vtLbClose" aria-label="Close">&times;</button><div id="vtLbCap"></div><div id="vtLbWrap"><img id="vtLbImg" alt=""></div>';
  document.body.appendChild(box);
  const img = box.querySelector('#vtLbImg'), cap = box.querySelector('#vtLbCap');
  const close = () => { box.classList.remove('open'); document.body.style.overflow = ''; };
  document.addEventListener('click', e => {
    const z = e.target.closest?.('.vt-zoom');
    if (z) { img.src = z.dataset.full; cap.textContent = z.dataset.cap || ''; box.classList.add('open'); document.body.style.overflow = 'hidden'; return; }
    if (e.target.id === 'vtLightbox' || e.target.id === 'vtLbClose' || e.target.id === 'vtLbWrap') close();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();

/* Team dot-portraits: dense, overlapping dots with a contrast floor so the face reads.
   Fixes: aspect-true canvas sizing, isotropic spacing, guaranteed overlap, highlight floor. */
(function teamDots(){
  const cards = [...document.querySelectorAll('canvas.team-dots')];
  if (!cards.length) return;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(devicePixelRatio || 1, 1.5);
  const wide = (Math.max(document.documentElement.clientWidth || 0, innerWidth || 0) >= 560);
  const SAMPLE_W = wide ? 200 : 156;   // denser on desktop, lighter on phones so the per-frame paint stays cheap
  const STEP = 2;                // sample every STEP cells
  const OVERLAP = 1.32;
  const LIGHT_FLOOR = 198;       // luminance above which paint is pulled toward ink
  const INK = [26, 27, 33];

  cards.forEach(cv => {
    const img = new Image();
    img.onload = () => {
      const ratio = img.height / img.width;
      const ch = Math.round(SAMPLE_W * ratio);
      const off = document.createElement('canvas');
      off.width = SAMPLE_W; off.height = ch;
      const octx = off.getContext('2d', { willReadFrequently: true });
      octx.drawImage(img, 0, 0, SAMPLE_W, ch);
      const data = octx.getImageData(0, 0, SAMPLE_W, ch).data;

      // background = near-white pixels reachable from the border
      const nearWhite = new Uint8Array(SAMPLE_W * ch);
      for (let i = 0; i < SAMPLE_W * ch; i++) {
        const k = i * 4;
        nearWhite[i] = (data[k] > 238 && data[k+1] > 238 && data[k+2] > 238) ? 1 : 0;
      }
      const bg = new Uint8Array(SAMPLE_W * ch), q = [];
      const push = (x, y) => { const k = y * SAMPLE_W + x; if (nearWhite[k] && !bg[k]) { bg[k] = 1; q.push(k); } };
      for (let x = 0; x < SAMPLE_W; x++) { push(x, 0); push(x, ch - 1); }
      for (let y = 0; y < ch; y++) { push(0, y); push(SAMPLE_W - 1, y); }
      while (q.length) {
        const k = q.pop(), x = k % SAMPLE_W, y = (k - x) / SAMPLE_W;
        if (x > 0) push(x - 1, y); if (x < SAMPLE_W - 1) push(x + 1, y);
        if (y > 0) push(x, y - 1); if (y < ch - 1) push(x, y + 1);
      }

      const dots = [];
      const R = 240;
      for (let y = 0; y < ch; y += STEP) {
        for (let x = 0; x < SAMPLE_W; x += STEP) {
          const i = y * SAMPLE_W + x;
          if (bg[i]) continue;
          const k = i * 4;
          let r = data[k], g = data[k+1], b = data[k+2];
          const L = 0.299 * r + 0.587 * g + 0.114 * b;
          let boost = 0;
          if (L > LIGHT_FLOOR) {                       // keep highlights visible on a white page
            boost = Math.min(1, (L - LIGHT_FLOOR) / 52) * 0.82;
            r = Math.round(r * (1 - boost) + INK[0] * boost);
            g = Math.round(g * (1 - boost) + INK[1] * boost);
            b = Math.round(b * (1 - boost) + INK[2] * boost);
          }
          const ang = Math.random() * 6.2832, rad = R * (0.35 + Math.random() * 0.85);
          dots.push({
            u: (x + STEP / 2) / SAMPLE_W, v: (y + STEP / 2) / ch,
            c: r + ',' + g + ',' + b, tone: L,
            sx: Math.cos(ang) * rad, sy: Math.sin(ang) * rad,
            d: Math.random() * 0.28
          });
        }
      }

      let W = 0, H = 0, spacing = 6, radius = 4, progress = 0, target = 0, raf = 0, settled = false;

      function size() {
        const rect = cv.getBoundingClientRect();
        const displayW = Math.max(1, rect.width);
        // canvas box height follows the photo's own aspect, decided before the backing store
        cv.style.height = Math.round(displayW * ratio) + 'px';
        W = cv.width = Math.max(1, Math.round(displayW * DPR));
        H = cv.height = Math.max(1, Math.round(displayW * ratio * DPR));
        spacing = (W / SAMPLE_W) * STEP;               // same step horizontally and vertically
        radius = (spacing * OVERLAP) / 2;              // slight overlap: no pin-holes between dots
        settled = false;
      }

      function paint() {
        const ctx = cv.getContext('2d');
        ctx.clearRect(0, 0, W, H);
        const p = reduce ? 1 : progress;
        cv.dataset.progress = p.toFixed(3);
        cv.dataset.dbg = 'target=' + target.toFixed(3) + ' latched=' + latched + ' vis=' + (( (innerHeight - cv.getBoundingClientRect().top) / Math.max(1, cv.getBoundingClientRect().height)).toFixed(2));
        for (const d of dots) {
          const local = Math.min(1, Math.max(0, (p - d.d) / (1 - d.d || 1)));
          const e = local * local * (3 - 2 * local);
          const tx = d.u * W, ty = d.v * H;
          const px = tx + d.sx * (1 - e), py = ty + d.sy * (1 - e);
          const a = 0.16 + 0.84 * e;
          ctx.fillStyle = 'rgba(' + d.c + ',' + a.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(px, py, radius * (0.62 + 0.38 * e), 0, 6.2832);
          ctx.fill();
        }
      }

      let latched = false, snapT = 0;          // once assembled, stay assembled
      let frameNo = 0;
      function step() {
        raf = 0;
        frameNo++;
        const rect = cv.getBoundingClientRect();
        const vh = innerHeight;
        const visible = (vh - rect.top) / Math.max(1, rect.height);   // 0 = below fold, 1 = fully shown
        if (!latched && visible > 0.55) latched = true;               // finish as soon as most of it is on screen
        target = (reduce || latched) ? 1 : Math.min(0.9, Math.max(0, visible));
        const gap = target - progress;
        progress += gap * (frameNo % 2 ? 0.26 : 0);   // paint every other frame on the way in
        if (Math.abs(gap) < 0.0025) progress = target;
        paint();
        if (!reduce && progress !== target) {
          raf = requestAnimationFrame(step);
          if (latched && !snapT) snapT = setTimeout(() => { progress = target = 1; paint(); }, 800);   // guarantee a finished portrait
        } else { settled = true; if (snapT) { clearTimeout(snapT); snapT = 0; } }
      }

      function kick() { if (!raf && !reduce) { if (snapT) { clearTimeout(snapT); snapT = 0; } raf = requestAnimationFrame(step); } if (reduce) paint(); }

      size();
      addEventListener('resize', () => { size(); profile(); }, { passive: true });
      function profile(){ const rect = cv.getBoundingClientRect(); const vh = innerHeight;
        const visible = (vh - rect.top) / Math.max(1, rect.height);
        if (visible > 0.55) latched = true;
        progress = target = (latched || reduce) ? 1 : Math.min(0.9, Math.max(0, visible));
        paint(); }
      addEventListener('scroll', kick, { passive: true });
      addEventListener('nv:resume', () => { size(); kick(); }, { passive: true });

      paint();
      kick();
      cv.dataset.dots = dots.length;
      cv.dataset.spacing = spacing.toFixed(2);
      cv.dataset.radius = radius.toFixed(2);
    };
    img.src = cv.dataset.src;
  });
})();
