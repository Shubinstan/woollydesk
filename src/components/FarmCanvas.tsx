import React, { useEffect, useRef } from 'react';
import { farmSound } from '../audio/soundEngine';
import { nativeBridge } from '../bridge/nativeBridge';
import { SHOP_ITEMS } from '../data/catalog';
import {
  drawContinuousGardenPaths,
  drawFenceSegment,
  drawGrassTuft,
  drawHayFeeder,
  drawStorybookPond,
  drawToolCursor,
  drawWaterTrough,
  getDecorSprite,
  getGroundSprite,
  getHouseSprite,
  getSheepSprite,
  getSprite,
  isReady,
  preloadCoreSprites,
} from '../graphics/assetLoader';
import {
  getActiveSeason,
  getActiveWeather,
  getNightFactor,
  uid,
} from '../simulation/farmEngine';
import {
  BuildModeAction,
  DesktopTool,
  FarmState,
  PlacedObject,
  Season,
  SheepEntity,
  SpiritCloud,
  WeatherKind,
} from '../types/farm';

interface Particle {
  kind: 'leaf' | 'snow' | 'coin' | 'heart' | 'wool' | 'smoke' | 'petal';
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  variant: number;
  text?: string;
}

interface RainDrop {
  layer: number;
  x: number;
  y: number;
  len: number;
  v: number;
}

interface RainSplash {
  x: number;
  y: number;
  t: number;
}

interface SnowFlake {
  layer: number;
  x: number;
  y: number;
  r: number;
  v: number;
  ph: number;
}

export interface FarmCanvasProps {
  stateRef: React.MutableRefObject<FarmState>;
  spiritsRef: React.MutableRefObject<SpiritCloud[]>;
  renderRole: 'full' | 'wallpaper' | 'overlay';
  occluded?: boolean;
  activeTool: DesktopTool;
  buildAction: BuildModeAction;
  selectedSheepId: string | null;
  onSelectSheep: (sheepId: string | null, screenPos?: { x: number; y: number }) => void;
  onPetSheep: (sheepId: string) => void;
  onShearSheep: (sheepId: string, screenX: number, screenY: number) => void;
  onClickObject: (obj: PlacedObject, screenX: number, screenY: number) => void;
  onStateMutated: () => void;
  onHoverInteractiveChange: (interactive: boolean) => void;
  onPushToast: (msg: string) => void;
}

const RAIN_LAYERS = [
  { n: 150, len: [7, 11], w: 0.75, a: 0.4, v: [620, 760] },
  { n: 100, len: [11, 16], w: 0.95, a: 0.58, v: [820, 980] },
  { n: 42, len: [16, 24], w: 1.15, a: 0.74, v: [1050, 1250] },
];
const RAIN_SLANT = 0.16;

const SNOW_LAYERS = [
  { n: 120, r: [1.3, 1.9], a: 0.72, v: [22, 34] },
  { n: 80, r: [2.1, 2.9], a: 0.88, v: [36, 52] },
  { n: 36, r: [3.1, 4.2], a: 1.0, v: [55, 75] },
];

export const FarmCanvas: React.FC<FarmCanvasProps> = ({
  stateRef,
  spiritsRef,
  renderRole,
  occluded = false,
  activeTool,
  buildAction,
  selectedSheepId,
  onSelectSheep,
  onPetSheep,
  onShearSheep,
  onClickObject,
  onStateMutated,
  onHoverInteractiveChange,
  onPushToast,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rainRef = useRef<RainDrop[]>([]);
  const splashesRef = useRef<RainSplash[]>([]);
  const snowRef = useRef<SnowFlake[]>([]);
  const firefliesRef = useRef<Array<{ x: number; y: number; ph: number; sp: number }>>(
    Array.from({ length: 24 }, () => ({
      x: 0.06 + Math.random() * 0.88,
      y: 0.24 + Math.random() * 0.7,
      ph: Math.random() * Math.PI * 2,
      sp: 1.1 + Math.random() * 1.4,
    }))
  );

  const pointerRef = useRef<{
    x: number;
    y: number;
    down: boolean;
    toolAngle: number;
    hoveredSheepId: string | null;
    hoveredObjId: string | null;
    hoveredGateId: string | null;
    fenceStart: { x: number; y: number } | null;
    draggingObjId: string | null;
    lastPathPt: { x: number; y: number } | null;
  }>({
    x: -999,
    y: -999,
    down: false,
    toolAngle: 0,
    hoveredSheepId: null,
    hoveredObjId: null,
    hoveredGateId: null,
    fenceStart: null,
    draggingObjId: null,
    lastPathPt: null,
  });

  const livePropsRef = useRef({
    occluded,
    activeTool,
    buildAction,
    selectedSheepId,
    onSelectSheep,
    onPetSheep,
    onShearSheep,
    onClickObject,
    onStateMutated,
    onHoverInteractiveChange,
    onPushToast,
  });
  livePropsRef.current = {
    occluded,
    activeTool,
    buildAction,
    selectedSheepId,
    onSelectSheep,
    onPetSheep,
    onShearSheep,
    onClickObject,
    onStateMutated,
    onHoverInteractiveChange,
    onPushToast,
  };
  const wakeInteractionRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    preloadCoreSprites(getActiveSeason(stateRef.current));
  }, [stateRef]);

  useEffect(() => {
    wakeInteractionRef.current?.();
  }, [activeTool, buildAction, selectedSheepId, occluded]);

  // Spawn helper for floating particles (capped at 110 to prevent memory growth)
  const spawnParticle = (p: Omit<Particle, 'maxLife'>) => {
    if (particlesRef.current.length >= 110) {
      particlesRef.current.shift();
    }
    particlesRef.current.push({ ...p, maxLife: p.life });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let sleepTimerId = 0;
    let lastTime = performance.now();
    let lastDrawTime = 0;
    let lastInteractionMs = 0;
    let lastHoverHitMs = 0;
    let lastHitboxSyncMs = 0;
    let lastWallpaperKey = '';

    wakeInteractionRef.current = () => {
      lastInteractionMs = performance.now();
      lastWallpaperKey = '';
    };

    // Diagonal hatched shadow pattern cache
    const hatchCanvas = document.createElement('canvas');
    hatchCanvas.width = 8;
    hatchCanvas.height = 8;
    const hctx = hatchCanvas.getContext('2d');
    if (hctx) {
      hctx.strokeStyle = 'rgba(78, 82, 58, 0.42)';
      hctx.lineWidth = 1.8;
      hctx.beginPath();
      hctx.moveTo(-2, 10);
      hctx.lineTo(10, -2);
      hctx.stroke();
    }
    const hatchPattern = ctx.createPattern(hatchCanvas, 'repeat');

    const hitTestEntities = (px: number, py: number, W: number, H: number) => {
      const st = stateRef.current;
      let hitSheep: SheepEntity | null = null;
      let hitObj: PlacedObject | null = null;
      let hitGateId: string | null = null;

      // Check sheep (front-to-back = highest Y first)
      const sortedSheep = [...st.sheep].sort((a, b) => b.y - a.y);
      for (const sh of sortedSheep) {
        const depth = 1 - (1 - sh.y) * 0.25;
        const sw = 0.072 * W * depth * (sh.ageYears < 1 ? 0.68 : 1);
        const shH = sw * 0.76;
        const sx = sh.x * W;
        const sy = sh.y * H;
        if (
          px >= sx - sw * 0.5 &&
          px <= sx + sw * 0.5 &&
          py >= sy - shH * 0.92 &&
          py <= sy + shH * 0.14
        ) {
          hitSheep = sh;
          break;
        }
      }

      if (!hitSheep) {
        // Check gates
        for (const f of st.fences) {
          if (!f.isGate) continue;
          const gx = ((f.x1 + f.x2) / 2) * W;
          const gy = ((f.y1 + f.y2) / 2) * H - 12;
          const gw = Math.max(36, Math.hypot((f.x2 - f.x1) * W, (f.y2 - f.y1) * H) + 12);
          if (Math.abs(px - gx) <= gw * 0.55 && Math.abs(py - gy) <= 24) {
            hitGateId = f.id;
            break;
          }
        }
      }

      if (!hitSheep && !hitGateId) {
        const sortedObjs = [...st.objects].sort((a, b) => b.y - a.y);
        for (const obj of sortedObjs) {
          const cat = SHOP_ITEMS.find((i) => i.id === obj.itemId);
          if (!cat) continue;
          const ow = cat.widthRatio * W;
          const oh = ow * 0.95;
          const ox = obj.x * W;
          const oy = obj.y * H;
          if (
            px >= ox - ow * 0.5 &&
            px <= ox + ow * 0.5 &&
            py >= oy - oh &&
            py <= oy + 10
          ) {
            hitObj = obj;
            break;
          }
        }
      }

      return { hitSheep, hitObj, hitGateId };
    };

    const scheduleNextFrame = (delayMs: number) => {
      if (delayMs <= 18) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        sleepTimerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(renderFrame);
        }, delayMs);
      }
    };

    const syncMacHitboxes = (W: number, H: number, nowMs: number) => {
      if (!nativeBridge.isMacNative() || renderRole !== 'overlay') return;
      if (nowMs - lastHitboxSyncMs < 220) return;
      lastHitboxSyncMs = nowMs;

      const st = stateRef.current;
      const lp = livePropsRef.current;
      const forceAll = lp.activeTool !== 'hand' || lp.buildAction.kind !== 'none';
      const rects: Array<[number, number, number, number]> = [];

      if (!forceAll && st.settings.sheepAboveIcons) {
        for (const sh of st.sheep) {
          const depth = 1 - (1 - sh.y) * 0.25;
          const sw = 0.072 * W * depth * (sh.ageYears < 1 ? 0.68 : 1);
          const shH = sw * 0.78;
          const sx = sh.x * W;
          const sy = sh.y * H;
          rects.push([
            Math.round(sx - sw * 0.52),
            Math.round(sy - shH * 0.94),
            Math.round(sw * 1.04),
            Math.round(shH * 1.08),
          ]);
        }
        for (const f of st.fences) {
          if (!f.isGate) continue;
          const gx = ((f.x1 + f.x2) / 2) * W;
          const gy = ((f.y1 + f.y2) / 2) * H - 12;
          const gw = Math.max(38, Math.hypot((f.x2 - f.x1) * W, (f.y2 - f.y1) * H) + 14);
          rects.push([Math.round(gx - gw * 0.55), Math.round(gy - 24), Math.round(gw * 1.1), 48]);
        }
        for (const obj of st.objects) {
          const cat = SHOP_ITEMS.find((i) => i.id === obj.itemId);
          if (!cat) continue;
          const ow = cat.widthRatio * W;
          const oh = ow * 0.95;
          rects.push([
            Math.round(obj.x * W - ow * 0.5),
            Math.round(obj.y * H - oh),
            Math.round(ow),
            Math.round(oh + 10),
          ]);
        }
        const uiNodes = document.querySelectorAll(
          '.wd-edge-dock, .wd-sheep-card, .wd-floating-win, .wd-build-bar, .wd-hang-star'
        );
        uiNodes.forEach((node) => {
          const r = node.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            rects.push([
              Math.round(r.left - 4),
              Math.round(r.top - 4),
              Math.round(r.width + 8),
              Math.round(r.height + 8),
            ]);
          }
        });
      }

      const hasInput = !!document.querySelector('.wd-sc-name-edit input, .wd-floating-win input');
      nativeBridge.syncNativeHitboxes(rects, forceAll, hasInput);
    };

    const renderFrame = (nowMs: number) => {
      const st = stateRef.current;
      const lp = livePropsRef.current;

      // 0% CPU/GPU fast sleep when paused, tab hidden, or covered by fullscreen/maximized app!
      if (lp.occluded || document.hidden) {
        sleepTimerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(renderFrame);
        }, 750);
        return;
      }

      // Adaptive frame interval for MacBook M1 battery preservation:
      // - 60 FPS during active mouse/tool interaction (for 2.5s)
      // - 24 FPS during normal daytime background desktop life
      // - 14 FPS during calm nighttime sleep
      // - 2 FPS idle check when farm is explicitly paused
      const recentlyInteracted =
        nowMs - lastInteractionMs < 2500 ||
        lp.activeTool !== 'hand' ||
        lp.buildAction.kind !== 'none' ||
        particlesRef.current.length > 0;
      const checkSeason = getActiveSeason(st);
      const checkWeather = getActiveWeather(st, checkSeason);
      const checkNight = getNightFactor(st) > 0.65;
      const hasPrecip = checkWeather === 'rain' || checkWeather === 'storm' || checkWeather === 'snow';

      const targetIntervalMs = st.paused
        ? 500
        : recentlyInteracted
        ? 16
        : hasPrecip
        ? 33
        : checkNight
        ? 70
        : 40;

      if (nowMs - lastDrawTime < targetIntervalMs - 2) {
        scheduleNextFrame(Math.max(8, targetIntervalMs - (nowMs - lastDrawTime)));
        return;
      }

      const dt = Math.min(0.08, (nowMs - lastTime) / 1000);
      lastTime = nowMs;
      lastDrawTime = nowMs;

      const rect = canvas.getBoundingClientRect();
      const W = rect.width;
      const H = rect.height;
      if (W < 10 || H < 10) {
        scheduleNextFrame(250);
        return;
      }

      syncMacHitboxes(W, H, nowMs);

      // In split native macOS mode:
      // - 'wallpaper' (below Finder desktop icons!) renders ground, pond, paths, grass, piles, fences, trees & houses
      //   so NO tree, fence, pond, or cottage EVER covers or obscures ANY desktop icon or label!
      // - 'overlay' (above Finder desktop icons) renders ONLY roaming sheep (when sheepAboveIcons=true), tool cursor & particles!
      // - 'full' (simulator/web preview) renders everything on one canvas.
      const drawTerrainAndWorld = renderRole === 'full' || renderRole === 'wallpaper';
      const drawSheepAndFx =
        renderRole === 'full' ||
        (renderRole === 'overlay' && st.settings.sheepAboveIcons) ||
        (renderRole === 'wallpaper' && !st.settings.sheepAboveIcons);

      // Slow-cadence throttle for background wallpaper layer when sheep are on the overlay
      if (renderRole === 'wallpaper' && st.settings.sheepAboveIcons) {
        const worldSig = `${W}x${H}_${checkSeason}_${Math.round(getNightFactor(st) * 20)}_${st.paths.length}_${st.objects.length}_${st.fences.map((f) => f.gateOpen).join('')}_${st.piles.length}_${Math.floor(nowMs / 3000)}`;
        if (worldSig === lastWallpaperKey) {
          scheduleNextFrame(850);
          return;
        }
        lastWallpaperKey = worldSig;
      }

      const maxDpr = renderRole === 'wallpaper' ? 1.5 : 2;
      const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const nowDate = new Date();
      const season: Season = getActiveSeason(st, nowDate);
      const weather: WeatherKind = getActiveWeather(st, season);
      const nightFactor = getNightFactor(st, nowDate);
      const isNight = nightFactor > 0.55;
      const unitScale = Math.max(0.65, W / 1440);

      // ── 1. Clean Watercolor Ground, Organic Pond & Continuous Sandy Paths ──
      if (drawTerrainAndWorld) {
        const groundImg = getGroundSprite(season, isNight);
        if (isReady(groundImg)) {
          const k = Math.max(W / groundImg.naturalWidth, H / groundImg.naturalHeight);
          const dw = groundImg.naturalWidth * k;
          const dh = groundImg.naturalHeight * k;
          ctx.drawImage(groundImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
        } else {
          ctx.fillStyle =
            season === 'winter'
              ? '#DDE4E8'
              : season === 'autumn'
              ? '#D5C28A'
              : season === 'spring'
              ? '#C8D39E'
              : '#D3D4A9';
          ctx.fillRect(0, 0, W, H);
        }

        // Rich atmospheric twilight tint (never muddy grey — keeps icons & sheep crisp!)
        if (nightFactor > 0.02) {
          ctx.fillStyle = `rgba(32, 42, 78, ${(nightFactor * 0.48).toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);

          // Soft ambient lantern/pasture warmth around the sheep pen at night
          const penGlow = ctx.createRadialGradient(
            W * 0.32,
            H * 0.68,
            10,
            W * 0.32,
            H * 0.68,
            W * 0.22
          );
          penGlow.addColorStop(0, `rgba(255, 222, 148, ${(nightFactor * 0.16).toFixed(3)})`);
          penGlow.addColorStop(1, 'rgba(255, 222, 148, 0)');
          ctx.fillStyle = penGlow;
          ctx.fillRect(0, 0, W, H);
        }

        // Smooth continuous sandy garden paths (no separated stepping-stone circles!)
        drawContinuousGardenPaths(ctx, st.paths, W, H, season, unitScale, isNight);

        // Organic hand-drawn storybook lagoon pond (single pond, crisp colors!)
        drawStorybookPond(
          ctx,
          st.pond.x * W,
          st.pond.y * H,
          st.pond.rx * W,
          st.pond.ry * H,
          season,
          unitScale,
          isNight
        );
      }

      if (!drawTerrainAndWorld && !drawSheepAndFx) {
        scheduleNextFrame(1000);
        return;
      }

      // ── 3. Y-Sorted 2.5D Render List ──
      const drawables: Array<{ y: number; draw: () => void }> = [];

      if (drawTerrainAndWorld) {
      // Grass tufts
      const swayBase = st.paused ? 0 : nowMs / 950;
      for (const g of st.grass) {
        const gy = g.y * H;
        drawables.push({
          y: gy - 4,
          draw: () =>
            drawGrassTuft(
              ctx,
              g.x * W,
              gy,
              g.growth,
              g.variant,
              season,
              swayBase + g.x * 11 + g.y * 7,
              unitScale,
              isNight
            ),
        });
      }

      // Leaf piles & Snow drifts
      for (const p of st.piles) {
        const py = p.y * H;
        drawables.push({
          y: py,
          draw: () => {
            const img = getSprite(
              `${p.kind === 'leaves' ? 'leaves' : 'drift'}_${p.variant}.webp`
            );
            if (!isReady(img)) return;
            const pw = 92 * unitScale * (0.45 + 0.55 * Math.max(0.1, p.amount));
            const ph = (pw * img.naturalHeight) / img.naturalWidth;
            ctx.save();
            ctx.globalAlpha = Math.max(0.3, p.amount) * (isNight ? 0.86 : 1);
            ctx.drawImage(img, p.x * W - pw / 2, py - ph * 0.78, pw, ph);
            ctx.restore();
          },
        });
      }

      // Fences & Gates
      for (const f of st.fences) {
        const midY = ((f.y1 + f.y2) / 2) * H;
        drawables.push({
          y: midY,
          draw: () =>
            drawFenceSegment(
              ctx,
              f.x1 * W,
              f.y1 * H,
              f.x2 * W,
              f.y2 * H,
              f.style,
              f.isGate,
              f.gateOpen,
              unitScale,
              isNight
            ),
        });
      }

      // Placed Objects (Buildings, Utilities, Decor, Holiday)
      for (const obj of st.objects) {
        const cat = SHOP_ITEMS.find((i) => i.id === obj.itemId);
        if (!cat) continue;
        const ox = obj.x * W;
        const oy = obj.y * H;

        drawables.push({
          y: oy,
          draw: () => {
            const bounce =
              obj.animUntil && obj.animUntil > nowMs
                ? Math.sin(((obj.animUntil - nowMs) / 700) * Math.PI * 3) * 0.045
                : 0;

            if (obj.itemId === 'waterTrough') {
              drawWaterTrough(
                ctx,
                ox,
                oy,
                unitScale * (1 + bounce),
                obj.supply ?? 80,
                !!obj.frozen,
                isNight
              );
              return;
            }
            if (obj.itemId === 'hayFeeder') {
              drawHayFeeder(ctx, ox, oy, unitScale * (1 + bounce), obj.supply ?? 10, isNight);
              return;
            }

            let img: HTMLImageElement;
            if (obj.category === 'building' || obj.itemId === 'lantern') {
              img = getHouseSprite(obj.itemId, season, isNight);
            } else if (
              obj.itemId === 'decor_tree' ||
              obj.itemId === 'decor_blossomTree' ||
              obj.itemId === 'decor_bush'
            ) {
              img = getDecorSprite(obj.itemId, season);
            } else if (obj.category === 'holiday') {
              img = getSprite(
                isNight && cat.glowsAtNight ? `${obj.itemId}_night.webp` : `${obj.itemId}.webp`
              );
            } else {
              img = getSprite(cat.spriteKey);
            }

            if (!isReady(img)) return;
            const dw = cat.widthRatio * W * (1 + bounce);
            const dh = (dw * img.naturalHeight) / img.naturalWidth;

            ctx.save();
            if (isNight && cat.glowsAtNight) {
              const haloR = obj.itemId === 'lantern' ? dw * 2.2 : dw * 0.95;
              const grad = ctx.createRadialGradient(
                ox,
                oy - dh * 0.45,
                2,
                ox,
                oy - dh * 0.45,
                haloR
              );
              grad.addColorStop(0, 'rgba(255, 222, 138, 0.48)');
              grad.addColorStop(1, 'rgba(255, 222, 138, 0)');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(ox, oy - dh * 0.45, haloR, 0, Math.PI * 2);
              ctx.fill();
            } else if (isNight && !cat.glowsAtNight) {
              ctx.globalAlpha = 0.88;
            }

            ctx.translate(ox, oy);
            if (obj.flipped) ctx.scale(-1, 1);
            ctx.drawImage(img, -dw / 2, -dh * 0.94, dw, dh);
            ctx.restore();
          },
        });
      }
      } // end if (drawTerrainAndWorld)

      // Sheep Entities (high contrast even at night so they never merge into background!)
      if (drawSheepAndFx) {
      for (const sh of st.sheep) {
        const sy = sh.y * H;
        drawables.push({
          y: sy,
          draw: () => {
            const isLamb = sh.ageYears < 1.0;
            const depth = 1 - (1 - sh.y) * 0.25;
            let pose: Parameters<typeof getSheepSprite>[4] = 'idle';
            if (sh.hopTimer > 0) pose = 'jump';
            else if (sh.activity === 'sleep') pose = 'sleep';
            else if (
              sh.activity === 'walk' ||
              sh.activity === 'tag' ||
              sh.activity === 'shelter'
            ) {
              pose = `walk${sh.animFrame % 4}` as 'walk0' | 'walk1' | 'walk2' | 'walk3';
            } else if (sh.activity === 'graze' || sh.activity === 'drink') {
              pose = `graze${sh.animFrame % 2}` as 'graze0' | 'graze1';
            } else if (sh.activity === 'happy') {
              pose = 'happy';
            }

            const { img, syntheticWalkBob, scaleFactor } = getSheepSprite(
              sh.color,
              isLamb,
              sh.wool,
              sh.sweater,
              pose
            );
            if (!isReady(img)) return;

            const baseW = 0.072 * W * depth * scaleFactor;
            const baseH = (baseW * img.naturalHeight) / img.naturalWidth;
            const sx = sh.x * W;
            const hopOffset =
              sh.hopTimer > 0
                ? Math.sin((sh.hopTimer / 0.62) * Math.PI) * 18 * unitScale
                : syntheticWalkBob && !st.paused
                ? Math.abs(Math.sin(nowMs / 120)) * 3.5 * unitScale
                : 0;

            // Selection golden ring under selected sheep (matches shot_3.webp!)
            if (lp.selectedSheepId === sh.id) {
              ctx.save();
              ctx.strokeStyle = '#E6B64E';
              ctx.lineWidth = 2.4 * unitScale;
              ctx.beginPath();
              ctx.ellipse(sx, sy - 2 * unitScale, baseW * 0.44, baseW * 0.13, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            // Signature diagonal-hatched oval shadow underneath sheep
            if (hatchPattern) {
              ctx.save();
              ctx.fillStyle = hatchPattern;
              ctx.beginPath();
              ctx.ellipse(sx, sy - 1 * unitScale, baseW * 0.36, baseW * 0.1, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }

            // Sheep sprite (0 CSS filters = blazing fast hardware drawImage!)
            ctx.save();
            if (isNight) ctx.globalAlpha = 0.96;
            ctx.translate(sx, sy - hopOffset);
            if (sh.dir < 0) ctx.scale(-1, 1);
            ctx.drawImage(img, -baseW * 0.48, -baseH * 0.9, baseW, baseH);
            ctx.restore();

            // Orange "!" Alert Marker if sheep needs care, OR Mood Bubble, OR Hover Name Pill
            const needsHelp = sh.food < 18 || sh.water < 18 || sh.health < 45;
            const isHovered = pointerRef.current.hoveredSheepId === sh.id;

            if (needsHelp) {
              const bx = sx;
              const by = sy - baseH * 0.96 - hopOffset;
              ctx.save();
              ctx.fillStyle = '#E57A3C';
              ctx.strokeStyle = '#3A2F2A';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.arc(bx, by, 10 * unitScale, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#FFF';
              ctx.font = `800 ${Math.round(13 * unitScale)}px Nunito, sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('!', bx, by + 0.5);
              ctx.restore();
            } else if (st.settings.showMoodBubbles && sh.moodBubble) {
              const bx = sx;
              const by = sy - baseH * 0.98 - hopOffset;
              ctx.save();
              ctx.fillStyle = '#FBF8F1';
              ctx.strokeStyle = '#3A2F2A';
              ctx.lineWidth = 1.7;
              ctx.beginPath();
              ctx.roundRect(bx - 16 * unitScale, by - 11 * unitScale, 32 * unitScale, 22 * unitScale, 10 * unitScale);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = sh.moodBubble === '♥' ? '#D65B66' : '#3A2F2A';
              ctx.font = `700 ${Math.round(12 * unitScale)}px Nunito, sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(sh.moodBubble, bx, by + 0.5);
              ctx.restore();
            }

            if (st.settings.showNamesOnHover && isHovered && lp.selectedSheepId !== sh.id) {
              const ny = sy - baseH * 0.98 - hopOffset - (sh.moodBubble ? 24 * unitScale : 0);
              ctx.save();
              ctx.font = `700 ${Math.round(13 * unitScale)}px Nunito, sans-serif`;
              const tw = ctx.measureText(sh.name).width;
              const pw = tw + 18 * unitScale;
              const ph = 22 * unitScale;
              ctx.fillStyle = '#FBF8F1';
              ctx.strokeStyle = '#3A2F2A';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.roundRect(sx - pw / 2, ny - ph / 2, pw, ph, 999);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#3A2F2A';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(sh.name, sx, ny + 0.5);
              ctx.restore();
            }
          },
        });
      }
      } // end if (drawSheepAndFx)

      drawables.sort((a, b) => a.y - b.y);
      for (const item of drawables) {
        item.draw();
      }

      const drawForegroundFx =
        drawSheepAndFx ||
        (renderRole === 'overlay' && (lp.buildAction.kind !== 'none' || lp.activeTool !== 'hand'));

      if (drawForegroundFx) {
      // ── 4. Spirit Clouds (gentle old age farewell) ──
      if (spiritsRef.current.length > 0) {
        const spiritImg = getSprite('sheep_spirit.webp');
        for (const sp of spiritsRef.current) {
          sp.y -= dt * 0.035;
          sp.alpha -= dt * 0.14;
          if (isReady(spiritImg) && sp.alpha > 0) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, sp.alpha);
            const sw = 105 * unitScale;
            const shH = (sw * spiritImg.naturalHeight) / spiritImg.naturalWidth;
            ctx.drawImage(spiritImg, sp.x * W - sw / 2, sp.y * H - shH / 2, sw, shH);
            ctx.restore();
          }
        }
        spiritsRef.current = spiritsRef.current.filter((s) => s.alpha > 0);
      }

      // ── 5. Build Mode Ghost Preview ──
      const ptr = pointerRef.current;
      const curBuild = lp.buildAction;
      if (ptr.x > 0 && curBuild.kind !== 'none') {
        if (curBuild.kind === 'place') {
          const cat = SHOP_ITEMS.find((i) => i.id === curBuild.itemId);
          if (cat) {
            ctx.save();
            ctx.globalAlpha = 0.68;
            if (curBuild.itemId === 'waterTrough') {
              drawWaterTrough(ctx, ptr.x, ptr.y, unitScale, 80, false, false);
            } else if (curBuild.itemId === 'hayFeeder') {
              drawHayFeeder(ctx, ptr.x, ptr.y, unitScale, 12, false);
            } else {
              const img =
                curBuild.category === 'building'
                  ? getHouseSprite(curBuild.itemId, season, isNight)
                  : getSprite(cat.spriteKey);
              if (isReady(img)) {
                const dw = cat.widthRatio * W;
                const dh = (dw * img.naturalHeight) / img.naturalWidth;
                ctx.drawImage(img, ptr.x - dw / 2, ptr.y - dh * 0.94, dw, dh);
              }
            }
            ctx.restore();
          }
        } else if (curBuild.kind === 'fence' && ptr.fenceStart) {
          ctx.save();
          ctx.globalAlpha = 0.75;
          drawFenceSegment(
            ctx,
            ptr.fenceStart.x,
            ptr.fenceStart.y,
            ptr.x,
            ptr.y,
            curBuild.style,
            curBuild.isGate,
            false,
            unitScale,
            false
          );
          ctx.restore();
        }
      }

      // ── 6. Weather FX: Rain, Snow, Night Fireflies & Drifting Clouds ──
      if (!st.paused && (weather === 'rain' || weather === 'storm')) {
        ctx.fillStyle = weather === 'storm' ? 'rgba(42, 50, 84, 0.22)' : 'rgba(60, 72, 110, 0.12)';
        ctx.fillRect(0, 0, W, H);
        const densityScale = Math.max(0.5, W / 1200);
        if (rainRef.current.length === 0) {
          RAIN_LAYERS.forEach((l, L) => {
            for (let i = 0; i < l.n * densityScale; i++) {
              rainRef.current.push({
                layer: L,
                x: Math.random() * (W + H * RAIN_SLANT),
                y: Math.random() * H,
                len: l.len[0] + Math.random() * (l.len[1] - l.len[0]),
                v: l.v[0] + Math.random() * (l.v[1] - l.v[0]),
              });
            }
          });
        }
        ctx.lineCap = 'round';
        RAIN_LAYERS.forEach((l, L) => {
          ctx.strokeStyle = `rgba(225, 236, 245, ${l.a})`;
          ctx.lineWidth = l.w;
          ctx.beginPath();
          for (const d of rainRef.current) {
            if (d.layer !== L) continue;
            d.y += d.v * dt;
            d.x -= d.v * dt * RAIN_SLANT;
            if (d.y - d.len > H || d.x < -20) {
              if (L > 0 && splashesRef.current.length < 55 && Math.random() < 0.45) {
                splashesRef.current.push({
                  x: d.x,
                  y: H * (0.35 + Math.random() * 0.6),
                  t: 0,
                });
              }
              d.x = Math.random() * (W + H * RAIN_SLANT);
              d.y = -Math.random() * 40;
            }
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x + d.len * RAIN_SLANT, d.y - d.len);
          }
          ctx.stroke();
        });
        ctx.lineWidth = 0.85;
        for (const sp of splashesRef.current) {
          sp.t += dt;
          const k = sp.t / 0.35;
          ctx.strokeStyle = `rgba(225, 236, 245, ${0.55 * (1 - k)})`;
          ctx.beginPath();
          ctx.ellipse(sp.x, sp.y, 1 + k * 5, 0.5 + k * 1.6, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        splashesRef.current = splashesRef.current.filter((s) => s.t < 0.35);
      } else {
        rainRef.current = [];
        splashesRef.current = [];
      }

      if (!st.paused && weather === 'snow') {
        const densityScale = Math.max(0.5, W / 1200);
        if (snowRef.current.length === 0) {
          SNOW_LAYERS.forEach((l, L) => {
            for (let i = 0; i < l.n * densityScale; i++) {
              snowRef.current.push({
                layer: L,
                x: Math.random() * (W + 40) - 20,
                y: Math.random() * H,
                r: l.r[0] + Math.random() * (l.r[1] - l.r[0]),
                v: l.v[0] + Math.random() * (l.v[1] - l.v[0]),
                ph: Math.random() * Math.PI * 2,
              });
            }
          });
        }
        SNOW_LAYERS.forEach((l, L) => {
          ctx.fillStyle = `rgba(255, 255, 255, ${l.a})`;
          ctx.strokeStyle = `rgba(120, 140, 170, ${l.a * 0.42})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          for (const f of snowRef.current) {
            if (f.layer !== L) continue;
            f.ph += dt * 1.3;
            f.y += f.v * dt;
            f.x += (Math.sin(f.ph) * 9 - 6) * dt;
            if (f.y - f.r > H || f.x < -12) {
              f.x = Math.random() * (W + 40) - 20;
              f.y = -6;
            }
            ctx.moveTo(f.x + f.r, f.y);
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          }
          ctx.fill();
          ctx.stroke();
        });
      } else {
        snowRef.current = [];
      }

      // Night Fireflies
      if (isNight && weather !== 'rain' && weather !== 'storm' && weather !== 'snow') {
        for (const ff of firefliesRef.current) {
          if (!st.paused) {
            ff.ph += dt * ff.sp;
            ff.x += Math.sin(ff.ph * 0.7) * 0.004 * dt;
            ff.y += Math.cos(ff.ph * 0.9) * 0.004 * dt;
          }
          const glowAlpha = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(ff.ph * 1.8));
          const fx = ff.x * W;
          const fy = ff.y * H;
          ctx.save();
          ctx.globalAlpha = glowAlpha * nightFactor;
          const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, 8 * unitScale);
          g.addColorStop(0, '#FFF8B8');
          g.addColorStop(1, 'rgba(248, 243, 176, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(fx, fy, 8 * unitScale, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFBE0';
          ctx.beginPath();
          ctx.arc(fx, fy, 2.2 * unitScale, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // ── 7. Action Particles (Hearts, Swept Leaves, Snow Crystals, Coins, Wool, Smoke) ──
      for (const p of particlesRef.current) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        if (p.kind === 'leaf') {
          p.vy += 140 * dt;
          p.vx *= 0.97;
        } else if (p.kind === 'snow') {
          p.vy += 520 * dt;
          p.vx *= 0.97;
        } else if (p.kind === 'wool' || p.kind === 'petal') {
          p.vy += 120 * dt;
        }

        const alpha = Math.max(0, Math.min(1, p.life / Math.min(0.45, p.maxLife)));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);

        if (p.kind === 'heart') {
          const hImg = getSprite('heart.webp');
          if (isReady(hImg)) {
            const s = 24 * unitScale;
            ctx.drawImage(hImg, -s / 2, -s / 2, s, s);
          }
        } else if (p.kind === 'leaf') {
          ctx.rotate(p.rot);
          const lImg = getSprite(`leaf_${p.variant % 3}.webp`);
          if (isReady(lImg)) {
            const s = 22 * unitScale;
            ctx.drawImage(lImg, -s / 2, -s / 2, s, (s * lImg.naturalHeight) / lImg.naturalWidth);
          }
        } else if (p.kind === 'snow') {
          ctx.rotate(p.rot);
          ctx.strokeStyle = '#9DB2CC';
          ctx.lineWidth = 2;
          for (let a = 0; a < 3; a++) {
            ctx.rotate(Math.PI / 3);
            ctx.beginPath();
            ctx.moveTo(-7 * unitScale, 0);
            ctx.lineTo(7 * unitScale, 0);
            ctx.stroke();
          }
        } else if (p.kind === 'coin') {
          ctx.fillStyle = '#F6CF6A';
          ctx.strokeStyle = '#3A2F2A';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 11 * unitScale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (p.text) {
            ctx.fillStyle = '#3A2F2A';
            ctx.font = `800 ${Math.round(14 * unitScale)}px Grandstander, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(p.text, 0, -16 * unitScale);
          }
        } else if (p.kind === 'wool') {
          ctx.fillStyle = '#FBF8F1';
          ctx.strokeStyle = '#3A2F2A';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, 7 * unitScale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (p.text) {
            ctx.fillStyle = '#FBF8F1';
            ctx.beginPath();
            ctx.roundRect(-34, -34, 68, 22, 999);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#3A2F2A';
            ctx.font = `700 12px Nunito, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(p.text, 0, -23);
          }
        } else if (p.kind === 'smoke') {
          ctx.fillStyle = 'rgba(218, 214, 206, 0.85)';
          ctx.beginPath();
          ctx.arc(0, 0, (6 + (1 - p.life / p.maxLife) * 8) * unitScale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0);

      // ── 8. Active Interactive Tool Cursor ──
      if (lp.activeTool !== 'hand' && ptr.x > -100 && lp.buildAction.kind === 'none') {
        drawToolCursor(
          ctx,
          lp.activeTool,
          ptr.x,
          ptr.y,
          ptr.down,
          ptr.toolAngle,
          unitScale,
          nowMs
        );
      }
      } // end if (drawForegroundFx)

      scheduleNextFrame(targetIntervalMs);
    };

    rafId = requestAnimationFrame(renderFrame);

    // ── Pointer & Tool Interactions ──
    const applyDragTool = (x: number, y: number, dx: number, dy: number) => {
      const st = stateRef.current;
      const lp = livePropsRef.current;
      const curTool = lp.activeTool;
      const curBuild = lp.buildAction;
      const rect = canvas.getBoundingClientRect();
      const W = rect.width;
      const H = rect.height;
      const moved = Math.hypot(dx, dy);
      if (moved < 0.5) return;

      if (curBuild.kind === 'path') {
        const nx = x / W;
        const ny = y / H;
        const last = pointerRef.current.lastPathPt;
        if (!last || Math.hypot(nx - last.x, ny - last.y) > 0.014) {
          // Deduplicate overlapping path dots & cap at 800 points for constant memory
          if (!st.paths.some((pt) => Math.hypot(pt.x - nx, pt.y - ny) < 0.009)) {
            if (st.paths.length >= 800) st.paths.shift();
            st.paths.push({ x: nx, y: ny, r: 0.014 });
          }
          pointerRef.current.lastPathPt = { x: nx, y: ny };
          lp.onStateMutated();
        }
        return;
      }

      if (curTool === 'broom' || curTool === 'shovel') {
        const wantKind = curTool === 'broom' ? 'leaves' : 'snow';
        const reach = Math.max(38, W * 0.05);
        let changed = false;
        for (const p of st.piles) {
          if (p.kind !== wantKind) continue;
          const cx = p.x * W;
          const cy = p.y * H;
          if (Math.hypot(cx - x, (cy - y) * 1.3) > reach) continue;
          p.amount -= moved * 0.0065;
          changed = true;
          if (curTool === 'broom') farmSound.sweep();
          else farmSound.crunch();

          for (let k = 0; k < 2; k++) {
            if (curTool === 'broom') {
              spawnParticle({
                kind: 'leaf',
                x: cx + (Math.random() - 0.5) * 26,
                y: cy - 6,
                vx: dx * 8 + (Math.random() - 0.5) * 70,
                vy: dy * 8 - 45 - Math.random() * 55,
                rot: Math.random() * 6,
                vrot: (Math.random() - 0.5) * 10,
                life: 1.15,
                variant: Math.floor(Math.random() * 3),
              });
            } else {
              const side = cx < W / 2 ? -1 : 1;
              spawnParticle({
                kind: 'snow',
                x: cx,
                y: cy - 8,
                vx: side * (160 + Math.random() * 150),
                vy: -200 - Math.random() * 110,
                rot: 0,
                vrot: (Math.random() - 0.5) * 7,
                life: 1.25,
                variant: k,
              });
            }
          }

          if (p.amount <= 0.02) {
            p.amount = 0;
            if (p.hasHiddenCoin) {
              st.coins += 1;
              farmSound.coin();
              spawnParticle({
                kind: 'coin',
                x: cx,
                y: cy - 12,
                vx: 0,
                vy: -45,
                rot: 0,
                vrot: 0,
                life: 1.35,
                variant: 0,
                text: '+1',
              });
            }
          }
        }
        if (changed) {
          st.piles = st.piles.filter((p) => p.amount > 0);
          lp.onStateMutated();
        }
      } else if (curTool === 'scythe') {
        const reach = Math.max(36, W * 0.045);
        let mowed = 0;
        for (const g of st.grass) {
          if (g.growth < 0.48) continue;
          const gx = g.x * W;
          const gy = g.y * H;
          if (Math.hypot(gx - x, gy - y) <= reach) {
            g.growth = 0.16;
            mowed += 1;
          }
        }
        if (mowed > 0) {
          farmSound.sweep();
          st.hayStored += mowed;
          lp.onStateMutated();
        }
      } else if (curTool === 'shears') {
        const { hitSheep } = hitTestEntities(x, y, W, H);
        if (hitSheep && hitSheep.ageYears >= 1 && hitSheep.wool >= 50) {
          lp.onShearSheep(hitSheep.id, x, y);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (renderRole === 'wallpaper' && stateRef.current.settings.sheepAboveIcons) return;
      const now = performance.now();
      lastInteractionMs = now;
      const lp = livePropsRef.current;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const ptr = pointerRef.current;
      const dx = x - ptr.x;
      const dy = y - ptr.y;
      ptr.x = x;
      ptr.y = y;
      ptr.toolAngle += (Math.max(-0.48, Math.min(0.48, dx * 0.028)) - ptr.toolAngle) * 0.3;

      if (ptr.draggingObjId && ptr.down) {
        const obj = stateRef.current.objects.find((o) => o.id === ptr.draggingObjId);
        if (obj) {
          obj.x = Math.min(0.95, Math.max(0.05, x / rect.width));
          obj.y = Math.min(0.95, Math.max(0.22, y / rect.height));
          lp.onStateMutated();
        }
        return;
      }

      if (ptr.down) {
        applyDragTool(x, y, dx, dy);
      }

      // Throttle hover entity hit-testing to 30 Hz so mouse movement consumes ~0% CPU
      if (now - lastHoverHitMs < 32) return;
      lastHoverHitMs = now;

      const { hitSheep, hitObj, hitGateId } = hitTestEntities(x, y, rect.width, rect.height);
      ptr.hoveredSheepId = hitSheep?.id ?? null;
      ptr.hoveredObjId = hitObj?.id ?? null;
      ptr.hoveredGateId = hitGateId;

      if (nativeBridge.isNativeDesktop()) {
        const domEl = document.elementFromPoint(e.clientX, e.clientY);
        const overUi = !!domEl?.closest(
          '.wd-edge-dock, .wd-sheep-card, .wd-floating-win, .wd-build-bar, .wd-hang-star, .wd-mac-menubar, .wd-cloud-popover'
        );
        const interactive =
          overUi ||
          lp.activeTool !== 'hand' ||
          lp.buildAction.kind !== 'none' ||
          !!hitSheep ||
          !!hitObj ||
          !!hitGateId;
        lp.onHoverInteractiveChange(interactive);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      lastInteractionMs = performance.now();
      const lp = livePropsRef.current;
      const curTool = lp.activeTool;
      const curBuild = lp.buildAction;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const W = rect.width;
      const H = rect.height;
      const st = stateRef.current;
      const ptr = pointerRef.current;
      ptr.down = true;
      ptr.x = x;
      ptr.y = y;
      ptr.lastPathPt = null;

      // Build Mode handling
      if (curBuild.kind === 'place') {
        const cat = SHOP_ITEMS.find((i) => i.id === curBuild.itemId);
        if (cat) {
          if (st.coins < cat.priceCoins) {
            lp.onPushToast('Not enough coins!');
            return;
          }
          st.coins -= cat.priceCoins;
          st.objects.push({
            id: uid('obj'),
            itemId: cat.id,
            category: cat.category,
            x: Math.min(0.95, Math.max(0.05, x / W)),
            y: Math.min(0.95, Math.max(0.22, y / H)),
            supply: cat.id === 'waterTrough' ? 90 : cat.id === 'hayFeeder' ? 12 : undefined,
            animUntil: performance.now() + 700,
          });
          farmSound.chime();
          lp.onStateMutated();
        }
        return;
      }

      if (curBuild.kind === 'fence') {
        ptr.fenceStart = { x, y };
        return;
      }

      if (curBuild.kind === 'path') {
        st.paths.push({ x: x / W, y: y / H, r: 0.014 });
        ptr.lastPathPt = { x: x / W, y: y / H };
        lp.onStateMutated();
        return;
      }

      if (curBuild.kind === 'move') {
        const { hitObj } = hitTestEntities(x, y, W, H);
        if (hitObj) {
          ptr.draggingObjId = hitObj.id;
        }
        return;
      }

      if (curBuild.kind === 'erase') {
        const { hitObj, hitGateId } = hitTestEntities(x, y, W, H);
        if (hitObj) {
          const cat = SHOP_ITEMS.find((i) => i.id === hitObj.itemId);
          if (cat) st.coins += Math.round(cat.priceCoins * 0.5);
          st.objects = st.objects.filter((o) => o.id !== hitObj.id);
          lp.onStateMutated();
          return;
        }
        if (hitGateId) {
          st.fences = st.fences.filter((f) => f.id !== hitGateId);
          lp.onStateMutated();
          return;
        }
        // Erase nearest fence or path point
        const nx = x / W;
        const ny = y / H;
        const fenceIdx = st.fences.findIndex(
          (f) => Math.hypot((f.x1 + f.x2) / 2 - nx, (f.y1 + f.y2) / 2 - ny) < 0.055
        );
        if (fenceIdx >= 0) {
          st.fences.splice(fenceIdx, 1);
          lp.onStateMutated();
          return;
        }
        const beforePaths = st.paths.length;
        st.paths = st.paths.filter((pt) => Math.hypot(pt.x - nx, pt.y - ny) > 0.032);
        if (st.paths.length !== beforePaths) lp.onStateMutated();
        return;
      }

      // Active tool single click
      if (curTool === 'shears') {
        const { hitSheep } = hitTestEntities(x, y, W, H);
        if (hitSheep && hitSheep.ageYears >= 1 && hitSheep.wool >= 50) {
          lp.onShearSheep(hitSheep.id, x, y);
          spawnParticle({
            kind: 'wool',
            x,
            y: y - 24,
            vx: 0,
            vy: -35,
            rot: 0,
            vrot: 0,
            life: 1.2,
            variant: 0,
            text: `+${hitSheep.wool >= 85 ? 5 : 3} wool`,
          });
        }
        return;
      }

      if (curTool !== 'hand') {
        applyDragTool(x, y, 4, 4);
        return;
      }

      // Hand pointer mode: Sheep, Gate, or Building
      const { hitSheep, hitObj, hitGateId } = hitTestEntities(x, y, W, H);
      if (hitSheep) {
        if (lp.selectedSheepId === hitSheep.id) {
          // Second click pets the sheep! (matches WoollyDesk guide: "Click a sheep to meet it. Click again to pet it.")
          lp.onPetSheep(hitSheep.id);
          spawnParticle({
            kind: 'heart',
            x: hitSheep.x * W,
            y: hitSheep.y * H - 45,
            vx: (Math.random() - 0.5) * 18,
            vy: -52,
            rot: 0,
            vrot: 0,
            life: 1.25,
            variant: 0,
          });
        } else {
          lp.onSelectSheep(hitSheep.id, { x: hitSheep.x * W, y: hitSheep.y * H });
        }
        return;
      }

      lp.onSelectSheep(null);

      if (hitGateId) {
        const seg = st.fences.find((f) => f.id === hitGateId);
        if (seg) {
          seg.gateOpen = !seg.gateOpen;
          farmSound.snip();
          lp.onStateMutated();
        }
        return;
      }

      if (hitObj) {
        hitObj.animUntil = performance.now() + 700;
        // Micro-animation particles matching home.html!
        if (hitObj.itemId === 'tradingPost') {
          farmSound.coin();
          for (let i = 0; i < 4; i++) {
            spawnParticle({
              kind: 'coin',
              x: hitObj.x * W + (i - 1.5) * 12,
              y: hitObj.y * H - 35,
              vx: (i - 1.5) * 24,
              vy: -55,
              rot: 0,
              vrot: 0,
              life: 1.0,
              variant: i,
            });
          }
        } else if (hitObj.itemId === 'woolStorage') {
          for (let i = 0; i < 3; i++) {
            spawnParticle({
              kind: 'wool',
              x: hitObj.x * W + (i - 1) * 14,
              y: hitObj.y * H - 25,
              vx: (i - 1) * 20,
              vy: -40,
              rot: 0,
              vrot: 0,
              life: 1.0,
              variant: i,
            });
          }
        } else if (
          hitObj.itemId === 'logCabin' ||
          hitObj.itemId === 'whiteHata' ||
          hitObj.itemId === 'paintedHata'
        ) {
          farmSound.chime();
          for (let i = 0; i < 4; i++) {
            spawnParticle({
              kind: 'smoke',
              x: hitObj.x * W + 10,
              y: hitObj.y * H - 55,
              vx: 10 + i * 4,
              vy: -32 - i * 5,
              rot: 0,
              vrot: 0,
              life: 1.5,
              variant: i,
            });
          }
        } else {
          farmSound.chime();
        }
        lp.onClickObject(hitObj, x, y);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const ptr = pointerRef.current;
      const lp = livePropsRef.current;
      const curBuild = lp.buildAction;
      if (curBuild.kind === 'fence' && ptr.fenceStart) {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const distPx = Math.hypot(x - ptr.fenceStart.x, y - ptr.fenceStart.y);
        if (distPx > 18) {
          if (stateRef.current.fences.length >= 250) {
            stateRef.current.fences.shift();
          }
          stateRef.current.fences.push({
            id: uid('fence'),
            style: curBuild.style,
            x1: ptr.fenceStart.x / rect.width,
            y1: ptr.fenceStart.y / rect.height,
            x2: x / rect.width,
            y2: y / rect.height,
            isGate: curBuild.isGate,
            gateOpen: false,
          });
          farmSound.snip();
          lp.onStateMutated();
        }
      }
      ptr.down = false;
      ptr.fenceStart = null;
      ptr.draggingObjId = null;
      ptr.lastPathPt = null;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp, { passive: true });

    return () => {
      wakeInteractionRef.current = null;
      cancelAnimationFrame(rafId);
      window.clearTimeout(sleepTimerId);
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [renderRole, spiritsRef, stateRef]);

  return (
    <canvas
      ref={canvasRef}
      className="wd-canvas"
      style={{
        cursor:
          activeTool !== 'hand' && buildAction.kind === 'none'
            ? 'none'
            : buildAction.kind !== 'none'
            ? 'crosshair'
            : 'default',
      }}
    />
  );
};
