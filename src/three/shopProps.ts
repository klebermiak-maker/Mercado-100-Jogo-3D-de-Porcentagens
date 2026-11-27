import * as THREE from 'three';
import { ShopThemeDef } from '../types/game';
import {
  createAwningTexture,
  createContactShadowTexture,
  createRegisterScreenController,
  createWoodTextures,
  RegisterScreenController,
} from './proceduralTextures';

export interface CashRegisterRig {
  group: THREE.Group;
  drawer: THREE.Group;
  scannerGlow: THREE.MeshStandardMaterial;
  screenController: RegisterScreenController;
}

export interface PercentageMatrixRig {
  group: THREE.Group;
  instancedMesh: THREE.InstancedMesh;
  updateBlocks: (highlightedCount: number, elapsed: number, delta: number) => void;
}

export interface CelebrationRig {
  mesh: THREE.InstancedMesh;
  trigger: (origin: THREE.Vector3) => void;
  update: (delta: number) => void;
}

export interface ShopEnvironmentRig {
  group: THREE.Group;
  awningMat: THREE.MeshStandardMaterial;
  wallMat: THREE.MeshStandardMaterial;
  accentMats: THREE.MeshStandardMaterial[];
  applyTheme: (theme: ShopThemeDef, maxAnisotropy: number) => void;
}

export function createDisplayPedestal(shadowTex: THREE.CanvasTexture): {
  group: THREE.Group;
  turntable: THREE.Group;
} {
  const group = new THREE.Group();

  // Contact shadow flush above counter
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.1),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  group.add(shadowPlane);

  // Turned wooden pedestal base (LatheGeometry)
  const lathePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.82, 0.0),
    new THREE.Vector2(0.82, 0.08),
    new THREE.Vector2(0.72, 0.14),
    new THREE.Vector2(0.66, 0.22),
    new THREE.Vector2(0.76, 0.26),
    new THREE.Vector2(0.76, 0.34),
    new THREE.Vector2(0.0, 0.34),
  ];
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.06,
  });
  const baseMesh = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 36), baseMat);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Brushed brass accent rim
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.86,
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.024, 12, 36), brassMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.32;
  rim.castShadow = true;
  group.add(rim);

  // Inner velvet mat
  const feltMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.92,
    metalness: 0.0,
  });
  const felt = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.025, 32), feltMat);
  felt.position.y = 0.348;
  felt.receiveShadow = true;
  group.add(felt);

  const turntable = new THREE.Group();
  turntable.position.y = 0.36;
  group.add(turntable);

  return { group, turntable };
}

export function createCashRegister(
  shadowTex: THREE.CanvasTexture,
  maxAnisotropy: number
): CashRegisterRig {
  const group = new THREE.Group();

  // Contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 1.9),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.28,
    metalness: 0.18,
  });
  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.62,
    metalness: 0.25,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.92,
  });
  const keyMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.4,
    metalness: 0.05,
  });
  const accentKeyMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.32,
    metalness: 0.08,
  });

  // 1. Base chassis housing
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.34, 1.18), darkSlateMat);
  chassis.position.y = 0.18;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // 2. Animated sliding cash drawer
  const drawer = new THREE.Group();
  const drawerFace = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 0.92), bodyMat);
  drawerFace.position.set(0, 0.18, 0.16);
  drawerFace.castShadow = true;
  drawer.add(drawerFace);

  const drawerHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 12), chromeMat);
  drawerHandle.rotation.z = Math.PI / 2;
  drawerHandle.position.set(0, 0.19, 0.65);
  drawer.add(drawerHandle);

  // Golden coins inside drawer
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.18,
    metalness: 0.92,
  });
  for (let c = 0; c < 4; c++) {
    const coinStack = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 16), goldMat);
    coinStack.position.set(-0.42 + c * 0.28, 0.24, 0.32);
    drawer.add(coinStack);
  }
  group.add(drawer);

  // 3. Upper angled terminal body
  const upperShape = new THREE.Shape();
  upperShape.moveTo(-0.56, 0);
  upperShape.lineTo(0.54, 0);
  upperShape.lineTo(0.54, 0.22);
  upperShape.lineTo(0.02, 0.62);
  upperShape.lineTo(-0.56, 0.62);
  upperShape.closePath();

  const upperGeo = new THREE.ExtrudeGeometry(upperShape, {
    depth: 1.44,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 3,
  });
  upperGeo.rotateY(-Math.PI / 2);
  upperGeo.center();

  const upperBody = new THREE.Mesh(upperGeo, bodyMat);
  upperBody.position.set(0, 0.64, -0.04);
  upperBody.castShadow = true;
  upperBody.receiveShadow = true;
  group.add(upperBody);

  // 4. Tactile keypad array on slanted deck
  for (let r = 0; r < 3; r++) {
    for (let col = 0; col < 4; col++) {
      const isOk = r === 2 && col === 3;
      const key = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.045, 0.12),
        isOk ? accentKeyMat : keyMat
      );
      key.position.set(-0.34 + col * 0.23, 0.66 - r * 0.09, 0.13 + r * 0.13);
      key.rotation.x = 0.62;
      key.castShadow = true;
      group.add(key);
    }
  }

  // 5. Elevated LCD Monitor bezel + dynamic CanvasTexture screen
  const screenController = createRegisterScreenController(maxAnisotropy);
  const monitorNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.26, 16), chromeMat);
  monitorNeck.position.set(-0.15, 1.02, -0.32);
  monitorNeck.castShadow = true;
  group.add(monitorNeck);

  const monitorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.88, 0.1), darkSlateMat);
  monitorFrame.position.set(-0.15, 1.44, -0.26);
  monitorFrame.rotation.x = -0.14;
  monitorFrame.castShadow = true;
  group.add(monitorFrame);

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.24, 0.76),
    new THREE.MeshBasicMaterial({ map: screenController.texture })
  );
  screenMesh.position.set(-0.15, 1.44, -0.205);
  screenMesh.rotation.x = -0.14;
  group.add(screenMesh);

  // 6. Glowing scanner bar at front lip (reacts when hovering dragged tags!)
  const scannerGlow = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.1,
  });
  const scannerBar = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.04, 0.08), scannerGlow);
  scannerBar.position.set(0, 0.37, 0.57);
  group.add(scannerBar);

  // 7. Receipt paper slot + curled paper ribbon
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    roughness: 0.88,
  });
  const receipt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.015), paperMat);
  receipt.position.set(0.55, 1.04, -0.28);
  receipt.rotation.x = -0.22;
  group.add(receipt);

  return { group, drawer, scannerGlow, screenController };
}

// Pre-allocated scratch helpers for zero-GC matrix animation
const _dummy = new THREE.Object3D();
const _colorOrange = new THREE.Color(0xf97316);
const _colorEmerald = new THREE.Color(0x10b981);
const _colorTemp = new THREE.Color();

export function createPercentageMatrix(shadowTex: THREE.CanvasTexture): PercentageMatrixRig {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.2),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.38,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  // Wooden frame easel holding the 10x10 percentage grid
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.2,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.75,
  });

  const board = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.88, 0.1), frameMat);
  board.position.set(0, 1.08, -0.05);
  board.rotation.x = -0.14;
  board.castShadow = true;
  board.receiveShadow = true;
  group.add(board);

  const standBase = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.12, 0.56), frameMat);
  standBase.position.set(0, 0.06, 0.04);
  standBase.castShadow = true;
  standBase.receiveShadow = true;
  group.add(standBase);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.08, 0.12), trimMat);
  topTrim.position.set(0, 2.02, -0.18);
  topTrim.rotation.x = -0.14;
  group.add(topTrim);

  // 100-Block InstancedMesh (10x10 grid = 100%!)
  const blockGeo = new THREE.BoxGeometry(0.142, 0.142, 0.085);
  const blockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.08,
  });

  const instancedMesh = new THREE.InstancedMesh(blockGeo, blockMat, 100);
  instancedMesh.castShadow = true;
  instancedMesh.receiveShadow = true;
  instancedMesh.frustumCulled = false;

  const boardContainer = new THREE.Group();
  boardContainer.position.set(0, 1.08, 0.02);
  boardContainer.rotation.x = -0.14;
  boardContainer.add(instancedMesh);
  group.add(boardContainer);

  const currentPop = new Float32Array(100);

  const updateBlocks = (highlightedCount: number, elapsed: number, delta: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(highlightedCount)));
    const dampAlpha = 1 - Math.exp(-10 * Math.min(delta, 0.1));

    for (let i = 0; i < 100; i++) {
      const col = i % 10;
      const row = Math.floor(i / 10);
      const isDiscount = i < clamped;

      const targetZ = isDiscount ? 0.11 + Math.sin(elapsed * 2.8 + col * 0.35 + row * 0.2) * 0.012 : 0.0;
      currentPop[i] += (targetZ - currentPop[i]) * dampAlpha;

      const x = (col - 4.5) * 0.168;
      const y = (4.5 - row) * 0.168;
      const scale = isDiscount ? 1.04 : 0.94;

      _dummy.position.set(x, y, currentPop[i]);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(scale, scale, isDiscount ? 1.35 : 0.85);
      _dummy.updateMatrix();
      instancedMesh.setMatrixAt(i, _dummy.matrix);

      _colorTemp.copy(isDiscount ? _colorOrange : _colorEmerald);
      instancedMesh.setColorAt(i, _colorTemp);
    }

    instancedMesh.instanceMatrix.needsUpdate = true;
    if (instancedMesh.instanceColor) {
      instancedMesh.instanceColor.needsUpdate = true;
    }
  };

  updateBlocks(25, 0, 1);

  return { group, instancedMesh, updateBlocks };
}

export function createShopEnvironment(
  initialTheme: ShopThemeDef,
  maxAnisotropy: number
): ShopEnvironmentRig {
  const group = new THREE.Group();
  const { map: woodMap, roughnessMap: woodRough } = createWoodTextures(maxAnisotropy);

  // 1. Main wide boutique counter top (y = 0 surface!)
  const counterMat = new THREE.MeshStandardMaterial({
    map: woodMap,
    roughnessMap: woodRough,
    roughness: 0.62,
    metalness: 0.04,
  });
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.26, 4.2), counterMat);
  counterTop.position.set(0, -0.13, 0.2);
  counterTop.receiveShadow = true;
  group.add(counterTop);

  // Counter front apron with subtle panel trim
  const apronMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.72,
    metalness: 0.02,
  });
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(12.0, 2.6, 3.6), apronMat);
  counterBase.position.set(0, -1.56, 0.1);
  counterBase.receiveShadow = true;
  group.add(counterBase);

  // 2. Back studio wall (spacious, warm, never cramped)
  const wallMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialTheme.wallHex),
    roughness: 0.88,
    metalness: 0.02,
  });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 16), wallMat);
  backWall.position.set(0, 4.5, -3.6);
  backWall.receiveShadow = true;
  group.add(backWall);

  // 3. Overhead striped market awning
  const awningTex = createAwningTexture(initialTheme.awningA, initialTheme.awningB, maxAnisotropy);
  const awningMat = new THREE.MeshStandardMaterial({
    map: awningTex,
    roughness: 0.82,
    metalness: 0.0,
  });
  const awningRoof = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.14, 2.2), awningMat);
  awningRoof.position.set(0, 4.15, -2.15);
  awningRoof.rotation.x = 0.26;
  awningRoof.castShadow = true;
  group.add(awningRoof);

  // Scalloped front valance bar
  const valance = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.36, 0.1), awningMat);
  valance.position.set(0, 3.74, -1.1);
  group.add(valance);

  // 4. Background display shelves + colorful store boxes
  const shelfWoodMat = new THREE.MeshStandardMaterial({
    color: 0xd4a373,
    roughness: 0.65,
  });
  [-2.6, 2.6].forEach((sx) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.11, 0.55), shelfWoodMat);
    shelf.position.set(sx, 2.05, -3.28);
    shelf.receiveShadow = true;
    group.add(shelf);
  });

  const accentMats: THREE.MeshStandardMaterial[] = [
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.42 }),
    new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.48 }),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38 }),
  ];

  const boxSpecs = [
    { x: -3.5, y: 2.34, w: 0.48, h: 0.46, d: 0.38, m: 0 },
    { x: -2.85, y: 2.28, w: 0.54, h: 0.34, d: 0.36, m: 1 },
    { x: -2.15, y: 2.38, w: 0.44, h: 0.54, d: 0.36, m: 2 },
    { x: 2.05, y: 2.32, w: 0.52, h: 0.42, d: 0.36, m: 3 },
    { x: 2.78, y: 2.4, w: 0.46, h: 0.58, d: 0.36, m: 1 },
    { x: 3.45, y: 2.28, w: 0.52, h: 0.34, d: 0.36, m: 0 },
  ];
  boxSpecs.forEach((b) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), accentMats[b.m]);
    mesh.position.set(b.x, b.y, -3.26);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  });

  // 5. Two grounded composite potted plants framing the far edges of the counter
  const potMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.78 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.95 });

  [-4.4, 4.4].forEach((px) => {
    const plant = new THREE.Group();
    const potPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.22, 0),
      new THREE.Vector2(0.3, 0.42),
      new THREE.Vector2(0.33, 0.46),
      new THREE.Vector2(0.27, 0.46),
      new THREE.Vector2(0, 0.42),
    ];
    const pot = new THREE.Mesh(new THREE.LatheGeometry(potPts, 18), potMat);
    pot.castShadow = true;
    plant.add(pot);

    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.25, 0.04, 16), soilMat);
    soil.position.y = 0.41;
    plant.add(soil);

    for (let l = 0; l < 5; l++) {
      const a = (l / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), leafMat);
      leaf.scale.set(0.75, 1.45, 0.45);
      leaf.position.set(Math.cos(a) * 0.14, 0.58 + (l % 2) * 0.08, Math.sin(a) * 0.14);
      leaf.rotation.z = Math.cos(a) * -0.45;
      leaf.rotation.x = Math.sin(a) * 0.45;
      leaf.castShadow = true;
      plant.add(leaf);
    }

    plant.position.set(px, 0, -0.55);
    group.add(plant);
  });

  const applyTheme = (theme: ShopThemeDef, aniso: number) => {
    wallMat.color.set(theme.wallHex);
    const oldMap = awningMat.map;
    awningMat.map = createAwningTexture(theme.awningA, theme.awningB, aniso);
    awningMat.needsUpdate = true;
    if (oldMap) oldMap.dispose();
    accentMats[0].color.set(theme.accentHex);
  };

  return { group, awningMat, wallMat, accentMats, applyTheme };
}

export function createCelebrationParticles(): CelebrationRig {
  const count = 48;
  const geo = new THREE.CylinderGeometry(0.085, 0.085, 0.022, 12);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.78,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const rot = new Float32Array(count * 3);
  const life = new Float32Array(count);

  const palette = [
    new THREE.Color(0xfacc15),
    new THREE.Color(0xf97316),
    new THREE.Color(0x10b981),
    new THREE.Color(0x38bdf8),
    new THREE.Color(0xf43f5e),
  ];

  for (let i = 0; i < count; i++) {
    mesh.setColorAt(i, palette[i % palette.length]);
    _dummy.position.set(0, -10, 0);
    _dummy.scale.setScalar(0.001);
    _dummy.updateMatrix();
    mesh.setMatrixAt(i, _dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const trigger = (origin: THREE.Vector3) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2.8;
      pos[i * 3] = origin.x + (Math.random() - 0.5) * 0.4;
      pos[i * 3 + 1] = origin.y + 0.35;
      pos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.3;

      vel[i * 3] = Math.cos(angle) * speed;
      vel[i * 3 + 1] = 3.2 + Math.random() * 3.0;
      vel[i * 3 + 2] = Math.sin(angle) * speed;

      rot[i * 3] = Math.random() * Math.PI;
      rot[i * 3 + 1] = Math.random() * Math.PI;
      rot[i * 3 + 2] = Math.random() * Math.PI;
      life[i] = 1.3 + Math.random() * 0.8;
    }
  };

  const update = (delta: number) => {
    let anyActive = false;
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < count; i++) {
      if (life[i] > 0) {
        anyActive = true;
        life[i] -= dt;
        vel[i * 3 + 1] -= 8.8 * dt;
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        rot[i * 3] += 7.5 * dt;
        rot[i * 3 + 1] += 5.2 * dt;

        const scale = Math.max(0.001, Math.min(1, life[i] * 1.4));
        _dummy.position.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
        _dummy.rotation.set(rot[i * 3], rot[i * 3 + 1], rot[i * 3 + 2]);
        _dummy.scale.setScalar(scale);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
      }
    }
    if (anyActive) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  };

  return { mesh, trigger, update };
}

export { createContactShadowTexture };
