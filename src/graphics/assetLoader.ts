/* Smart Sprite Loader & Hand-Inked Watercolor Canvas Helpers (1:1 WoollyDesk Art Style)
   Knows the exact manifest of downloaded .webp/.png sprites so zero 404 requests ever occur,
   and draws matching #3A2F2A hand-inked watercolor elements for dynamic objects
   (fences, swinging gates, troughs with water/ice, hay feeders, scythe, shears, tall grass tufts, pond, snow crystals). */

import { Season, SheepColor, SweaterColor } from '../types/farm';

const SEASONAL_HOUSES = new Set([
  'pinkCottage',
  'logCabin',
  'aFrameCabin',
  'forestCottage',
]);

const imageCache = new Map<string, HTMLImageElement>();

export function getSprite(relPath: string): HTMLImageElement {
  let img = imageCache.get(relPath);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = `./assets/${relPath}`;
    imageCache.set(relPath, img);
  }
  return img;
}

export function isReady(img: HTMLImageElement | null | undefined): img is HTMLImageElement {
  return !!img && img.complete && img.naturalWidth > 0;
}

export function getGroundSprite(season: Season, isNight: boolean): HTMLImageElement {
  if (season === 'summer') {
    return getSprite(isNight ? 'farm_night_empty.webp' : 'farm_day_empty.webp');
  }
  return getSprite(`ground_${season}.webp`);
}

export function getSheepSprite(
  color: SheepColor,
  isLamb: boolean,
  woolPercent: number,
  sweater: SweaterColor | null,
  pose:
    | 'idle'
    | 'walk0'
    | 'walk1'
    | 'walk2'
    | 'walk3'
    | 'jump'
    | 'happy'
    | 'graze0'
    | 'graze1'
    | 'sleep'
): { img: HTMLImageElement; syntheticWalkBob: boolean; scaleFactor: number } {
  if (isLamb) {
    return {
      img: getSprite(`sheep_lamb_${pose}.webp`),
      syntheticWalkBob: false,
      scaleFactor: 0.68,
    };
  }

  // Sweaters have idle, happy, jump frames natively
  if (sweater) {
    if (pose === 'jump') {
      return { img: getSprite(`sweater_${sweater}_jump.webp`), syntheticWalkBob: false, scaleFactor: 1 };
    }
    if (pose === 'happy') {
      return { img: getSprite(`sweater_${sweater}_happy.webp`), syntheticWalkBob: false, scaleFactor: 1 };
    }
    return {
      img: getSprite(`sweater_${sweater}_idle.webp`),
      syntheticWalkBob: pose.startsWith('walk') || pose.startsWith('graze'),
      scaleFactor: 1,
    };
  }

  // Freshly sheared adult sheep (< 28% wool)
  if (woolPercent < 28) {
    return {
      img: getSprite('sheep_sheared_idle.webp'),
      syntheticWalkBob: pose !== 'idle',
      scaleFactor: 0.94,
    };
  }

  // Medium regrowing wool (28%..62%): slightly trimmer fluffy sprite
  const scaleFactor = woolPercent < 62 ? 0.93 : 1.0;
  return {
    img: getSprite(`sheep_${color}_${pose}.webp`),
    syntheticWalkBob: false,
    scaleFactor,
  };
}

export function getHouseSprite(houseKey: string, season: Season, isNight: boolean): HTMLImageElement {
  if (isNight) {
    return getSprite(`house_${houseKey}_night.webp`);
  }
  if (SEASONAL_HOUSES.has(houseKey)) {
    return getSprite(`house_${houseKey}_${season}.webp`);
  }
  return getSprite(`house_${houseKey}_summer.webp`);
}

export function getDecorSprite(
  decorKey: 'decor_tree' | 'decor_blossomTree' | 'decor_bush',
  season: Season
): HTMLImageElement {
  return getSprite(`${decorKey}_${season}.webp`);
}

export function preloadCoreSprites() {
  const looks = ['white', 'cream', 'grey', 'brown', 'black', 'lamb'];
  const poses = ['idle', 'walk0', 'walk1', 'walk2', 'walk3', 'jump', 'happy', 'graze0', 'graze1', 'sleep'];
  for (const l of looks) {
    for (const p of poses) {
      getSprite(`sheep_${l}_${p}.webp`);
    }
  }
  getSprite('sheep_sheared_idle.webp');
  getSprite('sheep_spirit.webp');
  getSprite('farm_day_empty.webp');
  getSprite('farm_night_empty.webp');
  for (const s of ['spring', 'summer', 'autumn', 'winter'] as Season[]) {
    getSprite(`ground_${s}.webp`);
  }
  getSprite('heart.webp');
  getSprite('broom.webp');
  getSprite('shovel.webp');
  getSprite('shovel_snow.webp');
}

/* ── Hand-Inked Watercolor Canvas Primitives (#3A2F2A ink, cozy gouache fills) ── */

export function drawWaterTrough(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  waterPercent: number,
  frozen: boolean,
  isNight: boolean
) {
  ctx.save();
  ctx.translate(cx, cy);
  if (isNight) ctx.filter = 'brightness(0.6) saturate(0.75)';
  const w = 66 * scale;
  const h = 32 * scale;

  // Hatched shadow
  ctx.fillStyle = 'rgba(70, 74, 52, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4 * scale, w * 0.56, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.fillStyle = '#8B6849';
  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.5, 1.8 * scale);
  ctx.lineJoin = 'round';

  for (const lx of [-w * 0.36, w * 0.36]) {
    ctx.beginPath();
    ctx.roundRect(lx - 4 * scale, -6 * scale, 8 * scale, 10 * scale, 2 * scale);
    ctx.fill();
    ctx.stroke();
  }

  // Trough wooden box
  ctx.fillStyle = '#B88D64';
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, -h * 0.72);
  ctx.lineTo(w * 0.5, -h * 0.72);
  ctx.lineTo(w * 0.43, -3 * scale);
  ctx.lineTo(-w * 0.43, -3 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rim & water interior
  ctx.fillStyle = '#7D5D41';
  ctx.beginPath();
  ctx.roundRect(-w * 0.53, -h * 0.92, w * 1.06, 9 * scale, 3 * scale);
  ctx.fill();
  ctx.stroke();

  if (waterPercent > 4) {
    ctx.fillStyle = frozen ? '#DCEBF2' : '#8EBAD0';
    const fillW = w * 0.92;
    ctx.beginPath();
    ctx.roundRect(-fillW / 2, -h * 0.86, fillW, 5.5 * scale, 2 * scale);
    ctx.fill();
    if (frozen) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2 * scale;
      ctx.beginPath();
      ctx.moveTo(-fillW * 0.25, -h * 0.82);
      ctx.lineTo(-fillW * 0.05, -h * 0.74);
      ctx.lineTo(fillW * 0.2, -h * 0.84);
      ctx.stroke();
    }
  }

  // Wood plank line
  ctx.strokeStyle = 'rgba(58, 47, 42, 0.45)';
  ctx.lineWidth = 1.2 * scale;
  ctx.beginPath();
  ctx.moveTo(-w * 0.45, -h * 0.36);
  ctx.lineTo(w * 0.45, -h * 0.36);
  ctx.stroke();

  ctx.restore();
}

export function drawHayFeeder(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  hayUnits: number,
  isNight: boolean
) {
  ctx.save();
  ctx.translate(cx, cy);
  if (isNight) ctx.filter = 'brightness(0.6) saturate(0.75)';
  const w = 64 * scale;
  const h = 44 * scale;

  // Ground shadow
  ctx.fillStyle = 'rgba(70, 74, 52, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4 * scale, w * 0.54, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.5, 1.8 * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Hay mound inside rack
  if (hayUnits > 0.5) {
    const k = Math.min(1, hayUnits / 15);
    ctx.fillStyle = '#E6C365';
    ctx.beginPath();
    ctx.ellipse(0, -h * (0.42 + 0.14 * k), w * (0.32 + 0.14 * k), h * (0.2 + 0.18 * k), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Wooden base tray
  ctx.fillStyle = '#AD835B';
  ctx.beginPath();
  ctx.roundRect(-w * 0.46, -15 * scale, w * 0.92, 11 * scale, 3 * scale);
  ctx.fill();
  ctx.stroke();

  // Slatted V-rack bars
  for (let i = -3; i <= 3; i++) {
    const bx = i * 7.5 * scale;
    ctx.beginPath();
    ctx.moveTo(bx * 0.82, -14 * scale);
    ctx.lineTo(bx * 1.08, -h * 0.78);
    ctx.stroke();
  }

  // Top rail & legs
  ctx.fillStyle = '#936D4A';
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.84, w, 5.5 * scale, 2.5 * scale);
  ctx.fill();
  ctx.stroke();

  for (const lx of [-w * 0.38, w * 0.38]) {
    ctx.beginPath();
    ctx.moveTo(lx, -4 * scale);
    ctx.lineTo(lx, 3 * scale);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawFenceSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  style: 'wood' | 'white',
  isGate: boolean,
  gateOpen: boolean,
  scale: number,
  isNight: boolean
) {
  ctx.save();
  if (isNight) ctx.filter = 'brightness(0.58) saturate(0.75)';
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) {
    ctx.restore();
    return;
  }

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.3, 1.6 * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const postH = (style === 'white' ? 22 : 24) * scale;
  const postW = (style === 'white' ? 5.5 : 6.5) * scale;
  const fillMain = style === 'white' ? '#F7F4EC' : '#B9926B';
  const fillDark = style === 'white' ? '#E5DFD0' : '#9C7854';

  const drawPost = (px: number, py: number, tall = false) => {
    const h = tall ? postH * 1.18 : postH;
    ctx.fillStyle = fillMain;
    ctx.beginPath();
    ctx.roundRect(px - postW / 2, py - h, postW, h, 2.2 * scale);
    ctx.fill();
    ctx.stroke();
    if (style === 'white' && tall) {
      ctx.fillStyle = fillDark;
      ctx.beginPath();
      ctx.arc(px, py - h - 2.5 * scale, postW * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };

  if (isGate) {
    drawPost(x1, y1, true);
    drawPost(x2, y2, true);
    // Gate leaf swings 72 deg when open
    const angle = Math.atan2(dy, dx) + (gateOpen ? -1.18 : 0);
    const gx2 = x1 + Math.cos(angle) * len;
    const gy2 = y1 + Math.sin(angle) * len * 0.55;

    ctx.strokeStyle = '#3A2F2A';
    ctx.fillStyle = fillDark;
    for (const ry of [0.35, 0.72]) {
      ctx.beginPath();
      ctx.moveTo(x1, y1 - postH * ry);
      ctx.lineTo(gx2, gy2 - postH * ry);
      ctx.lineWidth = 4.2 * scale;
      ctx.strokeStyle = '#3A2F2A';
      ctx.stroke();
      ctx.lineWidth = 2.4 * scale;
      ctx.strokeStyle = fillMain;
      ctx.stroke();
    }
    // Diagonal brace
    ctx.beginPath();
    ctx.moveTo(x1, y1 - postH * 0.35);
    ctx.lineTo(gx2, gy2 - postH * 0.72);
    ctx.lineWidth = 2.2 * scale;
    ctx.strokeStyle = '#3A2F2A';
    ctx.stroke();
    drawPost(gx2, gy2, false);
    ctx.restore();
    return;
  }

  if (style === 'wood') {
    // Split-rail wooden fence matching WoollyDesk shot_1 & farm_day.webp
    const steps = Math.max(1, Math.round(len / (32 * scale)));
    for (const ry of [0.42, 0.78]) {
      ctx.beginPath();
      ctx.moveTo(x1, y1 - postH * ry);
      ctx.lineTo(x2, y2 - postH * ry);
      ctx.lineWidth = 5.4 * scale;
      ctx.strokeStyle = '#3A2F2A';
      ctx.stroke();
      ctx.lineWidth = 3.2 * scale;
      ctx.strokeStyle = fillMain;
      ctx.stroke();
    }
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      drawPost(x1 + dx * t, y1 + dy * t, false);
    }
  } else {
    // White picket fence matching Pink Cottage fence in shot_1.webp
    ctx.beginPath();
    ctx.moveTo(x1, y1 - postH * 0.45);
    ctx.lineTo(x2, y2 - postH * 0.45);
    ctx.lineWidth = 4 * scale;
    ctx.strokeStyle = '#3A2F2A';
    ctx.stroke();

    const pickets = Math.max(2, Math.round(len / (9.5 * scale)));
    for (let i = 0; i <= pickets; i++) {
      const t = i / pickets;
      const px = x1 + dx * t;
      const py = y1 + dy * t;
      const pw = 4.6 * scale;
      const ph = postH * (i === 0 || i === pickets ? 1.08 : 0.92);
      ctx.fillStyle = fillMain;
      ctx.strokeStyle = '#3A2F2A';
      ctx.lineWidth = 1.35 * scale;
      ctx.beginPath();
      ctx.roundRect(px - pw / 2, py - ph, pw, ph, [pw / 2, pw / 2, 1, 1]);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawGrassTuft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  growth: number,
  variant: number,
  season: Season,
  swayPhase: number,
  scale: number,
  isNight: boolean
) {
  if (growth < 0.18) return;
  ctx.save();
  ctx.translate(x, y);
  const h = (7 + growth * 13) * scale;
  const sway = Math.sin(swayPhase) * 2.2 * scale * growth;

  let bladeColor = '#6F925C';
  if (season === 'spring') bladeColor = '#739D5D';
  else if (season === 'autumn') bladeColor = '#A59555';
  else if (season === 'winter') bladeColor = '#93A69B';

  if (isNight) {
    ctx.globalAlpha = 0.65;
    bladeColor = '#43554D';
  }

  ctx.strokeStyle = bladeColor;
  ctx.lineWidth = Math.max(1.2, 1.55 * scale);
  ctx.lineCap = 'round';

  const offsets = variant === 0 ? [-4, -1, 2.5, 5] : variant === 1 ? [-3.5, 0, 3.5] : [-5, -1.5, 1.5, 4.5];
  offsets.forEach((ox, idx) => {
    const bh = h * (0.72 + ((idx * 17) % 5) * 0.08);
    const lean = (ox * 0.45 + sway) * (0.8 + idx * 0.1);
    ctx.beginPath();
    ctx.moveTo(ox * scale, 0);
    ctx.quadraticCurveTo(ox * scale + lean * 0.4, -bh * 0.55, ox * scale + lean, -bh);
    ctx.stroke();
  });

  // Tiny wildflower dot in spring/summer on lush tufts
  if ((season === 'spring' || season === 'summer') && growth > 0.82 && variant === 2 && !isNight) {
    ctx.fillStyle = season === 'spring' ? '#F5C4CE' : '#FFFDF5';
    ctx.beginPath();
    ctx.arc(sway * 0.6, -h * 0.88, 2.1 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawToolCursor(
  ctx: CanvasRenderingContext2D,
  tool: 'shears' | 'scythe' | 'broom' | 'shovel',
  x: number,
  y: number,
  isDown: boolean,
  angle: number,
  scale: number,
  nowMs: number
) {
  ctx.save();
  ctx.translate(x, y);
  const wiggle = isDown ? Math.sin(nowMs / 85) * 0.16 : 0;
  ctx.rotate(angle + wiggle);

  if (tool === 'broom' || tool === 'shovel') {
    const sprite =
      tool === 'broom'
        ? getSprite('broom.webp')
        : getSprite(isDown ? 'shovel_snow.webp' : 'shovel.webp');
    if (isReady(sprite)) {
      const s = 88 * scale;
      ctx.drawImage(sprite, (-18 / 72) * s, (-56 / 72) * s, s, s);
      ctx.restore();
      return;
    }
  }

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = 2 * scale;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (tool === 'shears') {
    const snipAngle = isDown ? 0.14 + Math.abs(Math.sin(nowMs / 70)) * 0.25 : 0.34;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.rotate(dir * snipAngle);
      // Blade
      ctx.fillStyle = '#D7E0E6';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(6 * scale * dir, -28 * scale);
      ctx.lineTo(0, -32 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Handle loop
      ctx.fillStyle = '#BC6250';
      ctx.beginPath();
      ctx.ellipse(5 * scale * dir, 12 * scale, 5.5 * scale, 8 * scale, dir * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#3A2F2A';
    ctx.beginPath();
    ctx.arc(0, -2 * scale, 2.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'scythe') {
    // Wooden handle
    ctx.strokeStyle = '#3A2F2A';
    ctx.fillStyle = '#B98E63';
    ctx.beginPath();
    ctx.roundRect(-3 * scale, -22 * scale, 6 * scale, 54 * scale, 3 * scale);
    ctx.fill();
    ctx.stroke();
    // Curved steel blade
    ctx.fillStyle = '#DCE5EB';
    ctx.beginPath();
    ctx.moveTo(0, -20 * scale);
    ctx.quadraticCurveTo(-28 * scale, -28 * scale, -44 * scale, -10 * scale);
    ctx.quadraticCurveTo(-24 * scale, -18 * scale, 0, -12 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
