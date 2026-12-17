import * as THREE from 'three';
import { CAMPUS_BUILDINGS } from '../data/campusBuildings';
import { ProceduralTextureSet } from './textures';

export interface AnimatedVehicle {
  group: THREE.Group;
  axis: 'z' | 'x';
  min: number;
  max: number;
  speed: number;
  dir: 1 | -1;
}

export interface FountainParticle {
  mesh: THREE.Mesh;
  angle: number;
  phase: number;
  radius: number;
  height: number;
}

export interface BuiltCampusScene {
  root: THREE.Group;
  buildingGroups: Map<string, THREE.Group>;
  interactiveHitBoxes: THREE.Mesh[];
  nightWindowMaterials: THREE.MeshStandardMaterial[];
  lampBulbMaterial: THREE.MeshStandardMaterial;
  lampHaloMaterials: THREE.MeshBasicMaterial[];
  headlightMaterial: THREE.MeshStandardMaterial;
  taillightMaterial: THREE.MeshStandardMaterial;
  fountainLight: THREE.PointLight;
  heroPointLights: THREE.PointLight[];
  vehicles: AnimatedVehicle[];
  fountainParticles: FountainParticle[];
  thaiFlagMesh: THREE.Mesh;
  waterMesh: THREE.Mesh;
  dispose: () => void;
}

function makeMat(
  color: number,
  roughness = 0.72,
  metalness = 0.05,
  extra: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
    ...extra,
  });
}

function addShadow(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

export function buildCampusScene(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): BuiltCampusScene {
  const root = new THREE.Group();
  const buildingGroups = new Map<string, THREE.Group>();
  const interactiveHitBoxes: THREE.Mesh[] = [];
  const geometriesToDispose: THREE.BufferGeometry[] = [];
  const materialsToDispose: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometriesToDispose.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materialsToDispose.push(m);
    return m;
  };

  // Shared Night-Lit Materials
  const windowWarmMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.18,
      metalness: 0.15,
      emissive: new THREE.Color(0xffca57),
      emissiveIntensity: 0.05,
    }),
  );
  const windowCoolMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      roughness: 0.16,
      metalness: 0.2,
      emissive: new THREE.Color(0xfde68a),
      emissiveIntensity: 0.05,
    }),
  );
  const lanternWarmMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.25,
      metalness: 0.05,
      emissive: new THREE.Color(0xffb703),
      emissiveIntensity: 0.08,
    }),
  );
  const nightWindowMaterials = [windowWarmMat, windowCoolMat, lanternWarmMat];

  const lampBulbMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      roughness: 0.2,
      metalness: 0.0,
      emissive: new THREE.Color(0xffd166),
      emissiveIntensity: 0.05,
    }),
  );

  const headlightMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.2,
      emissive: new THREE.Color(0xfef08a),
      emissiveIntensity: 0.2,
    }),
  );
  const taillightMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.3,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 0.25,
    }),
  );

  // Common Architectural Materials (varied roughness for crisp PBR)
  const creamWall = trackMat(makeMat(0xfff8eb, 0.82, 0.02));
  const softPeachWall = trackMat(makeMat(0xfde8d7, 0.8, 0.02));
  const skyWall = trackMat(makeMat(0xe0f2fe, 0.78, 0.04));
  const royalBlueRoof = trackMat(makeMat(0x2563eb, 0.42, 0.12));
  const skyBlueRoof = trackMat(makeMat(0x0284c7, 0.4, 0.12));
  const tealRoof = trackMat(makeMat(0x0d9488, 0.45, 0.1));
  const terracottaRoof = trackMat(makeMat(0xea580c, 0.48, 0.08));
  const goldTrim = trackMat(makeMat(0xfbbf24, 0.3, 0.55));
  const teakWood = trackMat(makeMat(0x8b4513, 0.76, 0.04));
  const darkTeak = trackMat(makeMat(0x5c2d0c, 0.8, 0.04));
  const concreteMat = trackMat(makeMat(0xe2e8f0, 0.88, 0.02));
  const plinthMat = trackMat(makeMat(0xcbd5e1, 0.86, 0.03));
  const darkMetal = trackMat(makeMat(0x334155, 0.35, 0.65));
  const pinkAccent = trackMat(makeMat(0xf472b6, 0.55, 0.06));
  const coralAccent = trackMat(makeMat(0xf97316, 0.5, 0.08));
  const purpleRoof = trackMat(makeMat(0x6366f1, 0.44, 0.1));
  const whiteTrim = trackMat(makeMat(0xffffff, 0.65, 0.05));

  // 1. EXTENDED TERRAIN & CAMPUS GROUND (No floating void!)
  const outerGroundMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6ab444,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const outerGround = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(460, 460)),
    outerGroundMat,
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  outerGround.receiveShadow = true;
  root.add(outerGround);

  // Main Campus Lawn
  const campusLawnMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.grassChecker,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const campusLawn = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(126, 0.16, 98)),
    campusLawnMat,
  );
  campusLawn.position.set(0, -0.08, 0);
  campusLawn.receiveShadow = true;
  root.add(campusLawn);

  // Rolling Low-Poly Background Hills around perimeter
  const hillMat = trackMat(makeMat(0x59a137, 0.95, 0.0));
  const hillPositions: [number, number, number, number][] = [
    [-115, -80, 26, 10],
    [-40, -105, 32, 12],
    [55, -100, 28, 11],
    [118, -65, 25, 9],
    [120, 45, 28, 10],
    [-115, 65, 24, 9],
  ];
  for (const [hx, hz, hr, hh] of hillPositions) {
    const hill = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(hr, hh, 7)), hillMat);
    hill.position.set(hx, hh / 2 - 0.5, hz);
    hill.rotation.y = hx * 0.1;
    hill.receiveShadow = true;
    root.add(hill);
  }

  // 2. ROADS & SIDEWALKS (Offset Y >= 0.02 so zero Z-fighting)
  const addRoadSegment = (
    x: number,
    z: number,
    w: number,
    d: number,
    tex: THREE.CanvasTexture,
    y = 0.03,
  ) => {
    const sidewalk = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 1.2, 0.08, d + 1.2)),
      plinthMat,
    );
    sidewalk.position.set(x, y - 0.02, z);
    sidewalk.receiveShadow = true;
    root.add(sidewalk);

    const roadMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.85,
        metalness: 0.02,
      }),
    );
    const road = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.04, d)), roadMat);
    road.position.set(x, y + 0.02, z);
    road.receiveShadow = true;
    root.add(road);
  };

  // West Road: ทางเข้ามหาวิทยาลัย
  addRoadSegment(-52, 0, 6.8, 96, textures.roadVertical);
  // East Road: ถนนพหลโยธิน (Wide highway)
  addRoadSegment(55, 0, 9.5, 104, textures.highwayVertical);
  // North Perimeter Road
  addRoadSegment(1.5, -39, 107, 5.4, textures.roadHorizontal);
  // South Perimeter Front Boulevard (in front of school gate)
  addRoadSegment(1.5, 45.5, 107, 6.0, textures.roadHorizontal);
  // ถนนหน้าโรงเรียน (Front School Road - horizontal part)
  addRoadSegment(-19, 10.5, 62, 5.6, textures.roadHorizontal);
  // Vertical Spine between Primary/Pond and Secondary zone
  addRoadSegment(11.5, 10, 5.4, 52, textures.roadVertical);
  // Secondary Top Road
  addRoadSegment(31, -14, 40, 4.8, textures.roadHorizontal);
  // Secondary Bottom Road (connecting to Phahonyothin)
  addRoadSegment(31, 25.5, 40, 5.0, textures.roadHorizontal);
  // Secondary Right Internal Connector
  addRoadSegment(47.5, 5.5, 4.4, 42, textures.roadVertical);

  // 3. SCHOOL PERIMETER FENCE & GRAND SOUTH GATE SIGN
  const buildFenceSegment = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const posts = Math.max(2, Math.floor(len / 5.5));
    const group = new THREE.Group();
    const wall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(len, 0.7, 0.35)),
      creamWall,
    );
    wall.position.set((x1 + x2) / 2, 0.35, (z1 + z2) / 2);
    wall.rotation.y = -Math.atan2(dz, dx);
    group.add(wall);

    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(len, 0.14, 0.42)),
      goldTrim,
    );
    rail.position.set((x1 + x2) / 2, 1.35, (z1 + z2) / 2);
    rail.rotation.y = -Math.atan2(dz, dx);
    group.add(rail);

    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const px = THREE.MathUtils.lerp(x1, x2, t);
      const pz = THREE.MathUtils.lerp(z1, z2, t);
      const pillar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.65, 1.6, 0.65)),
        creamWall,
      );
      pillar.position.set(px, 0.8, pz);
      group.add(pillar);

      const cap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.78, 0.18, 0.78)),
        goldTrim,
      );
      cap.position.set(px, 1.66, pz);
      group.add(cap);
    }
    addShadow(group, true, true);
    root.add(group);
  };

  buildFenceSegment(-47.5, 42, -23, 42);
  buildFenceSegment(3, 42, 49, 42);

  // Grand Southern Entrance Sign (matches bottom of Image 2)
  const grandSign = new THREE.Group();
  grandSign.position.set(-10, 0, 42);
  const signBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(22, 0.8, 1.4)),
    plinthMat,
  );
  signBase.position.y = 0.4;
  grandSign.add(signBase);

  const signBoard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(20, 3.8, 0.7)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.schoolSignFront,
        roughness: 0.4,
        metalness: 0.15,
      }),
    ),
  );
  signBoard.position.y = 2.6;
  grandSign.add(signBoard);

  const signCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(20.6, 0.35, 1.0)),
    goldTrim,
  );
  signCap.position.y = 4.65;
  grandSign.add(signCap);
  addShadow(grandSign);
  root.add(grandSign);

  // 4. HELPER: Register Interactive Building Group + Invisible Hit Box
  const registerBuilding = (
    id: string,
    group: THREE.Group,
    hitSize: [number, number, number],
    hitOffset: [number, number, number] = [0, hitSize[1] / 2, 0],
  ) => {
    const cfg = CAMPUS_BUILDINGS.find((b) => b.id === id);
    if (!cfg) return;
    group.position.set(...cfg.position);
    addShadow(group, true, true);
    root.add(group);
    buildingGroups.set(id, group);

    const hitGeo = trackGeo(new THREE.BoxGeometry(...hitSize));
    const hitMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.set(
      cfg.position[0] + hitOffset[0],
      cfg.position[1] + hitOffset[1],
      cfg.position[2] + hitOffset[2],
    );
    hitMesh.userData.buildingId = id;
    hitMesh.layers.enable(1);
    root.add(hitMesh);
    interactiveHitBoxes.push(hitMesh);
  };

  // Helper: Multi-story academic block builder (creates rich low-poly multi-floor school buildings)
  const buildMultiStoryAcademic = (options: {
    width: number;
    depth: number;
    floors: number;
    floorHeight: number;
    wallMat: THREE.Material;
    trimMat: THREE.Material;
    roofMat: THREE.Material;
    winMat: THREE.Material;
    cols: number;
    hasBalcony?: boolean;
    hasRainbowAwning?: boolean;
    hasYellowTower?: boolean;
    hasClinicWing?: boolean;
  }): THREE.Group => {
    const g = new THREE.Group();
    const {
      width,
      depth,
      floors,
      floorHeight,
      wallMat,
      trimMat,
      roofMat,
      winMat,
      cols,
      hasBalcony = true,
      hasRainbowAwning = false,
      hasYellowTower = false,
      hasClinicWing = false,
    } = options;
    const totalH = floors * floorHeight;

    // Ground Plinth
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width + 1.4, 0.55, depth + 1.4)),
      plinthMat,
    );
    plinth.position.y = 0.275;
    g.add(plinth);

    // Main Core Body
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width, totalH, depth)),
      wallMat,
    );
    body.position.y = 0.55 + totalH / 2;
    g.add(body);

    // Side Accent Pillars
    for (const sx of [-width / 2 + 0.35, width / 2 - 0.35]) {
      const col = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.9, totalH + 0.2, depth + 0.3)),
        trimMat,
      );
      col.position.set(sx, 0.55 + totalH / 2, 0);
      g.add(col);
    }

    // Floor Slab Bands & Windows on Front & Back
    for (let f = 0; f < floors; f++) {
      const fy = 0.55 + f * floorHeight;
      if (hasBalcony && f > 0) {
        const ledge = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width + 0.4, 0.22, depth + 0.9)),
          whiteTrim,
        );
        ledge.position.y = fy;
        g.add(ledge);
      }

      const winW = (width - 2.6) / cols;
      for (let c = 0; c < cols; c++) {
        const wx = -width / 2 + 1.3 + winW * (c + 0.5);
        for (const wz of [depth / 2 + 0.06, -depth / 2 - 0.06]) {
          const win = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(winW * 0.68, floorHeight * 0.54, 0.14)),
            winMat,
          );
          win.position.set(wx, fy + floorHeight * 0.52, wz);
          g.add(win);
        }
      }
    }

    // Pitched Hip/Gable Low-Poly Roof
    const roofBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width + 1.2, 0.35, depth + 1.2)),
      whiteTrim,
    );
    roofBase.position.y = 0.55 + totalH + 0.175;
    g.add(roofBase);

    const roof = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(width * 0.36, width * 0.58, 2.4, 4)),
      roofMat,
    );
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.22, 1, (depth / width) * 1.15);
    roof.position.y = 0.55 + totalH + 1.45;
    g.add(roof);

    // Entrance Portico
    const portico = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.4, 2.1, 2.2)),
      trimMat,
    );
    portico.position.set(0, 1.5, depth / 2 + 1.0);
    g.add(portico);
    const porticoRoof = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.9, 0.32, 2.5)),
      roofMat,
    );
    porticoRoof.position.set(0, 2.65, depth / 2 + 1.05);
    g.add(porticoRoof);

    // Optional Rainbow Awning (Active Learning building highlight from Image 2!)
    if (hasRainbowAwning) {
      const rainbowColors = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x06b6d4, 0x6366f1];
      rainbowColors.forEach((colHex, idx) => {
        const stripe = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.5, 0.45, 2.5)),
          trackMat(makeMat(colHex, 0.45, 0.05)),
        );
        stripe.position.set(-3.75 + idx * 1.5, 2.5, depth / 2 + 1.2);
        stripe.rotation.x = 0.25;
        g.add(stripe);
      });
    }

    // Optional Yellow Cylindrical Atrium Tower (Active Learning signature)
    if (hasYellowTower) {
      const tower = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.2, 2.2, totalH * 0.72, 10)),
        trackMat(makeMat(0xfacc15, 0.48, 0.08)),
      );
      tower.position.set(width / 2 - 1.4, 0.55 + totalH * 0.36, depth / 2 - 0.8);
      g.add(tower);

      const towerCap = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(2.5, 1.6, 10)),
        coralAccent,
      );
      towerCap.position.set(width / 2 - 1.4, 0.55 + totalH * 0.72 + 0.8, depth / 2 - 0.8);
      g.add(towerCap);
    }

    // Optional Infirmary / Clinic Wing (ห้องพยาบาล on EP Building from Image 2)
    if (hasClinicWing) {
      const wing = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(4.6, 4.4, depth * 0.85)),
        whiteTrim,
      );
      wing.position.set(width / 2 + 2.2, 2.75, 0);
      g.add(wing);

      const wingRoof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(3.6, 1.5, 4)),
        coralAccent,
      );
      wingRoof.rotation.y = Math.PI / 4;
      wingRoof.position.set(width / 2 + 2.2, 5.7, 0);
      g.add(wingRoof);

      // Red Cross Emblem
      const crossMat = trackMat(makeMat(0xdc2626, 0.35, 0.1));
      const c1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.42, 0.2)), crossMat);
      c1.position.set(width / 2 + 2.2, 3.6, (depth * 0.85) / 2 + 0.12);
      g.add(c1);
      const c2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 1.4, 0.2)), crossMat);
      c2.position.set(width / 2 + 2.2, 3.6, (depth * 0.85) / 2 + 0.12);
      g.add(c2);
    }

    return g;
  };

  // --- BUILDING 1: ตึก Active Learning สูง 6 ชั้น (ป.6) ---
  registerBuilding(
    'active-learning',
    buildMultiStoryAcademic({
      width: 14.5,
      depth: 10.5,
      floors: 6,
      floorHeight: 1.75,
      wallMat: creamWall,
      trimMat: skyBlueRoof,
      roofMat: coralAccent,
      winMat: windowWarmMat,
      cols: 6,
      hasRainbowAwning: true,
      hasYellowTower: true,
    }),
    [16, 14, 12],
  );

  // --- BUILDING 2: อาคารเรียนประถม EP 6 ชั้น + ห้องพยาบาล ---
  registerBuilding(
    'primary-ep',
    buildMultiStoryAcademic({
      width: 18,
      depth: 7.4,
      floors: 6,
      floorHeight: 1.65,
      wallMat: softPeachWall,
      trimMat: pinkAccent,
      roofMat: royalBlueRoof,
      winMat: windowCoolMat,
      cols: 8,
      hasClinicWing: true,
    }),
    [22, 13, 9],
    [1.5, 6.5, 0],
  );

  // --- BUILDING 3: อาคารเรียนประถม IEP 6 ชั้น ---
  registerBuilding(
    'primary-iep',
    buildMultiStoryAcademic({
      width: 19.5,
      depth: 7.2,
      floors: 6,
      floorHeight: 1.62,
      wallMat: skyWall,
      trimMat: purpleRoof,
      roofMat: skyBlueRoof,
      winMat: windowWarmMat,
      cols: 8,
    }),
    [21, 13, 9],
  );

  // --- BUILDING 4: ศาลาเรือนไทย (เรือนเจ้าฟ้า) + โป๊ะท่าน้ำ ---
  {
    const g = new THREE.Group();
    // Wooden Stilt Platform
    const deck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(12.5, 0.5, 9.2)),
      teakWood,
    );
    deck.position.y = 1.85;
    g.add(deck);

    // Stilts
    for (const sx of [-5.2, -1.8, 1.8, 5.2]) {
      for (const sz of [-3.6, 0, 3.6]) {
        const stilt = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.22, 0.26, 1.9, 6)),
          darkTeak,
        );
        stilt.position.set(sx, 0.95, sz);
        g.add(stilt);
      }
    }

    // Main Teak Hall
    const hall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.2, 3.1, 6.2)),
      teakWood,
    );
    hall.position.set(-0.6, 3.6, 0);
    g.add(hall);

    // Glowing Thai carved windows
    for (const wx of [-3.4, -0.6, 2.2]) {
      const win = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.3, 1.4, 6.32)),
        lanternWarmMat,
      );
      win.position.set(wx, 3.6, 0);
      g.add(win);
    }

    // Multi-tiered Thai Gable Roof (3 tiers + Chofah gold finials)
    const lowerRoof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(7.2, 2.0, 4)),
      terracottaRoof,
    );
    lowerRoof.rotation.y = Math.PI / 4;
    lowerRoof.scale.set(1.25, 1, 0.9);
    lowerRoof.position.set(-0.6, 6.1, 0);
    g.add(lowerRoof);

    const upperRoof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(4.8, 2.1, 4)),
      coralAccent,
    );
    upperRoof.rotation.y = Math.PI / 4;
    upperRoof.scale.set(1.22, 1, 0.85);
    upperRoof.position.set(-0.6, 7.2, 0);
    g.add(upperRoof);

    // Golden Chofah finials at ends
    for (const cx of [-4.6, 3.4]) {
      const chofah = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.22, 1.1, 5)),
        goldTrim,
      );
      chofah.position.set(cx, 8.3, 0);
      chofah.rotation.z = cx < 0 ? 0.3 : -0.3;
      g.add(chofah);
    }

    // โป๊ะท่าน้ำ (Wooden Pier extending East into สระน้ำ)
    const pier = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.8, 0.32, 3.8)),
      teakWood,
    );
    pier.position.set(9.2, 0.9, 0);
    g.add(pier);
    const pierRoof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(2.8, 1.5, 4)),
      terracottaRoof,
    );
    pierRoof.rotation.y = Math.PI / 4;
    pierRoof.position.set(10.4, 3.6, 0);
    g.add(pierRoof);
    for (const px of [8.8, 12.0]) {
      for (const pz of [-1.4, 1.4]) {
        const p = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 6)),
          darkTeak,
        );
        p.position.set(px, 2.0, pz);
        g.add(p);
      }
    }

    registerBuilding('thai-pavilion', g, [17, 9, 10], [1, 4.5, 0]);
  }

  // --- LANDMARK 5: สระน้ำและน้ำพุ (Scenic Turquoise Pond + Fountain + Lotus) ---
  let waterMesh!: THREE.Mesh;
  const fountainParticles: FountainParticle[] = [];
  const fountainLight = new THREE.PointLight(0x38bdf8, 0, 18, 1.8);
  {
    const g = new THREE.Group();

    // Stone Rim Basin (L-shaped visual pond echoing Image 2)
    const rimMat = trackMat(makeMat(0xd6d3d1, 0.85, 0.05));
    const mainRim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(19.5, 0.55, 21)),
      rimMat,
    );
    mainRim.position.set(0, 0.2, 0);
    g.add(mainRim);

    const westCanalRim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(28, 0.55, 8.2)),
      rimMat,
    );
    westCanalRim.position.set(-22, 0.2, 9.2);
    g.add(westCanalRim);

    // Glossy Turquoise Water Surface
    const waterMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x22d3ee,
        roughness: 0.12,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
        transparent: true,
        opacity: 0.88,
      }),
    );
    waterMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(18.2, 0.42, 19.6)),
      waterMat,
    );
    waterMesh.position.set(0, 0.34, 0);
    g.add(waterMesh);

    const canalWater = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(27.2, 0.42, 7.0)),
      waterMat,
    );
    canalWater.position.set(-22, 0.34, 9.2);
    g.add(canalWater);

    // Fountain Base & Animated Jets
    const fBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.4, 1.8, 0.9, 10)),
      whiteTrim,
    );
    fBase.position.set(0, 0.65, 0);
    g.add(fBase);

    const dropletMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        roughness: 0.1,
        emissive: new THREE.Color(0x7dd3fc),
        emissiveIntensity: 0.3,
      }),
    );
    for (let i = 0; i < 14; i++) {
      const drop = new THREE.Mesh(
        trackGeo(new THREE.IcosahedronGeometry(0.22, 0)),
        dropletMat,
      );
      drop.position.set(0, 1.4, 0);
      g.add(drop);
      fountainParticles.push({
        mesh: drop,
        angle: (i / 14) * Math.PI * 2,
        phase: (i / 14) * Math.PI * 2,
        radius: 0.7 + (i % 3) * 0.45,
        height: 2.2 + (i % 2) * 0.9,
      });
    }

    // Pink Lotus Pads
    const padMat = trackMat(makeMat(0x22c55e, 0.7, 0.0));
    const lotusMat = trackMat(makeMat(0xf472b6, 0.5, 0.05));
    const padCoords: [number, number][] = [
      [-5, -5],
      [5, 5],
      [-5.5, 4],
      [-18, 9],
      [-28, 9.5],
    ];
    for (const [lx, lz] of padCoords) {
      const pad = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 8)),
        padMat,
      );
      pad.position.set(lx, 0.58, lz);
      g.add(pad);

      const flower = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.28, 0)),
        lotusMat,
      );
      flower.position.set(lx, 0.75, lz);
      g.add(flower);
    }

    fountainLight.position.set(0, 2.2, 0);
    g.add(fountainLight);

    registerBuilding('school-pond', g, [19, 3.5, 20]);
  }

  // --- BUILDING 6: ศาลา 8 เหลี่ยม ---
  {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.0, 4.3, 0.7, 8)),
      plinthMat,
    );
    base.position.y = 0.35;
    g.add(base);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const col = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 3.0, 6)),
        creamWall,
      );
      col.position.set(Math.cos(a) * 3.1, 2.1, Math.sin(a) * 3.1);
      g.add(col);
    }

    const lantern = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.55, 0)),
      lanternWarmMat,
    );
    lantern.position.y = 3.2;
    g.add(lantern);

    const roof1 = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(4.8, 1.8, 8)),
      tealRoof,
    );
    roof1.position.y = 4.4;
    g.add(roof1);

    const roof2 = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(2.6, 1.4, 8)),
      goldTrim,
    );
    roof2.position.y = 5.6;
    g.add(roof2);

    registerBuilding('octagonal-pavilion', g, [8.5, 7, 8.5]);
  }

  // --- BUILDING 7: โดมดาว 8 เหลี่ยม ---
  {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.5, 4.8, 0.6, 8)),
      plinthMat,
    );
    base.position.y = 0.3;
    g.add(base);

    const body = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.0, 4.0, 3.3, 8)),
      creamWall,
    );
    body.position.y = 2.25;
    g.add(body);

    // Illuminated Octagon Windows
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const win = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.1, 1.5, 0.2)),
        windowWarmMat,
      );
      win.position.set(Math.cos(a) * 3.7, 2.3, Math.sin(a) * 3.7);
      win.rotation.y = -a + Math.PI / 2;
      g.add(win);
    }

    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(3.9, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2)),
      royalBlueRoof,
    );
    dome.position.y = 3.85;
    g.add(dome);

    // Star Finial on Top
    const starFinial = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.65, 0)),
      goldTrim,
    );
    starFinial.position.y = 8.1;
    g.add(starFinial);

    registerBuilding('star-dome', g, [9, 8.5, 9]);
  }

  // --- LANDMARK 8: สนามเปตอง ---
  {
    const g = new THREE.Group();
    const border = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(12.2, 0.35, 9.2)),
      plinthMat,
    );
    border.position.y = 0.175;
    g.add(border);

    const sandMat = trackMat(makeMat(0xfde68a, 0.95, 0.0));
    const sand = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(11.2, 0.25, 8.2)),
      sandMat,
    );
    sand.position.y = 0.28;
    g.add(sand);

    // Lane dividers
    for (const lx of [-2.8, 0, 2.8]) {
      const line = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 0.08, 7.8)),
        whiteTrim,
      );
      line.position.set(lx, 0.42, 0);
      g.add(line);
    }

    // Little Petanque Balls + Wooden Benches
    const steelBall = trackMat(makeMat(0x94a3b8, 0.25, 0.85));
    for (const [bx, bz] of [
      [-1.4, 1.2],
      [-1.0, 1.5],
      [1.3, -1.6],
      [4.1, 0.8],
    ]) {
      const ball = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.22, 8, 8)),
        steelBall,
      );
      ball.position.set(bx, 0.58, bz);
      g.add(ball);
    }

    for (const bz of [-5.0, 5.0]) {
      const bench = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(4.5, 0.45, 0.8)),
        teakWood,
      );
      bench.position.set(0, 0.45, bz);
      g.add(bench);
    }

    registerBuilding('petanque-court', g, [12.5, 3, 10]);
  }

  // --- BUILDING 9: สนามอเนกประสงค์ (Covered Curved Sports Dome) ---
  {
    const g = new THREE.Group();
    const court = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(15.5, 0.35, 11.5)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.sportsCourt,
          roughness: 0.72,
          metalness: 0.02,
        }),
      ),
    );
    court.position.y = 0.175;
    g.add(court);

    // Steel Columns
    for (const px of [-6.8, -2.2, 2.2, 6.8]) {
      for (const pz of [-5.2, 5.2]) {
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 4.4, 6)),
          whiteTrim,
        );
        post.position.set(px, 2.35, pz);
        g.add(post);
      }
    }

    // Curved Barrel Roof
    const domeRoof = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(6.4, 6.4, 15.8, 12, 1, true, -Math.PI / 3, (Math.PI * 2) / 3),
      ),
      trackMat(
        makeMat(0x0ea5e9, 0.38, 0.18, { side: THREE.DoubleSide }),
      ),
    );
    domeRoof.rotation.z = Math.PI / 2;
    domeRoof.rotation.x = Math.PI / 2;
    domeRoof.position.y = 1.4;
    g.add(domeRoof);

    // Indoor Stadium Glow Strip
    const lightBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(12, 0.2, 0.6)),
      lanternWarmMat,
    );
    lightBar.position.y = 5.4;
    g.add(lightBar);

    registerBuilding('multipurpose-dome', g, [16, 8, 12]);
  }

  // --- BUILDING 10: ตึกการจัดการ ---
  registerBuilding(
    'management-building',
    buildMultiStoryAcademic({
      width: 17,
      depth: 8.5,
      floors: 3,
      floorHeight: 2.0,
      wallMat: creamWall,
      trimMat: skyBlueRoof,
      roofMat: royalBlueRoof,
      winMat: windowWarmMat,
      cols: 7,
    }),
    [18, 9.5, 10],
  );

  // --- BUILDING 11: อาคารโดมมัธยม (ตึกอำนวยการมัธยม) ---
  {
    const g = buildMultiStoryAcademic({
      width: 14,
      depth: 8.2,
      floors: 2,
      floorHeight: 2.1,
      wallMat: softPeachWall,
      trimMat: purpleRoof,
      roofMat: purpleRoof,
      winMat: windowWarmMat,
      cols: 6,
    });
    // Attached Front Covered Courtyard Dome
    const domeCover = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(4.5, 4.5, 10, 10, 1, true, -Math.PI / 3, (Math.PI * 2) / 3),
      ),
      trackMat(makeMat(0x8b5cf6, 0.42, 0.12, { side: THREE.DoubleSide })),
    );
    domeCover.rotation.z = Math.PI / 2;
    domeCover.rotation.x = Math.PI / 2;
    domeCover.position.set(0, 1.5, 6.2);
    g.add(domeCover);

    registerBuilding('secondary-dome', g, [15, 8.5, 13], [0, 4.2, 1.5]);
  }

  // --- BUILDING 12: ห้องพักครูมัธยม (ภาษาไทย) ---
  registerBuilding(
    'teachers-lounge',
    buildMultiStoryAcademic({
      width: 8.5,
      depth: 10.5,
      floors: 1,
      floorHeight: 2.8,
      wallMat: creamWall,
      trimMat: pinkAccent,
      roofMat: skyBlueRoof,
      winMat: windowWarmMat,
      cols: 3,
      hasBalcony: false,
    }),
    [9.5, 6, 11.5],
  );

  // --- BUILDING 13: ตึกเรียนมัธยม ---
  registerBuilding(
    'secondary-classroom',
    buildMultiStoryAcademic({
      width: 15.5,
      depth: 7.8,
      floors: 3,
      floorHeight: 2.0,
      wallMat: creamWall,
      trimMat: royalBlueRoof,
      roofMat: royalBlueRoof,
      winMat: windowCoolMat,
      cols: 6,
    }),
    [16.5, 9.5, 9.5],
  );

  // --- BUILDING 14: ห้องสมุดมัธยม ---
  {
    const g = buildMultiStoryAcademic({
      width: 8.5,
      depth: 11.5,
      floors: 2,
      floorHeight: 2.2,
      wallMat: skyWall,
      trimMat: tealRoof,
      roofMat: tealRoof,
      winMat: windowWarmMat,
      cols: 3,
    });
    // Cute stylized open book emblem on roof
    const bookL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.6, 0.18, 2.2)),
      whiteTrim,
    );
    bookL.position.set(-0.75, 7.6, 0);
    bookL.rotation.z = 0.25;
    g.add(bookL);
    const bookR = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.6, 0.18, 2.2)),
      whiteTrim,
    );
    bookR.position.set(0.75, 7.6, 0);
    bookR.rotation.z = -0.25;
    g.add(bookR);

    registerBuilding('secondary-library', g, [9.5, 8.5, 12.5]);
  }

  // --- BUILDING 15: โรงอาหาร 2 ชั้น (มัธยม) ---
  {
    const g = new THREE.Group();
    // Ground floor slab
    const floor1 = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(22, 0.5, 10.5)),
      plinthMat,
    );
    floor1.position.y = 0.25;
    g.add(floor1);

    // 2nd Floor Open Deck
    const floor2 = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(21.6, 0.35, 10.2)),
      creamWall,
    );
    floor2.position.y = 3.2;
    g.add(floor2);

    // Support Columns
    for (let i = -3; i <= 3; i++) {
      for (const cz of [-4.4, 4.4]) {
        const col = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.45, 6.1, 0.45)),
          whiteTrim,
        );
        col.position.set(i * 3.3, 3.3, cz);
        g.add(col);
      }
    }

    // Back Kitchen Counter Blocks (glowing warmly at night)
    const kitchen = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(19, 2.4, 2.2)),
      lanternWarmMat,
    );
    kitchen.position.set(0, 1.7, -3.4);
    g.add(kitchen);

    // Cute Canteen Tables & Orange Stools on both floors!
    const tableMat = trackMat(makeMat(0xfef3c7, 0.6, 0.05));
    const stoolMat = trackMat(makeMat(0xf97316, 0.55, 0.05));
    for (const fy of [0.55, 3.4]) {
      for (let tx = -7.5; tx <= 7.5; tx += 3.0) {
        const table = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.7, 0.55, 1.1)),
          tableMat,
        );
        table.position.set(tx, fy + 0.28, 1.5);
        g.add(table);

        const bench = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.7, 0.32, 0.38)),
          stoolMat,
        );
        bench.position.set(tx, fy + 0.16, 2.45);
        g.add(bench);
      }
    }

    // Wide Warm Yellow/Orange Roof
    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(13.5, 2.2, 4)),
      trackMat(makeMat(0xf59e0b, 0.46, 0.08)),
    );
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.55, 1, 0.78);
    roof.position.y = 7.2;
    g.add(roof);

    // Ceiling Glow Strip
    const lightStrip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(18, 0.2, 1.0)),
      lanternWarmMat,
    );
    lightStrip.position.y = 6.0;
    g.add(lightStrip);

    registerBuilding('secondary-canteen', g, [22.5, 8.5, 11]);
  }

  // --- LANDMARK 16: ศาลพระภูมิและป้ายโรงเรียน (ถนนหน้าโรงเรียน) ---
  {
    const g = new THREE.Group();
    // Spirit House on Corner Pedestal
    const pedBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.4, 1.7, 0.6, 6)),
      whiteTrim,
    );
    pedBase.position.set(0, 0.3, 0);
    g.add(pedBase);

    const pillar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.35, 1.8, 6)),
      whiteTrim,
    );
    pillar.position.set(0, 1.4, 0);
    g.add(pillar);

    const shrine = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.3, 1.1, 1.3)),
      goldTrim,
    );
    shrine.position.set(0, 2.75, 0);
    g.add(shrine);

    const shrineRoof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(1.3, 1.2, 4)),
      terracottaRoof,
    );
    shrineRoof.rotation.y = Math.PI / 4;
    shrineRoof.position.set(0, 3.85, 0);
    g.add(shrineRoof);

    const shrineGlow = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.25, 6, 6)),
      lanternWarmMat,
    );
    shrineGlow.position.set(0, 2.75, 0.68);
    g.add(shrineGlow);

    // Road School Sign Board (ป้ายโรงเรียน along ถนนหน้าโรงเรียน)
    const signStand = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(8.5, 0.5, 0.9)),
      plinthMat,
    );
    signStand.position.set(-14, 0.25, -1.5);
    g.add(signStand);

    const signPanel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.8, 2.1, 0.45)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: textures.schoolSignRoad,
          roughness: 0.42,
          metalness: 0.1,
        }),
      ),
    );
    signPanel.position.set(-14, 1.55, -1.5);
    g.add(signPanel);

    registerBuilding('spirit-house', g, [12, 5, 5], [-6, 2.5, -0.5]);
  }

  // --- BUILDING 17: ป้อม รปภ. (ทางเข้ามหาวิทยาลัย) ---
  {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.2, 0.4, 4.2)),
      plinthMat,
    );
    plinth.position.y = 0.2;
    g.add(plinth);

    const booth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.2, 2.5, 3.2)),
      creamWall,
    );
    booth.position.y = 1.65;
    g.add(booth);

    const boothWin = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.4, 1.2, 3.32)),
      windowWarmMat,
    );
    boothWin.position.y = 1.9;
    g.add(boothWin);

    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(3.2, 1.5, 4)),
      coralAccent,
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.65;
    g.add(roof);

    // Boom Barrier Arm across West Road
    const barrierPost = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.5, 1.3, 0.5)),
      coralAccent,
    );
    barrierPost.position.set(-3.2, 0.65, 0);
    g.add(barrierPost);

    const barrierArm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.6, 0.18, 0.18)),
      trackMat(makeMat(0xef4444, 0.4, 0.2)),
    );
    barrierArm.position.set(-6.0, 1.15, 0);
    g.add(barrierArm);

    registerBuilding('guardhouse', g, [8, 5, 5], [-2, 2.5, 0]);
  }

  // 5. THAI NATIONAL FLAGPOLE (เสาธงชาติไทย) on main courtyard
  let thaiFlagMesh!: THREE.Mesh;
  {
    const flagGroup = new THREE.Group();
    flagGroup.position.set(-39, 0, 2);

    const step1 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.4, 2.7, 0.4, 8)),
      whiteTrim,
    );
    step1.position.y = 0.2;
    flagGroup.add(step1);

    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 11.5, 8)),
      trackMat(makeMat(0xe2e8f0, 0.25, 0.8)),
    );
    pole.position.y = 6.0;
    flagGroup.add(pole);

    const flagGeo = trackGeo(new THREE.PlaneGeometry(3.2, 2.0, 10, 4));
    flagGeo.translate(1.6, 0, 0);
    const flagMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.thaiFlag,
        roughness: 0.7,
        side: THREE.DoubleSide,
      }),
    );
    thaiFlagMesh = new THREE.Mesh(flagGeo, flagMat);
    thaiFlagMesh.position.set(0.08, 10.4, 0);
    flagGroup.add(thaiFlagMesh);

    addShadow(flagGroup);
    root.add(flagGroup);
  }

  // 6. INSTANCED TREES & FLOWER BUSHES (Low-Poly Vibrant Campus Greenery)
  const treeCoords: [number, number, number][] = [
    // [x, z, type: 0 = green sphere, 1 = pink Tabebuia, 2 = pine cone]
    [-46, -18, 0],
    [-46, -6, 1],
    [-46, 5, 0],
    [-33, -34, 1],
    [-14, -34, 0],
    [22, -34, 0],
    [43, -34, 1],
    [46, -24, 0],
    [-36, 4, 1],
    [-20, 4, 0],
    [8, -2, 1],
    [8, -18, 0],
    [15, -20, 1],
    [16, 6, 0],
    [32, 6, 1],
    [32, 22, 0],
    [45, 29, 1],
    [45, 39, 0],
    [-46, 17, 1],
    [-46, 38, 0],
    [-27, 24, 0],
    [-27, 38, 1],
    [-1, 24, 1],
    [-1, 36, 0],
    [15, 36, 0],
    [39, 39, 1],
    // Outer avenue trees along Phahonyothin & West road
    [-58, -32, 2],
    [-58, -16, 0],
    [-58, 0, 2],
    [-58, 18, 0],
    [-58, 34, 2],
    [62, -34, 2],
    [62, -18, 0],
    [62, 0, 2],
    [62, 18, 0],
    [62, 34, 2],
    [-35, -45, 2],
    [-10, -45, 0],
    [15, -45, 2],
    [40, -45, 0],
  ];

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 2.2, 6));
  trunkGeo.translate(0, 1.1, 0);
  const trunkMat = trackMat(makeMat(0x7c4a2d, 0.85, 0.02));
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);

  const greenCanopyGeo = trackGeo(new THREE.IcosahedronGeometry(1.75, 1));
  greenCanopyGeo.translate(0, 3.2, 0);
  const canopyMat = trackMat(makeMat(0xffffff, 0.78, 0.02));
  const canopyInst = new THREE.InstancedMesh(
    greenCanopyGeo,
    canopyMat,
    treeCoords.length,
  );

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  treeCoords.forEach(([tx, tz, kind], i) => {
    const sc = 0.85 + ((i * 37) % 30) / 100;
    dummy.position.set(tx, 0, tz);
    dummy.rotation.y = i * 1.1;
    dummy.scale.set(sc, sc * (kind === 2 ? 1.25 : 1.0), sc);
    dummy.updateMatrix();

    trunkInst.setMatrixAt(i, dummy.matrix);
    canopyInst.setMatrixAt(i, dummy.matrix);

    if (kind === 1) {
      // Pink flowering tree (ชมพูพันธุ์ทิพย์)
      colorTmp.setHex(i % 2 === 0 ? 0xf472b6 : 0xfb7185);
    } else if (kind === 2) {
      colorTmp.setHex(0x15803d);
    } else {
      colorTmp.setHex(i % 2 === 0 ? 0x22c55e : 0x4ade80);
    }
    canopyInst.setColorAt(i, colorTmp);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  trunkInst.castShadow = true;
  canopyInst.castShadow = true;
  canopyInst.receiveShadow = true;
  root.add(trunkInst, canopyInst);

  // Cute Flower Shrubs along front fence & roads
  const shrubCoords: [number, number, number][] = [];
  for (let x = -45; x <= 46; x += 4.5) {
    if (x > -22 && x < 2) continue;
    shrubCoords.push([x, 41.2, (Math.abs(x) % 3) | 0]);
  }
  for (let x = -44; x <= 6; x += 6) {
    shrubCoords.push([x, 7.2, (Math.abs(x) % 3) | 0]);
  }
  const shrubGeo = trackGeo(new THREE.DodecahedronGeometry(0.55, 0));
  shrubGeo.translate(0, 0.45, 0);
  const shrubInst = new THREE.InstancedMesh(shrubGeo, canopyMat, shrubCoords.length);
  const shrubColors = [0xf43f5e, 0xfacc15, 0xa855f7];
  shrubCoords.forEach(([sx, sz, cIdx], i) => {
    dummy.position.set(sx, 0, sz);
    dummy.rotation.y = i * 0.7;
    dummy.scale.setScalar(0.9 + (i % 3) * 0.14);
    dummy.updateMatrix();
    shrubInst.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(shrubColors[cIdx % 3]);
    shrubInst.setColorAt(i, colorTmp);
  });
  shrubInst.instanceMatrix.needsUpdate = true;
  if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
  shrubInst.computeBoundingSphere();
  root.add(shrubInst);

  // 7. STREET LAMPS (เสาไฟถนน) + NIGHT GROUND GLOW HALOS
  const lampCoords: [number, number][] = [
    // Along ถนนหน้าโรงเรียน
    [-44, 7.3],
    [-32, 7.3],
    [-20, 7.3],
    [-8, 7.3],
    [4, 7.3],
    // Along vertical spine road
    [8.4, 2],
    [8.4, -8],
    [8.4, 22],
    [8.4, 33],
    // Around Secondary compound
    [19, -11],
    [34, -11],
    [19, 22.5],
    [34, 22.5],
    // Along ถนนพหลโยธิน
    [49.5, -30],
    [49.5, -14],
    [49.5, 4],
    [49.5, 22],
    [49.5, 38],
    // Along ทางเข้ามหาวิทยาลัย
    [-48, -24],
    [-48, -6],
    [-48, 16],
    [-48, 34],
    // Along South Gate Boulevard
    [-34, 42.6],
    [10, 42.6],
    [32, 42.6],
  ];

  const lampPostGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 3.8, 6));
  lampPostGeo.translate(0, 1.9, 0);
  const lampPostInst = new THREE.InstancedMesh(lampPostGeo, darkMetal, lampCoords.length);

  const lampHeadGeo = trackGeo(new THREE.SphereGeometry(0.36, 8, 8));
  lampHeadGeo.translate(0, 3.9, 0);
  const lampHeadInst = new THREE.InstancedMesh(
    lampHeadGeo,
    lampBulbMaterial,
    lampCoords.length,
  );

  const haloGeo = trackGeo(new THREE.PlaneGeometry(6.8, 6.8));
  const lampHaloMaterials: THREE.MeshBasicMaterial[] = [];
  const sharedHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.lampGlow,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  lampHaloMaterials.push(sharedHaloMat);

  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 0, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    lampPostInst.setMatrixAt(i, dummy.matrix);
    lampHeadInst.setMatrixAt(i, dummy.matrix);

    const halo = new THREE.Mesh(haloGeo, sharedHaloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(lx, 0.09, lz);
    root.add(halo);
  });
  lampPostInst.instanceMatrix.needsUpdate = true;
  lampHeadInst.instanceMatrix.needsUpdate = true;
  lampPostInst.computeBoundingSphere();
  lampHeadInst.computeBoundingSphere();
  lampPostInst.castShadow = true;
  root.add(lampPostInst, lampHeadInst);

  // 8. POOLED NIGHT ACCENT POINT LIGHTS (Stay <= 6 point lights for fast shaders!)
  const heroLightCoords: [number, number, number][] = [
    [-38, 7, 28],   // Active Learning
    [-14, 7, 25],   // Primary EP/IEP
    [-27, 6, -13],  // Thai Pavilion
    [25, 7, 10],    // Secondary Zone
    [28, 6, 35],    // Canteen
  ];
  const heroPointLights = heroLightCoords.map(([lx, ly, lz]) => {
    const pt = new THREE.PointLight(0xffbe55, 0, 34, 1.6);
    pt.position.set(lx, ly, lz);
    root.add(pt);
    return pt;
  });

  // 9. ANIMATED LOW-POLY CARS & SCHOOL BUS ON ROADS
  const vehicles: AnimatedVehicle[] = [];
  const createVehicle = (
    bodyColor: number,
    isBus: boolean,
    x: number,
    z: number,
    dir: 1 | -1,
    speed: number,
    min: number,
    max: number,
  ) => {
    const vg = new THREE.Group();
    const len = isBus ? 4.4 : 2.8;
    const h = isBus ? 1.55 : 0.9;
    const chassis = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.5, h * 0.65, len)),
      trackMat(makeMat(bodyColor, 0.4, 0.2)),
    );
    chassis.position.y = 0.55;
    vg.add(chassis);

    const cabin = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.36, h * 0.58, len * 0.65)),
      trackMat(makeMat(0xf8fafc, 0.35, 0.1)),
    );
    cabin.position.set(0, 0.55 + h * 0.52, isBus ? 0.1 : -0.15);
    vg.add(cabin);

    // Wheels
    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 8));
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-0.74, 0.74]) {
      for (const wz of [-len * 0.3, len * 0.3]) {
        const w = new THREE.Mesh(wheelGeo, darkMetal);
        w.position.set(wx, 0.32, wz);
        vg.add(w);
      }
    }

    // Headlights & Taillights
    for (const lx of [-0.45, 0.45]) {
      const hl = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.26, 0.18, 0.1)),
        headlightMaterial,
      );
      hl.position.set(lx, 0.55, len / 2 + 0.04);
      vg.add(hl);

      const tl = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.26, 0.18, 0.1)),
        taillightMaterial,
      );
      tl.position.set(lx, 0.55, -len / 2 - 0.04);
      vg.add(tl);
    }

    vg.position.set(x, 0.05, z);
    vg.rotation.y = dir === 1 ? 0 : Math.PI;
    if (!isSoftwareGl) addShadow(vg, true, false);
    root.add(vg);
    vehicles.push({ group: vg, axis: 'z', min, max, speed, dir });
  };

  // Phahonyothin Road traffic
  createVehicle(0xfacc15, true, 53.0, -25, 1, 7.5, -46, 46);
  createVehicle(0x38bdf8, false, 57.0, 20, -1, 10.5, -46, 46);
  createVehicle(0xf43f5e, false, 53.0, 12, 1, 9.2, -46, 46);
  // University Entrance Road traffic
  createVehicle(0x22c55e, false, -52.0, -10, 1, 6.8, -42, 42);

  return {
    root,
    buildingGroups,
    interactiveHitBoxes,
    nightWindowMaterials,
    lampBulbMaterial,
    lampHaloMaterials,
    headlightMaterial,
    taillightMaterial,
    fountainLight,
    heroPointLights,
    vehicles,
    fountainParticles,
    thaiFlagMesh,
    waterMesh,
    dispose: () => {
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
    },
  };
}
