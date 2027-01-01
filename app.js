import * as THREE from 'three';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
$('#year').textContent = new Date().getFullYear();

let soundEnabled = true;
let projects = [];
let greeted = false;
let walkthroughEnabled = false;
const walkthroughSpoken = new Set();

const sounds = {
  tick: new Audio('/assets/tick.wav'),
  final: new Audio('/assets/tick-final.wav'),
  ignite: new Audio('/assets/ignition.wav'),
  rocket: new Audio('/assets/rocket.wav'),
  boom: new Audio('/assets/explosion.wav')
};
Object.values(sounds).forEach(a => { a.preload = 'auto'; a.volume = .92; });

function esc(x){ return String(x ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m])); }
function play(a){ if(!soundEnabled) return; try { a.currentTime=0; const p=a.play(); if(p?.catch)p.catch(()=>{}); } catch {} }

let preferredVoice = null;
function pickVoice(){
  if(!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const english = voices.filter(v => /^en(-|_)/i.test(v.lang));
  const maleHints = /male|david|mark|daniel|james|george|guy|aaron|ravi|rishi|madhur|hemant|prabhat|microsoft.*david|google.*male/i;
  return english.find(v => maleHints.test(v.name)) || english.find(v => /en-IN/i.test(v.lang)) || english[0] || voices[0] || null;
}
if('speechSynthesis' in window){
  preferredVoice = pickVoice();
  window.speechSynthesis.addEventListener('voiceschanged', () => { preferredVoice = pickVoice(); });
}

const voiceClips = new Map();
const GREETING_CLIP = '/assets/voice/__greeting__.mp3';
document.querySelectorAll('[data-voice]').forEach((el,i)=>voiceClips.set(el.getAttribute('data-voice').trim(), `/assets/voice/v${i}.mp3`));
let currentClip = null;
let pendingClipSrc = null;

function studioClip(text){
  const key = String(text||'').trim();
  if(voiceClips.has(key)) return voiceClips.get(key);
  if(key.startsWith('Hey, welcome to Danta Groups')) return GREETING_CLIP;
  return null;
}

/* The inbuilt human clip is the ONLY voice for narration.
   If the browser blocks autoplay, the clip is queued and played on the
   first user gesture, so the robotic browser TTS is never used. */
function playClip(src){
  try{
    if(currentClip){ try{ currentClip.pause(); }catch(e){} }
    currentClip = new Audio(src);
    currentClip.preload = 'auto';
    currentClip.volume = .95;
    const pr = currentClip.play();
    if(pr && pr.catch){
      pr.catch(()=>{ pendingClipSrc = src; armGestureUnlock(); });
    }
  }catch(e){ pendingClipSrc = src; armGestureUnlock(); }
}

let unlockArmed = false;
function armGestureUnlock(){
  if(unlockArmed) return;
  unlockArmed = true;
  const fire = () => {
    unlockArmed = false;
    if(pendingClipSrc){ const s2 = pendingClipSrc; pendingClipSrc = null; playClip(s2); }
  };
  ['pointerdown','touchstart','keydown','click'].forEach(ev => addEventListener(ev, fire, { once:true, passive:true }));
}


/* ---- Narration must never keep playing once the visitor leaves the page ----
   Added Nov 18, 2026: the clip kept talking after the tab/app was left. */
function stopAllNarration(reason){
  try{ if(currentClip && !currentClip.paused){ currentClip.pause(); } }catch(e){}
  pendingClipSrc = null;
  try{ window.speechSynthesis && window.speechSynthesis.cancel(); }catch(e){}
  try{ document.querySelectorAll('audio,video').forEach(function(m){ try{ m.pause(); }catch(e){} }); }catch(e){}
  try{ Object.keys(sounds||{}).forEach(function(k){ try{ sounds[k].pause(); }catch(e){} }); }catch(e){}
  window.__dantaNarrationStopped = reason || 'stop';
}
window.__dantaStopNarration = stopAllNarration;
window.__dantaPlayClip = playClip; /* QA hook: same player the narration uses */
window.__dantaClipState = function(){ return currentClip ? { paused: currentClip.paused, t: +currentClip.currentTime.toFixed(2), src: currentClip.currentSrc.split('/').pop() } : null; };

document.addEventListener('visibilitychange', function(){
  if(document.hidden) stopAllNarration('hidden');
});
window.addEventListener('pagehide', function(){ stopAllNarration('pagehide'); });
window.addEventListener('beforeunload', function(){ stopAllNarration('unload'); });
window.addEventListener('blur', function(){ stopAllNarration('blur'); });
document.addEventListener('freeze', function(){ stopAllNarration('freeze'); });
/* iOS Safari sometimes fires only the app-state change */
window.addEventListener('pageshow', function(e){ if(e.persisted){ /* returning: stay silent until the visitor asks again */ } });

function speak(text, force=false){
  if(!text || !soundEnabled) return;
  if(document.hidden) return;
  if(!force && !walkthroughEnabled) return;
  const src = studioClip(text);
  if(src){ playClip(src); return; }
  // No studio clip for this line: stay silent rather than switching to the robotic voice.
}

function greeting(){
  if(greeted) return;
  greeted = true;
  const text = "Hey, welcome to Danta Groups. I'm Danta. Scroll down to explore what we're building, or choose a section above to jump in.";
  $('#greetingText').textContent = text;
  $('#greeting').classList.add('show');
  if(soundEnabled) setTimeout(() => speak(text, true), 160);
  setTimeout(() => $('#greeting').classList.remove('show'), 9000);
}

function beginWalkthrough(){
  walkthroughEnabled = true;
  // Let the welcome finish first; the normal section-by-section narration starts as the visitor moves.
  setTimeout(() => {
    const hero = document.querySelector('#home');
    if(hero) hero.classList.add('visible');
  }, 250);
}


async function getProjects(){
  try { const r=await fetch('/api/projects',{cache:'no-store'}); if(!r.ok) throw 0; projects=await r.json(); renderProjects(); } catch { projects=[]; renderProjects(); }
}
function renderProjects(){
  const grid=$('#projectsGrid');
  if(!projects.length){ grid.innerHTML='<div class="empty-state">No projects published yet.</div>'; }
  else grid.innerHTML=projects.map((p,i)=>{
    const photos=(p.photos||[]).filter(Boolean);
    return `<article class="project-card">
      ${photos.length ? (()=>{const f=photos[0];const m=f.match(/\/assets\/projects\/(?!card-)([\w-]+)\.jpg$/);return m?`<div class="project-media vt-zoom" data-full="${esc(f)}" data-cap="${esc(p.title)}"><img src="/assets/projects/card-${m[1]}.jpg" alt="${esc(p.title)}" loading="lazy"><div class="media-count">TAP FOR FULL SHEET</div></div>`:`<div class="project-media"><img src="${esc(f)}" alt="${esc(p.title)} project image"><div class="media-count">${photos.length} PHOTO${photos.length>1?'S':''}</div></div>`})() : '<div class="project-media project-placeholder"><div class="placeholder-orb">VT</div><div class="media-count">BUILD VISUAL</div></div>'}
      <div class="project-body"><div class="tag">BUILD ${String(i+1).padStart(2,'0')} // ${esc(p.tag||'DANTA GROUPS')}</div><h3>${esc(p.title)}</h3>${p.subtitle?`<div class="project-subtitle">${esc(p.subtitle)}</div>`:''}<p>${esc(p.desc)}</p>${photos.length>1?`<div class="photo-strip">${photos.slice(0,5).map((x,j)=>`<img src="${esc(x)}" alt="${esc(p.title)} photo ${j+1}">`).join('')}</div>`:''}</div>
    </article>`;
  }).join('');
}
getProjects();

function launch(withSound){
  soundEnabled=withSound;
  if(!soundEnabled) window.speechSynthesis?.cancel();
  $('#launch').classList.add('hidden'); $('#countdown').classList.remove('hidden');
  const vals=['T4','T3','T2','T1','T0']; let i=0;
  function next(){
    $('#countValue').textContent=vals[i]; $('#countValue').classList.remove('flash'); void $('#countValue').offsetWidth; $('#countValue').classList.add('flash');
    i===4 ? play(sounds.final) : play(sounds.tick); i++;
    if(i<vals.length) setTimeout(next, 850);
    else setTimeout(() => {
      play(sounds.ignite); setTimeout(()=>play(sounds.boom), 180); setTimeout(()=>play(sounds.rocket), 320);
      $('#countdown').classList.add('hidden'); $('#liftoff').classList.remove('hidden');
      setTimeout(()=>$('#liftoff').classList.add('hidden'), 3600);
      setTimeout(()=>{
        beginWalkthrough();
        greeting();
      }, 3850);
    }, 650);
  }
  next();
}
$('#launchBtn').onclick=()=>launch(true);
$('#quietBtn').onclick=()=>launch(false);

const obs=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting) return;
  e.target.classList.add('visible');
  const id=e.target.id;
  const v=e.target.dataset.voice;
  if(v && soundEnabled && walkthroughEnabled && id && !walkthroughSpoken.has(id)){
    walkthroughSpoken.add(id);
    setTimeout(()=>speak(v, true), 420);
  }
}),{threshold:.24, rootMargin:'0px 0px -8% 0px'});
$$('.reveal').forEach(x=>obs.observe(x));

// Collaboration: store a copy for the private console, then offer Gmail/Outlook compose links.
const ideaForm=$('#ideaForm');
ideaForm.onsubmit=async e=>{
  e.preventDefault();
  const payload={name:$('#ideaName').value.trim(),contact:$('#ideaContact').value.trim(),idea:$('#ideaBody').value.trim()};
  if(!$('#consent').checked) return;
  try { await fetch('/api/submissions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); } catch {}
  const subject='Danta Groups Collaboration Idea';
  const body=`Hello Danta Groups,\n\nName: ${payload.name}\nContact: ${payload.contact}\n\nIdea:\n${payload.idea}\n\nSent from the Danta Groups website.`;
  const q=new URLSearchParams({view:'cm',fs:'1',to:'vajratech639@gmail.com',su:subject,body});
  const out=new URLSearchParams({to:'vajratech639@gmail.com',subject,body});
  $('#mailChoices').innerHTML=`<div class="mail-title">Your idea is ready.</div><p>Choose the email service you use. Your name and idea are already filled in — you only need to press Send.</p><div class="mail-actions"><a class="mail gmail" target="_blank" rel="noopener" href="https://mail.google.com/mail/?${q.toString()}">OPEN GMAIL →</a><a class="mail outlook" target="_blank" rel="noopener" href="https://outlook.live.com/mail/0/deeplink/compose?${out.toString()}">OPEN OUTLOOK →</a></div>`;
  $('#mailChoices').classList.add('show'); $('#formStatus').textContent='Submission saved. Select Gmail or Outlook below.';
  ideaForm.reset();
};

// Premium neural-network 3D instead of the old floating ball.
function neuralScene(el, mode){
  if(!el)return;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(42,1,.1,100); camera.position.z=mode==='hero'?7:6.2;
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const cvs = renderer.domElement;
  cvs.addEventListener('webglcontextlost', e => { e.preventDefault(); }, false);
  cvs.addEventListener('webglcontextrestored', () => { try { renderer.setSize(el.clientWidth||500, el.clientHeight||500); renderer.render(scene, camera); } catch(e) {} }, false); renderer.setSize(el.clientWidth||500,el.clientHeight||500); el.appendChild(renderer.domElement);
  const group=new THREE.Group(); scene.add(group);
  const nodes=[]; const count=mode==='hero'?58:44; const radius=mode==='hero'?2.15:1.8;
  for(let i=0;i<count;i++){
    const phi=Math.acos(1-2*(i+.5)/count), theta=Math.PI*(1+Math.sqrt(5))*i;
    const r=radius*(.84+.16*Math.sin(i*2.3));
    const p=new THREE.Vector3(r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta)); nodes.push(p);
  }
  const nodeGeo=new THREE.SphereGeometry(.055,10,10);
  const nodeMat=new THREE.MeshStandardMaterial({color:0xbddcff,emissive:0x174b9b,emissiveIntensity:2.2,metalness:.2,roughness:.25});
  nodes.forEach((p,i)=>{const m=new THREE.Mesh(nodeGeo,nodeMat);m.position.copy(p);m.userData.phase=i*.41;group.add(m)});
  const linePositions=[];
  for(let i=0;i<nodes.length;i++){
    const nearest=[]; for(let j=0;j<nodes.length;j++){if(i===j)continue; nearest.push([nodes[i].distanceTo(nodes[j]),j]);}
    nearest.sort((a,b)=>a[0]-b[0]); nearest.slice(0,2).forEach(([,j])=>{if(j>i)linePositions.push(nodes[i].x,nodes[i].y,nodes[i].z,nodes[j].x,nodes[j].y,nodes[j].z)});
  }
  const lineGeo=new THREE.BufferGeometry(); lineGeo.setAttribute('position',new THREE.Float32BufferAttribute(linePositions,3));
  const lines=new THREE.LineSegments(lineGeo,new THREE.LineBasicMaterial({color:0x286dff,transparent:true,opacity:.27})); group.add(lines);
  const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.72,2),new THREE.MeshPhysicalMaterial({color:0x0b1e39,emissive:0x063d9d,emissiveIntensity:1.4,metalness:.75,roughness:.18,transmission:.18,transparent:true,opacity:.9})); group.add(core);
  const coreRing=new THREE.Mesh(new THREE.TorusGeometry(1.12,.012,10,120),new THREE.MeshBasicMaterial({color:0x62a4ff,transparent:true,opacity:.75})); group.add(coreRing);
  const halo=new THREE.Mesh(new THREE.SphereGeometry(2.5,32,32),new THREE.MeshBasicMaterial({color:0x0b4cff,transparent:true,opacity:.035,side:THREE.BackSide})); group.add(halo);
  scene.add(new THREE.AmbientLight(0xffffff,.45)); const l=new THREE.PointLight(0x3b83ff,18,12);l.position.set(2.5,2.5,4);scene.add(l); const l2=new THREE.PointLight(0xffffff,7,9);l2.position.set(-3,-2,3);scene.add(l2);
  function resize(){const w=el.clientWidth||500,h=el.clientHeight||500;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)} new ResizeObserver(resize).observe(el);
  function animate(t){group.rotation.y=t*.00016;group.rotation.x=Math.sin(t*.00025)*.13;core.rotation.x=t*.00035;core.rotation.y=-t*.00045;coreRing.rotation.x=t*.00028;coreRing.rotation.y=t*.0002;group.children.forEach((m,i)=>{if(m.userData?.phase)m.position.y=nodes[i].y+Math.sin(t*.001+m.userData.phase)*.035});renderer.render(scene,camera);requestAnimationFrame(animate)} animate(0);
}
neuralScene($('#hero3d'),'hero'); neuralScene($('#labs3d'),'labs');

// ===== Interactive background dot field (Danta edition) =====
(function dotfield(){
  const c = document.getElementById('dotfield'); if(!c) return;
  const ctx = c.getContext('2d'); let W=0, H=0, dots=[], ptr={x:-9999,y:-9999};
  const DPR = Math.min(devicePixelRatio||1, 1.5);
  const N = Math.min(900, Math.max(520, Math.floor(innerWidth*innerHeight/2400)));
  const PAL = ['26,75,134','124,58,237','6,182,212'];
  function size(){ W=c.width=innerWidth*DPR; H=c.height=innerHeight*DPR;
    c.style.width=innerWidth+'px'; c.style.height=innerHeight+'px'; }
  function seed(){ dots=[]; for(let i=0;i<N;i++){ dots.push({ x:Math.random()*W, y:Math.random()*H,
    r:(Math.random()*1.6+0.9)*DPR, a:Math.random()*.45+.18, c:PAL[(Math.random()*3)|0],
    vx:(Math.random()-.5)*.16*DPR, vy:(Math.random()-.5)*.16*DPR }); } }
  function tick(){ ctx.clearRect(0,0,W,H);
    const R=130*DPR;
    for(const d of dots){ d.x+=d.vx; d.y+=d.vy;
      if(d.x<-9) d.x=W+9; if(d.x>W+9) d.x=-9; if(d.y<-9) d.y=H+9; if(d.y>H+9) d.y=-9;
      let dx=d.x-ptr.x, dy=d.y-ptr.y, dist=Math.hypot(dx,dy);
      let ox=0, oy=0, glow=d.a;
      if(dist<R){ const f=(1-dist/R); ox=(dx/(dist||1))*f*26*DPR; oy=(dy/(dist||1))*f*26*DPR; glow=d.a+f*.5; }
      ctx.fillStyle='rgba('+d.c+','+glow+')'; ctx.fillRect(d.x+ox-d.r, d.y+oy-d.r, d.r*2, d.r*2); }
    requestAnimationFrame(tick); }
  addEventListener('resize', ()=>{ size(); seed(); });
  addEventListener('pointermove', e=>{ ptr.x=e.clientX*DPR; ptr.y=e.clientY*DPR; }, {passive:true});
  addEventListener('pointerleave', ()=>{ ptr.x=-9999; ptr.y=-9999; });
  addEventListener('touchmove', e=>{ const t=e.touches[0]; if(t){ ptr.x=t.clientX*DPR; ptr.y=t.clientY*DPR; } }, {passive:true});
  size(); seed(); tick();
})();
