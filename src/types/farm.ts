export type LanguageCode = 'system' | 'uk' | 'pl' | 'en' | 'ru';
export type ResolvedLanguage = 'uk' | 'pl' | 'en';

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

export type SheepAccessory =
  | 'scarf_red'
  | 'beret_berry'
  | 'bow_ribbon'
  | 'flower_crown'
  | 'raincoat_yellow'
  | 'winter_earmuffs'
  | 'heart_cape'
  | 'bell_collar'
  | 'baby_bib'
  | 'baby_bonnet'
  | 'propeller_cap';

export type SheepActivity =
  | 'idle'
  | 'walk'
  | 'graze'
  | 'drink'
  | 'sleep'
  | 'happy'
  | 'tag'
  | 'shelter'
  | 'zoomies'
  | 'chat'
  | 'mishap'
  | 'swim'
  | 'homing'
  | 'vet'
  | 'house_rest'
  | 'dizzy';

export type SheepMishapKind =
  | 'stuck_bush'
  | 'stuck_mud'
  | 'tangled_burrs'
  | 'lost_scared'
  | 'sneezing_cold';

export type DesktopTool = 'hand' | 'shears' | 'scythe' | 'broom' | 'shovel' | 'treat';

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
  /** If set, this sheep is exclusively faithful to its soulmate (Vitalii <-> Diana!) */
  exclusivePartnerName?: string;
  /** 0..1 progress toward lamb birth */
  pregnancyProgress: number;
  isPregnant: boolean;
  /** If true, this sheep never grows frail or passes away (Vitalii & Diana!) */
  isImmortal?: boolean;
  /** Night-owl trait: stays awake exploring under lanterns at night & naps by day */
  isNightOwl?: boolean;
  /** Active funny mishap requiring player help (or self-resolving gently after timeout) */
  mishap?: SheepMishapKind | null;
  mishapTimer?: number;
  /** Shake / wiggle animation timer */
  shakeTimer?: number;
  /** Multi-step navigation path (around fence corners & through open gate doorways) */
  waypoints?: Array<{ x: number; y: number }>;
  /** Remaining seconds swimming happily in the pond */
  swimTimer?: number;
  /** Remaining seconds inside the Veterinary Cottage checkup */
  vetVisitTimer?: number;
  vetClinicId?: string | null;
  /** Remaining seconds wearing a cute white medical bandage after vet checkup */
  bandageTimer?: number;
  /** Currently resting inside a Sheep House / Barn */
  shelterObjId?: string | null;
  shelterTimer?: number;
  /** Funny head-spinning dizzy timer when rapidly shaken back-and-forth! */
  dizzyTimer?: number;
  /** AI progress watchdog so sheep never stall anywhere */
  stuckTimer?: number;
  lastProgressX?: number;
  lastProgressY?: number;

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
  accessory?: SheepAccessory | null;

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

export type CatPose =
  | 'loaf'
  | 'blep'
  | 'sprawl'
  | 'walk'
  | 'sleep'
  | 'play'
  | 'puffed_flee'
  | 'drink'
  | 'eat'
  | 'dizzy'
  | 'house_sleep'
  | 'vet';

export interface CatEntity {
  id: string;
  name: string;
  x: number;
  y: number;
  tx: number;
  ty: number;
  dir: 1 | -1;
  pose: CatPose;
  stateTimer: number;
  animTimer: number;
  animFrame: number;
  hopTimer: number;
  purrTimer: number;
  food?: number;
  water?: number;
  moodBubble?: string | null;
  moodBubbleTimer: number;
  flowerGiftCooldown: number;
  waypoints?: Array<{ x: number; y: number }>;
  /** Fur puffed up 2x in alarm when dropped in water! */
  puffedTimer?: number;
  /** Funny head-spinning dizzy timer when rapidly shaken back-and-forth! */
  dizzyTimer?: number;
  /** AI progress watchdog so cat never stalls anywhere */
  stuckTimer?: number;
  lastProgressX?: number;
  lastProgressY?: number;
  /** Inside Vet Clinic checkup */
  vetVisitTimer?: number;
  vetClinicId?: string | null;
  /** Cute paw/body bandage after Vet Clinic visit */
  bandageTimer?: number;
  /** Resting inside a Cat House / Cat Tree Tower */
  houseObjId?: string | null;
  houseTimer?: number;
  /** Timer until next spontaneous cute meow/purr */
  meowCooldown?: number;
}

export type CollectibleFlowerId =
  | 'meadow_daisy'
  | 'golden_buttercup'
  | 'crimson_poppy'
  | 'dewdrop_bluebell'
  | 'rainbow_iris'
  | 'moonlight_lily'
  | 'frost_snowdrop'
  | 'autumn_crocus'
  | 'sweet_clover'
  | 'royal_lavender'
  | 'melissa_blossom'
  | 'starlight_edelweiss';

export interface WildFlowerSpawn {
  id: string;
  flowerId: CollectibleFlowerId;
  x: number;
  y: number;
  spawnedAt: number;
  ttl: number;
}

export interface GardenSlot {
  flowerId: CollectibleFlowerId | null;
  /** 0..1 growth progress; >= 1 means ready to harvest */
  growth: number;
  watered: boolean;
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
  /** Garden slots when itemId === 'gardenPlot' */
  gardenSlots?: GardenSlot[];
  /** Passively accumulated coins ready to collect on 'tradingPost' */
  pendingCoins?: number;
  coinAccumSec?: number;
}

export type FenceStyle = 'wood' | 'white';
export type PathStyle = 'sand' | 'stone';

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
  r: number;
  style?: PathStyle;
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
  kind: 'leaves' | 'snow' | 'puddle';
  x: number;
  y: number;
  amount: number; // 0..1
  variant: 1 | 2 | 3;
  hasHiddenCoin: boolean;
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
  starColorIndex: number | 'mixed';

  // Desktop folders
  farmFoldersEnabled: boolean;
  folderColorMode: FolderColorMode;
  folderSingleColorIndex: number;

  // Farm life
  lifePace: LifePace;
  lambsEnabled: boolean;
  populationLimit: number;
  animalsCanPassAway: boolean;

  // Sound
  ambientSoundEnabled: boolean;
  toolSoundsEnabled: boolean;
  soundVolume: number;

  // Edge round buttons dock coordinates
  buttonsEdge: 'left' | 'right';
  buttonsYRatio: number;
}

export interface LiveWeatherData {
  weather: WeatherKind;
  temperatureC: number;
  locationLabel: string;
  sunriseHour: number;
  sunsetHour: number;
  fetchedAt: number;
}

export interface DynamicWeatherState {
  current: WeatherKind;
  nextChangeInSec: number;
  rainbowTimerSec: number;
}

export interface FarmState {
  version: number;
  /** Monotonic state mutation counter — prevents stale background tabs/panels from overwriting newer saves */
  revision?: number;
  paused: boolean;
  lastSavedAt: number;

  // Economy & storage
  coins: number;
  lightWool: number;
  darkWool: number;
  totalWoolCollected: number;
  hayStored: number;
  catFoodStored?: number;
  herbalTreats: number;
  flowerSeeds: number;
  /** Rapid bell-ringing speed escalation combo (1..6) */
  bellCombo?: number;
  bellBoostTimer?: number;
  unlockedSweaters: SweaterColor[];
  unlockedAccessories?: SheepAccessory[];
  unlockedStars: boolean;
  unlockedUkStars: boolean;

  // Herbarium flower collection: counts of each discovered flower
  herbarium?: Partial<Record<CollectibleFlowerId, number>>;
  wildFlowers?: WildFlowerSpawn[];

  // Stored & unplaced buildings/utilities/decor in player's inventory
  inventory?: Partial<Record<string, number>>;

  // Dynamic living weather cycle
  weatherCycle?: DynamicWeatherState;

  // Entities
  sheep: SheepEntity[];
  cat?: CatEntity;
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
  | 'garden'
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
  | { kind: 'path'; style: PathStyle }
  | { kind: 'erase' };

export interface InteractiveHitbox {
  id: string;
  kind: 'sheep' | 'object' | 'gate' | 'ui' | 'star';
  x: number;
  y: number;
  w: number;
  h: number;
}
