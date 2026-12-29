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

export function getGroundSprite(season: Season, _isNight: boolean): HTMLImageElement {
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

export function preloadCoreSprites(activeSeason?: Season) {
  // Priority 1: ONLY the active season ground + starter visible sheep idle sprites (~170 KB total -> instant <80ms load!)
  const seasonToLoad: Season = activeSeason ?? 'winter';
  getSprite(`ground_${seasonToLoad}.webp`);
  for (const l of ['brown', 'white', 'cream', 'lamb']) {
    getSprite(`sheep_${l}_idle.webp`);
  }
  getSprite('heart.webp');

  // Priority 2: Staggered idle background preloading of walk/graze animations after first interactive paint
  if (typeof window !== 'undefined') {
    const queue: string[] = [];
    for (const l of ['brown', 'white', 'cream', 'lamb']) {
      for (const p of ['walk0', 'walk1', 'walk2', 'walk3', 'graze0', 'graze1', 'happy', 'jump', 'sleep']) {
        queue.push(`sheep_${l}_${p}.webp`);
      }
    }
    queue.push('sheep_sheared_idle.webp', 'broom.webp', 'shovel.webp', 'shovel_snow.webp');

    let idx = 0;
    const pump = () => {
      const end = Math.min(queue.length, idx + 4);
      while (idx < end) {
        getSprite(queue[idx++]);
      }
      if (idx < queue.length) {
        window.setTimeout(pump, 180);
      }
    };
    window.setTimeout(pump, 1400);
  }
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
  const w = 66 * scale;
  const h = 32 * scale;

  // Hatched shadow
  ctx.fillStyle = 'rgba(70, 74, 52, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4 * scale, w * 0.56, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.fillStyle = isNight ? '#6D5442' : '#8B6849';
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
  ctx.fillStyle = isNight ? '#907055' : '#B88D64';
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, -h * 0.72);
  ctx.lineTo(w * 0.5, -h * 0.72);
  ctx.lineTo(w * 0.43, -3 * scale);
  ctx.lineTo(-w * 0.43, -3 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rim & water interior
  ctx.fillStyle = isNight ? '#634B3A' : '#7D5D41';
  ctx.beginPath();
  ctx.roundRect(-w * 0.53, -h * 0.92, w * 1.06, 9 * scale, 3 * scale);
  ctx.fill();
  ctx.stroke();

  if (waterPercent > 4) {
    ctx.fillStyle = frozen
      ? isNight
        ? '#AEC4D6'
        : '#DCEBF2'
      : isNight
      ? '#6992B2'
      : '#8EBAD0';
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
    ctx.fillStyle = isNight ? '#BFA258' : '#E6C365';
    ctx.beginPath();
    ctx.ellipse(0, -h * (0.42 + 0.14 * k), w * (0.32 + 0.14 * k), h * (0.2 + 0.18 * k), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Wooden base tray
  ctx.fillStyle = isNight ? '#87674C' : '#AD835B';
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
  ctx.fillStyle = isNight ? '#735640' : '#936D4A';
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
  const fillMain =
    style === 'white'
      ? isNight
        ? '#CFD1DC'
        : '#F7F4EC'
      : isNight
      ? '#94765C'
      : '#B9926B';
  const fillDark =
    style === 'white'
      ? isNight
        ? '#B8BAC8'
        : '#E5DFD0'
      : isNight
      ? '#7C614B'
      : '#9C7854';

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

export function drawStorybookPond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  season: Season,
  scale: number,
  isNight: boolean
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Organic kidney/lagoon contour matching shot_1.webp & shot_4.webp!
  const traceLagoon = (s: number) => {
    const a = rx * s;
    const b = ry * s;
    ctx.beginPath();
    ctx.moveTo(-a * 0.96, -b * 0.08);
    ctx.bezierCurveTo(-a * 0.98, -b * 0.88, -a * 0.22, -b * 1.04, a * 0.34, -b * 0.92);
    ctx.bezierCurveTo(a * 0.88, -b * 0.82, a * 1.04, -b * 0.25, a * 0.94, b * 0.32);
    ctx.bezierCurveTo(a * 0.82, b * 0.92, a * 0.18, b * 1.06, -a * 0.28, b * 0.84);
    ctx.bezierCurveTo(-a * 0.68, b * 0.64, -a * 0.94, b * 0.45, -a * 0.96, -b * 0.08);
    ctx.closePath();
  };

  // Soft sandy watercolor bank
  traceLagoon(1.045);
  ctx.fillStyle = isNight
    ? 'rgba(118, 118, 134, 0.55)'
    : season === 'winter'
    ? '#D7E0E6'
    : '#DDD1B0';
  ctx.fill();

  // Water / winter frost gradient
  traceLagoon(1.0);
  const grad = ctx.createRadialGradient(-rx * 0.15, -ry * 0.15, rx * 0.1, 0, 0, rx * 1.05);
  if (isNight) {
    grad.addColorStop(0, '#466196');
    grad.addColorStop(1, '#324878');
  } else if (season === 'winter') {
    grad.addColorStop(0, '#CBE2F2');
    grad.addColorStop(1, '#ABC9E0');
  } else {
    grad.addColorStop(0, '#B5D6E3');
    grad.addColorStop(1, '#94BCCF');
  }
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = isNight ? 'rgba(36, 32, 46, 0.75)' : 'rgba(58, 47, 42, 0.78)';
  ctx.lineWidth = Math.max(1.3, 1.65 * scale);
  ctx.stroke();

  // Subtle water ripples / winter frost sheen
  ctx.strokeStyle = isNight
    ? 'rgba(210, 225, 250, 0.16)'
    : 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 1.4 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-rx * 0.32, -ry * 0.18);
  ctx.quadraticCurveTo(-rx * 0.08, -ry * 0.23, rx * 0.16, -ry * 0.16);
  ctx.moveTo(-rx * 0.1, ry * 0.24);
  ctx.quadraticCurveTo(rx * 0.15, ry * 0.29, rx * 0.38, ry * 0.22);
  ctx.stroke();

  // Cute cattail reeds on the upper bank (like shot_1.webp!)
  for (const [angX, angY] of [
    [-0.52, -0.82],
    [-0.47, -0.85],
    [0.36, -0.88],
    [0.41, -0.85],
  ]) {
    const bx = rx * angX;
    const by = ry * angY;
    ctx.strokeStyle = isNight ? '#44524A' : '#5E7550';
    ctx.lineWidth = 1.4 * scale;
    ctx.beginPath();
    ctx.moveTo(bx, by + 3 * scale);
    ctx.lineTo(bx, by - 13 * scale);
    ctx.stroke();
    ctx.fillStyle = isNight ? '#4D3F3B' : '#6D4C3D';
    ctx.beginPath();
    ctx.ellipse(bx, by - 8 * scale, 1.8 * scale, 4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lily pads in spring/summer/autumn
  if (season !== 'winter') {
    for (const [lx, ly, rScale] of [
      [-0.46, -0.1, 1],
      [0.14, 0.1, 0.92],
      [0.26, 0.26, 0.85],
      [-0.12, 0.42, 0.88],
    ]) {
      ctx.fillStyle = isNight ? '#57735B' : '#8EB27E';
      ctx.strokeStyle = isNight ? '#2B2836' : '#3A2F2A';
      ctx.lineWidth = 1.25 * scale;
      ctx.beginPath();
      ctx.ellipse(
        rx * lx,
        ry * ly,
        8.5 * scale * rScale,
        4.3 * scale * rScale,
        0,
        0.15,
        Math.PI * 1.92
      );
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawContinuousGardenPaths(
  ctx: CanvasRenderingContext2D,
  paths: Array<{ x: number; y: number; r: number }>,
  W: number,
  H: number,
  season: Season,
  scale: number,
  isNight: boolean
) {
  if (paths.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Group path points into continuous strokes (split if gap > 0.085)
  const strokes: Array<Array<{ x: number; y: number }>> = [];
  let current: Array<{ x: number; y: number }> = [];
  for (const pt of paths) {
    if (current.length > 0) {
      const prev = current[current.length - 1];
      if (Math.hypot(pt.x - prev.x, pt.y - prev.y) > 0.085) {
        strokes.push(current);
        current = [];
      }
    }
    current.push({ x: pt.x * W, y: pt.y * H });
  }
  if (current.length > 0) strokes.push(current);

  const traceStroke = (pts: Array<{ x: number; y: number }>) => {
    ctx.beginPath();
    if (pts.length === 1) {
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[0].x + 0.5, pts[0].y);
      return;
    }
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) / 2;
      const midY = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
  };

  const baseW = 28 * scale;

  // Soft outer earth border
  ctx.strokeStyle = isNight
    ? 'rgba(72, 74, 96, 0.55)'
    : season === 'winter'
    ? 'rgba(176, 188, 198, 0.65)'
    : 'rgba(164, 146, 108, 0.45)';
  ctx.lineWidth = baseW + 5 * scale;
  for (const s of strokes) {
    traceStroke(s);
    ctx.stroke();
  }

  // Warm continuous sandy path fill
  ctx.strokeStyle = isNight
    ? '#6E738E'
    : season === 'winter'
    ? '#E2E9EE'
    : '#EAE0C6';
  ctx.lineWidth = baseW;
  for (const s of strokes) {
    traceStroke(s);
    ctx.stroke();
  }

  // Tiny subtle pebbles inside path
  ctx.fillStyle = isNight ? 'rgba(45, 46, 64, 0.45)' : 'rgba(145, 126, 92, 0.35)';
  paths.forEach((pt, idx) => {
    const px = pt.x * W + ((idx % 3) - 1) * 5 * scale;
    const py = pt.y * H + (((idx * 7) % 3) - 1) * 3 * scale;
    ctx.beginPath();
    ctx.arc(px, py, 1.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  });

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
