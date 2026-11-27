import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SHOP_THEMES } from '../data/gameContent';
import { createProductModel } from '../three/productModels';
import {
  createCashRegister,
  createCelebrationParticles,
  createContactShadowTexture,
  createDisplayPedestal,
  createPercentageMatrix,
  createShopEnvironment,
} from '../three/shopProps';
import { ProductId, SceneVisualState, ShopThemeId } from '../types/game';
import { sfx } from '../utils/soundEffects';

interface MarketScene3DProps {
  sceneState: SceneVisualState;
  onRegisterScreenBounds?: (bounds: { x: number; y: number; radius: number }) => void;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _registerWorld = new THREE.Vector3();
const _projected = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const MarketScene3D: React.FC<MarketScene3DProps> = ({
  sceneState,
  onRegisterScreenBounds,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<SceneVisualState>(sceneState);
  const boundsCbRef = useRef(onRegisterScreenBounds);
  const [webglLost, setWebglLost] = useState(false);

  stateRef.current = sceneState;
  boundsCbRef.current = onRegisterScreenBounds;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const initialTheme =
      SHOP_THEMES.find((t) => t.id === stateRef.current.theme) || SHOP_THEMES[0];

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initialTheme.skyHex);
    scene.fog = new THREE.Fog(initialTheme.skyHex, 11, 24);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0.0, 2.65, 6.45);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // Studio PBR environment reflections (RoomEnvironment) on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x92400e, 0.78);
    hemiLight.position.set(0, 12, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.65);
    keyLight.position.set(4.5, 8.2, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 22.0;
    keyLight.shadow.camera.left = -6.5;
    keyLight.shadow.camera.right = 6.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -3.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    rimLight.position.set(-5.0, 5.2, -3.5);
    scene.add(rimLight);

    // Controls with gentle bounds
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 3.5;
    controls.maxDistance = 9.5;
    controls.minPolarAngle = Math.PI * 0.2;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minAzimuthAngle = -Math.PI * 0.28;
    controls.maxAzimuthAngle = Math.PI * 0.28;
    controls.target.set(0.0, 0.72, 0.1);
    controls.update();

    let manualOrbitActive = false;
    const onControlStart = () => {
      manualOrbitActive = true;
      sfx.playSceneInteract();
    };
    controls.addEventListener('start', onControlStart);

    // Build Boutique Scene
    const shadowTex = createContactShadowTexture();
    const shopEnv = createShopEnvironment(initialTheme, maxAnisotropy);
    scene.add(shopEnv.group);

    // Left: 100-Block 3D Percentage Matrix
    const matrixRig = createPercentageMatrix(shadowTex);
    matrixRig.group.position.set(-2.35, 0, 0.05);
    matrixRig.group.rotation.y = 0.28;
    scene.add(matrixRig.group);

    // Center: Display Pedestal & Product Turntable
    const pedestalRig = createDisplayPedestal(shadowTex);
    pedestalRig.group.position.set(0.0, 0, 0.28);
    scene.add(pedestalRig.group);

    // Right: Composite 3D Cash Register
    const registerRig = createCashRegister(shadowTex, maxAnisotropy);
    registerRig.group.position.set(2.35, 0, 0.16);
    registerRig.group.rotation.y = -0.26;
    scene.add(registerRig.group);

    // Celebration 3D Coins/Confetti
    const celebration = createCelebrationParticles();
    scene.add(celebration.mesh);

    // Pre-build & cache product models for zero-hitch switching
    const productCache = new Map<ProductId, THREE.Group>();
    let activeProductId: ProductId | null = null;
    let activeProductGroup: THREE.Group | null = null;
    let productEnterScale = 0.01;

    const mountProduct = (id: ProductId) => {
      if (activeProductId === id) return;
      if (activeProductGroup) {
        pedestalRig.turntable.remove(activeProductGroup);
      }
      let model = productCache.get(id);
      if (!model) {
        model = createProductModel(id);
        productCache.set(id, model);
      }
      activeProductGroup = model;
      activeProductId = id;
      productEnterScale = 0.15;
      model.scale.setScalar(productEnterScale);
      pedestalRig.turntable.add(model);
    };
    mountProduct(stateRef.current.productId);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Track dynamic scene transitions
    let lastTheme: ShopThemeId = stateRef.current.theme;
    let lastCameraMode = stateRef.current.cameraMode;
    let lastFeedbackId = stateRef.current.feedbackPulse.id;
    let lastScreenSig = '';
    let drawerOpenTimer = 0;
    let wrongShakeTimer = 0;
    let currentDrawerZ = 0;
    let lastProjectedUpdate = 0;

    // Context lost/restored safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop with Software WebGL afterDraw pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      // 1. Sync Product Model
      if (st.productId !== activeProductId) {
        mountProduct(st.productId);
      }

      // 2. Sync Theme
      if (st.theme !== lastTheme) {
        lastTheme = st.theme;
        const themeDef = SHOP_THEMES.find((t) => t.id === st.theme) || SHOP_THEMES[0];
        scene.background = new THREE.Color(themeDef.skyHex);
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.color.set(themeDef.skyHex);
        }
        shopEnv.applyTheme(themeDef, maxAnisotropy);
      }

      // 3. Sync Camera Preset changes (re-enable scripted glide when mode switches)
      if (st.cameraMode !== lastCameraMode) {
        lastCameraMode = st.cameraMode;
        manualOrbitActive = false;
      }

      // 4. Handle Feedback Pulse
      if (st.feedbackPulse.id !== lastFeedbackId) {
        lastFeedbackId = st.feedbackPulse.id;
        if (st.feedbackPulse.type === 'correct' || st.feedbackPulse.type === 'levelup') {
          drawerOpenTimer = 2.1;
          _registerWorld.set(2.35, 0.75, 0.4);
          celebration.trigger(_registerWorld);
        } else if (st.feedbackPulse.type === 'wrong') {
          wrongShakeTimer = 0.45;
        }
      }

      // 5. Update Cash Register LCD Screen when state changes
      const screenStatus =
        drawerOpenTimer > 0.2
          ? 'correct'
          : wrongShakeTimer > 0.05
            ? 'wrong'
            : st.isDraggingOverRegister
              ? 'hover'
              : 'idle';
      const screenSig = `${st.productName}|${st.originalPrice}|${st.discountPercent}|${st.registerPreview || ''}|${screenStatus}`;
      if (screenSig !== lastScreenSig) {
        lastScreenSig = screenSig;
        registerRig.screenController.update({
          productName: st.productName,
          originalPrice: st.originalPrice,
          discountPercent: st.discountPercent,
          previewLabel: st.registerPreview,
          status: screenStatus,
        });
      }

      // 6. Animate Turntable & Product Entry Spring
      pedestalRig.turntable.rotation.y += delta * 0.42;
      if (activeProductGroup) {
        productEnterScale = THREE.MathUtils.damp(productEnterScale, 1.0, 9.5, delta);
        activeProductGroup.scale.setScalar(productEnterScale);
      }

      // 7. Animate Cash Register Drawer, Scanner Glow & Wrong Wobble
      if (drawerOpenTimer > 0) drawerOpenTimer = Math.max(0, drawerOpenTimer - delta);
      if (wrongShakeTimer > 0) wrongShakeTimer = Math.max(0, wrongShakeTimer - delta);

      const targetDrawerZ = drawerOpenTimer > 0 ? 0.56 : 0.0;
      currentDrawerZ = THREE.MathUtils.damp(currentDrawerZ, targetDrawerZ, 11, delta);
      registerRig.drawer.position.z = currentDrawerZ;

      registerRig.group.position.x =
        2.35 + (wrongShakeTimer > 0 ? Math.sin(wrongShakeTimer * 52) * 0.08 : 0);

      const targetGlow = st.isDraggingOverRegister ? 2.2 : drawerOpenTimer > 0 ? 1.8 : 0.65;
      registerRig.scannerGlow.emissiveIntensity = THREE.MathUtils.damp(
        registerRig.scannerGlow.emissiveIntensity,
        targetGlow,
        10,
        delta
      );
      registerRig.scannerGlow.emissive.setHex(
        drawerOpenTimer > 0
          ? 0x10b981
          : wrongShakeTimer > 0
            ? 0xf97316
            : st.isDraggingOverRegister
              ? 0x38bdf8
              : 0x0ea5e9
      );

      // 8. Animate 100-Block 3D Percentage Matrix
      matrixRig.updateBlocks(st.highlightBlocks, elapsed, delta);

      // 9. Animate Celebration Coins/Confetti
      celebration.update(delta);

      // 10. Smooth Damped Camera Presets (canceled cleanly if user orbits manually)
      if (!manualOrbitActive) {
        if (st.cameraMode === 'tutorial') {
          _camTargetPos.set(-1.95, 2.05, 4.35);
          _camTargetLook.set(-2.25, 0.95, 0.05);
        } else if (st.cameraMode === 'celebrate') {
          _camTargetPos.set(0.65, 2.35, 5.75);
          _camTargetLook.set(0.65, 0.78, 0.15);
        } else {
          _camTargetPos.set(0.0, 2.65, 6.45);
          _camTargetLook.set(0.0, 0.72, 0.1);
        }

        const camAlpha = 1 - Math.exp(-5.5 * delta);
        camera.position.lerp(_camTargetPos, camAlpha);
        controls.target.lerp(_camTargetLook, camAlpha);
      }

      controls.update();
      renderer.render(scene, camera);

      // Periodically report 3D Cash Register screen coordinates for direct 3D drag-and-drop!
      if (boundsCbRef.current && elapsed - lastProjectedUpdate > 0.15) {
        lastProjectedUpdate = elapsed;
        _projected.set(2.35, 0.95, 0.25).project(camera);
        const w = container?.clientWidth || window.innerWidth;
        const h = container?.clientHeight || window.innerHeight;
        boundsCbRef.current({
          x: ((_projected.x + 1) / 2) * w,
          y: ((-_projected.y + 1) / 2) * h,
          radius: Math.max(95, Math.min(165, w * 0.11)),
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      envTarget.dispose();
      shadowTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglLost) {
    return (
      <div className="fixed inset-0 z-0 flex items-center justify-center bg-[#EBF4FF]">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Cena 3D em Modo Econômico
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Seu navegador pausou o gráfico 3D. Você pode continuar jogando todos os desafios de porcentagem normalmente abaixo.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 h-full w-full cursor-grab active:cursor-grabbing"
      aria-label="Cenário 3D da loja Mercado 100% com produto, caixa registradora e painel de 100 blocos de porcentagem"
    />
  );
};
