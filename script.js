const CONFIG_URL = 'config.json';
const ACH_URL = 'achievements.json';
let config = {}, achievements = {};

function $(s){return document.querySelector(s)}
function $all(s){return document.querySelectorAll(s)}

async function loadJSON(url){ const r = await fetch(url); return r.json(); }

async function init(){
  config = await loadJSON(CONFIG_URL).catch(()=>({}));
  achievements = await loadJSON(ACH_URL).catch(()=>({planets:[]}));
  setupAudio();
  renderOrbit();
  document.getElementById('open-admin').addEventListener('click', openAdmin);
  document.getElementById('download-json').addEventListener('click', downloadJSON);
  document.getElementById('close-zoom').addEventListener('click', closeZoom);
  document.getElementById('load-json').addEventListener('click', adminLoad);
  document.getElementById('save-json').addEventListener('click', adminSave);
  document.getElementById('bulk-unlock').addEventListener('click', adminBulkUnlock);
  document.getElementById('reset-json').addEventListener('click', adminReset);
  document.getElementById('download-json-admin').addEventListener('click', downloadJSON);
}

function setupAudio(){
  const bg = $('#bg-audio'), hover = $('#sfx-hover');
  if(config.audio?.bg) bg.src = config.audio.bg;
  if(config.audio?.hover) hover.src = config.audio.hover;
  bg.volume = 0.12; hover.volume = 0.6;
  bg.play().catch(()=>{});
}

function renderOrbit(){
  const container = document.getElementById('orbit-container');
  container.innerHTML = '';
  const center = {x:500, y:320};
  const r = config.orbitRadius || 240;
  const total = Math.max(5, achievements.planets.length);
  achievements.planets.slice(0,total).forEach((p, i) => {
    const angle = (i/total) * Math.PI*2 - Math.PI/2;
    const x = center.x + Math.cos(angle)*r;
    const y = center.y + Math.sin(angle)*r;
    const el = document.createElement('div'); el.className = 'planet';
    const size = config.planetSize || 96;
    el.style.left = (x - size/2) + 'px';
    el.style.top = (y - size/2) + 'px';
    el.style.width = size+'px'; el.style.height = size+'px';
    el.dataset.planetId = p.id;
    el.innerHTML = `<img src="${config.planetImage || 'assets/planet.png'}" alt="${p.name}"/>
      <div class="rings" aria-hidden="true"></div>
      <div class="ring-extra"></div>`;
    el.addEventListener('mouseenter', ()=>{ $('#sfx-hover').currentTime=0; $('#sfx-hover').play(); });
    el.addEventListener('click', ()=>{ openPlanet(p) });
    container.appendChild(el);

    // add subtle orbit ring (visual)
    const orbit = document.createElement('div');
    orbit.style.position='absolute';
    orbit.style.left = (center.x - r) + 'px';
    orbit.style.top = (center.y - r) + 'px';
    orbit.style.width = (r*2)+'px';
    orbit.style.height = (r*2)+'px';
    orbit.style.borderRadius='50%';
    orbit.style.border='1px solid rgba(255,255,255,0.03)';
    orbit.style.pointerEvents='none';
    container.appendChild(orbit);
  });

  // add a junction icon between core-1 and core-2 for demo
  const junction = document.createElement('img');
  junction.src = config.icons?.junction || 'assets/junction.png';
  junction.style.position='absolute';
  junction.style.left = '520px'; junction.style.top='250px';
  junction.style.width='36px'; junction.style.opacity=0.9; junction.title='Junction';
  document.getElementById('orbit-container').appendChild(junction);
}

function openPlanet(planet){
  // open zoom overlay and position nodes around planet image
  $('#zoom-title').textContent = planet.name;
  $('#planet-zoom').classList.remove('hidden');
  const nodesContainer = $('#planet-nodes');
  nodesContainer.innerHTML = '';
  const svg = $('#zoom-branches');
  svg.innerHTML = '';
  const center = {cx:210, cy:210}; // center of planet image area (half of 420)
  planet.topics.forEach((topic, ti) => {
    topic.nodes.forEach((node, ni) => {
      const angle = (node.angle || (ni*40 + ti*60)) * (Math.PI/180);
      const rad = node.rad || 140;
      const nx = center.cx + Math.cos(angle) * rad;
      const ny = center.cy + Math.sin(angle) * rad;
      // create node element
      const el = document.createElement('div');
      el.className = 'node-on-planet ' + (node.status || '');
      el.style.left = (nx - 36) + 'px';
      el.style.top = (ny - 36) + 'px';
      el.dataset.nodeId = node.id;
      el.innerHTML = `<div class="dot">${node.title.split(' ')[0]}</div>`;
      el.addEventListener('mouseenter', ()=> showNodeTooltip(node, el));
      el.addEventListener('mouseleave', hideNodeTooltip);
      el.addEventListener('click', ()=> toggleNodeComplete(node, el));
      nodesContainer.appendChild(el);

      // draw branch path from planet center to node
      const pathId = 'p-'+planet.id+'-'+node.id;
      const path = document.createElementNS('http://www.w3.org/2000/svg','path');
      const sx = center.cx + 210; // start outside planet towards right (we will curve)
      const sy = center.cy;
      const px = nx; const py = ny;
      const mx = (sx+px)/2; const my = (sy+py)/2;
      const d = `M ${sx} ${sy} Q ${mx} ${my} ${px} ${py}`;
      path.setAttribute('d', d);
      path.setAttribute('stroke', 'rgba(255,255,255,0.06)');
      path.setAttribute('fill','none');
      path.setAttribute('stroke-width','1.2');
      path.setAttribute('id', pathId);
      svg.appendChild(path);

      // add pulse (moving small circle) using animateMotion
      const pulse = document.createElementNS('http://www.w3.org/2000/svg','circle');
      pulse.setAttribute('r','3');
      pulse.setAttribute('fill','white');
      const m = document.createElementNS('http://www.w3.org/2000/svg','animateMotion');
      m.setAttribute('dur','3s');
      m.setAttribute('repeatCount','indefinite');
      const mpath = document.createElementNS('http://www.w3.org/2000/svg','mpath');
      mpath.setAttributeNS('http://www.w3.org/1999/xlink','href', '#'+pathId);
      m.appendChild(mpath);
      pulse.appendChild(m);
      svg.appendChild(pulse);
    });
  });

  // populate topics on right panel
  const topicsEl = $('#zoom-topics');
  topicsEl.innerHTML = '';
  planet.topics.forEach(topic=>{
    const t = document.createElement('div'); t.className='topic';
    t.innerHTML = `<strong>${topic.title}</strong><div class="small">${topic.nodes.length} node(s)</div>`;
    topic.nodes.forEach(n => {
      const ni = document.createElement('div');
      ni.className='small';
      ni.textContent = n.title + ' — ' + (n.status||'locked');
      t.appendChild(ni);
    });
    topicsEl.appendChild(t);
  });

  // store current planet for admin toggles
  $('#planet-zoom').dataset.currentPlanet = planet.id;
}

function closeZoom(){
  $('#planet-zoom').classList.add('hidden');
  $('#zoom-branches').innerHTML = '';
  $('#planet-nodes').innerHTML = '';
}

function showNodeTooltip(node, el){
  // simple tooltip using title attribute
  el.title = node.title + '\n' + (node.desc || '');
}

function hideNodeTooltip(){}

function toggleNodeComplete(node, el){
  // toggle status between locked -> available -> completed
  if(node.status === 'locked') return alert('This node is locked.');
  if(node.status === 'available') node.status = 'completed';
  else if(node.status === 'completed') node.status = 'available';
  el.classList.toggle('completed');
  saveToLocal();
  // update side topics panel text
  const planetId = $('#planet-zoom').dataset.currentPlanet;
  // update achievements object and refresh topics list
  // (simple approach: re-open planet)
  const p = achievements.planets.find(pp=>pp.id===planetId);
  if(p) openPlanet(p);
}

function saveToLocal(){
  localStorage.setItem('achievements_backup_v2', JSON.stringify(achievements));
}

function downloadJSON(){
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(achievements, null, 2));
  const a = document.createElement('a');
  a.href = dataStr;
  a.download = 'achievements.json';
  a.click();
}

// Admin functions
function openAdmin(){
  $('#admin-modal').classList.remove('hidden');
  $('#admin-editor').value = JSON.stringify(achievements, null, 2);
  $('#admin-pass').value = '';
}

function adminLoad(){
  const pass = $('#admin-pass').value;
  if(pass !== 'staradmin'){ return alert('Wrong password (demo).') }
  try{
    const parsed = JSON.parse($('#admin-editor').value);
    achievements = parsed;
    saveToLocal();
    renderOrbit();
    alert('Loaded into memory and applied.');
  }catch(e){
    alert('Invalid JSON: '+e.message);
  }
}

function adminSave(){
  const pass = $('#admin-pass').value;
  if(pass !== 'staradmin'){ return alert('Wrong password (demo).') }
  try{
    const parsed = JSON.parse($('#admin-editor').value);
    achievements = parsed;
    saveToLocal();
    renderOrbit();
    alert('Saved and applied.');
  }catch(e){
    alert('Invalid JSON: '+e.message);
  }
}

function adminBulkUnlock(){
  const pass = $('#admin-pass').value;
  if(pass !== 'staradmin'){ return alert('Wrong password (demo).') }
  achievements.planets.forEach(p=>{
    p.topics?.forEach(t=> t.nodes?.forEach(n=>{ if(n.tier === 1) n.status = 'available'; }));
  });
  $('#admin-editor').value = JSON.stringify(achievements, null, 2);
  saveToLocal();
  renderOrbit();
  alert('Tier 1 nodes unlocked (client-side).');
}

function adminReset(){
  const pass = $('#admin-pass').value;
  if(pass !== 'staradmin'){ return alert('Wrong password (demo).') }
  // reload default from achievements.json file on server
  fetch('achievements.json').then(r=>r.json()).then(d=>{
    achievements = d;
    $('#admin-editor').value = JSON.stringify(achievements, null, 2);
    saveToLocal();
    renderOrbit();
    alert('Reset to sample JSON.');
  }).catch(e=>alert('Failed to reset: '+e.message));
}

// initialize
init();
