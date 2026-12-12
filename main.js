import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  BMW_PAINTS,
  CINEMATIC_ENVS,
  createCinematicRoadWorld,
  loadRealBMWModel
} from './scenes.js';

const canvas = document.getElementById('webgl-canvas');

// Renderer with calibrated Filmic Tone Mapping & Shadows
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.94;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Scene & PMREM Environment for Crisp Metallic Reflections
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(CINEMATIC_ENVS.circuit.fogColor, 0.015);

const pmrem = new THREE.PMREMGenerator(renderer);
const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(
  44,
  window.innerWidth / window.innerHeight,
  0.1,
  180
);
camera.position.set(2.5, 1.25, 5.6);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.enableZoom = false;
controls.maxPolarAngle = Math.PI * 0.485;
controls.minPolarAngle = 0.2;

// Balanced Automotive Lighting
const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0x1a1f28, 0.55);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.65);
sunLight.position.set(8, 13, 8);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 35;
sunLight.shadow.camera.left = -6;
sunLight.shadow.camera.right = 6;
sunLight.shadow.camera.top = 6;
sunLight.shadow.camera.bottom = -6;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.75);
rimLight.position.set(-8, 6, -10);
scene.add(rimLight);

// Build Road Track World with Real 360° Grounded Panoramas
const roadWorld = createCinematicRoadWorld(scene, renderer);
scene.add(roadWorld.root);

// Post-processing: high threshold (1.05) so only emissive LEDs bloom, never paint
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.24,
  0.28,
  1.05
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const CAM_SHOTS = ['front34', 'wheel', 'chase', 'drone'];
const CAM_LABELS = {
  director: 'AUTO DIRECTOR',
  front34: 'FRONT TRACK',
  wheel: 'SIDE PAN',
  chase: 'CHASE CAM',
  drone: 'AERIAL DRONE'
};

const state = {
  envId: 'circuit',
  paint: 'factory',
  camMode: 'director',
  shotIndex: 0,
  shotTimer: 0,
  manualOrbit: false,
  speed: 1.0,
  headlights: true,
  wireframe: false,
  pulse: 0,
  scenesMeta: {}
};

let bmwCar = null;
roadWorld.setEnvironment(state.envId);

// Load Real BMW M4 Competition GLB
const loaderEl = document.getElementById('model-loader');
const loaderText = document.getElementById('loader-text');

loadRealBMWModel((pct) => {
  loaderText.textContent = `Loading BMW M4 3D Model (${pct}%)...`;
})
  .then((car) => {
    bmwCar = car;
    scene.add(bmwCar.root);
    applyPaint(state.paint);
    loaderEl.classList.add('hidden');
  })
  .catch((err) => {
    console.error('Failed to load BMW M4 GLB:', err);
    loaderText.textContent = 'Failed to load 3D model.';
  });

// Manual orbit override when dragging canvas
controls.addEventListener('start', () => {
  state.manualOrbit = true;
  document.getElementById('live-cam-label').textContent = 'MANUAL ORBIT';
});

// Raycasting: click the BMW for Downshift Boost
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

canvas.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

canvas.addEventListener('pointerup', (e) => {
  if (!bmwCar) return;
  const dx = e.clientX - pointerDownPos.x;
  const dy = e.clientY - pointerDownPos.y;
  if (Math.hypot(dx, dy) > 6) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(bmwCar.root.children, true);
  if (hits.length > 0) {
    triggerBoost();
  }
});

function triggerBoost() {
  state.pulse = 1.0;
}

function applyPaint(paintKey) {
  const spec = BMW_PAINTS[paintKey];
  if (!spec) return;
  state.paint = paintKey;
  if (bmwCar) bmwCar.setPaint(paintKey);

  document.documentElement.style.setProperty('--accent', spec.accentCss);
  document.documentElement.style.setProperty('--accent-2', spec.accent2Css);
  document.getElementById('paint-name').textContent = spec.name;
  document.getElementById('paintInput').value = spec.name;

  document.querySelectorAll('#palette-buttons .palette-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.paint === paintKey);
  });
}

function switchEnvironment(envId) {
  if (!CINEMATIC_ENVS[envId]) return;
  state.envId = envId;
  roadWorld.setEnvironment(envId);

  const isNight = CINEMATIC_ENVS[envId].isNight;
  sunLight.color.setHex(isNight ? 0x93c5fd : 0xfff4e0);
  sunLight.intensity = isNight ? 1.05 : 1.65;
  hemiLight.intensity = isNight ? 0.42 : 0.55;
  rimLight.intensity = isNight ? 0.95 : 0.75;

  document.querySelectorAll('.scene-tab').forEach((tab) => {
    const active = tab.dataset.scene === envId;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  const meta = state.scenesMeta[envId];
  if (meta) {
    document.getElementById('active-scene-desc').textContent = meta.description;
    document.getElementById('metric-power').textContent = meta.metrics.power;
    document.getElementById('metric-accel').textContent = meta.metrics.accel;
    document.getElementById('metric-aero').textContent = meta.metrics.aero;
  }
}

function setCameraMode(mode) {
  state.camMode = mode;
  state.manualOrbit = false;
  state.shotTimer = 0;

  document.getElementById('live-cam-label').textContent =
    CAM_LABELS[mode] || 'AUTO DIRECTOR';

  document.querySelectorAll('#camera-buttons .palette-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.cam === mode);
  });
}

// UI Bindings
const labPanel = document.getElementById('lab-panel');
document.getElementById('toggle-lab-btn').addEventListener('click', () => {
  labPanel.classList.toggle('open');
});
document.getElementById('hero-config-btn').addEventListener('click', () => {
  labPanel.classList.add('open');
});
document.getElementById('close-lab-btn').addEventListener('click', () => {
  labPanel.classList.remove('open');
});

document.querySelectorAll('.scene-tab').forEach((btn) => {
  btn.addEventListener('click', () => switchEnvironment(btn.dataset.scene));
});

document.getElementById('palette-buttons').addEventListener('click', (e) => {
  const chip = e.target.closest('.palette-chip');
  if (chip) applyPaint(chip.dataset.paint);
});

document.getElementById('camera-buttons').addEventListener('click', (e) => {
  const chip = e.target.closest('.palette-chip');
  if (chip) setCameraMode(chip.dataset.cam);
});

document.querySelectorAll('[data-paint-jump]').forEach((card) => {
  card.addEventListener('click', () => {
    applyPaint(card.dataset.paintJump);
    if (card.dataset.envJump) switchEnvironment(card.dataset.envJump);
    triggerBoost();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

const speedSlider = document.getElementById('speed-slider');
const speedValue = document.getElementById('speed-value');
speedSlider.addEventListener('input', () => {
  const val = parseFloat(speedSlider.value);
  state.speed = val;
  speedValue.textContent = `${val.toFixed(1)}x`;
});

const bloomSlider = document.getElementById('bloom-slider');
const bloomValue = document.getElementById('bloom-value');
bloomSlider.addEventListener('input', () => {
  const val = parseFloat(bloomSlider.value);
  bloomPass.strength = val;
  bloomValue.textContent = val.toFixed(2);
});

document.getElementById('headlights-toggle').addEventListener('change', (e) => {
  state.headlights = e.target.checked;
});

document.getElementById('wireframe-toggle').addEventListener('change', (e) => {
  state.wireframe = e.target.checked;
  if (bmwCar) bmwCar.setWireframe(state.wireframe);
});

document.getElementById('pulse-btn').addEventListener('click', triggerBoost);
document.getElementById('hero-pulse-btn').addEventListener('click', triggerBoost);
document.getElementById('reset-cam-btn').addEventListener('click', () => {
  setCameraMode('director');
});

// Keyboard shortcuts (1 - 4 camera shots, 0 = Auto Director)
window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.key === '1') setCameraMode('front34');
  if (e.key === '2') setCameraMode('wheel');
  if (e.key === '3') setCameraMode('chase');
  if (e.key === '4') setCameraMode('drone');
  if (e.key === '0') setCameraMode('director');
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

// Cinematic Camera Director Positions (safe distance so camera never clips inside chassis)
const desiredCamPos = new THREE.Vector3();
const desiredLookAt = new THREE.Vector3();

function computeDirectorCamera(shot, carX, elapsed) {
  const deskShift = window.innerWidth > 960 ? -1.15 : 0;

  if (shot === 'wheel') {
    // Low rolling side-profile pan framing full car + both spinning wheels right of hero card
    desiredCamPos.set(carX + 6.35, 1.0, 2.05);
    desiredLookAt.set(carX + deskShift * 1.3, 0.55, 0.25);
  } else if (shot === 'chase') {
    desiredCamPos.set(carX * 0.72 + deskShift * 0.7 + Math.sin(elapsed * 0.55) * 0.35, 1.72, -6.35);
    desiredLookAt.set(carX * 1.05 + deskShift * 0.85, 0.68, 3.2);
  } else if (shot === 'drone') {
    const angle = elapsed * 0.42;
    desiredCamPos.set(
      carX + Math.sin(angle) * 6.0,
      3.25 + Math.cos(angle) * 0.35,
      Math.cos(angle) * 6.0
    );
    desiredLookAt.set(carX + deskShift * 0.65, 0.55, 0.15);
  } else {
    // Hero front-quarter tracking shot
    desiredCamPos.set(carX + 3.25 + deskShift, 1.2 + Math.sin(elapsed * 0.85) * 0.06, 5.85);
    desiredLookAt.set(carX + deskShift * 0.95, 0.62, 0.2);
  }
}

// Animation Loop
const clock = new THREE.Clock();
let frameCount = 0;
let fpsTimer = 0;
const fpsEl = document.getElementById('fps-counter');
const speedEl = document.getElementById('live-speed');
const gearEl = document.getElementById('live-gear');

function animate() {
  requestAnimationFrame(animate);

  const rawDt = Math.min(clock.getDelta(), 0.05);
  const dt = rawDt * state.speed;
  const elapsed = clock.elapsedTime;

  state.pulse = Math.max(0, state.pulse - rawDt * 1.5);
  const driveSpeed = state.speed * (1.0 + state.pulse * 0.45);

  const carX = Math.sin(elapsed * 0.46 * Math.min(state.speed, 1.5)) * 1.35;
  const dx = Math.cos(elapsed * 0.46 * Math.min(state.speed, 1.5)) * 0.46;
  const yaw = Math.atan2(dx, 2.2);
  const steerAngle = yaw * 0.65;

  const isNight = CINEMATIC_ENVS[state.envId].isNight;
  if (bmwCar) {
    bmwCar.root.position.x = carX;
    bmwCar.root.rotation.y = yaw * 0.42;
    bmwCar.updateDrive(dt, elapsed, driveSpeed, steerAngle, state.pulse, state.headlights, isNight);
  }

  roadWorld.update(dt, driveSpeed);

  let activeShot = state.camMode;
  if (state.camMode === 'director') {
    state.shotTimer += rawDt;
    if (state.shotTimer >= 5.0) {
      state.shotTimer = 0;
      state.shotIndex = (state.shotIndex + 1) % CAM_SHOTS.length;
    }
    activeShot = CAM_SHOTS[state.shotIndex];
  }

  if (!state.manualOrbit) {
    computeDirectorCamera(activeShot, carX, elapsed);
    camera.position.lerp(desiredCamPos, Math.min(rawDt * 3.8, 1));
    controls.target.lerp(desiredLookAt, Math.min(rawDt * 5.0, 1));
  } else {
    controls.target.set(carX, 0.6, 0);
  }

  // Dynamic lens FOV widening during M Downshift Boost
  const targetFov = 44 + state.pulse * 4.5 + Math.max(0, state.speed - 1.0) * 2.0;
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov += (targetFov - camera.fov) * Math.min(rawDt * 6, 1);
    camera.updateProjectionMatrix();
  }

  controls.update();
  composer.render();

  const kmh = Math.round(218 * state.speed + state.pulse * 48 + Math.sin(elapsed * 3.2) * 4);
  const gear = kmh > 250 ? 7 : kmh > 205 ? 6 : kmh > 155 ? 5 : 4;
  speedEl.textContent = `${Math.max(45, kmh)} KM/H`;
  gearEl.textContent = `GEAR ${gear}`;

  frameCount++;
  fpsTimer += rawDt;
  if (fpsTimer >= 0.5) {
    fpsEl.textContent = `${Math.round(frameCount / fpsTimer)} FPS`;
    frameCount = 0;
    fpsTimer = 0;
  }
}

animate();

// Backend Integration (Node.js / Express API)
async function initBackend() {
  const statusPill = document.getElementById('server-status');
  const statusText = statusPill.querySelector('.status-text');

  try {
    const [healthRes, scenesRes, contactRes] = await Promise.all([
      fetch('/api/health'),
      fetch('/api/scenes'),
      fetch('/api/contact')
    ]);

    if (healthRes.ok) {
      statusPill.classList.add('online');
      statusText.textContent = 'Node.js Online';
    } else {
      statusText.textContent = 'API Degraded';
    }

    if (scenesRes.ok) {
      const data = await scenesRes.json();
      for (const item of data.scenes || []) {
        state.scenesMeta[item.id] = item;
      }
      switchEnvironment(state.envId);
    }

    if (contactRes.ok) {
      const data = await contactRes.json();
      renderTransmissions(data.inquiries || []);
    }
  } catch {
    statusText.textContent = 'Offline Mode';
  }
}

function renderTransmissions(items) {
  const list = document.getElementById('tx-list');
  const countEl = document.getElementById('tx-count');
  countEl.textContent = String(items.length);

  if (!items.length) {
    list.innerHTML = '<li class="tx-empty">No reservations yet. Book the first drive!</li>';
    return;
  }

  list.innerHTML = '';
  for (const item of items.slice(0, 6)) {
    const li = document.createElement('li');
    li.className = 'tx-item';

    const title = document.createElement('strong');
    title.textContent = item.name;

    const meta = document.createElement('div');
    meta.className = 'tx-meta';
    meta.textContent = `${item.projectType} · ${item.paint || 'M Motorsport Edition'}`;

    const msg = document.createElement('div');
    msg.className = 'tx-msg';
    msg.textContent = item.message;

    li.append(title, meta, msg);
    list.appendChild(li);
  }
}

const form = document.getElementById('contact-form');
const feedback = document.getElementById('form-feedback');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  feedback.className = 'form-feedback';
  feedback.textContent = 'Submitting reservation...';

  const payload = {
    name: form.name.value,
    email: form.email.value,
    projectType: form.projectType.value,
    paint: form.paint.value,
    message: form.message.value
  };

  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok) {
      feedback.classList.add('err');
      feedback.textContent = data.error || 'Reservation failed.';
      return;
    }

    feedback.classList.add('ok');
    feedback.textContent = data.message || 'Reservation confirmed!';
    form.reset();
    document.getElementById('paintInput').value = BMW_PAINTS[state.paint].name;
    triggerBoost();

    const listRes = await fetch('/api/contact');
    if (listRes.ok) {
      const listData = await listRes.json();
      renderTransmissions(listData.inquiries || []);
    }
  } catch {
    feedback.classList.add('err');
    feedback.textContent = 'Could not reach Node.js backend.';
  }
});

initBackend();
