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
    // Prevent snow outside winter in dynamic cycle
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

/** Returns 0 for bright day, 0.5 for dusk, 1 for full night */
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
}): SheepEntity {
  const p =
    opts.personality ?? PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)];
  return {
    id: uid('sheep'),
    name: opts.name,
    color: opts.color,
    gender: opts.gender,
    personality: p,
    ageYears: opts.ageYears ?? 1.4,
    motherName: opts.motherName,
    pregnancyProgress: 0,
    isPregnant: false,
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
    x: 0.45,
    y: 0.67,
    tx: 0.45,
    ty: 0.67,
    dir: 1,
    pose: 'blep',
    stateTimer: 4.5,
    animTimer: 0,
    animFrame: 0,
    hopTimer: 0,
    purrTimer: 0,
    moodBubble: null,
    moodBubbleTimer: 0,
    flowerGiftCooldown: 45,
  };
}

export function buildSmoothStarterPaths(): PathPoint[] {
  // Dense 24-point smooth S-curve from pen gate to pond pier & vet clinic — zero circles!
  const anchors: Array<[number, number]> = [
    [0.298, 0.84],
    [0.32, 0.875],
    [0.365, 0.865],
    [0.41, 0.81],
    [0.445, 0.74],
    [0.47, 0.66],
    [0.505, 0.625],
    [0.535, 0.63],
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

  const penL = 0.185;
  const penR = 0.415;
  const penT = 0.53;
  const penB = 0.83;
  const gateL = 0.275;
  const gateR = 0.32;

  const fences: FenceSegment[] = [
    { id: uid('f'), style: 'wood', x1: penL, y1: penT, x2: penR, y2: penT, isGate: false, gateOpen: false },
    { id: uid('f'), style: 'wood', x1: penL, y1: penT, x2: penL, y2: penB, isGate: false, gateOpen: false },
    { id: uid('f'), style: 'wood', x1: penR, y1: penT, x2: penR, y2: penB, isGate: false, gateOpen: false },
    { id: uid('f'), style: 'wood', x1: penL, y1: penB, x2: gateL, y2: penB, isGate: false, gateOpen: false },
    { id: uid('f'), style: 'wood', x1: gateL, y1: penB, x2: gateR, y2: penB, isGate: true, gateOpen: true },
    { id: uid('f'), style: 'wood', x1: gateR, y1: penB, x2: penR, y2: penB, isGate: false, gateOpen: false },
  ];

  const paths = buildSmoothStarterPaths();

  const objects: PlacedObject[] = [
    { id: uid('obj'), itemId: 'waterTrough', category: 'utility', x: 0.365, y: 0.79, supply: 92, frozen: false },
    { id: uid('obj'), itemId: 'hayFeeder', category: 'utility', x: 0.23, y: 0.61, supply: 14 },
    { id: uid('obj'), itemId: 'farmBell', category: 'utility', x: 0.34, y: 0.855 },
    {
      id: uid('obj'),
      itemId: 'gardenPlot',
      category: 'utility',
      x: 0.48,
      y: 0.49,
      gardenSlots: [
        { flowerId: 'meadow_daisy', growth: 1.0, watered: true },
        { flowerId: 'royal_lavender', growth: 0.65, watered: true },
        { flowerId: null, growth: 0, watered: false },
      ],
    },
    { id: uid('obj'), itemId: 'vetClinic', category: 'building', x: 0.35, y: 0.41 },
    { id: uid('obj'), itemId: 'lantern', category: 'decor', x: 0.445, y: 0.58 },
    { id: uid('obj'), itemId: 'lantern', category: 'decor', x: 0.54, y: 0.46 },
    { id: uid('obj'), itemId: 'decor_tree', category: 'decor', x: 0.215, y: 0.35 },
    { id: uid('obj'), itemId: 'decor_blossomTree', category: 'decor', x: 0.58, y: 0.41 },
    { id: uid('obj'), itemId: 'decor_tree', category: 'decor', x: 0.77, y: 0.36 },
    { id: uid('obj'), itemId: 'decor_bush', category: 'decor', x: 0.24, y: 0.91 },
    { id: uid('obj'), itemId: 'decor_bush', category: 'decor', x: 0.62, y: 0.9 },
    { id: uid('obj'), itemId: 'decor_bush', category: 'decor', x: 0.79, y: 0.84 },
    { id: uid('obj'), itemId: 'flower_0', category: 'decor', x: 0.49, y: 0.78 },
    { id: uid('obj'), itemId: 'flower_2', category: 'decor', x: 0.53, y: 0.82 },
  ];

  const grass: GrassTuft[] = [];
  for (let i = 0; i < 62; i++) {
    const gx = 0.175 + Math.random() * 0.64;
    const gy = 0.28 + Math.random() * 0.62;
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

  const vitalii = createSheep({
    name: isOnlinePagesDemo ? 'Toffee' : 'Vitalii',
    color: 'brown',
    gender: 'ram',
    personality: 'playful',
    ageYears: 1.5,
    x: 0.26,
    y: 0.68,
    wool: 92,
  });
  vitalii.dir = 1;
  vitalii.accessory = 'scarf_red';

  const diana = createSheep({
    name: isOnlinePagesDemo ? 'Clover' : 'Diana',
    color: 'white',
    gender: 'ewe',
    personality: 'social',
    ageYears: 1.4,
    x: 0.33,
    y: 0.69,
    wool: 95,
  });
  diana.dir = -1;
  diana.accessory = 'flower_crown';
  vitalii.pairTimeAccum[diana.id] = 40;
  diana.pairTimeAccum[vitalii.id] = 40;

  const biscuit = createSheep({
    name: 'Biscuit',
    color: 'cream',
    gender: 'ewe',
    personality: 'curious',
    ageYears: 0.5,
    x: 0.49,
    y: 0.74,
    wool: 60,
  });

  const melissa = createMelissaCat(isOnlinePagesDemo);

  const season = getRealSeasonFromCalendar();
  const piles: MessPile[] = [];
  if (season === 'autumn' || season === 'winter') {
    const kind = season === 'autumn' ? 'leaves' : 'snow';
    for (let i = 0; i < 5; i++) {
      const px = 0.21 + Math.random() * 0.55;
      const py = 0.46 + Math.random() * 0.42;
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
    version: 3,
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
    wildFlowers: [
      {
        id: uid('wf'),
        flowerId: 'golden_buttercup',
        x: 0.51,
        y: 0.72,
        spawnedAt: Date.now(),
        ttl: 240,
      },
    ],
    weatherCycle: {
      current: cachedLive?.weather ?? 'sunny',
      nextChangeInSec: 150,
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

/* ── Geometry & Obstacle Collision Helpers ── */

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

function crossesClosedFence(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  fences: FenceSegment[]
): boolean {
  for (const f of fences) {
    if (f.isGate && f.gateOpen) continue;
    if (segmentsIntersect(x1, y1, x2, y2, f.x1, f.y1, f.x2, f.y2)) {
      return true;
    }
  }
  return false;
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
  if (state.wildFlowers.length >= 6) return;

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
    ttl: 260,
  });
}

/** Gentle offline catch-up when returning after sleep / shutdown (up to 12 hours max) */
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
  discoveredFlowerId?: CollectibleFlowerId;
  melissaGiftFlowerId?: CollectibleFlowerId;
}

/** Main real-time tick */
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
  }
): SimulationEvents {
  const events: SimulationEvents = { toasts: [], newSpirits: [] };
  if (state.paused || dt <= 0) return events;

  const now = new Date();
  const season = getActiveSeason(state, now);

  // 0. Living Dynamic Weather Cycle (changes smoothly over time + spawns rainbows after rain!)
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
      // Blend in live local weather 35% of the time if available
      let next: WeatherKind =
        state.settings.realWeatherEnabled && state.liveWeather && Math.random() < 0.35
          ? state.liveWeather.weather
          : pool[Math.floor(Math.random() * pool.length)];
      if (next === prev) {
        next = prev === 'sunny' ? (season === 'winter' ? 'snow' : 'rain') : 'sunny';
      }
      state.weatherCycle.current = next;
      state.weatherCycle.nextChangeInSec = 135 + Math.random() * 110;

      // Trigger dreamy 75-second Rainbow right after rain/storm clears!
      if ((prev === 'rain' || prev === 'storm') && (next === 'sunny' || next === 'cloudy')) {
        state.weatherCycle.rainbowTimerSec = 75;
        spawnWildFlower(
          state,
          'rainbow_iris',
          state.pond.x - state.pond.rx * 0.9,
          state.pond.y + 0.06
        );
      }
    }
  }

  const weather = getActiveWeather(state, season);
  const nightFactor = getNightFactor(state, now);
  const isNight = nightFactor > 0.68;

  const yearSeconds = getHoursPerSheepYear(state.settings.lifePace) * 3600;
  const ageDelta = dt / yearSeconds;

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

  // 2. Troughs, Feeders, and Garden Bed Flower Growth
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
          const speed = slot.watered ? 1 / 72 : 1 / 210;
          slot.growth = Math.min(1, slot.growth + speed * dt);
        }
      }
    }
  }

  // 3. Obstacles: Snow Drifts (winter), Leaf Piles (autumn), AND Rain Puddles (rain/storm)!
  if (state.piles.length < 13) {
    let spawnKind: MessPile['kind'] | null = null;
    let spawnProb = 0;

    if (weather === 'rain' || weather === 'storm') {
      spawnKind = season === 'winter' ? 'snow' : 'puddle';
      spawnProb = 0.048 * dt;
    } else if (season === 'winter') {
      spawnKind = 'snow';
      spawnProb = (weather === 'snow' ? 0.052 : 0.016) * dt;
    } else if (season === 'autumn') {
      spawnKind = 'leaves';
      spawnProb = 0.022 * dt;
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

  // Puddles slowly evaporate in bright sunshine (unless user sweeps them away first!)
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

  // 3b. Conditional Wild Collectible Flower Spawning on Meadow
  if (!state.wildFlowers) state.wildFlowers = [];
  for (const wf of state.wildFlowers) {
    wf.ttl -= dt;
  }
  state.wildFlowers = state.wildFlowers.filter((wf) => wf.ttl > 0);

  if (state.wildFlowers.length < 4 && Math.random() < 0.018 * dt) {
    if ((state.weatherCycle?.rainbowTimerSec ?? 0) > 5) {
      spawnWildFlower(state, 'rainbow_iris', state.pond.x - state.pond.rx, state.pond.y);
    } else if (isNight) {
      const pick: CollectibleFlowerId =
        weather === 'sunny' && Math.random() < 0.35 ? 'starlight_edelweiss' : 'moonlight_lily';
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

  // 4. Veterinary Cottage passive healing aura
  const vetClinics = state.objects.filter((o) => o.itemId === 'vetClinic');
  const barns = state.objects.filter((o) => o.itemId === 'barn');

  // 5. Update each sheep
  const newborns: SheepEntity[] = [];
  const passedIds = new Set<string>();

  for (const sh of state.sheep) {
    const isLamb = sh.ageYears < 1.0;
    sh.ageYears += ageDelta;
    sh.hopTimer = Math.max(0, sh.hopTimer - dt);
    if (sh.moodBubbleTimer > 0) {
      sh.moodBubbleTimer = Math.max(0, sh.moodBubbleTimer - dt);
      if (sh.moodBubbleTimer === 0) sh.moodBubble = null;
    }

    if (!isLamb && sh.wool < 100) {
      const woolRate = (100 / (yearSeconds * 0.25)) * (season === 'summer' ? 1.2 : 1.0);
      sh.wool = Math.min(100, sh.wool + woolRate * dt);
    }

    const sleepMult = sh.activity === 'sleep' ? 0.3 : 1.0;
    sh.food = Math.max(0, sh.food - 0.028 * sleepMult * dt);
    sh.water = Math.max(0, sh.water - 0.032 * sleepMult * dt);
    if (sh.activity === 'sleep') {
      sh.energy = Math.min(100, sh.energy + 0.45 * dt);
    } else {
      const ageTire = sh.ageYears > 11 ? 1.45 : 1.0;
      sh.energy = Math.max(0, sh.energy - 0.022 * ageTire * dt);
    }

    // Outfit comfort bonuses (sweaters/scarf/earmuffs in winter; raincoat in rain!)
    if (
      (season === 'winter' && (sh.sweater || sh.accessory === 'scarf_red' || sh.accessory === 'winter_earmuffs')) ||
      ((weather === 'rain' || weather === 'storm') && sh.accessory === 'raincoat_yellow')
    ) {
      sh.happiness = Math.min(100, sh.happiness + 0.03 * dt);
    }

    // Vet Clinic care aura!
    if (vetClinics.length > 0) {
      sh.health = Math.min(100, sh.health + 0.14 * dt);
      const nearVet = vetClinics.some((v) => Math.hypot(v.x - sh.x, v.y - sh.y) < 0.14);
      if (nearVet && sh.health < 99) {
        sh.health = Math.min(100, sh.health + 2.5 * dt);
        if (!sh.moodBubble) {
          sh.moodBubble = '✚';
          sh.moodBubbleTimer = 2.0;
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

    // Pairing & Sweet Nose-Nuzzle Moments
    if (!isLamb) {
      if (!sh.partnerId && sh.gender === 'ewe') {
        for (const other of state.sheep) {
          if (
            other.id !== sh.id &&
            other.ageYears >= 1.0 &&
            other.gender === 'ram' &&
            !other.partnerId
          ) {
            const d = Math.hypot(other.x - sh.x, (other.y - sh.y) * 1.6);
            if (d < 0.12) {
              const socialBoost =
                sh.personality === 'social' || other.personality === 'social' ? 1.5 : 1.0;
              sh.pairTimeAccum[other.id] = (sh.pairTimeAccum[other.id] ?? 0) + dt * socialBoost;
              if (sh.pairTimeAccum[other.id] >= 42) {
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
      } else if (sh.partnerId && Math.random() < 0.006 * dt) {
        // Cozy affectionate pair nose-nuzzle!
        const partner = state.sheep.find((p) => p.id === sh.partnerId);
        if (partner && Math.hypot(partner.x - sh.x, partner.y - sh.y) < 0.085 && !isNight) {
          sh.dir = partner.x >= sh.x ? 1 : -1;
          partner.dir = sh.x >= partner.x ? 1 : -1;
          sh.moodBubble = '♥';
          sh.moodBubbleTimer = 3.0;
          partner.moodBubble = '♥';
          partner.moodBubbleTimer = 3.0;
        }
      }

      if (
        sh.gender === 'ewe' &&
        sh.partnerId &&
        state.settings.lambsEnabled &&
        state.sheep.length + newborns.length < state.settings.populationLimit
      ) {
        if (!sh.isPregnant && sh.health > 65 && sh.food > 50) {
          const partner = state.sheep.find((p) => p.id === sh.partnerId);
          if (partner && Math.hypot(partner.x - sh.x, partner.y - sh.y) < 0.14) {
            sh.isPregnant = true;
            sh.pregnancyProgress = 0;
          }
        } else if (sh.isPregnant) {
          const fiveFarmMonthsSec = yearSeconds * (5 / 12);
          sh.pregnancyProgress += dt / fiveFarmMonthsSec;
          if (sh.pregnancyProgress >= 1) {
            sh.isPregnant = false;
            sh.pregnancyProgress = 0;
            const father = state.sheep.find((p) => p.id === sh.partnerId);
            const isTwins =
              Math.random() < 0.18 &&
              state.sheep.length + newborns.length + 2 <= state.settings.populationLimit;

            const pickCoat = (): SheepColor =>
              father && Math.random() < 0.5 ? father.color : sh.color;

            const name1 = pickNewSheepName([...state.sheep, ...newborns]);
            const lamb1 = createSheep({
              name: name1,
              color: pickCoat(),
              gender: Math.random() < 0.5 ? 'ewe' : 'ram',
              ageYears: 0.02,
              x: Math.min(0.81, Math.max(0.18, sh.x + 0.025)),
              y: Math.min(0.91, Math.max(0.28, sh.y + 0.02)),
              wool: 50,
              motherName: sh.name,
            });
            newborns.push(lamb1);

            if (isTwins) {
              const name2 = pickNewSheepName([...state.sheep, ...newborns]);
              const lamb2 = createSheep({
                name: name2,
                color: pickCoat(),
                gender: Math.random() < 0.5 ? 'ewe' : 'ram',
                ageYears: 0.02,
                x: Math.min(0.81, Math.max(0.18, sh.x - 0.025)),
                y: Math.min(0.91, Math.max(0.28, sh.y + 0.022)),
                wool: 50,
                motherName: sh.name,
              });
              newborns.push(lamb2);
              events.toasts.push(tStrings.twinsBorn(name1, name2));
            } else {
              events.toasts.push(tStrings.lambBorn(name1));
            }
            events.bleatLamb = true;
            sh.moodBubble = '♥';
            sh.moodBubbleTimer = 5;
          }
        }
      }
    }

    // AI Movement & Obstacle Blocking (Snow Drifts, Leaf Piles & Rain Puddles!)
    sh.stateTimer -= dt;
    sh.animTimer += dt;

    if (sh.activity === 'walk' || sh.activity === 'tag' || sh.activity === 'shelter') {
      const frameInterval = sh.activity === 'tag' ? 0.11 : 0.15;
      if (sh.animTimer >= frameInterval) {
        sh.animTimer = 0;
        sh.animFrame = (sh.animFrame + 1) % 4;
      }

      const dx = sh.tx - sh.x;
      const dy = sh.ty - sh.y;
      const dist = Math.hypot(dx, dy * 1.8);
      const baseSpeed = isLamb ? 0.036 : sh.ageYears > 11 ? 0.019 : 0.027;
      const mult = sh.activity === 'tag' ? 1.55 : sh.personality === 'calm' ? 0.82 : 1.0;
      const step = baseSpeed * mult * dt;

      if (dist <= step || sh.stateTimer <= 0) {
        if (isNight || weather === 'storm') {
          sh.activity = 'sleep';
          sh.stateTimer = 5 + Math.random() * 6;
        } else if (sh.food < 78) {
          sh.activity = 'graze';
          sh.stateTimer = 3.5 + Math.random() * 3.5;
        } else if (sh.water < 78) {
          sh.activity = 'drink';
          sh.stateTimer = 2.8 + Math.random() * 2;
        } else {
          sh.activity = Math.random() < 0.5 ? 'graze' : 'idle';
          sh.stateTimer = 2.5 + Math.random() * 4.5;
        }
      } else {
        const nx = sh.x + (dx / dist) * step;
        const ny = sh.y + (dy / dist) * (step / 1.8);
        const currentBlocker = findBlockingObstacle(sh.x, sh.y, state.piles);
        const nextBlocker = !currentBlocker ? findBlockingObstacle(nx, ny, state.piles) : null;

        if (nextBlocker) {
          // Physically blocked by snow drift, leaf pile, or rain puddle!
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
          !crossesClosedFence(sh.x, sh.y, nx, ny, state.fences) &&
          !isInsidePond(nx, ny, state.pond, 0.96)
        ) {
          sh.x = Math.min(0.83, Math.max(0.16, nx));
          sh.y = Math.min(0.92, Math.max(0.25, ny));
          if (Math.abs(dx) > 0.001) sh.dir = dx > 0 ? 1 : -1;
        } else {
          sh.activity = 'idle';
          sh.stateTimer = 0.7;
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
      if (sh.stateTimer <= 0) {
        // Walk to Vet Clinic if feeling weak!
        if (sh.health < 80 && vetClinics.length > 0) {
          const vc = vetClinics[0];
          const tx = vc.x + (Math.random() - 0.5) * 0.05;
          const ty = vc.y + 0.04;
          if (!crossesClosedFence(sh.x, sh.y, tx, ty, state.fences)) {
            sh.tx = tx;
            sh.ty = ty;
            sh.activity = 'walk';
            sh.stateTimer = 6;
            continue;
          }
        }

        if (isNight || weather === 'storm') {
          if (barns.length > 0 && Math.random() < 0.6) {
            const b = barns[0];
            const tx = b.x + (Math.random() - 0.5) * 0.08;
            const ty = Math.min(0.92, b.y + 0.03 + Math.random() * 0.05);
            if (!crossesClosedFence(sh.x, sh.y, tx, ty, state.fences)) {
              sh.tx = tx;
              sh.ty = ty;
              sh.activity = 'shelter';
              sh.stateTimer = 5;
              continue;
            }
          }
          // Bonded pairs curl up next to each other at night!
          if (sh.partnerId) {
            const partner = state.sheep.find((p) => p.id === sh.partnerId);
            if (partner && Math.hypot(partner.x - sh.x, partner.y - sh.y) > 0.06) {
              const tx = partner.x + (sh.gender === 'ram' ? -0.035 : 0.035);
              const ty = partner.y;
              if (!crossesClosedFence(sh.x, sh.y, tx, ty, state.fences)) {
                sh.tx = tx;
                sh.ty = ty;
                sh.activity = 'walk';
                sh.stateTimer = 4;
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

        if (isLamb && sh.motherName) {
          const mum = state.sheep.find((m) => m.name === sh.motherName);
          if (mum && Math.hypot(mum.x - sh.x, mum.y - sh.y) > 0.09) {
            const tx = mum.x + (Math.random() - 0.5) * 0.05;
            const ty = mum.y + (Math.random() - 0.5) * 0.04;
            if (!crossesClosedFence(sh.x, sh.y, tx, ty, state.fences)) {
              sh.tx = tx;
              sh.ty = ty;
              sh.activity = 'walk';
              sh.stateTimer = 4;
              continue;
            }
          }
        }

        if (sh.water < 65) {
          const trough = state.objects.find(
            (o) =>
              o.itemId === 'waterTrough' &&
              !o.frozen &&
              (o.supply ?? 0) > 5 &&
              !crossesClosedFence(sh.x, sh.y, o.x, o.y + 0.02, state.fences)
          );
          if (trough) {
            sh.tx = trough.x + (Math.random() - 0.5) * 0.03;
            sh.ty = trough.y + 0.02;
            sh.activity = 'walk';
            sh.stateTimer = 7;
            continue;
          }
          const shoreX = state.pond.x - state.pond.rx * 1.08;
          const shoreY = state.pond.y + (Math.random() - 0.5) * 0.08;
          if (!crossesClosedFence(sh.x, sh.y, shoreX, shoreY, state.fences)) {
            sh.tx = shoreX;
            sh.ty = shoreY;
            sh.activity = 'walk';
            sh.stateTimer = 8;
            continue;
          }
        }

        if (sh.food < 68) {
          const feeder = state.objects.find(
            (o) =>
              o.itemId === 'hayFeeder' &&
              (o.supply ?? 0) > 0.5 &&
              !crossesClosedFence(sh.x, sh.y, o.x, o.y + 0.02, state.fences)
          );
          if (feeder && (season === 'winter' || Math.random() < 0.5)) {
            sh.tx = feeder.x + (Math.random() - 0.5) * 0.03;
            sh.ty = feeder.y + 0.02;
            sh.activity = 'walk';
            sh.stateTimer = 7;
            continue;
          }
          const lush = state.grass.filter(
            (g) => g.growth > 0.4 && !crossesClosedFence(sh.x, sh.y, g.x, g.y, state.fences)
          );
          if (lush.length > 0) {
            const pick = lush[Math.floor(Math.random() * lush.length)];
            sh.tx = pick.x;
            sh.ty = pick.y;
            sh.activity = 'walk';
            sh.stateTimer = 6;
            continue;
          }
        }

        if (sh.energy < 35 || (sh.ageYears > 11 && Math.random() < 0.35)) {
          sh.activity = 'sleep';
          sh.moodBubble = 'z z';
          sh.moodBubbleTimer = 3.5;
          sh.stateTimer = 5 + Math.random() * 5;
          continue;
        }

        if ((sh.personality === 'playful' || isLamb) && Math.random() < 0.22) {
          const friend = state.sheep.find(
            (o) => o.id !== sh.id && Math.hypot(o.x - sh.x, o.y - sh.y) < 0.16
          );
          if (friend && !crossesClosedFence(sh.x, sh.y, friend.x, friend.y, state.fences)) {
            sh.activity = 'tag';
            sh.hopTimer = 0.55;
            sh.tx = Math.min(0.81, Math.max(0.18, friend.x + (Math.random() - 0.5) * 0.06));
            sh.ty = Math.min(0.91, Math.max(0.28, friend.y + (Math.random() - 0.5) * 0.05));
            sh.stateTimer = 2.8;
            continue;
          }
          sh.activity = 'happy';
          sh.hopTimer = 0.62;
          sh.stateTimer = 1.4;
          continue;
        }

        let targetX = sh.x + (Math.random() - 0.5) * 0.22;
        let targetY = sh.y + (Math.random() - 0.5) * 0.16;

        if (sh.partnerId && Math.random() < 0.58) {
          const partner = state.sheep.find((p) => p.id === sh.partnerId);
          if (partner) {
            targetX = partner.x + (Math.random() - 0.5) * 0.055;
            targetY = partner.y + (Math.random() - 0.5) * 0.04;
          }
        } else if (sh.personality === 'curious' && state.objects.length > 0 && Math.random() < 0.35) {
          const obj = state.objects[Math.floor(Math.random() * state.objects.length)];
          targetX = obj.x + (Math.random() - 0.5) * 0.06;
          targetY = obj.y + 0.03;
        }

        targetX = Math.min(0.82, Math.max(0.17, targetX));
        targetY = Math.min(0.91, Math.max(0.28, targetY));

        if (
          !crossesClosedFence(sh.x, sh.y, targetX, targetY, state.fences) &&
          !isInsidePond(targetX, targetY, state.pond, 1.02)
        ) {
          sh.tx = targetX;
          sh.ty = targetY;
          sh.activity = 'walk';
          sh.animFrame = 0;
          sh.stateTimer = 3 + Math.random() * 4.5;
        } else {
          sh.activity = Math.random() < 0.5 ? 'graze' : 'idle';
          sh.stateTimer = 2 + Math.random() * 2.5;
        }
      }
    }
  }

  // 6. Update Melissa (Black Scottish Fold Cat AI!)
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
    const speed = (cat.pose === 'play' ? 0.045 : 0.031) * dt;
    if (dist <= speed || cat.stateTimer <= 0) {
      // Arrived -> pick an adorable Scottish Fold pose!
      const roll = Math.random();
      if (isNight) {
        cat.pose = 'sleep';
        cat.moodBubble = 'мур~';
        cat.moodBubbleTimer = 3;
        cat.stateTimer = 7 + Math.random() * 7;
      } else if (roll < 0.34) {
        cat.pose = 'blep'; // Photo 1 pink tongue blep!
        cat.stateTimer = 4 + Math.random() * 4;
      } else if (roll < 0.62) {
        cat.pose = 'loaf'; // Photos 2, 3, 5 cozy tucked paws!
        cat.stateTimer = 5 + Math.random() * 5;
      } else {
        cat.pose = 'sprawl'; // Photo 4 hilarious belly-up sprawl!
        cat.stateTimer = 4.5 + Math.random() * 4;
      }

      // Happy Melissa occasionally discovers a rare Melissa Blossom on the meadow!
      if (cat.purrTimer > 0 && cat.flowerGiftCooldown <= 0 && (state.wildFlowers?.length ?? 0) < 6) {
        cat.flowerGiftCooldown = 95;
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
      if (!isInsidePond(nx, ny, state.pond, 1.0)) {
        cat.x = Math.min(0.83, Math.max(0.17, nx));
        cat.y = Math.min(0.91, Math.max(0.28, ny));
        if (Math.abs(dx) > 0.001) cat.dir = dx > 0 ? 1 : -1;
      } else {
        cat.pose = 'loaf';
        cat.stateTimer = 2;
      }
    }
  } else if (cat.stateTimer <= 0) {
    if (isNight && Math.random() < 0.72) {
      // Nap near a glowing lantern or vet clinic
      const warmSpot =
        state.objects.find((o) => o.itemId === 'lantern' || o.itemId === 'vetClinic') ?? null;
      if (warmSpot && Math.hypot(warmSpot.x - cat.x, warmSpot.y - cat.y) > 0.07) {
        cat.tx = Math.min(0.82, Math.max(0.18, warmSpot.x + 0.03));
        cat.ty = Math.min(0.9, Math.max(0.3, warmSpot.y + 0.025));
        cat.pose = 'walk';
        cat.stateTimer = 5;
      } else {
        cat.pose = 'sleep';
        cat.stateTimer = 8 + Math.random() * 6;
      }
    } else {
      // Stroll near a sheep, garden bed, or pond pier!
      let tx = 0.22 + Math.random() * 0.56;
      let ty = 0.36 + Math.random() * 0.5;
      if (state.sheep.length > 0 && Math.random() < 0.48) {
        const sh = state.sheep[Math.floor(Math.random() * state.sheep.length)];
        tx = sh.x + (Math.random() - 0.5) * 0.08;
        ty = sh.y + (Math.random() - 0.5) * 0.06;
      }
      if (!isInsidePond(tx, ty, state.pond, 1.08)) {
        cat.tx = Math.min(0.82, Math.max(0.18, tx));
        cat.ty = Math.min(0.91, Math.max(0.3, ty));
        cat.pose = Math.random() < 0.3 ? 'play' : 'walk';
        cat.stateTimer = 3.5 + Math.random() * 3.5;
      } else {
        cat.pose = 'blep';
        cat.stateTimer = 3.5;
      }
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
