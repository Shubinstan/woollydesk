import {
  CollectibleFlowerId,
  LanguageCode,
  ResolvedLanguage,
  SheepAccessory,
  SheepMishapKind,
} from '../types/farm';

export function resolveLanguage(setting: LanguageCode): ResolvedLanguage {
  if (setting === 'uk' || setting === 'pl' || setting === 'en') return setting;
  // System auto-detect among Ukrainian, Polish, and English (defaults to English; never Russian)
  const langs =
    typeof navigator !== 'undefined'
      ? navigator.languages && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language || 'en']
      : ['en'];
  for (const raw of langs) {
    const nav = String(raw).toLowerCase();
    if (nav.startsWith('uk')) return 'uk';
    if (nav.startsWith('pl')) return 'pl';
    if (nav.startsWith('en')) return 'en';
  }
  return 'en';
}

export interface FlowerLocaleInfo {
  name: string;
  desc: string;
  condition: string;
}

export interface TranslationDict {
  appName: string;
  home: string;
  tools: string;
  farm: string;
  garden: string;
  shop: string;
  trade: string;
  build: string;
  guide: string;
  settings: string;
  pause: string;
  resume: string;
  pausedBadge: string;
  quit: string;
  macPreviewToggle: string;

  // Tools
  toolHand: string;
  toolShears: string;
  toolScythe: string;
  toolBroom: string;
  toolShovel: string;
  toolTreat: string;

  // Tabs
  tabFarm: string;
  tabGarden: string;
  tabTrade: string;
  tabBuildings: string;
  tabDecor: string;
  tabLandscape: string;
  tabHoliday: string;
  tabGuide: string;

  // Sheep & Cat inspection
  happy: string;
  hungry: string;
  thirsty: string;
  sleepy: string;
  weak: string;
  calmMood: string;
  ewe: string;
  ram: string;
  adult: string;
  lamb: string;
  newborn: string;
  old: string;
  mother: string;
  partner: string;
  food: string;
  water: string;
  energy: string;
  health: 'Health' | string;
  wool: string;
  happiness: string;
  pet: string;
  shear: string;
  sweater: string;
  accessoryLabel: string;
  treat: string;
  nameBtn: string;
  saveName: string;
  catSubtitle: string;
  expectingLamb: (pct: number) => string;
  soulmateBadge: (partner: string) => string;
  helpMishapBtn: string;
  romanceBtn: string;
  mishapLabels: Record<SheepMishapKind, string>;
  mishapSavedToast: (name: string) => string;
  lambGrewUpToast: (name: string) => string;
  mishapStartedToast: (name: string, label: string) => string;
  bandageBadge: string;
  eternalBadge: string;
  dropSwim: string;
  dropCatWater: string;
  dropDrink: string;
  dropEat: string;
  dropVet: string;
  dropCatHouse: string;
  dropSheepHouse: string;
  tradingPostCollectedToast: (coins: number, woolSold: number) => string;
  tradingPostOpenedToast: string;
  vetCheckupStartedToast: (name: string) => string;
  vetCheckupDoneToast: (name: string) => string;
  catWaterPanicToast: (name: string) => string;
  sheepSwimToast: (name: string) => string;
  inventoryTitle: string;
  inventoryEmpty: string;
  placeFromInv: (count: number) => string;
  storeToInvBtn: string;
  storedToInvToast: (name: string) => string;
  wardrobePickerTitle: string;
  outfitTakeOff: string;
  ageTagLamb: string;
  ageTagAdult: string;
  ageTagBoth: string;
  cantPlaceOverlap: string;
  sheepCareTitle: string;
  refillSheepFoodBtn: string;
  refillSheepWaterBtn: string;
  refillCatFoodBtn: string;
  refillCatWaterBtn: string;
  buyCatFood: string;
  equipOnSheepBtn: string;

  // Personalities
  p_playful: string;
  p_shy: string;
  p_curious: string;
  p_calm: string;
  p_social: string;
  p_independent: string;

  // Colors, sweaters & accessories
  c_white: string;
  c_cream: string;
  c_grey: string;
  c_brown: string;
  c_black: string;
  sw_red: string;
  sw_green: string;
  sw_cream: string;
  sw_blue: string;
  sw_mustard: string;
  sw_pink: string;
  sw_none: string;
  accessories: Record<SheepAccessory, string>;

  // Economy, Knitting Chest & Garden
  coins: string;
  lightWool: string;
  darkWool: string;
  totalWoolEver: string;
  nextUnlockGoal: string;
  allUnlocked: string;
  haySupply: string;
  herbalTreats: string;
  flowerSeeds: string;
  flockTitle: string;
  catSectionTitle: string;
  needsAttention: string;
  memoriesTitle: string;
  memoriesEmpty: string;
  sellLightWool: string;
  sellDarkWool: string;
  sellAllWool: string;
  tradingPostBonus: string;
  buyHay: string;
  buyTreat: string;
  buySeedPacket: string;
  adoptSheepTitle: string;
  adoptBtn: string;
  unlocksAtWool: (n: number) => string;
  placeOnFarm: string;
  buyAndPlace: string;
  owned: string;
  buyBtn: string;
  knitBtn: string;
  knittingChestTitle: string;
  knittingChestSub: string;

  // Garden & Herbarium
  gardenBedsTitle: string;
  gardenBedsSub: string;
  noGardenPlotsHint: string;
  plantSeedBtn: string;
  waterBtn: string;
  harvestBtn: string;
  growingLabel: string;
  herbariumTitle: string;
  herbariumSub: (found: number, total: number) => string;
  discoveredCount: (n: number) => string;
  undiscoveredHintPrefix: string;
  flowerDiscoveredToast: (name: string) => string;
  melissaGiftToast: (catName: string, flowerName: string) => string;
  bellCalledToast: string;
  vetHealedToast: string;
  shootingStarToast: string;

  // Landscape / Build mode
  woodFence: string;
  woodGate: string;
  whiteFence: string;
  whiteGate: string;
  gardenPath: string;
  stonePath: string;
  moveItems: string;
  removeItems: string;
  doneBuilding: string;
  buildHintPlace: string;
  buildHintFence: string;
  buildHintPath: string;
  buildHintErase: string;
  refillWater: string;
  breakIce: string;
  addHay: string;

  // Notifications
  lambBornToast: (name: string) => string;
  twinsBornToast: (a: string, b: string) => string;
  pairFormedToast: (a: string, b: string) => string;
  memoryToast: (name: string) => string;
  notEnoughCoins: string;
  storageFull: string;

  // Settings
  settingsTitle: string;
  secLanguage: string;
  langLabel: string;
  langSystem: string;

  secWeatherTime: string;
  realWeatherTitle: string;
  realWeatherSub: string;
  cityPlaceholder: string;
  applyBtn: string;
  weatherLabel: string;
  seasonLabel: string;
  timeOfDayLabel: string;
  auto: string;
  autoCalendar: string;
  followClock: string;
  alwaysDay: string;
  dusk: string;
  alwaysNight: string;
  w_sunny: string;
  w_cloudy: string;
  w_rain: string;
  w_storm: string;
  w_snow: string;
  s_spring: string;
  s_summer: string;
  s_autumn: string;
  s_winter: string;

  secDesktop: string;
  sheepAboveIconsTitle: string;
  sheepAboveIconsSub: string;
  roundButtonsTitle: string;
  roundButtonsSub: string;
  autumnLeavesIconsTitle: string;
  autumnLeavesIconsSub: string;
  showNamesHoverTitle: string;
  showMoodBubblesTitle: string;
  sonomaTip: string;

  secHangingStars: string;
  starsUnderBarTitle: string;
  starsUnderBarSub: string;
  starsHangLabel: string;
  behindWindows: string;
  overWindows: string;
  starStyleLabel: string;
  starClassic: string;
  starUkrainian: string;
  starColorLabel: string;
  mixed: string;

  secFolders: string;
  farmFoldersTitle: string;
  farmFoldersSub: string;
  withSeason: string;

  secFarmLife: string;
  lifePaceLabel: string;
  lifePaceSub: string;
  paceRelaxed: string;
  paceNormal: string;
  paceQuick: string;
  lambsBornTitle: string;
  popLimitTitle: string;
  canPassAwayTitle: string;
  canPassAwaySub: string;

  secSound: string;
  ambientSoundTitle: string;
  ambientSoundSub: string;
  toolSoundsTitle: string;
  toolSoundsSub: string;

  secFarmReset: string;
  startNewFarmTitle: string;
  startNewFarmSub: string;
  startOverBtn: string;
  confirmResetText: string;
  cancelBtn: string;

  items: Record<string, { name: string; desc: string }>;
  flowers: Record<CollectibleFlowerId, FlowerLocaleInfo>;
  guideSections: Array<{ title: string; body: string }>;
}

const ITEMS_EN: Record<string, { name: string; desc: string }> = {
  waterTrough: { name: 'Water Trough', desc: 'Fresh water for your flock. Rain refills it automatically.' },
  hayFeeder: { name: 'Hay Feeder', desc: 'Holds fragrant hay for hungry sheep. Click anytime to top up hay!' },
  catFoodBowl: { name: 'Cat Food Dish', desc: 'Ceramic fish-kibble bowl exclusively for your cat. Click anytime to add kibble!' },
  catWaterBowl: { name: 'Cat Water Fountain', desc: 'Porcelain fresh water dish exclusively for your cat. Click anytime to pour fresh water!' },
  farmBell: { name: 'Pasture Bell', desc: 'Ring it to gently call all roaming sheep home to the pen.' },
  gardenPlot: { name: 'Flower Garden Bed', desc: 'A raised wooden planter with 3 soil slots to grow collectible blooms.' },
  catHouseCozy: { name: 'Cozy Cat Cabin', desc: 'Warm wooden kitty house with a berry cushion & feather toy. Drag your cat here to curl up and purr!' },
  catTreeTower: { name: 'Cat Castle & Moon Hammock', desc: 'Multi-level sisal cat tree with a top plush nest and dangling yarn ball. Drag your cat here to perch & play!' },
  sheepHouseStraw: { name: 'Warm Thatch Sheepfold', desc: 'Cozy timber & straw shelter with a glowing lantern. Drag sheep here to snuggle inside (they also nap out on the meadow!).' },
  sheepHouseAlpine: { name: 'Alpine Heart Chalet', desc: 'Carved wooden sheep cottage with flower boxes and puffing smoke rings when a sheep rests inside!' },
  vetClinic: { name: 'Veterinary Cottage', desc: 'Drop any sheep or cat here for a cozy checkup — they emerge at 100% health wearing a cute bandage!' },
  tradingPost: { name: 'Trading Post', desc: 'Earns passive coins over time! Click to collect stall earnings, sell stored wool for +35% coins, or open Trade.' },
  barn: { name: 'Barn', desc: 'Shelter for 4 sheep in rain, snow and at night. Stores 30 more hay.' },
  woolStorage: { name: 'Wool Storage', desc: 'Room for 40 more wool.' },
  gardenShed: { name: 'Garden Shed', desc: 'A cosy blue shed with flower pots.' },
  lineHouse: { name: 'Little White House', desc: 'A small white house with a young tree beside it.' },
  pinkCottage: { name: 'Pink Cottage', desc: 'A scalloped roof and daisies at the door.' },
  whiteHata: { name: 'White Hata with Poppies', desc: 'A whitewashed Ukrainian hata under a straw roof, with red poppies.' },
  lavenderCottage: { name: 'Lavender Cottage', desc: 'Slate roof, green walls, lavender by the door.' },
  whiteCottage: { name: 'Wooden Cabin', desc: 'Round window, red arched door, skis by the wall and string lights.' },
  paintedHata: { name: 'Painted Hata', desc: 'A straw roof, folk painting over the door, and sunflowers by the wall.' },
  aFrameCabin: { name: 'A-Frame Cabin', desc: 'Steep wooden roof and a warm triangular window.' },
  forestCottage: { name: 'Forest Cottage', desc: 'Sage-green walls, a steep black roof and firs on both sides.' },
  logCabin: { name: 'Red Door Cottage', desc: 'A red door, a dormer window and lamps that glow at night.' },
  lantern: { name: 'Lantern', desc: 'Lights up garden paths with a warm halo at dusk and night.' },
  decor_tree: { name: 'Meadow Tree', desc: 'Changes foliage through spring, summer, autumn and winter.' },
  decor_blossomTree: { name: 'Apple Blossom Tree', desc: 'Blooms pink in spring and bears red apples in summer.' },
  decor_bush: { name: 'Colourful Bushes', desc: 'Cosy storybook bushes that get snowy caps in winter.' },
  flower_0: { name: 'Coral Wildflower', desc: 'A cheerful bloom in the grass.' },
  flower_2: { name: 'White Daisy', desc: 'A tiny meadow daisy.' },
  holiday_christmasTree: { name: 'Christmas Tree', desc: 'Decorated tree with presents. Glows brightly at night.' },
  holiday_garlandWarm: { name: 'Warm Light Garland', desc: 'Warm golden string bulbs between wooden posts.' },
  holiday_garlandColor: { name: 'Colour Light Garland', desc: 'Festive multi-coloured lights that glow at night.' },
  holiday_stockingLine: { name: 'Knitted Stocking Line', desc: 'Cosy knitted stockings hung on a line.' },
  holiday_didukhPoppy: { name: 'Didukh with Poppies', desc: 'Traditional Ukrainian wheat sheaf on three straw legs.' },
  holiday_didukhSunflower: { name: 'Didukh with Sunflowers', desc: 'Festive wheat sheaf decorated with sunflowers.' },
  holiday_zvizdaRed: { name: 'Red Carol Star', desc: 'Ukrainian carol star (zvizda) on a wooden pole. Glows at night.' },
  holiday_zvizdaGold: { name: 'Gold Carol Star', desc: 'Golden Ukrainian carol star on a pole. Glows at night.' },
};

const ITEMS_UK: Record<string, { name: string; desc: string }> = {
  waterTrough: { name: 'Напувалка', desc: 'Свіжа вода для отари. Дощ наповнює її автоматично.' },
  hayFeeder: { name: 'Годівниця для сіна', desc: 'Запашне сіно для овечок. Клацніть у будь-який момент, щоб підсипати корм!' },
  catFoodBowl: { name: 'Мисочка з кормом для киці', desc: 'Керамічна мисочка зі смачним кормом спеціально для киці. Клацніть, щоб підсипати корм!' },
  catWaterBowl: { name: 'Поїлка з водичкою для киці', desc: 'Порцелянова мисочка зі свіжою водичкою спеціально для киці. Клацніть, щоб долити води!' },
  farmBell: { name: 'Пастуший дзвіночок', desc: 'Подзвоніть, щоб лагідно покликати всіх овечок до загону.' },
  gardenPlot: { name: 'Садова клумба', desc: 'Дерев’яна грядка на 3 лунки для вирощування колекційних квітів.' },
  catHouseCozy: { name: 'Затишний будиночок для киці', desc: 'Тепла дерев’яна хатинка з м’якою подушкою та пір’їнкою. Перенесіть сюди кицю, щоб вона згорнулася клубочком і муркотіла!' },
  catTreeTower: { name: 'Котячий замок із гамаком', desc: 'Багаторівнева дряпалка з верхнім гніздечком і клубком пряжі. Перенесіть сюди кицю для гри та відпочинку!' },
  sheepHouseStraw: { name: 'Солом’яна вівчарня', desc: 'Теплий будиночок зі свіжим сіном і ліхтариком. Перенесіть сюди овечку для сну (вони також полюбляють спати й просто на травичці!).' },
  sheepHouseAlpine: { name: 'Альпійське шале для овечок', desc: 'Різьблений дерев’яний будиночок із квітами, що пускає затишні кільця диму, коли всередині спить овечка!' },
  vetClinic: { name: 'Ветеринарний будиночок', desc: 'Перенесіть сюди овечку чи кицю на огляд — за мить вона вийде здоровою у милому білому бинтику!' },
  tradingPost: { name: 'Торгова ятка', desc: 'Сама накопичує монети з часом! Клікніть, щоб забрати виручку, миттєво продати вовну на +35% дорожче або відкрити ярмарок.' },
  barn: { name: 'Стайня (Амбар)', desc: 'Захисток для 4 овець у дощ, сніг та вночі. Вміщує +30 сіна.' },
  woolStorage: { name: 'Сховище вовни', desc: 'Місце ще для 40 одиниць вовни.' },
  gardenShed: { name: 'Садовий сарайчик', desc: 'Затишний блакитний будиночок із вазонами квітів.' },
  lineHouse: { name: 'Білий будиночок', desc: 'Невеличкий білий дім із молодим деревцем поруч.' },
  pinkCottage: { name: 'Рожевий котедж', desc: 'Черепичний дах і ромашки біля дверей.' },
  whiteHata: { name: 'Біла хата з маками', desc: 'Білена українська хата під стріхою з червоними маками.' },
  lavenderCottage: { name: 'Лавандовий котедж', desc: 'Сланцевий дах, зелені стіни й лаванда біля порога.' },
  whiteCottage: { name: 'Дерев’яна хатинка', desc: 'Кругле віконце, червоні двері, лижі біля стіни й вогники під дахом.' },
  paintedHata: { name: 'Мальована хата', desc: 'Солом’яна стріха, народний розпис з птахами й соняшники.' },
  aFrameCabin: { name: 'Будиночок-шалаш', desc: 'Стрімкий дерев’яний дах і тепле трикутне вікно.' },
  forestCottage: { name: 'Лісовий котедж', desc: 'Шавлієві стіни, високий темний дах і смереки обабіч.' },
  logCabin: { name: 'Котедж із червоними дверима', desc: 'Червоні двері, мансардне вікно і ліхтарі, що світяться вночі.' },
  lantern: { name: 'Ліхтар', desc: 'Освітлює садові стежки теплим сяйвом у сутінках та вночі.' },
  decor_tree: { name: 'Лугове дерево', desc: 'Змінює крону навесні, влітку, восени та взимку.' },
  decor_blossomTree: { name: 'Яблуня', desc: 'Цвіте рожевим навесні й родить червоні яблука влітку.' },
  decor_bush: { name: 'Барвисті кущі', desc: 'Казкові кущики, що вкриваються сніговими шапками взимку.' },
  flower_0: { name: 'Польова квітка', desc: 'Ніжна квітка серед трави.' },
  flower_2: { name: 'Біла ромашка', desc: 'Маленька лугова ромашка.' },
  holiday_christmasTree: { name: 'Різдвяна ялинка', desc: 'Прикрашена ялинка з подарунками. Сяє вночі.' },
  holiday_garlandWarm: { name: 'Тепла гірлянда', desc: 'Теплі золотисті ліхтарики між стовпчиками.' },
  holiday_garlandColor: { name: 'Кольорова гірлянда', desc: 'Святкові різнобарвні вогники, що світяться вночі.' },
  holiday_stockingLine: { name: 'В’язані шкарпетки', desc: 'Затишні різдвяні шкарпетки на мотузці.' },
  holiday_didukhPoppy: { name: 'Дідух із маками', desc: 'Традиційний український сніп на трьох солом’яних ніжках.' },
  holiday_didukhSunflower: { name: 'Дідух із соняшниками', desc: 'Святковий пшеничний дідух із соняхами.' },
  holiday_zvizdaRed: { name: 'Червона звізда', desc: 'Українська різдвяна зірка на тичці. Світиться вночі.' },
  holiday_zvizdaGold: { name: 'Золота звізда', desc: 'Золота колядницька зірка на тичці. Світиться вночі.' },
};

const ITEMS_PL: Record<string, { name: string; desc: string }> = {
  waterTrough: { name: 'Poidło', desc: 'Świeża woda dla stada. Deszcz napełnia je automatycznie.' },
  hayFeeder: { name: 'Paśnik na siano', desc: 'Pachnące siano dla owiec. Kliknij w każdej chwili, aby dosypać siana!' },
  catFoodBowl: { name: 'Miseczka z karmą dla kotki', desc: 'Ceramiczna miseczka z chrupiącą karmą wyłącznie dla kotki. Kliknij, aby dosypać karmy!' },
  catWaterBowl: { name: 'Poidełko z wodą dla kotki', desc: 'Porcelanowa miseczka ze świeżą wodą wyłącznie dla kotki. Kliknij, aby dolać wody!' },
  farmBell: { name: 'Dzwonek pasterski', desc: 'Zadzwoń, aby łagodnie zawołać wszystkie owieczki do zagrody.' },
  gardenPlot: { name: 'Grządka kwiatowa', desc: 'Drewniana rabata z 3 miejscami do uprawy rzadkich kwiatów.' },
  catHouseCozy: { name: 'Przytulny domek dla kotki', desc: 'Ciepła drewniana budka z poduszką i piórkiem. Przenieś tu kotkę, aby zwinęła się w kłębek i mruczała!' },
  catTreeTower: { name: 'Koci zamek z hamakiem', desc: 'Wielopoziomowy drapak z legowiskiem na szczycie i kłębkiem włóczki. Przenieś tu kotkę do zabawy i drzemki!' },
  sheepHouseStraw: { name: 'Słomiana owczarnia', desc: 'Ciepły domek ze świeżym sianem i latarenką. Przenieś tu owieczkę na drzemkę (owieczki śpią też chętnie pod chmurką!).' },
  sheepHouseAlpine: { name: 'Alpejski domek dla owiec', desc: 'Rzeźbiony drewniany domek z kwiatami, z którego unoszą się kółka dymu, gdy w środku odpoczywa owieczka!' },
  vetClinic: { name: 'Domek weterynarza', desc: 'Przenieś tu owieczkę lub kotkę na badanie — po chwili wyjdzie w pełni zdrowa z uroczym białym bandażem!' },
  tradingPost: { name: 'Stragan z wełną', desc: 'Sam zbiera monety z czasem! Kliknij, aby odebrać utarg, od razu sprzedać wełnę o +35% drożej lub otworzyć handel.' },
  barn: { name: 'Stodoła', desc: 'Schronienie dla 4 owiec w deszczu, śniegu i w nocy. Mieści +30 siana.' },
  woolStorage: { name: 'Magazyn wełny', desc: 'Miejsce na 40 dodatkowych sztuk wełny.' },
  gardenShed: { name: 'Szopa ogrodowa', desc: 'Przytulny błękitny domek z doniczkami kwiatów.' },
  lineHouse: { name: 'Mały biały domek', desc: 'Niewielki biały dom z młodym drzewkiem obok.' },
  pinkCottage: { name: 'Różowy domek', desc: 'Falowany dach i stokrotki przy drzwiach.' },
  whiteHata: { name: 'Biała chata z makami', desc: 'Bielona chata pod strzechą z czerwonymi makami pod ścianą.' },
  lavenderCottage: { name: 'Lawendowy domek', desc: 'Łupkowy dach, zielone ściany i lawenda przy progu.' },
  whiteCottage: { name: 'Drewniana chatka', desc: 'Okrągłe okno, czerwone drzwi, narty przy ścianie i lampki pod dachem.' },
  paintedHata: { name: 'Malowana chata', desc: 'Słomiana strzecha, ludowe malowidło nad drzwiami i słoneczniki.' },
  aFrameCabin: { name: 'Domek Brda', desc: 'Stromy drewniany dach i ciepłe trójkątne okno.' },
  forestCottage: { name: 'Leśny domek', desc: 'Szałwiowe ściany, stromy ciemny dach i świerki po bokach.' },
  logCabin: { name: 'Domek z czerwonymi drzwiami', desc: 'Czerwone drzwi, lukarna i lampy świecące w nocy.' },
  lantern: { name: 'Latarnia', desc: 'Oświetla ścieżki ciepłym blaskiem o zmierzchu i w nocy.' },
  decor_tree: { name: 'Drzewo łąkowe', desc: 'Zmienia liście wiosną, latem, jesienią i zimą.' },
  decor_blossomTree: { name: 'Jabłoń', desc: 'Kwitnie na różowo wiosną i rodzi czerwone jabłka latem.' },
  decor_bush: { name: 'Kolorowe krzewy', desc: 'Bajkowe krzewy pokryte czapami śniegu zimą.' },
  flower_0: { name: 'Polny kwiatek', desc: 'Wesoły kwiatek wśród trawy.' },
  flower_2: { name: 'Biała stokrotka', desc: 'Drobna łąkowa stokrotka.' },
  holiday_christmasTree: { name: 'Choinka', desc: 'Ubrana choinka z prezentami. Pięknie świeci w nocy.' },
  holiday_garlandWarm: { name: 'Ciepła girlanda', desc: 'Ciepłe złote lampki rozwieszone między słupkami.' },
  holiday_garlandColor: { name: 'Kolorowa girlanda', desc: 'Świąteczne kolorowe światełka świecące w nocy.' },
  holiday_stockingLine: { name: 'Sznur skarpet', desc: 'Przytulne wełniane skarpety świąteczne na sznurku.' },
  holiday_didukhPoppy: { name: 'Diduch z makami', desc: 'Tradycyjny snop zboża z czerwonymi makami.' },
  holiday_didukhSunflower: { name: 'Diduch ze słonecznikami', desc: 'Świąteczny snop pszenicy ozdobiony słonecznikami.' },
  holiday_zvizdaRed: { name: 'Czerwona gwiazda kolędnicza', desc: 'Tradycyjna gwiazda na drzewcu. Świeci w nocy.' },
  holiday_zvizdaGold: { name: 'Złota gwiazda kolędnicza', desc: 'Złota gwiazda kolędnicza na drzewcu. Świeci w nocy.' },
};

const FLOWERS_EN: Record<CollectibleFlowerId, FlowerLocaleInfo> = {
  meadow_daisy: {
    name: 'Meadow Daisy',
    desc: 'Sun-kissed white petals with a warm honey heart.',
    condition: 'Blooms in sunny meadows or in your garden bed.',
  },
  golden_buttercup: {
    name: 'Golden Buttercup',
    desc: 'Shines like a tiny drop of morning sunshine.',
    condition: 'Blooms near happy sheep on clear days or in a garden bed.',
  },
  crimson_poppy: {
    name: 'Crimson Poppy',
    desc: 'Velvety scarlet petals swaying gently in the breeze.',
    condition: 'Appears beside garden paths or grows from seeds.',
  },
  royal_lavender: {
    name: 'Royal Lavender',
    desc: 'Fragrant violet spikes loved by bees and butterflies.',
    condition: 'Grows in well-watered garden beds.',
  },
  sweet_clover: {
    name: 'Sweet Pink Clover',
    desc: 'Nectar-rich clover blossom — a favourite sheep delicacy.',
    condition: 'Sprouts where you hand-feed an apple/clover treat to a sheep!',
  },
  dewdrop_bluebell: {
    name: 'Dewdrop Bluebell',
    desc: 'Delicate sky-blue bells holding tiny silver raindrops.',
    condition: 'Blooms during rain or right after wiping puddles.',
  },
  autumn_crocus: {
    name: 'Autumn Saffron Crocus',
    desc: 'Lilac chalice petals with bright golden stamens.',
    condition: 'Hidden beneath autumn leaf piles — sweep leaves to uncover!',
  },
  frost_snowdrop: {
    name: 'Frost Snowdrop',
    desc: 'Brave ivory bell blooming right through winter snow.',
    condition: 'Hidden under winter snow drifts — clear snow to find!',
  },
  moonlight_lily: {
    name: 'Moonlight Water Lily',
    desc: 'Silvery-blue petals that softly glow after sunset.',
    condition: 'Opens only at night near the pond or glowing lanterns.',
  },
  rainbow_iris: {
    name: 'Rainbow Iris',
    desc: 'Shimmering violet-gold petals kissed by after-rain light.',
    condition: 'Blooms by the pond while a rainbow arches across the sky!',
  },
  melissa_blossom: {
    name: 'Melissa Lemon-Balm Flower',
    desc: 'Rare rosy-lilac blossom named after a beloved black Scottish Fold cat.',
    condition: 'Found as a gift when you pet the cat and she explores happily!',
  },
  starlight_edelweiss: {
    name: 'Starlight Edelweiss',
    desc: 'Velvety star-shaped alpine bloom dusted with stardust.',
    condition: 'Appears on clear nights when a shooting star crosses the sky!',
  },
};

const FLOWERS_UK: Record<CollectibleFlowerId, FlowerLocaleInfo> = {
  meadow_daisy: {
    name: 'Лугова ромашка',
    desc: 'Білосніжні пелюстки з теплим медовим серденьком.',
    condition: 'Квітне на сонячному лузі або на садовій клумбі.',
  },
  golden_buttercup: {
    name: 'Золотий жовтець',
    desc: 'Сяє у траві, мов краплинка ранкового сонця.',
    condition: 'З’являється біля щасливих овечок або виростає на клумбі.',
  },
  crimson_poppy: {
    name: 'Червоний мак',
    desc: 'Оксамитові червоні пелюстки, що гойдаються на вітрі.',
    condition: 'Росте вздовж садових стежок або з насіння на грядці.',
  },
  royal_lavender: {
    name: 'Королівська лаванда',
    desc: 'Запашні фіолетові суцвіття, які обожнюють метелики.',
    condition: 'Виростає на добре политій садовій клумбі.',
  },
  sweet_clover: {
    name: 'Медова конюшина',
    desc: 'Ніжно-рожева конюшина — улюблений смаколик отари.',
    condition: 'Проростає там, де ви пригостили овечку смаколиком із руки!',
  },
  dewdrop_bluebell: {
    name: 'Росяний дзвіночок',
    desc: 'Блакитні дзвіночки зі срібними краплинами дощу.',
    condition: 'Розквітає під час дощу або після прибирання калюж.',
  },
  autumn_crocus: {
    name: 'Осінній шафран',
    desc: 'Бузкові пелюстки з яскраво-золотистою серединкою.',
    condition: 'Ховається під купами осіннього листя — розчистьте мітлою!',
  },
  frost_snowdrop: {
    name: 'Зимовий підсніжник',
    desc: 'Тендітна біла квітка, що пробивається крізь сніг.',
    condition: 'Ховається під кучугурами снігу — розчистьте лопатою!',
  },
  moonlight_lily: {
    name: 'Місячна лілія',
    desc: 'Сріблясто-блакитна квітка, що ніжно світиться після заходу сонця.',
    condition: 'Розкривається лише вночі біля ставка або ліхтарів.',
  },
  rainbow_iris: {
    name: 'Райдужний ірис',
    desc: 'Переливчасті пелюстки, осяяні світлом після дощу.',
    condition: 'З’являється біля ставка, коли в небі сяє веселка!',
  },
  melissa_blossom: {
    name: 'Квітка меліси',
    desc: 'Рідкісний ніжно-рожевий цвіт, названий на честь улюбленої висловухої киці.',
    condition: 'Дарунок від киці, коли її погладити й вона гуляє в гарному настрої!',
  },
  starlight_edelweiss: {
    name: 'Зоряний едельвейс',
    desc: 'Оксамитова квітка-зірочка, притрушена зоряним пилом.',
    condition: 'З’являється ясної ночі після падіння зірки в небі!',
  },
};

const FLOWERS_PL: Record<CollectibleFlowerId, FlowerLocaleInfo> = {
  meadow_daisy: {
    name: 'Stokrotka łąkowa',
    desc: 'Śnieżnobiałe płatki z ciepłym miodowym środkiem.',
    condition: 'Kwitnie na słonecznej łące lub na grządce kwiatowej.',
  },
  golden_buttercup: {
    name: 'Złoty jaskier',
    desc: 'Błyszczy w trawie jak kropelka porannego słońca.',
    condition: 'Pojawia się przy szczęśliwych owcach lub rośnie na grządce.',
  },
  crimson_poppy: {
    name: 'Szkarłatny mak',
    desc: 'Aksamitne czerwone płatki kołyszące się na wietrze.',
    condition: 'Rośnie wzdłuż ścieżek lub z nasion na grządce.',
  },
  royal_lavender: {
    name: 'Królewska lawenda',
    desc: 'Pachnące fioletowe kłosy uwielbiane przez motyle.',
    condition: 'Wyrasta na dobrze podlanej grządce kwiatowej.',
  },
  sweet_clover: {
    name: 'Słodka koniczyna',
    desc: 'Różowy kwiat koniczyny — ulubiony przysmak owieczek.',
    condition: 'Kiełkuje tam, gdzie nakarmisz owieczkę przysmakiem z dłoni!',
  },
  dewdrop_bluebell: {
    name: 'Rosisty dzwonek',
    desc: 'Błękitne dzwoneczki z kropelkami świeżego deszczu.',
    condition: 'Rozkwita w czasie deszczu lub po sprzątnięciu kałuż.',
  },
  autumn_crocus: {
    name: 'Jesienny krokus',
    desc: 'Liliowe płatki ze złocistym środkiem.',
    condition: 'Ukryty pod stertami jesiennych liści — zamieć miotłą!',
  },
  frost_snowdrop: {
    name: 'Zimowy przebiśnieg',
    desc: 'Dzielny biały kwiatek przebijający się przez śnieg.',
    condition: 'Ukryty pod zaspami śniegu — odśnież łopatą, aby go znaleźć!',
  },
  moonlight_lily: {
    name: 'Księżycowa lilia',
    desc: 'Srebrzyste płatki delikatnie świecące po zachodzie słońca.',
    condition: 'Otwiera się tylko w nocy przy stawie lub latarniach.',
  },
  rainbow_iris: {
    name: 'Tęczowy irys',
    desc: 'Mieniące się płatki skąpane w świetle po deszczu.',
    condition: 'Kwitnie nad stawem, gdy na niebie pojawia się tęcza!',
  },
  melissa_blossom: {
    name: 'Kwiat melisy',
    desc: 'Rzadki różowo-liliowy kwiat nazwany na cześć ukochanej czarnej kotki.',
    condition: 'Prezent od kotki, gdy ją pogłaszczesz i wesoło spaceruje po łące!',
  },
  starlight_edelweiss: {
    name: 'Gwiezdna szarotka',
    desc: 'Aksamitny kwiat w kształcie gwiazdki oprószony gwiezdnym pyłem.',
    condition: 'Pojawia się w pogodną noc, gdy spadnie gwiazda!',
  },
};

export const TRANSLATIONS: Record<ResolvedLanguage, TranslationDict> = {
  en: {
    appName: 'WoollyDesk',
    home: 'Home',
    tools: 'Tools',
    farm: 'Farm',
    garden: 'Garden',
    shop: 'Shop',
    trade: 'Trade',
    build: 'Build',
    guide: "Farmer's guide",
    settings: 'Settings…',
    pause: 'Pause',
    resume: 'Resume',
    pausedBadge: 'Farm paused (0% CPU)',
    quit: 'Quit WoollyDesk',
    macPreviewToggle: 'Mac Desktop Preview',

    toolHand: 'Hand (Pet & Lift)',
    toolShears: 'Wool Shears',
    toolScythe: 'Hay Scythe',
    toolBroom: 'Leaf & Puddle Broom',
    toolShovel: 'Snow Shovel',
    toolTreat: 'Hand Treat (Apple)',

    tabFarm: 'Farm',
    tabGarden: 'Garden',
    tabTrade: 'Trade',
    tabBuildings: 'Buildings',
    tabDecor: 'Decor',
    tabLandscape: 'Build',
    tabHoliday: 'Wardrobe',
    tabGuide: 'Guide',

    happy: 'Happy',
    hungry: 'Hungry',
    thirsty: 'Thirsty',
    sleepy: 'Sleepy',
    weak: 'Needs care',
    calmMood: 'Content',
    ewe: 'ewe',
    ram: 'ram',
    adult: 'Adult',
    lamb: 'Lamb',
    newborn: 'newborn',
    old: 'Senior',
    mother: 'Mother',
    partner: 'Pair',
    food: 'Food',
    water: 'Water',
    energy: 'Energy',
    health: 'Health',
    wool: 'Wool',
    happiness: 'Happiness',
    pet: 'Pet',
    shear: 'Shear',
    sweater: 'Sweater',
    accessoryLabel: 'Outfit',
    treat: 'Treat',
    nameBtn: 'Name',
    saveName: 'Save',
    catSubtitle: 'Black Scottish Fold · Purrs, chases butterflies & finds rare blooms',
    expectingLamb: (pct) => `🍼 Expecting a lamb (${pct}%)`,
    soulmateBadge: (partner) => `💞 Soulmate: ${partner}`,
    helpMishapBtn: 'Rescue!',
    romanceBtn: 'Love Treat',
    mishapLabels: {
      stuck_bush: 'Stuck in a berry bush! Click or lift to rescue',
      stuck_mud: 'Stuck in drift/puddle! Sweep or lift out',
      tangled_burrs: 'Tangled in prickly burrs! Click to brush clean',
      lost_scared: 'Wandered off & feels lost! Ring the Bell or lift home',
      sneezing_cold: 'Caught the sniffles! Click Vet Cottage or give a treat',
    },
    mishapSavedToast: (name) => `✨ You helped ${name} out of trouble! (+3 coins)`,
    lambGrewUpToast: (name) => `🐑 Little ${name} has grown into a fluffy adult sheep!`,
    mishapStartedToast: (name, label) => `🐾 Oh! ${name}: ${label}`,
    bandageBadge: '🩹 Cozy vet bandage',
    eternalBadge: '♾️ Eternal',
    dropSwim: '🛁 Go for a swim!',
    dropCatWater: '😾 Water?!',
    dropDrink: '💧 Drink water',
    dropEat: '🌾 Munch hay',
    dropVet: '✚ Vet checkup',
    dropCatHouse: '🐾 Cozy cat house',
    dropSheepHouse: '🏠 Rest inside',
    tradingPostCollectedToast: (coins, woolSold) =>
      woolSold > 0
        ? `🪙 Trading Post: sold ${woolSold} wool & collected stall earnings (+${coins} coins)!`
        : `🪙 Trading Post: collected +${coins} coins from stall customers!`,
    tradingPostOpenedToast: '🪙 Trading Post: shear some wool or wait for stall customers to earn bonus coins!',
    vetCheckupStartedToast: (name) => `✚ ${name} went inside the Veterinary Cottage for a gentle checkup…`,
    vetCheckupDoneToast: (name) => `🩹 ${name} came out of the Vet Cottage healthy & wearing a cute bandage!`,
    catWaterPanicToast: (name) => `😾💦 Myaaow! ${name} puffed up her fur and bolted out of the water!`,
    sheepSwimToast: (name) => `🛁 Splash! ${name} is happily swimming in the lagoon!`,
    inventoryTitle: 'Saved Inventory',
    inventoryEmpty: 'Removed or unplaced buildings are safely stored here.',
    placeFromInv: (count) => `Place (${count})`,
    storeToInvBtn: 'Store to Inventory',
    storedToInvToast: (name) => `${name} stored in your inventory.`,
    wardrobePickerTitle: 'Available Outfits',
    outfitTakeOff: 'Remove outfit',
    ageTagLamb: 'Lambs',
    ageTagAdult: 'Adults',
    ageTagBoth: 'All ages',
    cantPlaceOverlap: 'Choose an open spot away from other buildings, fences, or water.',
    sheepCareTitle: 'Sheep Feeder & Water Trough',
    refillSheepFoodBtn: 'Add Sheep Hay',
    refillSheepWaterBtn: 'Pour Sheep Water',
    refillCatFoodBtn: 'Add Cat Food',
    refillCatWaterBtn: 'Pour Cat Water',
    buyCatFood: 'Cat Kibble Pack (+8)',
    equipOnSheepBtn: 'Put on',

    p_playful: 'Playful',
    p_shy: 'Shy',
    p_curious: 'Curious',
    p_calm: 'Calm',
    p_social: 'Social',
    p_independent: 'Independent',

    c_white: 'White',
    c_cream: 'Cream',
    c_grey: 'Grey',
    c_brown: 'Brown',
    c_black: 'Black',
    sw_red: 'Crimson Sweater',
    sw_green: 'Fir Green Sweater',
    sw_cream: 'Cream Cable Sweater',
    sw_blue: 'Sky Blue Sweater',
    sw_mustard: 'Honey Mustard Sweater',
    sw_pink: 'Rose Pink Sweater',
    sw_none: 'No sweater',
    accessories: {
      scarf_red: 'Knitted Berry Scarf',
      beret_berry: 'Cozy Artist Beret',
      bow_ribbon: 'Silk Ribbon Bow',
      flower_crown: 'Meadow Flower Crown',
      raincoat_yellow: 'Sunny Raincoat Hood',
      winter_earmuffs: 'Fluffy Winter Earmuffs',
      heart_cape: 'Knitted Heart Cape',
      bell_collar: 'Golden Shepherd Bell',
      baby_bib: 'Baby Daisy Bib',
      baby_bonnet: 'Soft Lamb Bonnet',
      propeller_cap: 'Playful Pinwheel Cap',
    },

    coins: 'Coins',
    lightWool: 'Light wool',
    darkWool: 'Dark wool',
    totalWoolEver: 'Total wool collected',
    nextUnlockGoal: 'Next shop unlock',
    allUnlocked: 'All village buildings unlocked!',
    haySupply: 'Hay stored',
    herbalTreats: 'Apple & clover treats',
    flowerSeeds: 'Flower seeds',
    flockTitle: 'Your flock',
    catSectionTitle: 'Farm companion',
    needsAttention: 'Needs attention',
    memoriesTitle: 'Memories',
    memoriesEmpty: 'Old friends who turned into soft clouds will be remembered here.',
    sellLightWool: 'Sell light wool',
    sellDarkWool: 'Sell dark wool',
    sellAllWool: 'Sell all wool',
    tradingPostBonus: 'Trading Post bonus active (+35%)',
    buyHay: 'Bundle of Hay (+10)',
    buyTreat: 'Hand Treat (+2)',
    buySeedPacket: 'Flower Seed Packet (+3)',
    adoptSheepTitle: 'Adopt a young sheep',
    adoptBtn: 'Adopt',
    unlocksAtWool: (n) => `unlocks at ${n} wool`,
    placeOnFarm: 'Place',
    buyAndPlace: 'Buy & place',
    owned: 'Unlocked',
    buyBtn: 'Buy',
    knitBtn: 'Knit',
    knittingChestTitle: 'Knitting Chest & Sheep Wardrobe',
    knittingChestSub: 'Knit cosy outfits from your own sheared wool or unlock them with coins, then dress any sheep from its card!',

    gardenBedsTitle: 'Flower Garden Beds',
    gardenBedsSub: 'Plant seeds, water them (or wait for gentle rain), and harvest rare blooms for your Herbarium!',
    noGardenPlotsHint: 'Place a Flower Garden Bed from the Buildings tab to plant seeds.',
    plantSeedBtn: 'Plant seed',
    waterBtn: 'Water',
    harvestBtn: 'Harvest bloom',
    growingLabel: 'Growing',
    herbariumTitle: 'Flower Herbarium Collection',
    herbariumSub: (found, total) => `Discovered ${found} of ${total} meadow & garden flowers. Click sparkling wild blooms on the pasture to collect them!`,
    discoveredCount: (n) => `Collected: ${n}`,
    undiscoveredHintPrefix: 'How to find:',
    flowerDiscoveredToast: (name) => `🌸 Collected flower: ${name}!`,
    melissaGiftToast: (cat, flower) => `🐾 ${cat} found a rare bloom for you: ${flower}!`,
    bellCalledToast: '🔔 The pasture bell rings — the flock trots home!',
    vetHealedToast: '✚ Veterinary care refreshed and healed your flock!',
    shootingStarToast: '🌠 Wish made on a shooting star! (+8 coins)',

    woodFence: 'Wooden Split-Rail Fence',
    woodGate: 'Wooden Swinging Gate',
    whiteFence: 'White Picket Fence',
    whiteGate: 'White Picket Gate',
    gardenPath: 'Sandy Meadow Path',
    stonePath: 'Cobblestone Path',
    moveItems: 'Move Buildings & Decor',
    removeItems: 'Remove Items',
    doneBuilding: 'Done',
    buildHintPlace: 'Click on the meadow to place. Press Esc when done.',
    buildHintFence: 'Click and drag between two points to draw a fence or gate.',
    buildHintPath: 'Hold LMB and drag across the grass to paint a smooth path.',
    buildHintErase: 'Click any building, fence, or path to remove it.',
    refillWater: 'Refill water',
    breakIce: 'Break ice & refill',
    addHay: 'Add hay',

    lambBornToast: (name) => `A new lamb is born: ${name}!`,
    twinsBornToast: (a, b) => `Twins are born: ${a} and ${b}!`,
    pairFormedToast: (a, b) => `${a} and ${b} are now a pair ♥`,
    memoryToast: (name) => `${name} floated up as a soft cloud…`,
    notEnoughCoins: 'Not enough coins yet — shear and trade some wool!',
    storageFull: 'Wool storage is full! Trade wool or build Wool Storage.',

    settingsTitle: 'Settings',
    secLanguage: 'Language',
    langLabel: 'Language',
    langSystem: 'System (Automatic)',

    secWeatherTime: 'Weather and time',
    realWeatherTitle: 'Real weather for my area',
    realWeatherSub: 'Blends local weather with gentle living weather shifts and after-rain rainbows.',
    cityPlaceholder: 'City (optional)',
    applyBtn: 'Apply',
    weatherLabel: 'Weather',
    seasonLabel: 'Season',
    timeOfDayLabel: 'Time of day',
    auto: 'Living Cycle (Auto)',
    autoCalendar: 'Automatic (calendar)',
    followClock: 'Follow my clock',
    alwaysDay: 'Always day',
    dusk: 'Dusk',
    alwaysNight: 'Always night',
    w_sunny: 'Sunny',
    w_cloudy: 'Cloudy',
    w_rain: 'Rain',
    w_storm: 'Storm',
    w_snow: 'Snow',
    s_spring: 'Spring',
    s_summer: 'Summer',
    s_autumn: 'Autumn',
    s_winter: 'Winter',

    secDesktop: 'Desktop',
    sheepAboveIconsTitle: 'Sheep above desktop icons',
    sheepAboveIconsSub: 'Sheep and cat can be petted and gently lifted with your mouse.',
    roundButtonsTitle: 'Round buttons on the desktop',
    roundButtonsSub: 'Farm, garden, shop and tools.',
    autumnLeavesIconsTitle: 'Autumn leaves on icons',
    autumnLeavesIconsSub: 'Leaves settle gently in autumn.',
    showNamesHoverTitle: 'Show names on hover',
    showMoodBubblesTitle: 'Show mood bubbles',
    sonomaTip: 'Tip (macOS): If windows move aside when clicking grass, set System Settings → Desktop & Dock → Click wallpaper to reveal desktop → Only in Stage Manager.',

    secHangingStars: 'Hanging stars',
    starsUnderBarTitle: 'Stars under the menu bar',
    starsUnderBarSub: 'From the Wardrobe & Holiday tab.',
    starsHangLabel: 'Stars hang',
    behindWindows: 'Behind windows',
    overWindows: 'Over windows',
    starStyleLabel: 'Star style',
    starClassic: 'Classic',
    starUkrainian: 'Ukrainian',
    starColorLabel: 'Star colour',
    mixed: 'Mixed',

    secFolders: 'Desktop folders',
    farmFoldersTitle: 'Farm colours on folders',
    farmFoldersSub: 'Folders with their own icon do not change. Turn it off to get normal icons back.',
    withSeason: 'With the season',

    secFarmLife: 'Farm life',
    lifePaceLabel: 'Life pace',
    lifePaceSub: 'Ageing, wool and pregnancy follow farm days. Needs and grass use real time.',
    paceRelaxed: 'Relaxed (1 sheep year = 48 h)',
    paceNormal: 'Normal (1 sheep year = 12 h)',
    paceQuick: 'Quick (1 sheep year = 4 h)',
    lambsBornTitle: 'Lambs are born',
    popLimitTitle: 'Population limit',
    canPassAwayTitle: 'Animals can pass away',
    canPassAwaySub: 'Natural flock lifecycle from old age (beloved starter pair & cat live forever!). Turn off if you want senior sheep to stay forever.',

    secSound: 'Sound',
    ambientSoundTitle: 'Ambient sound',
    ambientSoundSub: 'Rain, wind, birds and soft bleats.',
    toolSoundsTitle: 'Tool & interaction sounds',
    toolSoundsSub: 'Purrs, bell chimes, shears, sweeping and snow shovel.',

    secFarmReset: 'Farm',
    startNewFarmTitle: 'Start a new farm',
    startNewFarmSub: 'Your sheep, garden and fences are refreshed.',
    startOverBtn: 'Start over…',
    confirmResetText: 'Start a fresh farm? Current buildings, fences and garden beds will reset.',
    cancelBtn: 'Cancel',

    items: ITEMS_EN,
    flowers: FLOWERS_EN,
    guideSections: [
      {
        title: '1. Lift, pet & feed on your desktop',
        body: 'Click any sheep or your Scottish Fold cat to meet and pet them — or hold the left mouse button and drag to lift and carry them anywhere with dangling paws! Pick the Hand Treat tool to lure hungry sheep and feed them crisp apples & clover.',
      },
      {
        title: '2. Snow drifts, leaf piles & rain puddles',
        body: 'Snow, autumn leaves, and rain puddles block sheep paths! Hold the left mouse button and sweep across them (either directly or with the Broom / Snow Shovel) to clear the way — you may uncover hidden coins, Frost Snowdrops, or Autumn Crocuses!',
      },
      {
        title: '3. Flower gardening & 12-bloom Herbarium',
        body: 'Plant seeds in wooden Garden Beds, water them (or let rain water them), and watch rare flowers appear under special conditions: rainbows after rain, clear starry nights, hand-feeding sheep, or gifts discovered by your cat!',
      },
      {
        title: '4. Veterinary Cottage & Knitting Chest',
        body: 'Build a Veterinary Cottage to keep your flock healthy and warm, ring the Pasture Bell to gather everyone home, and knit scarves, berets, flower crowns, raincoats and capes in the Wardrobe tab using your own sheared wool!',
      },
    ],
  },

  uk: {
    appName: 'WoollyDesk',
    home: 'Дім',
    tools: 'Інструменти',
    farm: 'Ферма',
    garden: 'Сад',
    shop: 'Магазин',
    trade: 'Торгівля',
    build: 'Будівництво',
    guide: 'Посібник фермера',
    settings: 'Налаштування…',
    pause: 'Пауза',
    resume: 'Продовжити',
    pausedBadge: 'Ферма на паузі (0% CPU)',
    quit: 'Вийти з WoollyDesk',
    macPreviewToggle: 'Макет екрана Mac',

    toolHand: 'Рука (Гладити й переносити)',
    toolShears: 'Ножиці для вовни',
    toolScythe: 'Коса для трави',
    toolBroom: 'Мітла (Листя й калюжі)',
    toolShovel: 'Снігова лопата',
    toolTreat: 'Смаколик з руки (Яблучко)',

    tabFarm: 'Ферма',
    tabGarden: 'Сад',
    tabTrade: 'Торгівля',
    tabBuildings: 'Будівлі',
    tabDecor: 'Декор',
    tabLandscape: 'Будувати',
    tabHoliday: 'Гардероб',
    tabGuide: 'Посібник',

    happy: 'Щаслива',
    hungry: 'Голодна',
    thirsty: 'Хоче пити',
    sleepy: 'Сонна',
    weak: 'Потребує турботи',
    calmMood: 'Спокійна',
    ewe: 'вівця',
    ram: 'баранчик',
    adult: 'Доросла',
    lamb: 'Ягня',
    newborn: 'новонароджене',
    old: 'Старша',
    mother: 'Мама',
    partner: 'Пара',
    food: 'Їжа',
    water: 'Вода',
    energy: 'Енергія',
    health: 'Здоров’я',
    wool: 'Вовна',
    happiness: 'Щастя',
    pet: 'Погладити',
    shear: 'Стригти',
    sweater: 'Светр',
    accessoryLabel: 'Вбрання',
    treat: 'Смаколик',
    nameBtn: 'Ім’я',
    saveName: 'Зберегти',
    catSubtitle: 'Чорна шотландська висловуха киця · Муркоче, ловить метеликів і знаходить рідкісні квіти',
    expectingLamb: (pct) => `🍼 Чекає на ягнятко (${pct}%)`,
    soulmateBadge: (partner) => `💞 Єдина пара: ${partner}`,
    helpMishapBtn: 'Виручити!',
    romanceBtn: 'Любовний смаколик',
    mishapLabels: {
      stuck_bush: 'Застрягла в кущику! Клікніть або витягніть мишкою',
      stuck_mud: 'Зав’язла в кучугурі/калюжі! Розчистьте або перенесіть',
      tangled_burrs: 'Начіпляла реп’яхів у вовну! Клікніть, щоб вичесати',
      lost_scared: 'Відбилася від отари й розгубилась! Подзвоніть у дзвіночок',
      sneezing_cold: 'Зачхала на вітрі! Клікніть на Ветклініку або дайте смаколик',
    },
    mishapSavedToast: (name) => `✨ Ви виручили овечку ${name} із халепи! (+3 монети)`,
    lambGrewUpToast: (name) => `🐑 Маля ${name} виросло у пухнасту дорослу овечку!`,
    mishapStartedToast: (name, label) => `🐾 Ой! ${name}: ${label}`,
    bandageBadge: '🩹 Ветеринарний бинтик',
    eternalBadge: '♾️ Назавжди',
    dropSwim: '🛁 Покупатися!',
    dropCatWater: '😾 Вода?!',
    dropDrink: '💧 Попити водички',
    dropEat: '🌾 Поїсти сіна',
    dropVet: '✚ На огляд до лікаря',
    dropCatHouse: '🐾 У котячий будиночок',
    dropSheepHouse: '🏠 Відпочити в будиночку',
    tradingPostCollectedToast: (coins, woolSold) =>
      woolSold > 0
        ? `🪙 Торгова ятка: продано ${woolSold} вовни та зібрано виручку (+${coins} монет)!`
        : `🪙 Торгова ятка: зібрано +${coins} монет від покупців!`,
    tradingPostOpenedToast: '🪙 Торгова ятка: настрижіть вовни або зачекайте на покупців, щоб отримати монети!',
    vetCheckupStartedToast: (name) => `✚ ${name} зайшла у Ветеринарний будиночок на теплий огляд…`,
    vetCheckupDoneToast: (name) => `🩹 ${name} вийшла від ветеринара здоровою і в милому бинтику!`,
    catWaterPanicToast: (name) => `😾💦 Мяяу! У киці ${name} шерсть стала дибки — вона чкурнула з води!`,
    sheepSwimToast: (name) => `🛁 Плюх! ${name} радісно купається у ставочку!`,
    inventoryTitle: 'Ваш інвентар',
    inventoryEmpty: 'Прибрані та ще не поставлені споруди зберігаються тут.',
    placeFromInv: (count) => `Поставити (${count})`,
    storeToInvBtn: 'Прибрати в інвентар',
    storedToInvToast: (name) => `«${name}» збережено в інвентарі.`,
    wardrobePickerTitle: 'Доступний одяг',
    outfitTakeOff: 'Зняти одяг',
    ageTagLamb: 'Для ягнят',
    ageTagAdult: 'Для дорослих',
    ageTagBoth: 'Для всіх',
    cantPlaceOverlap: 'Оберіть вільне місце подалі від інших споруд, паркану чи води.',
    sheepCareTitle: 'Годівниця та поїлка овечок',
    refillSheepFoodBtn: 'Підсипати корм овечкам',
    refillSheepWaterBtn: 'Налити воду овечкам',
    refillCatFoodBtn: 'Підсипати корм киці',
    refillCatWaterBtn: 'Налити воду киці',
    buyCatFood: 'Корм для киці (+8)',
    equipOnSheepBtn: 'Одягнути',

    p_playful: 'Грайлива',
    p_shy: 'Сором’язлива',
    p_curious: 'Допитлива',
    p_calm: 'Спокійна',
    p_social: 'Товариська',
    p_independent: 'Незалежна',

    c_white: 'Біла',
    c_cream: 'Кремова',
    c_grey: 'Сіра',
    c_brown: 'Коричнева',
    c_black: 'Чорна',
    sw_red: 'Червоний светр',
    sw_green: 'Хвойний светр',
    sw_cream: 'Кремовий светр',
    sw_blue: 'Блакитний светр',
    sw_mustard: 'Гірчичний светр',
    sw_pink: 'Рожевий светр',
    sw_none: 'Без светра',
    accessories: {
      scarf_red: 'В’язаний шарфик',
      beret_berry: 'Французький беретик',
      bow_ribbon: 'Шовковий бантик',
      flower_crown: 'Віночок із квітів',
      raincoat_yellow: 'Жовтий дощовичок',
      winter_earmuffs: 'Пухнасті зимові навушники',
      heart_cape: 'Накидка з сердечком',
      bell_collar: 'Золотий дзвіночок',
      baby_bib: 'Дитячий слинявчик із ромашкою',
      baby_bonnet: 'В’язаний дитячий чепчик',
      propeller_cap: 'Кепочка з пропелером',
    },

    coins: 'Монети',
    lightWool: 'Світла вовна',
    darkWool: 'Темна вовна',
    totalWoolEver: 'Усього зібрано вовни',
    nextUnlockGoal: 'Наступне відкриття',
    allUnlocked: 'Усі будівлі містечка відкрито!',
    haySupply: 'Запас сіна',
    herbalTreats: 'Яблучні смаколики',
    flowerSeeds: 'Насіння квітів',
    flockTitle: 'Ваша отара',
    catSectionTitle: 'Улюблениця ферми',
    needsAttention: 'Потребують уваги',
    memoriesTitle: 'Спогади',
    memoriesEmpty: 'Тут зберігатимуться імена старих друзів, які стали легкими хмаринками.',
    sellLightWool: 'Продати світлу вовну',
    sellDarkWool: 'Продати темну вовну',
    sellAllWool: 'Продати всю вовну',
    tradingPostBonus: 'Бонус Торгової ятки активний (+35%)',
    buyHay: 'Оберемок сіна (+10)',
    buyTreat: 'Смаколик із руки (+2)',
    buySeedPacket: 'Пакетик насіння квітів (+3)',
    adoptSheepTitle: 'Придбати молоду овечку',
    adoptBtn: 'Купити',
    unlocksAtWool: (n) => `відкриється за ${n} вовни`,
    placeOnFarm: 'Поставити',
    buyAndPlace: 'Купити й поставити',
    owned: 'Відкрито',
    buyBtn: 'Купити',
    knitBtn: 'Зв’язати',
    knittingChestTitle: 'В’язальна скринька та Гардероб',
    knittingChestSub: 'В’яжіть затишне вбрання з власної настриженої вовни або відкривайте за монети, а потім одягайте овечок у їхній картці!',

    gardenBedsTitle: 'Садові клумби',
    gardenBedsSub: 'Висаджуйте насіння, поливайте його (або зачекайте на дощик) і збирайте квіти до свого Гербарію!',
    noGardenPlotsHint: 'Поставте Садову клумбу у вкладці Будівлі, щоб вирощувати квіти.',
    plantSeedBtn: 'Посадити',
    waterBtn: 'Полити',
    harvestBtn: 'Зібрати квітку',
    growingLabel: 'Росте',
    herbariumTitle: 'Колекція квітів (Гербарій)',
    herbariumSub: (found, total) => `Знайдено ${found} із ${total} рідкісних квітів. Натискайте на сяючі дикі квіти на лузі, щоб зібрати їх у колекцію!`,
    discoveredCount: (n) => `Зібрано: ${n}`,
    undiscoveredHintPrefix: 'Як знайти:',
    flowerDiscoveredToast: (name) => `🌸 Нова квітка в колекції: ${name}!`,
    melissaGiftToast: (cat, flower) => `🐾 ${cat} знайшла для вас рідкісну квітку: ${flower}!`,
    bellCalledToast: '🔔 Дзвенить пастуший дзвіночок — овечки біжать додому!',
    vetHealedToast: '✚ Ветеринарний будиночок підлікував та зігрів отару!',
    shootingStarToast: '🌠 Бажання на падаючу зірку здійснилося! (+8 монет)',

    woodFence: 'Дерев’яний паркан',
    woodGate: 'Дерев’яна хвіртка',
    whiteFence: 'Білий парканчик',
    whiteGate: 'Біла хвіртка',
    gardenPath: 'Піщана садова стежка',
    stonePath: 'Кам’яна бруківка',
    moveItems: 'Перемістити будівлі',
    removeItems: 'Прибрати',
    doneBuilding: 'Готово',
    buildHintPlace: 'Клацніть на лузі, щоб поставити. Натисніть Esc для завершення.',
    buildHintFence: 'Затисніть і протягніть між двома точками, щоб збудувати паркан або хвіртку.',
    buildHintPath: 'Затисніть ЛКМ і ведіть по траві, щоб прокласти плавну доріжку.',
    buildHintErase: 'Клацніть на будівлю, паркан чи стежку, щоб прибрати.',
    refillWater: 'Долити води',
    breakIce: 'Розбити лід і налити',
    addHay: 'Додати сіна',

    lambBornToast: (name) => `Народилося ягнятко: ${name}!`,
    twinsBornToast: (a, b) => `Народилися двійнята: ${a} та ${b}!`,
    pairFormedToast: (a, b) => `${a} та ${b} тепер пара ♥`,
    memoryToast: (name) => `${name} стала легкою хмаринкою…`,
    notEnoughCoins: 'Не вистачає монет — настрижіть та продайте трохи вовни!',
    storageFull: 'Сховище вовни повне! Продайте вовну або збудуйте Сховище.',

    settingsTitle: 'Налаштування',
    secLanguage: 'Мова',
    langLabel: 'Мова інтерфейсу',
    langSystem: 'Системна (Автоматично)',

    secWeatherTime: 'Погода і час',
    realWeatherTitle: 'Справжня погода в моїй місцевості',
    realWeatherSub: 'Поєднує реальну погоду з живою зміною хмар, дощу та веселкою після зливи.',
    cityPlaceholder: 'Місто (необов’язково)',
    applyBtn: 'Застосувати',
    weatherLabel: 'Погода',
    seasonLabel: 'Пора року',
    timeOfDayLabel: 'Час доби',
    auto: 'Живий цикл (Авто)',
    autoCalendar: 'Автоматично (календар)',
    followClock: 'За моїм годинником',
    alwaysDay: 'Завжди день',
    dusk: 'Сутінки',
    alwaysNight: 'Завжди ніч',
    w_sunny: 'Сонячно',
    w_cloudy: 'Хмарно',
    w_rain: 'Дощ',
    w_storm: 'Гроза',
    w_snow: 'Сніг',
    s_spring: 'Весна',
    s_summer: 'Літо',
    s_autumn: 'Осінь',
    s_winter: 'Зима',

    secDesktop: 'Робочий стіл',
    sheepAboveIconsTitle: 'Вівці над іконками столу',
    sheepAboveIconsSub: 'Овечок та кицю можна гладити й переносити мишкою.',
    roundButtonsTitle: 'Круглі кнопки на робочому столі',
    roundButtonsSub: 'Ферма, сад, магазин та інструменти.',
    autumnLeavesIconsTitle: 'Осіннє листя на іконках',
    autumnLeavesIconsSub: 'Листя осідає восени.',
    showNamesHoverTitle: 'Показувати імена при наведенні',
    showMoodBubblesTitle: 'Показувати бульбашки настрою',
    sonomaTip: 'Порада (macOS): Якщо вікна роз’їжджаються при кліку по траві, виберіть Системні параметри → Робочий стіл і Dock → Клацання шпалер для показу робочого столу → Лише в Stage Manager.',

    secHangingStars: 'Підвісні зірки',
    starsUnderBarTitle: 'Зірки під рядком меню',
    starsUnderBarSub: 'З магазину (вкладка Гардероб).',
    starsHangLabel: 'Розташування зірок',
    behindWindows: 'За вікнами',
    overWindows: 'Поверх вікон',
    starStyleLabel: 'Стиль зірок',
    starClassic: 'Класичні',
    starUkrainian: 'Українські',
    starColorLabel: 'Колір зірок',
    mixed: 'Змішані',

    secFolders: 'Теки робочого столу',
    farmFoldersTitle: 'Фермерські кольори тек',
    farmFoldersSub: 'Теки з власними значками не змінюються. Вимкніть, щоб повернути звичайні значки.',
    withSeason: 'За порою року',

    secFarmLife: 'Життя ферми',
    lifePaceLabel: 'Темп життя',
    lifePaceSub: 'Вік, вовна та вагітність ідуть за днями ферми. Потреби й трава — за реальним часом.',
    paceRelaxed: 'Спокійний (1 овечий рік = 48 год)',
    paceNormal: 'Звичайний (1 овечий рік = 12 год)',
    paceQuick: 'Швидкий (1 овечий рік = 4 год)',
    lambsBornTitle: 'Народження ягнят',
    popLimitTitle: 'Ліміт отари',
    canPassAwayTitle: 'Тварини можуть іти з життя',
    canPassAwaySub: 'Природний цикл життя отари від старості (улюблена головна пара овечок та киця живуть вічно!). Вимкніть, якщо не хочете, щоб старі овечки ставали хмаринками.',

    secSound: 'Звук',
    ambientSoundTitle: 'Звуки природи',
    ambientSoundSub: 'Дощ, вітер, пташки і тихе мекання.',
    toolSoundsTitle: 'Звуки інструментів та взаємодії',
    toolSoundsSub: 'Муркотіння киці, дзвіночок, ножиці, мітла та лопата.',

    secFarmReset: 'Ферма',
    startNewFarmTitle: 'Почати нову ферму',
    startNewFarmSub: 'Ваші овечки, клумби та паркани оновляться.',
    startOverBtn: 'Почати спочатку…',
    confirmResetText: 'Почати нову ферму? Поточні будівлі, клумби й паркани буде скинуто.',
    cancelBtn: 'Скасувати',

    items: ITEMS_UK,
    flowers: FLOWERS_UK,
    guideSections: [
      {
        title: '1. Перенесення мишкою, ласка та годування з руки',
        body: 'Клікніть на овечку чи висловуху кицю, щоб погладити їх — або затисніть ЛКМ і перетягніть у будь-яке місце (вони кумедно теліпатимуть лапками у повітрі!). Інструментом «Смаколик з руки» можна підманити овечок і нагодувати яблучком.',
      },
      {
        title: '2. Кучугури снігу, листя та калюжі',
        body: 'Сніг, купи осіннього листя та калюжі після дощу перегороджують шлях овечкам! Просто затисніть ЛКМ і водіть курсором по перешкоді, щоб розчистити прохід і знайти монетки, Підсніжники або Осінній шафран.',
      },
      {
        title: '3. Садівництво та Гербарій із 12 квітів',
        body: 'Садіть насіння на дерев’яних клумбах, поливайте (або чекайте на дощик) і збирайте рідкісні квіти на лузі за особливих умов: під час веселки після дощу, вночі під зорями або як подарунок від киці!',
      },
      {
        title: '4. Ветеринарний будиночок і В’язальна скринька',
        body: 'Збудуйте Ветеринарний будиночок для здоров’я отари, дзвоніть у Пастуший дзвіночок біля воріт і в’яжіть шарфики, берети, віночки й дощовички з власної вовни у вкладці Гардероб!',
      },
    ],
  },

  pl: {
    appName: 'WoollyDesk',
    home: 'Dom',
    tools: 'Narzędzia',
    farm: 'Farma',
    garden: 'Ogród',
    shop: 'Sklep',
    trade: 'Handel',
    build: 'Budowanie',
    guide: 'Poradnik farmera',
    settings: 'Ustawienia…',
    pause: 'Pauza',
    resume: 'Wznów',
    pausedBadge: 'Farma wstrzymana (0% CPU)',
    quit: 'Zakończ WoollyDesk',
    macPreviewToggle: 'Podgląd ekranu Mac',

    toolHand: 'Dłoń (Głaszcz i przenoś)',
    toolShears: 'Nożyce do wełny',
    toolScythe: 'Kosa do trawy',
    toolBroom: 'Miotła (Liście i kałuże)',
    toolShovel: 'Łopata do śniegu',
    toolTreat: 'Przysmak z dłoni (Jabłko)',

    tabFarm: 'Farma',
    tabGarden: 'Ogród',
    tabTrade: 'Handel',
    tabBuildings: 'Budynki',
    tabDecor: 'Dekoracje',
    tabLandscape: 'Buduj',
    tabHoliday: 'Garderoba',
    tabGuide: 'Poradnik',

    happy: 'Szczęśliwa',
    hungry: 'Głodna',
    thirsty: 'Spragniona',
    sleepy: 'Śpiąca',
    weak: 'Wymaga opieki',
    calmMood: 'Spokojna',
    ewe: 'owca',
    ram: 'baranek',
    adult: 'Dorosła',
    lamb: 'Jagnię',
    newborn: 'nowo narodzone',
    old: 'Starsza',
    mother: 'Mama',
    partner: 'Para',
    food: 'Jedzenie',
    water: 'Woda',
    energy: 'Energia',
    health: 'Zdrowie',
    wool: 'Wełna',
    happiness: 'Szczęście',
    pet: 'Pogłaszcz',
    shear: 'Strzyż',
    sweater: 'Sweterek',
    accessoryLabel: 'Strój',
    treat: 'Przysmak',
    nameBtn: 'Imię',
    saveName: 'Zapisz',
    catSubtitle: 'Czarna kotka Scottish Fold · Mruczy, goni motyle i znajduje rzadkie kwiaty',
    expectingLamb: (pct) => `🍼 Oczekuje jagniątka (${pct}%)`,
    soulmateBadge: (partner) => `💞 Bratnia dusza: ${partner}`,
    helpMishapBtn: 'Pomóż!',
    romanceBtn: 'Miłosny przysmak',
    mishapLabels: {
      stuck_bush: 'Utknęła w krzaczku! Kliknij lub wyciągnij myszką',
      stuck_mud: 'Utknęła w zaspie/kałuży! Oczyść lub przenieś',
      tangled_burrs: 'Zaplątane rzepy w wełnie! Kliknij, aby wyczesać',
      lost_scared: 'Zgubiła się daleko od stada! Zadzwoń dzwonkiem',
      sneezing_cold: 'Kicha na wietrze! Kliknij Weterynarza lub daj przysmak',
    },
    mishapSavedToast: (name) => `✨ Uratowałeś owieczkę ${name} z opresji! (+3 monety)`,
    lambGrewUpToast: (name) => `🐑 Małe ${name} wyrosło na puszystą dorosłą owcę!`,
    mishapStartedToast: (name, label) => `🐾 Oj! ${name}: ${label}`,
    bandageBadge: '🩹 Bandaż od weterynarza',
    eternalBadge: '♾️ Na zawsze',
    dropSwim: '🛁 Kąpiel w stawie!',
    dropCatWater: '😾 Woda?!',
    dropDrink: '💧 Napij się wody',
    dropEat: '🌾 Zjedz siano',
    dropVet: '✚ Badanie u weterynarza',
    dropCatHouse: '🐾 Do kociego domku',
    dropSheepHouse: '🏠 Odpocznij w domku',
    tradingPostCollectedToast: (coins, woolSold) =>
      woolSold > 0
        ? `🪙 Stragan: sprzedano ${woolSold} szt. wełny i odebrano utarg (+${coins} monet)!`
        : `🪙 Stragan: odebrano +${coins} monet od klientów!`,
    tradingPostOpenedToast: '🪙 Stragan: ostrzyż owce lub poczekaj na klientów, aby zarobić monety!',
    vetCheckupStartedToast: (name) => `✚ ${name} weszła do Domku weterynarza na badanie…`,
    vetCheckupDoneToast: (name) => `🩹 ${name} wyszła od weterynarza zdrowa i w uroczym bandażu!`,
    catWaterPanicToast: (name) => `😾💦 Miaau! ${name} nastroszyła futro i uciekła z wody!`,
    sheepSwimToast: (name) => `🛁 Plusk! ${name} radośnie pływa w stawie!`,
    inventoryTitle: 'Twój ekwipunek',
    inventoryEmpty: 'Schowane i niepostawione budynki są bezpiecznie przechowywane tutaj.',
    placeFromInv: (count) => `Postaw (${count})`,
    storeToInvBtn: 'Schowaj do ekwipunku',
    storedToInvToast: (name) => `„${name}” schowano do ekwipunku.`,
    wardrobePickerTitle: 'Dostępne ubranka',
    outfitTakeOff: 'Zdejmij ubranko',
    ageTagLamb: 'Dla jagniąt',
    ageTagAdult: 'Dla dorosłych',
    ageTagBoth: 'Dla wszystkich',
    cantPlaceOverlap: 'Wybierz wolne miejsce z dala od innych budynków, płotu lub wody.',
    sheepCareTitle: 'Paśnik i poidło owieczek',
    refillSheepFoodBtn: 'Dosyp siana owieczkom',
    refillSheepWaterBtn: 'Dolej wody owieczkom',
    refillCatFoodBtn: 'Dosyp karmy kotce',
    refillCatWaterBtn: 'Dolej wody kotce',
    buyCatFood: 'Karma dla kotki (+8)',
    equipOnSheepBtn: 'Załóż',

    p_playful: 'Rozbrykana',
    p_shy: 'Nieśmiała',
    p_curious: 'Ciekawska',
    p_calm: 'Spokojna',
    p_social: 'Towarzyska',
    p_independent: 'Niezależna',

    c_white: 'Biała',
    c_cream: 'Kremowa',
    c_grey: 'Szara',
    c_brown: 'Brązowa',
    c_black: 'Czarna',
    sw_red: 'Czerwony sweterek',
    sw_green: 'Leśny sweterek',
    sw_cream: 'Kremowy sweterek',
    sw_blue: 'Błękitny sweterek',
    sw_mustard: 'Musztardowy sweterek',
    sw_pink: 'Różowy sweterek',
    sw_none: 'Bez sweterka',
    accessories: {
      scarf_red: 'Dziergany szalik',
      beret_berry: 'Francuski berecik',
      bow_ribbon: 'Jedwabna kokardka',
      flower_crown: 'Wianek z kwiatów',
      raincoat_yellow: 'Żółty płaszczyk przeciwdeszczowy',
      winter_earmuffs: 'Puszyste nauszniki zimowe',
      heart_cape: 'Pelerynka z serduszkiem',
      bell_collar: 'Złoty dzwoneczek pasterski',
      baby_bib: 'Śliniaczek ze stokrotką',
      baby_bonnet: 'Dziergany czepek dziecięcy',
      propeller_cap: 'Czapeczka ze śmigiełkiem',
    },

    coins: 'Monety',
    lightWool: 'Jasna wełna',
    darkWool: 'Ciemna wełna',
    totalWoolEver: 'Cała zebrana wełna',
    nextUnlockGoal: 'Następne odblokowanie',
    allUnlocked: 'Wszystkie budynki wioski odblokowane!',
    haySupply: 'Zapas siana',
    herbalTreats: 'Jabłkowe przysmaki',
    flowerSeeds: 'Nasiona kwiatów',
    flockTitle: 'Twoje stado',
    catSectionTitle: 'Towarzyszka farmy',
    needsAttention: 'Potrzebują opieki',
    memoriesTitle: 'Wspomnienia',
    memoriesEmpty: 'Tutaj zostaną zapisane imiona starych przyjaciół, którzy zamienili się w miękkie chmurki.',
    sellLightWool: 'Sprzedaj jasną wełnę',
    sellDarkWool: 'Sprzedaj ciemną wełnę',
    sellAllWool: 'Sprzedaj całą wełnę',
    tradingPostBonus: 'Bonus Straganu aktywny (+35%)',
    buyHay: 'Wiązka siana (+10)',
    buyTreat: 'Przysmak z dłoni (+2)',
    buySeedPacket: 'Pakiet nasion kwiatów (+3)',
    adoptSheepTitle: 'Przygarnij młodą owieczkę',
    adoptBtn: 'Kup',
    unlocksAtWool: (n) => `odblokowanie: ${n} wełny`,
    placeOnFarm: 'Postaw',
    buyAndPlace: 'Kup i postaw',
    owned: 'Odblokowano',
    buyBtn: 'Kup',
    knitBtn: 'Wydziergaj',
    knittingChestTitle: 'Skrzynka Dziewiarska i Garderoba',
    knittingChestSub: 'Dziergaj ubranka z własnej ostrzyżonej wełny lub odblokuj za monety, a potem ubieraj owieczki w ich karcie!',

    gardenBedsTitle: 'Grządki kwiatowe',
    gardenBedsSub: 'Sadź nasiona, podlewaj je (lub poczekaj na deszcz) i zbieraj kwiaty do Zielnika!',
    noGardenPlotsHint: 'Postaw Grządkę kwiatową z zakładki Budynki, aby uprawiać kwiaty.',
    plantSeedBtn: 'Zasadź',
    waterBtn: 'Podlej',
    harvestBtn: 'Zbierz kwiat',
    growingLabel: 'Rośnie',
    herbariumTitle: 'Kolekcja Kwiatów (Zielnik)',
    herbariumSub: (found, total) => `Odkryto ${found} z ${total} rzadkich kwiatów. Klikaj błyszczące dzikie kwiaty na łące, aby dodać je do kolekcji!`,
    discoveredCount: (n) => `Zebrano: ${n}`,
    undiscoveredHintPrefix: 'Jak znaleźć:',
    flowerDiscoveredToast: (name) => `🌸 Nowy kwiat w kolekcji: ${name}!`,
    melissaGiftToast: (cat, flower) => `🐾 ${cat} znalazła dla Ciebie rzadki kwiat: ${flower}!`,
    bellCalledToast: '🔔 Dzwonek pasterski dzwoni — owieczki biegną do zagrody!',
    vetHealedToast: '✚ Domek weterynarza uleczył i ogrzał stado!',
    shootingStarToast: '🌠 Życzenie do spadającej gwiazdy spełnione! (+8 monet)',

    woodFence: 'Drewniany płot',
    woodGate: 'Drewniana furtka',
    whiteFence: 'Biały płotek',
    whiteGate: 'Biała furtka',
    gardenPath: 'Piaszczysta ścieżka',
    stonePath: 'Kamienny bruk',
    moveItems: 'Przesuń budynki',
    removeItems: 'Usuń',
    doneBuilding: 'Gotowe',
    buildHintPlace: 'Kliknij na łące, aby postawić. Naciśnij Esc, aby zakończyć.',
    buildHintFence: 'Kliknij i przeciągnij między dwoma punktami, aby zbudować płot lub furtkę.',
    buildHintPath: 'Przytrzymaj LPM i przeciągnij po trawie, aby ułożyć ścieżkę.',
    buildHintErase: 'Kliknij budynek, płot lub ścieżkę, aby usunąć.',
    refillWater: 'Dolej wody',
    breakIce: 'Skuj lód i nalej wody',
    addHay: 'Dodaj siana',

    lambBornToast: (name) => `Narodziło się jagniątko: ${name}!`,
    twinsBornToast: (a, b) => `Narodziły się bliźnięta: ${a} i ${b}!`,
    pairFormedToast: (a, b) => `${a} i ${b} są teraz parą ♥`,
    memoryToast: (name) => `${name} uniosła się jako miękka chmurka…`,
    notEnoughCoins: 'Za mało monet — ostrzyż owce i sprzedaj trochę wełny!',
    storageFull: 'Magazyn wełny pełny! Sprzedaj wełnę lub zbuduj Magazyn.',

    settingsTitle: 'Ustawienia',
    secLanguage: 'Język',
    langLabel: 'Język aplikacji',
    langSystem: 'Systemowy (Automatycznie)',

    secWeatherTime: 'Pogoda i czas',
    realWeatherTitle: 'Prawdziwa pogoda w mojej okolicy',
    realWeatherSub: 'Łączy lokalną pogodę z żywym cyklem chmur, deszczu i tęczą po ulewie.',
    cityPlaceholder: 'Miasto (opcjonalnie)',
    applyBtn: 'Zastosuj',
    weatherLabel: 'Pogoda',
    seasonLabel: 'Pora roku',
    timeOfDayLabel: 'Pora dnia',
    auto: 'Żywy cykl (Auto)',
    autoCalendar: 'Automatycznie (kalendarz)',
    followClock: 'Według mojego zegara',
    alwaysDay: 'Zawsze dzień',
    dusk: 'Zmierzch',
    alwaysNight: 'Zawsze noc',
    w_sunny: 'Słonecznie',
    w_cloudy: 'Pochmurno',
    w_rain: 'Deszcz',
    w_storm: 'Burza',
    w_snow: 'Śnieg',
    s_spring: 'Wiosna',
    s_summer: 'Lato',
    s_autumn: 'Jesień',
    s_winter: 'Zima',

    secDesktop: 'Pulpit',
    sheepAboveIconsTitle: 'Owce nad ikonami pulpitu',
    sheepAboveIconsSub: 'Owieczki i kotkę można głaskać oraz przenosić myszką.',
    roundButtonsTitle: 'Okrągłe przyciski na pulpicie',
    roundButtonsSub: 'Farma, ogród, sklep i narzędzia.',
    autumnLeavesIconsTitle: 'Jesienne liście na ikonach',
    autumnLeavesIconsSub: 'Liście opadają jesienią.',
    showNamesHoverTitle: 'Pokazuj imiona po najechaniu',
    showMoodBubblesTitle: 'Pokazuj dymki nastroju',
    sonomaTip: 'Wskazówka (macOS): Jeśli okna rozsuwają się po kliknięciu trawy, ustaw Ustawienia systemowe → Biurko i Dock → Kliknięcie w tapetę odkrywa biurko → Tylko w Stage Manager.',

    secHangingStars: 'Wiszące gwiazdki',
    starsUnderBarTitle: 'Gwiazdki pod paskiem menu',
    starsUnderBarSub: 'Ze sklepu (zakładka Garderoba).',
    starsHangLabel: 'Poziom gwiazdek',
    behindWindows: 'Za oknami',
    overWindows: 'Nad oknami',
    starStyleLabel: 'Styl gwiazdek',
    starClassic: 'Klasyczne',
    starUkrainian: 'Tradycyjne',
    starColorLabel: 'Kolor gwiazdek',
    mixed: 'Mieszane',

    secFolders: 'Foldery na pulpicie',
    farmFoldersTitle: 'Kolory farmy na folderach',
    farmFoldersSub: 'Foldery z własną ikoną nie zmieniają się. Wyłącz, aby przywrócić zwykłe ikony.',
    withSeason: 'Z porą roku',

    secFarmLife: 'Życie na farmie',
    lifePaceLabel: 'Tempo życia',
    lifePaceSub: 'Wiek, wełna i ciąża biegną według dni farmy. Potrzeby i trawa używają czasu rzeczywistego.',
    paceRelaxed: 'Spokojne (1 owczy rok = 48 godz.)',
    paceNormal: 'Normalne (1 owczy rok = 12 godz.)',
    paceQuick: 'Szybkie (1 owczy rok = 4 godz.)',
    lambsBornTitle: 'Narodziny jagniąt',
    popLimitTitle: 'Limit stada',
    canPassAwayTitle: 'Zwierzęta mogą odchodzić',
    canPassAwaySub: 'Naturalny cykl życia stada ze starości (główna para owieczek oraz kotka żyją wiecznie!). Wyłącz, jeśli stare owce mają zostać na zawsze.',

    secSound: 'Dźwięk',
    ambientSoundTitle: 'Dźwięki otoczenia',
    ambientSoundSub: 'Deszcz, wiatr, ptaszki i ciche beczenie.',
    toolSoundsTitle: 'Dźwięki narzędzi i interakcji',
    toolSoundsSub: 'Mruczenie kotki, dzwoneczek, nożyce, miotła i łopata.',

    secFarmReset: 'Farma',
    startNewFarmTitle: 'Zacznij nową farmę',
    startNewFarmSub: 'Twoje owce, grządki i płoty zostaną odświeżone.',
    startOverBtn: 'Zacznij od nowa…',
    confirmResetText: 'Rozpocząć nową farmę? Obecne budynki, grządki i płoty zostaną zresetowane.',
    cancelBtn: 'Anuluj',

    items: ITEMS_PL,
    flowers: FLOWERS_PL,
    guideSections: [
      {
        title: '1. Przenoszenie myszką, głaskanie i karmienie z dłoni',
        body: 'Kliknij owieczkę lub czarną kotkę Scottish Fold, aby je pogłaskać — albo przytrzymaj LPM i przeciągnij w dowolne miejsce (uroczo machają łapkami w powietrzu!). Wybierz Przysmak z dłoni, aby nakarmić owce jabłkiem.',
      },
      {
        title: '2. Zaspy śniegu, liście i kałuże',
        body: 'Śnieg, sterty jesiennych liści i kałuże po deszczu blokują przejście owieczkom! Przytrzymaj LPM i przesuwaj kursorem po przeszkodzie, aby oczyścić drogę i znaleźć monety, Przebiśniegi lub Jesienne krokusy.',
      },
      {
        title: '3. Ogrodnictwo i Zielnik 12 kwiatów',
        body: 'Sadź nasiona na drewnianych grządkach, podlewaj je (lub poczekaj na deszcz) i zbieraj rzadkie kwiaty pojawiające się na łące: podczas tęczy po deszczu, w gwieździstą noc albo jako prezent od kotki!',
      },
      {
        title: '4. Domek weterynarza i Skrzynka Dziewiarska',
        body: 'Zbuduj Domek weterynarza dla zdrowia stada, dzwoń w Dzwonek pasterski przy furtce i dziergaj szaliki, berety, wianki oraz płaszczyki z własnej wełny w zakładce Garderoba!',
      },
    ],
  },
};
