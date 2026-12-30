/* Smart Sprite Loader & Hand-Inked Watercolor Canvas Art Engine
   Zero ctx.filter calls (blazing fast on MacBook M1 & Web!), cached multi-layered seasonal backdrop,
   pond with wooden pier & swimming ducks, continuous sandy & cobblestone paths (zero circles!),
   authentic hollow-ring wool shears, Veterinary Cottage, Garden Beds, Pasture Bell,
   8 Sheep Outfits, 12 Collectible Herbarium Flowers, and Melissa the Black Scottish Fold Cat! */

import { COLLECTIBLE_FLOWERS } from '../data/catalog';
import {
  CatPose,
  CollectibleFlowerId,
  DesktopTool,
  GardenSlot,
  PathPoint,
  Season,
  SheepAccessory,
  SheepColor,
  SheepMishapKind,
  SweaterColor,
} from '../types/farm';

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
    | 'sleep',
  ageYears = 1.5
): { img: HTMLImageElement; syntheticWalkBob: boolean; scaleFactor: number } {
  if (isLamb) {
    // Smooth visible growth from tiny newborn (0.48) up to growing lamb (0.76)!
    const growthT = Math.max(0, Math.min(1, ageYears));
    return {
      img: getSprite(`sheep_lamb_${pose}.webp`),
      syntheticWalkBob: false,
      scaleFactor: 0.48 + growthT * 0.28,
    };
  }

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

  if (woolPercent < 28) {
    return {
      img: getSprite('sheep_sheared_idle.webp'),
      syntheticWalkBob: pose !== 'idle',
      scaleFactor: 0.94,
    };
  }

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
  const seasonToLoad: Season = activeSeason ?? 'winter';
  getSprite(`ground_${seasonToLoad}.webp`);
  for (const l of ['brown', 'white', 'cream', 'lamb']) {
    getSprite(`sheep_${l}_idle.webp`);
  }
  getSprite('heart.webp');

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

/* ── Cached Seamless Storybook Woodland Meadow Backdrop (0.08ms per frame, ZERO horizon cut!) ── */

let cachedBackdropCanvas: HTMLCanvasElement | null = null;
let cachedBackdropKey = '';

function drawWoodlandBorderFir(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  season: Season
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Soft diagonal-hatched oval shadow
  ctx.fillStyle = 'rgba(72, 80, 56, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 14 * s, 4.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#7D5C43';
  ctx.strokeStyle = 'rgba(58, 47, 42, 0.78)';
  ctx.lineWidth = Math.max(1.1, 1.35 * s);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(-2.4 * s, -9 * s, 4.8 * s, 10 * s, 1.5 * s);
  ctx.fill();
  ctx.stroke();

  // 3 scalloped storybook evergreen tiers
  const pineFill =
    season === 'winter'
      ? '#6D8D80'
      : season === 'autumn'
      ? '#66835C'
      : '#6A9165';

  for (let tier = 0; tier < 3; tier++) {
    const ty = -8 * s - tier * 11 * s;
    const tw = (17 - tier * 3.4) * s;
    const th = 16 * s;

    ctx.fillStyle = pineFill;
    ctx.beginPath();
    ctx.moveTo(0, ty - th);
    ctx.quadraticCurveTo(tw * 0.45, ty - th * 0.35, tw, ty);
    ctx.quadraticCurveTo(0, ty + 3 * s, -tw, ty);
    ctx.quadraticCurveTo(-tw * 0.45, ty - th * 0.35, 0, ty - th);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (season === 'winter') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.moveTo(0, ty - th);
      ctx.quadraticCurveTo(tw * 0.25, ty - th * 0.55, tw * 0.55, ty - th * 0.32);
      ctx.quadraticCurveTo(0, ty - th * 0.42, -tw * 0.55, ty - th * 0.32);
      ctx.quadraticCurveTo(-tw * 0.25, ty - th * 0.55, 0, ty - th);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawWoodlandRoundTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  season: Season,
  variant: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = 'rgba(72, 80, 56, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * s, 13 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft watercolor crown
  const crownFill =
    season === 'winter'
      ? variant % 2 === 0
        ? 'rgba(218, 229, 236, 0.82)'
        : 'rgba(202, 218, 224, 0.78)'
      : season === 'autumn'
      ? variant % 2 === 0
        ? '#D99B52'
        : '#C9B05F'
      : season === 'spring'
      ? variant % 2 === 0
        ? '#9EC488'
        : '#AED094'
      : variant % 2 === 0
      ? '#8FB57A'
      : '#A2C289';

  ctx.fillStyle = crownFill;
  ctx.strokeStyle = 'rgba(58, 47, 42, 0.72)';
  ctx.lineWidth = Math.max(1.05, 1.3 * s);
  ctx.beginPath();
  ctx.ellipse(0, -25 * s, 14 * s, 15.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Delicate hand-inked trunk & Y-branches inside crown (exact shot_1.webp style!)
  ctx.strokeStyle = 'rgba(58, 47, 42, 0.82)';
  ctx.lineWidth = Math.max(1.2, 1.5 * s);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 1 * s);
  ctx.lineTo(0, -24 * s);
  ctx.moveTo(0, -18 * s);
  ctx.lineTo(-5.5 * s, -26 * s);
  ctx.moveTo(0, -20 * s);
  ctx.lineTo(5 * s, -28 * s);
  ctx.stroke();

  ctx.restore();
}

export function drawStylizedMeadowBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  season: Season,
  unitScale: number
) {
  const groundImg = getGroundSprite(season, false);
  const imgReady = isReady(groundImg);
  const cacheKey = `v5_${Math.round(W)}x${Math.round(H)}_${season}_${imgReady ? 1 : 0}`;

  if (!cachedBackdropCanvas || cachedBackdropKey !== cacheKey) {
    if (!cachedBackdropCanvas) {
      cachedBackdropCanvas = document.createElement('canvas');
    }
    cachedBackdropCanvas.width = Math.max(1, Math.round(W));
    cachedBackdropCanvas.height = Math.max(1, Math.round(H));
    cachedBackdropKey = cacheKey;

    const bctx = cachedBackdropCanvas.getContext('2d');
    if (bctx) {
      // 1. Seamless full-screen watercolor pasture texture (no artificial horizon cut!)
      if (imgReady) {
        const k = Math.max(W / groundImg.naturalWidth, H / groundImg.naturalHeight);
        const dw = groundImg.naturalWidth * k;
        const dh = groundImg.naturalHeight * k;
        bctx.drawImage(groundImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      } else {
        bctx.fillStyle =
          season === 'winter'
            ? '#F0F3EE'
            : season === 'autumn'
            ? '#DFCA96'
            : season === 'spring'
            ? '#CFDFA8'
            : '#D5DAAA';
        bctx.fillRect(0, 0, W, H);
      }

      // 2. Soft diagonal sunlit gouache paper warmth (turns grey winter into warm creamy snow!)
      const sunWash = bctx.createRadialGradient(
        W * 0.48,
        H * 0.56,
        W * 0.05,
        W * 0.5,
        H * 0.52,
        W * 0.72
      );
      if (season === 'winter') {
        sunWash.addColorStop(0, 'rgba(255, 253, 246, 0.52)');
        sunWash.addColorStop(0.6, 'rgba(240, 246, 250, 0.36)');
        sunWash.addColorStop(1, 'rgba(222, 233, 240, 0.42)');
      } else if (season === 'spring') {
        sunWash.addColorStop(0, 'rgba(244, 250, 216, 0.28)');
        sunWash.addColorStop(1, 'rgba(182, 208, 144, 0.18)');
      } else if (season === 'summer') {
        sunWash.addColorStop(0, 'rgba(250, 246, 210, 0.24)');
        sunWash.addColorStop(1, 'rgba(188, 204, 140, 0.16)');
      } else {
        sunWash.addColorStop(0, 'rgba(252, 236, 196, 0.26)');
        sunWash.addColorStop(1, 'rgba(206, 174, 116, 0.18)');
      }
      bctx.fillStyle = sunWash;
      bctx.fillRect(0, 0, W, H);

      // 3. Soft organic watercolor meadow clearings (subtle tonal variety on the grass)
      const patchColor =
        season === 'winter'
          ? 'rgba(255, 255, 255, 0.35)'
          : season === 'autumn'
          ? 'rgba(235, 212, 148, 0.22)'
          : 'rgba(218, 234, 172, 0.24)';
      bctx.fillStyle = patchColor;
      for (const [cx, cy, rx, ry, rot] of [
        [0.3, 0.68, 0.17, 0.12, -0.12],
        [0.54, 0.52, 0.15, 0.09, 0.18],
        [0.65, 0.65, 0.18, 0.14, -0.06],
      ]) {
        bctx.save();
        bctx.translate(W * cx, H * cy);
        bctx.rotate(rot);
        bctx.beginPath();
        bctx.ellipse(0, 0, W * rx, H * ry, 0, 0, Math.PI * 2);
        bctx.fill();
        bctx.restore();
      }

      // 4. Storybook Top-Edge Woodland Treeline (1:1 lush border like official WoollyDesk shot_1.webp!)
      const woodlandTrees: Array<{ x: number; y: number; kind: 'fir' | 'round'; s: number }> = [
        { x: 0.025, y: 0.11, kind: 'round', s: 1.38 },
        { x: 0.058, y: 0.08, kind: 'round', s: 1.25 },
        { x: 0.088, y: 0.135, kind: 'round', s: 1.42 },
        { x: 0.128, y: 0.15, kind: 'fir', s: 1.55 },
        { x: 0.172, y: 0.075, kind: 'fir', s: 1.28 },
        { x: 0.215, y: 0.115, kind: 'round', s: 1.35 },
        { x: 0.258, y: 0.068, kind: 'fir', s: 1.32 },
        { x: 0.305, y: 0.105, kind: 'round', s: 1.46 },
        { x: 0.348, y: 0.072, kind: 'fir', s: 1.26 },
        { x: 0.395, y: 0.11, kind: 'round', s: 1.36 },
        { x: 0.442, y: 0.065, kind: 'fir', s: 1.34 },
        { x: 0.49, y: 0.105, kind: 'round', s: 1.44 },
        { x: 0.54, y: 0.075, kind: 'fir', s: 1.3 },
        { x: 0.585, y: 0.12, kind: 'round', s: 1.48 },
        { x: 0.625, y: 0.085, kind: 'round', s: 1.32 },
        { x: 0.668, y: 0.135, kind: 'round', s: 1.45 },
        { x: 0.715, y: 0.078, kind: 'fir', s: 1.28 },
        { x: 0.768, y: 0.115, kind: 'fir', s: 1.42 },
        { x: 0.815, y: 0.082, kind: 'round', s: 1.34 },
        { x: 0.865, y: 0.12, kind: 'round', s: 1.4 },
        { x: 0.92, y: 0.085, kind: 'fir', s: 1.3 },
        { x: 0.062, y: 0.31, kind: 'round', s: 1.32 },
        { x: 0.058, y: 0.54, kind: 'fir', s: 1.36 },
      ];
      woodlandTrees
        .sort((a, b) => a.y - b.y)
        .forEach((tr, idx) => {
          if (tr.kind === 'fir') {
            drawWoodlandBorderFir(bctx, W * tr.x, H * tr.y, tr.s * unitScale, season);
          } else {
            drawWoodlandRoundTree(bctx, W * tr.x, H * tr.y, tr.s * unitScale, season, idx);
          }
        });

      // 5. Tiny delicate wildflower & clover specks across the pasture (spring/summer/autumn)
      if (season !== 'winter') {
        const dotCols =
          season === 'autumn'
            ? ['#D88A4B', '#E5B85B', '#C96A50']
            : ['#FFFDF7', '#F6D365', '#F4A6B8'];
        for (let i = 0; i < 28; i++) {
          const dx = W * (0.17 + ((i * 37) % 65) / 100);
          const dy = H * (0.24 + ((i * 53) % 66) / 100);
          bctx.fillStyle = dotCols[i % dotCols.length];
          bctx.beginPath();
          bctx.arc(dx, dy, 1.9 * unitScale, 0, Math.PI * 2);
          bctx.fill();
        }
      }
    }
  }

  ctx.drawImage(cachedBackdropCanvas, 0, 0, W, H);
}

export function drawAfterRainRainbow(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  alpha: number,
  unitScale: number
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = Math.min(0.55, alpha * 0.55);
  const cx = W * 0.65;
  const cy = H * 0.58;
  const baseR = Math.min(W, H) * 0.44;
  const bands = ['#F28B82', '#F7B267', '#F6DF7E', '#8ED081', '#82B7E8', '#B392E0'];
  ctx.lineCap = 'round';
  bands.forEach((col, idx) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = 6.5 * unitScale;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR - idx * 6 * unitScale, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  });
  ctx.restore();
}

/* ── Hand-Inked Watercolor Farm Objects ── */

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

  ctx.fillStyle = 'rgba(70, 74, 52, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4 * scale, w * 0.56, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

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

  ctx.fillStyle = isNight ? '#907055' : '#B88D64';
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, -h * 0.72);
  ctx.lineTo(w * 0.5, -h * 0.72);
  ctx.lineTo(w * 0.43, -3 * scale);
  ctx.lineTo(-w * 0.43, -3 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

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

  ctx.fillStyle = 'rgba(70, 74, 52, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4 * scale, w * 0.54, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.5, 1.8 * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (hayUnits > 0.5) {
    const k = Math.min(1, hayUnits / 15);
    ctx.fillStyle = isNight ? '#BFA258' : '#E6C365';
    ctx.beginPath();
    ctx.ellipse(0, -h * (0.42 + 0.14 * k), w * (0.32 + 0.14 * k), h * (0.2 + 0.18 * k), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = isNight ? '#87674C' : '#AD835B';
  ctx.beginPath();
  ctx.roundRect(-w * 0.46, -15 * scale, w * 0.92, 11 * scale, 3 * scale);
  ctx.fill();
  ctx.stroke();

  for (let i = -3; i <= 3; i++) {
    const bx = i * 7.5 * scale;
    ctx.beginPath();
    ctx.moveTo(bx * 0.82, -14 * scale);
    ctx.lineTo(bx * 1.08, -h * 0.78);
    ctx.stroke();
  }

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

export function drawFarmBell(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  swingAngle: number,
  isNight: boolean
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Shadow
  ctx.fillStyle = 'rgba(70, 74, 52, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 3 * scale, 16 * scale, 5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.4, 1.75 * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Wooden post & top arm
  ctx.fillStyle = isNight ? '#7E624B' : '#A47D58';
  ctx.beginPath();
  ctx.roundRect(-3.5 * scale, -52 * scale, 7 * scale, 54 * scale, 2.5 * scale);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-5 * scale, -54 * scale, 26 * scale, 6 * scale, 2.5 * scale);
  ctx.fill();
  ctx.stroke();

  // Little shingled cap
  ctx.fillStyle = isNight ? '#5C7362' : '#7B997C';
  ctx.beginPath();
  ctx.moveTo(-8 * scale, -54 * scale);
  ctx.lineTo(8 * scale, -62 * scale);
  ctx.lineTo(24 * scale, -54 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Swinging brass bell
  ctx.save();
  ctx.translate(14 * scale, -48 * scale);
  ctx.rotate(swingAngle);

  ctx.fillStyle = isNight ? '#D9B65B' : '#F6CF6A';
  ctx.beginPath();
  ctx.moveTo(-2 * scale, 0);
  ctx.quadraticCurveTo(-7 * scale, 4 * scale, -9 * scale, 14 * scale);
  ctx.lineTo(9 * scale, 14 * scale);
  ctx.quadraticCurveTo(7 * scale, 4 * scale, 2 * scale, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Clapper
  ctx.fillStyle = '#B8872E';
  ctx.beginPath();
  ctx.arc(0, 15.5 * scale, 2.5 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function drawVetClinic(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  season: Season,
  isNight: boolean,
  nowMs: number,
  patientName?: string | null
) {
  ctx.save();
  ctx.translate(cx, cy);
  const w = 114 * scale;
  const h = 86 * scale;
  const activeCare = Boolean(patientName);

  // Cozy golden lantern & window glow at night or during active vet checkup!
  if (isNight || activeCare) {
    const grad = ctx.createRadialGradient(0, -h * 0.36, 4, 0, -h * 0.36, w * 1.15);
    grad.addColorStop(
      0,
      activeCare ? 'rgba(255, 220, 128, 0.56)' : 'rgba(255, 224, 142, 0.48)'
    );
    grad.addColorStop(1, 'rgba(255, 224, 142, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -h * 0.36, w * 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft hatched ground shadow
  ctx.fillStyle = 'rgba(65, 72, 50, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4 * scale, w * 0.56, 10 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.4, 1.8 * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Side Stone/Brick Chimney with drifting warm smoke puffs (no roof cross!)
  ctx.fillStyle = isNight ? '#9E6659' : '#C9806E';
  ctx.beginPath();
  ctx.roundRect(-w * 0.33, -h * 0.96, 13 * scale, 24 * scale, 2.5 * scale);
  ctx.fill();
  ctx.stroke();

  const smokePhase = (nowMs / 1800) % 1;
  ctx.fillStyle = `rgba(245, 240, 232, ${(0.55 * (1 - smokePhase)).toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(
    -w * 0.27 + smokePhase * 8 * scale,
    -h * 1.02 - smokePhase * 16 * scale,
    (3.5 + smokePhase * 4) * scale,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Storybook Cream Plaster & Oak Half-Timber Walls
  ctx.fillStyle = isNight ? '#DED8CC' : '#FCF6E8';
  ctx.beginPath();
  ctx.roundRect(-w * 0.44, -h * 0.58, w * 0.88, h * 0.58, 5 * scale);
  ctx.fill();
  ctx.stroke();

  // Vertical & horizontal oak timber framing beams
  ctx.fillStyle = isNight ? '#7B5E47' : '#A67F5E';
  ctx.fillRect(-w * 0.43, -h * 0.56, 4 * scale, h * 0.55);
  ctx.fillRect(w * 0.43 - 4 * scale, -h * 0.56, 4 * scale, h * 0.55);

  // Curved Storybook Sage-Green Shingled Cottage Roof
  ctx.fillStyle = isNight ? '#577E6D' : '#77A689';
  ctx.beginPath();
  ctx.moveTo(-w * 0.52, -h * 0.53);
  ctx.quadraticCurveTo(-w * 0.26, -h * 0.88, 0, -h * 0.97);
  ctx.quadraticCurveTo(w * 0.26, -h * 0.88, w * 0.52, -h * 0.53);
  ctx.quadraticCurveTo(0, -h * 0.49, -w * 0.52, -h * 0.53);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hand-inked scalloped shingle rows on roof
  ctx.strokeStyle = 'rgba(58, 47, 42, 0.38)';
  ctx.lineWidth = 1.2 * scale;
  for (const ry of [0.64, 0.76]) {
    const rw = w * (0.38 - (ry - 0.64) * 1.1);
    ctx.beginPath();
    for (let sx = -rw; sx < rw - 4 * scale; sx += 11 * scale) {
      ctx.arc(sx + 5.5 * scale, -h * ry, 5.5 * scale, 0.15, Math.PI - 0.15);
    }
    ctx.stroke();
  }

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.4, 1.8 * scale);

  // Winter snowy eave cap
  if (season === 'winter') {
    ctx.fillStyle = isNight ? '#DCE7F2' : '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-w * 0.52, -h * 0.53);
    ctx.quadraticCurveTo(0, -h * 0.58, w * 0.52, -h * 0.53);
    ctx.quadraticCurveTo(0, -h * 0.47, -w * 0.52, -h * 0.53);
    ctx.fill();
    ctx.stroke();
  }

  // Round Attic Dormer Window with Warm Heart Emblem
  const ay = -h * 0.72;
  ctx.fillStyle = isNight ? '#FFE394' : '#FBF2DC';
  ctx.beginPath();
  ctx.arc(0, ay, 9.5 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cozy Rose Heart inside dormer emblem
  ctx.fillStyle = '#E26672';
  ctx.beginPath();
  ctx.moveTo(0, ay + 4.5 * scale);
  ctx.bezierCurveTo(-6.5 * scale, ay + 0.5 * scale, -5 * scale, ay - 5.5 * scale, 0, ay - 2 * scale);
  ctx.bezierCurveTo(5 * scale, ay - 5.5 * scale, 6.5 * scale, ay + 0.5 * scale, 0, ay + 4.5 * scale);
  ctx.fill();

  // Swinging Wooden Apothecary Signboard on Right Bracket!
  const brX = w * 0.44;
  const brY = -h * 0.44;
  ctx.beginPath();
  ctx.moveTo(brX, brY);
  ctx.lineTo(brX + 16 * scale, brY);
  ctx.stroke();

  const swing = activeCare
    ? Math.sin(nowMs / 240) * 0.22
    : Math.sin(nowMs / 1200) * 0.08;
  ctx.save();
  ctx.translate(brX + 10 * scale, brY);
  ctx.rotate(swing);
  ctx.fillStyle = '#FBF5E6';
  ctx.beginPath();
  ctx.roundRect(-7 * scale, 3 * scale, 14 * scale, 13 * scale, 3 * scale);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6B9E78';
  ctx.beginPath();
  ctx.arc(0, 9.5 * scale, 3.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Stone Porch Step & Arched Dutch Wooden Door
  ctx.fillStyle = '#D7CFC0';
  ctx.beginPath();
  ctx.roundRect(-14 * scale, -3 * scale, 28 * scale, 5 * scale, 2 * scale);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isNight ? '#96684D' : '#BC8362';
  ctx.beginPath();
  ctx.roundRect(-10 * scale, -31 * scale, 20 * scale, 29 * scale, [10 * scale, 10 * scale, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Door split line & brass knob
  ctx.beginPath();
  ctx.moveTo(-10 * scale, -16 * scale);
  ctx.lineTo(10 * scale, -16 * scale);
  ctx.stroke();
  ctx.fillStyle = '#F6CF6A';
  ctx.beginPath();
  ctx.arc(6 * scale, -13 * scale, 1.6 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Arched Cottage Windows with Sage Shutters & Herb Planters
  for (const wx of [-w * 0.27, w * 0.27]) {
    ctx.fillStyle = isNight ? '#FFE596' : '#DCEEF6';
    ctx.beginPath();
    ctx.roundRect(wx - 8.5 * scale, -36 * scale, 17 * scale, 16 * scale, [6 * scale, 6 * scale, 2 * scale, 2 * scale]);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(wx, -36 * scale);
    ctx.lineTo(wx, -20 * scale);
    ctx.moveTo(wx - 8.5 * scale, -28 * scale);
    ctx.lineTo(wx + 8.5 * scale, -28 * scale);
    ctx.stroke();

    // Terracotta flower box with medicinal herbs & pink blossoms
    ctx.fillStyle = '#C47B5A';
    ctx.beginPath();
    ctx.roundRect(wx - 10 * scale, -20 * scale, 20 * scale, 5 * scale, 2 * scale);
    ctx.fill();
    ctx.stroke();

    for (const [hx, col] of [
      [-5.5, '#6C9E61'],
      [0, '#F39CB2'],
      [5.5, '#6C9E61'],
    ] as Array<[number, string]>) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(wx + hx * scale, -21.8 * scale, 2.8 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Active Vet Checkup Indicator Pill + Floating Heart-Cross Pulse!
  if (activeCare && patientName) {
    const bob = Math.sin(nowMs / 220) * 2.5 * scale;
    const py = -h * 1.14 + bob;
    ctx.font = `800 ${Math.round(11.5 * scale)}px Nunito, sans-serif`;
    const label = `✚ ${patientName}…`;
    const tw = ctx.measureText(label).width;
    const pw = tw + 18 * scale;
    const ph = 20 * scale;
    ctx.fillStyle = '#FFF7EA';
    ctx.strokeStyle = '#C84F5A';
    ctx.lineWidth = 1.8 * scale;
    ctx.beginPath();
    ctx.roundRect(-pw / 2, py - ph / 2, pw, ph, 999);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#A33440';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, py + 0.5 * scale);
  }

  ctx.restore();
}

function getSheepWoolHex(color: SheepColor): string {
  switch (color) {
    case 'brown':
      return '#8B654B';
    case 'black':
      return '#3F3A3C';
    case 'grey':
      return '#A8A6A4';
    case 'cream':
      return '#F5EAD0';
    default:
      return '#FCF9F2';
  }
}

function drawPeekingSleepingSheepHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: SheepColor,
  nowMs: number
) {
  const breath = Math.sin(nowMs / 650) * 0.8 * scale;
  ctx.save();
  ctx.translate(x, y + breath);
  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.1, 1.4 * scale);

  // Fluffy wool ruff peeking out
  ctx.fillStyle = getSheepWoolHex(color);
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, 12 * scale, 8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Dark cozy sheep face
  ctx.fillStyle = '#3D3532';
  ctx.beginPath();
  ctx.ellipse(0, -1 * scale, 6.8 * scale, 5.8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cute drooping ears
  ctx.beginPath();
  ctx.ellipse(-7.5 * scale, -1.5 * scale, 3 * scale, 1.8 * scale, -0.35, 0, Math.PI * 2);
  ctx.ellipse(7.5 * scale, -1.5 * scale, 3 * scale, 1.8 * scale, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Fluffy wool tuft on top of head
  ctx.fillStyle = getSheepWoolHex(color);
  ctx.beginPath();
  ctx.arc(-2 * scale, -6 * scale, 3.2 * scale, 0, Math.PI * 2);
  ctx.arc(2 * scale, -6.2 * scale, 3.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Peaceful closed curved eyelids
  ctx.strokeStyle = '#F7EFE4';
  ctx.lineWidth = 1.15 * scale;
  ctx.beginPath();
  ctx.arc(-2.6 * scale, -0.8 * scale, 1.7 * scale, 0.15, Math.PI - 0.15);
  ctx.moveTo(1 * scale, -0.8 * scale);
  ctx.arc(2.6 * scale, -0.8 * scale, 1.7 * scale, 0.15, Math.PI - 0.15);
  ctx.stroke();

  ctx.restore();
}

export function drawCatHouseCozy(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  season: Season,
  isNight: boolean,
  nowMs: number,
  occupiedByCat = false
) {
  ctx.save();
  ctx.translate(cx, cy);
  const w = 68 * scale;
  const h = 58 * scale;

  if (isNight || occupiedByCat) {
    const grad = ctx.createRadialGradient(0, -h * 0.32, 2, 0, -h * 0.32, w * 0.95);
    grad.addColorStop(0, 'rgba(255, 214, 138, 0.42)');
    grad.addColorStop(1, 'rgba(255, 214, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -h * 0.32, w * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(65, 72, 50, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 3 * scale, w * 0.54, 7.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.3, 1.65 * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Warm cedar cabin walls
  ctx.fillStyle = isNight ? '#B89B7D' : '#E5C6A0';
  ctx.beginPath();
  ctx.roundRect(-w * 0.38, -h * 0.58, w * 0.76, h * 0.58, 4 * scale);
  ctx.fill();
  ctx.stroke();

  // Arched cozy cat doorway
  ctx.fillStyle = occupiedByCat ? '#4A312C' : '#352623';
  ctx.beginPath();
  ctx.roundRect(-13 * scale, -27 * scale, 26 * scale, 26 * scale, [13 * scale, 13 * scale, 2 * scale, 2 * scale]);
  ctx.fill();
  ctx.stroke();

  // Plush berry-velvet cat cushion inside doorway
  ctx.fillStyle = '#D46B82';
  ctx.beginPath();
  ctx.ellipse(0, -4 * scale, 13.5 * scale, 4.8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Unique Occupancy Animation: Melissa curled up inside on the berry cushion!
  if (occupiedByCat) {
    const breath = Math.sin(nowMs / 620) * 0.7 * scale;
    const blink = (nowMs % 3800) / 3800 > 0.88;
    ctx.save();
    ctx.translate(0, -8 * scale + breath);
    ctx.fillStyle = '#1E1B1E';
    ctx.beginPath();
    ctx.ellipse(0, -1 * scale, 9.5 * scale, 7.8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Folded ears
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 4 * scale, -7.5 * scale);
      ctx.quadraticCurveTo(s * 10 * scale, -8 * scale, s * 9.5 * scale, -3.5 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Blinking golden eyes
    for (const ex of [-3.4 * scale, 3.4 * scale]) {
      if (blink) {
        ctx.strokeStyle = '#E5E25B';
        ctx.lineWidth = 1.3 * scale;
        ctx.beginPath();
        ctx.moveTo(ex - 2 * scale, -1 * scale);
        ctx.lineTo(ex + 2 * scale, -1 * scale);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#E5E25B';
        ctx.beginPath();
        ctx.arc(ex, -1 * scale, 2.2 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0D0C0E';
        ctx.beginPath();
        ctx.arc(ex, -1 * scale, 1.1 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Swaying black tail tip curled onto porch!
    const tailWag = Math.sin(nowMs / 340) * 3 * scale;
    ctx.strokeStyle = '#1E1B1E';
    ctx.lineWidth = 4.2 * scale;
    ctx.beginPath();
    ctx.moveTo(8 * scale, 4 * scale);
    ctx.quadraticCurveTo(16 * scale, 7 * scale, 14 * scale + tailWag, 9 * scale);
    ctx.stroke();
    ctx.restore();
  }

  // Steep Berry-Rose Storybook Roof
  ctx.fillStyle = isNight ? '#8D515E' : '#BE6E7E';
  ctx.beginPath();
  ctx.moveTo(-w * 0.49, -h * 0.52);
  ctx.quadraticCurveTo(-w * 0.2, -h * 0.86, 0, -h * 0.98);
  ctx.quadraticCurveTo(w * 0.2, -h * 0.86, w * 0.49, -h * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (season === 'winter') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-w * 0.49, -h * 0.52);
    ctx.quadraticCurveTo(0, -h * 0.58, w * 0.49, -h * 0.52);
    ctx.quadraticCurveTo(0, -h * 0.46, -w * 0.49, -h * 0.52);
    ctx.fill();
    ctx.stroke();
  }

  // Cute Paw-Print Medallion on Gable
  ctx.fillStyle = '#FFF5E4';
  ctx.beginPath();
  ctx.arc(0, -h * 0.7, 6.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#8C5E47';
  ctx.beginPath();
  ctx.arc(0, -h * 0.685, 2.1 * scale, 0, Math.PI * 2);
  ctx.arc(-2.2 * scale, -h * 0.725, 1.1 * scale, 0, Math.PI * 2);
  ctx.arc(0, -h * 0.738, 1.1 * scale, 0, Math.PI * 2);
  ctx.arc(2.2 * scale, -h * 0.725, 1.1 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Swaying Dangling Feather Toy hanging from right eave!
  const toySwing = Math.sin(nowMs / (occupiedByCat ? 210 : 900)) * (occupiedByCat ? 4.5 : 1.8) * scale;
  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = 1.1 * scale;
  ctx.beginPath();
  ctx.moveTo(w * 0.36, -h * 0.52);
  ctx.lineTo(w * 0.36 + toySwing, -h * 0.28);
  ctx.stroke();
  ctx.fillStyle = '#75B4DC';
  ctx.beginPath();
  ctx.ellipse(w * 0.36 + toySwing, -h * 0.24, 3.2 * scale, 5.5 * scale, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (occupiedByCat) {
    const floatY = ((nowMs / 1600) % 1) * 14 * scale;
    ctx.fillStyle = '#D65B66';
    ctx.font = `700 ${Math.round(11 * scale)}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('мур~ ♥', 0, -h * 1.04 - floatY);
  }

  ctx.restore();
}

export function drawCatTreeTower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  _season: Season,
  isNight: boolean,
  nowMs: number,
  occupiedByCat = false
) {
  ctx.save();
  ctx.translate(cx, cy);
  const w = 64 * scale;
  const h = 76 * scale;

  ctx.fillStyle = 'rgba(65, 72, 50, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 3 * scale, w * 0.48, 7 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.3, 1.6 * scale);
  ctx.lineJoin = 'round';

  // Plush round wooden base platform
  ctx.fillStyle = isNight ? '#A88E72' : '#D9BC98';
  ctx.beginPath();
  ctx.ellipse(0, -3 * scale, w * 0.42, 7.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Left & Right Sisal Scratching Posts
  ctx.fillStyle = isNight ? '#B8A07A' : '#E3CA9E';
  ctx.beginPath();
  ctx.roundRect(-14 * scale, -h * 0.56, 7.5 * scale, h * 0.53, 2.5 * scale);
  ctx.roundRect(5 * scale, -h * 0.84, 7.5 * scale, h * 0.81, 2.5 * scale);
  ctx.fill();
  ctx.stroke();

  // Rope texture lines on sisal posts
  ctx.strokeStyle = 'rgba(92, 68, 44, 0.45)';
  ctx.lineWidth = 1.1 * scale;
  for (let ry = -10 * scale; ry > -h * 0.8; ry -= 6 * scale) {
    if (ry > -h * 0.54) {
      ctx.beginPath();
      ctx.moveTo(-14 * scale, ry);
      ctx.lineTo(-6.5 * scale, ry - 2 * scale);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(5 * scale, ry);
    ctx.lineTo(12.5 * scale, ry - 2 * scale);
    ctx.stroke();
  }

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.3, 1.6 * scale);

  // Middle Sage-Velvet Crescent Hammock Perch
  ctx.fillStyle = isNight ? '#6E8E76' : '#8EB394';
  ctx.beginPath();
  ctx.moveTo(-24 * scale, -h * 0.54);
  ctx.quadraticCurveTo(-10 * scale, -h * 0.38, 4 * scale, -h * 0.54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top Royal Plush Lookout Nest
  ctx.fillStyle = isNight ? '#DFD4C2' : '#FCF4E4';
  ctx.beginPath();
  ctx.roundRect(-8 * scale, -h * 0.92, 34 * scale, 11 * scale, 5.5 * scale);
  ctx.fill();
  ctx.stroke();

  // Dangling Pink Yarn Ball (swings wildly when Melissa bats it!)
  const yarnSwing = Math.sin(nowMs / (occupiedByCat ? 165 : 950)) * (occupiedByCat ? 7 : 1.8) * scale;
  ctx.beginPath();
  ctx.moveTo(21 * scale, -h * 0.81);
  ctx.lineTo(21 * scale + yarnSwing, -h * 0.55);
  ctx.stroke();
  ctx.fillStyle = '#EB849B';
  ctx.beginPath();
  ctx.arc(21 * scale + yarnSwing, -h * 0.52, 4.4 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Unique Occupancy Animation: Melissa perched atop the tower batting the yarn ball!
  if (occupiedByCat) {
    ctx.save();
    ctx.translate(9 * scale, -h * 0.92);
    ctx.fillStyle = '#1E1B1E';
    // Body lounging on top cushion
    ctx.beginPath();
    ctx.ellipse(-2 * scale, -4 * scale, 12 * scale, 7.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Head
    ctx.beginPath();
    ctx.ellipse(6 * scale, -9 * scale, 8.8 * scale, 7.6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Folded ears
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(6 * scale + s * 4 * scale, -15.5 * scale);
      ctx.quadraticCurveTo(6 * scale + s * 9.5 * scale, -16 * scale, 6 * scale + s * 9 * scale, -12 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Golden eyes tracking the yarn ball!
    for (const ex of [3 * scale, 9 * scale]) {
      ctx.fillStyle = '#E5E25B';
      ctx.beginPath();
      ctx.arc(ex, -9 * scale, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0B0A0C';
      ctx.beginPath();
      ctx.arc(ex + 0.5 * scale, -8.5 * scale, 1.15 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    // Little black paw batting downward toward the swinging yarn!
    const pawReach = Math.sin(nowMs / 165) * 3 * scale;
    ctx.fillStyle = '#1E1B1E';
    ctx.beginPath();
    ctx.roundRect(9 * scale + pawReach * 0.5, -1 * scale, 4.2 * scale, 8 * scale, 2 * scale);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function drawSheepHouseStraw(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  season: Season,
  isNight: boolean,
  nowMs: number,
  occupantColor: SheepColor | null = null
) {
  ctx.save();
  ctx.translate(cx, cy);
  const w = 98 * scale;
  const h = 72 * scale;
  const occupied = occupantColor !== null;

  if (isNight || occupied) {
    const grad = ctx.createRadialGradient(0, -h * 0.36, 4, 0, -h * 0.36, w * 1.05);
    grad.addColorStop(0, 'rgba(255, 222, 138, 0.48)');
    grad.addColorStop(1, 'rgba(255, 222, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -h * 0.36, w * 1.05, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(65, 72, 50, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4 * scale, w * 0.54, 9 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.35, 1.75 * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Cozy Timber Back & Side Walls
  ctx.fillStyle = isNight ? '#8A6A4E' : '#B98E67';
  ctx.beginPath();
  ctx.roundRect(-w * 0.42, -h * 0.56, w * 0.84, h * 0.56, 4 * scale);
  ctx.fill();
  ctx.stroke();

  // Wide Open Shelter Alcove
  ctx.fillStyle = occupied ? '#4B3726' : '#3A2B1F';
  ctx.beginPath();
  ctx.roundRect(-w * 0.29, -h * 0.44, w * 0.58, h * 0.43, [12 * scale, 12 * scale, 2 * scale, 2 * scale]);
  ctx.fill();
  ctx.stroke();

  // Fragrant Golden Straw Bedding Mound inside alcove
  ctx.fillStyle = isNight ? '#C8A756' : '#EAC86E';
  ctx.beginPath();
  ctx.ellipse(0, -3 * scale, w * 0.28, 6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Unique Occupancy Animation: Snuggled sleeping sheep peeking from the golden straw!
  if (occupantColor) {
    drawPeekingSleepingSheepHead(ctx, 0, -11 * scale, scale * 1.05, occupantColor, nowMs);
  }

  // Lush Scalloped Golden Thatch Roof
  ctx.fillStyle = isNight ? '#B59656' : '#DFBE72';
  ctx.beginPath();
  ctx.moveTo(-w * 0.52, -h * 0.48);
  ctx.quadraticCurveTo(-w * 0.24, -h * 0.88, 0, -h * 0.96);
  ctx.quadraticCurveTo(w * 0.24, -h * 0.88, w * 0.52, -h * 0.48);
  ctx.quadraticCurveTo(0, -h * 0.42, -w * 0.52, -h * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (season === 'winter') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.49);
    ctx.quadraticCurveTo(0, -h * 0.56, w * 0.5, -h * 0.49);
    ctx.quadraticCurveTo(0, -h * 0.43, -w * 0.5, -h * 0.49);
    ctx.fill();
    ctx.stroke();
  }

  // Little Hanging Brass Lantern under ridge
  const lanternSwing = Math.sin(nowMs / 1050) * 1.2 * scale;
  ctx.fillStyle = isNight || occupied ? '#FFE588' : '#F6CF6A';
  ctx.beginPath();
  ctx.arc(lanternSwing, -h * 0.52, 4.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (occupied) {
    const zFloat = ((nowMs / 1500) % 1) * 14 * scale;
    ctx.fillStyle = '#3A2F2A';
    ctx.font = `800 ${Math.round(11.5 * scale)}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('z z', w * 0.16, -h * 0.98 - zFloat);
  }

  ctx.restore();
}

export function drawSheepHouseAlpine(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  season: Season,
  isNight: boolean,
  nowMs: number,
  occupantColor: SheepColor | null = null
) {
  ctx.save();
  ctx.translate(cx, cy);
  const w = 108 * scale;
  const h = 82 * scale;
  const occupied = occupantColor !== null;

  if (isNight || occupied) {
    const grad = ctx.createRadialGradient(0, -h * 0.36, 4, 0, -h * 0.36, w * 1.1);
    grad.addColorStop(0, 'rgba(255, 220, 136, 0.48)');
    grad.addColorStop(1, 'rgba(255, 220, 136, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -h * 0.36, w * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(65, 72, 50, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4 * scale, w * 0.55, 9.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.4, 1.8 * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Stone Chimney (puffs cozy smoke rings when occupied!)
  ctx.fillStyle = isNight ? '#8B8782' : '#B5AFA6';
  ctx.beginPath();
  ctx.roundRect(w * 0.22, -h * 0.96, 12 * scale, 22 * scale, 2.5 * scale);
  ctx.fill();
  ctx.stroke();

  if (occupied || isNight) {
    for (let k = 0; k < 2; k++) {
      const ph = ((nowMs / 1500 + k * 0.5) % 1);
      ctx.strokeStyle = `rgba(248, 244, 236, ${(0.7 * (1 - ph)).toFixed(2)})`;
      ctx.lineWidth = 1.8 * scale;
      ctx.beginPath();
      ctx.arc(
        w * 0.28 + ph * 9 * scale,
        -h * 1.02 - ph * 18 * scale,
        (3 + ph * 5) * scale,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
    ctx.strokeStyle = '#3A2F2A';
    ctx.lineWidth = Math.max(1.4, 1.8 * scale);
  }

  // Carved Honey-Pine Chalet Walls
  ctx.fillStyle = isNight ? '#B89572' : '#E7C49B';
  ctx.beginPath();
  ctx.roundRect(-w * 0.43, -h * 0.58, w * 0.86, h * 0.58, 5 * scale);
  ctx.fill();
  ctx.stroke();

  // Wide Arched Chalet Barn Doorway
  ctx.fillStyle = occupied ? '#4F3528' : '#7D543D';
  ctx.beginPath();
  ctx.roundRect(-14 * scale, -32 * scale, 28 * scale, 31 * scale, [14 * scale, 14 * scale, 1, 1]);
  ctx.fill();
  ctx.stroke();

  if (occupantColor) {
    drawPeekingSleepingSheepHead(ctx, 0, -9 * scale, scale * 1.06, occupantColor, nowMs);
  }

  // Warm Chalet Windows with Flower Boxes
  for (const wx of [-w * 0.28, w * 0.28]) {
    ctx.fillStyle = isNight || occupied ? '#FFE594' : '#DCEEF6';
    ctx.beginPath();
    ctx.roundRect(wx - 7.5 * scale, -34 * scale, 15 * scale, 14 * scale, 3 * scale);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C9635B';
    ctx.beginPath();
    ctx.arc(wx - 3.5 * scale, -19 * scale, 2.6 * scale, 0, Math.PI * 2);
    ctx.arc(wx + 3.5 * scale, -19 * scale, 2.6 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep Barn-Red & Timber Alpine Overhang Roof
  ctx.fillStyle = isNight ? '#8E4940' : '#BC6250';
  ctx.beginPath();
  ctx.moveTo(-w * 0.53, -h * 0.52);
  ctx.lineTo(0, -h * 0.98);
  ctx.lineTo(w * 0.53, -h * 0.52);
  ctx.lineTo(w * 0.45, -h * 0.48);
  ctx.lineTo(0, -h * 0.87);
  ctx.lineTo(-w * 0.45, -h * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (season === 'winter') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-w * 0.53, -h * 0.52);
    ctx.lineTo(0, -h * 0.98);
    ctx.lineTo(w * 0.53, -h * 0.52);
    ctx.lineTo(0, -h * 0.91);
    ctx.closePath();
    ctx.fill();
  }

  // Carved Cream Heart Emblem under Alpine Gable
  ctx.fillStyle = '#FFF7EA';
  ctx.beginPath();
  ctx.arc(0, -h * 0.71, 6.5 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#D95D67';
  ctx.beginPath();
  ctx.arc(-1.6 * scale, -h * 0.715, 2.1 * scale, 0, Math.PI * 2);
  ctx.arc(1.6 * scale, -h * 0.715, 2.1 * scale, 0, Math.PI * 2);
  ctx.moveTo(-3.5 * scale, -h * 0.71);
  ctx.lineTo(0, -h * 0.67);
  ctx.lineTo(3.5 * scale, -h * 0.71);
  ctx.fill();

  if (occupied) {
    const zFloat = ((nowMs / 1500) % 1) * 14 * scale;
    ctx.fillStyle = '#3A2F2A';
    ctx.font = `800 ${Math.round(11.5 * scale)}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('z z ♥', -w * 0.14, -h * 1.02 - zFloat);
  }

  ctx.restore();
}

export function drawOccupiedCottagePeek(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dw: number,
  dh: number,
  scale: number,
  occupantColor: SheepColor,
  nowMs: number
) {
  ctx.save();
  ctx.translate(ox, oy);
  drawPeekingSleepingSheepHead(ctx, 0, -6 * scale, scale * 0.95, occupantColor, nowMs);
  const zFloat = ((nowMs / 1500) % 1) * 14 * scale;
  ctx.fillStyle = '#FFFDF7';
  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = 1.5 * scale;
  ctx.beginPath();
  ctx.roundRect(-14 * scale, -dh * 0.98 - 16 * scale - zFloat, 28 * scale, 18 * scale, 9 * scale);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3A2F2A';
  ctx.font = `800 ${Math.round(10.5 * scale)}px Nunito, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('z z', 0, -dh * 0.98 - 7 * scale - zFloat);
  ctx.restore();
}

export function drawTradingPostBadge(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dh: number,
  scale: number,
  pendingCoins: number,
  hasStoredWool: boolean,
  nowMs: number
) {
  if (pendingCoins <= 0 && !hasStoredWool) return;
  const bob = Math.sin(nowMs / 280) * 2.4 * scale;
  const by = oy - dh * 1.03 + bob;
  const label = pendingCoins > 0 ? `🪙 +${pendingCoins}` : '🪙 +35%';

  ctx.save();
  ctx.font = `800 ${Math.round(11.5 * scale)}px Nunito, sans-serif`;
  const tw = ctx.measureText(label).width;
  const pw = tw + 14 * scale;
  const ph = 20 * scale;

  ctx.fillStyle = pendingCoins > 0 ? '#FCE084' : '#FFF8E5';
  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = 1.8 * scale;
  ctx.beginPath();
  ctx.roundRect(ox - pw / 2, by - ph / 2, pw, ph, 999);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#3A2F2A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, ox, by + 0.5 * scale);
  ctx.restore();
}

export function drawSheepBandage(
  ctx: CanvasRenderingContext2D,
  baseW: number,
  baseH: number,
  scale: number
) {
  ctx.save();
  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.1, 1.4 * scale);

  // Cozy crisp white vet bandage wrap around torso + little coral heart-cross patch!
  const bx = -baseW * 0.04;
  const by = -baseH * 0.48;
  const bw = baseW * 0.24;
  const bh = baseH * 0.34;

  ctx.fillStyle = '#FFFDF9';
  ctx.beginPath();
  ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 4 * scale);
  ctx.fill();
  ctx.stroke();

  // Subtle gauze wrap lines
  ctx.strokeStyle = 'rgba(150, 142, 134, 0.45)';
  ctx.lineWidth = 1 * scale;
  ctx.beginPath();
  ctx.moveTo(bx - bw * 0.42, by - bh * 0.16);
  ctx.lineTo(bx + bw * 0.42, by - bh * 0.04);
  ctx.moveTo(bx - bw * 0.42, by + bh * 0.16);
  ctx.lineTo(bx + bw * 0.42, by + bh * 0.26);
  ctx.stroke();

  // Tiny red/coral medical cross emblem
  ctx.fillStyle = '#E05A66';
  const cs = 2.2 * scale;
  ctx.fillRect(bx - cs * 1.5, by - cs * 0.5, cs * 3, cs);
  ctx.fillRect(bx - cs * 0.5, by - cs * 1.5, cs, cs * 3);

  // Cute tiny adhesive plaster on forehead
  const hx = baseW * 0.24;
  const hy = -baseH * 0.72;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.25);
  ctx.fillStyle = '#FBE6CE';
  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = 1.1 * scale;
  ctx.beginPath();
  ctx.roundRect(-4.5 * scale, -2 * scale, 9 * scale, 4 * scale, 2 * scale);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function drawCollectibleFlower(
  ctx: CanvasRenderingContext2D,
  flowerId: CollectibleFlowerId,
  cx: number,
  cy: number,
  scale: number,
  growth = 1,
  sparklePhase = 0
) {
  const def = COLLECTIBLE_FLOWERS.find((f) => f.id === flowerId) ?? COLLECTIBLE_FLOWERS[0];
  ctx.save();
  ctx.translate(cx, cy);

  const h = (12 + 12 * Math.min(1, growth)) * scale;
  ctx.strokeStyle = def.stemHex;
  ctx.lineWidth = Math.max(1.4, 1.9 * scale);
  ctx.lineCap = 'round';

  // Stem
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(2 * scale, -h * 0.5, 0, -h);
  ctx.stroke();

  // Leaves
  ctx.fillStyle = def.stemHex;
  ctx.beginPath();
  ctx.ellipse(-4 * scale, -h * 0.38, 4.5 * scale, 2.2 * scale, -0.45, 0, Math.PI * 2);
  ctx.ellipse(4 * scale, -h * 0.48, 4.5 * scale, 2.2 * scale, 0.45, 0, Math.PI * 2);
  ctx.fill();

  if (growth < 0.45) {
    // Young sprout bud
    ctx.fillStyle = def.petalHex;
    ctx.strokeStyle = '#3A2F2A';
    ctx.lineWidth = 1.2 * scale;
    ctx.beginPath();
    ctx.arc(0, -h, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  const bloomScale = (0.55 + 0.45 * Math.min(1, growth)) * scale;
  ctx.translate(0, -h);

  // Golden discovery shimmer for wild collectible blooms
  if (sparklePhase > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(sparklePhase * 3.2);
    ctx.save();
    ctx.fillStyle = `rgba(255, 236, 152, ${(0.22 + pulse * 0.25).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(0, 0, (12 + pulse * 4) * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.1, 1.35 * bloomScale);
  ctx.fillStyle = def.petalHex;

  if (flowerId === 'royal_lavender') {
    for (const [ox, oy] of [
      [0, -7],
      [-2.5, -4],
      [2.5, -4],
      [-2.5, 0],
      [2.5, 0],
      [0, 3],
    ]) {
      ctx.beginPath();
      ctx.ellipse(ox * bloomScale, oy * bloomScale, 2.6 * bloomScale, 3.4 * bloomScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (flowerId === 'dewdrop_bluebell' || flowerId === 'frost_snowdrop') {
    // Nodding bell blossom
    ctx.beginPath();
    ctx.moveTo(0, -4 * bloomScale);
    ctx.quadraticCurveTo(-7 * bloomScale, -1 * bloomScale, -6 * bloomScale, 6 * bloomScale);
    ctx.lineTo(6 * bloomScale, 6 * bloomScale);
    ctx.quadraticCurveTo(7 * bloomScale, -1 * bloomScale, 0, -4 * bloomScale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Rosette / Star petals (5 to 7 petals)
    const count = flowerId === 'starlight_edelweiss' ? 7 : 6;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const px = Math.cos(ang) * 5.2 * bloomScale;
      const py = Math.sin(ang) * 5.2 * bloomScale;
      ctx.beginPath();
      ctx.ellipse(px, py, 3.8 * bloomScale, 2.8 * bloomScale, ang, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = def.centerHex;
    ctx.beginPath();
    ctx.arc(0, 0, 3.1 * bloomScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawGardenPlot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  slots: GardenSlot[] | undefined,
  isNight: boolean,
  nowMs: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  const w = 98 * scale;
  const topD = 22 * scale;
  const frontH = 12 * scale;

  // Ground shadow
  ctx.fillStyle = 'rgba(65, 70, 50, 0.22)';
  ctx.beginPath();
  ctx.ellipse(2 * scale, 4 * scale, w * 0.56, 9 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.3, 1.65 * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 2.5D Top Wooden Planter Rim
  ctx.fillStyle = isNight ? '#967154' : '#C6976E';
  ctx.beginPath();
  ctx.moveTo(-w * 0.46, -frontH - topD);
  ctx.lineTo(w * 0.46, -frontH - topD);
  ctx.lineTo(w * 0.51, -frontH);
  ctx.lineTo(-w * 0.51, -frontH);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rich Mulched Garden Soil Interior
  const anyWatered = (slots ?? []).some((s) => s.watered);
  ctx.fillStyle = anyWatered
    ? isNight
      ? '#44342B'
      : '#5C4435'
    : isNight
    ? '#5A473C'
    : '#7A5E48';
  ctx.beginPath();
  ctx.moveTo(-w * 0.41, -frontH - topD + 3.5 * scale);
  ctx.lineTo(w * 0.41, -frontH - topD + 3.5 * scale);
  ctx.lineTo(w * 0.45, -frontH - 3 * scale);
  ctx.lineTo(-w * 0.45, -frontH - 3 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Front Cedar Timber Plank Wall (gives true 3D raised-bed depth!)
  ctx.fillStyle = isNight ? '#7B5B43' : '#AA7D56';
  ctx.beginPath();
  ctx.roundRect(-w * 0.51, -frontH, w * 1.02, frontH, [1, 1, 4 * scale, 4 * scale]);
  ctx.fill();
  ctx.stroke();

  // Plank seam & corner timber posts
  ctx.beginPath();
  ctx.moveTo(-w * 0.49, -frontH * 0.5);
  ctx.lineTo(w * 0.49, -frontH * 0.5);
  ctx.stroke();

  ctx.fillStyle = isNight ? '#8D6A4E' : '#BC8D65';
  for (const px of [-w * 0.5, w * 0.5 - 5.5 * scale]) {
    ctx.beginPath();
    ctx.roundRect(px, -frontH - 4 * scale, 5.5 * scale, frontH + 5 * scale, 2 * scale);
    ctx.fill();
    ctx.stroke();
  }

  // Cute Vintage Mint-Green Watering Can resting beside the right post!
  const canX = w * 0.58;
  const canY = -3 * scale;
  ctx.fillStyle = isNight ? '#698D82' : '#8AB8A8';
  ctx.beginPath();
  ctx.moveTo(canX - 5 * scale, canY);
  ctx.lineTo(canX - 11 * scale, canY - 7 * scale);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(canX - 5 * scale, canY - 10 * scale, 10 * scale, 10 * scale, 2.5 * scale);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(canX + 5 * scale, canY - 5 * scale, 3.5 * scale, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  const safeSlots = slots ?? [
    { flowerId: null, growth: 0, watered: false },
    { flowerId: null, growth: 0, watered: false },
    { flowerId: null, growth: 0, watered: false },
  ];

  safeSlots.forEach((slot, idx) => {
    const sx = (idx - 1) * (w * 0.27);
    const sy = -frontH - topD * 0.46;

    // Furrow soil mound
    ctx.fillStyle = slot.watered ? '#473226' : '#694D3A';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2 * scale, 9.5 * scale, 3.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (slot.flowerId) {
      drawCollectibleFlower(
        ctx,
        slot.flowerId,
        sx,
        sy + 1.5 * scale,
        scale * 0.96,
        slot.growth,
        slot.growth >= 1 ? nowMs / 1000 : 0
      );
    } else {
      // Cute tiny wooden seed-label stake in empty slot
      ctx.fillStyle = '#E8DCC4';
      ctx.beginPath();
      ctx.roundRect(sx - 3.5 * scale, sy - 7 * scale, 7 * scale, 5 * scale, 1.2 * scale);
      ctx.fill();
      ctx.stroke();
    }
  });

  ctx.restore();
}

export function drawRainPuddle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  amount: number,
  variant: number,
  isNight: boolean,
  nowMs: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  const k = 0.45 + 0.55 * Math.max(0.15, amount);
  const rx = (34 + (variant % 3) * 6) * scale * k;
  const ry = (13 + (variant % 2) * 3) * scale * k;

  ctx.fillStyle = isNight ? 'rgba(72, 102, 152, 0.78)' : 'rgba(134, 184, 218, 0.82)';
  ctx.strokeStyle = isNight ? 'rgba(38, 48, 78, 0.75)' : 'rgba(58, 74, 92, 0.65)';
  ctx.lineWidth = 1.4 * scale;

  ctx.beginPath();
  ctx.moveTo(-rx * 0.95, 0);
  ctx.bezierCurveTo(-rx * 0.9, -ry * 0.95, -rx * 0.1, -ry * 1.05, rx * 0.45, -ry * 0.82);
  ctx.bezierCurveTo(rx * 1.05, -ry * 0.55, rx * 1.02, ry * 0.55, rx * 0.35, ry * 0.88);
  ctx.bezierCurveTo(-rx * 0.35, ry * 1.1, -rx * 0.95, ry * 0.75, -rx * 0.95, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shimmering water ripple inside puddle
  const rip = 0.35 + 0.35 * ((nowMs / 1100 + variant * 0.3) % 1);
  ctx.strokeStyle = isNight ? 'rgba(210, 230, 255, 0.25)' : 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.1 * scale;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * rip, ry * rip, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

/* ── Sheep Wearable Outfits & Accessories ── */

export function drawSheepAccessory(
  ctx: CanvasRenderingContext2D,
  accessory: SheepAccessory,
  baseW: number,
  baseH: number,
  scale: number
) {
  // Drawn inside sheep's local coordinate frame (facing +X, feet at y=0)
  ctx.save();
  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.2, 1.5 * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const headX = baseW * 0.26;
  const headY = -baseH * 0.64;
  const neckX = baseW * 0.16;
  const neckY = -baseH * 0.44;
  const backX = -baseW * 0.04;
  const backY = -baseH * 0.54;

  switch (accessory) {
    case 'scarf_red': {
      ctx.fillStyle = '#C84F42';
      ctx.beginPath();
      ctx.roundRect(neckX - baseW * 0.12, neckY - baseH * 0.08, baseW * 0.22, baseH * 0.13, 4 * scale);
      ctx.fill();
      ctx.stroke();
      // Hanging scarf tail with cream stripe
      ctx.beginPath();
      ctx.roundRect(neckX + baseW * 0.01, neckY, baseW * 0.085, baseH * 0.23, 3 * scale);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F6E8C8';
      ctx.fillRect(neckX + baseW * 0.015, neckY + baseH * 0.14, baseW * 0.075, 3 * scale);
      break;
    }
    case 'beret_berry': {
      ctx.fillStyle = '#A64662';
      ctx.beginPath();
      ctx.ellipse(headX - baseW * 0.02, headY - baseH * 0.13, baseW * 0.13, baseH * 0.085, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F8DCE4';
      ctx.beginPath();
      ctx.arc(headX - baseW * 0.04, headY - baseH * 0.21, 2.5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'bow_ribbon': {
      const bx = headX - baseW * 0.03;
      const by = headY - baseH * 0.12;
      ctx.fillStyle = '#EB7D9B';
      ctx.beginPath();
      ctx.ellipse(bx - 5 * scale, by, 5.5 * scale, 3.5 * scale, -0.3, 0, Math.PI * 2);
      ctx.ellipse(bx + 5 * scale, by, 5.5 * scale, 3.5 * scale, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF5F8';
      ctx.beginPath();
      ctx.arc(bx, by, 2.5 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'flower_crown': {
      const cx = headX - baseW * 0.01;
      const cy = headY - baseH * 0.1;
      const cols = ['#F6CF6A', '#FFFDF7', '#F28FA8', '#95C6EB'];
      cols.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(cx + (i - 1.5) * 4.5 * scale, cy + Math.abs(i - 1.5) * 1.2 * scale, 3.2 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      break;
    }
    case 'raincoat_yellow': {
      // Cozy yellow raincoat cape over back + little hood
      ctx.fillStyle = '#F2C54E';
      ctx.beginPath();
      ctx.moveTo(neckX + baseW * 0.06, backY - baseH * 0.12);
      ctx.quadraticCurveTo(backX, backY - baseH * 0.2, -baseW * 0.28, backY + baseH * 0.14);
      ctx.lineTo(neckX + baseW * 0.05, backY + baseH * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'winter_earmuffs': {
      const ex = headX - baseW * 0.02;
      const ey = headY - baseH * 0.03;
      ctx.strokeStyle = '#5D89AD';
      ctx.lineWidth = 2.4 * scale;
      ctx.beginPath();
      ctx.arc(ex, ey, 7 * scale, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.strokeStyle = '#3A2F2A';
      ctx.lineWidth = 1.4 * scale;
      ctx.fillStyle = '#7AA6C9';
      ctx.beginPath();
      ctx.arc(ex - 5 * scale, ey + 1 * scale, 4.4 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'heart_cape': {
      ctx.fillStyle = '#8E6DA8';
      ctx.beginPath();
      ctx.roundRect(backX - baseW * 0.2, backY - baseH * 0.12, baseW * 0.4, baseH * 0.28, 7 * scale);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F28B9C';
      ctx.beginPath();
      ctx.arc(backX, backY + baseH * 0.02, 4.5 * scale, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bell_collar': {
      ctx.strokeStyle = '#A6463B';
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.moveTo(neckX - baseW * 0.07, neckY - baseH * 0.05);
      ctx.lineTo(neckX + baseW * 0.06, neckY + baseH * 0.05);
      ctx.stroke();
      ctx.strokeStyle = '#3A2F2A';
      ctx.lineWidth = 1.4 * scale;
      ctx.fillStyle = '#F6CF6A';
      ctx.beginPath();
      ctx.arc(neckX + baseW * 0.05, neckY + baseH * 0.08, 4.2 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

/* ── MELISSA: Plush Black Scottish Fold Cat (Modeled directly from Vitalii's 5 photos!) ── */

export function drawMelissaCat(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  dir: 1 | -1,
  pose: CatPose,
  nowMs: number,
  isLifted: boolean,
  tiltAngle: number,
  hasBandage = false
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Ground shadow (shrinks and stays on ground if lifted, otherwise right under Melissa)
  if (!isLifted) {
    ctx.fillStyle = 'rgba(58, 56, 44, 0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 2 * scale, 20 * scale, 5.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isLifted) {
    ctx.rotate(tiltAngle);
  }
  if (dir < 0) {
    ctx.scale(-1, 1);
  }

  const furMain = '#1E1B1E'; // Plush jet-black coat
  const furWarm = '#312828'; // Warm sunlit espresso highlight (photos 2 & 3)
  const ink = '#100E10';
  const eyeGold = '#E5E25B'; // Signature round golden-lime eyes
  const tonguePink = '#F493A8'; // Photo 1 tiny pink blep!

  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1.3, 1.65 * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Special Funny Pose: PUFFED-UP FUR & ARCHED BACK WATER PANIC ("шерсть дыбом и убегать"!)
  if (pose === 'puffed_flee' && !isLifted) {
    const scramble = Math.sin(nowMs / 35) * 6 * scale;
    const bounceY = Math.abs(Math.sin(nowMs / 45)) * 7 * scale;
    ctx.translate(0, -bounceY);

    // 2x Thick Bottleneck Brush Tail sticking straight up in alarm!
    ctx.save();
    ctx.strokeStyle = furMain;
    ctx.lineWidth = 11.5 * scale;
    ctx.beginPath();
    ctx.moveTo(-14 * scale, -15 * scale);
    ctx.quadraticCurveTo(-24 * scale, -28 * scale, -19 * scale, -40 * scale);
    ctx.stroke();
    // Spiky fur triangles on bottleneck tail
    ctx.fillStyle = furMain;
    for (let ty = -18; ty >= -38; ty -= 5) {
      ctx.beginPath();
      ctx.moveTo(-21 * scale, ty * scale);
      ctx.lineTo(-28 * scale, (ty - 2) * scale);
      ctx.lineTo(-19 * scale, (ty - 4) * scale);
      ctx.fill();
    }
    ctx.restore();

    // Rapidly scrambling legs
    ctx.fillStyle = furMain;
    for (const [lx, ph] of [
      [-11, 1],
      [-5, -1],
      [6, -1],
      [12, 1],
    ]) {
      ctx.beginPath();
      ctx.roundRect((lx + ph * (scramble / scale)) * scale - 2.6 * scale, -6 * scale, 5.2 * scale, 9 * scale, 2.5 * scale);
      ctx.fill();
      ctx.stroke();
    }

    // High Arched Halloween-Cat Back with Spiky Fur Ridge!
    ctx.fillStyle = furMain;
    ctx.beginPath();
    ctx.ellipse(-1 * scale, -18 * scale, 18.5 * scale, 14.5 * scale, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spiky standing fur tufts all along her back!
    for (let sx = -13; sx <= 8; sx += 4.2) {
      ctx.beginPath();
      ctx.moveTo((sx - 2.5) * scale, -29 * scale);
      ctx.lineTo(sx * scale, -37 * scale);
      ctx.lineTo((sx + 2.5) * scale, -29 * scale);
      ctx.fill();
    }

    // Puffed Head with HUGE Startled Saucer Eyes!
    const hx = 13 * scale;
    const hy = -23 * scale;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 13.5 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (const ex of [hx - 4.4 * scale, hx + 4.8 * scale]) {
      ctx.fillStyle = '#F5F264';
      ctx.beginPath();
      ctx.arc(ex, hy - 1 * scale, 4.3 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tiny shocked pinpoint pupil!
      ctx.fillStyle = '#0B0A0C';
      ctx.beginPath();
      ctx.arc(ex + 0.4 * scale, hy - 1 * scale, 1.05 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shocked open pink mouth
    ctx.fillStyle = tonguePink;
    ctx.beginPath();
    ctx.ellipse(hx + 0.5 * scale, hy + 5 * scale, 2.4 * scale, 3 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    return;
  }

  // Special Photo #4 Pose: Funny Belly-Up Sprawl with wide owl eyes!
  if (pose === 'sprawl' && !isLifted) {
    // Plush sprawled body
    ctx.fillStyle = furMain;
    ctx.beginPath();
    ctx.ellipse(-2 * scale, -9 * scale, 19 * scale, 11 * scale, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft cocoa-charcoal tummy patch
    ctx.fillStyle = furWarm;
    ctx.beginPath();
    ctx.ellipse(-3 * scale, -8 * scale, 11 * scale, 6.5 * scale, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Tail & funny outstretched back paws (exact Photo 4 vibe!)
    ctx.strokeStyle = furMain;
    ctx.lineWidth = 5.5 * scale;
    ctx.beginPath();
    ctx.moveTo(-18 * scale, -5 * scale);
    ctx.quadraticCurveTo(-28 * scale, -3 * scale, -26 * scale, -11 * scale);
    ctx.moveTo(-14 * scale, -14 * scale);
    ctx.lineTo(-22 * scale, -19 * scale);
    ctx.moveTo(-6 * scale, -2 * scale);
    ctx.lineTo(-10 * scale, 4 * scale);
    ctx.stroke();

    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5 * scale;

    // Round Scottish Fold head tilted up looking at you
    const hx = 13 * scale;
    const hy = -15 * scale;
    ctx.fillStyle = furMain;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 11.5 * scale, 10 * scale, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Flat folded ears
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(hx + side * 6 * scale, hy - 8 * scale);
      ctx.quadraticCurveTo(hx + side * 12 * scale, hy - 9 * scale, hx + side * 11 * scale, hy - 4 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Wide surprised golden eyes
    for (const ex of [hx - 4 * scale, hx + 4 * scale]) {
      ctx.fillStyle = eyeGold;
      ctx.beginPath();
      ctx.arc(ex, hy - 1 * scale, 3.1 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0D0C0E';
      ctx.beginPath();
      ctx.arc(ex, hy - 1 * scale, 1.7 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 0.9 * scale, hy - 2 * scale, 0.75 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // Curled Sleeping Doughnut Pose
  if (pose === 'sleep' && !isLifted) {
    const breath = 1 + Math.sin(nowMs / 700) * 0.025;
    ctx.scale(breath, 2 - breath);
    ctx.fillStyle = furMain;
    ctx.beginPath();
    ctx.ellipse(0, -8 * scale, 17 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head tucked in
    ctx.beginPath();
    ctx.ellipse(8 * scale, -10 * scale, 9.5 * scale, 8 * scale, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Closed happy golden-lashed eyelids
    ctx.strokeStyle = '#8F8852';
    ctx.lineWidth = 1.4 * scale;
    ctx.beginPath();
    ctx.arc(6 * scale, -10 * scale, 2.5 * scale, 0.1, Math.PI - 0.1);
    ctx.moveTo(11 * scale, -10 * scale);
    ctx.arc(13 * scale, -10 * scale, 2.5 * scale, 0.1, Math.PI - 0.1);
    ctx.stroke();

    ctx.restore();
    return;
  }

  // Standing / Walking / Loaf / Blep / Lifted Poses
  const walkSwing =
    isLifted
      ? Math.sin(nowMs / 70) * 5 * scale
      : pose === 'walk' || pose === 'play'
      ? Math.sin(nowMs / 110) * 4.5 * scale
      : 0;
  const bodyBob =
    !isLifted && (pose === 'walk' || pose === 'play')
      ? Math.abs(Math.sin(nowMs / 110)) * 2.2 * scale
      : 0;

  ctx.translate(0, -bodyBob);

  // Plush Tail (sways gently)
  const tailWag = Math.sin(nowMs / (isLifted ? 140 : 420)) * 4 * scale;
  ctx.save();
  ctx.strokeStyle = furMain;
  ctx.lineWidth = 6.2 * scale;
  ctx.beginPath();
  ctx.moveTo(-14 * scale, -11 * scale);
  ctx.bezierCurveTo(
    -25 * scale,
    -14 * scale,
    -26 * scale + tailWag,
    -28 * scale,
    -18 * scale + tailWag,
    -30 * scale
  );
  ctx.stroke();
  ctx.restore();

  // Legs (tucked in 'loaf', dangling in 'isLifted', stepping in 'walk')
  if (isLifted || pose === 'walk' || pose === 'play') {
    const legH = isLifted ? 9 * scale : 6.5 * scale;
    ctx.fillStyle = furMain;
    for (const [lx, ph] of [
      [-10, 1],
      [-4, -1],
      [5, -1],
      [10, 1],
    ]) {
      const swing = ph * walkSwing * 0.45;
      ctx.beginPath();
      ctx.roundRect(lx * scale + swing - 2.6 * scale, -5 * scale, 5.2 * scale, legH, 2.5 * scale);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Velvety Round Body
  ctx.fillStyle = furMain;
  ctx.beginPath();
  ctx.ellipse(-2 * scale, -12 * scale, 16.5 * scale, 11 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Warm sunlit velvet sheen on back
  ctx.fillStyle = furWarm;
  ctx.beginPath();
  ctx.ellipse(-3 * scale, -15 * scale, 10.5 * scale, 4.5 * scale, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Tucked front paws in Loaf / Blep pose (exact Photos 2 & 3!)
  if (!isLifted && (pose === 'loaf' || pose === 'blep')) {
    ctx.fillStyle = furWarm;
    ctx.beginPath();
    ctx.ellipse(11 * scale, -3.5 * scale, 5.5 * scale, 3.2 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Chubby Plush Scottish Fold Head
  const hx = 10.5 * scale;
  const hy = -20.5 * scale;
  ctx.fillStyle = furMain;
  ctx.beginPath();
  ctx.ellipse(hx, hy, 12.2 * scale, 10.6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Chubby cheek puffs
  ctx.fillStyle = furWarm;
  ctx.beginPath();
  ctx.ellipse(hx - 4.5 * scale, hy + 3.2 * scale, 4.2 * scale, 3 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(hx + 5.5 * scale, hy + 3.2 * scale, 4.2 * scale, 3 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Signature Tiny Folded Scottish Fold Ears (flat & drooping outward!)
  ctx.fillStyle = furMain;
  // Left folded ear
  ctx.beginPath();
  ctx.moveTo(hx - 5 * scale, hy - 9.2 * scale);
  ctx.quadraticCurveTo(hx - 12.5 * scale, hy - 10 * scale, hx - 12 * scale, hy - 4.5 * scale);
  ctx.quadraticCurveTo(hx - 8 * scale, hy - 6 * scale, hx - 5 * scale, hy - 9.2 * scale);
  ctx.fill();
  ctx.stroke();
  // Right folded ear
  ctx.beginPath();
  ctx.moveTo(hx + 5.5 * scale, hy - 9.2 * scale);
  ctx.quadraticCurveTo(hx + 12.8 * scale, hy - 10 * scale, hx + 12.2 * scale, hy - 4.5 * scale);
  ctx.quadraticCurveTo(hx + 8.2 * scale, hy - 6 * scale, hx + 5.5 * scale, hy - 9.2 * scale);
  ctx.fill();
  ctx.stroke();

  // Big Expressive Round Yellow-Green Owl Eyes (blinking gently every ~4.5s)
  const blinkCycle = (nowMs % 4600) / 4600;
  const isBlinking = !isLifted && blinkCycle > 0.96;

  for (const ex of [hx - 4.2 * scale, hx + 4.8 * scale]) {
    const ey = hy - 1 * scale;
    if (isBlinking) {
      ctx.strokeStyle = eyeGold;
      ctx.lineWidth = 1.6 * scale;
      ctx.beginPath();
      ctx.moveTo(ex - 3 * scale, ey);
      ctx.lineTo(ex + 3 * scale, ey);
      ctx.stroke();
    } else {
      ctx.fillStyle = eyeGold;
      ctx.beginPath();
      ctx.arc(ex, ey, 3.35 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1 * scale;
      ctx.stroke();

      // Big round black pupil
      ctx.fillStyle = '#0B0A0C';
      ctx.beginPath();
      ctx.arc(ex + 0.3 * scale, ey, (isLifted ? 2.15 : 1.85) * scale, 0, Math.PI * 2);
      ctx.fill();

      // Bright white eye sparkle
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 0.95 * scale, ey - 1.1 * scale, 0.85 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Tiny button nose
  const nx = hx + 0.4 * scale;
  const ny = hy + 2.5 * scale;
  ctx.fillStyle = '#3B3236';
  ctx.beginPath();
  ctx.ellipse(nx, ny, 1.7 * scale, 1.2 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Photo #1 Tiny Pink Tongue "Blep" (when in blep pose, play pose, or lifted!)
  if (pose === 'blep' || isLifted) {
    ctx.fillStyle = tonguePink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.9 * scale;
    ctx.beginPath();
    ctx.roundRect(nx - 1.8 * scale, ny + 1.5 * scale, 3.6 * scale, 3.4 * scale, [0.5, 0.5, 2 * scale, 2 * scale]);
    ctx.fill();
    ctx.stroke();
  }

  // Delicate silver-white whiskers (Photos 1, 2, 3)
  ctx.strokeStyle = 'rgba(235, 235, 242, 0.65)';
  ctx.lineWidth = 0.95 * scale;
  ctx.beginPath();
  ctx.moveTo(hx - 6 * scale, hy + 3 * scale);
  ctx.lineTo(hx - 15 * scale, hy + 1.8 * scale);
  ctx.moveTo(hx - 6 * scale, hy + 4.4 * scale);
  ctx.lineTo(hx - 14.5 * scale, hy + 5.2 * scale);
  ctx.moveTo(hx + 6.5 * scale, hy + 3 * scale);
  ctx.lineTo(hx + 15.5 * scale, hy + 1.8 * scale);
  ctx.moveTo(hx + 6.5 * scale, hy + 4.4 * scale);
  ctx.lineTo(hx + 15 * scale, hy + 5.2 * scale);
  ctx.stroke();

  // Cute Vet Bandage Wrap on Melissa after Vet Checkup!
  if (hasBandage) {
    ctx.fillStyle = '#FFFDF9';
    ctx.strokeStyle = '#3A2F2A';
    ctx.lineWidth = 1.2 * scale;
    ctx.beginPath();
    ctx.roundRect(-5 * scale, -18 * scale, 9 * scale, 12 * scale, 3 * scale);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E05A66';
    ctx.fillRect(-2.3 * scale, -12.7 * scale, 3.6 * scale, 1.4 * scale);
    ctx.fillRect(-1.2 * scale, -13.8 * scale, 1.4 * scale, 3.6 * scale);
  }

  ctx.restore();
}

/* ── Fences, Gates, Pond with Wooden Pier & Ducks, Paths, Grass & Authentic Shears ── */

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
    // Ground shadow under fence line
    ctx.strokeStyle = 'rgba(65, 72, 50, 0.18)';
    ctx.lineWidth = 6 * scale;
    ctx.beginPath();
    ctx.moveTo(x1, y1 + 1.5 * scale);
    ctx.lineTo(x2, y2 + 1.5 * scale);
    ctx.stroke();

    // True 2.5D perspective offset when wall is near-vertical so double rails never collapse into one line!
    const isSteep = Math.abs(dy) > Math.abs(dx) * 2.2;
    const steps = Math.max(1, Math.round(len / (28 * scale)));

    for (const [ry, xShift] of [
      [0.38, isSteep ? -1.8 * scale : 0],
      [0.76, isSteep ? 1.8 * scale : 0],
    ] as Array<[number, number]>) {
      ctx.beginPath();
      ctx.moveTo(x1 + xShift, y1 - postH * ry);
      ctx.lineTo(x2 + xShift, y2 - postH * ry);
      ctx.lineWidth = 5.4 * scale;
      ctx.strokeStyle = '#3A2F2A';
      ctx.stroke();
      ctx.lineWidth = 3.2 * scale;
      ctx.strokeStyle = fillMain;
      ctx.stroke();
    }
    ctx.lineWidth = Math.max(1.3, 1.6 * scale);
    ctx.strokeStyle = '#3A2F2A';
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      drawPost(x1 + dx * t, y1 + dy * t, i === 0 || i === steps);
    }
  } else {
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
  isNight: boolean,
  nowMs = 0,
  clickRipples: Array<{ x: number; y: number; age: number }> = []
) {
  ctx.save();
  ctx.translate(cx, cy);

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

  // Warm sandy & mossy shoreline bank
  traceLagoon(1.06);
  ctx.fillStyle = isNight
    ? 'rgba(116, 114, 134, 0.58)'
    : season === 'winter'
    ? '#E2ECF4'
    : '#E2D4B3';
  ctx.fill();

  // Water / winter crystalline ice gradient
  traceLagoon(1.0);
  const grad = ctx.createRadialGradient(-rx * 0.18, -ry * 0.18, rx * 0.08, 0, 0, rx * 1.05);
  if (isNight) {
    grad.addColorStop(0, '#4A68A0');
    grad.addColorStop(1, '#314778');
  } else if (season === 'winter') {
    grad.addColorStop(0, '#D4ECFA');
    grad.addColorStop(1, '#AACCE6');
  } else {
    grad.addColorStop(0, '#BCE0EE');
    grad.addColorStop(1, '#91BED3');
  }
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = isNight ? 'rgba(36, 34, 52, 0.78)' : 'rgba(58, 47, 42, 0.76)';
  ctx.lineWidth = Math.max(1.3, 1.7 * scale);
  ctx.stroke();

  // Shoreline decorative river stones
  for (const [angX, angY, rs] of [
    [0.72, 0.64, 1],
    [0.8, 0.55, 0.75],
    [-0.64, 0.62, 0.9],
    [0.88, -0.35, 0.85],
  ]) {
    ctx.fillStyle = season === 'winter' ? '#E5EEF5' : '#C4BEAC';
    ctx.strokeStyle = 'rgba(58, 47, 42, 0.65)';
    ctx.lineWidth = 1.2 * scale;
    ctx.beginPath();
    ctx.ellipse(rx * angX, ry * angY, 6.5 * scale * rs, 4 * scale * rs, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Animated water shimmer / winter ice gleam
  const drift = Math.sin(nowMs / 1800) * 6 * scale;
  ctx.strokeStyle = isNight ? 'rgba(215, 232, 255, 0.2)' : 'rgba(255, 255, 255, 0.52)';
  ctx.lineWidth = 1.5 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-rx * 0.25 + drift, -ry * 0.22);
  ctx.quadraticCurveTo(drift, -ry * 0.27, rx * 0.24 + drift, -ry * 0.2);
  ctx.moveTo(-rx * 0.08 - drift, ry * 0.28);
  ctx.quadraticCurveTo(rx * 0.16 - drift, ry * 0.33, rx * 0.4 - drift, ry * 0.25);
  ctx.stroke();

  // Interactive click ripples on pond surface
  for (const rp of clickRipples) {
    const lx = rp.x - cx;
    const ly = rp.y - cy;
    const a = Math.max(0, 1 - rp.age / 1.4);
    ctx.strokeStyle = `rgba(255, 255, 255, ${(a * 0.65).toFixed(2)})`;
    ctx.lineWidth = 1.4 * scale;
    ctx.beginPath();
    ctx.ellipse(lx, ly, (6 + rp.age * 28) * scale, (3 + rp.age * 13) * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cattail reeds on upper shore
  for (const [angX, angY] of [
    [-0.48, -0.84],
    [-0.42, -0.87],
    [0.36, -0.89],
    [0.42, -0.86],
  ]) {
    const bx = rx * angX;
    const by = ry * angY;
    const sway = Math.sin(nowMs / 1100 + angX * 5) * 1.8 * scale;
    ctx.strokeStyle = isNight ? '#4A5B50' : '#5E7A50';
    ctx.lineWidth = 1.45 * scale;
    ctx.beginPath();
    ctx.moveTo(bx, by + 3 * scale);
    ctx.quadraticCurveTo(bx + sway * 0.5, by - 5 * scale, bx + sway, by - 14 * scale);
    ctx.stroke();
    ctx.fillStyle = isNight ? '#4F3E3A' : '#734F3E';
    ctx.beginPath();
    ctx.ellipse(bx + sway * 0.75, by - 9 * scale, 2 * scale, 4.2 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lily pads & Pink Lotus Blossom + Cute Swimming Ducks (spring/summer/autumn)
  if (season !== 'winter') {
    for (const [lx, ly, rScale, hasLotus] of [
      [-0.25, -0.34, 1, true],
      [0.32, 0.24, 0.92, false],
      [0.44, 0.36, 0.8, true],
      [-0.14, 0.46, 0.88, false],
    ] as Array<[number, number, number, boolean]>) {
      const px = rx * lx;
      const py = ry * ly;
      ctx.fillStyle = isNight ? '#58785E' : '#8EB57E';
      ctx.strokeStyle = '#3A2F2A';
      ctx.lineWidth = 1.25 * scale;
      ctx.beginPath();
      ctx.ellipse(px, py, 9 * scale * rScale, 4.6 * scale * rScale, 0, 0.18, Math.PI * 1.9);
      ctx.fill();
      ctx.stroke();

      if (hasLotus) {
        ctx.fillStyle = '#F7B0C4';
        for (const ox of [-2.4, 0, 2.4]) {
          ctx.beginPath();
          ctx.ellipse(px + ox * scale, py - 2.5 * scale, 2.2 * scale, 3.2 * scale, ox * 0.18, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Two cozy little ducks swimming gently in a slow loop!
    const t = nowMs / 4200;
    for (let d = 0; d < 2; d++) {
      const ph = t + d * 0.75;
      const dx = Math.cos(ph) * rx * (0.34 - d * 0.06) + rx * 0.1;
      const dy = Math.sin(ph * 2) * ry * 0.22 - ry * 0.04 + d * 7 * scale;
      const vx = -Math.sin(ph);
      const scaleDuck = (d === 0 ? 1 : 0.72) * scale;

      ctx.save();
      ctx.translate(dx, dy);
      if (vx < 0) ctx.scale(-1, 1);

      // Wake ripple behind duck
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1 * scaleDuck;
      ctx.beginPath();
      ctx.moveTo(-12 * scaleDuck, 2 * scaleDuck);
      ctx.lineTo(-5 * scaleDuck, 0);
      ctx.lineTo(-12 * scaleDuck, -2 * scaleDuck);
      ctx.stroke();

      // Duck body
      ctx.fillStyle = d === 0 ? (isNight ? '#D9D4C7' : '#FFFDF5') : '#F6DF7E';
      ctx.strokeStyle = '#3A2F2A';
      ctx.lineWidth = 1.25 * scale;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7 * scaleDuck, 4.4 * scaleDuck, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Duck head & orange bill
      ctx.beginPath();
      ctx.arc(5.5 * scaleDuck, -4.5 * scaleDuck, 3.6 * scaleDuck, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#EB943B';
      ctx.beginPath();
      ctx.ellipse(9.4 * scaleDuck, -4 * scaleDuck, 2.3 * scaleDuck, 1.2 * scaleDuck, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Cozy Wooden Pier / Jetty on the Left Bank of the Pond!
  const pierX = -rx * 1.06;
  const pierY = -ry * 0.04;
  const pierW = 42 * scale;
  const pierH = 17 * scale;

  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.3, 1.6 * scale);

  // Wooden support pilings in water
  ctx.fillStyle = isNight ? '#6E533F' : '#8D6A4E';
  for (const px of [pierX + 6 * scale, pierX + pierW - 5 * scale]) {
    ctx.beginPath();
    ctx.roundRect(px - 2.5 * scale, pierY + pierH * 0.4, 5 * scale, 11 * scale, 1.5 * scale);
    ctx.fill();
    ctx.stroke();
  }

  // Pier wooden deck planks
  ctx.fillStyle = isNight ? '#8D6D53' : '#BA916A';
  ctx.beginPath();
  ctx.roundRect(pierX, pierY - pierH / 2, pierW, pierH, 3 * scale);
  ctx.fill();
  ctx.stroke();

  for (let i = 1; i < 5; i++) {
    const lx = pierX + (pierW * i) / 5;
    ctx.beginPath();
    ctx.moveTo(lx, pierY - pierH / 2 + 1.5 * scale);
    ctx.lineTo(lx, pierY + pierH / 2 - 1.5 * scale);
    ctx.stroke();
  }

  // Tiny mooring post with warm glowing pier lantern
  const postX = pierX + pierW - 5 * scale;
  const postY = pierY - pierH / 2;
  ctx.fillStyle = isNight ? '#755943' : '#967152';
  ctx.beginPath();
  ctx.roundRect(postX - 2.2 * scale, postY - 16 * scale, 4.4 * scale, 17 * scale, 1.5 * scale);
  ctx.fill();
  ctx.stroke();

  if (isNight) {
    const lGlow = ctx.createRadialGradient(postX, postY - 15 * scale, 1, postX, postY - 15 * scale, 26 * scale);
    lGlow.addColorStop(0, 'rgba(255, 224, 138, 0.55)');
    lGlow.addColorStop(1, 'rgba(255, 224, 138, 0)');
    ctx.fillStyle = lGlow;
    ctx.beginPath();
    ctx.arc(postX, postY - 15 * scale, 26 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = isNight ? '#FFE38A' : '#F8D778';
  ctx.beginPath();
  ctx.arc(postX, postY - 16 * scale, 3.6 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/* ── Smooth Continuous Garden & Cobblestone Paths (100% Zero Grey Circles!) ── */

export function drawContinuousGardenPaths(
  ctx: CanvasRenderingContext2D,
  paths: PathPoint[],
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

  // Generous connection distance (0.22) so path points NEVER break into isolated circles!
  const strokes: Array<{ style: 'sand' | 'stone'; pts: Array<{ x: number; y: number }> }> = [];
  let current: { style: 'sand' | 'stone'; pts: Array<{ x: number; y: number }> } | null = null;

  for (const pt of paths) {
    const st = pt.style ?? 'sand';
    const px = pt.x * W;
    const py = pt.y * H;
    if (current) {
      const prev = current.pts[current.pts.length - 1];
      const normDist = Math.hypot((px - prev.x) / W, (py - prev.y) / H);
      if (current.style !== st || normDist > 0.22) {
        strokes.push(current);
        current = null;
      }
    }
    if (!current) {
      current = { style: st, pts: [] };
    }
    current.pts.push({ x: px, y: py });
  }
  if (current && current.pts.length > 0) strokes.push(current);

  const traceStroke = (pts: Array<{ x: number; y: number }>) => {
    ctx.beginPath();
    if (pts.length === 1) {
      // Even a single tap renders a soft natural horizontal oval slab, never a target circle!
      ctx.ellipse(pts[0].x, pts[0].y, 14 * scale, 8 * scale, 0, 0, Math.PI * 2);
      return true;
    }
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) / 2;
      const midY = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    return false;
  };

  const baseW = 26 * scale;

  for (const s of strokes) {
    if (s.style === 'sand') {
      // Soft warm earth margin
      const isSingle = traceStroke(s.pts);
      if (isSingle) {
        ctx.fillStyle = isNight ? '#706C78' : '#E8DEC3';
        ctx.fill();
        continue;
      }

      ctx.strokeStyle = isNight
        ? 'rgba(92, 86, 102, 0.5)'
        : season === 'winter'
        ? 'rgba(186, 178, 160, 0.5)'
        : 'rgba(162, 144, 104, 0.42)';
      ctx.lineWidth = baseW + 5 * scale;
      ctx.stroke();

      // Warm creamy-sand ribbon (warm even in winter!)
      traceStroke(s.pts);
      ctx.strokeStyle = isNight
        ? '#7D798A'
        : season === 'winter'
        ? '#EFE8D8'
        : '#EDE2C6';
      ctx.lineWidth = baseW;
      ctx.stroke();

      // Subtle lighter center tread
      traceStroke(s.pts);
      ctx.strokeStyle = isNight
        ? 'rgba(155, 152, 172, 0.25)'
        : 'rgba(255, 251, 240, 0.45)';
      ctx.lineWidth = baseW * 0.48;
      ctx.stroke();
    } else {
      // 'stone' — Warm irregular storybook cobblestones along the curve!
      if (s.pts.length > 1) {
        traceStroke(s.pts);
        ctx.strokeStyle = isNight ? 'rgba(66, 66, 82, 0.48)' : 'rgba(148, 138, 118, 0.36)';
        ctx.lineWidth = baseW + 2 * scale;
        ctx.stroke();
      }

      const cobbleColors = isNight
        ? ['#7A7B8E', '#8A889B', '#6E7084']
        : ['#DDD4C3', '#CFC5B3', '#E8E0D0'];

      let accum = 0;
      for (let i = 0; i < s.pts.length; i++) {
        const p = s.pts[i];
        if (i > 0) {
          const prev = s.pts[i - 1];
          const segLen = Math.hypot(p.x - prev.x, p.y - prev.y);
          const steps = Math.max(1, Math.floor(segLen / (13 * scale)));
          for (let k = 0; k < steps; k++) {
            const t = k / steps;
            const cx = prev.x + (p.x - prev.x) * t;
            const cy = prev.y + (p.y - prev.y) * t;
            for (const side of [-1, 1]) {
              const idx = accum++;
              const ox = ((idx * 17) % 5 - 2) * 1.4 * scale;
              const oy = side * 4.8 * scale + ((idx * 13) % 3 - 1) * 1.2 * scale;
              ctx.fillStyle = cobbleColors[idx % cobbleColors.length];
              ctx.strokeStyle = 'rgba(58, 47, 42, 0.62)';
              ctx.lineWidth = 1.15 * scale;
              ctx.beginPath();
              ctx.roundRect(
                cx + ox - 5.5 * scale,
                cy + oy - 3.6 * scale,
                11 * scale,
                7.2 * scale,
                3 * scale
              );
              ctx.fill();
              ctx.stroke();
            }
          }
        } else {
          ctx.fillStyle = cobbleColors[0];
          ctx.strokeStyle = 'rgba(58, 47, 42, 0.62)';
          ctx.lineWidth = 1.15 * scale;
          ctx.beginPath();
          ctx.roundRect(p.x - 7 * scale, p.y - 4.5 * scale, 14 * scale, 9 * scale, 3.5 * scale);
          ctx.fill();
          ctx.stroke();
        }
      }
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
  const sway = Math.sin(swayPhase) * 2.4 * scale * growth;

  let bladeColor = '#6B9456';
  if (season === 'spring') bladeColor = '#70A158';
  else if (season === 'autumn') bladeColor = '#A89450';
  else if (season === 'winter') bladeColor = '#89A69A';

  if (isNight) {
    ctx.globalAlpha = 0.72;
    bladeColor = '#465B52';
  }

  ctx.strokeStyle = bladeColor;
  ctx.lineWidth = Math.max(1.2, 1.6 * scale);
  ctx.lineCap = 'round';

  const offsets = variant === 0 ? [-4.5, -1.2, 2.2, 5.2] : variant === 1 ? [-3.5, 0, 3.8] : [-5, -1.6, 1.6, 4.6];
  offsets.forEach((ox, idx) => {
    const bh = h * (0.72 + ((idx * 17) % 5) * 0.08);
    const lean = (ox * 0.55 + sway) * (0.85 + idx * 0.1);
    ctx.beginPath();
    ctx.moveTo(ox * scale * 0.7, 0);
    ctx.quadraticCurveTo(ox * scale + lean * 0.45, -bh * 0.55, ox * scale + lean, -bh);
    ctx.stroke();
  });

  if ((season === 'spring' || season === 'summer') && growth > 0.78 && variant === 2 && !isNight) {
    ctx.fillStyle = season === 'spring' ? '#F5B8C8' : '#FFFDF5';
    ctx.beginPath();
    ctx.arc(sway * 0.6, -h * 0.9, 2.3 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/* ── Polished Authentic Tool Cursors (Fixed Hollow-Ring Wool Shears & Hand Apple Treat!) ── */

export function drawToolCursor(
  ctx: CanvasRenderingContext2D,
  tool: Exclude<DesktopTool, 'hand'>,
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
  ctx.lineWidth = Math.max(1.5, 1.85 * scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (tool === 'shears') {
    // Authentic crossed shepherd scissors with wide separated hollow finger rings & brass pivot!
    const openAng = isDown ? 0.12 + Math.abs(Math.sin(nowMs / 65)) * 0.28 : 0.36;

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * openAng);

      // Tapered crossed steel blade passing through pivot (0,0) down to shank
      ctx.fillStyle = side === -1 ? '#DCE6EE' : '#EEF4F9';
      ctx.beginPath();
      ctx.moveTo(-2.4 * scale * side, 7 * scale);
      ctx.lineTo(-3.2 * scale * side, -26 * scale);
      ctx.lineTo(0.8 * scale * side, -33 * scale);
      ctx.lineTo(2.8 * scale * side, 6 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Angled metal shank connecting pivot to outer finger ring
      ctx.strokeStyle = '#3A2F2A';
      ctx.lineWidth = 3.6 * scale;
      ctx.beginPath();
      ctx.moveTo(0, 5 * scale);
      ctx.lineTo(-side * 7.5 * scale, 13 * scale);
      ctx.stroke();

      ctx.lineWidth = Math.max(1.4, 1.7 * scale);

      // Ergonomic terracotta handle ring with REAL hollow finger hole (evenodd)!
      const rx = -side * 10.5 * scale;
      const ry = 19.5 * scale;
      ctx.fillStyle = '#C95E4B';
      ctx.beginPath();
      ctx.ellipse(rx, ry, 6.8 * scale, 9.2 * scale, -side * 0.32, 0, Math.PI * 2);
      ctx.ellipse(rx, ry, 3.4 * scale, 5.2 * scale, -side * 0.32, 0, Math.PI * 2, true);
      ctx.fill('evenodd');

      // Outer & inner ink outlines of finger ring
      ctx.beginPath();
      ctx.ellipse(rx, ry, 6.8 * scale, 9.2 * scale, -side * 0.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(rx, ry, 3.4 * scale, 5.2 * scale, -side * 0.32, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    // Brass center pivot screw
    ctx.fillStyle = '#F2C55C';
    ctx.beginPath();
    ctx.arc(0, -1 * scale, 3.1 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (tool === 'scythe') {
    ctx.fillStyle = '#B98E63';
    ctx.beginPath();
    ctx.roundRect(-3 * scale, -22 * scale, 6 * scale, 54 * scale, 3 * scale);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E4EDF2';
    ctx.beginPath();
    ctx.moveTo(0, -20 * scale);
    ctx.quadraticCurveTo(-28 * scale, -28 * scale, -44 * scale, -10 * scale);
    ctx.quadraticCurveTo(-24 * scale, -18 * scale, 0, -12 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tool === 'treat') {
    // Crisp Hand-Fed Red Farm Apple with Sweet Clover Leaf!
    const bounce = Math.sin(nowMs / 180) * 1.8 * scale;
    ctx.translate(0, bounce);

    // Apple body
    ctx.fillStyle = '#DF5448';
    ctx.beginPath();
    ctx.arc(-3.5 * scale, 2 * scale, 9 * scale, 0, Math.PI * 2);
    ctx.arc(3.5 * scale, 2 * scale, 9 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -6 * scale);
    ctx.bezierCurveTo(-12 * scale, -9 * scale, -15 * scale, 10 * scale, 0, 12 * scale);
    ctx.bezierCurveTo(15 * scale, 10 * scale, 12 * scale, -9 * scale, 0, -6 * scale);
    ctx.fill();
    ctx.stroke();

    // Glossy apple highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-4.5 * scale, -1 * scale, 2.2 * scale, 4.2 * scale, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Stem & fresh clover leaf
    ctx.strokeStyle = '#5D3F2E';
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.moveTo(0, -6 * scale);
    ctx.quadraticCurveTo(1 * scale, -12 * scale, 3 * scale, -14 * scale);
    ctx.stroke();

    ctx.fillStyle = '#73A959';
    ctx.strokeStyle = '#3A2F2A';
    ctx.lineWidth = 1.4 * scale;
    ctx.beginPath();
    ctx.ellipse(6.5 * scale, -10.5 * scale, 5.5 * scale, 3 * scale, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawSheepMishapOverlay(
  ctx: CanvasRenderingContext2D,
  mishap: SheepMishapKind,
  baseW: number,
  baseH: number,
  scale: number,
  nowMs: number
) {
  ctx.save();
  ctx.strokeStyle = '#3A2F2A';
  ctx.lineWidth = Math.max(1.1, 1.4 * scale);

  if (mishap === 'tangled_burrs') {
    // Cute prickly brown burrs & tiny green leaves stuck in the fleece!
    for (const [bx, by] of [
      [-0.18, -0.62],
      [0.02, -0.48],
      [-0.08, -0.34],
      [0.1, -0.66],
    ]) {
      const px = baseW * bx;
      const py = baseH * by;
      ctx.fillStyle = '#8B5A3C';
      ctx.beginPath();
      ctx.arc(px, py, 3.6 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(ang) * 5.6 * scale, py + Math.sin(ang) * 5.6 * scale);
        ctx.stroke();
      }
    }
  } else if (mishap === 'stuck_bush') {
    // Rustling berry bush twigs & leaves wrapping around the wiggling sheep!
    const shake = Math.sin(nowMs / 75) * 2.2 * scale;
    for (const [lx, ly, rot, col] of [
      [-0.28, -0.32, -0.5, '#68935A'],
      [-0.12, -0.22, 0.2, '#7DA86A'],
      [0.14, -0.28, 0.5, '#68935A'],
      [-0.2, -0.5, -0.3, '#D8646E'],
    ] as Array<[number, number, number, string]>) {
      ctx.save();
      ctx.translate(baseW * lx + shake, baseH * ly);
      ctx.rotate(rot);
      ctx.fillStyle = col;
      ctx.beginPath();
      if (col === '#D8646E') {
        ctx.arc(0, 0, 3 * scale, 0, Math.PI * 2);
      } else {
        ctx.ellipse(0, 0, 7 * scale, 4 * scale, 0, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (mishap === 'stuck_mud') {
    // Splash droplets / slush around stuck hooves
    ctx.fillStyle = '#8FB9D8';
    for (const ox of [-0.26, -0.1, 0.08, 0.22]) {
      ctx.beginPath();
      ctx.ellipse(baseW * ox, -2 * scale, 4.5 * scale, 2.2 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (mishap === 'sneezing_cold') {
    // Shiver lines & little sniffle drop near nose
    const dropY = ((nowMs / 700) % 1) * 5 * scale;
    ctx.fillStyle = '#9AD0F5';
    ctx.beginPath();
    ctx.arc(baseW * 0.37, -baseH * 0.5 + dropY, 2.3 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
