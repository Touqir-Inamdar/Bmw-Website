import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';
import {
  createAsphaltTextures,
  createBeamTexture,
  createCarbonWeaveTexture,
  createConcreteBarrierTexture,
  createContactShadowTexture,
  createCurbTexture,
  createLeatherGrainBump,
  createMetallicFlakeRoughness,
  createRubberBumpTexture
} from './textures.js';

export const BMW_PAINTS = {
  factory: {
    name: 'M Motorsport Edition',
    hex: 0xf4f6fa,
    useMap: true,
    accentCss: '#38bdf8',
    accent2Css: '#e2231a',
    caliper: 0xdc2626
  },
  portimao: {
    name: 'Portimao Blue',
    hex: 0x134294,
    useMap: false,
    accentCss: '#38bdf8',
    accent2Css: '#1c69d4',
    caliper: 0xdc2626
  },
  isle: {
    name: 'Isle of Man Green',
    hex: 0x0a4d30,
    useMap: false,
    accentCss: '#34d399',
    accent2Css: '#059669',
    caliper: 0xd97706
  },
  toronto: {
    name: 'Toronto Red',
    hex: 0xa81616,
    useMap: false,
    accentCss: '#f87171',
    accent2Css: '#e2231a',
    caliper: 0x1d4ed8
  },
  sapphire: {
    name: 'Black Sapphire',
    hex: 0x12161f,
    useMap: false,
    accentCss: '#60a5fa',
    accent2Css: '#e2231a',
    caliper: 0xdc2626
  },
  alpine: {
    name: 'Alpine White',
    hex: 0xdce2eb,
    useMap: false,
    accentCss: '#38bdf8',
    accent2Css: '#e2231a',
    caliper: 0x1c69d4
  }
};

export const CINEMATIC_ENVS = {
  circuit: {
    id: 'circuit',
    name: 'Nürburgring Dusk',
    panorama: '/assets/bmw-track-360.jpg',
    fogColor: 0x453b34,
    fogDensity: 0.0085,
    isNight: false
  },
  autobahn: {
    id: 'autobahn',
    name: 'Midnight Autobahn',
    panorama: '/assets/bmw-autobahn-360.jpg',
    fogColor: 0x070b14,
    fogDensity: 0.011,
    isNight: true
  }
};

function bakeWorldFloatGeometry(mesh) {
  const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  const out = new THREE.BufferGeometry();

  const srcPos = src.attributes.position;
  const posArr = new Float32Array(srcPos.count * 3);
  for (let i = 0; i < srcPos.count; i++) {
    posArr[i * 3] = srcPos.getX(i);
    posArr[i * 3 + 1] = srcPos.getY(i);
    posArr[i * 3 + 2] = srcPos.getZ(i);
  }
  out.setAttribute('position', new THREE.BufferAttribute(posArr, 3));

  if (src.attributes.normal) {
    const srcNorm = src.attributes.normal;
    const normArr = new Float32Array(srcNorm.count * 3);
    for (let i = 0; i < srcNorm.count; i++) {
      normArr[i * 3] = srcNorm.getX(i);
      normArr[i * 3 + 1] = srcNorm.getY(i);
      normArr[i * 3 + 2] = srcNorm.getZ(i);
    }
    out.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  }

  if (src.attributes.uv) {
    const srcUv = src.attributes.uv;
    const uvArr = new Float32Array(srcUv.count * 2);
    for (let i = 0; i < srcUv.count; i++) {
      uvArr[i * 2] = srcUv.getX(i);
      uvArr[i * 2 + 1] = srcUv.getY(i);
    }
    out.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  }

  out.applyMatrix4(mesh.matrixWorld);
  out.computeBoundingBox();
  src.dispose();
  return out;
}

function createWheelBlurTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const cx = 128;
  const cy = 128;

  for (let i = 0; i < 40; i++) {
    const r = 34 + i * 2.1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(210, 220, 235, 0.22)' : 'rgba(90, 100, 118, 0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  return new THREE.CanvasTexture(canvas);
}

function splitMergedWheels(carGroup) {
  carGroup.updateMatrixWorld(true);

  const rimMeshes = [];
  const tireMeshes = [];
  const caliperMeshes = [];

  carGroup.traverse((obj) => {
    if (!obj.isMesh) return;
    const matName = obj.material?.name || '';
    if (matName.includes('Meshesm8rim1')) rimMeshes.push(obj);
    else if (matName.includes('Meshesm8rim0011')) tireMeshes.push(obj);
    else if (matName.includes('Caliper1')) caliperMeshes.push(obj);
  });

  if (rimMeshes.length === 0 && tireMeshes.length === 0) {
    return { steerMounts: [], spinners: [], blurMat: null };
  }

  const wheelSetBox = new THREE.Box3();
  const bakedParts = [];

  for (const [list, kind] of [
    [rimMeshes, 'rims'],
    [tireMeshes, 'tires'],
    [caliperMeshes, 'calipers']
  ]) {
    for (const m of list) {
      const baked = bakeWorldFloatGeometry(m);
      if (kind !== 'calipers') wheelSetBox.union(baked.boundingBox);
      bakedParts.push({ geom: baked, mat: m.material, kind });
      m.visible = false;
    }
  }

  const wheelMid = wheelSetBox.getCenter(new THREE.Vector3());

  const buckets = {
    LF: { rims: [], tires: [], calipers: [] },
    RF: { rims: [], tires: [], calipers: [] },
    LR: { rims: [], tires: [], calipers: [] },
    RR: { rims: [], tires: [], calipers: [] }
  };

  for (const part of bakedParts) {
    const pos = part.geom.attributes.position;
    const norm = part.geom.attributes.normal;
    const uv = part.geom.attributes.uv;

    const perQuad = {
      LF: { pos: [], norm: [], uv: [] },
      RF: { pos: [], norm: [], uv: [] },
      LR: { pos: [], norm: [], uv: [] },
      RR: { pos: [], norm: [], uv: [] }
    };

    for (let i = 0; i < pos.count; i += 3) {
      const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
      const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      const quad = (cx < wheelMid.x ? 'L' : 'R') + (cz > wheelMid.z ? 'F' : 'R');

      for (let v = 0; v < 3; v++) {
        const idx = i + v;
        perQuad[quad].pos.push(pos.getX(idx), pos.getY(idx), pos.getZ(idx));
        if (norm) perQuad[quad].norm.push(norm.getX(idx), norm.getY(idx), norm.getZ(idx));
        if (uv) perQuad[quad].uv.push(uv.getX(idx), uv.getY(idx));
      }
    }

    for (const q of ['LF', 'RF', 'LR', 'RR']) {
      if (perQuad[q].pos.length === 0) continue;
      const qGeo = new THREE.BufferGeometry();
      qGeo.setAttribute('position', new THREE.Float32BufferAttribute(perQuad[q].pos, 3));
      if (perQuad[q].norm.length) {
        qGeo.setAttribute('normal', new THREE.Float32BufferAttribute(perQuad[q].norm, 3));
      }
      if (perQuad[q].uv.length) {
        qGeo.setAttribute('uv', new THREE.Float32BufferAttribute(perQuad[q].uv, 2));
      }
      qGeo.computeBoundingBox();
      buckets[q][part.kind].push({ geo: qGeo, mat: part.mat });
    }

    part.geom.dispose();
  }

  const steerMounts = [];
  const spinners = [];
  const blurMat = new THREE.MeshBasicMaterial({
    map: createWheelBlurTexture(),
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  for (const q of ['LF', 'RF', 'LR', 'RR']) {
    const rotatingItems = [...buckets[q].rims, ...buckets[q].tires];
    const staticItems = buckets[q].calipers;
    if (rotatingItems.length === 0) continue;

    const combinedBox = new THREE.Box3();
    rotatingItems.forEach((it) => combinedBox.union(it.geo.boundingBox));
    const center = combinedBox.getCenter(new THREE.Vector3());
    const wSize = combinedBox.getSize(new THREE.Vector3());

    const steerPivot = new THREE.Group();
    steerPivot.position.copy(center);

    for (const it of staticItems) {
      it.geo.translate(-center.x, -center.y, -center.z);
      it.geo.computeBoundingBox();
      it.geo.computeBoundingSphere();
      const calMesh = new THREE.Mesh(it.geo, it.mat);
      calMesh.castShadow = true;
      steerPivot.add(calMesh);
    }

    const spinPivot = new THREE.Group();
    steerPivot.add(spinPivot);

    for (const it of rotatingItems) {
      it.geo.translate(-center.x, -center.y, -center.z);
      it.geo.computeBoundingBox();
      it.geo.computeBoundingSphere();
      const subMesh = new THREE.Mesh(it.geo, it.mat);
      subMesh.castShadow = true;
      subMesh.receiveShadow = true;
      spinPivot.add(subMesh);
    }

    // Subtle rotational spoke motion-blur disc inside rim face
    const sideSign = q.startsWith('L') ? -1 : 1;
    const blurDisc = new THREE.Mesh(new THREE.RingGeometry(0.06, wSize.y * 0.34, 32), blurMat);
    blurDisc.rotation.y = Math.PI / 2;
    blurDisc.position.x = sideSign * (wSize.x * 0.44);
    spinPivot.add(blurDisc);

    carGroup.add(steerPivot);
    if (q.endsWith('F')) steerMounts.push(steerPivot);
    spinners.push(spinPivot);
  }

  return { steerMounts, spinners, blurMat };
}

export async function loadRealBMWModel(onProgress) {
  const carbonTex = createCarbonWeaveTexture();
  const flakeRoughness = createMetallicFlakeRoughness();
  const leatherBump = createLeatherGrainBump();
  const rubberBump = createRubberBumpTexture();

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  const gltf = await new Promise((resolve, reject) => {
    loader.load(
      '/models/bmw-m4.glb',
      resolve,
      (xhr) => {
        if (onProgress && xhr.total) {
          onProgress(Math.round((xhr.loaded / xhr.total) * 100));
        }
      },
      reject
    );
  });

  const modelWrapper = new THREE.Group();
  const rawScene = gltf.scene;
  modelWrapper.add(rawScene);
  modelWrapper.updateMatrixWorld(true);

  const headCenter = new THREE.Vector3();
  const tailCenter = new THREE.Vector3();
  let headCount = 0;
  let tailCount = 0;

  rawScene.traverse((obj) => {
    if (!obj.isMesh) return;
    const matName = obj.material?.name || '';
    const box = new THREE.Box3().setFromObject(obj);
    const c = box.getCenter(new THREE.Vector3());
    if (matName.includes('headlight') || matName.includes('led111')) {
      headCenter.add(c);
      headCount++;
    } else if (matName.includes('redlight')) {
      tailCenter.add(c);
      tailCount++;
    }
  });
  if (headCount > 0) headCenter.divideScalar(headCount);
  if (tailCount > 0) tailCenter.divideScalar(tailCount);

  const rawBox = new THREE.Box3().setFromObject(rawScene);
  const rawSize = rawBox.getSize(new THREE.Vector3());

  if (rawSize.x > rawSize.z) {
    rawScene.rotation.y = Math.PI / 2;
    modelWrapper.updateMatrixWorld(true);
    const tmpH = new THREE.Vector3(headCenter.z, headCenter.y, -headCenter.x);
    const tmpT = new THREE.Vector3(tailCenter.z, tailCenter.y, -tailCenter.x);
    if (headCount > 0 && tailCount > 0 && tmpH.z < tmpT.z) {
      rawScene.rotation.y += Math.PI;
    }
  } else if (headCount > 0 && tailCount > 0 && headCenter.z < tailCenter.z) {
    rawScene.rotation.y = Math.PI;
  }

  modelWrapper.updateMatrixWorld(true);

  const orientedBox = new THREE.Box3().setFromObject(rawScene);
  const orientedSize = orientedBox.getSize(new THREE.Vector3());
  const scaleFactor = 4.7 / Math.max(orientedSize.z, 0.001);
  rawScene.scale.multiplyScalar(scaleFactor);
  modelWrapper.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(rawScene);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
  rawScene.position.x -= scaledCenter.x;
  rawScene.position.z -= scaledCenter.z;
  rawScene.position.y -= scaledBox.min.y;
  modelWrapper.updateMatrixWorld(true);

  const bodyMaterials = [];
  let caliperMat = null;
  let headlightLedMat = null;
  let taillightMat = null;
  const allMeshes = [];

  rawScene.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    allMeshes.push(obj);

    const oldMat = obj.material;
    if (!oldMat) return;
    const name = oldMat.name || '';

    if (name === 'Meshesbody151Mtl' || name === 'Mesheszx1Mtl') {
      const pbrBody = new THREE.MeshPhysicalMaterial({
        name,
        map: oldMat.map || null,
        roughnessMap: flakeRoughness,
        color: 0xf4f6fa,
        metalness: 0.68,
        roughness: 0.22,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.05
      });
      obj.material = pbrBody;
      bodyMaterials.push({ mat: pbrBody, origMap: oldMat.map || null });
    } else if (name === 'Mesheswindows1Mtl') {
      obj.material = new THREE.MeshPhysicalMaterial({
        name,
        color: 0x09111c,
        metalness: 0.22,
        roughness: 0.06,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.68,
        envMapIntensity: 1.25
      });
    } else if (name === 'Meshesheadlight51Mtl') {
      obj.material = new THREE.MeshPhysicalMaterial({
        name,
        color: 0x101826,
        metalness: 0.15,
        roughness: 0.06,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.32
      });
    } else if (name === 'Meshesled111Mtl') {
      headlightLedMat = new THREE.MeshStandardMaterial({
        name,
        map: oldMat.map || null,
        color: 0xffffff,
        emissive: 0xdbeafe,
        emissiveIntensity: 3.1,
        roughness: 0.15
      });
      obj.material = headlightLedMat;
    } else if (name === 'Meshesredlight1Mtl') {
      taillightMat = new THREE.MeshStandardMaterial({
        name,
        color: 0xff1a2b,
        emissive: 0xef4444,
        emissiveIntensity: 3.1,
        roughness: 0.15
      });
      obj.material = taillightMat;
    } else if (name === 'Mesheschrome51Mtl') {
      obj.material = new THREE.MeshStandardMaterial({
        name,
        color: 0xd4dde8,
        metalness: 0.94,
        roughness: 0.14,
        envMapIntensity: 1.05
      });
    } else if (name === 'Meshesm8rim1Mtl') {
      obj.material = new THREE.MeshPhysicalMaterial({
        name,
        map: oldMat.map || null,
        color: 0xd0d7e2,
        metalness: 0.88,
        roughness: 0.22,
        clearcoat: 0.45,
        envMapIntensity: 1.05
      });
    } else if (name === 'Meshesm8rim0011Mtl') {
      obj.material = new THREE.MeshStandardMaterial({
        name,
        map: oldMat.map || null,
        bumpMap: rubberBump,
        bumpScale: 0.004,
        color: 0x16181c,
        roughness: 0.86,
        metalness: 0.04,
        envMapIntensity: 0.4
      });
    } else if (name === 'Caliper1Mtl') {
      caliperMat = new THREE.MeshStandardMaterial({
        name,
        color: 0xdc2626,
        metalness: 0.32,
        roughness: 0.36,
        envMapIntensity: 0.6
      });
      obj.material = caliperMat;
    } else if (name === 'Meshesblack161Mtl') {
      obj.material = new THREE.MeshPhysicalMaterial({
        name,
        map: carbonTex,
        bumpMap: carbonTex,
        bumpScale: 0.008,
        color: 0xffffff,
        metalness: 0.35,
        roughness: 0.26,
        clearcoat: 0.78,
        envMapIntensity: 0.9
      });
    } else if (name === 'Meshespillars1Mtl') {
      obj.material = new THREE.MeshPhysicalMaterial({
        name,
        color: 0x10141c,
        metalness: 0.32,
        roughness: 0.32,
        clearcoat: 0.4
      });
    } else if (name === 'Mesheslivery1Mtl') {
      obj.material = new THREE.MeshPhysicalMaterial({
        name,
        map: oldMat.map || null,
        color: 0xffffff,
        metalness: 0.3,
        roughness: 0.24,
        clearcoat: 0.82
      });
    } else if (name === 'Meshesinterior71Mtl' || name === 'Meshesinterior231Mtl') {
      obj.material = new THREE.MeshStandardMaterial({
        name,
        map: oldMat.map || null,
        bumpMap: leatherBump,
        bumpScale: 0.004,
        roughness: 0.64,
        metalness: 0.1
      });
    }
  });

  const { steerMounts, spinners, blurMat } = splitMergedWheels(modelWrapper);

  const carRoot = new THREE.Group();
  const chassisRig = new THREE.Group();
  chassisRig.add(modelWrapper);
  carRoot.add(chassisRig);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    opacity: 0.92,
    depthWrite: false
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 5.2), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.012;
  carRoot.add(contactShadow);

  // Headlight beams + Red Taillight asphalt glow
  const beamMat = new THREE.MeshBasicMaterial({
    map: createBeamTexture('224, 242, 254'),
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 8.0), beamMat);
    beam.rotation.x = -Math.PI / 2 + 0.025;
    beam.position.set(side * 0.6, 0.14, 6.2);
    chassisRig.add(beam);
  }

  const tailGlowMat = new THREE.MeshBasicMaterial({
    map: createBeamTexture('239, 68, 68'),
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const tailGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 3.2), tailGlowMat);
  tailGlow.rotation.x = -Math.PI / 2;
  tailGlow.rotation.z = Math.PI;
  tailGlow.position.set(0, 0.025, -3.7);
  chassisRig.add(tailGlow);

  // Subtle Quad Exhaust M-Shift Flames on boost
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const flames = [];
  for (const xPos of [-0.56, -0.43, 0.43, 0.56]) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.28, 10), flameMat);
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(xPos, 0.24, -2.42);
    chassisRig.add(flame);
    flames.push(flame);
  }

  return {
    root: carRoot,
    setPaint(paintKey) {
      const spec = BMW_PAINTS[paintKey] || BMW_PAINTS.factory;
      for (const entry of bodyMaterials) {
        entry.mat.map = spec.useMap ? entry.origMap : null;
        entry.mat.color.setHex(spec.hex);
        entry.mat.needsUpdate = true;
      }
      if (caliperMat) caliperMat.color.setHex(spec.caliper);
    },
    setWireframe(enabled) {
      allMeshes.forEach((m) => {
        if (m.material) m.material.wireframe = enabled;
      });
      spinners.forEach((sp) => {
        sp.traverse((c) => {
          if (c.isMesh && c.material) c.material.wireframe = enabled;
        });
      });
    },
    updateDrive(dt, elapsed, driveSpeed, steerAngle, pulse, headlightsOn, isNight) {
      const spinDelta = dt * driveSpeed * 18.0;
      for (const sp of spinners) {
        sp.rotation.x += spinDelta;
      }
      for (const sm of steerMounts) {
        sm.rotation.y = steerAngle;
      }

      if (blurMat) {
        blurMat.opacity = Math.min(0.42, driveSpeed * 0.24);
      }

      chassisRig.rotation.z = -steerAngle * 0.2;
      chassisRig.rotation.x = -pulse * 0.018;
      chassisRig.position.y = Math.sin(elapsed * 20.0) * 0.004 * Math.min(driveSpeed, 1.5);

      const flash = pulse * 2.8;
      if (headlightLedMat) {
        headlightLedMat.emissiveIntensity = (headlightsOn ? 3.1 : 0.2) + flash;
      }
      if (taillightMat) {
        taillightMat.emissiveIntensity = (headlightsOn ? 3.1 : 0.35) + pulse * 1.6;
      }
      beamMat.opacity = headlightsOn ? (isNight ? 0.52 : 0.14) + pulse * 0.28 : 0.0;
      tailGlowMat.opacity = headlightsOn ? (isNight ? 0.34 : 0.14) + pulse * 0.22 : 0.0;

      flameMat.opacity = pulse > 0.22 ? (pulse - 0.22) * 0.95 : 0.0;
      const fs = 0.75 + Math.random() * 0.55;
      flames.forEach((f) => f.scale.set(1, fs, 1));
    }
  };
}

export function createCinematicRoadWorld(scene, renderer) {
  const worldGroup = new THREE.Group();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texLoader = new THREE.TextureLoader();

  const loadedEnvs = {};
  let activeSkybox = null;

  function applyPanorama(envId, tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.mapping = THREE.EquirectangularReflectionMapping;

    const skybox = new GroundedSkybox(tex, 1.55, 76, 128);
    skybox.position.y = 1.55;
    const envRT = pmrem.fromEquirectangular(tex);
    loadedEnvs[envId] = { skybox, envTex: envRT.texture };

    if (currentEnvId === envId) {
      if (activeSkybox) worldGroup.remove(activeSkybox);
      activeSkybox = skybox;
      worldGroup.add(skybox);
      scene.environment = envRT.texture;
    }
  }

  for (const [id, spec] of Object.entries(CINEMATIC_ENVS)) {
    texLoader.load(spec.panorama, (tex) => applyPanorama(id, tex));
  }

  // Scrolling High-Detail Asphalt Road (with micro-aggregate roughnessMap!)
  const dayAsphalt = createAsphaltTextures(false);
  const nightAsphalt = createAsphaltTextures(true);

  const roadMat = new THREE.MeshStandardMaterial({
    map: dayAsphalt.map,
    roughnessMap: dayAsphalt.roughnessMap,
    roughness: 0.72,
    metalness: 0.18,
    envMapIntensity: 0.65
  });
  const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 180), roadMat);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.y = 0.002;
  roadMesh.receiveShadow = true;
  worldGroup.add(roadMesh);

  // Scrolling FIA Track Curbs with subtle tire scuffs
  const curbTex = createCurbTexture();
  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.68 });
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 180), curbMat);
    curb.position.set(side * 6.35, 0.015, 0);
    curb.receiveShadow = true;
    worldGroup.add(curb);
  }

  // Weathered Concrete Barriers & Corrugated Armco Guardrails (open past 7.9m to reveal real 360° Eifel hills & highway!)
  const barrierTex = createConcreteBarrierTexture();
  const concreteMat = new THREE.MeshStandardMaterial({
    map: barrierTex,
    bumpMap: barrierTex,
    bumpScale: 0.015,
    roughness: 0.9,
    metalness: 0.06
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x8a95a6,
    metalness: 0.85,
    roughness: 0.28
  });

  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 180), concreteMat);
    wall.position.set(side * 7.75, 0.31, 0);
    worldGroup.add(wall);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 180), railMat);
    rail.position.set(side * 7.22, 0.5, 0);
    worldGroup.add(rail);
  }

  // Pooled Rushing Track Props (Guardrail Posts & Tapered Highway Light Poles)
  const TRACK_LENGTH = 160;
  const HALF_LEN = TRACK_LENGTH / 2;

  const postGeo = new THREE.BoxGeometry(0.08, 0.66, 0.08);
  const posts = [];
  for (let i = 0; i < 44; i++) {
    const z = -HALF_LEN + (i / 44) * TRACK_LENGTH;
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, railMat);
      post.position.set(side * 7.31, 0.33, z);
      worldGroup.add(post);
      posts.push(post);
    }
  }

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2f3846, metalness: 0.78, roughness: 0.32 });
  const lampHeadMat = new THREE.MeshBasicMaterial({ color: 0xffe4b5 });
  const poles = [];
  for (let i = 0; i < 10; i++) {
    const z = -HALF_LEN + i * 16;
    for (const side of [-1, 1]) {
      const pole = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.1, 5.2, 8), poleMat);
      shaft.position.y = 2.6;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.07, 0.07), poleMat);
      arm.position.set(side * -0.62, 5.15, 0);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.16), lampHeadMat);
      lamp.position.set(side * -1.22, 5.1, 0);
      pole.add(shaft, arm, lamp);
      pole.position.set(side * 8.15, 0, z);
      worldGroup.add(pole);
      poles.push(pole);
    }
  }

  // Subtle High-Speed Air & Mist Streaks
  const streakCount = 85;
  const streakGeo = new THREE.BufferGeometry();
  const streakPos = new Float32Array(streakCount * 6);
  for (let i = 0; i < streakCount; i++) {
    const x = (Math.random() - 0.5) * 13;
    const y = 0.08 + Math.random() * 2.6;
    const z = (Math.random() - 0.5) * 60;
    const len = 1.6 + Math.random() * 2.4;
    streakPos[i * 6] = x;
    streakPos[i * 6 + 1] = y;
    streakPos[i * 6 + 2] = z;
    streakPos[i * 6 + 3] = x;
    streakPos[i * 6 + 4] = y;
    streakPos[i * 6 + 5] = z - len;
  }
  streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
  const streakMat = new THREE.LineBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending
  });
  const streaks = new THREE.LineSegments(streakGeo, streakMat);
  worldGroup.add(streaks);

  let currentEnvId = 'circuit';

  return {
    root: worldGroup,
    setEnvironment(envId) {
      const spec = CINEMATIC_ENVS[envId] || CINEMATIC_ENVS.circuit;
      currentEnvId = spec.id;
      scene.fog = new THREE.FogExp2(spec.fogColor, spec.fogDensity);

      const asph = spec.isNight ? nightAsphalt : dayAsphalt;
      roadMat.map = asph.map;
      roadMat.roughnessMap = asph.roughnessMap;
      roadMat.roughness = spec.isNight ? 0.55 : 0.78;
      roadMat.metalness = spec.isNight ? 0.45 : 0.16;
      roadMat.needsUpdate = true;

      lampHeadMat.color.setHex(spec.isNight ? 0x93c5fd : 0xffe4b5);

      if (loadedEnvs[envId]) {
        if (activeSkybox) worldGroup.remove(activeSkybox);
        activeSkybox = loadedEnvs[envId].skybox;
        worldGroup.add(activeSkybox);
        scene.environment = loadedEnvs[envId].envTex;
      }
    },
    update(dt, driveSpeed) {
      const worldMove = dt * driveSpeed * 34.0;
      const asph = currentEnvId === 'autobahn' ? nightAsphalt : dayAsphalt;
      asph.map.offset.y -= worldMove * 0.15;
      asph.roughnessMap.offset.y -= worldMove * 0.15;
      curbTex.offset.y -= worldMove * 0.275;
      barrierTex.offset.x -= worldMove * 0.24;

      const recycle = (obj) => {
        obj.position.z -= worldMove;
        if (obj.position.z < -HALF_LEN) obj.position.z += TRACK_LENGTH;
      };
      for (const p of posts) recycle(p);
      for (const pl of poles) recycle(pl);

      const sArr = streakGeo.attributes.position.array;
      const streakMove = worldMove * 1.45;
      for (let i = 0; i < streakCount; i++) {
        const i0 = i * 6;
        sArr[i0 + 2] -= streakMove;
        sArr[i0 + 5] -= streakMove;
        if (sArr[i0 + 2] < -30) {
          sArr[i0 + 2] += 60;
          sArr[i0 + 5] += 60;
        }
      }
      streakGeo.attributes.position.needsUpdate = true;
    }
  };
}
