export type LanguageCode = 'system' | 'uk' | 'pl' | 'en' | 'ru';
export type ResolvedLanguage = 'uk' | 'pl' | 'en' | 'ru';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type SeasonSetting = 'auto' | Season;

export type WeatherKind = 'sunny' | 'cloudy' | 'rain' | 'storm' | 'snow';
export type WeatherSetting = 'auto' | WeatherKind;

export type TimeOfDaySetting = 'clock' | 'day' | 'dusk' | 'night';
export type LifePace = 'relaxed' | 'normal' | 'quick';

export type SheepColor = 'white' | 'cream' | 'grey' | 'brown' | 'black';
export type SheepGender = 'ewe' | 'ram';
export type SheepPersonality =
  | 'playful'
  | 'shy'
  | 'curious'
  | 'calm'
  | 'social'
  | 'independent';

export type SweaterColor = 'red' | 'green' | 'cream' | 'blue' | 'mustard' | 'pink';

export type SheepActivity =
  | 'idle'
  | 'walk'
  | 'graze'
  | 'drink'
  | 'sleep'
  | 'happy'
  | 'tag'
  | 'shelter';

export type DesktopTool = 'hand' | 'shears' | 'scythe' | 'broom' | 'shovel';

export interface SheepEntity {
  id: string;
  name: string;
  color: SheepColor;
  gender: SheepGender;
  personality: SheepPersonality;
  /** Age in sheep years (< 1.0 means lamb) */
  ageYears: number;
  motherName?: string;
  partnerId?: string;
  /** 0..1 progress toward lamb birth (5 farm months = ~0.42 sheep year) */
  pregnancyProgress: number;
  isPregnant: boolean;

  // Position in normalized desktop coordinates [0..1, 0..1]
  x: number;
  y: number;
  tx: number;
  ty: number;
  dir: 1 | -1;

  // Core 6 stats [0..100]
  food: number;
  water: number;
  energy: number;
  health: number;
  wool: number;
  happiness: number;

  // Seconds spent in critical hunger/thirst/exhaustion (>900s = 15m before health slowly drops)
  neglectSeconds: number;

  sweater: SweaterColor | null;

  // Animation state
  activity: SheepActivity;
  stateTimer: number;
  animFrame: number;
  animTimer: number;
  hopTimer: number;
  moodBubble?: string | null;
  moodBubbleTimer: number;
  pairTimeAccum: Record<string, number>;
  tagPartnerId?: string | null;
}

export interface SheepMemory {
  id: string;
  name: string;
  color: SheepColor;
  gender: SheepGender;
  personality: SheepPersonality;
  ageYears: number;
  passedAtIso: string;
}

export interface SpiritCloud {
  id: string;
  name: string;
  x: number;
  y: number;
  alpha: number;
}

export type PlacedCategory = 'building' | 'utility' | 'decor' | 'holiday';

export interface PlacedObject {
  id: string;
  itemId: string;
  category: PlacedCategory;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  flipped?: boolean;
  /** For troughs (water 0..100) and feeders (hay 0..20) */
  supply?: number;
  /** Frozen state in winter for troughs */
  frozen?: boolean;
  /** Optional door wreath variant 0..2 attached to cottages */
  wreath?: number | null;
  /** Timestamp for micro-animation trigger when clicked */
  animUntil?: number;
}

export type FenceStyle = 'wood' | 'white';

export interface FenceSegment {
  id: string;
  style: FenceStyle;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isGate: boolean;
  gateOpen: boolean;
}

export interface PathPoint {
  x: number;
  y: number;
  r: number; // radius in normalized width units
}

export interface GrassTuft {
  id: string;
  x: number;
  y: number;
  growth: number; // 0.15 .. 1.0
  variant: number; // 0..2
}

export interface MessPile {
  id: string;
  kind: 'leaves' | 'snow';
  x: number;
  y: number;
  amount: number; // 0..1
  variant: 1 | 2 | 3;
  hasHiddenCoin: boolean;
}

export interface IconLeaf {
  id: string;
  x: number;
  y: number;
  variant: 0 | 1 | 2;
  rotation: number;
  vx: number;
  vy: number;
  blown: boolean;
}

export interface ToastNotice {
  id: string;
  text: string;
  x?: number;
  y?: number;
  createdAt: number;
}

export type FolderColorMode = 'season' | 'mixed' | 'single';
export type StarHangLayer = 'behind' | 'over';
export type StarStyle = 'classic' | 'ukrainian';

export interface FarmSettings {
  language: LanguageCode;

  // Weather & time
  realWeatherEnabled: boolean;
  cityQuery: string;
  weatherOverride: WeatherSetting;
  seasonOverride: SeasonSetting;
  timeOfDayOverride: TimeOfDaySetting;

  // Desktop
  sheepAboveIcons: boolean;
  showRoundButtons: boolean;
  autumnLeavesOnIcons: boolean;
  showNamesOnHover: boolean;
  showMoodBubbles: boolean;

  // Hanging stars
  hangingStarsEnabled: boolean;
  starsHangLayer: StarHangLayer;
  starStyle: StarStyle;
  starColorIndex: number | 'mixed'; // 0..9 or 'mixed'

  // Desktop folders
  farmFoldersEnabled: boolean;
  folderColorMode: FolderColorMode;
  folderSingleColorIndex: number; // 0..10

  // Farm life
  lifePace: LifePace;
  lambsEnabled: boolean;
  populationLimit: number; // 3..60
  animalsCanPassAway: boolean;

  // Sound
  ambientSoundEnabled: boolean;
  toolSoundsEnabled: boolean;
  soundVolume: number; // 0..1

  // Edge round buttons dock coordinates
  buttonsEdge: 'left' | 'right';
  buttonsYRatio: number; // 0.1..0.9
}

export interface LiveWeatherData {
  weather: WeatherKind;
  temperatureC: number;
  locationLabel: string;
  sunriseHour: number; // e.g. 7.25
  sunsetHour: number;  // e.g. 16.5
  fetchedAt: number;
}

export interface FarmState {
  version: number;
  paused: boolean;
  lastSavedAt: number;

  // Economy & storage
  coins: number;
  lightWool: number;
  darkWool: number;
  totalWoolCollected: number;
  hayStored: number;
  herbalTreats: number;
  unlockedSweaters: SweaterColor[];
  unlockedStars: boolean;
  unlockedUkStars: boolean;

  // Entities
  sheep: SheepEntity[];
  memories: SheepMemory[];
  objects: PlacedObject[];
  fences: FenceSegment[];
  paths: PathPoint[];
  grass: GrassTuft[];
  piles: MessPile[];

  // Pond center (normalized)
  pond: {
    x: number;
    y: number;
    rx: number;
    ry: number;
  };

  settings: FarmSettings;
  liveWeather: LiveWeatherData | null;
}

export type ShopTabId =
  | 'farm'
  | 'trade'
  | 'buildings'
  | 'decor'
  | 'landscape'
  | 'holiday'
  | 'guide';

export type BuildModeAction =
  | { kind: 'none' }
  | { kind: 'place'; itemId: string; category: PlacedCategory }
  | { kind: 'move'; objectId?: string }
  | { kind: 'fence'; style: FenceStyle; isGate: boolean }
  | { kind: 'path' }
  | { kind: 'erase' };

export interface InteractiveHitbox {
  id: string;
  kind: 'sheep' | 'object' | 'gate' | 'ui' | 'star';
  x: number; // pixels
  y: number; // pixels
  w: number; // pixels
  h: number; // pixels
}
