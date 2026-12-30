import React, { useEffect, useRef } from 'react';
import { farmSound } from '../audio/soundEngine';
import { nativeBridge } from '../bridge/nativeBridge';
import { getObjectFootprint, isSheepHouseItem, SHOP_ITEMS } from '../data/catalog';
import {
  drawAfterRainRainbow,
  drawCatFoodBowl,
  drawCatHouseCozy,
  drawCatTreeTower,
  drawCatWaterBowl,
  drawCollectibleFlower,
  drawContinuousGardenPaths,
  drawCustomKnittedSweater,
  drawDizzyStarsHalo,
  drawFarmBell,
  drawFenceSegment,
  drawGardenPlot,
  drawGrassTuft,
  drawHayFeeder,
  drawMelissaCat,
  drawOccupiedCottagePeek,
  drawRainPuddle,
  drawSheepAccessory,
  drawSheepBandage,
  drawSheepDizzySwirlEye,
  drawSheepHouseAlpine,
  drawSheepHouseStraw,
  drawSheepMishapOverlay,
  drawSleepMotes,
  drawStorybookPond,
  drawStylizedMeadowBackdrop,
  drawToolCursor,
  drawTradingPostBadge,
  drawVetClinic,
  drawWaterTrough,
  getDecorSprite,
  getHouseSprite,
  getSheepSprite,
  getSprite,
  isReady,
  preloadCoreSprites,
} from '../graphics/assetLoader';
import {
  canPlaceObjectAt,
  computeSmartPath,
  dropAnimalAt,
  getActiveSeason,
  getActiveWeather,
  getNightFactor,
  inspectDropZoneAt,
  isInsidePond,
  sanitizePilesAroundStructures,
  spawnWildFlower,
  uid,
} from '../simulation/farmEngine';
import type {
  BuildModeAction,
  CollectibleFlowerId,
  DesktopTool,
  FarmState,
  PlacedObject,
  Season,
  SheepEntity,
  SpiritCloud,
  WeatherKind,
  WildFlowerSpawn,
} from '../types/farm';

interface Particle {
  kind: 'leaf' | 'snow' | 'drop' | 'coin' | 'heart' | 'wool' | 'smoke' | 'petal' | 'ring';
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
  color?: string;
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
  onRescueSheep: (sheepId: string) => void;
  onPetCat: () => void;
  onHandFeedSheep: (sheepId: string) => void;
  onCollectWildFlower: (flowerId: CollectibleFlowerId) => void;
  onShearSheep: (sheepId: string, screenX: number, screenY: number) => void;
  onClickObject: (obj: PlacedObject, screenX: number, screenY: number) => void;
  onShootingStarWish: () => void;
  onStateMutated: () => void;
  onTickSimulation?: (dt: number) => void;
  onHoverInteractiveChange: (interactive: boolean) => void;
  onPlaceBuildingFromBuildMode: (
    itemId: string,
    category: PlacedObject['category'],
    nx: number,
    ny: number,
    keepPlacing: boolean
  ) => string | null;
  onStoreObjectToInventory: (obj: PlacedObject) => void;
  onAnimalDropped: (
    kind: 'sheep' | 'cat',
    id: string,
    outcome: ReturnType<typeof dropAnimalAt>
  ) => void;
}

const RAIN_LAYERS = [
  { n: 140, len: [7, 11], w: 0.75, a: 0.4, v: [620, 760] },
  { n: 95, len: [11, 16], w: 0.95, a: 0.58, v: [820, 980] },
  { n: 40, len: [16, 24], w: 1.15, a: 0.74, v: [1050, 1250] },
];
const RAIN_SLANT = 0.16;

const SNOW_LAYERS = [
  { n: 115, r: [1.3, 1.9], a: 0.75, v: [22, 34] },
  { n: 75, r: [2.1, 2.9], a: 0.88, v: [36, 52] },
  { n: 34, r: [3.1, 4.2], a: 1.0, v: [55, 75] },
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
  onRescueSheep,
  onPetCat,
  onHandFeedSheep,
  onCollectWildFlower,
  onShearSheep,
  onClickObject,
  onShootingStarWish,
  onStateMutated,
  onTickSimulation,
  onHoverInteractiveChange,
  onPlaceBuildingFromBuildMode,
  onStoreObjectToInventory,
  onAnimalDropped,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const pondRipplesRef = useRef<Array<{ x: number; y: number; age: number }>>([]);
  const rainRef = useRef<RainDrop[]>([]);
  const splashesRef = useRef<RainSplash[]>([]);
  const snowRef = useRef<SnowFlake[]>([]);
  const stormDebrisRef = useRef<
    Array<{ x: number; y: number; vx: number; vy: number; rot: number; vrot: number; variant: number }>
  >([]);
  const stormFlashRef = useRef<{ alpha: number; cooldown: number }>({
    alpha: 0,
    cooldown: 9,
  });
  const clickAnimMapRef = useRef<Map<string, number>>(new Map());
  const shootingStarRef = useRef<{
    active: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    cooldown: number;
  }>({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, cooldown: 35 });

  const butterfliesRef = useRef(
    Array.from({ length: 5 }, (_, idx) => ({
      x: 0.24 + idx * 0.11,
      y: 0.42 + (idx % 3) * 0.14,
      ph: idx * 1.4,
      color: ['#F6CF6A', '#F49FB6', '#9BCBF2', '#FFFDF5', '#C6A9EB'][idx % 5],
    }))
  );

  const firefliesRef = useRef(
    Array.from({ length: 24 }, () => ({
      x: 0.08 + Math.random() * 0.84,
      y: 0.24 + Math.random() * 0.68,
      ph: Math.random() * Math.PI * 2,
      sp: 1.1 + Math.random() * 1.4,
    }))
  );

  const pointerRef = useRef<{
    x: number;
    y: number;
    down: boolean;
    downStartX: number;
    downStartY: number;
    toolAngle: number;
    hoveredSheepId: string | null;
    hoveredCat: boolean;
    hoveredFlowerId: string | null;
    hoveredObjId: string | null;
    hoveredGateId: string | null;
    fenceStart: { x: number; y: number } | null;
    draggingObjId: string | null;
    lastPathPt: { x: number; y: number } | null;
    carriedAnimal: {
      kind: 'sheep' | 'cat';
      id: string;
      active: boolean;
      tilt: number;
      lastSignX: number;
      shakeScore: number;
      lastShakeMs: number;
      dizzyTriggered: boolean;
    } | null;
    autoSweepKind: 'leaves' | 'snow' | 'puddle' | null;
  }>({
    x: -999,
    y: -999,
    down: false,
    downStartX: 0,
    downStartY: 0,
    toolAngle: 0,
    hoveredSheepId: null,
    hoveredCat: false,
    hoveredFlowerId: null,
    hoveredObjId: null,
    hoveredGateId: null,
    fenceStart: null,
    draggingObjId: null,
    lastPathPt: null,
    carriedAnimal: null,
    autoSweepKind: null,
  });

  const livePropsRef = useRef({
    occluded,
    activeTool,
    buildAction,
    selectedSheepId,
    onSelectSheep,
    onPetSheep,
    onRescueSheep,
    onPetCat,
    onHandFeedSheep,
    onCollectWildFlower,
    onShearSheep,
    onClickObject,
    onShootingStarWish,
    onStateMutated,
    onTickSimulation,
    onHoverInteractiveChange,
    onPlaceBuildingFromBuildMode,
    onStoreObjectToInventory,
    onAnimalDropped,
  });
  livePropsRef.current = {
    occluded,
    activeTool,
    buildAction,
    selectedSheepId,
    onSelectSheep,
    onPetSheep,
    onRescueSheep,
    onPetCat,
    onHandFeedSheep,
    onCollectWildFlower,
    onShearSheep,
    onClickObject,
    onShootingStarWish,
    onStateMutated,
    onTickSimulation,
    onHoverInteractiveChange,
    onPlaceBuildingFromBuildMode,
    onStoreObjectToInventory,
    onAnimalDropped,
  };

  const wakeInteractionRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    preloadCoreSprites(getActiveSeason(stateRef.current));
  }, [stateRef]);

  useEffect(() => {
    wakeInteractionRef.current?.();
  }, [activeTool, buildAction, selectedSheepId, occluded]);

  const spawnParticle = (p: Omit<Particle, 'maxLife'>) => {
    if (particlesRef.current.length >= 120) {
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

    const hatchCanvas = document.createElement('canvas');
    hatchCanvas.width = 8;
    hatchCanvas.height = 8;
    const hctx = hatchCanvas.getContext('2d');
    if (hctx) {
      hctx.strokeStyle = 'rgba(78, 82, 58, 0.40)';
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
      let hitCat = false;
      let hitWildFlower: WildFlowerSpawn | null = null;
      let hitObj: PlacedObject | null = null;
      let hitGateId: string | null = null;

      // 1. Check Wild Collectible Flowers first (generous stem + blossom hitbox!)
      const unitScale = Math.max(0.65, W / 1440);
      if (st.wildFlowers) {
        for (const wf of st.wildFlowers) {
          const fx = wf.x * W;
          const fy = wf.y * H;
          if (
            Math.abs(px - fx) <= 28 * unitScale &&
            py >= fy - 36 * unitScale &&
            py <= fy + 10 * unitScale
          ) {
            hitWildFlower = wf;
            break;
          }
        }
      }

      // 2. Check Melissa Cat (skip if currently inside Vet Clinic or Cat House!)
      if (
        !hitWildFlower &&
        st.cat &&
        st.cat.pose !== 'vet' &&
        st.cat.pose !== 'house_sleep'
      ) {
        const cx = st.cat.x * W;
        const cy = st.cat.y * H;
        if (
          px >= cx - 28 * unitScale &&
          px <= cx + 28 * unitScale &&
          py >= cy - 38 * unitScale &&
          py <= cy + 10 * unitScale
        ) {
          hitCat = true;
        }
      }

      // 3. Check Sheep (front-to-back; skip if currently inside Vet Clinic or Sheep House!)
      if (!hitWildFlower && !hitCat) {
        const sortedSheep = [...st.sheep]
          .filter((s) => s.activity !== 'vet' && s.activity !== 'house_rest')
          .sort((a, b) => b.y - a.y);
        for (const sh of sortedSheep) {
          const depth = 1 - (1 - sh.y) * 0.25;
          const lambScale =
            sh.ageYears < 1 ? 0.48 + Math.max(0, Math.min(1, sh.ageYears)) * 0.28 : 1;
          const sw = 0.072 * W * depth * lambScale;
          const shH = sw * 0.78;
          const sx = sh.x * W;
          const sy = sh.y * H;
          if (
            px >= sx - sw * 0.56 &&
            px <= sx + sw * 0.56 &&
            py >= sy - shH * 0.98 &&
            py <= sy + shH * 0.18
          ) {
            hitSheep = sh;
            break;
          }
        }
      }

      // 4. Check Gates
      if (!hitWildFlower && !hitCat && !hitSheep) {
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

      // 5. Check Placed Objects (Interactive buildings & utilities ALWAYS take priority over decorative bushes/trees!)
      if (!hitWildFlower && !hitCat && !hitSheep && !hitGateId) {
        const sortedObjs = [...st.objects].sort((a, b) => {
          const aDecor =
            a.itemId === 'decor_bush' ||
            a.itemId === 'decor_tree' ||
            a.itemId === 'decor_blossomTree'
              ? 1
              : 0;
          const bDecor =
            b.itemId === 'decor_bush' ||
            b.itemId === 'decor_tree' ||
            b.itemId === 'decor_blossomTree'
              ? 1
              : 0;
          if (aDecor !== bDecor) return aDecor - bDecor;
          return b.y - a.y;
        });
        for (const obj of sortedObjs) {
          const cat = SHOP_ITEMS.find((i) => i.id === obj.itemId);
          if (!cat) continue;
          const ow = Math.max(
            obj.itemId === 'farmBell'
              ? 48
              : obj.itemId === 'catFoodBowl' || obj.itemId === 'catWaterBowl'
              ? 44
              : 40,
            cat.widthRatio * W
          );
          const oh =
            obj.itemId === 'gardenPlot'
              ? ow * 0.54
              : obj.itemId === 'catFoodBowl' || obj.itemId === 'catWaterBowl'
              ? ow * 0.52
              : obj.itemId === 'farmBell'
              ? ow * 1.12
              : ow * 0.95;
          const ox = obj.x * W;
          const oy = obj.y * H;
          if (px >= ox - ow * 0.54 && px <= ox + ow * 0.54 && py >= oy - oh && py <= oy + 14) {
            hitObj = obj;
            break;
          }
        }
      }

      return { hitSheep, hitCat, hitWildFlower, hitObj, hitGateId };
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
      const unitScale = Math.max(0.65, W / 1440);

      if (!forceAll && st.settings.sheepAboveIcons) {
        for (const sh of st.sheep) {
          const depth = 1 - (1 - sh.y) * 0.25;
          const lambScale =
            sh.ageYears < 1 ? 0.48 + Math.max(0, Math.min(1, sh.ageYears)) * 0.28 : 1;
          const sw = 0.072 * W * depth * lambScale;
          const shH = sw * 0.78;
          rects.push([
            Math.round(sh.x * W - sw * 0.54),
            Math.round(sh.y * H - shH * 0.96),
            Math.round(sw * 1.08),
            Math.round(shH * 1.12),
          ]);
        }
        if (st.cat) {
          rects.push([
            Math.round(st.cat.x * W - 30 * unitScale),
            Math.round(st.cat.y * H - 40 * unitScale),
            Math.round(60 * unitScale),
            Math.round(50 * unitScale),
          ]);
        }
        if (st.wildFlowers) {
          for (const wf of st.wildFlowers) {
            rects.push([
              Math.round(wf.x * W - 28 * unitScale),
              Math.round(wf.y * H - 38 * unitScale),
              Math.round(56 * unitScale),
              Math.round(48 * unitScale),
            ]);
          }
        }
        for (const p of st.piles) {
          rects.push([Math.round(p.x * W - 44), Math.round(p.y * H - 32), 88, 48]);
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
          const ow = Math.max(40, cat.widthRatio * W);
          const oh = obj.itemId === 'gardenPlot' ? ow * 0.55 : ow * 0.95;
          rects.push([
            Math.round(obj.x * W - ow * 0.52),
            Math.round(obj.y * H - oh),
            Math.round(ow * 1.04),
            Math.round(oh + 12),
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

      if (lp.occluded || document.hidden) {
        sleepTimerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(renderFrame);
        }, 750);
        return;
      }

      const recentlyInteracted =
        nowMs - lastInteractionMs < 2500 ||
        pointerRef.current.down ||
        lp.activeTool !== 'hand' ||
        lp.buildAction.kind !== 'none' ||
        particlesRef.current.length > 0 ||
        pondRipplesRef.current.length > 0;
      const checkSeason = getActiveSeason(st);
      const checkWeather = getActiveWeather(st, checkSeason);
      const checkNight = getNightFactor(st) > 0.65;
      const hasPrecip =
        checkWeather === 'rain' || checkWeather === 'storm' || checkWeather === 'snow';

      const hasActiveMotion =
          st.sheep.some(
            (s) =>
              s.activity === 'walk' ||
              s.activity === 'homing' ||
              s.activity === 'zoomies' ||
              s.activity === 'tag' ||
              s.activity === 'swim' ||
              s.activity === 'dizzy' ||
              (s.dizzyTimer ?? 0) > 0 ||
              s.hopTimer > 0
          ) ||
          st.cat?.pose === 'walk' ||
          st.cat?.pose === 'puffed_flee' ||
          st.cat?.pose === 'play' ||
          st.cat?.pose === 'dizzy' ||
          st.cat?.pose === 'eat' ||
          st.cat?.pose === 'drink';

      const targetIntervalMs = st.paused
        ? 500
        : recentlyInteracted
        ? 16
        : hasActiveMotion || hasPrecip
        ? 24
        : checkNight
        ? 45
        : 32;

      if (nowMs - lastDrawTime < targetIntervalMs - 2) {
        scheduleNextFrame(Math.max(8, targetIntervalMs - (nowMs - lastDrawTime)));
        return;
      }

      const dt = Math.min(0.065, (nowMs - lastTime) / 1000);
      lastTime = nowMs;
      lastDrawTime = nowMs;

      // Frame-synchronized simulation step (eliminates 4 FPS timer stutter completely!)
      if (!st.paused && renderRole !== 'wallpaper') {
        lp.onTickSimulation?.(dt);
      }

      // Smoothly decay animal carry tilt
      if (pointerRef.current.carriedAnimal) {
        pointerRef.current.carriedAnimal.tilt *= Math.pow(0.08, dt);
      }

      const rect = canvas.getBoundingClientRect();
      const W = rect.width;
      const H = rect.height;
      if (W < 10 || H < 10) {
        scheduleNextFrame(250);
        return;
      }

      syncMacHitboxes(W, H, nowMs);

      const drawTerrainAndWorld = renderRole === 'full' || renderRole === 'wallpaper';
      const drawSheepAndFx =
        renderRole === 'full' ||
        (renderRole === 'overlay' && st.settings.sheepAboveIcons) ||
        (renderRole === 'wallpaper' && !st.settings.sheepAboveIcons);

      if (renderRole === 'wallpaper' && st.settings.sheepAboveIcons) {
        const hasBuildingOccupancy =
          st.sheep.some((s) => s.activity === 'vet' || s.activity === 'house_rest') ||
          st.cat?.pose === 'vet' ||
          st.cat?.pose === 'house_sleep';
        const objSig = st.objects
          .map(
            (o) =>
              `${o.itemId}:${Math.round(o.x * 100)},${Math.round(o.y * 100)}:${o.pendingCoins ?? 0}`
          )
          .join('|');
        const gardenSig = st.objects
          .filter((o) => o.itemId === 'gardenPlot')
          .map((o) => o.gardenSlots?.map((s) => `${s.flowerId}_${Math.round(s.growth * 10)}`).join(','))
          .join('|');
        const cadence = hasBuildingOccupancy ? 220 : 1800;
        const worldSig = `${W}x${H}_${checkSeason}_${Math.round(getNightFactor(st) * 20)}_${Math.round((st.weatherCycle?.rainbowTimerSec ?? 0) / 3)}_${st.paths.length}_${objSig}_${gardenSig}_${st.fences.map((f) => f.gateOpen).join('')}_${st.piles.length}_${hasBuildingOccupancy ? 1 : 0}_${Math.floor(nowMs / cadence)}`;
        if (worldSig === lastWallpaperKey) {
          scheduleNextFrame(hasBuildingOccupancy ? 220 : 750);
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

      // Update pond ripples
      for (const rp of pondRipplesRef.current) rp.age += dt;
      pondRipplesRef.current = pondRipplesRef.current.filter((rp) => rp.age < 1.4);

      // ── 1. Multi-Layered Storybook Backdrop, Cloud Shadows, Rainbow, Paths & Pond Pier ──
      if (drawTerrainAndWorld) {
        drawStylizedMeadowBackdrop(ctx, W, H, season, unitScale);

        // Gently drifting cloud shadows in sunny / cloudy daytime!
        if (!isNight && (weather === 'sunny' || weather === 'cloudy')) {
          ctx.save();
          ctx.fillStyle = season === 'winter' ? 'rgba(150, 178, 204, 0.10)' : 'rgba(92, 118, 76, 0.08)';
          for (let c = 0; c < 2; c++) {
            const cx = (((nowMs / 36000 + c * 0.52) % 1.4) - 0.2) * W;
            const cy = H * (0.38 + c * 0.28);
            ctx.beginPath();
            ctx.ellipse(cx, cy, W * 0.18, H * 0.075, -0.1, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // After-rain watercolor rainbow!
        const rbSec = st.weatherCycle?.rainbowTimerSec ?? 0;
        if (rbSec > 0 && !isNight) {
          const rbAlpha = Math.min(1, rbSec / 12, (75 - rbSec + 4) / 10);
          drawAfterRainRainbow(ctx, W, H, rbAlpha, unitScale);
        }

        // Atmospheric twilight indigo tint + warm pasture glow
        if (nightFactor > 0.02) {
          ctx.fillStyle = `rgba(30, 40, 76, ${(nightFactor * 0.48).toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);

          const penGlow = ctx.createRadialGradient(
            W * 0.34,
            H * 0.66,
            10,
            W * 0.34,
            H * 0.66,
            W * 0.26
          );
          penGlow.addColorStop(0, `rgba(255, 224, 150, ${(nightFactor * 0.18).toFixed(3)})`);
          penGlow.addColorStop(1, 'rgba(255, 224, 150, 0)');
          ctx.fillStyle = penGlow;
          ctx.fillRect(0, 0, W, H);
        }

        // Smooth continuous sandy & cobblestone paths (zero circles!)
        drawContinuousGardenPaths(ctx, st.paths, W, H, season, unitScale, isNight);

        // Lagoon Pond with Wooden Pier, Ducks & Ripples
        drawStorybookPond(
          ctx,
          st.pond.x * W,
          st.pond.y * H,
          st.pond.rx * W,
          st.pond.ry * H,
          season,
          unitScale,
          isNight,
          nowMs,
          pondRipplesRef.current
        );

        // Ground-Plane Weather Obstacles (Puddles, Snow Drifts & Leaf Piles)
        // Drawn strictly on the ground layer BEFORE buildings & fences so they skirt around structures cleanly!
        if (st.piles.length > 0) {
          const sortedPiles = [...st.piles].sort((a, b) => a.y - b.y);
          for (const p of sortedPiles) {
            const py = p.y * H;
            if (p.kind === 'puddle') {
              drawRainPuddle(ctx, p.x * W, py, unitScale, p.amount, p.variant, isNight, nowMs);
            } else {
              const img = getSprite(
                `${p.kind === 'leaves' ? 'leaves' : 'drift'}_${p.variant}.webp`
              );
              if (isReady(img)) {
                const pw = 90 * unitScale * (0.45 + 0.55 * Math.max(0.1, p.amount));
                const ph = (pw * img.naturalHeight) / img.naturalWidth;
                ctx.save();
                ctx.globalAlpha = Math.max(0.3, p.amount) * (isNight ? 0.86 : 1);
                ctx.drawImage(img, p.x * W - pw / 2, py - ph * 0.78, pw, ph);
                ctx.restore();
              }
            }
          }
        }
      }

      if (!drawTerrainAndWorld && !drawSheepAndFx) {
        scheduleNextFrame(1000);
        return;
      }

      // ── 2. Y-Sorted 2.5D Render List ──
      const drawables: Array<{ y: number; draw: () => void }> = [];
      const carried = pointerRef.current.carriedAnimal;

      if (drawTerrainAndWorld) {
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

        // Placed Objects (Buildings, Vet Clinic, Garden Bed, Bell, Decor, Holiday)
        for (const obj of st.objects) {
          const cat = SHOP_ITEMS.find((i) => i.id === obj.itemId);
          if (!cat) continue;
          const ox = obj.x * W;
          const oy = obj.y * H;

          drawables.push({
            y: oy,
            draw: () => {
              const until = clickAnimMapRef.current.get(obj.id) ?? 0;
              const animRem = until > nowMs ? Math.min(1100, until - nowMs) : 0;
              const bounce =
                obj.category === 'decor'
                  ? 0
                  : animRem > 0
                  ? Math.sin((animRem / 620) * Math.PI * 2) * 0.032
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
              if (obj.itemId === 'catFoodBowl') {
                drawCatFoodBowl(ctx, ox, oy, unitScale * (1 + bounce), obj.supply ?? 85, isNight);
                return;
              }
              if (obj.itemId === 'catWaterBowl') {
                drawCatWaterBowl(
                  ctx,
                  ox,
                  oy,
                  unitScale * (1 + bounce),
                  obj.supply ?? 90,
                  !!obj.frozen,
                  isNight,
                  nowMs
                );
                return;
              }
              if (obj.itemId === 'farmBell') {
                const bellSwing =
                  animRem > 0 ? Math.sin((animRem / 1100) * Math.PI * 7) * 0.45 : 0;
                drawFarmBell(ctx, ox, oy, unitScale, bellSwing, isNight);
                return;
              }
              if (obj.itemId === 'gardenPlot') {
                drawGardenPlot(ctx, ox, oy, unitScale * (1 + bounce * 0.5), obj.gardenSlots, isNight, nowMs);
                return;
              }
              if (obj.itemId === 'catHouseCozy') {
                const catInside =
                  st.cat?.pose === 'house_sleep' && st.cat.houseObjId === obj.id;
                drawCatHouseCozy(
                  ctx,
                  ox,
                  oy,
                  unitScale * (1 + bounce * 0.6),
                  season,
                  isNight,
                  nowMs,
                  catInside
                );
                return;
              }
              if (obj.itemId === 'catTreeTower') {
                const catInside =
                  st.cat?.pose === 'house_sleep' && st.cat.houseObjId === obj.id;
                drawCatTreeTower(
                  ctx,
                  ox,
                  oy,
                  unitScale * (1 + bounce * 0.6),
                  season,
                  isNight,
                  nowMs,
                  catInside
                );
                return;
              }
              if (obj.itemId === 'sheepHouseStraw') {
                const sleeper = st.sheep.find(
                  (s) => s.activity === 'house_rest' && s.shelterObjId === obj.id
                );
                drawSheepHouseStraw(
                  ctx,
                  ox,
                  oy,
                  unitScale * (1 + bounce * 0.55),
                  season,
                  isNight,
                  nowMs,
                  sleeper?.color ?? null
                );
                return;
              }
              if (obj.itemId === 'sheepHouseAlpine') {
                const sleeper = st.sheep.find(
                  (s) => s.activity === 'house_rest' && s.shelterObjId === obj.id
                );
                drawSheepHouseAlpine(
                  ctx,
                  ox,
                  oy,
                  unitScale * (1 + bounce * 0.55),
                  season,
                  isNight,
                  nowMs,
                  sleeper?.color ?? null
                );
                return;
              }
              if (obj.itemId === 'vetClinic') {
                const vetSheep = st.sheep.find(
                  (s) => s.activity === 'vet' && s.vetClinicId === obj.id
                );
                const vetCat =
                  st.cat?.pose === 'vet' && st.cat.vetClinicId === obj.id
                    ? st.cat
                    : undefined;
                const patientName = vetSheep?.name ?? vetCat?.name ?? null;
                drawVetClinic(
                  ctx,
                  ox,
                  oy,
                  unitScale * (1 + bounce * 0.6),
                  season,
                  isNight,
                  nowMs,
                  patientName
                );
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

              // Calm subtle tree breeze sway (bushes & lanterns stay 100% grounded and still!)
              const treeSway =
                !st.paused &&
                (obj.itemId === 'decor_tree' || obj.itemId === 'decor_blossomTree')
                  ? weather === 'storm'
                    ? Math.sin(nowMs / 430 + obj.x * 9) * 0.028
                    : Math.sin(nowMs / 2600 + obj.x * 9) * 0.005
                  : 0;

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
              if (treeSway !== 0) ctx.rotate(treeSway);
              if (obj.flipped) ctx.scale(-1, 1);
              ctx.drawImage(img, -dw / 2, -dh * 0.94, dw, dh);
              ctx.restore();

              if (obj.itemId === 'tradingPost') {
                drawTradingPostBadge(
                  ctx,
                  ox,
                  oy,
                  dh,
                  unitScale,
                  obj.pendingCoins ?? 0,
                  st.lightWool + st.darkWool > 0,
                  nowMs
                );
              } else if (isSheepHouseItem(obj.itemId)) {
                const sleeper = st.sheep.find(
                  (s) => s.activity === 'house_rest' && s.shelterObjId === obj.id
                );
                if (sleeper) {
                  drawOccupiedCottagePeek(
                    ctx,
                    ox,
                    oy,
                    dw,
                    dh,
                    unitScale,
                    sleeper.color,
                    nowMs
                  );
                }
              }
            },
          });
        }
      }

      // ── 3. Wild Collectible Flowers, Sheep (with Outfits & Lift Animation) & Melissa Cat ──
      if (drawSheepAndFx) {
        // Wild Collectible Flowers sparkling on the pasture
        if (st.wildFlowers) {
          for (const wf of st.wildFlowers) {
            const fy = wf.y * H;
            drawables.push({
              y: fy - 1,
              draw: () =>
                drawCollectibleFlower(
                  ctx,
                  wf.flowerId,
                  wf.x * W,
                  fy,
                  unitScale * 1.12,
                  1.0,
                  nowMs / 1000 + wf.x * 5
                ),
            });
          }
        }

        // Melissa the Black Scottish Fold Cat!
        if (
          st.cat &&
          ((carried?.active && carried.kind === 'cat') ||
            (st.cat.pose !== 'vet' && st.cat.pose !== 'house_sleep'))
        ) {
          const cat = st.cat;
          const isCatLifted =
            carried?.active && carried.kind === 'cat' ? true : false;
          const cy = cat.y * H;
          drawables.push({
            y: isCatLifted ? H + 50 : cy,
            draw: () => {
              const isCatDizzy =
                (cat.dizzyTimer ?? 0) > 0 || Boolean(isCatLifted && carried?.dizzyTriggered);
              const catWobbleX =
                !st.paused && !isCatLifted && isCatDizzy
                  ? Math.sin(nowMs / 130) * 4.2 * unitScale
                  : 0;
              const cx = cat.x * W + catWobbleX;
              const liftY = isCatLifted
                ? 24 * unitScale
                : cat.hopTimer > 0
                ? Math.sin((cat.hopTimer / 0.5) * Math.PI) * 14 * unitScale
                : 0;

              if (isCatLifted) {
                ctx.save();
                ctx.fillStyle = 'rgba(58, 56, 44, 0.16)';
                ctx.beginPath();
                ctx.ellipse(cx, cy + 2 * unitScale, 15 * unitScale, 4 * unitScale, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }

              // Cute eating crumbs & lapping water droplets at Melissa's muzzle!
              if (!st.paused && !isCatLifted && cat.pose === 'drink' && Math.random() < 0.14) {
                spawnParticle({
                  kind: 'drop',
                  x: cx + cat.dir * 16 * unitScale,
                  y: cy - 6 * unitScale,
                  vx: cat.dir * (8 + Math.random() * 14),
                  vy: -28 - Math.random() * 20,
                  rot: 0,
                  vrot: 0,
                  life: 0.38,
                  variant: 0,
                });
              } else if (!st.paused && !isCatLifted && cat.pose === 'eat' && Math.random() < 0.13) {
                spawnParticle({
                  kind: 'petal',
                  x: cx + cat.dir * 16 * unitScale,
                  y: cy - 6 * unitScale,
                  vx: cat.dir * (7 + Math.random() * 14),
                  vy: -24 - Math.random() * 18,
                  rot: Math.random() * 3,
                  vrot: 5,
                  life: 0.4,
                  variant: 0,
                  color: '#8C583A',
                });
              }

              drawMelissaCat(
                ctx,
                cx,
                cy - liftY,
                unitScale * 1.05,
                cat.dir,
                cat.pose,
                nowMs,
                isCatLifted,
                isCatLifted ? carried?.tilt ?? 0 : 0,
                (cat.bandageTimer ?? 0) > 0,
                isCatDizzy
              );

              if (isCatDizzy) {
                drawDizzyStarsHalo(
                  ctx,
                  cx + cat.dir * 8 * unitScale,
                  cy - liftY - 33 * unitScale,
                  unitScale * 0.9,
                  nowMs
                );
              }

              if (!isCatLifted && cat.pose === 'sleep') {
                drawSleepMotes(ctx, cx + cat.dir * 8 * unitScale, cy - 28 * unitScale, unitScale * 0.88, nowMs);
              }

              if (st.settings.showNamesOnHover && pointerRef.current.hoveredCat && !isCatLifted) {
                const ny = cy - 38 * unitScale;
                ctx.save();
                ctx.font = `700 ${Math.round(12.5 * unitScale)}px Nunito, sans-serif`;
                const label = cat.name;
                const tw = ctx.measureText(label).width;
                const pw = tw + 16 * unitScale;
                const ph = 21 * unitScale;
                ctx.fillStyle = '#FBF8F1';
                ctx.strokeStyle = '#3A2F2A';
                ctx.lineWidth = 1.7;
                ctx.beginPath();
                ctx.roundRect(cx - pw / 2, ny - ph / 2, pw, ph, 999);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#3A2F2A';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(label, cx, ny + 0.5);
                ctx.restore();
              }
            },
          });
        }

        // Sheep Flock (with Breathing, Outfits, Swimming, Bandages & Lift Animation!)
        for (const sh of st.sheep) {
          const isLifted =
            carried?.active && carried.kind === 'sheep' && carried.id === sh.id ? true : false;
          if (!isLifted && (sh.activity === 'vet' || sh.activity === 'house_rest')) {
            continue;
          }
          const sy = sh.y * H;

          drawables.push({
            y: isLifted ? H + 60 : sy,
            draw: () => {
              const isLamb = sh.ageYears < 1.0;
              const isSwimming = !isLifted && sh.activity === 'swim';
              const depth = 1 - (1 - sh.y) * 0.25;
              let pose: Parameters<typeof getSheepSprite>[4] = 'idle';
              if (isLifted) {
                // Dangling kicking legs while carried in the air!
                pose = `walk${Math.floor(nowMs / 95) % 4}` as 'walk0' | 'walk1' | 'walk2' | 'walk3';
              } else if (isSwimming) {
                pose = 'happy';
              } else if (sh.hopTimer > 0) {
                pose = 'jump';
              } else if (sh.activity === 'sleep') {
                pose = 'sleep';
              } else if (
                sh.activity === 'walk' ||
                sh.activity === 'tag' ||
                sh.activity === 'shelter' ||
                sh.activity === 'zoomies' ||
                sh.activity === 'homing'
              ) {
                pose = `walk${sh.animFrame % 4}` as 'walk0' | 'walk1' | 'walk2' | 'walk3';
              } else if (sh.activity === 'graze' || sh.activity === 'drink') {
                pose = `graze${sh.animFrame % 2}` as 'graze0' | 'graze1';
              } else if (sh.activity === 'happy' || sh.activity === 'chat') {
                pose = 'happy';
              }

              const { img, syntheticWalkBob, scaleFactor, needsSweaterOverlay } = getSheepSprite(
                sh.color,
                isLamb,
                sh.wool,
                sh.sweater,
                pose,
                sh.ageYears
              );
              if (!isReady(img)) return;

              const isSheared = !isLamb && sh.wool < 28;
              const isGrazing = pose === 'graze0' || pose === 'graze1';
              const isSleeping = !isLifted && sh.activity === 'sleep';
              const isDrinking = !isLifted && sh.activity === 'drink';
              const isEating = !isLifted && sh.activity === 'graze';
              const isSheepDizzy =
                (sh.dizzyTimer ?? 0) > 0 || Boolean(isLifted && carried?.dizzyTriggered);
              const needsHelp = sh.food < 18 || sh.water < 18 || sh.health < 45;

              const baseW = 0.072 * W * depth * scaleFactor;
              const baseH = (baseW * img.naturalHeight) / img.naturalWidth;
              const sx = sh.x * W;
              const dizzySwayX =
                !st.paused && !isLifted && isSheepDizzy
                  ? Math.sin(nowMs / 135) * 4.6 * unitScale
                  : 0;
              const mishapWiggle =
                !st.paused && !isLifted && sh.mishap
                  ? Math.sin(nowMs / 90) *
                    (Math.sin(nowMs / 650 + sh.x * 7) > 0.35 ? 2.1 : 0.45) *
                    unitScale
                  : 0;
              const shakeX =
                (!st.paused && !isLifted && (sh.shakeTimer ?? 0) > 0
                  ? Math.sin(nowMs / 28) * 3.4 * unitScale
                  : 0) +
                mishapWiggle +
                dizzySwayX;
              const liftOffset = isLifted
                ? (26 + Math.sin(nowMs / 130) * 2.5) * unitScale
                : sh.hopTimer > 0
                ? Math.sin((sh.hopTimer / 0.62) * Math.PI) * 18 * unitScale
                : syntheticWalkBob && !st.paused
                ? Math.abs(Math.sin(nowMs / 120)) * 3.5 * unitScale
                : 0;

              // Joyful grass puffs during zoomies!
              if (!st.paused && !isLifted && sh.activity === 'zoomies' && Math.random() < 0.22) {
                spawnParticle({
                  kind: 'petal',
                  x: sx - sh.dir * baseW * 0.28,
                  y: sy - 2 * unitScale,
                  vx: -sh.dir * (26 + Math.random() * 24),
                  vy: -22 - Math.random() * 18,
                  rot: Math.random() * 3,
                  vrot: (Math.random() - 0.5) * 6,
                  life: 0.42,
                  variant: 0,
                  color: season === 'winter' ? '#EAF2F8' : '#C8DC9A',
                });
              }

              // Expressive Drinking & Eating Particle Animations at the muzzle!
              const muzzleX = sx + sh.dir * baseW * (isLamb ? 0.26 : 0.36);
              const muzzleY = sy - baseH * (isLamb ? 0.22 : 0.28);
              if (!st.paused && isDrinking) {
                if (Math.random() < 0.14) {
                  spawnParticle({
                    kind: 'drop',
                    x: muzzleX + (Math.random() - 0.5) * 6 * unitScale,
                    y: muzzleY + 4 * unitScale,
                    vx: sh.dir * (10 + Math.random() * 18),
                    vy: -38 - Math.random() * 24,
                    rot: 0,
                    vrot: 0,
                    life: 0.42,
                    variant: 0,
                  });
                }
              } else if (!st.paused && isEating) {
                if (Math.random() < 0.12) {
                  const nearFeeder = st.objects.some(
                    (o) =>
                      o.itemId === 'hayFeeder' &&
                      Math.hypot(o.x - sh.x, o.y - sh.y) < 0.085
                  );
                  spawnParticle({
                    kind: 'petal',
                    x: muzzleX + (Math.random() - 0.5) * 7 * unitScale,
                    y: muzzleY + 4 * unitScale,
                    vx: sh.dir * (8 + Math.random() * 18),
                    vy: -26 - Math.random() * 18,
                    rot: Math.random() * 3,
                    vrot: (Math.random() - 0.5) * 7,
                    life: 0.45,
                    variant: 0,
                    color: nearFeeder ? '#E8C35A' : '#8FBD68',
                  });
                }
              }

              // Wordless ground attention ring if sheep is stuck in a mishap or hungry/thirsty
              if ((sh.mishap || needsHelp) && !isLifted) {
                const pulse = 0.92 + Math.sin(nowMs / 240) * 0.08;
                ctx.save();
                ctx.strokeStyle = sh.mishap
                  ? 'rgba(218, 108, 66, 0.58)'
                  : 'rgba(230, 168, 72, 0.50)';
                ctx.lineWidth = 2 * unitScale;
                ctx.beginPath();
                ctx.ellipse(
                  sx,
                  sy - 2 * unitScale,
                  baseW * 0.45 * pulse,
                  baseW * 0.14 * pulse,
                  0,
                  0,
                  Math.PI * 2
                );
                ctx.stroke();
                ctx.restore();
              }

              if (lp.selectedSheepId === sh.id && !isLifted) {
                ctx.save();
                ctx.strokeStyle = '#E6B64E';
                ctx.lineWidth = 2.4 * unitScale;
                ctx.beginPath();
                ctx.ellipse(sx, sy - 2 * unitScale, baseW * 0.44, baseW * 0.13, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }

              // Water sip ripple ring right under muzzle while drinking!
              if (isDrinking) {
                const sipPhase = (nowMs / 650) % 1;
                ctx.save();
                ctx.strokeStyle = `rgba(144, 198, 236, ${(0.65 * (1 - sipPhase)).toFixed(2)})`;
                ctx.lineWidth = 1.4 * unitScale;
                ctx.beginPath();
                ctx.ellipse(
                  muzzleX,
                  sy - 2 * unitScale,
                  (4 + sipPhase * 12) * unitScale,
                  (1.8 + sipPhase * 4.5) * unitScale,
                  0,
                  0,
                  Math.PI * 2
                );
                ctx.stroke();
                ctx.restore();
              }

              // Ground shadow: sheep_*.webp ALREADY includes a crisp baked hatched shadow,
              // so ONLY draw a separate ground shadow when the sheep is lifted into the air!
              if (isSwimming) {
                if (!st.paused && Math.random() < 0.04 && pondRipplesRef.current.length < 14) {
                  pondRipplesRef.current.push({ x: sx, y: sy, age: 0 });
                }
                const rip = 0.85 + Math.sin(nowMs / 210) * 0.15;
                ctx.save();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
                ctx.lineWidth = 1.7 * unitScale;
                ctx.beginPath();
                ctx.ellipse(
                  sx,
                  sy + 2 * unitScale,
                  baseW * 0.48 * rip,
                  baseW * 0.15 * rip,
                  0,
                  0,
                  Math.PI * 2
                );
                ctx.stroke();
                ctx.restore();
              } else if (isLifted && hatchPattern) {
                ctx.save();
                ctx.globalAlpha = 0.52;
                ctx.fillStyle = hatchPattern;
                ctx.beginPath();
                ctx.ellipse(
                  sx,
                  sy - 1 * unitScale,
                  baseW * 0.36 * 0.68,
                  baseW * 0.1 * 0.68,
                  0,
                  0,
                  Math.PI * 2
                );
                ctx.fill();
                ctx.restore();
              }

              // Subtle breathing, sipping & chewing motion
              const breath =
                !st.paused && !isLifted && (sh.activity === 'idle' || sh.activity === 'sleep')
                  ? Math.sin(nowMs / 680 + sh.x * 10) * 0.014
                  : !st.paused && isEating
                  ? Math.sin(nowMs / 145 + sh.x * 7) * 0.02
                  : 0;
              const feedPitch =
                !st.paused && isDrinking
                  ? Math.sin(nowMs / 180) * 0.068
                  : !st.paused && isEating
                  ? Math.sin(nowMs / 145) * 0.042
                  : 0;
              const swimBob = isSwimming ? Math.sin(nowMs / 210) * 3.2 * unitScale : 0;

              ctx.save();
              if (isNight) ctx.globalAlpha = 0.96;
              ctx.translate(sx + shakeX, sy - liftOffset + (isSwimming ? 6 * unitScale + swimBob : 0));
              if (isLifted && carried) {
                ctx.rotate(carried.tilt);
              } else if (!st.paused && isSheepDizzy) {
                ctx.rotate(Math.sin(nowMs / 108) * 0.13);
              }
              if (sh.dir < 0) ctx.scale(-1, 1);
              if (feedPitch !== 0) ctx.rotate(feedPitch);
              if (breath !== 0) ctx.scale(1 + breath, 1 - breath);

              // Submerge lower legs when swimming, or clip baked ground shadow when lifted into the air!
              if (isSwimming) {
                ctx.beginPath();
                ctx.rect(-baseW * 0.7, -baseH * 1.3, baseW * 1.4, baseH * 1.08);
                ctx.clip();
              } else if (isLifted) {
                ctx.beginPath();
                ctx.rect(-baseW * 0.7, -baseH * 1.25, baseW * 1.4, baseH * 1.08);
                ctx.clip();
              }

              ctx.drawImage(img, -baseW * 0.48, -baseH * 0.9, baseW, baseH);

              // Custom Fair-Isle knitted sweater overlay for colored/walking/grazing/sleeping adult sheep!
              if (needsSweaterOverlay && sh.sweater && !isLamb) {
                drawCustomKnittedSweater(ctx, sh.sweater, baseW, baseH, isSheared, isSleeping);
              }

              // Draw Cute White Vet Bandage if recently checked by the Vet!
              if ((sh.bandageTimer ?? 0) > 0) {
                drawSheepBandage(ctx, baseW, baseH, unitScale * depth, isLamb, isSheared);
              }

              // Draw Pixel-Accurate Age-Fitted Wearable Outfit / Accessory in ALL poses (including sleeping!)
              if (sh.accessory) {
                drawSheepAccessory(ctx, sh.accessory, baseW, baseH, unitScale * depth, {
                  isLamb,
                  isSheared,
                  isGrazing,
                  isSleeping,
                  nowMs,
                });
              }

              // Draw funny spinning spiral eye when dizzy from rapid shaking!
              if (isSheepDizzy) {
                drawSheepDizzySwirlEye(ctx, baseW, baseH, isLamb, isSheared, isGrazing, nowMs);
              }

              // Draw Cozy Mishap Visual Overlay (burrs, bush twigs, mud drops, sniffle)
              if (sh.mishap) {
                drawSheepMishapOverlay(ctx, sh.mishap, baseW, baseH, unitScale * depth, nowMs);
              }
              ctx.restore();

              if (isSheepDizzy) {
                drawDizzyStarsHalo(
                  ctx,
                  sx + shakeX + sh.dir * baseW * (isLamb ? 0.14 : 0.22),
                  sy - liftOffset - baseH * (isLamb ? 0.56 : 0.7),
                  unitScale * depth * (isLamb ? 0.85 : 1),
                  nowMs
                );
              }

              if (isSwimming) {
                ctx.save();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
                ctx.lineWidth = 1.6 * unitScale;
                ctx.beginPath();
                ctx.moveTo(sx - baseW * 0.36, sy + 1.5 * unitScale);
                ctx.quadraticCurveTo(sx, sy + 5 * unitScale, sx + baseW * 0.36, sy + 1.5 * unitScale);
                ctx.stroke();
                ctx.restore();
              }

              // Peaceful wordless rising dream motes while sleeping outdoors!
              if (!isLifted && sh.activity === 'sleep') {
                drawSleepMotes(
                  ctx,
                  sx + sh.dir * baseW * 0.18,
                  sy - baseH * (isLamb ? 0.52 : 0.66),
                  unitScale * depth * (isLamb ? 0.82 : 1),
                  nowMs
                );
              }

              const isHovered = pointerRef.current.hoveredSheepId === sh.id;

              if (
                st.settings.showNamesOnHover &&
                isHovered &&
                lp.selectedSheepId !== sh.id &&
                !isLifted
              ) {
                const ny = sy - baseH * (isLamb ? 0.72 : 0.88) - liftOffset;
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
      }

      drawables.sort((a, b) => a.y - b.y);
      for (const item of drawables) {
        item.draw();
      }

      const drawForegroundFx =
        drawSheepAndFx ||
        (renderRole === 'overlay' && (lp.buildAction.kind !== 'none' || lp.activeTool !== 'hand'));

      if (drawForegroundFx) {
        // ── 4. Spirit Clouds ──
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

        // ── 5. Daytime Fluttering Butterflies & Nighttime Shooting Star ──
        if (
          !st.paused &&
          !isNight &&
          (season === 'spring' || season === 'summer') &&
          weather === 'sunny'
        ) {
          for (const bf of butterfliesRef.current) {
            bf.ph += dt * 1.9;
            bf.x += Math.cos(bf.ph * 0.65) * 0.012 * dt;
            bf.y += Math.sin(bf.ph * 1.1) * 0.01 * dt;
            if (bf.x < 0.18) bf.x = 0.8;
            if (bf.x > 0.82) bf.x = 0.2;
            const bx = bf.x * W;
            const by = bf.y * H;
            const flap = 0.35 + 0.65 * Math.abs(Math.sin(nowMs / 85 + bf.ph));

            ctx.save();
            ctx.translate(bx, by);
            ctx.fillStyle = bf.color;
            ctx.strokeStyle = 'rgba(58, 47, 42, 0.65)';
            ctx.lineWidth = 1 * unitScale;
            ctx.beginPath();
            ctx.ellipse(-3.5 * flap * unitScale, -1 * unitScale, 4 * flap * unitScale, 3 * unitScale, -0.3, 0, Math.PI * 2);
            ctx.ellipse(3.5 * flap * unitScale, -1 * unitScale, 4 * flap * unitScale, 3 * unitScale, 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }

        // Wishing Shooting Star on Clear Nights
        const star = shootingStarRef.current;
        if (!st.paused && isNight && weather === 'sunny') {
          if (!star.active) {
            star.cooldown -= dt;
            if (star.cooldown <= 0) {
              star.active = true;
              star.x = W * (0.22 + Math.random() * 0.42);
              star.y = H * (0.07 + Math.random() * 0.12);
              star.vx = 280 * unitScale;
              star.vy = 115 * unitScale;
              star.life = 1.35;
              star.cooldown = 55 + Math.random() * 45;
            }
          } else {
            star.life -= dt;
            star.x += star.vx * dt;
            star.y += star.vy * dt;
            if (star.life <= 0) {
              star.active = false;
            } else {
              const a = Math.min(1, star.life / 0.4);
              ctx.save();
              ctx.globalAlpha = a;
              const grad = ctx.createLinearGradient(
                star.x,
                star.y,
                star.x - star.vx * 0.22,
                star.y - star.vy * 0.22
              );
              grad.addColorStop(0, '#FFFDF0');
              grad.addColorStop(1, 'rgba(255, 248, 184, 0)');
              ctx.strokeStyle = grad;
              ctx.lineWidth = 2.6 * unitScale;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(star.x, star.y);
              ctx.lineTo(star.x - star.vx * 0.22, star.y - star.vy * 0.22);
              ctx.stroke();

              ctx.fillStyle = '#FFFBE0';
              ctx.beginPath();
              ctx.arc(star.x, star.y, 3.4 * unitScale, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }
        }

        // ── 6. Build Mode Ghost Preview & Animal Drag-and-Drop Zone Highlight (Zero Text Labels!) ──
        const ptr = pointerRef.current;
        if (ptr.carriedAnimal?.active) {
          const dropNx = Math.min(0.86, Math.max(0.14, ptr.x / W));
          const dropNy = Math.min(0.93, Math.max(0.24, (ptr.y + 16) / H));
          const zone = inspectDropZoneAt(st, ptr.carriedAnimal.kind, dropNx, dropNy);
          if (zone) {
            const zx = zone.x * W;
            const zy = zone.y * H;
            const pulse = 1 + Math.sin(nowMs / 160) * 0.06;
            ctx.save();
            ctx.strokeStyle = zone.kind === 'cat_water' ? '#E05A50' : '#F6CF6A';
            ctx.fillStyle =
              zone.kind === 'cat_water'
                ? 'rgba(224, 90, 80, 0.16)'
                : 'rgba(246, 207, 106, 0.22)';
            ctx.lineWidth = 2.4 * unitScale;
            ctx.setLineDash([6 * unitScale, 4 * unitScale]);
            ctx.beginPath();
            ctx.ellipse(
              zx,
              zy + 6 * unitScale,
              zone.rx * W * pulse,
              zone.ry * H * pulse,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
        }
        const curBuild = lp.buildAction;
        if (ptr.x > 0 && curBuild.kind !== 'none') {
          if (curBuild.kind === 'place') {
            const cat = SHOP_ITEMS.find((i) => i.id === curBuild.itemId);
            if (cat) {
              const placeNx = Math.min(0.9, Math.max(0.1, ptr.x / W));
              const placeNy = Math.min(0.93, Math.max(0.24, ptr.y / H));
              const validSpot = canPlaceObjectAt(st, curBuild.itemId, placeNx, placeNy);
              const fp = getObjectFootprint(curBuild.itemId);
              const gx = placeNx * W;
              const gy = placeNy * H;

              ctx.save();
              ctx.fillStyle = validSpot
                ? 'rgba(118, 176, 98, 0.24)'
                : 'rgba(224, 90, 80, 0.28)';
              ctx.strokeStyle = validSpot ? '#578E4A' : '#D45348';
              ctx.lineWidth = 2 * unitScale;
              ctx.setLineDash([5 * unitScale, 4 * unitScale]);
              ctx.beginPath();
              ctx.ellipse(gx, gy - 2 * unitScale, fp.rx * W, fp.ry * H, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.setLineDash([]);

              ctx.globalAlpha = validSpot ? 0.78 : 0.44;
              if (curBuild.itemId === 'waterTrough') {
                drawWaterTrough(ctx, gx, gy, unitScale, 80, false, false);
              } else if (curBuild.itemId === 'hayFeeder') {
                drawHayFeeder(ctx, gx, gy, unitScale, 12, false);
              } else if (curBuild.itemId === 'catFoodBowl') {
                drawCatFoodBowl(ctx, gx, gy, unitScale, 90, false);
              } else if (curBuild.itemId === 'catWaterBowl') {
                drawCatWaterBowl(ctx, gx, gy, unitScale, 90, false, false, nowMs);
              } else if (curBuild.itemId === 'farmBell') {
                drawFarmBell(ctx, gx, gy, unitScale, 0, false);
              } else if (curBuild.itemId === 'gardenPlot') {
                drawGardenPlot(ctx, gx, gy, unitScale, undefined, false, nowMs);
              } else if (curBuild.itemId === 'catHouseCozy') {
                drawCatHouseCozy(ctx, gx, gy, unitScale, season, isNight, nowMs, false);
              } else if (curBuild.itemId === 'catTreeTower') {
                drawCatTreeTower(ctx, gx, gy, unitScale, season, isNight, nowMs, false);
              } else if (curBuild.itemId === 'sheepHouseStraw') {
                drawSheepHouseStraw(ctx, gx, gy, unitScale, season, isNight, nowMs, null);
              } else if (curBuild.itemId === 'sheepHouseAlpine') {
                drawSheepHouseAlpine(ctx, gx, gy, unitScale, season, isNight, nowMs, null);
              } else if (curBuild.itemId === 'vetClinic') {
                drawVetClinic(ctx, gx, gy, unitScale, season, isNight, nowMs);
              } else {
                const img =
                  curBuild.category === 'building'
                    ? getHouseSprite(curBuild.itemId, season, isNight)
                    : curBuild.itemId === 'decor_tree' ||
                      curBuild.itemId === 'decor_blossomTree' ||
                      curBuild.itemId === 'decor_bush'
                    ? getDecorSprite(curBuild.itemId, season)
                    : getSprite(cat.spriteKey);
                if (isReady(img)) {
                  const dw = cat.widthRatio * W;
                  const dh = (dw * img.naturalHeight) / img.naturalWidth;
                  ctx.drawImage(img, gx - dw / 2, gy - dh * 0.94, dw, dh);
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

        // ── 7. Weather FX: Seasonal & Time-of-Day Storms, Rain, Snow & Night Fireflies ──
        const isDuskOrDawn = nightFactor >= 0.22 && nightFactor <= 0.62;
        const isWinterStorm = weather === 'storm' && season === 'winter';

        if (!st.paused && weather === 'storm') {
          // Distinct Storm Sky Atmosphere per Season AND Time of Day (Day / Dusk / Night)!
          let stormWash = 'rgba(46, 58, 86, 0.20)';
          if (season === 'winter') {
            stormWash = isNight
              ? 'rgba(34, 52, 88, 0.26)'
              : isDuskOrDawn
              ? 'rgba(92, 82, 122, 0.22)'
              : 'rgba(176, 198, 222, 0.24)';
          } else if (season === 'autumn') {
            stormWash = isNight
              ? 'rgba(40, 36, 62, 0.26)'
              : isDuskOrDawn
              ? 'rgba(104, 68, 56, 0.22)'
              : 'rgba(84, 74, 64, 0.19)';
          } else if (season === 'spring') {
            stormWash = isNight
              ? 'rgba(36, 54, 78, 0.24)'
              : isDuskOrDawn
              ? 'rgba(94, 74, 108, 0.20)'
              : 'rgba(66, 90, 96, 0.17)';
          } else {
            stormWash = isNight
              ? 'rgba(26, 36, 68, 0.28)'
              : isDuskOrDawn
              ? 'rgba(82, 62, 98, 0.23)'
              : 'rgba(46, 60, 84, 0.21)';
          }
          ctx.fillStyle = stormWash;
          ctx.fillRect(0, 0, W, H);

          // Summer Storm: gentle distant horizon sheet-lightning shimmer
          if (season === 'summer') {
            const fl = stormFlashRef.current;
            if (fl.alpha > 0) {
              fl.alpha = Math.max(0, fl.alpha - dt * 0.55);
              ctx.fillStyle = isNight
                ? `rgba(210, 224, 255, ${fl.alpha.toFixed(3)})`
                : `rgba(255, 252, 235, ${(fl.alpha * 0.75).toFixed(3)})`;
              ctx.fillRect(0, 0, W, H);
            } else {
              fl.cooldown -= dt;
              if (fl.cooldown <= 0) {
                fl.alpha = 0.16;
                fl.cooldown = 11 + Math.random() * 12;
              }
            }
          }

          // Autumn Storm (blowing autumn leaves) & Spring Storm (blowing blossom petals)
          if (season === 'autumn' || season === 'spring') {
            const targetCount = season === 'autumn' ? 24 : 22;
            while (stormDebrisRef.current.length < targetCount) {
              stormDebrisRef.current.push({
                x: Math.random() * (W + 120),
                y: Math.random() * H,
                vx: -(190 + Math.random() * 130) * unitScale,
                vy: (65 + Math.random() * 75) * unitScale,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 6,
                variant: Math.floor(Math.random() * 3),
              });
            }
            for (const db of stormDebrisRef.current) {
              db.x += db.vx * dt;
              db.y += (db.vy + Math.sin(nowMs / 280 + db.variant) * 28) * dt;
              db.rot += db.vrot * dt;
              if (db.x < -40 || db.y > H + 30) {
                db.x = W + 20 + Math.random() * 120;
                db.y = -20 + Math.random() * H * 0.65;
              }
              ctx.save();
              ctx.translate(db.x, db.y);
              ctx.rotate(db.rot);
              if (season === 'autumn') {
                const lImg = getSprite(`leaf_${db.variant % 3}.webp`);
                if (isReady(lImg)) {
                  const s = 21 * unitScale;
                  ctx.globalAlpha = isNight ? 0.78 : 0.92;
                  ctx.drawImage(
                    lImg,
                    -s / 2,
                    -s / 2,
                    s,
                    (s * lImg.naturalHeight) / lImg.naturalWidth
                  );
                }
              } else {
                ctx.globalAlpha = isNight ? 0.76 : 0.9;
                ctx.fillStyle = db.variant === 0 ? '#FAD0DE' : db.variant === 1 ? '#FFF7FA' : '#F4A9C2';
                ctx.strokeStyle = 'rgba(58, 47, 42, 0.55)';
                ctx.lineWidth = 1 * unitScale;
                ctx.beginPath();
                ctx.ellipse(0, 0, 5.5 * unitScale, 3.2 * unitScale, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
              }
              ctx.restore();
            }
          } else {
            stormDebrisRef.current = [];
          }
        } else {
          stormDebrisRef.current = [];
        }

        if (!st.paused && (weather === 'rain' || (weather === 'storm' && !isWinterStorm))) {
          if (weather === 'rain') {
            ctx.fillStyle = isNight
              ? 'rgba(34, 46, 82, 0.16)'
              : isDuskOrDawn
              ? 'rgba(78, 70, 106, 0.14)'
              : 'rgba(60, 72, 110, 0.11)';
            ctx.fillRect(0, 0, W, H);
          }
          const slant = weather === 'storm' ? 0.28 : RAIN_SLANT;
          const speedMul = weather === 'storm' ? 1.24 : 1.0;
          const densityScale = Math.max(0.5, W / 1200);
          if (rainRef.current.length === 0) {
            RAIN_LAYERS.forEach((l, L) => {
              for (let i = 0; i < l.n * densityScale; i++) {
                rainRef.current.push({
                  layer: L,
                  x: Math.random() * (W + H * slant),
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
              const dv = d.v * speedMul;
              d.y += dv * dt;
              d.x -= dv * dt * slant;
              if (d.y - d.len > H || d.x < -20) {
                if (L > 0 && splashesRef.current.length < 55 && Math.random() < 0.45) {
                  splashesRef.current.push({
                    x: d.x,
                    y: H * (0.35 + Math.random() * 0.6),
                    t: 0,
                  });
                }
                d.x = Math.random() * (W + H * slant);
                d.y = -Math.random() * 40;
              }
              ctx.moveTo(d.x, d.y);
              ctx.lineTo(d.x + d.len * slant, d.y - d.len);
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

        if (!st.paused && (weather === 'snow' || isWinterStorm)) {
          const densityScale = Math.max(0.5, W / 1200) * (isWinterStorm ? 1.45 : 1);
          if (snowRef.current.length === 0) {
            SNOW_LAYERS.forEach((l, L) => {
              for (let i = 0; i < l.n * densityScale; i++) {
                snowRef.current.push({
                  layer: L,
                  x: Math.random() * (W + 140) - 20,
                  y: Math.random() * H,
                  r: l.r[0] + Math.random() * (l.r[1] - l.r[0]),
                  v: l.v[0] + Math.random() * (l.v[1] - l.v[0]),
                  ph: Math.random() * Math.PI * 2,
                });
              }
            });
          }
          // Winter Storm: sweeping translucent blizzard frost-wind ribbons!
          if (isWinterStorm) {
            ctx.save();
            ctx.strokeStyle = isNight
              ? 'rgba(210, 228, 250, 0.16)'
              : 'rgba(255, 255, 255, 0.28)';
            ctx.lineWidth = 2.2 * unitScale;
            ctx.lineCap = 'round';
            for (let wIdx = 0; wIdx < 7; wIdx++) {
              const prog = ((nowMs / 1500 + wIdx * 0.17) % 1);
              const wx = W * (1.15 - prog * 1.35);
              const wy = H * (0.16 + ((wIdx * 37) % 72) / 100) + prog * 65 * unitScale;
              ctx.beginPath();
              ctx.moveTo(wx, wy);
              ctx.quadraticCurveTo(
                wx - 48 * unitScale,
                wy + 10 * unitScale,
                wx - 96 * unitScale,
                wy + 26 * unitScale
              );
              ctx.stroke();
            }
            ctx.restore();
          }

          SNOW_LAYERS.forEach((l, L) => {
            ctx.fillStyle = `rgba(255, 255, 255, ${l.a})`;
            ctx.strokeStyle = `rgba(120, 140, 170, ${l.a * 0.42})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            for (const f of snowRef.current) {
              if (f.layer !== L) continue;
              f.ph += dt * (isWinterStorm ? 3.2 : 1.3);
              const vy = f.v * (isWinterStorm ? 3.8 : 1.0);
              const vx = isWinterStorm
                ? -195 - L * 48 + Math.sin(f.ph) * 24
                : Math.sin(f.ph) * 9 - 6;
              f.y += vy * dt;
              f.x += vx * dt;
              if (f.y - f.r > H || f.x < -24) {
                f.x = isWinterStorm
                  ? Math.random() * (W + 260)
                  : Math.random() * (W + 40) - 20;
                f.y = isWinterStorm && Math.random() < 0.35 ? Math.random() * H * 0.6 : -6;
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

        // ── 8. Action Particles ──
        for (const p of particlesRef.current) {
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          if (p.kind === 'leaf') {
            p.vy += 140 * dt;
            p.vx *= 0.97;
          } else if (p.kind === 'snow' || p.kind === 'drop') {
            p.vy += 480 * dt;
            p.vx *= 0.97;
          } else if (p.kind === 'wool' || p.kind === 'petal') {
            p.vy += 90 * dt;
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
          } else if (p.kind === 'drop') {
            ctx.fillStyle = '#90C4EA';
            ctx.strokeStyle = '#3A2F2A';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(0, 0, 3.8 * unitScale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (p.kind === 'petal') {
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color ?? '#F5A9C0';
            ctx.strokeStyle = '#3A2F2A';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.ellipse(0, 0, 5.5 * unitScale, 3.2 * unitScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (p.kind === 'ring') {
            const prog = 1 - p.life / p.maxLife;
            ctx.strokeStyle = '#F6CF6A';
            ctx.lineWidth = 2.2 * unitScale;
            ctx.beginPath();
            ctx.arc(0, 0, (10 + prog * 46) * unitScale, 0, Math.PI * 2);
            ctx.stroke();
          } else if (p.kind === 'coin') {
            ctx.fillStyle = '#F6CF6A';
            ctx.strokeStyle = '#3A2F2A';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 10 * unitScale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (p.kind === 'wool') {
            ctx.fillStyle = '#FBF8F1';
            ctx.strokeStyle = '#3A2F2A';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(0, 0, 7 * unitScale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (p.kind === 'smoke') {
            ctx.fillStyle = 'rgba(218, 214, 206, 0.85)';
            ctx.beginPath();
            ctx.arc(0, 0, (6 + (1 - p.life / p.maxLife) * 8) * unitScale, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        particlesRef.current = particlesRef.current.filter((p) => p.life > 0);

        // ── 9. Active Interactive Tool Cursor (or Auto-Sweep Shovel/Broom while holding LMB on obstacle!) ──
        const autoTool =
          ptr.down && ptr.autoSweepKind
            ? ptr.autoSweepKind === 'snow'
              ? 'shovel'
              : 'broom'
            : lp.activeTool !== 'hand'
            ? lp.activeTool
            : null;

        if (autoTool && ptr.x > -100 && lp.buildAction.kind === 'none') {
          drawToolCursor(
            ctx,
            autoTool,
            ptr.x,
            ptr.y,
            ptr.down,
            ptr.toolAngle,
            unitScale,
            nowMs
          );
        }
      }

      scheduleNextFrame(targetIntervalMs);
    };

    rafId = requestAnimationFrame(renderFrame);

    // ── Obstacle Clearing Helper (Hold LMB + Move over Snow / Leaves / Puddles!) ──
    const sweepObstaclesAt = (
      x: number,
      y: number,
      dx: number,
      dy: number,
      W: number,
      H: number,
      allowedKinds: Array< 'leaves' | 'snow' | 'puddle' >
    ): boolean => {
      const st = stateRef.current;
      const lp = livePropsRef.current;
      const moved = Math.max(2, Math.hypot(dx, dy));
      const reach = Math.max(42, W * 0.052);
      let changed = false;

      for (const p of st.piles) {
        if (!allowedKinds.includes(p.kind)) continue;
        const cx = p.x * W;
        const cy = p.y * H;
        if (Math.hypot(cx - x, (cy - y) * 1.3) > reach) continue;

        pointerRef.current.autoSweepKind = p.kind;
        p.amount -= moved * 0.0075;
        changed = true;

        if (p.kind === 'snow') farmSound.crunch();
        else if (p.kind === 'puddle') farmSound.splash();
        else farmSound.sweep();

        for (let k = 0; k < 2; k++) {
          if (p.kind === 'leaves') {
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
          } else if (p.kind === 'puddle') {
            spawnParticle({
              kind: 'drop',
              x: cx + (Math.random() - 0.5) * 24,
              y: cy - 4,
              vx: dx * 6 + (Math.random() - 0.5) * 95,
              vy: -130 - Math.random() * 90,
              rot: 0,
              vrot: 0,
              life: 0.75,
              variant: k,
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
              life: 1.2,
              variant: k,
            });
          }
        }

        if (p.amount <= 0.03) {
          p.amount = 0;
          // Any nearby waiting sheep hops with joy when its path clears!
          for (const sh of st.sheep) {
            if (Math.hypot(sh.x - p.x, sh.y - p.y) < 0.11) {
              if (sh.mishap === 'stuck_mud') {
                lp.onRescueSheep(sh.id);
              } else {
                sh.hopTimer = 0.52;
              }
            }
          }

          if (p.hasHiddenCoin) {
            st.coins += 2;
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
            });
          } else if (Math.random() < 0.13) {
            // Rarer, more special chance to uncover a seasonal flower beneath cleared pile!
            const rareFlower: CollectibleFlowerId =
              p.kind === 'snow'
                ? 'frost_snowdrop'
                : p.kind === 'leaves'
                ? 'autumn_crocus'
                : 'dewdrop_bluebell';
            spawnWildFlower(st, rareFlower, p.x, p.y);
          }
        }
      }

      if (changed) {
        st.piles = st.piles.filter((p) => p.amount > 0);
        lp.onStateMutated();
      }
      return changed;
    };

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
        if (!last || Math.hypot(nx - last.x, ny - last.y) > 0.012) {
          if (
            !st.paths.some(
              (pt) => (pt.style ?? 'sand') === curBuild.style && Math.hypot(pt.x - nx, pt.y - ny) < 0.008
            )
          ) {
            if (st.paths.length >= 900) st.paths.shift();
            st.paths.push({ x: nx, y: ny, r: 0.014, style: curBuild.style });
          }
          pointerRef.current.lastPathPt = { x: nx, y: ny };
          lp.onStateMutated();
        }
        return;
      }

      if (curTool === 'broom') {
        sweepObstaclesAt(x, y, dx, dy, W, H, ['leaves', 'puddle']);
      } else if (curTool === 'shovel') {
        sweepObstaclesAt(x, y, dx, dy, W, H, ['snow']);
      } else if (curTool === 'hand') {
        // Hold LMB + move directly sweeps away snow, leaves, and puddles without needing to switch tools!
        sweepObstaclesAt(x, y, dx, dy, W, H, ['snow', 'leaves', 'puddle']);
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
      const st = stateRef.current;
      const rect = canvas.getBoundingClientRect();
      const W = rect.width;
      const H = rect.height;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const ptr = pointerRef.current;
      const dx = x - ptr.x;
      const dy = y - ptr.y;
      ptr.x = x;
      ptr.y = y;
      ptr.toolAngle += (Math.max(-0.48, Math.min(0.48, dx * 0.028)) - ptr.toolAngle) * 0.3;

      // Hand Treat Tool: lure nearby sheep curiously toward your cursor (strictly respecting fences!)
      if (lp.activeTool === 'treat' && lp.buildAction.kind === 'none' && W > 10) {
        const nx = x / W;
        const ny = y / H;
        for (const sh of st.sheep) {
          const d = Math.hypot(sh.x - nx, sh.y - ny);
          if (
            d < 0.22 &&
            d > 0.035 &&
            sh.activity !== 'sleep' &&
            sh.activity !== 'vet' &&
            sh.activity !== 'house_rest' &&
            sh.activity !== 'swim' &&
            !sh.mishap
          ) {
            const chain = computeSmartPath(sh.x, sh.y, nx, ny, st.fences, st.pond);
            if (chain && chain.length > 0) {
              sh.tx = chain[0].x;
              sh.ty = chain[0].y;
              sh.waypoints = chain.slice(1);
              sh.dir = chain[0].x >= sh.x ? 1 : -1;
              if (sh.activity === 'idle' || sh.activity === 'graze') {
                sh.activity = 'walk';
                sh.stateTimer = 4.0;
              }
            }
          }
        }
      }

      // Lift & Carry Sheep or Melissa Cat anywhere (including over the pond, houses, water & vet!)
      if (ptr.carriedAnimal && ptr.down) {
        const distFromDown = Math.hypot(x - ptr.downStartX, y - ptr.downStartY);
        if (!ptr.carriedAnimal.active && distFromDown > 7) {
          ptr.carriedAnimal.active = true;
          lp.onSelectSheep(null);
          if (ptr.carriedAnimal.kind === 'cat') {
            farmSound.meow(true);
          } else {
            const sh = st.sheep.find((s) => s.id === ptr.carriedAnimal?.id);
            farmSound.bleat((sh?.ageYears ?? 1.5) < 1);
          }
        }
        if (ptr.carriedAnimal.active) {
          ptr.carriedAnimal.tilt = Math.max(-0.42, Math.min(0.42, ptr.carriedAnimal.tilt + dx * 0.013));
          const nx = Math.min(0.86, Math.max(0.14, x / W));
          const ny = Math.min(0.93, Math.max(0.24, (y + 16) / H));

          // Detect rapid back-and-forth shaking -> funny head-spinning dizzy animation!
          const elapsedSec = Math.min(0.25, Math.max(0.004, (now - ptr.carriedAnimal.lastShakeMs) / 1000));
          ptr.carriedAnimal.lastShakeMs = now;
          ptr.carriedAnimal.shakeScore = Math.max(0, ptr.carriedAnimal.shakeScore - elapsedSec * 1.85);
          if (Math.abs(dx) >= 4.5) {
            const curSign = dx > 0 ? 1 : -1;
            if (ptr.carriedAnimal.lastSignX !== 0 && curSign !== ptr.carriedAnimal.lastSignX) {
              ptr.carriedAnimal.shakeScore += Math.min(2.1, 0.78 + Math.abs(dx) / 13);
            }
            ptr.carriedAnimal.lastSignX = curSign;
          }
          const becameDizzy = ptr.carriedAnimal.shakeScore >= 3.5;
          if (becameDizzy && !ptr.carriedAnimal.dizzyTriggered) {
            ptr.carriedAnimal.dizzyTriggered = true;
            farmSound.dizzyWobble();
          }

          if (ptr.carriedAnimal.kind === 'sheep') {
            const sh = st.sheep.find((s) => s.id === ptr.carriedAnimal?.id);
            if (sh) {
              if (Math.abs(dx) > 0.8) sh.dir = dx > 0 ? 1 : -1;
              sh.x = nx;
              sh.y = ny;
              sh.tx = nx;
              sh.ty = ny;
              if (becameDizzy || ptr.carriedAnimal.dizzyTriggered) {
                sh.dizzyTimer = 4.2;
              }
            }
          } else if (st.cat) {
            if (Math.abs(dx) > 0.8) st.cat.dir = dx > 0 ? 1 : -1;
            st.cat.x = nx;
            st.cat.y = ny;
            st.cat.tx = nx;
            st.cat.ty = ny;
            if (becameDizzy || ptr.carriedAnimal.dizzyTriggered) {
              st.cat.dizzyTimer = 4.2;
            }
          }
          return;
        }
      }

      if (ptr.draggingObjId && ptr.down) {
        const obj = st.objects.find((o) => o.id === ptr.draggingObjId);
        if (obj) {
          const candX = Math.min(0.9, Math.max(0.1, x / W));
          const candY = Math.min(0.93, Math.max(0.24, y / H));
          if (canPlaceObjectAt(st, obj.itemId, candX, candY, obj.id)) {
            obj.x = candX;
            obj.y = candY;
            sanitizePilesAroundStructures(st);
            lp.onStateMutated();
          }
        }
        return;
      }

      if (ptr.down && !ptr.carriedAnimal) {
        applyDragTool(x, y, dx, dy);
      }

      if (now - lastHoverHitMs < 32) return;
      lastHoverHitMs = now;

      const { hitSheep, hitCat, hitWildFlower, hitObj, hitGateId } = hitTestEntities(x, y, W, H);
      ptr.hoveredSheepId = hitSheep?.id ?? null;
      ptr.hoveredCat = hitCat;
      ptr.hoveredFlowerId = hitWildFlower?.id ?? null;
      ptr.hoveredObjId = hitObj?.id ?? null;
      ptr.hoveredGateId = hitGateId;

      if (nativeBridge.isNativeDesktop()) {
        const domEl = document.elementFromPoint(e.clientX, e.clientY);
        const overUi = !!domEl?.closest(
          '.wd-edge-dock, .wd-sheep-card, .wd-floating-win, .wd-build-bar, .wd-hang-star, .wd-mac-menubar, .wd-cloud-popover'
        );
        const nearPile = st.piles.some(
          (p) => Math.hypot(p.x * W - x, (p.y * H - y) * 1.3) <= Math.max(42, W * 0.052)
        );
        const interactive =
          overUi ||
          lp.activeTool !== 'hand' ||
          lp.buildAction.kind !== 'none' ||
          !!hitSheep ||
          hitCat ||
          !!hitWildFlower ||
          nearPile ||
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
      ptr.downStartX = x;
      ptr.downStartY = y;
      ptr.x = x;
      ptr.y = y;
      ptr.lastPathPt = null;
      ptr.autoSweepKind = null;

      // Click active shooting star for a wish!
      const star = shootingStarRef.current;
      if (star.active && Math.hypot(x - star.x, y - star.y) < 55) {
        star.active = false;
        lp.onShootingStarWish();
        spawnWildFlower(st, 'starlight_edelweiss', x / W, Math.max(0.35, y / H + 0.25));
        for (let i = 0; i < 5; i++) {
          spawnParticle({
            kind: 'coin',
            x: star.x + (i - 2) * 12,
            y: star.y,
            vx: (i - 2) * 28,
            vy: -40,
            rot: 0,
            vrot: 0,
            life: 1.1,
            variant: i,
          });
        }
        return;
      }

      // Build Mode handling
      if (curBuild.kind === 'place') {
        const placeNx = Math.min(0.9, Math.max(0.1, x / W));
        const placeNy = Math.min(0.93, Math.max(0.24, y / H));
        const placedId = lp.onPlaceBuildingFromBuildMode(
          curBuild.itemId,
          curBuild.category,
          placeNx,
          placeNy,
          e.shiftKey
        );
        if (placedId && curBuild.category !== 'decor') {
          clickAnimMapRef.current.set(placedId, performance.now() + 620);
        }
        return;
      }

      if (curBuild.kind === 'fence') {
        ptr.fenceStart = { x, y };
        return;
      }

      if (curBuild.kind === 'path') {
        st.paths.push({ x: x / W, y: y / H, r: 0.014, style: curBuild.style });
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
          lp.onStoreObjectToInventory(hitObj);
          return;
        }
        if (hitGateId) {
          st.fences = st.fences.filter((f) => f.id !== hitGateId);
          lp.onStateMutated();
          return;
        }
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
        st.paths = st.paths.filter((pt) => Math.hypot(pt.x - nx, pt.y - ny) > 0.035);
        if (st.paths.length !== beforePaths) lp.onStateMutated();
        return;
      }

      // Active tools
      if (curTool === 'shears') {
        const { hitSheep } = hitTestEntities(x, y, W, H);
        if (hitSheep && hitSheep.mishap === 'tangled_burrs') {
          lp.onRescueSheep(hitSheep.id);
        }
        if (hitSheep && hitSheep.ageYears >= 1 && hitSheep.wool >= 50) {
          lp.onShearSheep(hitSheep.id, x, y);
          for (let i = 0; i < 3; i++) {
            spawnParticle({
              kind: 'wool',
              x: x + (i - 1) * 10,
              y: y - 22,
              vx: (i - 1) * 18,
              vy: -38 - i * 6,
              rot: 0,
              vrot: 0,
              life: 1.0,
              variant: i,
            });
          }
        }
        return;
      }

      if (curTool === 'treat') {
        const { hitSheep } = hitTestEntities(x, y, W, H);
        const nearSheep =
          hitSheep ??
          st.sheep.find((s) => Math.hypot(s.x * W - x, s.y * H - y) < 62);
        if (nearSheep) {
          lp.onHandFeedSheep(nearSheep.id);
          for (let i = 0; i < 3; i++) {
            spawnParticle({
              kind: 'heart',
              x: nearSheep.x * W + (i - 1) * 14,
              y: nearSheep.y * H - 40,
              vx: (i - 1) * 20,
              vy: -55,
              rot: 0,
              vrot: 0,
              life: 1.2,
              variant: i,
            });
          }
        }
        return;
      }

      if (curTool !== 'hand') {
        applyDragTool(x, y, 4, 4);
        return;
      }

      // Hand mode: Wild Flower, Cat (Melissa), Sheep, Gate, Building, Obstacle, or Pond Ripple!
      const { hitSheep, hitCat, hitWildFlower, hitObj, hitGateId } = hitTestEntities(x, y, W, H);

      if (hitWildFlower) {
        st.wildFlowers = (st.wildFlowers ?? []).filter((w) => w.id !== hitWildFlower.id);
        lp.onCollectWildFlower(hitWildFlower.flowerId);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          spawnParticle({
            kind: 'petal',
            x: hitWildFlower.x * W,
            y: hitWildFlower.y * H - 14,
            vx: Math.cos(ang) * 55,
            vy: Math.sin(ang) * 45 - 40,
            rot: ang,
            vrot: 5,
            life: 1.0,
            variant: i,
          });
        }
        return;
      }

      if (hitCat && st.cat) {
        // Prepare for either short-click pet OR drag-to-carry Melissa!
        ptr.carriedAnimal = {
          kind: 'cat',
          id: st.cat.id,
          active: false,
          tilt: 0,
          lastSignX: 0,
          shakeScore: 0,
          lastShakeMs: performance.now(),
          dizzyTriggered: false,
        };
        return;
      }

      if (hitSheep) {
        // Prepare for either short-click inspect/pet OR drag-to-carry Sheep!
        ptr.carriedAnimal = {
          kind: 'sheep',
          id: hitSheep.id,
          active: false,
          tilt: 0,
          lastSignX: 0,
          shakeScore: 0,
          lastShakeMs: performance.now(),
          dizzyTriggered: false,
        };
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
        if (hitObj.category !== 'decor') {
          clickAnimMapRef.current.set(
            hitObj.id,
            performance.now() + (hitObj.itemId === 'farmBell' ? 1100 : 620)
          );
        }
        if (hitObj.itemId === 'farmBell') {
          for (let r = 0; r < 2; r++) {
            spawnParticle({
              kind: 'ring',
              x: hitObj.x * W + 10,
              y: hitObj.y * H - 44,
              vx: 0,
              vy: 0,
              rot: 0,
              vrot: 0,
              life: 0.85 + r * 0.25,
              variant: r,
            });
          }
        } else if (hitObj.itemId === 'waterTrough' || hitObj.itemId === 'catWaterBowl') {
          for (let i = 0; i < 5; i++) {
            spawnParticle({
              kind: 'drop',
              x: hitObj.x * W + (i - 2) * 7,
              y: hitObj.y * H - 14,
              vx: (i - 2) * 20,
              vy: -65 - Math.random() * 25,
              rot: 0,
              vrot: 0,
              life: 0.65,
              variant: i,
            });
          }
        } else if (hitObj.itemId === 'hayFeeder') {
          for (let i = 0; i < 5; i++) {
            spawnParticle({
              kind: 'petal',
              x: hitObj.x * W + (i - 2) * 8,
              y: hitObj.y * H - 22,
              vx: (i - 2) * 18,
              vy: -55 - Math.random() * 25,
              rot: Math.random() * 3,
              vrot: 6,
              life: 0.75,
              variant: i,
              color: '#E8C35A',
            });
          }
        } else if (hitObj.itemId === 'catFoodBowl') {
          for (let i = 0; i < 5; i++) {
            spawnParticle({
              kind: 'petal',
              x: hitObj.x * W + (i - 2) * 6,
              y: hitObj.y * H - 12,
              vx: (i - 2) * 16,
              vy: -48 - Math.random() * 22,
              rot: Math.random() * 3,
              vrot: 6,
              life: 0.65,
              variant: i,
              color: '#8C583A',
            });
          }
        } else if (hitObj.itemId === 'vetClinic') {
          for (let i = 0; i < 3; i++) {
            spawnParticle({
              kind: 'heart',
              x: hitObj.x * W + (i - 1) * 18,
              y: hitObj.y * H - 52,
              vx: (i - 1) * 18,
              vy: -48,
              rot: 0,
              vrot: 0,
              life: 1.25,
              variant: i,
            });
          }
        } else if (hitObj.itemId === 'tradingPost') {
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
        }
        lp.onClickObject(hitObj, x, y);
        return;
      }

      // Clicking pond water spawns gentle ripples!
      if (isInsidePond(x / W, y / H, st.pond, 0.96)) {
        pondRipplesRef.current.push({ x, y, age: 0 });
        farmSound.splash();
        return;
      }

      // Otherwise check if starting a hold-LMB sweep right over an obstacle
      sweepObstaclesAt(x, y, 4, 4, W, H, ['snow', 'leaves', 'puddle']);
    };

    const onPointerUp = (e: PointerEvent) => {
      const ptr = pointerRef.current;
      const lp = livePropsRef.current;
      const st = stateRef.current;
      const rect = canvas.getBoundingClientRect();
      const W = rect.width;
      const H = rect.height;

      // Finish Carry or Click on Sheep / Melissa Cat!
      if (ptr.carriedAnimal) {
        const ca = ptr.carriedAnimal;
        ptr.carriedAnimal = null;

        if (ca.active) {
          const dropX = e.clientX - rect.left;
          const dropY = e.clientY - rect.top;
          const dropNx = Math.min(0.86, Math.max(0.14, dropX / W));
          const dropNy = Math.min(0.93, Math.max(0.24, (dropY + 16) / H));
          const outcome = dropAnimalAt(st, ca.kind, ca.id, dropNx, dropNy);

          if (outcome === 'swim' || outcome === 'cat_water_panic') {
            pondRipplesRef.current.push({ x: dropNx * W, y: dropNy * H, age: 0 });
            for (let k = 0; k < 10; k++) {
              const ang = (k / 10) * Math.PI * 2;
              spawnParticle({
                kind: 'drop',
                x: dropNx * W + Math.cos(ang) * 10,
                y: dropNy * H - 4,
                vx: Math.cos(ang) * (70 + Math.random() * 75),
                vy: -130 - Math.random() * 90,
                rot: 0,
                vrot: 0,
                life: 0.85,
                variant: k,
              });
            }
          } else if (
            outcome === 'vet' ||
            outcome === 'cat_house' ||
            outcome === 'sheep_house'
          ) {
            for (let k = 0; k < 3; k++) {
              spawnParticle({
                kind: 'heart',
                x: dropNx * W + (k - 1) * 15,
                y: dropNy * H - 44,
                vx: (k - 1) * 18,
                vy: -50,
                rot: 0,
                vrot: 0,
                life: 1.2,
                variant: k,
              });
            }
          } else if (outcome === 'drink') {
            for (let k = 0; k < 4; k++) {
              spawnParticle({
                kind: 'drop',
                x: dropNx * W + (k - 1.5) * 8,
                y: dropNy * H - 14,
                vx: (k - 1.5) * 24,
                vy: -75,
                rot: 0,
                vrot: 0,
                life: 0.7,
                variant: k,
              });
            }
          } else if (ca.kind === 'sheep') {
            const sh = st.sheep.find((s) => s.id === ca.id);
            if (sh) {
              if (sh.mishap) {
                lp.onRescueSheep(sh.id);
                spawnParticle({
                  kind: 'coin',
                  x: sh.x * W,
                  y: sh.y * H - 48,
                  vx: 0,
                  vy: -48,
                  rot: 0,
                  vrot: 0,
                  life: 1.3,
                  variant: 0,
                });
              } else if (ca.dizzyTriggered || (sh.dizzyTimer ?? 0) > 0) {
                sh.dizzyTimer = Math.max(3.8, sh.dizzyTimer ?? 3.8);
                sh.activity = 'dizzy';
                sh.hopTimer = 0.28;
                farmSound.bleat(sh.ageYears < 1);
              } else {
                sh.hopTimer = 0.48;
                sh.shakeTimer = 0.42;
                sh.activity = 'happy';
                sh.stateTimer = 1.6;
                sh.happiness = Math.min(100, sh.happiness + 5);
                farmSound.bleat(sh.ageYears < 1);
                spawnParticle({
                  kind: 'heart',
                  x: sh.x * W,
                  y: sh.y * H - 42,
                  vx: 0,
                  vy: -45,
                  rot: 0,
                  vrot: 0,
                  life: 1.1,
                  variant: 0,
                });
              }
            }
          } else if (st.cat) {
            if (ca.dizzyTriggered || (st.cat.dizzyTimer ?? 0) > 0) {
              st.cat.dizzyTimer = Math.max(3.8, st.cat.dizzyTimer ?? 3.8);
              st.cat.pose = 'dizzy';
              st.cat.hopTimer = 0.26;
              farmSound.meow(true);
            } else {
              st.cat.hopTimer = 0.45;
              st.cat.pose = 'blep';
              st.cat.stateTimer = 3.5;
              farmSound.purrMeow();
              spawnParticle({
                kind: 'heart',
                x: st.cat.x * W,
                y: st.cat.y * H - 35,
                vx: 0,
                vy: -45,
                rot: 0,
                vrot: 0,
                life: 1.1,
                variant: 0,
              });
            }
          }
          lp.onAnimalDropped(ca.kind, ca.id, outcome);
          lp.onStateMutated();
        } else {
          // Short tap (< 7px movement) -> rescue if in mishap, or inspect / pet!
          if (ca.kind === 'sheep') {
            const sh = st.sheep.find((s) => s.id === ca.id);
            if (sh) {
              if (sh.mishap) {
                lp.onRescueSheep(sh.id);
                for (let i = 0; i < 2; i++) {
                  spawnParticle({
                    kind: 'heart',
                    x: sh.x * W + (i - 0.5) * 16,
                    y: sh.y * H - 46,
                    vx: (i - 0.5) * 18,
                    vy: -52,
                    rot: 0,
                    vrot: 0,
                    life: 1.25,
                    variant: i,
                  });
                }
                spawnParticle({
                  kind: 'coin',
                  x: sh.x * W,
                  y: sh.y * H - 56,
                  vx: 0,
                  vy: -46,
                  rot: 0,
                  vrot: 0,
                  life: 1.3,
                  variant: 0,
                });
              } else if (lp.selectedSheepId === sh.id) {
                lp.onPetSheep(sh.id);
                spawnParticle({
                  kind: 'heart',
                  x: sh.x * W,
                  y: sh.y * H - 45,
                  vx: (Math.random() - 0.5) * 18,
                  vy: -52,
                  rot: 0,
                  vrot: 0,
                  life: 1.25,
                  variant: 0,
                });
              } else {
                lp.onSelectSheep(sh.id, { x: sh.x * W, y: sh.y * H });
              }
            }
          } else if (st.cat) {
            lp.onPetCat();
            for (let i = 0; i < 2; i++) {
              spawnParticle({
                kind: 'heart',
                x: st.cat.x * W + (i - 0.5) * 14,
                y: st.cat.y * H - 36,
                vx: (i - 0.5) * 18,
                vy: -48,
                rot: 0,
                vrot: 0,
                life: 1.2,
                variant: i,
              });
            }
          }
        }
      }

      const curBuild = lp.buildAction;
      if (curBuild.kind === 'fence' && ptr.fenceStart) {
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const distPx = Math.hypot(x - ptr.fenceStart.x, y - ptr.fenceStart.y);
        if (distPx > 18) {
          if (st.fences.length >= 250) {
            st.fences.shift();
          }
          st.fences.push({
            id: uid('fence'),
            style: curBuild.style,
            x1: ptr.fenceStart.x / W,
            y1: ptr.fenceStart.y / H,
            x2: x / W,
            y2: y / H,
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
      ptr.autoSweepKind = null;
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
