import * as THREE from 'three';
import { ProductId } from '../types/game';

function setShadows(group: THREE.Object3D): void {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function groundGroupToZero(group: THREE.Group): THREE.Group {
  const box = new THREE.Box3().setFromObject(group);
  const center = new THREE.Vector3();
  box.getCenter(center);
  group.children.forEach((child) => {
    child.position.x -= center.x;
    child.position.z -= center.z;
    child.position.y -= box.min.y;
  });
  setShadows(group);
  return group;
}

function createSkateModel(): THREE.Group {
  const group = new THREE.Group();

  // 1. Curved beveled skateboard deck
  const deckShape = new THREE.Shape();
  deckShape.moveTo(-0.55, -0.18);
  deckShape.lineTo(0.55, -0.18);
  deckShape.quadraticCurveTo(0.74, 0, 0.55, 0.18);
  deckShape.lineTo(-0.55, 0.18);
  deckShape.quadraticCurveTo(-0.74, 0, -0.55, -0.18);

  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 3,
  });
  deckGeo.rotateX(Math.PI / 2);

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.32,
    metalness: 0.05,
  });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.y = 0.24;
  group.add(deck);

  // 2. Matte grip tape layer
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.92,
    metalness: 0.0,
  });
  const grip = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.014, 0.31), gripMat);
  grip.position.y = 0.268;
  group.add(grip);

  // 3. Graphic stripe accent
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.28,
    metalness: 0.1,
  });
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.016, 0.312), stripeMat);
  stripe.position.y = 0.269;
  group.add(stripe);

  // 4-5. Metallic trucks & axles
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.22,
    metalness: 0.88,
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.45,
    metalness: 0.05,
  });
  const hubMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.25,
    metalness: 0.65,
  });

  const truckXs = [-0.36, 0.36];
  truckXs.forEach((tx) => {
    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.14), metalMat);
    basePlate.position.set(tx, 0.19, 0);
    group.add(basePlate);

    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 12), metalMat);
    hanger.rotation.x = Math.PI / 2;
    hanger.position.set(tx, 0.11, 0);
    group.add(hanger);

    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.09, 10), metalMat);
    strut.position.set(tx, 0.15, 0);
    group.add(strut);

    [-0.19, 0.19].forEach((wz) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 20), wheelMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(tx, 0.11, wz);
      group.add(wheel);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.066, 14), hubMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(tx, 0.11, wz);
      group.add(hub);
    });
  });

  group.rotation.y = -0.35;
  return groundGroupToZero(group);
}

function createMochilaModel(): THREE.Group {
  const group = new THREE.Group();

  // 1. Main backpack silhouette (extruded rounded arch)
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.32, 0);
  bodyShape.lineTo(0.32, 0);
  bodyShape.quadraticCurveTo(0.38, 0, 0.38, 0.08);
  bodyShape.lineTo(0.35, 0.62);
  bodyShape.quadraticCurveTo(0.32, 0.92, 0, 0.94);
  bodyShape.quadraticCurveTo(-0.32, 0.92, -0.35, 0.62);
  bodyShape.lineTo(-0.38, 0.08);
  bodyShape.quadraticCurveTo(-0.38, 0, -0.32, 0);

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 4,
  });
  bodyGeo.center();

  const fabricMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.78,
    metalness: 0.02,
  });
  const body = new THREE.Mesh(bodyGeo, fabricMat);
  body.position.y = 0.5;
  group.add(body);

  // 2. Front pocket
  const pocketMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.72,
    metalness: 0.04,
  });
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.14), pocketMat);
  pocket.position.set(0, 0.28, 0.23);
  group.add(pocket);

  // 3. Contrast bottom suede panel
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.88,
    metalness: 0.0,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.42), baseMat);
  base.position.set(0, 0.07, 0.01);
  group.add(base);

  // 4-5. Brushed gold zippers & pulls
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.24,
    metalness: 0.88,
  });
  const topZip = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.028, 0.03), brassMat);
  topZip.position.set(0, 0.42, 0.305);
  group.add(topZip);

  const zipPull = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.02), brassMat);
  zipPull.position.set(0.14, 0.39, 0.32);
  group.add(zipPull);

  // 6. Reflective patch badge
  const patchMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.2,
    metalness: 0.3,
  });
  const patch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 6), patchMat);
  patch.rotation.x = Math.PI / 2;
  patch.position.set(0, 0.68, 0.215);
  group.add(patch);

  // 7. Curved top handle (TubeGeometry)
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 0.94, 0),
    new THREE.Vector3(-0.08, 1.09, 0),
    new THREE.Vector3(0.08, 1.09, 0),
    new THREE.Vector3(0.14, 0.94, 0),
  ]);
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.65,
    metalness: 0.05,
  });
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 20, 0.032, 10, false), handleMat);
  group.add(handle);

  // 8-9. Side water bottle mesh pockets
  const sideMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.85,
  });
  [-0.41, 0.41].forEach((sx) => {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.085, 0.26, 14), sideMat);
    sp.position.set(sx, 0.24, 0.02);
    group.add(sp);
  });

  group.rotation.y = 0.28;
  return groundGroupToZero(group);
}

function createFoneModel(): THREE.Group {
  const group = new THREE.Group();

  // 1. Curved headband (TubeGeometry)
  const bandPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI;
    bandPts.push(new THREE.Vector3(Math.cos(a) * 0.44, 0.48 + Math.sin(a) * 0.46, 0));
  }
  const bandCurve = new THREE.CatmullRomCurve3(bandPts);
  const bandMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.55,
    metalness: 0.15,
  });
  const band = new THREE.Mesh(new THREE.TubeGeometry(bandCurve, 28, 0.052, 12, false), bandMat);
  group.add(band);

  // 2. Soft teal headband pad
  const padCurve = new THREE.CatmullRomCurve3(bandPts.slice(4, 13));
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    roughness: 0.82,
    metalness: 0.0,
  });
  const pad = new THREE.Mesh(new THREE.TubeGeometry(padCurve, 18, 0.062, 12, false), padMat);
  group.add(pad);

  // 3-8. Left & Right earcups, brushed aluminum yokes, cushions, accent rings
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.92,
  });
  const shellMat = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    roughness: 0.25,
    metalness: 0.2,
  });
  const cushionMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.9,
    metalness: 0.0,
  });

  [-1, 1].forEach((side) => {
    const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 12), chromeMat);
    yoke.position.set(side * 0.44, 0.39, 0);
    group.add(yoke);

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.13, 24), shellMat);
    cup.rotation.z = side * Math.PI / 2;
    cup.position.set(side * 0.42, 0.25, 0);
    group.add(cup);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 10, 24), chromeMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 0.49, 0.25, 0);
    group.add(ring);

    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 14, 24), cushionMat);
    cushion.rotation.y = Math.PI / 2;
    cushion.position.set(side * 0.34, 0.25, 0);
    group.add(cushion);
  });

  // 9. Display headphone stand base so it sits naturally on pedestal
  const standMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.65,
  });
  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.05, 24), standMat);
  standBase.position.y = 0.025;
  group.add(standBase);

  const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.9, 14), chromeMat);
  standPost.position.set(0, 0.48, -0.05);
  group.add(standPost);

  group.rotation.y = -0.3;
  return groundGroupToZero(group);
}

function createTenisModel(): THREE.Group {
  const group = new THREE.Group();

  // 1. Sculpted white midsole
  const soleShape = new THREE.Shape();
  soleShape.moveTo(-0.52, -0.17);
  soleShape.lineTo(0.45, -0.19);
  soleShape.quadraticCurveTo(0.62, 0, 0.45, 0.19);
  soleShape.lineTo(-0.52, 0.17);
  soleShape.quadraticCurveTo(-0.62, 0, -0.52, -0.17);

  const midsoleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  midsoleGeo.rotateX(Math.PI / 2);

  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.42,
    metalness: 0.0,
  });
  const midsole = new THREE.Mesh(midsoleGeo, whiteMat);
  midsole.position.y = 0.15;
  group.add(midsole);

  // 2. Gum rubber outsole tread
  const treadMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.9,
  });
  const tread = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.03, 0.36), treadMat);
  tread.position.y = 0.015;
  group.add(tread);

  // 3. Upper vamp body
  const upperMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    roughness: 0.72,
    metalness: 0.04,
  });
  const upperRear = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.33), upperMat);
  upperRear.position.set(-0.2, 0.31, 0);
  group.add(upperRear);

  // 4. Rounded toe box
  const toeBox = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    upperMat
  );
  toeBox.scale.set(2.1, 1.15, 0.95);
  toeBox.position.set(0.22, 0.15, 0);
  group.add(toeBox);

  // 5. Padded ankle collar
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.85,
  });
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.055, 10, 18), collarMat);
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1.25, 0.95, 1);
  collar.position.set(-0.24, 0.48, 0);
  group.add(collar);

  // 6. Angled tongue
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.24), whiteMat);
  tongue.rotation.z = -0.45;
  tongue.position.set(0.05, 0.44, 0);
  group.add(tongue);

  // 7-9. Racing stripes & laces
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.3,
    metalness: 0.2,
  });
  [-0.175, 0.175].forEach((sz) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.075, 0.02), accentMat);
    stripe.rotation.z = -0.18;
    stripe.position.set(-0.04, 0.28, sz);
    group.add(stripe);
  });

  for (let i = 0; i < 3; i++) {
    const lace = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 8), whiteMat);
    lace.rotation.x = Math.PI / 2;
    lace.position.set(0.08 + i * 0.085, 0.39 - i * 0.045, 0);
    group.add(lace);
  }

  group.rotation.y = -0.45;
  return groundGroupToZero(group);
}

function createRoboModel(): THREE.Group {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.28,
    metalness: 0.55,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.9,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.3,
    metalness: 0.35,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    roughness: 0.1,
    metalness: 0.8,
  });

  // 1-2. Grounded boots & legs
  [-0.14, 0.14].forEach((lx) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.24), accentMat);
    foot.position.set(lx, 0.05, 0.03);
    group.add(foot);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.24, 14), metalMat);
    leg.position.set(lx, 0.22, 0);
    group.add(leg);
  });

  // 3. Torso housing
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.32), bodyMat);
  torso.position.y = 0.54;
  group.add(torso);

  // 4. Chest dial plate
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.04), metalMat);
  chestPlate.position.set(0, 0.56, 0.17);
  group.add(chestPlate);

  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 18), accentMat);
  dial.rotation.x = Math.PI / 2;
  dial.position.set(-0.07, 0.56, 0.19);
  group.add(dial);

  // 5. Neck & Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 14), metalMat);
  neck.position.y = 0.78;
  group.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.3), bodyMat);
  head.position.y = 0.95;
  group.add(head);

  // 6. Glowing visor screen
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.04), visorMat);
  visor.position.set(0, 0.96, 0.15);
  group.add(visor);

  // 7. Antenna (Lathe tip)
  const antennaRod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 10), metalMat);
  antennaRod.position.y = 1.16;
  group.add(antennaRod);

  const antennaBulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 14), accentMat);
  antennaBulb.position.y = 1.25;
  group.add(antennaBulb);

  // 8-9. Articulated arms
  [-0.31, 0.31].forEach((ax) => {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 14), accentMat);
    shoulder.position.set(ax, 0.66, 0);
    group.add(shoulder);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 12), metalMat);
    arm.rotation.z = ax < 0 ? 0.25 : -0.25;
    arm.position.set(ax * 1.12, 0.5, 0);
    group.add(arm);
  });

  group.rotation.y = 0.2;
  return groundGroupToZero(group);
}

function createBolaModel(): THREE.Group {
  const group = new THREE.Group();

  // 1. Brass display tee ring so the ball rests stably on the pedestal
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.25,
    metalness: 0.85,
  });
  const stand = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.038, 12, 24), brassMat);
  stand.rotation.x = Math.PI / 2;
  stand.position.y = 0.04;
  group.add(stand);

  // 2. Main leather white sphere
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.32,
    metalness: 0.05,
  });
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 2), whiteMat);
  ball.position.y = 0.45;
  group.add(ball);

  // 3-8. Dark emerald & charcoal pentagon accent patches positioned around sphere
  const patchMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.52,
    metalness: 0.08,
  });
  const greenPatchMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.42,
    metalness: 0.06,
  });

  const directions = [
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0.89, 0.45, 0),
    new THREE.Vector3(-0.89, 0.45, 0),
    new THREE.Vector3(0, 0.45, 0.89),
    new THREE.Vector3(0, 0.45, -0.89),
    new THREE.Vector3(0.62, -0.45, 0.62),
    new THREE.Vector3(-0.62, -0.45, -0.62),
  ];

  directions.forEach((dir, idx) => {
    const n = dir.clone().normalize();
    const patch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.145, 0.03, 5),
      idx % 2 === 0 ? patchMat : greenPatchMat
    );
    patch.position.copy(n).multiplyScalar(0.415).add(new THREE.Vector3(0, 0.45, 0));
    patch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    group.add(patch);
  });

  return groundGroupToZero(group);
}

function createViolaoModel(): THREE.Group {
  const group = new THREE.Group();

  // 1. Acoustic guitar figure-8 beveled body
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(0, -0.42);
  bodyShape.bezierCurveTo(0.36, -0.42, 0.36, -0.05, 0.18, 0.04);
  bodyShape.bezierCurveTo(0.28, 0.16, 0.26, 0.4, 0, 0.4);
  bodyShape.bezierCurveTo(-0.26, 0.4, -0.28, 0.16, -0.18, 0.04);
  bodyShape.bezierCurveTo(-0.36, -0.05, -0.36, -0.42, 0, -0.42);

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  bodyGeo.center();

  const spruceMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.32,
    metalness: 0.04,
  });
  const body = new THREE.Mesh(bodyGeo, spruceMat);
  body.position.y = 0.48;
  group.add(body);

  // 2. Dark soundhole + ivory rosette ring
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1c1917,
    roughness: 0.88,
  });
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.02, 22), darkMat);
  hole.rotation.x = Math.PI / 2;
  hole.position.set(0, 0.56, 0.095);
  group.add(hole);

  const rosetteMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.4,
  });
  const rosette = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.012, 8, 24), rosetteMat);
  rosette.position.set(0, 0.56, 0.102);
  group.add(rosette);

  // 3. Bridge & saddle
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.03), darkMat);
  bridge.position.set(0, 0.34, 0.105);
  group.add(bridge);

  // 4. Wooden fretboard & neck
  const neckMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.55,
  });
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.62, 0.055), neckMat);
  neck.position.set(0, 1.12, 0.03);
  group.add(neck);

  // 5. Headstock & metallic tuning pegs
  const headstock = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.18, 0.05), neckMat);
  headstock.position.set(0, 1.48, 0.025);
  group.add(headstock);

  const pegMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.22,
    metalness: 0.9,
  });
  [-0.085, 0.085].forEach((px) => {
    [1.43, 1.48, 1.53].forEach((py) => {
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.04, 8), pegMat);
      peg.rotation.z = Math.PI / 2;
      peg.position.set(px, py, 0.025);
      group.add(peg);
    });
  });

  // 6. Display A-frame mini stand
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.28), darkMat);
  stand.position.y = 0.025;
  group.add(stand);

  group.rotation.y = -0.25;
  group.scale.setScalar(0.84);
  return groundGroupToZero(group);
}

function createCameraModel(): THREE.Group {
  const group = new THREE.Group();

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.86,
    metalness: 0.04,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.9,
  });
  const violetAccent = new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    roughness: 0.35,
    metalness: 0.2,
  });
  const lensGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0c4a6e,
    roughness: 0.06,
    metalness: 0.95,
  });

  // 1. Main camera body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.48, 0.32), leatherMat);
  body.position.y = 0.24;
  group.add(body);

  // 2. Brushed aluminum top plate & bottom plate
  const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.87, 0.13, 0.33), silverMat);
  topPlate.position.y = 0.51;
  group.add(topPlate);

  const bottomPlate = new THREE.Mesh(new THREE.BoxGeometry(0.87, 0.05, 0.33), silverMat);
  bottomPlate.position.y = 0.025;
  group.add(bottomPlate);

  // 3. Center viewfinder prism bump
  const prism = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.26), silverMat);
  prism.position.set(0, 0.63, -0.02);
  group.add(prism);

  // 4. Telescopic stepped lens barrel (LatheGeometry)
  const lathePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.22, 0.12),
    new THREE.Vector2(0.19, 0.14),
    new THREE.Vector2(0.19, 0.28),
    new THREE.Vector2(0.16, 0.28),
    new THREE.Vector2(0.15, 0.22),
    new THREE.Vector2(0.0, 0.22),
  ];
  const lensGeo = new THREE.LatheGeometry(lathePts, 28);
  lensGeo.rotateX(Math.PI / 2);
  const lensBarrel = new THREE.Mesh(lensGeo, leatherMat);
  lensBarrel.position.set(0, 0.27, 0.16);
  group.add(lensBarrel);

  // 5. Metallic focus ring & colored accent ring
  const focusRing = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.018, 10, 28), silverMat);
  focusRing.position.set(0, 0.27, 0.25);
  group.add(focusRing);

  const colorRing = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.012, 8, 28), violetAccent);
  colorRing.position.set(0, 0.27, 0.39);
  group.add(colorRing);

  // 6. Dark reflective optical lens element
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 14), lensGlassMat);
  glass.scale.set(1, 1, 0.25);
  glass.position.set(0, 0.27, 0.39);
  group.add(glass);

  // 7-8. Shutter dial & release button
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 16), silverMat);
  dial.position.set(-0.26, 0.6, 0);
  group.add(dial);

  const shutter = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.055, 14), violetAccent);
  shutter.position.set(0.28, 0.6, 0.05);
  group.add(shutter);

  group.rotation.y = -0.32;
  return groundGroupToZero(group);
}

export function createProductModel(id: ProductId): THREE.Group {
  switch (id) {
    case 'skate':
      return createSkateModel();
    case 'mochila':
      return createMochilaModel();
    case 'fone':
      return createFoneModel();
    case 'tenis':
      return createTenisModel();
    case 'robo':
      return createRoboModel();
    case 'bola':
      return createBolaModel();
    case 'violao':
      return createViolaoModel();
    case 'camera':
      return createCameraModel();
  }
}
