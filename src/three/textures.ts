import * as THREE from 'three';

export interface ProceduralTextureSet {
  roadHorizontal: THREE.CanvasTexture;
  roadVertical: THREE.CanvasTexture;
  highwayVertical: THREE.CanvasTexture;
  sportsCourt: THREE.CanvasTexture;
  thaiFlag: THREE.CanvasTexture;
  schoolSignFront: THREE.CanvasTexture;
  schoolSignRoad: THREE.CanvasTexture;
  lampGlow: THREE.CanvasTexture;
  softShadow: THREE.CanvasTexture;
  grassChecker: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function createRoadCanvas(vertical: boolean, isHighway: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Warm slate asphalt
  ctx.fillStyle = isHighway ? '#3a414d' : '#454d59';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle asphalt grain
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  if (vertical) {
    // Side edge lines
    ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.fillRect(14, 0, 5, 256);
    ctx.fillRect(237, 0, 5, 256);

    // Center dashed yellow line
    ctx.fillStyle = isHighway ? '#fbbf24' : 'rgba(251, 191, 36, 0.85)';
    for (let y = 12; y < 256; y += 64) {
      if (isHighway) {
        ctx.fillRect(122, y, 5, 36);
        ctx.fillRect(130, y, 5, 36);
      } else {
        ctx.fillRect(125, y, 6, 36);
      }
    }
  } else {
    ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.fillRect(0, 14, 256, 5);
    ctx.fillRect(0, 237, 256, 5);

    ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
    for (let x = 12; x < 256; x += 64) {
      ctx.fillRect(x, 125, 36, 6);
    }
  }

  return canvas;
}

function createSportsCourtCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  // Vibrant emerald court
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(0, 0, 512, 384);

  // Outer red-orange court apron
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 24, 460, 336);

  // Center circle & half line
  ctx.beginPath();
  ctx.moveTo(256, 24);
  ctx.lineTo(256, 360);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(256, 192, 46, 0, Math.PI * 2);
  ctx.stroke();

  // Penalty / basketball keys
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(28, 122, 68, 140);
  ctx.fillRect(416, 122, 68, 140);
  ctx.strokeRect(28, 122, 68, 140);
  ctx.strokeRect(416, 122, 68, 140);

  return canvas;
}

function createThaiFlagCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 168;
  const ctx = canvas.getContext('2d')!;

  // Official proportions: 1:1:2:1:1
  const unit = 168 / 6;
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 256, unit);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, unit, 256, unit);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, unit * 2, 256, unit * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, unit * 4, 256, unit);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, unit * 5, 256, unit);

  return canvas;
}

function createSchoolSignCanvas(title: string, subtitle: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Rich navy-slate granite background with gold border
  const grad = ctx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#1e293b');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 1000, 232);

  // SA VRU Emblem circle on left
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(118, 128, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.font = 'bold 54px sans-serif';
  ctx.fillStyle = '#ea580c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SA', 118, 114);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#15803d';
  ctx.fillText('VRU', 118, 156);

  // Thai School Name
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 52px "Prompt", "Noto Sans Thai", sans-serif';
  ctx.fillText(title, 220, 100);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 32px "Prompt", "Noto Sans Thai", sans-serif';
  ctx.fillText(subtitle, 220, 166);

  return canvas;
}

function createRadialTexture(innerColor: string, midColor: string, outerColor: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.45, midColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

function createGrassCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#7ec850';
  ctx.fillRect(0, 0, 256, 256);

  // Cute low-poly stylized lawn patches
  ctx.fillStyle = '#73be46';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillRect(128, 128, 128, 128);

  for (let i = 0; i < 120; i++) {
    const x = (i * 53) % 250;
    const y = (i * 97) % 250;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(34,139,34,0.08)';
    ctx.fillRect(x, y, 6, 4);
  }
  return canvas;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const roadHorizontal = finalizeColorTexture(createRoadCanvas(false, false), maxAnisotropy, 10, 1);
  const roadVertical = finalizeColorTexture(createRoadCanvas(true, false), maxAnisotropy, 1, 10);
  const highwayVertical = finalizeColorTexture(createRoadCanvas(true, true), maxAnisotropy, 1, 12);
  const sportsCourt = finalizeColorTexture(createSportsCourtCanvas(), maxAnisotropy);
  const thaiFlag = finalizeColorTexture(createThaiFlagCanvas(), maxAnisotropy);
  const schoolSignFront = finalizeColorTexture(
    createSchoolSignCanvas('โรงเรียนสาธิต', 'มหาวิทยาลัยราชภัฏวไลยอลงกรณ์ ในพระบรมราชูปถัมภ์'),
    maxAnisotropy,
  );
  const schoolSignRoad = finalizeColorTexture(
    createSchoolSignCanvas('โรงเรียนสาธิตฯ', 'ป้ายหน้าโรงเรียน · ถนนหน้าโรงเรียน'),
    maxAnisotropy,
  );

  const lampGlow = new THREE.CanvasTexture(
    createRadialTexture('rgba(255, 224, 130, 0.92)', 'rgba(255, 193, 7, 0.35)', 'rgba(255, 193, 7, 0)'),
  );
  lampGlow.colorSpace = THREE.SRGBColorSpace;

  const softShadow = new THREE.CanvasTexture(
    createRadialTexture('rgba(15, 23, 42, 0.45)', 'rgba(15, 23, 42, 0.16)', 'rgba(15, 23, 42, 0)'),
  );

  const grassChecker = finalizeColorTexture(createGrassCanvas(), maxAnisotropy, 24, 24);

  return {
    roadHorizontal,
    roadVertical,
    highwayVertical,
    sportsCourt,
    thaiFlag,
    schoolSignFront,
    schoolSignRoad,
    lampGlow,
    softShadow,
    grassChecker,
    dispose: () => {
      roadHorizontal.dispose();
      roadVertical.dispose();
      highwayVertical.dispose();
      sportsCourt.dispose();
      thaiFlag.dispose();
      schoolSignFront.dispose();
      schoolSignRoad.dispose();
      lampGlow.dispose();
      softShadow.dispose();
      grassChecker.dispose();
    },
  };
}
