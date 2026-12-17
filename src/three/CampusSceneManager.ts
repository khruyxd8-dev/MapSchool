import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMPUS_BUILDINGS,
  CampusBuilding,
  OVERVIEW_CAMERA,
} from '../data/campusBuildings';
import { buildCampusScene, BuiltCampusScene } from './campusBuilder';
import { createProceduralTextures, ProceduralTextureSet } from './textures';

export interface LabelProjection {
  id: string;
  x: number;
  y: number;
  visible: boolean;
  distance: number;
}

export interface CampusSceneCallbacks {
  onSelectBuilding: (buildingId: string | null) => void;
  onProjectLabels: (projections: LabelProjection[]) => void;
  onContextLost?: (lost: boolean) => void;
}

// Reusable math helpers outside loop (zero GC)
const _projVec = new THREE.Vector3();
const _skyDay = new THREE.Color(0x7dd3fc);
const _skyMorning = new THREE.Color(0xfde68a);
const _skySunset = new THREE.Color(0xfb923c);
const _skyTwilight = new THREE.Color(0x312e81);
const _skyNight = new THREE.Color(0x0b132b);
const _tmpSky = new THREE.Color();
const _sunDay = new THREE.Color(0xfffbeb);
const _sunSunset = new THREE.Color(0xff9e44);
const _moonColor = new THREE.Color(0x93c5fd);
const _hemiSkyDay = new THREE.Color(0xbae6fd);
const _hemiSkyNight = new THREE.Color(0x1e293b);
const _hemiGroundDay = new THREE.Color(0x65a30d);
const _hemiGroundNight = new THREE.Color(0x0f172a);

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class CampusSceneManager {
  private container: HTMLElement;
  private callbacks: CampusSceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTextureSet;
  private campus: BuiltCampusScene;

  private sunLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private starsPoints: THREE.Points;
  private starsMaterial: THREE.PointsMaterial;
  private moonMesh: THREE.Mesh;
  private moonMaterial: THREE.MeshBasicMaterial;
  private envRenderTarget: THREE.WebGLRenderTarget;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Smooth Camera Fly-To State
  private isFlying = false;
  private targetCamPos = new THREE.Vector3(...OVERVIEW_CAMERA.position);
  private targetLookAt = new THREE.Vector3(...OVERVIEW_CAMERA.target);

  // Day/Night State
  private timeOfDay = 10.5; // 10:30 AM default
  private buildingMap = new Map<string, CampusBuilding>();
  private labelWorldPositions = new Map<string, THREE.Vector3>();
  private projectionsBuffer: LabelProjection[] = [];

  private handleResizeBound: () => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerUpBound: (e: PointerEvent) => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;

  constructor(container: HTMLElement, callbacks: CampusSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    CAMPUS_BUILDINGS.forEach((b) => {
      this.buildingMap.set(b.id, b);
      this.labelWorldPositions.set(
        b.id,
        new THREE.Vector3(
          b.position[0] + b.labelOffset[0],
          b.position[1] + b.labelOffset[1],
          b.position[2] + b.labelOffset[2],
        ),
      );
      this.projectionsBuffer.push({
        id: b.id,
        x: 0,
        y: 0,
        visible: false,
        distance: 100,
      });
    });

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7dd3fc);
    this.scene.fog = new THREE.FogExp2(0x7dd3fc, 0.0038);

    // Procedural Studio Environment Reflection
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRenderTarget = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 420);
    this.camera.position.set(...OVERVIEW_CAMERA.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.065;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 155;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.06;
    this.controls.target.set(...OVERVIEW_CAMERA.target);
    this.controls.update();

    // Cancel automatic camera glide if user grabs controls
    this.controls.addEventListener('start', () => {
      this.isFlying = false;
    });

    // Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x65a30d, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
    this.sunLight.position.set(45, 72, 38);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 210;
    const d = 75;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    this.fillLight.position.set(-45, 30, -40);
    this.scene.add(this.fillLight);

    // Night Sky Dome: Twinkling Stars + Glowing Moon
    const starCount = 320;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * (Math.PI * 0.44);
      const r = 175 + Math.random() * 25;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 12;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starsMaterial = new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 1.5,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.starsPoints = new THREE.Points(starGeo, this.starsMaterial);
    this.scene.add(this.starsPoints);

    this.moonMaterial = new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0,
    });
    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 16, 16),
      this.moonMaterial,
    );
    this.moonMesh.position.set(-65, 85, -80);
    this.scene.add(this.moonMesh);

    // Textures & Campus 3D World
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.campus = buildCampusScene(this.textures, this.isSoftwareGl);
    this.scene.add(this.campus.root);

    this.raycaster.layers.set(1);

    // Pre-compile shaders on GPU devices
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.applyTimeOfDay(this.timeOfDay);

    // Event Listeners
    this.handleResizeBound = this.onResize.bind(this);
    this.handlePointerDownBound = this.onPointerDown.bind(this);
    this.handlePointerUpBound = this.onPointerUp.bind(this);
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost?.(true);
    };
    this.handleContextRestoredBound = () => {
      this.callbacks.onContextLost?.(false);
    };

    window.addEventListener('resize', this.handleResizeBound);
    this.renderer.domElement.addEventListener(
      'pointerdown',
      this.handlePointerDownBound,
    );
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUpBound);
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.handleContextLostBound,
    );
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound,
    );

    this.tick();
  }

  public setTimeOfDay(hours: number) {
    this.timeOfDay = ((hours % 24) + 24) % 24;
    this.applyTimeOfDay(this.timeOfDay);
  }

  private applyTimeOfDay(hour: number) {
    // Smooth night factor: 0 during full day (08:00-16:30), 1 during night (19:30-05:00)
    let nightFactor = 0;
    if (hour >= 19.5 || hour < 5.0) {
      nightFactor = 1;
    } else if (hour >= 16.5 && hour < 19.5) {
      nightFactor = THREE.MathUtils.smoothstep(hour, 16.5, 19.5);
    } else if (hour >= 5.0 && hour < 8.0) {
      nightFactor = 1 - THREE.MathUtils.smoothstep(hour, 5.0, 8.0);
    }

    // Sky & Fog color interpolation
    if (hour >= 5.0 && hour < 7.5) {
      const t = (hour - 5.0) / 2.5;
      _tmpSky.copy(_skyNight).lerp(_skyMorning, t);
    } else if (hour >= 7.5 && hour < 10.0) {
      const t = (hour - 7.5) / 2.5;
      _tmpSky.copy(_skyMorning).lerp(_skyDay, t);
    } else if (hour >= 10.0 && hour < 16.2) {
      _tmpSky.copy(_skyDay);
    } else if (hour >= 16.2 && hour < 18.2) {
      const t = (hour - 16.2) / 2.0;
      _tmpSky.copy(_skyDay).lerp(_skySunset, t);
    } else if (hour >= 18.2 && hour < 20.0) {
      const t = (hour - 18.2) / 1.8;
      _tmpSky.copy(_skySunset).lerp(_skyTwilight, Math.min(t * 1.4, 1)).lerp(_skyNight, t);
    } else {
      _tmpSky.copy(_skyNight);
    }

    (this.scene.background as THREE.Color).copy(_tmpSky);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(_tmpSky);
      this.scene.fog.density = THREE.MathUtils.lerp(0.0036, 0.0052, nightFactor);
    }

    // Sun Arc (6:00 East -> 12:00 Zenith -> 18:00 West)
    const sunAngle = ((hour - 6) / 12) * Math.PI;
    const isDaySun = hour >= 5.5 && hour <= 18.5;
    if (isDaySun) {
      const sunX = -Math.cos(sunAngle) * 85;
      const sunY = Math.max(12, Math.sin(sunAngle) * 88);
      this.sunLight.position.set(sunX, sunY, 36);
      const sunsetMix = Math.max(
        0,
        1 - Math.abs(Math.sin(sunAngle)) * 1.4,
      );
      this.sunLight.color.copy(_sunDay).lerp(_sunSunset, sunsetMix);
      this.sunLight.intensity = THREE.MathUtils.lerp(1.95, 0.45, nightFactor);
    } else {
      // Moonlight from above-left
      this.sunLight.position.set(-50, 68, -45);
      this.sunLight.color.copy(_moonColor);
      this.sunLight.intensity = 0.55;
    }

    this.fillLight.intensity = THREE.MathUtils.lerp(0.45, 0.25, nightFactor);
    this.hemiLight.color.copy(_hemiSkyDay).lerp(_hemiSkyNight, nightFactor);
    this.hemiLight.groundColor
      .copy(_hemiGroundDay)
      .lerp(_hemiGroundNight, nightFactor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.9, 0.38, nightFactor);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.95, 0.28, nightFactor);

    // Stars & Moon
    this.starsMaterial.opacity = nightFactor * 0.92;
    this.moonMaterial.opacity = nightFactor * 0.95;

    // Night Illumination: Windows, Lanterns, Street Lamps, Ground Glow Halos, Vehicle Lights!
    const winGlow = THREE.MathUtils.lerp(0.04, 1.85, nightFactor);
    this.campus.nightWindowMaterials.forEach((m) => {
      m.emissiveIntensity = winGlow;
    });
    this.campus.lampBulbMaterial.emissiveIntensity = THREE.MathUtils.lerp(
      0.06,
      2.6,
      nightFactor,
    );
    this.campus.lampHaloMaterials.forEach((m) => {
      m.opacity = nightFactor * 0.72;
    });
    this.campus.headlightMaterial.emissiveIntensity = THREE.MathUtils.lerp(
      0.2,
      2.4,
      nightFactor,
    );
    this.campus.taillightMaterial.emissiveIntensity = THREE.MathUtils.lerp(
      0.25,
      2.0,
      nightFactor,
    );
    this.campus.fountainLight.intensity = nightFactor * 16;
    this.campus.heroPointLights.forEach((pt) => {
      pt.intensity = nightFactor * 22;
    });
  }

  public focusBuilding(buildingId: string) {
    const b = this.buildingMap.get(buildingId);
    if (!b) return;
    this.targetLookAt.set(
      b.position[0] + b.targetOffset[0],
      b.position[1] + b.targetOffset[1],
      b.position[2] + b.targetOffset[2],
    );
    this.targetCamPos.set(
      b.position[0] + b.cameraOffset[0],
      b.position[1] + b.cameraOffset[1],
      b.position[2] + b.cameraOffset[2],
    );
    this.isFlying = true;
  }

  public resetOverview() {
    this.targetCamPos.set(...OVERVIEW_CAMERA.position);
    this.targetLookAt.set(...OVERVIEW_CAMERA.target);
    this.isFlying = true;
  }

  private onPointerDown(e: PointerEvent) {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  }

  private onPointerUp(e: PointerEvent) {
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    // Ignore drag-to-orbit gestures
    if (dist > 6) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(
      this.campus.interactiveHitBoxes,
      false,
    );

    if (hits.length > 0) {
      const buildingId = hits[0].object.userData.buildingId as string | undefined;
      if (buildingId) {
        this.focusBuilding(buildingId);
        this.callbacks.onSelectBuilding(buildingId);
      }
    }
  }

  private onResize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.getElapsedTime();

    // Smooth camera fly-to damping
    if (this.isFlying) {
      const lambda = 4.6;
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        this.targetCamPos.x,
        lambda,
        delta,
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        this.targetCamPos.y,
        lambda,
        delta,
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        this.targetCamPos.z,
        lambda,
        delta,
      );

      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        this.targetLookAt.x,
        lambda,
        delta,
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        this.targetLookAt.y,
        lambda,
        delta,
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        this.targetLookAt.z,
        lambda,
        delta,
      );

      if (
        this.camera.position.distanceTo(this.targetCamPos) < 0.25 &&
        this.controls.target.distanceTo(this.targetLookAt) < 0.15
      ) {
        this.isFlying = false;
      }
    }

    this.controls.update();

    // Animate vehicles along Phahonyothin & University Entrance roads
    for (const v of this.campus.vehicles) {
      v.group.position[v.axis] += v.dir * v.speed * delta;
      if (v.dir === 1 && v.group.position[v.axis] > v.max) {
        v.group.position[v.axis] = v.min;
      } else if (v.dir === -1 && v.group.position[v.axis] < v.min) {
        v.group.position[v.axis] = v.max;
      }
    }

    // Animate fountain particles
    for (const fp of this.campus.fountainParticles) {
      const cycle = ((elapsed * 0.85 + fp.phase / (Math.PI * 2)) % 1 + 1) % 1;
      const r = cycle * fp.radius;
      const y = 1.2 + Math.sin(cycle * Math.PI) * fp.height;
      fp.mesh.position.set(
        Math.cos(fp.angle) * r,
        y,
        Math.sin(fp.angle) * r,
      );
      fp.mesh.scale.setScalar(0.6 + (1 - Math.abs(cycle - 0.5) * 2) * 0.65);
    }

    // Gentle Thai flag flutter
    this.campus.thaiFlagMesh.rotation.y =
      Math.sin(elapsed * 3.1) * 0.14 + Math.cos(elapsed * 5.2) * 0.05;

    // Subtle water shimmer
    this.campus.waterMesh.position.y = 0.34 + Math.sin(elapsed * 1.8) * 0.025;

    this.renderer.render(this.scene, this.camera);

    // Project 3D label positions to screen pixels
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    let idx = 0;
    for (const [id, worldPos] of this.labelWorldPositions) {
      _projVec.copy(worldPos).project(this.camera);
      const isInFront = _projVec.z >= -1 && _projVec.z <= 1;
      const sx = ((_projVec.x + 1) * 0.5) * w;
      const sy = ((-_projVec.y + 1) * 0.5) * h;
      const item = this.projectionsBuffer[idx++];
      item.id = id;
      item.x = sx;
      item.y = sy;
      item.visible = isInFront && sx > -80 && sx < w + 80 && sy > -40 && sy < h + 40;
      item.distance = this.camera.position.distanceTo(worldPos);
    }
    this.callbacks.onProjectLabels(this.projectionsBuffer);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResizeBound);
    this.renderer.domElement.removeEventListener(
      'pointerdown',
      this.handlePointerDownBound,
    );
    this.renderer.domElement.removeEventListener(
      'pointerup',
      this.handlePointerUpBound,
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLostBound,
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestoredBound,
    );

    this.controls.dispose();
    this.campus.dispose();
    this.textures.dispose();
    this.starsPoints.geometry.dispose();
    this.starsMaterial.dispose();
    this.moonMesh.geometry.dispose();
    this.moonMaterial.dispose();
    this.envRenderTarget.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
