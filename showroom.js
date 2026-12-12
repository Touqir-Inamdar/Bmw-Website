import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  createBeamTexture,
  createCarbonWeaveTexture,
  createContactShadowTexture,
  createLeatherGrainBump,
  createMetallicFlakeRoughness,
  createRubberBumpTexture
} from './textures.js';

const BMW_PAINTS = {
  factory: { name: 'M Motorsport Edition', hex: 0xf4f6fa, useMap: true, caliper: 0xdc2626 },
  portimao: { name: 'Portimao Blue', hex: 0x134294, useMap: false, caliper: 0xdc2626 },
  isle: { name: 'Isle of Man Green', hex: 0x0a4d30, useMap: false, caliper: 0xd97706 },
  toronto: { name: 'Toronto Red', hex: 0xa81616, useMap: false, caliper: 0x1d4ed8 },
  sapphire: { name: 'Black Sapphire', hex: 0x12161f, useMap: false, caliper: 0xdc2626 },
  alpine: { name: 'Alpine White', hex: 0xdce2eb, useMap: false, caliper: 0x1c69d4 }
};

const PART_CATALOG = {
  Meshesengine51Mtl: {
    title: 'S58 TwinPower Turbo Engine',
    tag: 'Powertrain',
    desc: '3.0L twin-turbocharged inline-6 producing 543 HP with forged crankshaft and track cooling.',
    offset: new THREE.Vector3(0, 1.38, 1.18)
  },
  Meshesinterior71Mtl: {
    title: 'M Carbon Bucket Seats & Cabin',
    tag: 'Interior',
    desc: 'Full Merino leather M Sport seating with illuminated M4 headrests and carbon seatbacks.',
    offset: new THREE.Vector3(0, 1.08, -0.15)
  },
  Meshesinterior231Mtl: {
    title: 'M Steering & Center Console',
    tag: 'Cockpit Trim',
    desc: 'M leather steering wheel with M1/M2 buttons, carbon shift paddles, and center tunnel.',
    offset: new THREE.Vector3(-0.36, 0.98, 0.18)
  },
  Meshesdash11Mtl: {
    title: 'BMW Live Cockpit Curved Display',
    tag: 'Digital Dash',
    desc: 'High-resolution driver instrument cluster and iDrive M telemetry display.',
    offset: new THREE.Vector3(-0.22, 1.18, 0.56)
  },
  Mesheswindows1Mtl: {
    title: 'Acoustic Laminated Glass Canopy',
    tag: 'Greenhouse',
    desc: 'Flush-mounted tinted windshield, coupe side glass, and fastback rear window.',
    offset: new THREE.Vector3(0, 1.92, -0.1)
  },
  Meshesbody151Mtl: {
    title: 'M4 Sculpted Body Shell',
    tag: 'Chassis',
    desc: 'Lightweight aluminum-intensive coupe fenders, doors, and widebody rear quarters.',
    offset: new THREE.Vector3(0, 0.44, 0)
  },
  Mesheszx1Mtl: {
    title: 'Power-Dome Hood & Aero Panels',
    tag: 'Bodywork',
    desc: 'Contoured aluminum hood and M-specific aerodynamic bumper surfaces.',
    offset: new THREE.Vector3(0, 0.78, 0.45)
  },
  Mesheslivery1Mtl: {
    title: 'BMW M Motorsport Livery',
    tag: 'Motorsport Trim',
    desc: 'Signature M tri-color exterior racing stripes and carbon weave graphic surfaces.',
    offset: new THREE.Vector3(0, 0.72, -0.22)
  },
  Meshespiggrill1Mtl: {
    title: 'BMW M Kidney Grille & Intakes',
    tag: 'Front Aero',
    desc: 'Frameless vertical twin-kidney air intakes engineered for maximum radiator airflow.',
    offset: new THREE.Vector3(0, 0.28, 1.88)
  },
  Meshesheadlight51Mtl: {
    title: 'BMW Laserlight Housing',
    tag: 'Optics',
    desc: 'Shadowline adaptive LED headlight assemblies with precision optical lenses.',
    offset: new THREE.Vector3(0, 0.52, 1.62)
  },
  Meshesled111Mtl: {
    title: 'Angel Eyes LED Signatures',
    tag: 'Lighting',
    desc: 'Iconic twin-corona daytime running light elements and laser high-beam modules.',
    offset: new THREE.Vector3(0, 0.58, 1.74)
  },
  Meshesredlight1Mtl: {
    title: 'OLED L-Shaped Taillights',
    tag: 'Rear Optics',
    desc: 'Sculpted 3D red LED rear light blades wrapping the M4 rear quarters.',
    offset: new THREE.Vector3(0, 0.52, -1.85)
  },
  Meshesblack161Mtl: {
    title: 'M Carbon Splitter & Diffuser',
    tag: 'Carbon Fiber',
    desc: '2x2 twill woven carbon fiber front splitter, rocker blades, rear diffuser, and lip spoiler.',
    offset: new THREE.Vector3(0, 0.14, -0.95)
  },
  Meshespillars1Mtl: {
    title: 'Structural Pillars & Undertray',
    tag: 'Structure',
    desc: 'High-strength A/B/C pillar framing and flat aerodynamic underbody paneling.',
    offset: new THREE.Vector3(0, 0.62, -0.35)
  },
  Mesheschrome51Mtl: {
    title: 'Quad M Titanium Exhaust Tips',
    tag: 'Exhaust',
    desc: '100mm quad sport exhaust finishers integrated into the rear M diffuser.',
    offset: new THREE.Vector3(0, 0.12, -2.05)
  },
  Mesheslogo11Mtl: {
    title: 'BMW Roundel Emblems',
    tag: 'Heritage',
    desc: 'Signature BMW blue-and-white roundel badges and M Competition badging.',
    offset: new THREE.Vector3(0, 0.74, 1.52)
  }
};

const canvas = document.getElementById('webgl-canvas');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

RectAreaLightUniformsLib.init();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0e14);

const camera = new THREE.PerspectiveCamera(
  44,
  window.innerWidth / window.innerHeight,
  0.05,
  150
);
const EXTERIOR_POS = new THREE.Vector3(4.1, 1.42, 5.4);
const EXTERIOR_TARGET = new THREE.Vector3(-0.85, 0.62, 0.1);
camera.position.copy(EXTERIOR_POS);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.38;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minPolarAngle = 0.15;
controls.minDistance = 0.15;
controls.maxDistance = 12.5;
controls.target.copy(EXTERIOR_TARGET);

// Showroom Architectural Lighting
const hemiLight = new THREE.HemisphereLight(0xf1f5f9, 0x20242c, 0.48);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.65);
keyLight.position.set(4.5, 11, 5.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 26;
keyLight.shadow.camera.left = -6;
keyLight.shadow.camera.right = 6;
keyLight.shadow.camera.top = 6;
keyLight.shadow.camera.bottom = -6;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);

// Overhead Showroom Linear LED Softbox Strips
const strip1 = new THREE.RectAreaLight(0xffffff, 5.8, 1.2, 8.5);
strip1.position.set(-1.6, 5.2, 0);
strip1.lookAt(0, 0.5, 0);
scene.add(strip1);

const strip2 = new THREE.RectAreaLight(0xe0f2fe, 5.8, 1.2, 8.5);
strip2.position.set(1.6, 5.2, 0);
strip2.lookAt(0, 0.5, 0);
scene.add(strip2);

const warmFill = new THREE.RectAreaLight(0xffdcb8, 2.4, 6.0, 2.0);
warmFill.position.set(-6.0, 1.8, -3.5);
warmFill.lookAt(0, 0.6, 0);
scene.add(warmFill);

// Subtle Real Floor Throw for Headlights & Taillights
const headFloorGlowMat = new THREE.MeshBasicMaterial({
  map: createBeamTexture('220, 238, 255'),
  transparent: true,
  opacity: 0.24,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
for (const side of [-1, 1]) {
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 4.4), headFloorGlowMat);
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(side * 0.58, 0.007, 4.3);
  scene.add(beam);
}

const tailFloorGlowMat = new THREE.MeshBasicMaterial({
  map: createBeamTexture('239, 68, 68'),
  transparent: true,
  opacity: 0.2,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});
const tailFloorGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.6), tailFloorGlowMat);
tailFloorGlow.rotation.x = -Math.PI / 2;
tailFloorGlow.rotation.z = Math.PI;
tailFloorGlow.position.set(0, 0.007, -3.45);
scene.add(tailFloorGlow);

// Fallback RoomEnvironment while 360 showroom panorama loads
const pmrem = new THREE.PMREMGenerator(renderer);
const fallbackEnv = pmrem.fromScene(new RoomEnvironment(), 0.04);
scene.environment = fallbackEnv.texture;

// Ground-Projected Real 360° Luxury Showroom Interior
const texLoader = new THREE.TextureLoader();
texLoader.load('/assets/bmw-showroom-360.jpg', (showroomTex) => {
  showroomTex.colorSpace = THREE.SRGBColorSpace;
  showroomTex.mapping = THREE.EquirectangularReflectionMapping;

  const skybox = new GroundedSkybox(showroomTex, 1.55, 26, 128);
  skybox.position.y = 1.55;
  scene.add(skybox);

  const showroomPMREM = pmrem.fromEquirectangular(showroomTex);
  scene.environment = showroomPMREM.texture;
  fallbackEnv.dispose();
  pmrem.dispose();
});

// Transparent Shadow Catcher + Grounded Contact Shadow directly on concrete showroom floor
const shadowCatcher = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 18),
  new THREE.ShadowMaterial({ opacity: 0.58 })
);
shadowCatcher.rotation.x = -Math.PI / 2;
shadowCatcher.position.y = 0.003;
shadowCatcher.receiveShadow = true;
scene.add(shadowCatcher);

const contactShadowMat = new THREE.MeshBasicMaterial({
  map: createContactShadowTexture(),
  transparent: true,
  opacity: 0.82,
  depthWrite: false
});
const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 5.1), contactShadowMat);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = 0.005;
scene.add(contactShadow);

// Machined Brushed-Titanium Turntable Bezel + Recessed Light Ring
const metalTrimRing = new THREE.Mesh(
  new THREE.RingGeometry(2.88, 2.95, 96),
  new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.92,
    roughness: 0.24,
    side: THREE.DoubleSide
  })
);
metalTrimRing.rotation.x = -Math.PI / 2;
metalTrimRing.position.y = 0.004;
scene.add(metalTrimRing);

const plinthRing = new THREE.Mesh(
  new THREE.RingGeometry(2.84, 2.875, 96),
  new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide
  })
);
plinthRing.rotation.x = -Math.PI / 2;
plinthRing.position.y = 0.006;
scene.add(plinthRing);

// Post-processing
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.22,
  0.25,
  1.08
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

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

const state = {
  paint: 'portimao',
  explodeTarget: 0,
  explodeCurrent: 0,
  headlights: true,
  translucentGlass: true,
  viewMode: 'exterior',
  hoveredPart: null
};

const carAssembly = new THREE.Group();
scene.add(carAssembly);

const traceLinesGroup = new THREE.Group();
scene.add(traceLinesGroup);

const explodableParts = [];
const bodyMaterials = [];
let caliperMaterial = null;
let glassMaterial = null;
let headlightLedMat = null;
let taillightMat = null;
let cockpitAnchor = new THREE.Vector3(-0.34, 0.96, -0.15);

const pinGeo = new THREE.SphereGeometry(0.018, 12, 12);

function registerExplodableMesh(geom, mat, meta, baseCenter, rawOffset) {
  const halfHeight = (geom.boundingBox.max.y - geom.boundingBox.min.y) * 0.5;
  const offsetVec = rawOffset.clone();
  const minCenterY = halfHeight + 0.04;
  if (baseCenter.y + offsetVec.y < minCenterY) {
    offsetVec.y = Math.max(0.05, minCenterY - baseCenter.y);
  }

  geom.translate(-baseCenter.x, -baseCenter.y, -baseCenter.z);
  geom.computeBoundingBox();
  geom.computeBoundingSphere();

  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.copy(baseCenter);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.partMeta = meta;
  mesh.userData.basePos = baseCenter.clone();
  mesh.userData.explodeOffset = offsetVec;

  // Hairline trace line + glowing anchor pin
  const lineGeo = new THREE.BufferGeometry().setFromPoints([
    baseCenter.clone(),
    baseCenter.clone()
  ]);
  const lineMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0
  });
  const traceLine = new THREE.Line(lineGeo, lineMat);
  traceLinesGroup.add(traceLine);

  const pinMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0
  });
  const pinDot = new THREE.Mesh(pinGeo, pinMat);
  pinDot.position.copy(baseCenter);
  traceLinesGroup.add(pinDot);

  mesh.userData.traceLine = traceLine;
  mesh.userData.pinDot = pinDot;

  carAssembly.add(mesh);
  explodableParts.push(mesh);
  return mesh;
}

async function initRealCarParts() {
  const loaderEl = document.getElementById('model-loader');
  const loaderText = document.getElementById('loader-text');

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
        if (xhr.total) {
          loaderText.textContent = `Loading Real BMW M4 Parts (${Math.round((xhr.loaded / xhr.total) * 100)}%)...`;
        }
      },
      reject
    );
  });

  const wrapper = new THREE.Group();
  const rawScene = gltf.scene;
  wrapper.add(rawScene);
  wrapper.updateMatrixWorld(true);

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
  if (headCount) headCenter.divideScalar(headCount);
  if (tailCount) tailCenter.divideScalar(tailCount);

  const rawBox = new THREE.Box3().setFromObject(rawScene);
  const rawSize = rawBox.getSize(new THREE.Vector3());
  if (rawSize.x > rawSize.z) {
    rawScene.rotation.y = Math.PI / 2;
    wrapper.updateMatrixWorld(true);
    const tmpH = new THREE.Vector3(headCenter.z, headCenter.y, -headCenter.x);
    const tmpT = new THREE.Vector3(tailCenter.z, tailCenter.y, -tailCenter.x);
    if (headCount && tailCount && tmpH.z < tmpT.z) rawScene.rotation.y += Math.PI;
  } else if (headCount && tailCount && headCenter.z < tailCenter.z) {
    rawScene.rotation.y = Math.PI;
  }

  wrapper.updateMatrixWorld(true);
  const orientedSize = new THREE.Box3().setFromObject(rawScene).getSize(new THREE.Vector3());
  rawScene.scale.multiplyScalar(4.7 / Math.max(orientedSize.z, 0.001));
  wrapper.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(rawScene);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
  rawScene.position.x -= scaledCenter.x;
  rawScene.position.z -= scaledCenter.z;
  rawScene.position.y -= scaledBox.min.y;
  wrapper.updateMatrixWorld(true);

  const rimParts = [];
  const tireParts = [];
  const caliperParts = [];

  rawScene.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const oldMat = obj.material;
    const matName = oldMat.name || '';
    const geom = bakeWorldFloatGeometry(obj);

    if (matName.includes('Meshesm8rim1')) {
      const m = new THREE.MeshPhysicalMaterial({
        name: matName,
        map: oldMat.map || null,
        color: 0xd0d7e2,
        metalness: 0.9,
        roughness: 0.2,
        clearcoat: 0.45,
        envMapIntensity: 1.15
      });
      rimParts.push({ geom, mat: m });
      return;
    }

    if (matName.includes('Meshesm8rim0011')) {
      const m = new THREE.MeshStandardMaterial({
        name: matName,
        map: oldMat.map || null,
        bumpMap: rubberBump,
        bumpScale: 0.004,
        color: 0x16181c,
        roughness: 0.84,
        metalness: 0.05,
        envMapIntensity: 0.45
      });
      tireParts.push({ geom, mat: m });
      return;
    }

    if (matName.includes('Caliper1')) {
      if (!caliperMaterial) {
        caliperMaterial = new THREE.MeshStandardMaterial({
          name: matName,
          color: 0xdc2626,
          metalness: 0.35,
          roughness: 0.34,
          envMapIntensity: 0.7
        });
      }
      caliperParts.push({ geom, mat: caliperMaterial });
      return;
    }

    let mat = oldMat.clone();
    if (matName === 'Meshesbody151Mtl' || matName === 'Mesheszx1Mtl') {
      mat = new THREE.MeshPhysicalMaterial({
        name: matName,
        map: oldMat.map || null,
        roughnessMap: flakeRoughness,
        color: 0xf4f6fa,
        metalness: 0.7,
        roughness: 0.22,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.2
      });
      bodyMaterials.push({ mat, origMap: oldMat.map || null });
    } else if (matName === 'Mesheswindows1Mtl') {
      glassMaterial = new THREE.MeshPhysicalMaterial({
        name: matName,
        color: 0x0b1320,
        metalness: 0.18,
        roughness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        side: THREE.DoubleSide,
        envMapIntensity: 1.35
      });
      mat = glassMaterial;
    } else if (matName === 'Meshesheadlight51Mtl') {
      mat = new THREE.MeshPhysicalMaterial({
        name: matName,
        color: 0x101826,
        metalness: 0.15,
        roughness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.32
      });
    } else if (matName === 'Meshesled111Mtl') {
      headlightLedMat = new THREE.MeshStandardMaterial({
        name: matName,
        map: oldMat.map || null,
        color: 0xffffff,
        emissive: 0xdbeafe,
        emissiveIntensity: 2.8,
        roughness: 0.15
      });
      mat = headlightLedMat;
    } else if (matName === 'Meshesredlight1Mtl') {
      taillightMat = new THREE.MeshStandardMaterial({
        name: matName,
        color: 0xff1a2b,
        emissive: 0xef4444,
        emissiveIntensity: 2.8,
        roughness: 0.15
      });
      mat = taillightMat;
    } else if (matName === 'Mesheschrome51Mtl') {
      mat = new THREE.MeshStandardMaterial({
        name: matName,
        color: 0xd8e0ec,
        metalness: 0.96,
        roughness: 0.1,
        envMapIntensity: 1.25
      });
    } else if (matName === 'Meshesblack161Mtl') {
      mat = new THREE.MeshPhysicalMaterial({
        name: matName,
        map: carbonTex,
        bumpMap: carbonTex,
        bumpScale: 0.008,
        color: 0xffffff,
        metalness: 0.35,
        roughness: 0.26,
        clearcoat: 0.8,
        clearcoatRoughness: 0.1,
        envMapIntensity: 0.95
      });
    } else if (matName === 'Meshespillars1Mtl') {
      mat = new THREE.MeshPhysicalMaterial({
        name: matName,
        color: 0x10141c,
        metalness: 0.34,
        roughness: 0.3,
        clearcoat: 0.45
      });
    } else if (matName === 'Mesheslivery1Mtl') {
      mat = new THREE.MeshPhysicalMaterial({
        name: matName,
        map: oldMat.map || null,
        color: 0xffffff,
        metalness: 0.32,
        roughness: 0.22,
        clearcoat: 0.85
      });
    } else if (matName === 'Meshesengine51Mtl') {
      mat = new THREE.MeshStandardMaterial({
        name: matName,
        map: oldMat.map || null,
        metalness: 0.76,
        roughness: 0.28,
        envMapIntensity: 1.15
      });
    } else if (matName === 'Meshesinterior71Mtl' || matName === 'Meshesinterior231Mtl') {
      mat = new THREE.MeshStandardMaterial({
        name: matName,
        map: oldMat.map || null,
        bumpMap: leatherBump,
        bumpScale: 0.004,
        roughness: 0.62,
        metalness: 0.12
      });
    } else if (matName === 'Meshesdash11Mtl') {
      mat = new THREE.MeshStandardMaterial({
        name: matName,
        map: oldMat.map || null,
        emissive: 0x38bdf8,
        emissiveMap: oldMat.map || null,
        emissiveIntensity: 0.88,
        roughness: 0.28
      });
    }

    const center = geom.boundingBox.getCenter(new THREE.Vector3());
    if (matName === 'Meshesdash11Mtl') {
      cockpitAnchor.set(center.x - 0.14, center.y + 0.16, center.z - 0.62);
    }

    const catalogEntry = PART_CATALOG[matName] || {
      title: `BMW M4 Component (${obj.name})`,
      tag: 'OEM Part',
      desc: 'Precision-engineered BMW M4 Competition chassis and aero component.',
      offset: center.clone().sub(new THREE.Vector3(0, 0.55, 0)).normalize().multiplyScalar(1.1)
    };

    registerExplodableMesh(geom, mat, catalogEntry, center, catalogEntry.offset);
  });

  // Split wheels, tires, and calipers into 4 corners
  const wheelBox = new THREE.Box3();
  [...rimParts, ...tireParts].forEach((p) => wheelBox.union(p.geom.boundingBox));
  const wheelMid = wheelBox.getCenter(new THREE.Vector3());

  const splitBuckets = { LF: [], RF: [], LR: [], RR: [] };
  const cornerLabel = {
    LF: 'Front-Left M8 Wheel & Tire',
    RF: 'Front-Right M8 Wheel & Tire',
    LR: 'Rear-Left M8 Wheel & Tire',
    RR: 'Rear-Right M8 Wheel & Tire'
  };

  for (const [list, kind] of [
    [rimParts, 'rim'],
    [tireParts, 'tire'],
    [caliperParts, 'caliper']
  ]) {
    for (const item of list) {
      const pos = item.geom.attributes.position;
      const norm = item.geom.attributes.normal;
      const uv = item.geom.attributes.uv;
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
        if (!perQuad[q].pos.length) continue;
        const qGeo = new THREE.BufferGeometry();
        qGeo.setAttribute('position', new THREE.Float32BufferAttribute(perQuad[q].pos, 3));
        if (perQuad[q].norm.length) {
          qGeo.setAttribute('normal', new THREE.Float32BufferAttribute(perQuad[q].norm, 3));
        }
        if (perQuad[q].uv.length) {
          qGeo.setAttribute('uv', new THREE.Float32BufferAttribute(perQuad[q].uv, 2));
        }
        qGeo.computeBoundingBox();
        splitBuckets[q].push({ geom: qGeo, mat: item.mat, kind });
      }
      item.geom.dispose();
    }
  }

  for (const q of ['LF', 'RF', 'LR', 'RR']) {
    const sideSign = q.startsWith('L') ? -1 : 1;
    const frontSign = q.endsWith('F') ? 1 : -1;

    for (const part of splitBuckets[q]) {
      const center = part.geom.boundingBox.getCenter(new THREE.Vector3());
      const isCaliper = part.kind === 'caliper';
      const offset = new THREE.Vector3(
        sideSign * (isCaliper ? 0.92 : 1.62),
        isCaliper ? 0.14 : 0.22,
        frontSign * (isCaliper ? 0.2 : 0.38)
      );

      const meta = isCaliper
        ? {
            title: `${cornerLabel[q].split(' ')[0]} M Compound Brake Caliper`,
            tag: 'Braking System',
            desc: '6-piston fixed M-Performance caliper gripping ventilated steel-alloy brake rotors.'
          }
        : {
            title: cornerLabel[q],
            tag: 'Wheel Assembly',
            desc: 'Forged M8 double-spoke alloy wheel wrapped in Michelin Pilot Sport 4S performance rubber.'
          };

      registerExplodableMesh(part.geom, part.mat, meta, center, offset);
    }
  }

  applyPaint(state.paint);
  loaderEl.classList.add('hidden');
}

function applyPaint(paintKey) {
  const spec = BMW_PAINTS[paintKey];
  if (!spec) return;
  state.paint = paintKey;

  for (const entry of bodyMaterials) {
    entry.mat.map = spec.useMap ? entry.origMap : null;
    entry.mat.color.setHex(spec.hex);
    entry.mat.needsUpdate = true;
  }
  if (caliperMaterial) {
    caliperMaterial.color.setHex(spec.caliper);
  }

  document.getElementById('paint-name').textContent = spec.name;
  document.querySelectorAll('#palette-buttons .palette-chip').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.paint === paintKey);
  });
}

function setExplode(targetVal) {
  state.explodeTarget = Math.max(0, Math.min(1, targetVal));
  const pct = Math.round(state.explodeTarget * 100);
  document.getElementById('explode-slider').value = String(state.explodeTarget);
  document.getElementById('explode-value').textContent = `${pct}%`;
  document.getElementById('explode-badge').textContent =
    pct > 5 ? `EXPLODED ${pct}%` : 'ASSEMBLED';

  const btnText = state.explodeTarget > 0.5 ? 'Rearrange Car' : 'Spread All Parts';
  document.getElementById('toggle-explode-btn').textContent = btnText;
  document.getElementById('drawer-explode-btn').textContent = btnText;
}

function highlightPart(mesh) {
  if (state.hoveredPart === mesh) return;

  if (state.hoveredPart && state.hoveredPart.userData.prevEmissive !== undefined) {
    const prevMat = state.hoveredPart.material;
    if (prevMat?.emissive) {
      prevMat.emissive.setHex(state.hoveredPart.userData.prevEmissive);
      prevMat.emissiveIntensity = state.hoveredPart.userData.prevIntensity;
    }
  }

  state.hoveredPart = mesh;
  if (!mesh) {
    canvas.style.cursor = 'grab';
    return;
  }

  canvas.style.cursor = 'pointer';
  const meta = mesh.userData.partMeta;
  if (meta) {
    document.getElementById('part-title').textContent = meta.title;
    document.getElementById('part-tag').textContent = meta.tag;
    document.getElementById('part-desc').textContent = meta.desc;
  }

  if (mesh.material?.emissive) {
    mesh.userData.prevEmissive = mesh.material.emissive.getHex();
    mesh.userData.prevIntensity = mesh.material.emissiveIntensity;
    mesh.material.emissive.setHex(0x1d4ed8);
    mesh.material.emissiveIntensity = 0.5;
  }
}

let camAnim = null;
function setViewMode(mode) {
  state.viewMode = mode;
  document.querySelectorAll('.scene-tab').forEach((t) => {
    const active = t.dataset.view === mode;
    t.classList.toggle('active', active);
    t.setAttribute('aria-selected', String(active));
  });

  if (mode === 'cockpit') {
    setExplode(0);
    controls.autoRotate = false;
    document.getElementById('auto-rotate-toggle').checked = false;
    document.getElementById('cam-badge').textContent = 'INSIDE COCKPIT';

    const camPos = cockpitAnchor.clone();
    const lookTarget = new THREE.Vector3(cockpitAnchor.x * 0.6, cockpitAnchor.y - 0.08, cockpitAnchor.z + 1.4);
    camAnim = { pos: camPos, target: lookTarget };
  } else if (mode === 'engine') {
    setExplode(0.9);
    controls.autoRotate = false;
    document.getElementById('auto-rotate-toggle').checked = false;
    document.getElementById('cam-badge').textContent = 'ENGINE & CHASSIS';
    camAnim = {
      pos: new THREE.Vector3(3.1, 2.35, 4.4),
      target: new THREE.Vector3(-0.4, 1.0, 0.85)
    };
  } else if (mode === 'top') {
    setExplode(0.95);
    controls.autoRotate = false;
    document.getElementById('auto-rotate-toggle').checked = false;
    document.getElementById('cam-badge').textContent = 'BLUEPRINT TOP';
    camAnim = {
      pos: new THREE.Vector3(0.1, 8.2, 0.9),
      target: new THREE.Vector3(-0.4, 0.5, 0)
    };
  } else {
    controls.autoRotate = document.getElementById('auto-rotate-toggle').checked;
    document.getElementById('cam-badge').textContent = 'SHOWROOM 360°';
    camAnim = {
      pos: EXTERIOR_POS.clone(),
      target: EXTERIOR_TARGET.clone()
    };
  }
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };
let isDragging = false;

canvas.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
  isDragging = true;
  camAnim = null;
});

canvas.addEventListener('pointermove', (e) => {
  if (isDragging || !explodableParts.length) return;
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(explodableParts, false);
  highlightPart(hits.length > 0 ? hits[0].object : null);
});

canvas.addEventListener('pointerup', (e) => {
  isDragging = false;
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(explodableParts, false);
  if (hits.length > 0) {
    highlightPart(hits[0].object);
    if (state.viewMode === 'cockpit') return;

    if (state.explodeTarget < 0.25) {
      setExplode(1.0);
    } else {
      setExplode(0.0);
    }
  }
});

// UI Event Listeners
const labPanel = document.getElementById('lab-panel');
document.getElementById('toggle-lab-btn').addEventListener('click', () => {
  labPanel.classList.toggle('open');
});
document.getElementById('close-lab-btn').addEventListener('click', () => {
  labPanel.classList.remove('open');
});

document.getElementById('palette-buttons').addEventListener('click', (e) => {
  const chip = e.target.closest('.palette-chip');
  if (chip) applyPaint(chip.dataset.paint);
});

document.querySelectorAll('.scene-tab').forEach((btn) => {
  btn.addEventListener('click', () => setViewMode(btn.dataset.view));
});

document.getElementById('inside-cabin-btn').addEventListener('click', () => {
  setViewMode('cockpit');
});

document.getElementById('explode-slider').addEventListener('input', (e) => {
  setExplode(parseFloat(e.target.value));
});

const toggleExplode = () => {
  setExplode(state.explodeTarget > 0.5 ? 0 : 1);
};
document.getElementById('toggle-explode-btn').addEventListener('click', toggleExplode);
document.getElementById('drawer-explode-btn').addEventListener('click', toggleExplode);

document.getElementById('auto-rotate-toggle').addEventListener('change', (e) => {
  controls.autoRotate = e.target.checked;
});

document.getElementById('headlights-toggle').addEventListener('change', (e) => {
  state.headlights = e.target.checked;
  if (headlightLedMat) headlightLedMat.emissiveIntensity = state.headlights ? 2.8 : 0.15;
  if (taillightMat) taillightMat.emissiveIntensity = state.headlights ? 2.8 : 0.25;
  headFloorGlowMat.opacity = state.headlights ? 0.24 : 0.0;
  tailFloorGlowMat.opacity = state.headlights ? 0.2 : 0.0;
});

document.getElementById('glass-toggle').addEventListener('change', (e) => {
  state.translucentGlass = e.target.checked;
  if (glassMaterial) {
    glassMaterial.opacity = state.translucentGlass ? 0.38 : 0.94;
    glassMaterial.depthWrite = !state.translucentGlass;
    glassMaterial.needsUpdate = true;
  }
});

document.getElementById('reset-cam-btn').addEventListener('click', () => {
  setExplode(0);
  setViewMode('exterior');
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  bloomPass.setSize(window.innerWidth, window.innerHeight);
});

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const clock = new THREE.Clock();
let frames = 0;
let fpsTime = 0;
const fpsEl = document.getElementById('fps-counter');

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  state.explodeCurrent += (state.explodeTarget - state.explodeCurrent) * Math.min(dt * 4.8, 1);
  const e = easeInOutCubic(state.explodeCurrent);

  contactShadowMat.opacity = 0.82 - e * 0.45;
  plinthRing.material.opacity = 0.35 + e * 0.35;

  for (const part of explodableParts) {
    part.position.copy(part.userData.basePos).addScaledVector(part.userData.explodeOffset, e);

    const trace = part.userData.traceLine;
    const pin = part.userData.pinDot;
    const showTrace = e > 0.04;
    if (trace) {
      trace.material.opacity = showTrace ? Math.min(0.32, e * 0.35) : 0.0;
      if (showTrace) {
        const posAttr = trace.geometry.attributes.position;
        posAttr.setXYZ(1, part.position.x, part.position.y, part.position.z);
        posAttr.needsUpdate = true;
      }
    }
    if (pin) {
      pin.material.opacity = showTrace ? Math.min(0.75, e * 0.85) : 0.0;
      pin.position.copy(part.position);
    }
  }

  if (camAnim) {
    camera.position.lerp(camAnim.pos, Math.min(dt * 4.5, 1));
    controls.target.lerp(camAnim.target, Math.min(dt * 5.5, 1));
    if (camera.position.distanceTo(camAnim.pos) < 0.03) {
      camAnim = null;
    }
  }

  controls.update();
  composer.render();

  frames++;
  fpsTime += dt;
  if (fpsTime >= 0.5) {
    fpsEl.textContent = `${Math.round(frames / fpsTime)} FPS`;
    frames = 0;
    fpsTime = 0;
  }
}

initRealCarParts();
animate();
