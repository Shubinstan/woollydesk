import { COLLECTIBLE_FLOWERS, COZY_SHEEP_NAMES, SHOP_ITEMS } from '../data/catalog';
import {
  CatEntity,
  CollectibleFlowerId,
  FarmSettings,
  FarmState,
  FenceSegment,
  GrassTuft,
  LifePace,
  MessPile,
  PathPoint,
  PlacedObject,
  Season,
  SheepColor,
  SheepEntity,
  SheepGender,
  SheepMishapKind,
  SheepPersonality,
  SpiritCloud,
  WeatherKind,
} from '../types/farm';
import { loadCachedWeather } from './weatherService';

const PERSONALITIES: SheepPersonality[] = [
  'playful',
  'shy',
  'curious',
  'calm',
  'social',
  'independent',
];

let uidCounter = 1;
export function uid(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function getRealSeasonFromCalendar(d = new Date()): Season {
  const m = d.getMonth();
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}

export function getActiveSeason(state: FarmState, now = new Date()): Season {
  if (state.settings.seasonOverride !== 'auto') {
    return state.settings.seasonOverride;
  }
  return getRealSeasonFromCalendar(now);
}

export function getActiveWeather(state: FarmState, season: Season): WeatherKind {
  if (state.settings.weatherOverride !== 'auto') {
    return state.settings.weatherOverride;
  }
  if (state.weatherCycle) {
    if (state.weatherCycle.current === 'snow' && season !== 'winter') {
      return 'rain';
    }
    return state.weatherCycle.current;
  }
  if (state.settings.realWeatherEnabled && state.liveWeather) {
    return state.liveWeather.weather;
  }
  return 'sunny';
}

export function getNightFactor(state: FarmState, now = new Date()): number {
  const mode = state.settings.timeOfDayOverride;
  if (mode === 'day') return 0;
  if (mode === 'dusk') return 0.55;
  if (mode === 'night') return 1;

  const hour = now.getHours() + now.getMinutes() / 60;
  const sunrise = state.liveWeather?.sunriseHour ?? 6.5;
  const sunset = state.liveWeather?.sunsetHour ?? 19.25;

  if (hour < sunrise - 0.75) return 1;
  if (hour < sunrise + 0.5) {
    return 1 - (hour - (sunrise - 0.75)) / 1.25;
  }
  if (hour < sunset - 0.6) return 0;
  if (hour < sunset + 0.75) {
    return (hour - (sunset - 0.6)) / 1.35;
  }
  return 1;
}

export function getHoursPerSheepYear(pace: LifePace): number {
  if (pace === 'relaxed') return 48;
  if (pace === 'quick') return 4;
  return 12;
}

export function isDarkFleece(color: SheepColor): boolean {
  return color === 'grey' || color === 'brown' || color === 'black';
}

export function getMaxWoolStorage(objects: PlacedObject[]): number {
  let max = 30;
  for (const o of objects) {
    const item = SHOP_ITEMS.find((i) => i.id === o.itemId);
    if (item?.woolStorageBonus) max += item.woolStorageBonus;
  }
  return max;
}

export function getMaxHayStorage(objects: PlacedObject[]): number {
  let max = 30;
  for (const o of objects) {
    const item = SHOP_ITEMS.find((i) => i.id === o.itemId);
    if (item?.hayCapacityBonus) max += item.hayCapacityBonus;
  }
  return max;
}

export function hasTradingPost(objects: PlacedObject[]): boolean {
  return objects.some((o) => o.itemId === 'tradingPost');
}

export function getWoolSellPrices(objects: PlacedObject[]): { light: number; dark: number } {
  const mult = hasTradingPost(objects) ? 1.35 : 1;
  return {
    light: Math.round(6 * mult),
    dark: Math.round(10 * mult),
  };
}

export function createSheep(opts: {
  name: string;
  color: SheepColor;
  gender: SheepGender;
  personality?: SheepPersonality;
  ageYears?: number;
  x: number;
  y: number;
  wool?: number;
  motherName?: string;
  exclusivePartnerName?: string;
  isNightOwl?: boolean;
}): SheepEntity {
  const p =
    opts.personality ?? PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)];
  const nightOwl =
    opts.isNightOwl ??
    (p === 'independent' || p === 'curious' ? Math.random() < 0.55 : Math.random() < 0.18);
  return {
    id: uid('sheep'),
    name: opts.name,
    color: opts.color,
    gender: opts.gender,
    personality: p,
    ageYears: opts.ageYears ?? 1.4,
    motherName: opts.motherName,
    exclusivePartnerName: opts.exclusivePartnerName,
    pregnancyProgress: 0,
    isPregnant: false,
    isNightOwl: nightOwl,
    mishap: null,
    mishapTimer: 0,
    shakeTimer: 0,
    x: opts.x,
    y: opts.y,
    tx: opts.x,
    ty: opts.y,
    dir: Math.random() < 0.5 ? 1 : -1,
    food: 88 + Math.random() * 10,
    water: 88 + Math.random() * 10,
    energy: 90 + Math.random() * 10,
    health: 100,
    wool: opts.wool ?? 85,
    happiness: 94,
    neglectSeconds: 0,
    sweater: null,
    accessory: null,
    activity: 'idle',
    stateTimer: 1.5 + Math.random() * 3,
    animFrame: 0,
    animTimer: 0,
    hopTimer: 0,
    moodBubble: null,
    moodBubbleTimer: 0,
    pairTimeAccum: {},
    tagPartnerId: null,
  };
}

export function createMelissaCat(isOnlineDemo = false): CatEntity {
  return {
    id: uid('cat'),
    name: isOnlineDemo ? 'Shadow' : 'Melissa',
    x: 0.46,
    y: 0.69,
    tx: 0.46,
    ty: 0.69,
    dir: -1,
    pose: 'blep',
    stateTimer: 4.5,
    animTimer: 0,
    animFrame: 0,
    hopTimer: 0,
    purrTimer: 0,
    moodBubble: null,
    moodBubbleTimer: 0,
    flowerGiftCooldown: 150,
  };
}

export function build25DPenFences(): FenceSegment[] {
  // True 2.5D perspective trapezoid pen (narrower at top, wider at bottom — 1:1 like WoollyDesk shot_1!)
  const topL = 0.202;
  const topR = 0.402;
  const botL = 0.18;
  const botR = 0.424;
  const penT = 0.53;
  const penB = 0.835;
  const gateL = 0.278;
  const gateR = 0.328;

  return [
    { id: uid('f'), style: 'wood', x1: topL, y1: penT, x2: topR, y2: penT, isGate: false, gateOpen: false },
    { id: uid('f'), style: 'wood', x1: topL, y1: penT, x2: botL, y2: penB, isGate: false, gateOpen: false },
    { id: uid('f'), style: 'wood', x1: topR, y1: penT, x2: botR, y2: penB, isGate: false, gateOpen: false },
    { id: uid('f'), style: 'wood', x1: botL, y1: penB, x2: gateL, y2: penB, isGate: false, gateOpen: false },
    { id: uid('f'), style: 'wood', x1: gateL, y1: penB, x2: gateR, y2: penB, isGate: true, gateOpen: true },
    { id: uid('f'), style: 'wood', x1: gateR, y1: penB, x2: botR, y2: penB, isGate: false, gateOpen: false },
  ];
}

export function buildSmoothStarterPaths(): PathPoint[] {
  const anchors: Array<[number, number]> = [
    [0.303, 0.85],
    [0.325, 0.885],
    [0.37, 0.875],
    [0.418, 0.815],
    [0.452, 0.74],
    [0.478, 0.665],
    [0.508, 0.63],
    [0.536, 0.634],
  ];
  const pts: PathPoint[] = [];
  for (let i = 0; i < anchors.length - 1; i++) {
    const [x1, y1] = anchors[i];
    const [x2, y2] = anchors[i + 1];
    const sub = 3;
    for (let s = 0; s < sub; s++) {
      const t = s / sub;
      pts.push({
        x: x1 + (x2 - x1) * t,
        y: y1 + (y2 - y1) * t,
        r: 0.014,
        style: 'sand',
      });
    }
  }
  const last = anchors[anchors.length - 1];
  pts.push({ x: last[0], y: last[1], r: 0.014, style: 'sand' });
  return pts;
}

export function pickNewSheepName(existing: SheepEntity[]): string {
  const used = new Set(existing.map((s) => s.name.toLowerCase()));
  const avail = COZY_SHEEP_NAMES.filter((n) => !used.has(n.toLowerCase()));
  if (avail.length > 0) {
    return avail[Math.floor(Math.random() * avail.length)];
  }
  return `Clover ${existing.length + 1}`;
}

export function createDefaultSettings(): FarmSettings {
  return {
    language: 'system',
    realWeatherEnabled: true,
    cityQuery: '',
    weatherOverride: 'auto',
    seasonOverride: 'auto',
    timeOfDayOverride: 'clock',

    sheepAboveIcons: true,
    showRoundButtons: true,
    autumnLeavesOnIcons: true,
    showNamesOnHover: true,
    showMoodBubbles: true,

    hangingStarsEnabled: false,
    starsHangLayer: 'over',
    starStyle: 'classic',
    starColorIndex: 'mixed',

    farmFoldersEnabled: false,
    folderColorMode: 'season',
    folderSingleColorIndex: 0,

    lifePace: 'normal',
    lambsEnabled: true,
    populationLimit: 20,
    animalsCanPassAway: false,

    ambientSoundEnabled: false,
    toolSoundsEnabled: true,
    soundVolume: 0.65,

    buttonsEdge: 'left',
    buttonsYRatio: 0.52,
  };
}

export function createInitialFarmState(preserveSettings?: FarmSettings): FarmState {
  const pond = { x: 0.67, y: 0.64, rx: 0.125, ry: 0.115 };
  const fences = build25DPenFences();
  const paths = buildSmoothStarterPaths();

  const objects: PlacedObject[] = [
    { id: uid('obj'), itemId: 'waterTrough', category: 'utility', x: 0.37, y: 0.785, supply: 92, frozen: false },
    { id: uid('obj'), itemId: 'hayFeeder', category: 'utility', x: 0.235, y: 0.61, supply: 14 },
    { id: uid('obj'), itemId: 'farmBell', category: 'utility', x: 0.252, y: 0.9 },
    {
      id: uid('obj'),
      itemId: 'gardenPlot',
      category: 'utility',
      x: 0.485,
      y: 0.445,
      gardenSlots: [
        { flowerId: 'meadow_daisy', growth: 0.82, watered: true },
        { flowerId: 'royal_lavender', growth: 0.45, watered: true },
        { flowerId: null, growth: 0, watered: false },
      ],
    },
    { id: uid('obj'), itemId: 'vetClinic', category: 'building', x: 0.34, y: 0.38 },
    { id: uid('obj'), itemId: 'lantern', category: 'decor', x: 0.43, y: 0.71 },
    { id: uid('obj'), itemId: 'lantern', category: 'decor', x: 0.545, y: 0.54 },
    { id: uid('obj'), itemId: 'decor_tree', category: 'decor', x: 0.21, y: 0.34 },
    { id: uid('obj'), itemId: 'decor_blossomTree', category: 'decor', x: 0.62, y: 0.39 },
    { id: uid('obj'), itemId: 'decor_tree', category: 'decor', x: 0.775, y: 0.35 },
    { id: uid('obj'), itemId: 'decor_bush', category: 'decor', x: 0.215, y: 0.915 },
    { id: uid('obj'), itemId: 'decor_bush', category: 'decor', x: 0.62, y: 0.905 },
    { id: uid('obj'), itemId: 'decor_bush', category: 'decor', x: 0.79, y: 0.84 },
    { id: uid('obj'), itemId: 'flower_0', category: 'decor', x: 0.505, y: 0.79 },
    { id: uid('obj'), itemId: 'flower_2', category: 'decor', x: 0.54, y: 0.82 },
  ];

  const grass: GrassTuft[] = [];
  for (let i = 0; i < 64; i++) {
    const gx = 0.175 + Math.random() * 0.64;
    const gy = 0.24 + Math.random() * 0.66;
    const pd = Math.hypot((gx - pond.x) / (pond.rx * 1.15), (gy - pond.y) / (pond.ry * 1.15));
    if (pd < 1) continue;
    grass.push({
      id: uid('g'),
      x: gx,
      y: gy,
      growth: 0.45 + Math.random() * 0.55,
      variant: i % 3,
    });
  }

  const isOnlinePagesDemo =
    typeof window !== 'undefined' &&
    !window.webkit?.messageHandlers?.woollyNative &&
    window.location.hostname.endsWith('github.io');

  const ramName = isOnlinePagesDemo ? 'Toffee' : 'Vitalii';
  const eweName = isOnlinePagesDemo ? 'Clover' : 'Diana';

  const vitalii = createSheep({
    name: ramName,
    color: 'brown',
    gender: 'ram',
    personality: 'playful',
    ageYears: 1.5,
    x: 0.26,
    y: 0.67,
    wool: 92,
    exclusivePartnerName: eweName,
    isNightOwl: false,
  });
  vitalii.dir = 1;
  vitalii.accessory = 'scarf_red';

  const diana = createSheep({
    name: eweName,
    color: 'white',
    gender: 'ewe',
    personality: 'social',
    ageYears: 1.4,
    x: 0.34,
    y: 0.68,
    wool: 95,
    exclusivePartnerName: ramName,
    isNightOwl: false,
  });
  diana.dir = -1;
  diana.accessory = 'flower_crown';

  // Vitalii & Diana are lifelong exclusive soulmates!
  vitalii.partnerId = diana.id;
  diana.partnerId = vitalii.id;

  const biscuit = createSheep({
    name: 'Biscuit',
    color: 'cream',
    gender: 'ewe',
    personality: 'curious',
    ageYears: 0.35,
    x: 0.5,
    y: 0.74,
    wool: 60,
    isNightOwl: true, // Cute little night-owl lamb exploring under the lanterns!
  });

  const melissa = createMelissaCat(isOnlinePagesDemo);

  const season = getRealSeasonFromCalendar();
  const piles: MessPile[] = [];
  if (season === 'autumn' || season === 'winter') {
    const kind = season === 'autumn' ? 'leaves' : 'snow';
    for (let i = 0; i < 4; i++) {
      const px = 0.44 + Math.random() * 0.32;
      const py = 0.48 + Math.random() * 0.38;
      const pd = Math.hypot((px - pond.x) / (pond.rx * 1.2), (py - pond.y) / (pond.ry * 1.2));
      if (pd < 1) continue;
      piles.push({
        id: uid('pile'),
        kind,
        x: px,
        y: py,
        amount: 0.78 + Math.random() * 0.22,
        variant: ((i % 3) + 1) as 1 | 2 | 3,
        hasHiddenCoin: i % 2 === 0,
      });
    }
  }

  const cachedLive = loadCachedWeather();

  return {
    version: 4,
    paused: false,
    lastSavedAt: Date.now(),
    coins: 75,
    lightWool: 3,
    darkWool: 2,
    totalWoolCollected: 5,
    hayStored: 14,
    herbalTreats: 3,
    flowerSeeds: 4,
    unlockedSweaters: ['red'],
    unlockedAccessories: ['scarf_red', 'flower_crown'],
    unlockedStars: false,
    unlockedUkStars: false,
    herbarium: { meadow_daisy: 1 },
    wildFlowers: [],
    weatherCycle: {
      current: cachedLive?.weather ?? 'sunny',
      nextChangeInSec: 140,
      rainbowTimerSec: 0,
    },
    sheep: [vitalii, diana, biscuit],
    cat: melissa,
    memories: [],
    objects,
    fences,
    paths,
    grass,
    piles,
    pond,
    settings: preserveSettings ?? createDefaultSettings(),
    liveWeather: cachedLive,
  };
}

/* ── Strict Capsule + Segment Fence Collision & Open-Gate Waypoint Routing ── */

function ccw(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): boolean {
  return (cy - ay) * (bx - ax) > (by - ay) * (cx - ax);
}

export function segmentsIntersect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number
): boolean {
  return (
    ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
  );
}

/** Aspect-corrected distance from point (px, py) to segment (ax, ay)-(bx, by) */
export function pointToSegmentDist(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const aspect = 1.45;
  const pX = px * aspect;
  const aX = ax * aspect;
  const bX = bx * aspect;
  const vx = bX - aX;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-9) return Math.hypot(pX - aX, py - ay);
  const t = Math.max(0, Math.min(1, ((pX - aX) * vx + (py - ay) * vy) / lenSq));
  return Math.hypot(pX - (aX + t * vx), py - (ay + t * vy));
}

/** Strict 100% solid fence check: blocks BOTH line crossing AND body capsule intrusion! */
export function isMoveBlockedByFences(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  fences: FenceSegment[],
  bodyRadius = 0.017
): boolean {
  for (const f of fences) {
    if (f.isGate && f.gateOpen) continue;
    if (segmentsIntersect(x1, y1, x2, y2, f.x1, f.y1, f.x2, f.y2)) {
      return true;
    }
    const dNew = pointToSegmentDist(x2, y2, f.x1, f.y1, f.x2, f.y2);
    if (dNew < bodyRadius) {
      const dOld = pointToSegmentDist(x1, y1, f.x1, f.y1, f.x2, f.y2);
      if (dNew <= dOld + 1e-5) {
        return true;
      }
    }
  }
  return false;
}

function pathCrossesAnySolidFence(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  fences: FenceSegment[]
): boolean {
  for (const f of fences) {
    if (f.isGate && f.gateOpen) continue;
    if (segmentsIntersect(x1, y1, x2, y2, f.x1, f.y1, f.x2, f.y2)) return true;
    if (pointToSegmentDist(x2, y2, f.x1, f.y1, f.x2, f.y2) < 0.019) return true;
  }
  return false;
}

/** Routes through an open gate doorway if direct line crosses a fence wall; returns null if sealed! */
export function routeThroughOpenGate(
  x1: number,
  y1: number,
  tx: number,
  ty: number,
  fences: FenceSegment[]
): { x: number; y: number } | null {
  if (!pathCrossesAnySolidFence(x1, y1, tx, ty, fences)) {
    return { x: tx, y: ty };
  }
  // Find nearest open gate doorway
  const openGates = fences.filter((f) => f.isGate && f.gateOpen);
  for (const g of openGates) {
    const gx = (g.x1 + g.x2) / 2;
    const gy = (g.y1 + g.y2) / 2;
    // Normal vector perpendicular to gate line, stepping slightly through doorway toward target
    const dx = g.x2 - g.x1;
    const dy = g.y2 - g.y1;
    const len = Math.max(0.001, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const sign = (tx - gx) * nx + (ty - gy) * ny >= 0 ? 1 : -1;
    const doorwayX = gx + nx * sign * 0.026;
    const doorwayY = gy + ny * sign * 0.026;

    if (!pathCrossesAnySolidFence(x1, y1, doorwayX, doorwayY, fences)) {
      return { x: doorwayX, y: doorwayY };
    }
  }
  return null;
}

export function isInsidePond(x: number, y: number, pond: FarmState['pond'], margin = 1.0): boolean {
  const nx = (x - pond.x) / (pond.rx * margin);
  const ny = (y - pond.y) / (pond.ry * margin);
  return nx * nx + ny * ny < 1;
}

function findBlockingObstacle(x: number, y: number, piles: MessPile[]): MessPile | null {
  for (const p of piles) {
    if (p.amount < 0.28) continue;
    const rx = 0.038 * (0.55 + 0.45 * p.amount);
    const ry = 0.025 * (0.55 + 0.45 * p.amount);
    const dx = (x - p.x) / rx;
    const dy = (y - p.y) / ry;
    if (dx * dx + dy * dy < 1) {
      return p;
    }
  }
  return null;
}

/** Enforces that Vitalii & Diana can ONLY EVER pair and breed with each other! */
export function canSheepPairTogether(a: SheepEntity, b: SheepEntity): boolean {
  if (a.id === b.id || a.gender === b.gender) return false;
  if (a.ageYears < 1.0 || b.ageYears < 1.0) return false;
  if (a.motherName === b.name || b.motherName === a.name) return false;

  const aLow = a.name.trim().toLowerCase();
  const bLow = b.name.trim().toLowerCase();

  const isVitalii = (n: string) =>
    n === 'vitalii' || n === 'виталий' || n === 'віталій';
  const isDiana = (n: string) =>
    n === 'diana' || n === 'диана' || n === 'діана';

  if (isVitalii(aLow)) return isDiana(bLow);
  if (isDiana(aLow)) return isVitalii(bLow);
  if (isVitalii(bLow)) return isDiana(aLow);
  if (isDiana(bLow)) return isVitalii(aLow);

  if (a.exclusivePartnerName && a.exclusivePartnerName.toLowerCase() !== bLow) return false;
  if (b.exclusivePartnerName && b.exclusivePartnerName.toLowerCase() !== aLow) return false;

  return true;
}

export function rescueSheepFromMishap(state: FarmState, sheep: SheepEntity): boolean {
  if (!sheep.mishap) return false;
  sheep.mishap = null;
  sheep.mishapTimer = 0;
  sheep.activity = 'happy';
  sheep.hopTimer = 0.62;
  sheep.shakeTimer = 0.65;
  sheep.stateTimer = 2.0;
  sheep.happiness = 100;
  sheep.health = Math.min(100, sheep.health + 15);
  sheep.moodBubble = '♥';
  sheep.moodBubbleTimer = 3.0;
  state.coins += 3;
  return true;
}

export function pickGardenSeedFlower(): CollectibleFlowerId {
  const gardenPool = COLLECTIBLE_FLOWERS.filter((f) => f.canGrowInGarden);
  return gardenPool[Math.floor(Math.random() * gardenPool.length)].id;
}

export function spawnWildFlower(
  state: FarmState,
  flowerId: CollectibleFlowerId,
  nearX?: number,
  nearY?: number
) {
  if (!state.wildFlowers) state.wildFlowers = [];
  if (state.wildFlowers.length >= 3) return;

  const fx =
    nearX !== undefined
      ? Math.min(0.81, Math.max(0.18, nearX + (Math.random() - 0.5) * 0.06))
      : 0.19 + Math.random() * 0.61;
  const fy =
    nearY !== undefined
      ? Math.min(0.9, Math.max(0.32, nearY + (Math.random() - 0.5) * 0.05))
      : 0.35 + Math.random() * 0.52;

  if (isInsidePond(fx, fy, state.pond, 1.08)) return;

  state.wildFlowers.push({
    id: uid('wf'),
    flowerId,
    x: fx,
    y: fy,
    spawnedAt: Date.now(),
    ttl: 240,
  });
}

export function applyOfflineCatchup(state: FarmState, nowMs = Date.now()): FarmState {
  const elapsedSec = Math.max(0, (nowMs - (state.lastSavedAt || nowMs)) / 1000);
  if (elapsedSec < 30) {
    return { ...state, lastSavedAt: nowMs };
  }
  const countedSec = Math.min(12 * 3600, elapsedSec);
  const hours = countedSec / 3600;
  const yearHours = getHoursPerSheepYear(state.settings.lifePace);
  const yearsGained = hours / yearHours;

  const updatedGrass = state.grass.map((g) => ({
    ...g,
    growth: Math.min(1, g.growth + hours * 0.22),
  }));

  const updatedSheep = state.sheep.map((s) => ({
    ...s,
    mishap: null,
    mishapTimer: 0,
    ageYears: s.ageYears + yearsGained,
    wool: s.ageYears + yearsGained >= 1 ? Math.min(100, s.wool + hours * 14) : s.wool,
    food: Math.max(70, s.food - hours * 4),
    water: Math.max(70, s.water - hours * 4.5),
    energy: Math.min(100, s.energy + hours * 15),
    neglectSeconds: 0,
  }));

  return {
    ...state,
    lastSavedAt: nowMs,
    grass: updatedGrass,
    sheep: updatedSheep,
  };
}

export interface SimulationEvents {
  toasts: string[];
  newSpirits: SpiritCloud[];
  bleatLamb?: boolean;
}

export function tickFarmSimulation(
  state: FarmState,
  dt: number,
  tStrings: {
    lambBorn: (n: string) => string;
    twinsBorn: (a: string, b: string) => string;
    pairFormed: (a: string, b: string) => string;
    memory: (n: string) => string;
    melissaGift?: (cat: string, flower: string) => string;
    flowerNames?: Record<CollectibleFlowerId, { name: string }>;
    lambGrewUp?: (n: string) => string;
    mishapStarted?: (name: string, label: string) => string;
    mishapLabels?: Record<SheepMishapKind, string>;
  }
): SimulationEvents {
  const events: SimulationEvents = { toasts: [], newSpirits: [] };
  if (state.paused || dt <= 0) return events;

  const now = new Date();
  const season = getActiveSeason(state, now);

  // 0. Living Weather Cycle
  if (!state.weatherCycle) {
    state.weatherCycle = {
      current: state.liveWeather?.weather ?? 'sunny',
      nextChangeInSec: 150,
      rainbowTimerSec: 0,
    };
  }
  if (state.weatherCycle.rainbowTimerSec > 0) {
    state.weatherCycle.rainbowTimerSec = Math.max(0, state.weatherCycle.rainbowTimerSec - dt);
  }
  if (state.settings.weatherOverride === 'auto') {
    state.weatherCycle.nextChangeInSec -= dt;
    if (state.weatherCycle.nextChangeInSec <= 0) {
      const prev = state.weatherCycle.current;
      const pool: WeatherKind[] =
        season === 'winter'
          ? ['sunny', 'cloudy', 'snow', 'snow', 'sunny']
          : season === 'autumn'
          ? ['sunny', 'cloudy', 'rain', 'cloudy', 'rain']
          : ['sunny', 'sunny', 'cloudy', 'rain', 'storm'];
      let next: WeatherKind =
        state.settings.realWeatherEnabled && state.liveWeather && Math.random() < 0.35
          ? state.liveWeather.weather
          : pool[Math.floor(Math.random() * pool.length)];
      if (next === prev) {
        next = prev === 'sunny' ? (season === 'winter' ? 'snow' : 'rain') : 'sunny';
      }
      state.weatherCycle.current = next;
      state.weatherCycle.nextChangeInSec = 140 + Math.random() * 115;

      if ((prev === 'rain' || prev === 'storm') && (next === 'sunny' || next === 'cloudy')) {
        state.weatherCycle.rainbowTimerSec = 75;
        if (Math.random() < 0.65) {
          spawnWildFlower(
            state,
            'rainbow_iris',
            state.pond.x - state.pond.rx * 0.9,
            state.pond.y + 0.06
          );
        }
      }
    }
  }

  const weather = getActiveWeather(state, season);
  const nightFactor = getNightFactor(state, now);
  const isNight = nightFactor > 0.68;

  const yearSeconds = getHoursPerSheepYear(state.settings.lifePace) * 3600;
  const adultAgeDelta = dt / yearSeconds;
  // Growing lambs mature visibly (~9 min in Normal, ~4 min in Quick, ~20 min in Relaxed)!
  const lambGrowSeconds =
    state.settings.lifePace === 'quick'
      ? 240
      : state.settings.lifePace === 'relaxed'
      ? 1200
      : 540;
  const pregnancyDurationSec =
    state.settings.lifePace === 'quick'
      ? 110
      : state.settings.lifePace === 'relaxed'
      ? 480
      : 230;

  // 1. Grass growth
  const grassRate =
    season === 'spring'
      ? 0.011
      : season === 'summer'
      ? 0.0085
      : season === 'autumn'
      ? 0.005
      : 0.0025;
  for (const g of state.grass) {
    if (g.growth >= 1) continue;
    const covered = state.piles.some((p) => Math.hypot((p.x - g.x) * 1.8, p.y - g.y) < 0.055);
    if (!covered) {
      g.growth = Math.min(1, g.growth + grassRate * dt);
    }
  }

  // 2. Troughs, Feeders & Garden Beds
  for (const obj of state.objects) {
    if (obj.itemId === 'waterTrough') {
      if (season !== 'winter' && obj.frozen) obj.frozen = false;
      if ((weather === 'rain' || weather === 'storm') && !obj.frozen) {
        obj.supply = Math.min(100, (obj.supply ?? 60) + dt * 3.5);
      }
      if (season === 'winter' && !obj.frozen && Math.random() < dt * 0.0008) {
        obj.frozen = true;
      }
    } else if (obj.itemId === 'hayFeeder') {
      if ((obj.supply ?? 0) < 3 && state.hayStored > 0) {
        const take = Math.min(5, state.hayStored);
        obj.supply = (obj.supply ?? 0) + take;
        state.hayStored -= take;
      }
    } else if (obj.itemId === 'gardenPlot' && obj.gardenSlots) {
      const isRaining = weather === 'rain' || weather === 'storm';
      for (const slot of obj.gardenSlots) {
        if (isRaining && slot.flowerId) {
          slot.watered = true;
        }
        if (slot.flowerId && slot.growth < 1) {
          const speed = slot.watered ? 1 / 95 : 1 / 260;
          slot.growth = Math.min(1, slot.growth + speed * dt);
        }
      }
    }
  }

  // 3. Seasonal Obstacles (Snow Drifts, Leaf Piles & Rain Puddles)
  if (state.piles.length < 11) {
    let spawnKind: MessPile['kind'] | null = null;
    let spawnProb = 0;

    if (weather === 'rain' || weather === 'storm') {
      spawnKind = season === 'winter' ? 'snow' : 'puddle';
      spawnProb = 0.036 * dt;
    } else if (season === 'winter') {
      spawnKind = 'snow';
      spawnProb = (weather === 'snow' ? 0.044 : 0.013) * dt;
    } else if (season === 'autumn') {
      spawnKind = 'leaves';
      spawnProb = 0.018 * dt;
    }

    if (spawnKind && Math.random() < spawnProb) {
      const px = 0.19 + Math.random() * 0.61;
      const py = 0.36 + Math.random() * 0.52;
      if (
        !isInsidePond(px, py, state.pond, 1.15) &&
        !state.piles.some((q) => Math.hypot((q.x - px) * 1.8, q.y - py) < 0.085)
      ) {
        state.piles.push({
          id: uid('pile'),
          kind: spawnKind,
          x: px,
          y: py,
          amount: 0.85 + Math.random() * 0.15,
          variant: (1 + Math.floor(Math.random() * 3)) as 1 | 2 | 3,
          hasHiddenCoin: Math.random() < 0.28,
        });
      }
    }
  }

  if (weather === 'sunny') {
    for (const p of state.piles) {
      if (p.kind === 'puddle') {
        p.amount -= dt * 0.004;
      } else if (season === 'spring' || season === 'summer') {
        p.amount -= dt * 0.25;
      }
    }
    state.piles = state.piles.filter((p) => p.amount > 0.05);
  }

  // 3b. Rarer, More Special Wild Collectible Flower Spawns (~1 every 4-5 minutes, max 2 on meadow!)
  if (!state.wildFlowers) state.wildFlowers = [];
  for (const wf of state.wildFlowers) {
    wf.ttl -= dt;
  }
  state.wildFlowers = state.wildFlowers.filter((wf) => wf.ttl > 0);

  if (state.wildFlowers.length < 2 && Math.random() < 0.0042 * dt) {
    if ((state.weatherCycle?.rainbowTimerSec ?? 0) > 5) {
      spawnWildFlower(state, 'rainbow_iris', state.pond.x - state.pond.rx, state.pond.y);
    } else if (isNight) {
      const pick: CollectibleFlowerId =
        weather === 'sunny' && Math.random() < 0.3 ? 'starlight_edelweiss' : 'moonlight_lily';
      spawnWildFlower(state, pick);
    } else if (weather === 'rain' || weather === 'storm') {
      spawnWildFlower(state, 'dewdrop_bluebell');
    } else {
      const dayPool: CollectibleFlowerId[] = [
        'meadow_daisy',
        'golden_buttercup',
        'crimson_poppy',
      ];
      spawnWildFlower(state, dayPool[Math.floor(Math.random() * dayPool.length)]);
    }
  }

  // 4. Funny Interactive Sheep Mishap Generator (at most 1 active mishap at a time!)
  const hasAnyMishap = state.sheep.some((s) => !!s.mishap);
  if (!hasAnyMishap && state.sheep.length > 0 && Math.random() < 0.0085 * dt) {
    const candidate = state.sheep[Math.floor(Math.random() * state.sheep.length)];
    let pickedMishap: SheepMishapKind | null = null;

    const nearBush = state.objects.find(
      (o) => o.itemId === 'decor_bush' && Math.hypot(o.x - candidate.x, o.y - candidate.y) < 0.14
    );
    const nearPile = state.piles.find(
      (p) => p.amount > 0.45 && Math.hypot(p.x - candidate.x, p.y - candidate.y) < 0.11
    );

    if (nearBush) {
      pickedMishap = 'stuck_bush';
    } else if (nearPile) {
      pickedMishap = 'stuck_mud';
    } else if (candidate.ageYears >= 1 && candidate.wool >= 62 && Math.random() < 0.45) {
      pickedMishap = 'tangled_burrs';
    } else if (
      (weather === 'rain' || weather === 'snow' || season === 'winter') &&
      !candidate.sweater &&
      candidate.accessory !== 'raincoat_yellow' &&
      candidate.accessory !== 'scarf_red' &&
      Math.random() < 0.5
    ) {
      pickedMishap = 'sneezing_cold';
    } else if (
      state.sheep.length >= 2 &&
      state.sheep.every(
        (other) => other.id === candidate.id || Math.hypot(other.x - candidate.x, other.y - candidate.y) > 0.22
      )
    ) {
      pickedMishap = 'lost_scared';
    } else if (candidate.ageYears >= 1 && candidate.wool >= 55) {
      pickedMishap = 'tangled_burrs';
    }

    if (pickedMishap) {
      candidate.mishap = pickedMishap;
      candidate.mishapTimer = 110; // Self-resolves gently after ~2 min if player is busy
      candidate.activity = 'mishap';
      candidate.stateTimer = 4;
      candidate.hopTimer = 0.4;
      if (tStrings.mishapStarted && tStrings.mishapLabels) {
        events.toasts.push(
          tStrings.mishapStarted(candidate.name, tStrings.mishapLabels[pickedMishap])
        );
      }
    }
  }

  // 5. Soft Sheep-to-Sheep Personal Space Separation (never pushes through fences!)
  for (let i = 0; i < state.sheep.length; i++) {
    for (let j = i + 1; j < state.sheep.length; j++) {
      const a = state.sheep[i];
      const b = state.sheep[j];
      const dx = b.x - a.x;
      const dy = (b.y - a.y) * 1.6;
      const dist = Math.hypot(dx, dy);
      const minSep = 0.036;
      if (dist > 0.0001 && dist < minSep) {
        const push = (minSep - dist) * 0.35 * Math.min(1, dt * 8);
        const ux = (dx / dist) * push;
        const uy = ((dy / dist) * push) / 1.6;
        if (!isMoveBlockedByFences(a.x, a.y, a.x - ux, a.y - uy, state.fences)) {
          a.x = Math.min(0.83, Math.max(0.16, a.x - ux));
          a.y = Math.min(0.92, Math.max(0.25, a.y - uy));
        }
        if (!isMoveBlockedByFences(b.x, b.y, b.x + ux, b.y + uy, state.fences)) {
          b.x = Math.min(0.83, Math.max(0.16, b.x + ux));
          b.y = Math.min(0.92, Math.max(0.25, b.y + uy));
        }
      }
    }
  }

  const vetClinics = state.objects.filter((o) => o.itemId === 'vetClinic');
  const barns = state.objects.filter((o) => o.itemId === 'barn');

  // 6. Update each sheep
  const newborns: SheepEntity[] = [];
  const passedIds = new Set<string>();

  for (const sh of state.sheep) {
    const wasLamb = sh.ageYears < 1.0;
    if (wasLamb) {
      sh.ageYears += dt / lambGrowSeconds;
      if (sh.ageYears >= 1.0) {
        sh.ageYears = 1.02;
        sh.wool = 75;
        sh.hopTimer = 0.65;
        sh.shakeTimer = 0.6;
        sh.moodBubble = '✨';
        sh.moodBubbleTimer = 4.0;
        if (tStrings.lambGrewUp) {
          events.toasts.push(tStrings.lambGrewUp(sh.name));
        }
      }
    } else {
      sh.ageYears += adultAgeDelta;
    }

    const isLamb = sh.ageYears < 1.0;
    sh.hopTimer = Math.max(0, sh.hopTimer - dt);
    sh.shakeTimer = Math.max(0, (sh.shakeTimer ?? 0) - dt);
    if (sh.moodBubbleTimer > 0) {
      sh.moodBubbleTimer = Math.max(0, sh.moodBubbleTimer - dt);
      if (sh.moodBubbleTimer === 0) sh.moodBubble = null;
    }

    if (!isLamb && sh.wool < 100) {
      const woolRate = (100 / (yearSeconds * 0.22)) * (season === 'summer' ? 1.25 : 1.0);
      sh.wool = Math.min(100, sh.wool + woolRate * dt);
    }

    const sleepMult = sh.activity === 'sleep' ? 0.3 : 1.0;
    sh.food = Math.max(0, sh.food - 0.028 * sleepMult * dt);
    sh.water = Math.max(0, sh.water - 0.032 * sleepMult * dt);
    if (sh.activity === 'sleep') {
      sh.energy = Math.min(100, sh.energy + 0.5 * dt);
    } else {
      const ageTire = sh.ageYears > 11 ? 1.45 : 1.0;
      sh.energy = Math.max(0, sh.energy - 0.022 * ageTire * dt);
    }

    if (
      (season === 'winter' &&
        (sh.sweater || sh.accessory === 'scarf_red' || sh.accessory === 'winter_earmuffs')) ||
      ((weather === 'rain' || weather === 'storm') && sh.accessory === 'raincoat_yellow')
    ) {
      sh.happiness = Math.min(100, sh.happiness + 0.03 * dt);
    }

    if (vetClinics.length > 0) {
      sh.health = Math.min(100, sh.health + 0.14 * dt);
      const nearVet = vetClinics.some((v) => Math.hypot(v.x - sh.x, v.y - sh.y) < 0.14);
      if (nearVet) {
        if (sh.mishap === 'sneezing_cold') {
          sh.mishap = null;
          sh.mishapTimer = 0;
        }
        if (sh.health < 99) {
          sh.health = Math.min(100, sh.health + 2.5 * dt);
          if (!sh.moodBubble) {
            sh.moodBubble = '✚';
            sh.moodBubbleTimer = 2.0;
          }
        }
      }
    }

    if (sh.food < 12 || sh.water < 12 || sh.energy < 8) {
      sh.neglectSeconds += dt;
      sh.happiness = Math.max(15, sh.happiness - 0.05 * dt);
      if (sh.neglectSeconds > 900) {
        sh.health = Math.max(5, sh.health - 0.018 * dt);
      }
    } else {
      sh.neglectSeconds = Math.max(0, sh.neglectSeconds - dt * 2);
      if (sh.food > 45 && sh.water > 45) {
        sh.health = Math.min(100, sh.health + 0.06 * dt);
        sh.happiness = Math.min(100, sh.happiness + 0.01 * dt);
      }
    }

    if (state.settings.animalsCanPassAway) {
      const maxLifespan = 13.8 + ((sh.id.charCodeAt(sh.id.length - 1) % 10) / 10) * 1.6;
      if (sh.ageYears >= maxLifespan || (sh.neglectSeconds > 3600 && sh.health <= 6)) {
        passedIds.add(sh.id);
        state.memories.unshift({
          id: sh.id,
          name: sh.name,
          color: sh.color,
          gender: sh.gender,
          personality: sh.personality,
          ageYears: Number(sh.ageYears.toFixed(1)),
          passedAtIso: new Date().toISOString(),
        });
        events.newSpirits.push({
          id: uid('spirit'),
          name: sh.name,
          x: sh.x,
          y: sh.y,
          alpha: 1,
        });
        events.toasts.push(tStrings.memory(sh.name));
        continue;
      }
    }

    // Active Mishap animation & gentle auto-help timeout
    if (sh.mishap) {
      sh.mishapTimer = (sh.mishapTimer ?? 60) - dt;
      sh.activity = 'mishap';
      if (Math.random() < 0.85 * dt) {
        sh.shakeTimer = 0.35;
        if (sh.mishap === 'lost_scared' || sh.mishap === 'stuck_bush') {
          sh.dir = sh.dir === 1 ? -1 : 1;
        }
        if (sh.mishap === 'sneezing_cold') {
          sh.hopTimer = 0.32;
        }
      }
      sh.moodBubble =
        sh.mishap === 'stuck_bush'
          ? '🌿!'
          : sh.mishap === 'stuck_mud'
          ? season === 'winter'
            ? '❄️!'
            : '💧!'
          : sh.mishap === 'tangled_burrs'
          ? '🌰!'
          : sh.mishap === 'lost_scared'
          ? '❓'
          : '🤧';
      sh.moodBubbleTimer = 1.5;

      if ((sh.mishapTimer ?? 0) <= 0) {
        sh.mishap = null;
        sh.mishapTimer = 0;
        sh.activity = 'idle';
        sh.hopTimer = 0.45;
      }
      continue;
    }

    // Exclusive Soulmate Pairing & Breeding (Vitalii <-> Diana ONLY with each other!)
    if (!isLamb) {
      // Clear any invalid legacy partnerId if violating exclusive soulmate rule
      if (sh.partnerId) {
        const curPartner = state.sheep.find((p) => p.id === sh.partnerId);
        if (!curPartner || !canSheepPairTogether(sh, curPartner)) {
          sh.partnerId = undefined;
        }
      }

      if (!sh.partnerId && sh.gender === 'ewe') {
        for (const other of state.sheep) {
          if (!other.partnerId && canSheepPairTogether(sh, other)) {
            const d = Math.hypot(other.x - sh.x, (other.y - sh.y) * 1.5);
            if (d < 0.14) {
              const boost =
                sh.exclusivePartnerName || other.exclusivePartnerName ? 2.5 : 1.3;
              sh.pairTimeAccum[other.id] = (sh.pairTimeAccum[other.id] ?? 0) + dt * boost;
              if (sh.pairTimeAccum[other.id] >= 28) {
                sh.partnerId = other.id;
                other.partnerId = sh.id;
                sh.moodBubble = '♥';
                sh.moodBubbleTimer = 4.5;
                other.moodBubble = '♥';
                other.moodBubbleTimer = 4.5;
                events.toasts.push(tStrings.pairFormed(other.name, sh.name));
                break;
              }
            }
          }
        }
      } else if (sh.partnerId && Math.random() < 0.01 * dt) {
        const partner = state.sheep.find((p) => p.id === sh.partnerId);
        if (partner && Math.hypot(partner.x - sh.x, partner.y - sh.y) < 0.095) {
          sh.dir = partner.x >= sh.x ? 1 : -1;
          partner.dir = sh.x >= partner.x ? 1 : -1;
          sh.moodBubble = '♥';
          sh.moodBubbleTimer = 3.0;
          partner.moodBubble = '♥';
          partner.moodBubbleTimer = 3.0;
        }
      }

      // Pregnancy & Baby Lamb Birth!
      if (
        sh.gender === 'ewe' &&
        sh.partnerId &&
        state.settings.lambsEnabled &&
        state.sheep.length + newborns.length < state.settings.populationLimit
      ) {
        const partner = state.sheep.find((p) => p.id === sh.partnerId);
        if (partner && canSheepPairTogether(sh, partner)) {
          if (!sh.isPregnant && sh.health > 60 && sh.food > 45 && sh.happiness > 60) {
            if (Math.hypot(partner.x - sh.x, partner.y - sh.y) < 0.13 && Math.random() < 0.035 * dt) {
              sh.isPregnant = true;
              sh.pregnancyProgress = 0.02;
              sh.moodBubble = '💕';
              sh.moodBubbleTimer = 3.5;
              partner.moodBubble = '💕';
              partner.moodBubbleTimer = 3.5;
            }
          } else if (sh.isPregnant) {
            sh.pregnancyProgress += dt / pregnancyDurationSec;
            if (sh.pregnancyProgress >= 1) {
              sh.isPregnant = false;
              sh.pregnancyProgress = 0;
              const isTwins =
                Math.random() < 0.18 &&
                state.sheep.length + newborns.length + 2 <= state.settings.populationLimit;

              const pickCoat = (): SheepColor =>
                Math.random() < 0.5 ? partner.color : sh.color;

              // Safe spawn spot beside mum that NEVER crosses a fence!
              const findSafeLambPos = (offsetX: number) => {
                const candX = Math.min(0.81, Math.max(0.18, sh.x + offsetX));
                const candY = Math.min(0.9, Math.max(0.28, sh.y + 0.018));
                if (
                  !isMoveBlockedByFences(sh.x, sh.y, candX, candY, state.fences) &&
                  !isInsidePond(candX, candY, state.pond, 1.05)
                ) {
                  return { x: candX, y: candY };
                }
                return { x: sh.x, y: sh.y + 0.008 };
              };

              const pos1 = findSafeLambPos(0.026);
              const name1 = pickNewSheepName([...state.sheep, ...newborns]);
              const lamb1 = createSheep({
                name: name1,
                color: pickCoat(),
                gender: Math.random() < 0.5 ? 'ewe' : 'ram',
                ageYears: 0.02,
                x: pos1.x,
                y: pos1.y,
                wool: 50,
                motherName: sh.name,
              });
              lamb1.hopTimer = 0.65;
              lamb1.moodBubble = '♥';
              lamb1.moodBubbleTimer = 4;
              newborns.push(lamb1);

              if (isTwins) {
                const pos2 = findSafeLambPos(-0.026);
                const name2 = pickNewSheepName([...state.sheep, ...newborns]);
                const lamb2 = createSheep({
                  name: name2,
                  color: pickCoat(),
                  gender: Math.random() < 0.5 ? 'ewe' : 'ram',
                  ageYears: 0.02,
                  x: pos2.x,
                  y: pos2.y,
                  wool: 50,
                  motherName: sh.name,
                });
                lamb2.hopTimer = 0.65;
                newborns.push(lamb2);
                events.toasts.push(tStrings.twinsBorn(name1, name2));
              } else {
                events.toasts.push(tStrings.lambBorn(name1));
              }
              events.bleatLamb = true;
              sh.hopTimer = 0.5;
              sh.moodBubble = '♥';
              sh.moodBubbleTimer = 5;
              partner.hopTimer = 0.5;
              partner.moodBubble = '♥';
              partner.moodBubbleTimer = 5;
            }
          }
        }
      }
    }

    // 7. Rich Living AI: Zoomies, Daytime Naps, Night Owls, Chats & Strict Fence Collision!
    sh.stateTimer -= dt;
    sh.animTimer += dt;

    if (
      sh.activity === 'walk' ||
      sh.activity === 'tag' ||
      sh.activity === 'shelter' ||
      sh.activity === 'zoomies'
    ) {
      const frameInterval =
        sh.activity === 'zoomies' ? 0.075 : sh.activity === 'tag' ? 0.11 : 0.15;
      if (sh.animTimer >= frameInterval) {
        sh.animTimer = 0;
        sh.animFrame = (sh.animFrame + 1) % 4;
      }

      if (sh.activity === 'zoomies' && sh.hopTimer <= 0 && Math.random() < 1.8 * dt) {
        sh.hopTimer = 0.42;
      }

      const dx = sh.tx - sh.x;
      const dy = sh.ty - sh.y;
      const dist = Math.hypot(dx, dy * 1.8);
      const baseSpeed = isLamb ? 0.038 : sh.ageYears > 11 ? 0.019 : 0.028;
      const mult =
        sh.activity === 'zoomies'
          ? 2.25
          : sh.activity === 'tag'
          ? 1.55
          : sh.personality === 'calm'
          ? 0.82
          : 1.0;
      const step = baseSpeed * mult * dt;

      if (dist <= step || sh.stateTimer <= 0) {
        if (isNight && !sh.isNightOwl) {
          sh.activity = 'sleep';
          sh.stateTimer = 6 + Math.random() * 6;
        } else if (sh.food < 78) {
          sh.activity = 'graze';
          sh.stateTimer = 3.5 + Math.random() * 3.5;
        } else if (sh.water < 78) {
          sh.activity = 'drink';
          sh.stateTimer = 2.8 + Math.random() * 2;
        } else {
          sh.activity = Math.random() < 0.5 ? 'graze' : 'idle';
          sh.stateTimer = 2.2 + Math.random() * 4;
        }
      } else {
        const nx = sh.x + (dx / dist) * step;
        const ny = sh.y + (dy / dist) * (step / 1.8);
        const currentBlocker = findBlockingObstacle(sh.x, sh.y, state.piles);
        const nextBlocker = !currentBlocker ? findBlockingObstacle(nx, ny, state.piles) : null;

        if (nextBlocker) {
          sh.activity = 'idle';
          sh.stateTimer = 1.6 + Math.random();
          sh.moodBubble =
            nextBlocker.kind === 'snow'
              ? '❄️'
              : nextBlocker.kind === 'leaves'
              ? '🍂'
              : '💧';
          sh.moodBubbleTimer = 2.6;
        } else if (
          !isMoveBlockedByFences(sh.x, sh.y, nx, ny, state.fences) &&
          !isInsidePond(nx, ny, state.pond, 0.98)
        ) {
          sh.x = Math.min(0.83, Math.max(0.16, nx));
          sh.y = Math.min(0.92, Math.max(0.24, ny));
          if (Math.abs(dx) > 0.0005) sh.dir = dx > 0 ? 1 : -1;
        } else {
          // Hit a solid fence or pond shore -> stop immediately, never pass through!
          sh.activity = 'idle';
          sh.stateTimer = 0.8 + Math.random() * 0.8;
        }
      }
    } else if (sh.activity === 'graze') {
      if (sh.animTimer >= 0.65) {
        sh.animTimer = 0;
        sh.animFrame = (sh.animFrame + 1) % 2;
      }
      const tuft = state.grass.find(
        (g) => g.growth > 0.22 && Math.hypot(g.x - sh.x, g.y - sh.y) < 0.065
      );
      const feeder = state.objects.find(
        (o) =>
          o.itemId === 'hayFeeder' &&
          (o.supply ?? 0) > 0.2 &&
          Math.hypot(o.x - sh.x, o.y - sh.y) < 0.08
      );
      if (tuft) {
        tuft.growth = Math.max(0.15, tuft.growth - 0.07 * dt);
        sh.food = Math.min(100, sh.food + 4.8 * dt);
      } else if (feeder && feeder.supply) {
        feeder.supply = Math.max(0, feeder.supply - 0.12 * dt);
        sh.food = Math.min(100, sh.food + 6.2 * dt);
      } else {
        sh.food = Math.min(100, sh.food + 1.8 * dt);
      }
      if (sh.stateTimer <= 0) {
        sh.activity = 'idle';
        sh.stateTimer = 1.5 + Math.random() * 2.5;
      }
    } else if (sh.activity === 'drink') {
      if (sh.animTimer >= 0.6) {
        sh.animTimer = 0;
        sh.animFrame = (sh.animFrame + 1) % 2;
      }
      const trough = state.objects.find(
        (o) =>
          o.itemId === 'waterTrough' &&
          !o.frozen &&
          (o.supply ?? 0) > 2 &&
          Math.hypot(o.x - sh.x, o.y - sh.y) < 0.09
      );
      if (trough && trough.supply) {
        trough.supply = Math.max(0, trough.supply - 1.1 * dt);
        sh.water = Math.min(100, sh.water + 8.5 * dt);
      } else if (isInsidePond(sh.x, sh.y, state.pond, 1.25)) {
        sh.water = Math.min(100, sh.water + 8.5 * dt);
      } else {
        sh.water = Math.min(100, sh.water + 2.0 * dt);
      }
      if (sh.stateTimer <= 0) {
        sh.activity = 'idle';
        sh.stateTimer = 1.8 + Math.random() * 2.5;
      }
    } else {
      // Waking up from sleep -> cute wool shake!
      if (sh.stateTimer <= 0) {
        if (sh.activity === 'sleep') {
          sh.shakeTimer = 0.55;
        }

        const goToward = (
          goalX: number,
          goalY: number,
          mode: SheepEntity['activity'],
          dur = 6
        ): boolean => {
          const wp = routeThroughOpenGate(sh.x, sh.y, goalX, goalY, state.fences);
          if (!wp || isInsidePond(wp.x, wp.y, state.pond, 1.0)) return false;
          sh.tx = Math.min(0.82, Math.max(0.17, wp.x));
          sh.ty = Math.min(0.91, Math.max(0.25, wp.y));
          sh.activity = mode;
          sh.animFrame = 0;
          sh.stateTimer = dur;
          return true;
        };

        // 1. Seek Vet Clinic if weak
        if (sh.health < 80 && vetClinics.length > 0) {
          const vc = vetClinics[0];
          if (goToward(vc.x + (Math.random() - 0.5) * 0.05, vc.y + 0.04, 'walk', 6)) {
            continue;
          }
        }

        // 2. Nighttime behavior: sleepers curl up, BUT Night Owls stay awake exploring under lanterns!
        if (isNight || weather === 'storm') {
          if (isNight && sh.isNightOwl && weather !== 'storm' && sh.energy > 22) {
            const roll = Math.random();
            const lantern = state.objects.find((o) => o.itemId === 'lantern');
            if (roll < 0.45 && lantern) {
              if (
                goToward(
                  lantern.x + (Math.random() - 0.5) * 0.06,
                  lantern.y + 0.025,
                  'walk',
                  5
                )
              ) {
                sh.moodBubble = '✨';
                sh.moodBubbleTimer = 3.2;
                continue;
              }
            } else if (roll < 0.72) {
              // Stargaze or visit pond pier at night!
              sh.moodBubble = Math.random() < 0.5 ? '🌙' : '✨';
              sh.moodBubbleTimer = 3.5;
              if (
                goToward(
                  state.pond.x - state.pond.rx * 1.12,
                  state.pond.y + (Math.random() - 0.5) * 0.06,
                  'walk',
                  5.5
                )
              ) {
                continue;
              }
            }
          }

          if (barns.length > 0 && Math.random() < 0.55) {
            const b = barns[0];
            if (
              goToward(
                b.x + (Math.random() - 0.5) * 0.08,
                Math.min(0.91, b.y + 0.04),
                'shelter',
                5
              )
            ) {
              continue;
            }
          }
          if (sh.partnerId) {
            const partner = state.sheep.find((p) => p.id === sh.partnerId);
            if (partner && Math.hypot(partner.x - sh.x, partner.y - sh.y) > 0.055) {
              if (
                goToward(
                  partner.x + (sh.gender === 'ram' ? -0.04 : 0.04),
                  partner.y,
                  'walk',
                  4
                )
              ) {
                continue;
              }
            }
          }
          sh.activity = 'sleep';
          sh.moodBubble = 'z z';
          sh.moodBubbleTimer = 4;
          sh.stateTimer = 6 + Math.random() * 6;
          continue;
        }

        // 3. Lamb follows mum (or goes on a tiny playful dash!)
        if (isLamb && sh.motherName && Math.random() < 0.65) {
          const mum = state.sheep.find((m) => m.name === sh.motherName);
          if (mum && Math.hypot(mum.x - sh.x, mum.y - sh.y) > 0.09) {
            if (
              goToward(
                mum.x + (Math.random() - 0.5) * 0.05,
                mum.y + (Math.random() - 0.5) * 0.04,
                'walk',
                4
              )
            ) {
              continue;
            }
          }
        }

        // 4. Thirsty or Hungry needs
        if (sh.water < 65) {
          const trough = state.objects.find(
            (o) => o.itemId === 'waterTrough' && !o.frozen && (o.supply ?? 0) > 5
          );
          if (trough && goToward(trough.x + (Math.random() - 0.5) * 0.03, trough.y + 0.02, 'walk', 6)) {
            continue;
          }
          if (
            goToward(
              state.pond.x - state.pond.rx * 1.08,
              state.pond.y + (Math.random() - 0.5) * 0.08,
              'walk',
              7
            )
          ) {
            continue;
          }
        }

        if (sh.food < 68) {
          const feeder = state.objects.find(
            (o) => o.itemId === 'hayFeeder' && (o.supply ?? 0) > 0.5
          );
          if (
            feeder &&
            (season === 'winter' || Math.random() < 0.5) &&
            goToward(feeder.x + (Math.random() - 0.5) * 0.03, feeder.y + 0.02, 'walk', 6)
          ) {
            continue;
          }
          const lush = state.grass.filter((g) => g.growth > 0.4);
          if (lush.length > 0) {
            const pick = lush[Math.floor(Math.random() * lush.length)];
            if (goToward(pick.x, pick.y, 'walk', 5.5)) {
              continue;
            }
          }
        }

        // 5. Spontaneous Daytime Sunny Nap! ("спать днем" — especially Night Owls or calm/fed sheep!)
        const dayNapChance = sh.isNightOwl ? 0.28 : sh.personality === 'calm' ? 0.2 : 0.11;
        if (sh.energy < 40 || (weather !== 'rain' && Math.random() < dayNapChance)) {
          sh.activity = 'sleep';
          sh.moodBubble = 'z z';
          sh.moodBubbleTimer = 3.8;
          sh.stateTimer = 5 + Math.random() * 6;
          continue;
        }

        // 6. Spontaneous Zoomies / Joyful Runaway Sprint! ("убегать просто так")
        const zoomieChance = isLamb || sh.personality === 'playful' ? 0.22 : 0.1;
        if (Math.random() < zoomieChance) {
          const wildX = 0.2 + Math.random() * 0.6;
          const wildY = 0.3 + Math.random() * 0.58;
          if (goToward(wildX, wildY, 'zoomies', 3.4)) {
            sh.hopTimer = 0.5;
            sh.moodBubble = '💨';
            sh.moodBubbleTimer = 2.2;
            continue;
          }
        }

        // 7. Spontaneous Gossip / Nose-to-Nose Chat or Staring Contest with Melissa!
        if (state.cat && Math.hypot(state.cat.x - sh.x, state.cat.y - sh.y) < 0.09 && Math.random() < 0.35) {
          sh.dir = state.cat.x >= sh.x ? 1 : -1;
          state.cat.dir = sh.x >= state.cat.x ? 1 : -1;
          sh.activity = 'chat';
          sh.hopTimer = 0.42;
          state.cat.hopTimer = 0.42;
          sh.moodBubble = '🐾';
          sh.moodBubbleTimer = 2.6;
          sh.stateTimer = 2.6;
          continue;
        }

        const chatFriend = state.sheep.find(
          (o) =>
            o.id !== sh.id &&
            o.activity !== 'sleep' &&
            Math.hypot(o.x - sh.x, o.y - sh.y) < 0.085
        );
        if (chatFriend && Math.random() < 0.25) {
          sh.dir = chatFriend.x >= sh.x ? 1 : -1;
          chatFriend.dir = sh.x >= chatFriend.x ? 1 : -1;
          sh.activity = 'chat';
          sh.moodBubble = ['♪', '🍀', '✨', '♥'][Math.floor(Math.random() * 4)];
          sh.moodBubbleTimer = 2.5;
          sh.stateTimer = 2.5;
          continue;
        }

        // 8. Curious Pier Duck-Watching or Partner Stroll
        let targetX = sh.x + (Math.random() - 0.5) * 0.24;
        let targetY = sh.y + (Math.random() - 0.5) * 0.18;

        if (sh.partnerId && Math.random() < 0.55) {
          const partner = state.sheep.find((p) => p.id === sh.partnerId);
          if (partner) {
            targetX = partner.x + (sh.gender === 'ram' ? -0.042 : 0.042);
            targetY = partner.y + (Math.random() - 0.5) * 0.03;
          }
        } else if (Math.random() < 0.2) {
          // Walk over to the wooden pond pier to watch ducks!
          targetX = state.pond.x - state.pond.rx * 1.1;
          targetY = state.pond.y;
          sh.moodBubble = '🦆';
          sh.moodBubbleTimer = 2.4;
        }

        if (!goToward(targetX, targetY, 'walk', 3.5 + Math.random() * 4)) {
          // Stay within current fenced enclosure
          const localX = Math.min(0.82, Math.max(0.17, sh.x + (Math.random() - 0.5) * 0.09));
          const localY = Math.min(0.91, Math.max(0.26, sh.y + (Math.random() - 0.5) * 0.07));
          if (
            !pathCrossesAnySolidFence(sh.x, sh.y, localX, localY, state.fences) &&
            !isInsidePond(localX, localY, state.pond, 1.02)
          ) {
            sh.tx = localX;
            sh.ty = localY;
            sh.activity = 'walk';
            sh.stateTimer = 2.8;
          } else {
            sh.activity = Math.random() < 0.5 ? 'graze' : 'idle';
            sh.stateTimer = 2 + Math.random() * 2;
          }
        }
      }
    }
  }

  // 8. Update Melissa (Black Scottish Fold Cat — ALSO strictly obeys closed fences!)
  if (!state.cat) {
    const isOnlinePagesDemo =
      typeof window !== 'undefined' &&
      !window.webkit?.messageHandlers?.woollyNative &&
      window.location.hostname.endsWith('github.io');
    state.cat = createMelissaCat(isOnlinePagesDemo);
  }
  const cat = state.cat;
  cat.hopTimer = Math.max(0, cat.hopTimer - dt);
  cat.purrTimer = Math.max(0, cat.purrTimer - dt);
  cat.flowerGiftCooldown = Math.max(0, cat.flowerGiftCooldown - dt);
  if (cat.moodBubbleTimer > 0) {
    cat.moodBubbleTimer = Math.max(0, cat.moodBubbleTimer - dt);
    if (cat.moodBubbleTimer === 0) cat.moodBubble = null;
  }

  cat.stateTimer -= dt;
  if (cat.pose === 'walk' || cat.pose === 'play') {
    const dx = cat.tx - cat.x;
    const dy = cat.ty - cat.y;
    const dist = Math.hypot(dx, dy * 1.6);
    const speed = (cat.pose === 'play' ? 0.05 : 0.032) * dt;
    if (dist <= speed || cat.stateTimer <= 0) {
      const roll = Math.random();
      if (isNight && Math.random() < 0.55) {
        cat.pose = 'sleep';
        cat.moodBubble = 'мур~';
        cat.moodBubbleTimer = 3;
        cat.stateTimer = 7 + Math.random() * 7;
      } else if (roll < 0.34) {
        cat.pose = 'blep';
        cat.stateTimer = 4 + Math.random() * 4;
      } else if (roll < 0.62) {
        cat.pose = 'loaf';
        cat.stateTimer = 5 + Math.random() * 5;
      } else {
        cat.pose = 'sprawl';
        cat.stateTimer = 4.5 + Math.random() * 4;
      }

      if (
        cat.purrTimer > 0 &&
        cat.flowerGiftCooldown <= 0 &&
        (state.wildFlowers?.length ?? 0) < 2 &&
        Math.random() < 0.35
      ) {
        cat.flowerGiftCooldown = 240;
        spawnWildFlower(state, 'melissa_blossom', cat.x + 0.03 * cat.dir, cat.y + 0.01);
        cat.moodBubble = '🌸';
        cat.moodBubbleTimer = 4;
        if (tStrings.melissaGift && tStrings.flowerNames) {
          events.toasts.push(
            tStrings.melissaGift(cat.name, tStrings.flowerNames.melissa_blossom.name)
          );
        }
      }
    } else {
      const nx = cat.x + (dx / dist) * speed;
      const ny = cat.y + (dy / dist) * (speed / 1.6);
      if (
        !isMoveBlockedByFences(cat.x, cat.y, nx, ny, state.fences, 0.015) &&
        !isInsidePond(nx, ny, state.pond, 1.0)
      ) {
        cat.x = Math.min(0.83, Math.max(0.17, nx));
        cat.y = Math.min(0.91, Math.max(0.25, ny));
        if (Math.abs(dx) > 0.0005) cat.dir = dx > 0 ? 1 : -1;
      } else {
        // Blocked by closed fence or pond -> sit neatly as a loaf!
        cat.pose = 'loaf';
        cat.stateTimer = 2.2;
      }
    }
  } else if (cat.stateTimer <= 0) {
    let tx = 0.22 + Math.random() * 0.56;
    let ty = 0.34 + Math.random() * 0.52;
    if (isNight && Math.random() < 0.6) {
      const warmSpot =
        state.objects.find((o) => o.itemId === 'lantern' || o.itemId === 'vetClinic') ?? null;
      if (warmSpot) {
        tx = warmSpot.x + 0.03;
        ty = warmSpot.y + 0.025;
      }
    } else if (state.sheep.length > 0 && Math.random() < 0.45) {
      const sh = state.sheep[Math.floor(Math.random() * state.sheep.length)];
      tx = sh.x + (Math.random() - 0.5) * 0.07;
      ty = sh.y + (Math.random() - 0.5) * 0.05;
    }

    const wp = routeThroughOpenGate(cat.x, cat.y, tx, ty, state.fences);
    if (wp && !isInsidePond(wp.x, wp.y, state.pond, 1.06)) {
      cat.tx = Math.min(0.82, Math.max(0.18, wp.x));
      cat.ty = Math.min(0.91, Math.max(0.28, wp.y));
      cat.pose = Math.random() < 0.32 ? 'play' : 'walk';
      cat.stateTimer = 3.5 + Math.random() * 3.5;
    } else {
      cat.pose = Math.random() < 0.5 ? 'blep' : 'sprawl';
      cat.stateTimer = 3.5;
    }
  }

  if (passedIds.size > 0) {
    state.sheep = state.sheep.filter((s) => !passedIds.has(s.id));
    for (const s of state.sheep) {
      if (s.partnerId && passedIds.has(s.partnerId)) {
        s.partnerId = undefined;
      }
    }
  }
  if (newborns.length > 0) {
    state.sheep.push(...newborns);
  }

  return events;
}
