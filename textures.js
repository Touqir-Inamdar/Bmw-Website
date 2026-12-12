import * as THREE from 'three';

export function createCarbonWeaveTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0c0f14';
  ctx.fillRect(0, 0, 64, 64);

  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      const diag = (x + y) % 16 === 0;
      ctx.fillStyle = diag ? '#1e2531' : '#11151d';
      ctx.fillRect(x, y, 6, 4);
      ctx.fillStyle = diag ? '#161b24' : '#262e3d';
      ctx.fillRect(x + 2, y + 4, 6, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(30, 30);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMetallicFlakeRoughness() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2c2c2c';
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    const v = 28 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 1, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 42);
  return tex;
}

export function createLeatherGrainBump() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    const r = 1 + Math.random() * 1.6;
    const v = 100 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

export function createRubberBumpTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#7a7a7a';
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 2800; i++) {
    const v = 95 + Math.floor(Math.random() * 60);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  return tex;
}

export function createConcreteBarrierTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2d323b';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 6500; i++) {
    const v = 34 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  // Vertical expansion joints & tire scuff streaks
  ctx.fillStyle = 'rgba(12, 14, 18, 0.55)';
  ctx.fillRect(0, 0, 4, 256);
  ctx.fillRect(128, 0, 3, 256);
  ctx.fillStyle = 'rgba(16, 18, 22, 0.28)';
  ctx.fillRect(0, 180, 256, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAsphaltTextures(isNight) {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  ctx.fillStyle = isNight ? '#10141d' : '#1a1d24';
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = isNight ? '#707070' : '#b8b8b8';
  rCtx.fillRect(0, 0, size, size);

  // Fine mineral tarmac aggregate
  for (let i = 0; i < 55000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const base = isNight ? 13 : 24;
    const v = base + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 4})`;
    ctx.fillRect(x, y, 2, 2);

    const rv = isNight ? 80 + Math.floor(Math.random() * 70) : 140 + Math.floor(Math.random() * 65);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(x, y, 2, 2);
  }

  // Polished wet/rubberized tire grooves (smoother roughness in tracks!)
  for (const cx of [315, 709]) {
    const g = ctx.createLinearGradient(cx - 85, 0, cx + 85, 0);
    g.addColorStop(0, 'rgba(6,8,12,0)');
    g.addColorStop(0.5, 'rgba(5,7,11,0.38)');
    g.addColorStop(1, 'rgba(6,8,12,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 85, 0, 170, size);

    const rg = rCtx.createLinearGradient(cx - 85, 0, cx + 85, 0);
    rg.addColorStop(0, 'rgba(35,35,35,0)');
    rg.addColorStop(0.5, isNight ? 'rgba(28,28,28,0.82)' : 'rgba(95,95,95,0.55)');
    rg.addColorStop(1, 'rgba(35,35,35,0)');
    rCtx.fillStyle = rg;
    rCtx.fillRect(cx - 85, 0, 170, size);
  }

  // Edge solid lines
  ctx.fillStyle = isNight ? 'rgba(210, 224, 248, 0.56)' : 'rgba(225, 232, 242, 0.68)';
  ctx.fillRect(36, 0, 16, size);
  ctx.fillRect(972, 0, 16, size);

  // Dashed center line
  ctx.fillStyle = isNight ? 'rgba(220, 230, 248, 0.62)' : 'rgba(235, 240, 248, 0.74)';
  ctx.fillRect(504, 48, 16, 360);
  ctx.fillRect(504, 560, 16, 360);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 24);
  map.anisotropy = 8;
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, 24);
  roughnessMap.anisotropy = 8;

  return { map, roughnessMap };
}

export function createCurbTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 64, 128);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 128, 64, 128);

  // Subtle tire rubber scuffs across curbing
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = 'rgba(18, 20, 24, 0.16)';
    ctx.fillRect(Math.random() * 64, Math.random() * 256, 8, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 44);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBeamTexture(colorStr = '224, 242, 254') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Elliptical soft cone fading smoothly to zero on all four edges
  const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
  grad.addColorStop(0, `rgba(${colorStr}, 0.48)`);
  grad.addColorStop(0.45, `rgba(${colorStr}, 0.18)`);
  grad.addColorStop(0.8, `rgba(${colorStr}, 0.04)`);
  grad.addColorStop(1, `rgba(${colorStr}, 0.0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

export function createContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 256, 26, 128, 256, 128);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
  grad.addColorStop(0.62, 'rgba(0, 0, 0, 0.54)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);
  return new THREE.CanvasTexture(canvas);
}
