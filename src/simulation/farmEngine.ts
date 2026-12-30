import {
  canSheepWearAccessory,
  COLLECTIBLE_FLOWERS,
  COZY_SHEEP_NAMES,
  getObjectFootprint,
  isCatHouseItem,
  isSheepHouseItem,
  SHOP_ITEMS,
} from '../data/catalog';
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
  isImmortal?: boolean;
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
    isImmortal: opts.isImmortal,
    pregnancyProgress: 0,
    isPregnant: false,
    isNightOwl: nightOwl,
    mishap: null,
    mishapTimer: 0,
    shakeTimer: 0,
    waypoints: [],
    swimTimer: 0,
    vetVisitTimer: 0,
    vetClinicId: null,
    bandageTimer: 0,
    shelterObjId: null,
    shelterTimer: 0,
    dizzyTimer: 0,
    stuckTimer: 0,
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
    food: 92,
    water: 92,
    moodBubble: null,
    moodBubbleTimer: 0,
    flowerGiftCooldown: 150,
    waypoints: [],
    puffedTimer: 0,
    dizzyTimer: 0,
    stuckTimer: 0,
    vetVisitTimer: 0,
    vetClinicId: null,
    bandageTimer: 0,
    houseObjId: null,
    houseTimer: 0,
    meowCooldown: 28 + Math.random() * 25,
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
    animalsCanPassAway: true,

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
    { id: uid('obj'), itemId: 'catFoodBowl', category: 'utility', x: 0.446, y: 0.635, supply: 88 },
    { id: uid('obj'), itemId: 'catWaterBowl', category: 'utility', x: 0.492, y: 0.635, supply: 92, frozen: false },
    { id: uid('obj'), itemId: 'farmBell', category: 'utility', x: 0.348, y: 0.884 },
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
    { id: uid('obj'), itemId: 'lantern', category: 'decor', x: 0.445, y: 0.71 },
    { id: uid('obj'), itemId: 'lantern', category: 'decor', x: 0.545, y: 0.54 },
    { id: uid('obj'), itemId: 'decor_tree', category: 'decor', x: 0.21, y: 0.34 },
    { id: uid('obj'), itemId: 'decor_blossomTree', category: 'decor', x: 0.62, y: 0.39 },
    { id: uid('obj'), itemId: 'decor_tree', category: 'decor', x: 0.775, y: 0.35 },
    { id: uid('obj'), itemId: 'decor_bush', category: 'decor', x: 0.138, y: 0.912 },
    { id: uid('obj'), itemId: 'decor_bush', category: 'decor', x: 0.62, y: 0.905 },
    { id: uid('obj'), itemId: 'decor_bush', category: 'decor', x: 0.79, y: 0.84 },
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
    isImmortal: true,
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
    isImmortal: true,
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
    for (const [px, py, idx] of [
      [0.495, 0.59, 0],
      [0.575, 0.46, 1],
      [0.485, 0.88, 2],
    ] as Array<[number, number, number]>) {
      piles.push({
        id: uid('pile'),
        kind,
        x: px,
        y: py,
        amount: 0.78 + Math.random() * 0.2,
        variant: ((idx % 3) + 1) as 1 | 2 | 3,
        hasHiddenCoin: idx % 2 === 0,
      });
    }
  }

  const cachedLive = loadCachedWeather();

  return {
    version: 7,
    revision: 1,
    paused: false,
    lastSavedAt: Date.now(),
    coins: 75,
    lightWool: 3,
    darkWool: 2,
    totalWoolCollected: 5,
    hayStored: 14,
    catFoodStored: 12,
    herbalTreats: 3,
    flowerSeeds: 4,
    bellCombo: 0,
    bellBoostTimer: 0,
    unlockedSweaters: ['red'],
    unlockedAccessories: ['scarf_red', 'flower_crown', 'baby_bib'],
    unlockedStars: false,
    unlockedUkStars: false,
    herbarium: { meadow_daisy: 1 },
    inventory: {},
    wildFlowers: [
      {
        id: uid('wf'),
        flowerId: 'meadow_daisy',
        x: 0.515,
        y: 0.8,
        spawnedAt: Date.now(),
        ttl: 300,
      },
    ],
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

function minSolidFenceDist(px: number, py: number, fences: FenceSegment[]): number {
  let best = 999;
  for (const f of fences) {
    if (f.isGate && f.gateOpen) continue;
    const d = pointToSegmentDist(px, py, f.x1, f.y1, f.x2, f.y2);
    if (d < best) best = d;
  }
  return best;
}

/** Gently pushes any animal out of tight fence corners or pond overlap so it can NEVER get trapped! */
export function depenetrateFromFencesAndPond(
  x: number,
  y: number,
  fences: FenceSegment[],
  pond: FarmState['pond'],
  allowInsidePond = false
): { x: number; y: number } {
  let cx = Math.min(0.84, Math.max(0.15, x));
  let cy = Math.min(0.92, Math.max(0.24, y));

  for (let pass = 0; pass < 2; pass++) {
    for (const f of fences) {
      if (f.isGate && f.gateOpen) continue;
      const d = pointToSegmentDist(cx, cy, f.x1, f.y1, f.x2, f.y2);
      if (d < 0.021) {
        // Project point onto segment in world space and push radially away on the same side
        const vx = f.x2 - f.x1;
        const vy = f.y2 - f.y1;
        const lenSq = vx * vx + vy * vy;
        const t =
          lenSq > 1e-8
            ? Math.max(0, Math.min(1, ((cx - f.x1) * vx + (cy - f.y1) * vy) / lenSq))
            : 0.5;
        const projX = f.x1 + t * vx;
        const projY = f.y1 + t * vy;
        let rx = cx - projX;
        let ry = cy - projY;
        const rLen = Math.hypot(rx, ry);
        if (rLen < 1e-5) {
          const segLen = Math.max(1e-5, Math.hypot(vx, vy));
          rx = -vy / segLen;
          ry = vx / segLen;
        } else {
          rx /= rLen;
          ry /= rLen;
        }
        const push = 0.024 - d;
        const candX = Math.min(0.84, Math.max(0.15, cx + rx * push));
        const candY = Math.min(0.92, Math.max(0.24, cy + ry * push));
        if (!segmentsIntersect(cx, cy, candX, candY, f.x1, f.y1, f.x2, f.y2)) {
          cx = candX;
          cy = candY;
        }
      }
    }
  }

  if (!allowInsidePond && isInsidePond(cx, cy, pond, 1.03)) {
    const ang = Math.atan2(cy - pond.y, cx - pond.x);
    cx = Math.min(0.84, Math.max(0.15, pond.x + Math.cos(ang) * pond.rx * 1.08));
    cy = Math.min(0.92, Math.max(0.24, pond.y + Math.sin(ang) * pond.ry * 1.08));
  }

  return { x: cx, y: cy };
}

/** Finds a guaranteed unobstructed exit spot around any house, vet clinic, or pond —
    even when the house is built flush against a fence corner! */
export function findSafeExitSpot(
  state: FarmState,
  originX: number,
  originY: number
): { x: number; y: number } {
  const angles = [
    Math.PI * 0.5, // straight down (front door)
    Math.PI * 0.32,
    Math.PI * 0.68,
    0, // right
    Math.PI, // left
    Math.PI * 0.16,
    Math.PI * 0.84,
    -Math.PI * 0.25,
    -Math.PI * 0.75,
    -Math.PI * 0.5, // behind house
  ];
  const radii = [0.038, 0.058, 0.082, 0.108, 0.135];

  // Pass 1: same side of every solid fence + wide clearance + clear of pond & piles
  for (const r of radii) {
    for (const ang of angles) {
      const cx = originX + Math.cos(ang) * r;
      const cy = originY + Math.sin(ang) * r * 0.85;
      if (cx < 0.155 || cx > 0.835 || cy < 0.245 || cy > 0.915) continue;
      if (isInsidePond(cx, cy, state.pond, 1.09)) continue;
      if (minSolidFenceDist(cx, cy, state.fences) < 0.03) continue;
      if (findBlockingObstacle(cx, cy, state.piles)) continue;
      const crossesFence = state.fences.some(
        (f) =>
          !(f.isGate && f.gateOpen) &&
          segmentsIntersect(originX, originY, cx, cy, f.x1, f.y1, f.x2, f.y2)
      );
      if (!crossesFence) {
        return { x: cx, y: cy };
      }
    }
  }

  // Pass 2: allow any open spot with wide fence clearance even if building straddled a corner
  for (const r of radii) {
    for (const ang of angles) {
      const cx = originX + Math.cos(ang) * r;
      const cy = originY + Math.sin(ang) * r * 0.85;
      if (cx < 0.155 || cx > 0.835 || cy < 0.245 || cy > 0.915) continue;
      if (isInsidePond(cx, cy, state.pond, 1.08)) continue;
      if (minSolidFenceDist(cx, cy, state.fences) >= 0.028) {
        return { x: cx, y: cy };
      }
    }
  }

  return depenetrateFromFencesAndPond(originX, Math.min(0.91, originY + 0.035), state.fences, state.pond);
}

function pathCrossesAnySolidFence(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  fences: FenceSegment[],
  clearance = 0.022
): boolean {
  for (const f of fences) {
    if (f.isGate && f.gateOpen) continue;
    if (segmentsIntersect(x1, y1, x2, y2, f.x1, f.y1, f.x2, f.y2)) return true;
    const dStart = pointToSegmentDist(x1, y1, f.x1, f.y1, f.x2, f.y2);
    // Sample 8 points along segment; if animal started near a fence, allow stepping AWAY from it!
    for (let k = 1; k <= 8; k++) {
      const t = k / 8;
      const sx = x1 + (x2 - x1) * t;
      const sy = y1 + (y2 - y1) * t;
      const dSample = pointToSegmentDist(sx, sy, f.x1, f.y1, f.x2, f.y2);
      if (dSample < clearance && (dStart >= clearance || dSample <= dStart + 1e-4)) {
        return true;
      }
    }
  }
  return false;
}

/** Validates whether an object/building can be placed or moved to (nx, ny) without overlapping
    other objects, fences, or the pond! */
export function canPlaceObjectAt(
  state: FarmState,
  itemId: string,
  nx: number,
  ny: number,
  ignoreObjId?: string
): boolean {
  if (nx < 0.055 || nx > 0.945 || ny < 0.21 || ny > 0.94) return false;
  const fp = getObjectFootprint(itemId);
  if (isInsidePond(nx, ny, state.pond, 1.09)) return false;
  if (isInsidePond(nx, ny - fp.ry * 0.6, state.pond, 1.05)) return false;

  for (const f of state.fences) {
    if (pointToSegmentDist(nx, ny - fp.ry * 0.2, f.x1, f.y1, f.x2, f.y2) < fp.rx * 0.65 + 0.012) {
      return false;
    }
  }

  for (const other of state.objects) {
    if (other.id === ignoreObjId) continue;
    const ofp = getObjectFootprint(other.itemId);
    const minDX = (fp.rx + ofp.rx) * 0.88;
    const minDY = (fp.ry + ofp.ry) * 0.82;
    const dx = Math.abs(nx - other.x) / Math.max(0.01, minDX);
    const dy = Math.abs(ny - other.y) / Math.max(0.01, minDY);
    if (dx * dx + dy * dy < 1) {
      return false;
    }
  }

  return true;
}

/** Pushes or removes any puddle / snow drift / leaf pile that overlaps a building, utility, or fence,
    so weather piles gracefully skirt around structures instead of covering doors or walls! */
export function sanitizePilesAroundStructures(state: FarmState): void {
  const kept: MessPile[] = [];
  for (const p of state.piles) {
    if (isInsidePond(p.x, p.y, state.pond, 1.14)) continue;

    // Push away from fences/gates
    let nearFence = false;
    for (const f of state.fences) {
      if (pointToSegmentDist(p.x, p.y, f.x1, f.y1, f.x2, f.y2) < 0.036) {
        nearFence = true;
        break;
      }
    }
    if (nearFence) continue;

    // Skirt radially around any PlacedObject footprint (including front doorway porch!)
    let blocked = false;
    for (const obj of state.objects) {
      const fp = getObjectFootprint(obj.itemId);
      const centerY = obj.category === 'building' ? obj.y - fp.ry * 0.35 : obj.y - fp.ry * 0.2;
      const clearRX = fp.rx + 0.044;
      const clearRY = fp.ry + (obj.category === 'building' ? 0.052 : 0.036);
      const ndx = (p.x - obj.x) / clearRX;
      const ndy = (p.y - centerY) / clearRY;
      const d = Math.hypot(ndx, ndy);
      if (d < 1) {
        const ang = d > 0.001 ? Math.atan2(ndy, ndx) : Math.PI * 0.25;
        const skirtX = obj.x + Math.cos(ang) * clearRX * 1.06;
        const skirtY = centerY + Math.sin(ang) * clearRY * 1.06;
        if (
          skirtX >= 0.16 &&
          skirtX <= 0.84 &&
          skirtY >= 0.28 &&
          skirtY <= 0.91 &&
          !isInsidePond(skirtX, skirtY, state.pond, 1.14) &&
          !state.fences.some(
            (f) => pointToSegmentDist(skirtX, skirtY, f.x1, f.y1, f.x2, f.y2) < 0.036
          )
        ) {
          p.x = skirtX;
          p.y = skirtY;
        } else {
          blocked = true;
          break;
        }
      }
    }
    if (!blocked) {
      kept.push(p);
    }
  }
  state.piles = kept;
}

function segmentCutsPond(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  pond?: FarmState['pond']
): boolean {
  if (!pond) return false;
  for (const t of [0.25, 0.5, 0.75, 1.0]) {
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    if (isInsidePond(px, py, pond, 0.99)) return true;
  }
  return false;
}

/** Multi-waypoint visibility-graph pathfinder (<0.01ms): navigates cleanly around fence corners,
    around the pond, and straight through open gate doorways! Returns null if closed gates block path. */
export function computeSmartPath(
  x1: number,
  y1: number,
  tx: number,
  ty: number,
  fences: FenceSegment[],
  pond?: FarmState['pond']
): Array<{ x: number; y: number }> | null {
  const goalX = Math.min(0.83, Math.max(0.16, tx));
  const goalY = Math.min(0.92, Math.max(0.24, ty));
  if (pond && isInsidePond(goalX, goalY, pond, 1.0)) {
    return null;
  }

  const canStepDirect = (ax: number, ay: number, bx: number, by: number): boolean =>
    !pathCrossesAnySolidFence(ax, ay, bx, by, fences) && !segmentCutsPond(ax, ay, bx, by, pond);

  if (canStepDirect(x1, y1, goalX, goalY)) {
    return [{ x: goalX, y: goalY }];
  }

  const nodes: Array<{ x: number; y: number }> = [
    { x: x1, y: y1 },
    { x: goalX, y: goalY },
  ];

  // Add exterior & interior doorway nodes aligned cleanly with the center of every open gate
  for (const g of fences) {
    if (!g.isGate || !g.gateOpen) continue;
    const gx = (g.x1 + g.x2) / 2;
    const gy = (g.y1 + g.y2) / 2;
    const dx = g.x2 - g.x1;
    const dy = g.y2 - g.y1;
    const len = Math.max(0.001, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    nodes.push(
      { x: gx + nx * 0.052, y: gy + ny * 0.052 },
      { x: gx - nx * 0.052, y: gy - ny * 0.052 }
    );
  }

  // Add wide-clearance outer corner bypass waypoints around fenced enclosures
  if (fences.length > 0) {
    let minX = 1;
    let maxX = 0;
    let minY = 1;
    let maxY = 0;
    for (const f of fences) {
      minX = Math.min(minX, f.x1, f.x2);
      maxX = Math.max(maxX, f.x1, f.x2);
      minY = Math.min(minY, f.y1, f.y2);
      maxY = Math.max(maxY, f.y1, f.y2);
    }
    const m = 0.056;
    for (const [cx, cy] of [
      [Math.max(0.14, minX - m), Math.max(0.22, minY - m)],
      [Math.min(0.85, maxX + m), Math.max(0.22, minY - m)],
      [Math.max(0.14, minX - m), Math.min(0.93, maxY + m)],
      [Math.min(0.85, maxX + m), Math.min(0.93, maxY + m)],
    ]) {
      if (!pond || !isInsidePond(cx, cy, pond, 1.02)) {
        nodes.push({ x: cx, y: cy });
      }
    }

    // Also add bypass waypoints around individual custom fence endpoints so custom fences never trap AI!
    const seenCorners = new Set<string>();
    for (const f of fences) {
      if (f.isGate && f.gateOpen) continue;
      for (const [vx, vy] of [
        [f.x1, f.y1],
        [f.x2, f.y2],
      ]) {
        const key = `${Math.round(vx * 50)}_${Math.round(vy * 50)}`;
        if (seenCorners.has(key) || seenCorners.size >= 8) continue;
        seenCorners.add(key);
        const dirX = vx <= (minX + maxX) / 2 ? -1 : 1;
        const dirY = vy <= (minY + maxY) / 2 ? -1 : 1;
        const bx = Math.min(0.85, Math.max(0.14, vx + dirX * 0.048));
        const by = Math.min(0.93, Math.max(0.22, vy + dirY * 0.044));
        if (
          minSolidFenceDist(bx, by, fences) >= 0.026 &&
          (!pond || !isInsidePond(bx, by, pond, 1.03))
        ) {
          nodes.push({ x: bx, y: by });
        }
      }
    }
  }

  // Add pond bypass nodes (north, south, west of pond)
  if (pond) {
    nodes.push(
      { x: pond.x - pond.rx * 1.15, y: pond.y },
      { x: pond.x, y: Math.max(0.25, pond.y - pond.ry * 1.16) },
      { x: pond.x, y: Math.min(0.92, pond.y + pond.ry * 1.16) }
    );
  }

  // Tiny Dijkstra over <= 14 nodes
  const N = nodes.length;
  const dist = new Array<number>(N).fill(Infinity);
  const prev = new Array<number>(N).fill(-1);
  const used = new Array<boolean>(N).fill(false);
  dist[0] = 0;

  for (let iter = 0; iter < N; iter++) {
    let u = -1;
    for (let i = 0; i < N; i++) {
      if (!used[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    if (u === -1 || dist[u] === Infinity || u === 1) break;
    used[u] = true;

    for (let v = 0; v < N; v++) {
      if (used[v] || v === u) continue;
      if (!canStepDirect(nodes[u].x, nodes[u].y, nodes[v].x, nodes[v].y)) continue;
      const w = Math.hypot(nodes[v].x - nodes[u].x, (nodes[v].y - nodes[u].y) * 1.5);
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        prev[v] = u;
      }
    }
  }

  if (dist[1] === Infinity) return null;

  const chain: Array<{ x: number; y: number }> = [];
  let cur = 1;
  while (cur > 0) {
    chain.push(nodes[cur]);
    cur = prev[cur];
  }
  chain.reverse();
  return chain;
}

/** Routes through an open gate doorway if direct line crosses a fence wall; returns null if sealed! */
export function routeThroughOpenGate(
  x1: number,
  y1: number,
  tx: number,
  ty: number,
  fences: FenceSegment[],
  pond?: FarmState['pond']
): { x: number; y: number } | null {
  const chain = computeSmartPath(x1, y1, tx, ty, fences, pond);
  return chain && chain.length > 0 ? chain[0] : null;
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

/** Checks if a sheep is immortal (Vitalii & Diana live forever and never grow frail!) */
export function isImmortalSheep(sh: SheepEntity): boolean {
  if (sh.isImmortal) return true;
  const low = sh.name.trim().toLowerCase();
  if (
    low === 'vitalii' ||
    low === 'виталий' ||
    low === 'віталій' ||
    low === 'diana' ||
    low === 'диана' ||
    low === 'діана'
  ) {
    return true;
  }
  if (sh.exclusivePartnerName && (low === 'toffee' || low === 'clover')) {
    return true;
  }
  return false;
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
  sheep.moodBubble = null;
  sheep.moodBubbleTimer = 0;
  state.coins += 3;
  return true;
}

/** Rings the Pasture Bell: automatically opens closed pen gates & briskly guides EVERY sheep deep inside the pen!
    Ringing repeatedly escalates their speed into an excited gallop! */
export function ringPastureBell(state: FarmState): void {
  const prevCombo = (state.bellBoostTimer ?? 0) > 0 ? (state.bellCombo ?? 0) : 0;
  state.bellCombo = Math.min(6, prevCombo + 1);
  state.bellBoostTimer = 9.5;

  const gates = state.fences.filter((f) => f.isGate);
  if (gates.length > 0 && !gates.some((g) => g.gateOpen)) {
    gates[0].gateOpen = true;
  }

  let penCenterX = 0.302;
  let penCenterY = 0.675;
  let penHalfW = 0.065;
  let penHalfH = 0.065;
  let minX = 0.18;
  let maxX = 0.424;
  let minY = 0.53;
  let maxY = 0.835;

  if (state.fences.length >= 3) {
    minX = 1;
    maxX = 0;
    minY = 1;
    maxY = 0;
    for (const f of state.fences) {
      minX = Math.min(minX, f.x1, f.x2);
      maxX = Math.max(maxX, f.x1, f.x2);
      minY = Math.min(minY, f.y1, f.y2);
      maxY = Math.max(maxY, f.y1, f.y2);
    }
    if (maxX - minX > 0.08 && maxY - minY > 0.08) {
      penCenterX = (minX + maxX) / 2;
      penCenterY = (minY + maxY) / 2;
      penHalfW = Math.max(0.03, (maxX - minX) * 0.24);
      penHalfH = Math.max(0.03, (maxY - minY) * 0.22);
    }
  }

  state.sheep.forEach((sh, idx) => {
    if (sh.activity === 'vet') return;
    sh.mishap = null;
    sh.mishapTimer = 0;
    sh.dizzyTimer = 0;
    sh.stuckTimer = 0;
    if (sh.activity === 'house_rest') {
      const hs = state.objects.find((o) => o.id === sh.shelterObjId);
      sh.shelterObjId = null;
      sh.shelterTimer = 0;
      if (hs) {
        const safe = findSafeExitSpot(state, hs.x, hs.y);
        sh.x = safe.x;
        sh.y = safe.y;
      }
    } else if (sh.activity === 'swim') {
      sh.swimTimer = 0;
      const safe = findSafeExitSpot(state, state.pond.x - state.pond.rx * 1.1, state.pond.y);
      sh.x = safe.x;
      sh.y = safe.y;
    }

    const free = depenetrateFromFencesAndPond(sh.x, sh.y, state.fences, state.pond);
    sh.x = free.x;
    sh.y = free.y;

    const angle = (idx / Math.max(1, state.sheep.length)) * Math.PI * 2 + 0.4;
    const goalX = penCenterX + Math.cos(angle) * penHalfW * 0.82;
    const goalY = penCenterY + Math.sin(angle) * penHalfH * 0.82;

    const alreadyDeepInside =
      sh.x > minX + 0.028 &&
      sh.x < maxX - 0.028 &&
      sh.y > minY + 0.028 &&
      sh.y < maxY - 0.028;

    let chain = alreadyDeepInside
      ? [{ x: goalX, y: goalY }]
      : computeSmartPath(sh.x, sh.y, goalX, goalY, state.fences, state.pond);

    if (!chain || chain.length === 0) {
      const g = gates.find((gt) => gt.gateOpen) ?? gates[0];
      if (g) {
        const gx = (g.x1 + g.x2) / 2;
        const gy = (g.y1 + g.y2) / 2;
        chain = [
          { x: gx, y: Math.min(0.92, gy + 0.056) },
          { x: gx, y: Math.max(0.26, gy - 0.056) },
          { x: goalX, y: goalY },
        ];
      } else {
        chain = [{ x: goalX, y: goalY }];
      }
    }

    sh.tx = chain[0].x;
    sh.ty = chain[0].y;
    sh.waypoints = chain.slice(1);
    sh.activity = 'homing';
    sh.stateTimer = 24;
    sh.hopTimer = 0.35;
    sh.moodBubble = null;
    sh.moodBubbleTimer = 0;
  });
}

export interface DropZonePreview {
  kind: 'vet' | 'cat_house' | 'sheep_house' | 'drink' | 'eat' | 'swim' | 'cat_water';
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export function inspectDropZoneAt(
  state: FarmState,
  animalKind: 'sheep' | 'cat',
  nx: number,
  ny: number
): DropZonePreview | null {
  for (const obj of state.objects) {
    const d = Math.hypot(nx - obj.x, (ny - obj.y) * 1.25);
    if (obj.itemId === 'vetClinic' && d < 0.068) {
      return { kind: 'vet', x: obj.x, y: obj.y - 0.02, rx: 0.05, ry: 0.028 };
    }
    if (isCatHouseItem(obj.itemId) && animalKind === 'cat' && d < 0.058) {
      return { kind: 'cat_house', x: obj.x, y: obj.y - 0.015, rx: 0.04, ry: 0.024 };
    }
    if (isSheepHouseItem(obj.itemId) && animalKind === 'sheep' && d < 0.066) {
      return { kind: 'sheep_house', x: obj.x, y: obj.y - 0.015, rx: 0.048, ry: 0.026 };
    }
    // Sheep exclusively use waterTrough & hayFeeder; Melissa exclusively uses catWaterBowl & catFoodBowl!
    if (obj.itemId === 'waterTrough' && animalKind === 'sheep' && d < 0.058) {
      return { kind: 'drink', x: obj.x, y: obj.y - 0.01, rx: 0.038, ry: 0.02 };
    }
    if (obj.itemId === 'hayFeeder' && animalKind === 'sheep' && d < 0.058) {
      return { kind: 'eat', x: obj.x, y: obj.y - 0.01, rx: 0.038, ry: 0.02 };
    }
    if (obj.itemId === 'catWaterBowl' && animalKind === 'cat' && d < 0.052) {
      return { kind: 'drink', x: obj.x, y: obj.y - 0.008, rx: 0.03, ry: 0.017 };
    }
    if (obj.itemId === 'catFoodBowl' && animalKind === 'cat' && d < 0.052) {
      return { kind: 'eat', x: obj.x, y: obj.y - 0.008, rx: 0.03, ry: 0.017 };
    }
  }

  if (isInsidePond(nx, ny, state.pond, 0.96)) {
    return {
      kind: animalKind === 'cat' ? 'cat_water' : 'swim',
      x: nx,
      y: ny,
      rx: 0.045,
      ry: 0.024,
    };
  }
  if (animalKind === 'sheep' && isInsidePond(nx, ny, state.pond, 1.16)) {
    return { kind: 'drink', x: nx, y: ny, rx: 0.036, ry: 0.02 };
  }
  return null;
}

export function dropAnimalAt(
  state: FarmState,
  animalKind: 'sheep' | 'cat',
  animalId: string,
  nx: number,
  ny: number
):
  | 'vet'
  | 'cat_house'
  | 'sheep_house'
  | 'drink'
  | 'eat'
  | 'swim'
  | 'cat_water_panic'
  | 'land' {
  const zone = inspectDropZoneAt(state, animalKind, nx, ny);

  if (animalKind === 'sheep') {
    const sh = state.sheep.find((s) => s.id === animalId);
    if (!sh) return 'land';
    sh.waypoints = [];
    sh.shelterObjId = null;
    sh.shelterTimer = 0;
    sh.swimTimer = 0;

    if (zone?.kind === 'vet') {
      const vet = state.objects.find(
        (o) => o.itemId === 'vetClinic' && Math.hypot(nx - o.x, (ny - o.y) * 1.25) < 0.072
      );
      if (vet) {
        sh.mishap = null;
        sh.mishapTimer = 0;
        sh.x = vet.x;
        sh.y = Math.min(0.91, vet.y + 0.025);
        sh.tx = sh.x;
        sh.ty = sh.y;
        sh.activity = 'vet';
        sh.vetClinicId = vet.id;
        sh.vetVisitTimer = 7.5;
        return 'vet';
      }
    }

    if (zone?.kind === 'sheep_house') {
      const house = state.objects.find(
        (o) => isSheepHouseItem(o.itemId) && Math.hypot(nx - o.x, (ny - o.y) * 1.25) < 0.072
      );
      if (house) {
        sh.mishap = null;
        sh.mishapTimer = 0;
        sh.x = house.x;
        sh.y = Math.min(0.91, house.y + 0.015);
        sh.tx = sh.x;
        sh.ty = sh.y;
        sh.activity = 'house_rest';
        sh.shelterObjId = house.id;
        sh.shelterTimer = 18;
        sh.moodBubble = null;
        sh.moodBubbleTimer = 0;
        return 'sheep_house';
      }
    }

    if (zone?.kind === 'drink') {
      const trough = state.objects.find(
        (o) => o.itemId === 'waterTrough' && Math.hypot(nx - o.x, (ny - o.y) * 1.25) < 0.065
      );
      if (trough) {
        trough.frozen = false;
        trough.supply = Math.max(60, trough.supply ?? 60);
        sh.x = trough.x + (nx >= trough.x ? 0.022 : -0.022);
        sh.y = Math.min(0.91, trough.y + 0.012);
        sh.dir = trough.x >= sh.x ? 1 : -1;
      } else {
        sh.x = nx;
        sh.y = ny;
        sh.dir = state.pond.x >= sh.x ? 1 : -1;
      }
      sh.tx = sh.x;
      sh.ty = sh.y;
      sh.activity = 'drink';
      sh.stateTimer = 4.8;
      sh.water = 100;
      sh.moodBubble = null;
      sh.moodBubbleTimer = 0;
      return 'drink';
    }

    if (zone?.kind === 'eat') {
      const feeder = state.objects.find(
        (o) => o.itemId === 'hayFeeder' && Math.hypot(nx - o.x, (ny - o.y) * 1.25) < 0.065
      );
      if (feeder) {
        if ((feeder.supply ?? 0) < 2 && state.hayStored > 0) {
          const take = Math.min(6, state.hayStored);
          feeder.supply = (feeder.supply ?? 0) + take;
          state.hayStored -= take;
        }
        sh.x = feeder.x + (nx >= feeder.x ? 0.022 : -0.022);
        sh.y = Math.min(0.91, feeder.y + 0.014);
        sh.dir = feeder.x >= sh.x ? 1 : -1;
      }
      sh.tx = sh.x;
      sh.ty = sh.y;
      sh.activity = 'graze';
      sh.stateTimer = 4.8;
      sh.food = 100;
      sh.moodBubble = null;
      sh.moodBubbleTimer = 0;
      return 'eat';
    }

    if (zone?.kind === 'swim') {
      sh.mishap = null;
      sh.mishapTimer = 0;
      sh.x = nx;
      sh.y = ny;
      sh.tx = state.pond.x + (Math.random() - 0.5) * state.pond.rx * 0.85;
      sh.ty = state.pond.y + (Math.random() - 0.5) * state.pond.ry * 0.75;
      sh.activity = 'swim';
      sh.swimTimer = 10.5;
      sh.stateTimer = 3.0;
      sh.water = 100;
      sh.happiness = 100;
      sh.wool = sh.ageYears >= 1 ? Math.min(100, sh.wool + 6) : sh.wool;
      sh.moodBubble = null;
      sh.moodBubbleTimer = 0;
      return 'swim';
    }

    const safeLand = depenetrateFromFencesAndPond(nx, ny, state.fences, state.pond);
    sh.x = safeLand.x;
    sh.y = safeLand.y;
    sh.tx = safeLand.x;
    sh.ty = safeLand.y;
    return 'land';
  }

  // Melissa Cat drop actions (uses her own catWaterBowl & catFoodBowl — NEVER sheep troughs!)
  const cat = state.cat;
  if (!cat) return 'land';
  cat.waypoints = [];
  cat.houseObjId = null;
  cat.houseTimer = 0;

  if (zone?.kind === 'cat_water') {
    cat.dizzyTimer = 0;
    cat.x = nx;
    cat.y = ny;
    const ang = Math.atan2(ny - state.pond.y, nx - state.pond.x);
    let escX = state.pond.x + Math.cos(ang) * state.pond.rx * 1.24;
    let escY = state.pond.y + Math.sin(ang) * state.pond.ry * 1.24;
    if (escX > 0.82 || escX < 0.18 || escY > 0.91 || escY < 0.26) {
      escX = state.pond.x - state.pond.rx * 1.22;
      escY = state.pond.y + 0.035;
    }
    const safeEsc = depenetrateFromFencesAndPond(escX, escY, state.fences, state.pond);
    cat.tx = safeEsc.x;
    cat.ty = safeEsc.y;
    cat.dir = cat.tx >= cat.x ? 1 : -1;
    cat.pose = 'puffed_flee';
    cat.puffedTimer = 1.1;
    cat.stateTimer = 1.1;
    cat.hopTimer = 0.34;
    cat.moodBubble = null;
    cat.moodBubbleTimer = 0;
    return 'cat_water_panic';
  }

  if (zone?.kind === 'drink') {
    const bowl = state.objects.find(
      (o) => o.itemId === 'catWaterBowl' && Math.hypot(nx - o.x, (ny - o.y) * 1.25) < 0.06
    );
    if (bowl) {
      bowl.frozen = false;
      bowl.supply = Math.max(70, bowl.supply ?? 70);
      cat.dizzyTimer = 0;
      cat.x = bowl.x + (nx >= bowl.x ? 0.022 : -0.022);
      cat.y = Math.min(0.91, bowl.y + 0.008);
      cat.tx = cat.x;
      cat.ty = cat.y;
      cat.dir = bowl.x >= cat.x ? 1 : -1;
      cat.pose = 'drink';
      cat.stateTimer = 4.0;
      cat.water = 100;
      return 'drink';
    }
  }

  if (zone?.kind === 'eat') {
    const bowl = state.objects.find(
      (o) => o.itemId === 'catFoodBowl' && Math.hypot(nx - o.x, (ny - o.y) * 1.25) < 0.06
    );
    if (bowl) {
      bowl.supply = Math.max(70, bowl.supply ?? 70);
      cat.dizzyTimer = 0;
      cat.x = bowl.x + (nx >= bowl.x ? 0.022 : -0.022);
      cat.y = Math.min(0.91, bowl.y + 0.008);
      cat.tx = cat.x;
      cat.ty = cat.y;
      cat.dir = bowl.x >= cat.x ? 1 : -1;
      cat.pose = 'eat';
      cat.stateTimer = 4.0;
      cat.food = 100;
      return 'eat';
    }
  }

  if (zone?.kind === 'vet') {
    const vet = state.objects.find(
      (o) => o.itemId === 'vetClinic' && Math.hypot(nx - o.x, (ny - o.y) * 1.25) < 0.072
    );
    if (vet) {
      cat.x = vet.x;
      cat.y = Math.min(0.91, vet.y + 0.025);
      cat.tx = cat.x;
      cat.ty = cat.y;
      cat.pose = 'vet';
      cat.vetClinicId = vet.id;
      cat.vetVisitTimer = 7.5;
      return 'vet';
    }
  }

  if (zone?.kind === 'cat_house') {
    const house = state.objects.find(
      (o) => isCatHouseItem(o.itemId) && Math.hypot(nx - o.x, (ny - o.y) * 1.25) < 0.065
    );
    if (house) {
      cat.x = house.x;
      cat.y = Math.min(0.91, house.y + 0.012);
      cat.tx = cat.x;
      cat.ty = cat.y;
      cat.pose = 'house_sleep';
      cat.houseObjId = house.id;
      cat.houseTimer = 18;
      cat.purrTimer = 30;
      cat.moodBubble = null;
      cat.moodBubbleTimer = 0;
      return 'cat_house';
    }
  }

  // If dropped onto a sheep trough or sheep feeder, Melissa politely hops aside onto clean grass!
  const sheepDish = state.objects.find(
    (o) =>
      (o.itemId === 'waterTrough' || o.itemId === 'hayFeeder') &&
      Math.hypot(nx - o.x, (ny - o.y) * 1.25) < 0.062
  );
  if (sheepDish) {
    cat.x = Math.min(0.82, Math.max(0.18, sheepDish.x + 0.045));
    cat.y = Math.min(0.91, Math.max(0.26, sheepDish.y + 0.02));
    cat.tx = cat.x;
    cat.ty = cat.y;
    cat.pose = 'loaf';
    cat.hopTimer = 0.42;
    cat.stateTimer = 3.5;
  }

  return 'land';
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
    ageYears: isImmortalSheep(s)
      ? Math.min(3.2, s.ageYears + yearsGained * 0.2)
      : s.ageYears + yearsGained,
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
  catVocal?: 'meow' | 'purr';
  vetDone?: boolean;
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
    vetCheckupDone?: (name: string) => string;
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

  // 2. Troughs, Feeders, Cat Bowls & Garden Beds
  if ((state.bellBoostTimer ?? 0) > 0) {
    state.bellBoostTimer = Math.max(0, (state.bellBoostTimer ?? 0) - dt);
    if (state.bellBoostTimer === 0) {
      state.bellCombo = 0;
    }
  }

  for (const obj of state.objects) {
    if (obj.itemId === 'waterTrough' || obj.itemId === 'catWaterBowl') {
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
    } else if (obj.itemId === 'catFoodBowl') {
      if ((obj.supply ?? 0) < 15 && (state.catFoodStored ?? 0) > 0) {
        state.catFoodStored = (state.catFoodStored ?? 1) - 1;
        obj.supply = Math.min(100, (obj.supply ?? 0) + 45);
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
    } else if (obj.itemId === 'tradingPost') {
      // Passive villager yarn sales accumulate coins at the stall!
      obj.coinAccumSec = (obj.coinAccumSec ?? 0) + dt;
      if (obj.coinAccumSec >= 22) {
        obj.coinAccumSec -= 22;
        const stepCoins = state.totalWoolCollected >= 25 ? 2 : 1;
        obj.pendingCoins = Math.min(20, (obj.pendingCoins ?? 0) + stepCoins);
      }
    }
  }

  // 3. Seasonal Obstacles (Snow Drifts, Leaf Piles & Rain Puddles — gracefully skirt around all structures!)
  if (state.piles.length < 10) {
    let spawnKind: MessPile['kind'] | null = null;
    let spawnProb = 0;

    if (weather === 'storm') {
      spawnKind = season === 'winter' ? 'snow' : season === 'autumn' ? 'leaves' : 'puddle';
      spawnProb = 0.042 * dt;
    } else if (weather === 'rain') {
      spawnKind = season === 'winter' ? 'snow' : 'puddle';
      spawnProb = 0.032 * dt;
    } else if (season === 'winter') {
      spawnKind = 'snow';
      spawnProb = (weather === 'snow' ? 0.042 : 0.012) * dt;
    } else if (season === 'autumn') {
      spawnKind = 'leaves';
      spawnProb = 0.016 * dt;
    }

    if (spawnKind && Math.random() < spawnProb) {
      const px = 0.19 + Math.random() * 0.61;
      const py = 0.36 + Math.random() * 0.52;
      if (
        !isInsidePond(px, py, state.pond, 1.16) &&
        !state.piles.some((q) => Math.hypot((q.x - px) * 1.8, q.y - py) < 0.088)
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
        sanitizePilesAroundStructures(state);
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
  const freeSheep = state.sheep.filter(
    (s) =>
      s.activity !== 'vet' &&
      s.activity !== 'house_rest' &&
      s.activity !== 'swim' &&
      s.activity !== 'homing'
  );
  if (!hasAnyMishap && freeSheep.length > 0 && Math.random() < 0.0085 * dt) {
    const candidate = freeSheep[Math.floor(Math.random() * freeSheep.length)];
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
      if (
        a.activity === 'vet' ||
        b.activity === 'vet' ||
        a.activity === 'house_rest' ||
        b.activity === 'house_rest' ||
        a.activity === 'swim' ||
        b.activity === 'swim' ||
        a.activity === 'homing' ||
        b.activity === 'homing'
      ) {
        continue;
      }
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
  const sheepHouses = state.objects.filter((o) => isSheepHouseItem(o.itemId));
  const catHouses = state.objects.filter((o) => isCatHouseItem(o.itemId));

  // 6. Update each sheep
  const newborns: SheepEntity[] = [];
  const passedIds = new Set<string>();

  for (const sh of state.sheep) {
    const immortal = isImmortalSheep(sh);
    if (immortal) {
      sh.isImmortal = true;
    }

    const wasLamb = sh.ageYears < 1.0;
    if (wasLamb) {
      sh.ageYears += dt / lambGrowSeconds;
      if (sh.ageYears >= 1.0) {
        sh.ageYears = 1.02;
        sh.wool = 75;
        sh.hopTimer = 0.65;
        sh.shakeTimer = 0.6;
        if (sh.accessory && !canSheepWearAccessory(sh.accessory, false)) {
          sh.accessory = null;
        }
        sh.moodBubble = null;
        sh.moodBubbleTimer = 0;
        if (tStrings.lambGrewUp) {
          events.toasts.push(tStrings.lambGrewUp(sh.name));
        }
      }
    } else if (immortal) {
      // Vitalii & Diana never grow frail or old — forever youthful in prime adulthood!
      sh.ageYears = Math.min(3.2, sh.ageYears + adultAgeDelta * 0.15);
    } else {
      // Observable natural aging so generations grow and cycle gracefully!
      sh.ageYears += adultAgeDelta * 9.5;
    }

    const isLamb = sh.ageYears < 1.0;
    sh.hopTimer = Math.max(0, sh.hopTimer - dt);
    sh.shakeTimer = Math.max(0, (sh.shakeTimer ?? 0) - dt);
    sh.bandageTimer = Math.max(0, (sh.bandageTimer ?? 0) - dt);
    if (sh.moodBubbleTimer > 0) {
      sh.moodBubbleTimer = Math.max(0, sh.moodBubbleTimer - dt);
      if (sh.moodBubbleTimer === 0) sh.moodBubble = null;
    }

    // Active Veterinary Checkup inside Cottage!
    if (sh.activity === 'vet') {
      sh.vetVisitTimer = (sh.vetVisitTimer ?? 0) - dt;
      sh.health = 100;
      sh.happiness = 100;
      sh.neglectSeconds = 0;
      if ((sh.vetVisitTimer ?? 0) <= 0) {
        const vc = state.objects.find((o) => o.id === sh.vetClinicId);
        sh.vetVisitTimer = 0;
        sh.vetClinicId = null;
        sh.bandageTimer = 75;
        if (vc) {
          const safe = findSafeExitSpot(state, vc.x, vc.y);
          sh.x = safe.x;
          sh.y = safe.y;
        }
        sh.tx = sh.x;
        sh.ty = sh.y;
        sh.activity = 'happy';
        sh.hopTimer = 0.65;
        sh.shakeTimer = 0.45;
        sh.stateTimer = 2.0;
        sh.moodBubble = null;
        sh.moodBubbleTimer = 0;
        events.vetDone = true;
      }
      continue;
    }

    // Cozy Nap inside a Sheep House / Chalet / Barn (never traps sheep on fence corners when exiting!)
    if (sh.activity === 'house_rest') {
      const houseExists = state.objects.some((o) => o.id === sh.shelterObjId);
      sh.shelterTimer = (sh.shelterTimer ?? 0) - dt;
      sh.energy = Math.min(100, sh.energy + 2.2 * dt);
      sh.happiness = Math.min(100, sh.happiness + 0.6 * dt);
      sh.health = Math.min(100, sh.health + 0.4 * dt);
      if (!houseExists || (sh.shelterTimer ?? 0) <= 0) {
        const hs = state.objects.find((o) => o.id === sh.shelterObjId);
        sh.shelterObjId = null;
        sh.shelterTimer = 0;
        if (hs) {
          const safe = findSafeExitSpot(state, hs.x, hs.y);
          sh.x = safe.x;
          sh.y = safe.y;
        } else {
          const safe = depenetrateFromFencesAndPond(sh.x, sh.y, state.fences, state.pond);
          sh.x = safe.x;
          sh.y = safe.y;
        }
        sh.tx = sh.x;
        sh.ty = sh.y;
        sh.waypoints = [];
        sh.stuckTimer = 0;
        sh.activity = 'happy';
        sh.hopTimer = 0.52;
        sh.shakeTimer = 0.5;
        sh.stateTimer = 1.6;
        sh.moodBubble = null;
        sh.moodBubbleTimer = 0;
      }
      continue;
    }

    // Joyful Swimming in the Lagoon Pond!
    if (sh.activity === 'swim') {
      sh.swimTimer = (sh.swimTimer ?? 0) - dt;
      sh.stateTimer -= dt;
      sh.water = 100;
      sh.happiness = 100;
      if ((sh.swimTimer ?? 0) <= 0) {
        // Climb out onto a guaranteed clear dry spot near the wooden pier & shake water off wool!
        sh.swimTimer = 0;
        const safe = findSafeExitSpot(state, state.pond.x - state.pond.rx * 1.12, state.pond.y);
        sh.x = safe.x;
        sh.y = safe.y;
        sh.tx = sh.x;
        sh.ty = sh.y;
        sh.dir = -1;
        sh.activity = 'happy';
        sh.hopTimer = 0.58;
        sh.shakeTimer = 0.95;
        sh.stateTimer = 2.0;
        sh.moodBubble = null;
        sh.moodBubbleTimer = 0;
      } else {
        const dx = sh.tx - sh.x;
        const dy = sh.ty - sh.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.012 || sh.stateTimer <= 0) {
          const ang = Math.random() * Math.PI * 2;
          sh.tx = state.pond.x + Math.cos(ang) * state.pond.rx * 0.62;
          sh.ty = state.pond.y + Math.sin(ang) * state.pond.ry * 0.58;
          sh.stateTimer = 2.8;
        } else {
          const sp = 0.024 * dt;
          sh.x += (dx / dist) * sp;
          sh.y += (dy / dist) * sp;
          if (Math.abs(dx) > 0.0004) sh.dir = dx > 0 ? 1 : -1;
        }
      }
      continue;
    }

    // Continuous gentle depenetration so sheep NEVER get wedged in a fence corner or pond edge!
    const depen = depenetrateFromFencesAndPond(sh.x, sh.y, state.fences, state.pond);
    sh.x = depen.x;
    sh.y = depen.y;

    // Funny Head-Spinning Dizzy State (when player rapidly shakes a sheep back-and-forth!)
    if ((sh.dizzyTimer ?? 0) > 0) {
      sh.dizzyTimer = Math.max(0, (sh.dizzyTimer ?? 0) - dt);
      sh.activity = 'dizzy';
      sh.waypoints = [];
      if (sh.dizzyTimer === 0) {
        sh.shakeTimer = 0.55;
        sh.hopTimer = 0.36;
        sh.activity = 'idle';
        sh.stateTimer = 1.2;
      }
      continue;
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

    // Natural Passing Away (Vitalii & Diana are 100% IMMORTAL and NEVER pass away!)
    if (state.settings.animalsCanPassAway && !immortal) {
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

    // Active Mishap animation & gentle auto-help timeout (pure visual overlay & body wiggle — zero emojis!)
    if (sh.mishap) {
      sh.mishapTimer = (sh.mishapTimer ?? 60) - dt;
      sh.activity = 'mishap';
      sh.moodBubble = null;
      sh.moodBubbleTimer = 0;
      if (Math.random() < 0.85 * dt) {
        sh.shakeTimer = 0.35;
        if (sh.mishap === 'lost_scared' || sh.mishap === 'stuck_bush') {
          sh.dir = sh.dir === 1 ? -1 : 1;
        }
        if (sh.mishap === 'sneezing_cold') {
          sh.hopTimer = 0.32;
        }
      }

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
      sh.activity === 'zoomies' ||
      sh.activity === 'homing'
    ) {
      const bellCombo = Math.max(1, state.bellCombo ?? 1);
      const homingMult = 3.85 + (bellCombo - 1) * 1.3;
      const frameInterval =
        sh.activity === 'homing'
          ? Math.max(0.036, 0.072 / (1 + (bellCombo - 1) * 0.24))
          : sh.activity === 'zoomies'
          ? 0.075
          : sh.activity === 'tag'
          ? 0.105
          : 0.145;
      if (sh.animTimer >= frameInterval) {
        sh.animTimer = 0;
        sh.animFrame = (sh.animFrame + 1) % 4;
      }

      if (
        (sh.activity === 'zoomies' || (sh.activity === 'homing' && bellCombo >= 2)) &&
        sh.hopTimer <= 0 &&
        Math.random() < (sh.activity === 'homing' ? 2.4 : 1.8) * dt
      ) {
        sh.hopTimer = 0.36;
      }

      const dx = sh.tx - sh.x;
      const dy = sh.ty - sh.y;
      const dist = Math.hypot(dx, dy * 1.8);
      const baseSpeed = isLamb ? 0.044 : sh.ageYears > 11 ? 0.024 : 0.034;
      const mult =
        sh.activity === 'homing'
          ? homingMult
          : sh.activity === 'zoomies'
          ? 2.45
          : sh.activity === 'tag'
          ? 1.7
          : sh.personality === 'calm'
          ? 0.9
          : 1.05;
      const step = baseSpeed * mult * dt;

      if (dist <= Math.max(step, 0.0045) || sh.stateTimer <= 0) {
        sh.stuckTimer = 0;
        // Advance to next waypoint in multi-step smart path!
        if (sh.stateTimer > 0 && sh.waypoints && sh.waypoints.length > 0) {
          const nextWp = sh.waypoints.shift()!;
          sh.tx = nextWp.x;
          sh.ty = nextWp.y;
        } else {
          sh.waypoints = [];
          const arrivedHouse =
            sh.activity === 'shelter'
              ? sheepHouses.find((h) => Math.hypot(h.x - sh.x, h.y - sh.y) < 0.068)
              : undefined;
          if (
            arrivedHouse &&
            !state.sheep.some((o) => o.shelterObjId === arrivedHouse.id)
          ) {
            sh.activity = 'house_rest';
            sh.shelterObjId = arrivedHouse.id;
            sh.shelterTimer = 14 + Math.random() * 8;
            sh.moodBubble = null;
          } else if (sh.activity === 'homing') {
            sh.activity = 'happy';
            sh.hopTimer = 0.48;
            sh.moodBubble = null;
            sh.stateTimer = 1.8;
          } else if (isNight && !sh.isNightOwl) {
            sh.activity = 'sleep';
            sh.stateTimer = 6 + Math.random() * 6;
          } else if (sh.food < 78) {
            sh.activity = 'graze';
            sh.stateTimer = 3.2 + Math.random() * 3.0;
          } else if (sh.water < 78) {
            sh.activity = 'drink';
            sh.stateTimer = 2.6 + Math.random() * 2;
          } else {
            sh.activity = Math.random() < 0.5 ? 'graze' : 'idle';
            sh.stateTimer = 1.8 + Math.random() * 3;
          }
        }
      } else {
        const nx = sh.x + (dx / dist) * step;
        const ny = sh.y + (dy / dist) * (step / 1.8);
        const fenceRad = sh.activity === 'homing' ? 0.011 : 0.016;
        const currentBlocker = findBlockingObstacle(sh.x, sh.y, state.piles);
        const nextBlocker =
          !currentBlocker && sh.activity !== 'homing'
            ? findBlockingObstacle(nx, ny, state.piles)
            : null;

        let movedThisFrame = false;

        if (
          !nextBlocker &&
          !isMoveBlockedByFences(sh.x, sh.y, nx, ny, state.fences, fenceRad) &&
          !isInsidePond(nx, ny, state.pond, 0.98)
        ) {
          sh.x = Math.min(0.84, Math.max(0.15, nx));
          sh.y = Math.min(0.92, Math.max(0.24, ny));
          if (Math.abs(dx) > 0.0005) sh.dir = dx > 0 ? 1 : -1;
          movedThisFrame = true;
        } else {
          // Smart Tangential Steering around puddles/drifts, fence corners & pond shores!
          const dirAng = Math.atan2(dy, dx);
          for (const deltaAng of [
            Math.PI * 0.35,
            -Math.PI * 0.35,
            Math.PI * 0.52,
            -Math.PI * 0.52,
            Math.PI * 0.72,
            -Math.PI * 0.72,
          ]) {
            const tryAng = dirAng + deltaAng;
            const txStep = sh.x + Math.cos(tryAng) * step * 0.95;
            const tyStep = sh.y + Math.sin(tryAng) * (step / 1.8) * 0.95;
            if (
              txStep >= 0.15 &&
              txStep <= 0.84 &&
              tyStep >= 0.24 &&
              tyStep <= 0.92 &&
              !isInsidePond(txStep, tyStep, state.pond, 0.99) &&
              !isMoveBlockedByFences(sh.x, sh.y, txStep, tyStep, state.fences, fenceRad) &&
              (sh.activity === 'homing' || !findBlockingObstacle(txStep, tyStep, state.piles))
            ) {
              sh.x = txStep;
              sh.y = tyStep;
              if (Math.abs(Math.cos(tryAng)) > 0.15) {
                sh.dir = Math.cos(tryAng) >= 0 ? 1 : -1;
              }
              movedThisFrame = true;
              break;
            }
          }
        }

        // Anti-Stuck Progress Watchdog: guarantees 0% chance of ever stalling in a corner!
        if (sh.lastProgressX === undefined || sh.lastProgressY === undefined) {
          sh.lastProgressX = sh.x;
          sh.lastProgressY = sh.y;
          sh.stuckTimer = 0;
        }
        sh.stuckTimer = (sh.stuckTimer ?? 0) + dt;
        if (!movedThisFrame || sh.stuckTimer >= 0.68) {
          const progressed = Math.hypot(
            sh.x - (sh.lastProgressX ?? sh.x),
            sh.y - (sh.lastProgressY ?? sh.y)
          );
          sh.lastProgressX = sh.x;
          sh.lastProgressY = sh.y;
          sh.stuckTimer = 0;

          if (!movedThisFrame || progressed < 0.004) {
            const nudged = depenetrateFromFencesAndPond(sh.x, sh.y, state.fences, state.pond);
            sh.x = nudged.x;
            sh.y = nudged.y;

            if (sh.activity === 'homing') {
              const g =
                state.fences.find((f) => f.isGate && f.gateOpen) ??
                state.fences.find((f) => f.isGate);
              const finalGoal =
                sh.waypoints && sh.waypoints.length > 0
                  ? sh.waypoints[sh.waypoints.length - 1]
                  : { x: 0.302, y: 0.675 };
              const reChain = computeSmartPath(
                sh.x,
                sh.y,
                finalGoal.x,
                finalGoal.y,
                state.fences,
                state.pond
              );
              if (reChain && reChain.length > 0) {
                sh.tx = reChain[0].x;
                sh.ty = reChain[0].y;
                sh.waypoints = reChain.slice(1);
              } else if (g) {
                const gx = (g.x1 + g.x2) / 2;
                const gy = (g.y1 + g.y2) / 2;
                sh.tx = gx;
                sh.ty = sh.y > gy ? Math.min(0.92, gy + 0.05) : Math.max(0.25, gy - 0.05);
                sh.waypoints = [{ x: gx, y: gy - 0.05 }, finalGoal];
              }
            } else if (sh.waypoints && sh.waypoints.length > 0) {
              const nextWp = sh.waypoints.shift()!;
              sh.tx = nextWp.x;
              sh.ty = nextWp.y;
            } else {
              // Immediately pick a clean local stroll spot instead of standing frozen!
              const safe = findSafeExitSpot(state, sh.x, sh.y);
              sh.tx = safe.x;
              sh.ty = safe.y;
              sh.stateTimer = Math.min(sh.stateTimer, 1.8);
            }
          }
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
          dur = 9
        ): boolean => {
          const chain = computeSmartPath(
            sh.x,
            sh.y,
            goalX,
            goalY,
            state.fences,
            state.pond
          );
          if (!chain || chain.length === 0) return false;
          sh.tx = chain[0].x;
          sh.ty = chain[0].y;
          sh.waypoints = chain.slice(1);
          sh.activity = mode;
          sh.animFrame = 0;
          sh.stateTimer = dur + chain.length * 3;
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

          // ~30% chance to curl up inside a free Sheep House, ~70% sleep outdoors on meadow / with partner!
          const freeSheepHouses = sheepHouses.filter(
            (h) => !state.sheep.some((o) => o.shelterObjId === h.id)
          );
          if (freeSheepHouses.length > 0 && Math.random() < 0.32) {
            const b = freeSheepHouses[Math.floor(Math.random() * freeSheepHouses.length)];
            if (goToward(b.x, Math.min(0.91, b.y + 0.025), 'shelter', 7)) {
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

        // 5. Spontaneous Daytime Nap (~25% in a free Sheep House, ~75% out on the sunny grass!)
        const dayNapChance = sh.isNightOwl ? 0.28 : sh.personality === 'calm' ? 0.2 : 0.11;
        if (sh.energy < 40 || (weather !== 'rain' && Math.random() < dayNapChance)) {
          const freeSheepHouses = sheepHouses.filter(
            (h) => !state.sheep.some((o) => o.shelterObjId === h.id)
          );
          if (freeSheepHouses.length > 0 && Math.random() < 0.26) {
            const b = freeSheepHouses[Math.floor(Math.random() * freeSheepHouses.length)];
            if (goToward(b.x, Math.min(0.91, b.y + 0.025), 'shelter', 7)) {
              continue;
            }
          }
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
  cat.bandageTimer = Math.max(0, (cat.bandageTimer ?? 0) - dt);
  cat.flowerGiftCooldown = Math.max(0, cat.flowerGiftCooldown - dt);
  if (cat.moodBubbleTimer > 0) {
    cat.moodBubbleTimer = Math.max(0, cat.moodBubbleTimer - dt);
    if (cat.moodBubbleTimer === 0) cat.moodBubble = null;
  }

  // Animals NEVER emit autonomous sounds on their own — sounds happen strictly on direct user interaction!
  cat.moodBubble = null;
  cat.moodBubbleTimer = 0;
  cat.food = Math.max(15, (cat.food ?? 90) - 0.024 * dt);
  cat.water = Math.max(15, (cat.water ?? 90) - 0.028 * dt);

  if (cat.pose === 'vet') {
    cat.vetVisitTimer = (cat.vetVisitTimer ?? 0) - dt;
    if ((cat.vetVisitTimer ?? 0) <= 0) {
      const vc = state.objects.find((o) => o.id === cat.vetClinicId);
      cat.vetVisitTimer = 0;
      cat.vetClinicId = null;
      cat.bandageTimer = 75;
      if (vc) {
        const safe = findSafeExitSpot(state, vc.x, vc.y);
        cat.x = safe.x;
        cat.y = safe.y;
      }
      cat.tx = cat.x;
      cat.ty = cat.y;
      cat.pose = 'blep';
      cat.hopTimer = 0.5;
      cat.stateTimer = 3.2;
      events.vetDone = true;
    }
  } else if (cat.pose === 'house_sleep') {
    const houseExists = state.objects.some((o) => o.id === cat.houseObjId);
    cat.houseTimer = (cat.houseTimer ?? 0) - dt;
    if (!houseExists || (cat.houseTimer ?? 0) <= 0) {
      const ch = state.objects.find((o) => o.id === cat.houseObjId);
      cat.houseObjId = null;
      cat.houseTimer = 0;
      if (ch) {
        const safe = findSafeExitSpot(state, ch.x, ch.y);
        cat.x = safe.x;
        cat.y = safe.y;
      }
      cat.tx = cat.x;
      cat.ty = cat.y;
      cat.pose = 'blep';
      cat.hopTimer = 0.45;
      cat.stateTimer = 3.2;
    }
  } else if (cat.pose === 'puffed_flee') {
    // Lightning-fast arched-back spiky-fur rocket dash out of the pond!
    cat.puffedTimer = (cat.puffedTimer ?? 0) - dt;
    const dx = cat.tx - cat.x;
    const dy = cat.ty - cat.y;
    const dist = Math.hypot(dx, dy);
    const speed = 0.4 * dt;
    if (dist > 0.006) {
      const nx = cat.x + (dx / dist) * Math.min(dist, speed);
      const ny = cat.y + (dy / dist) * Math.min(dist, speed);
      if (
        isInsidePond(cat.x, cat.y, state.pond, 1.08) ||
        !isMoveBlockedByFences(cat.x, cat.y, nx, ny, state.fences, 0.015)
      ) {
        cat.x = Math.min(0.84, Math.max(0.16, nx));
        cat.y = Math.min(0.91, Math.max(0.25, ny));
        cat.dir = dx >= 0 ? 1 : -1;
      }
    }
    const reachedDryBank = !isInsidePond(cat.x, cat.y, state.pond, 1.08) && dist <= 0.015;
    if ((cat.puffedTimer ?? 0) <= 0 || (reachedDryBank && (cat.puffedTimer ?? 0) < 0.62)) {
      cat.puffedTimer = 0;
      cat.hopTimer = 0.28;
      cat.pose = 'loaf';
      cat.stateTimer = 2.8;
    }
  } else if ((cat.dizzyTimer ?? 0) > 0) {
    // Funny head-spinning dizzy recovery after rapid shaking!
    const free = depenetrateFromFencesAndPond(cat.x, cat.y, state.fences, state.pond);
    cat.x = free.x;
    cat.y = free.y;
    cat.dizzyTimer = Math.max(0, (cat.dizzyTimer ?? 0) - dt);
    cat.pose = 'dizzy';
    cat.waypoints = [];
    if (cat.dizzyTimer === 0) {
      cat.hopTimer = 0.36;
      cat.pose = 'blep';
      cat.stateTimer = 2.2;
    }
  } else if (cat.pose === 'drink') {
    const bowl = state.objects.find(
      (o) =>
        o.itemId === 'catWaterBowl' &&
        !o.frozen &&
        (o.supply ?? 0) > 1 &&
        Math.hypot(o.x - cat.x, o.y - cat.y) < 0.065
    );
    if (bowl && bowl.supply) {
      bowl.supply = Math.max(0, bowl.supply - 1.4 * dt);
      cat.water = Math.min(100, (cat.water ?? 80) + 12 * dt);
    } else {
      cat.water = Math.min(100, (cat.water ?? 80) + 6 * dt);
    }
    cat.stateTimer -= dt;
    if (cat.stateTimer <= 0) {
      cat.pose = 'blep';
      cat.stateTimer = 3.0;
    }
  } else if (cat.pose === 'eat') {
    const bowl = state.objects.find(
      (o) =>
        o.itemId === 'catFoodBowl' &&
        (o.supply ?? 0) > 1 &&
        Math.hypot(o.x - cat.x, o.y - cat.y) < 0.065
    );
    if (bowl && bowl.supply) {
      bowl.supply = Math.max(0, bowl.supply - 1.5 * dt);
      cat.food = Math.min(100, (cat.food ?? 80) + 12 * dt);
    } else {
      cat.food = Math.min(100, (cat.food ?? 80) + 6 * dt);
    }
    cat.stateTimer -= dt;
    if (cat.stateTimer <= 0) {
      cat.pose = 'loaf';
      cat.stateTimer = 3.2;
    }
  } else {
    const free = depenetrateFromFencesAndPond(cat.x, cat.y, state.fences, state.pond);
    cat.x = free.x;
    cat.y = free.y;

    cat.stateTimer -= dt;
    if (cat.pose === 'walk' || cat.pose === 'play') {
      const dx = cat.tx - cat.x;
      const dy = cat.ty - cat.y;
      const dist = Math.hypot(dx, dy * 1.6);
      const speed = (cat.pose === 'play' ? 0.054 : 0.036) * dt;
      if (dist <= Math.max(speed, 0.004) || cat.stateTimer <= 0) {
        cat.stuckTimer = 0;
        if (cat.stateTimer > 0 && cat.waypoints && cat.waypoints.length > 0) {
          const nextWp = cat.waypoints.shift()!;
          cat.tx = nextWp.x;
          cat.ty = nextWp.y;
        } else {
          cat.waypoints = [];
          const nearFoodBowl = state.objects.find(
            (o) =>
              o.itemId === 'catFoodBowl' &&
              (o.supply ?? 0) > 3 &&
              Math.hypot(o.x - cat.x, o.y - cat.y) < 0.048
          );
          const nearWaterBowl = state.objects.find(
            (o) =>
              o.itemId === 'catWaterBowl' &&
              !o.frozen &&
              (o.supply ?? 0) > 3 &&
              Math.hypot(o.x - cat.x, o.y - cat.y) < 0.048
          );
          const nearCatHouse = catHouses.find(
            (h) => Math.hypot(h.x - cat.x, h.y - cat.y) < 0.058
          );
          const roll = Math.random();
          if (nearWaterBowl && (cat.water ?? 90) < 82) {
            cat.dir = nearWaterBowl.x >= cat.x ? 1 : -1;
            cat.pose = 'drink';
            cat.stateTimer = 3.6;
          } else if (nearFoodBowl && (cat.food ?? 90) < 82) {
            cat.dir = nearFoodBowl.x >= cat.x ? 1 : -1;
            cat.pose = 'eat';
            cat.stateTimer = 3.6;
          } else if (nearCatHouse && Math.random() < 0.65) {
            cat.pose = 'house_sleep';
            cat.houseObjId = nearCatHouse.id;
            cat.houseTimer = 14 + Math.random() * 8;
          } else if (isNight && Math.random() < 0.55) {
            cat.pose = 'sleep';
            cat.stateTimer = 7 + Math.random() * 6;
          } else if (roll < 0.34) {
            cat.pose = 'blep';
            cat.stateTimer = 3.5 + Math.random() * 3.5;
          } else if (roll < 0.62) {
            cat.pose = 'loaf';
            cat.stateTimer = 4 + Math.random() * 4;
          } else {
            cat.pose = 'sprawl';
            cat.stateTimer = 4 + Math.random() * 3.5;
          }

          if (
            cat.purrTimer > 0 &&
            cat.flowerGiftCooldown <= 0 &&
            (state.wildFlowers?.length ?? 0) < 2 &&
            Math.random() < 0.35
          ) {
            cat.flowerGiftCooldown = 240;
            spawnWildFlower(state, 'melissa_blossom', cat.x + 0.03 * cat.dir, cat.y + 0.01);
            if (tStrings.melissaGift && tStrings.flowerNames) {
              events.toasts.push(
                tStrings.melissaGift(cat.name, tStrings.flowerNames.melissa_blossom.name)
              );
            }
          }
        }
      } else {
        const nx = cat.x + (dx / dist) * speed;
        const ny = cat.y + (dy / dist) * (speed / 1.6);
        let catMoved = false;
        if (
          !isMoveBlockedByFences(cat.x, cat.y, nx, ny, state.fences, 0.015) &&
          !isInsidePond(nx, ny, state.pond, 1.01)
        ) {
          cat.x = Math.min(0.84, Math.max(0.16, nx));
          cat.y = Math.min(0.91, Math.max(0.25, ny));
          if (Math.abs(dx) > 0.0005) cat.dir = dx > 0 ? 1 : -1;
          catMoved = true;
        } else {
          const dirAng = Math.atan2(dy, dx);
          for (const dAng of [Math.PI * 0.4, -Math.PI * 0.4, Math.PI * 0.6, -Math.PI * 0.6]) {
            const tryA = dirAng + dAng;
            const cxStep = cat.x + Math.cos(tryA) * speed;
            const cyStep = cat.y + Math.sin(tryA) * (speed / 1.6);
            if (
              cxStep >= 0.16 &&
              cxStep <= 0.84 &&
              cyStep >= 0.25 &&
              cyStep <= 0.91 &&
              !isInsidePond(cxStep, cyStep, state.pond, 1.01) &&
              !isMoveBlockedByFences(cat.x, cat.y, cxStep, cyStep, state.fences, 0.015)
            ) {
              cat.x = cxStep;
              cat.y = cyStep;
              catMoved = true;
              break;
            }
          }
        }

        cat.stuckTimer = (cat.stuckTimer ?? 0) + dt;
        if (!catMoved || cat.stuckTimer >= 0.7) {
          const prog = Math.hypot(
            cat.x - (cat.lastProgressX ?? cat.x),
            cat.y - (cat.lastProgressY ?? cat.y)
          );
          cat.lastProgressX = cat.x;
          cat.lastProgressY = cat.y;
          cat.stuckTimer = 0;
          if (!catMoved || prog < 0.0035) {
            if (cat.waypoints && cat.waypoints.length > 0) {
              const nextWp = cat.waypoints.shift()!;
              cat.tx = nextWp.x;
              cat.ty = nextWp.y;
            } else {
              cat.waypoints = [];
              cat.pose = 'blep';
              cat.stateTimer = 1.6;
            }
          }
        }
      }
    } else if (cat.stateTimer <= 0) {
      let tx = 0.22 + Math.random() * 0.56;
      let ty = 0.34 + Math.random() * 0.52;

      const catWaterBowl = state.objects.find(
        (o) => o.itemId === 'catWaterBowl' && !o.frozen && (o.supply ?? 0) > 4
      );
      const catFoodBowl = state.objects.find(
        (o) => o.itemId === 'catFoodBowl' && (o.supply ?? 0) > 4
      );

      // 1. Seek her own Cat Water Bowl or Cat Food Bowl when thirsty/hungry!
      if ((cat.water ?? 90) < 70 && catWaterBowl) {
        tx = catWaterBowl.x - 0.022;
        ty = Math.min(0.9, catWaterBowl.y + 0.008);
      } else if ((cat.food ?? 90) < 70 && catFoodBowl) {
        tx = catFoodBowl.x - 0.022;
        ty = Math.min(0.9, catFoodBowl.y + 0.008);
      } else if (catHouses.length > 0 && Math.random() < 0.28) {
        const ch = catHouses[Math.floor(Math.random() * catHouses.length)];
        tx = ch.x;
        ty = Math.min(0.9, ch.y + 0.02);
      } else if (isNight && Math.random() < 0.58) {
        const warmSpot =
          state.objects.find((o) => o.itemId === 'lantern' || o.itemId === 'vetClinic') ?? null;
        if (warmSpot) {
          tx = warmSpot.x + 0.03;
          ty = warmSpot.y + 0.025;
        }
      } else if (state.sheep.length > 0 && Math.random() < 0.45) {
        const sh = state.sheep[Math.floor(Math.random() * state.sheep.length)];
        if (sh.activity !== 'vet' && sh.activity !== 'swim') {
          tx = sh.x + (Math.random() - 0.5) * 0.07;
          ty = sh.y + (Math.random() - 0.5) * 0.05;
        }
      }

      const chain = computeSmartPath(cat.x, cat.y, tx, ty, state.fences, state.pond);
      if (chain && chain.length > 0) {
        cat.tx = chain[0].x;
        cat.ty = chain[0].y;
        cat.waypoints = chain.slice(1);
        cat.pose = Math.random() < 0.32 ? 'play' : 'walk';
        cat.stateTimer = 5 + chain.length * 2.5;
      } else {
        const safe = findSafeExitSpot(state, cat.x, cat.y);
        cat.tx = safe.x;
        cat.ty = safe.y;
        cat.pose = 'walk';
        cat.stateTimer = 2.8;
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
