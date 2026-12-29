import { LanguageCode, ResolvedLanguage } from '../types/farm';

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

export interface TranslationDict {
  appName: string;
  // Round buttons & menu
  home: string;
  tools: string;
  farm: string;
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

  // Tabs
  tabFarm: string;
  tabTrade: string;
  tabBuildings: string;
  tabDecor: string;
  tabLandscape: string;
  tabHoliday: string;
  tabGuide: string;

  // Sheep card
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
  health: string;
  wool: string;
  happiness: string;
  pet: string;
  shear: string;
  sweater: string;
  treat: string;
  nameBtn: string;
  saveName: string;

  // Personalities
  p_playful: string;
  p_shy: string;
  p_curious: string;
  p_calm: string;
  p_social: string;
  p_independent: string;

  // Colors & sweaters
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

  // Economy & Farm overview
  coins: string;
  lightWool: string;
  darkWool: string;
  totalWoolEver: string;
  nextUnlockGoal: string;
  allUnlocked: string;
  haySupply: string;
  herbalTreats: string;
  flockTitle: string;
  needsAttention: string;
  memoriesTitle: string;
  memoriesEmpty: string;
  sellLightWool: string;
  sellDarkWool: string;
  sellAllWool: string;
  tradingPostBonus: string;
  buyHay: string;
  buyTreat: string;
  adoptSheepTitle: string;
  adoptBtn: string;
  unlocksAtWool: (n: number) => string;
  placeOnFarm: string;
  buyAndPlace: string;
  owned: string;
  buyBtn: string;

  // Landscape / Build mode
  woodFence: string;
  woodGate: string;
  whiteFence: string;
  whiteGate: string;
  gardenPath: string;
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

  // Settings (1:1 ui_settings.webp)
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

  // Items localized names & descriptions
  items: Record<string, { name: string; desc: string }>;
  guideSections: Array<{ title: string; body: string }>;
}

const ITEMS_EN: Record<string, { name: string; desc: string }> = {
  waterTrough: { name: 'Water Trough', desc: 'Fresh water for your flock. Rain refills it automatically.' },
  hayFeeder: { name: 'Hay Feeder', desc: 'Holds hay for hungry sheep, especially in winter.' },
  tradingPost: { name: 'Trading Post', desc: 'A little wool stall. Gives +35% more coins for your wool.' },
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
  hayFeeder: { name: 'Годівниця для сіна', desc: 'Зберігає сіно для голодних овечок, особливо взимку.' },
  tradingPost: { name: 'Торгова ятка', desc: 'Маленька крамничка вовни. Дає на 35% більше монет за вовну.' },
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
  hayFeeder: { name: 'Paśnik na siano', desc: 'Mieści siano dla głodnych owiec, szczególnie zimą.' },
  tradingPost: { name: 'Stragan z wełną', desc: 'Małe stoisko handlowe. Daje +35% więcej monet za wełnę.' },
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

const ITEMS_RU: Record<string, { name: string; desc: string }> = {
  waterTrough: { name: 'Поилка', desc: 'Свежая вода для овечек. Дождь наполняет её автоматически.' },
  hayFeeder: { name: 'Кормушка для сена', desc: 'Хранит сено для голодных овец, особенно зимой.' },
  tradingPost: { name: 'Торговая лавка', desc: 'Уютный прилавок шерсти. Даёт +35% монет при продаже шерсти.' },
  barn: { name: 'Амбар', desc: 'Укрытие для 4 овец в дождь, снег и ночью. Вмещает +30 сена.' },
  woolStorage: { name: 'Хранилище шерсти', desc: 'Место ещё для 40 единиц шерсти.' },
  gardenShed: { name: 'Садовый сарайчик', desc: 'Уютный голубой домик с цветочными горшками.' },
  lineHouse: { name: 'Маленький белый домик', desc: 'Небольшой белый дом с молодым деревцем рядом.' },
  pinkCottage: { name: 'Розовый коттедж', desc: 'Черепичная крыша и ромашки у двери.' },
  whiteHata: { name: 'Белая хата с маками', desc: 'Белёная хата под соломенной крышей с красными маками.' },
  lavenderCottage: { name: 'Лавандовый коттедж', desc: 'Сланцевая крыша, зелёные стены и лаванда у порога.' },
  whiteCottage: { name: 'Деревянная хижина', desc: 'Круглое окно, красная дверь, лыжи у стены и огоньки под крышей.' },
  paintedHata: { name: 'Расписная хата', desc: 'Соломенная крыша, народная роспись над дверью и подсолнухи.' },
  aFrameCabin: { name: 'Домик-шалаш', desc: 'Высокая треугольная крыша и тёплое светящееся окно.' },
  forestCottage: { name: 'Лесной коттедж', desc: 'Шалфейные стены, крутая тёмная крыша и ели по бокам.' },
  logCabin: { name: 'Коттедж с красной дверью', desc: 'Красная дверь, мансардное окно и фонари, светящиеся ночью.' },
  lantern: { name: 'Уличный фонарь', desc: 'Освещает дорожки тёплым светом в сумерках и ночью.' },
  decor_tree: { name: 'Луговое дерево', desc: 'Меняет листву весной, летом, осенью и зимой.' },
  decor_blossomTree: { name: 'Цветущая яблоня', desc: 'Цветёт розовым весной и приносит красные яблоки летом.' },
  decor_bush: { name: 'Цветные кустики', desc: 'Сказочные кусты со снежными шапками зимой.' },
  flower_0: { name: 'Полевой цветок', desc: 'Яркий цветок в траве.' },
  flower_2: { name: 'Белая ромашка', desc: 'Нежная луговая ромашка.' },
  holiday_christmasTree: { name: 'Праздничная ёлка', desc: 'Нарядная ёлка с подарками. Светится ночью.' },
  holiday_garlandWarm: { name: 'Тёплая гирлянда', desc: 'Золотистые лампочки на деревянных столбиках.' },
  holiday_garlandColor: { name: 'Цветная гирлянда', desc: 'Праздничные разноцветные огоньки, светящиеся ночью.' },
  holiday_stockingLine: { name: 'Вязаные носочки', desc: 'Уютные праздничные носочки на верёвочке.' },
  holiday_didukhPoppy: { name: 'Дидух с маками', desc: 'Традиционный пшеничный сноп с маками.' },
  holiday_didukhSunflower: { name: 'Дидух с подсолнухами', desc: 'Праздничный сноп с подсолнухами.' },
  holiday_zvizdaRed: { name: 'Красная звезда', desc: 'Рождественская звезда на шесте. Светится ночью.' },
  holiday_zvizdaGold: { name: 'Золотая звезда', desc: 'Золотая рождественская звезда на шесте. Светится ночью.' },
};

export const TRANSLATIONS: Record<ResolvedLanguage, TranslationDict> = {
  en: {
    appName: 'WoollyDesk',
    home: 'Home',
    tools: 'Tools',
    farm: 'Farm',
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

    toolHand: 'Hand',
    toolShears: 'Shears',
    toolScythe: 'Scythe',
    toolBroom: 'Broom',
    toolShovel: 'Snow Shovel',

    tabFarm: 'Farm',
    tabTrade: 'Trade',
    tabBuildings: 'Buildings',
    tabDecor: 'Decor',
    tabLandscape: 'Build',
    tabHoliday: 'Holiday',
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
    treat: 'Treat',
    nameBtn: 'Name',
    saveName: 'Save',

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
    sw_red: 'Red Sweater',
    sw_green: 'Fir Green Sweater',
    sw_cream: 'Cream Sweater',
    sw_blue: 'Blue Sweater',
    sw_mustard: 'Mustard Sweater',
    sw_pink: 'Pink Sweater',
    sw_none: 'No sweater',

    coins: 'Coins',
    lightWool: 'Light wool',
    darkWool: 'Dark wool',
    totalWoolEver: 'Total wool collected',
    nextUnlockGoal: 'Next shop unlock',
    allUnlocked: 'All village buildings unlocked!',
    haySupply: 'Hay stored',
    herbalTreats: 'Herbal treats',
    flockTitle: 'Your flock',
    needsAttention: 'Needs attention',
    memoriesTitle: 'Memories',
    memoriesEmpty: 'Old friends who turned into soft clouds will be remembered here.',
    sellLightWool: 'Sell light wool',
    sellDarkWool: 'Sell dark wool',
    sellAllWool: 'Sell all wool',
    tradingPostBonus: 'Trading Post bonus active (+35%)',
    buyHay: 'Bundle of Hay (+10)',
    buyTreat: 'Herbal Treat (+1)',
    adoptSheepTitle: 'Adopt a young sheep',
    adoptBtn: 'Adopt',
    unlocksAtWool: (n) => `unlocks at ${n} wool`,
    placeOnFarm: 'Place',
    buyAndPlace: 'Buy & place',
    owned: 'Unlocked',
    buyBtn: 'Buy',

    woodFence: 'Wooden Fence',
    woodGate: 'Wooden Gate',
    whiteFence: 'White Picket Fence',
    whiteGate: 'White Picket Gate',
    gardenPath: 'Garden Path',
    moveItems: 'Move Items',
    removeItems: 'Remove',
    doneBuilding: 'Done',
    buildHintPlace: 'Click on the meadow to place. Press Esc when done.',
    buildHintFence: 'Click and drag between two points to draw a fence or gate.',
    buildHintPath: 'Hold and drag across the grass to lay a sandy pebble path.',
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
    realWeatherSub: 'Uses approximate location (~10 km). Leave city empty to detect automatically.',
    cityPlaceholder: 'City (optional)',
    applyBtn: 'Apply',
    weatherLabel: 'Weather',
    seasonLabel: 'Season',
    timeOfDayLabel: 'Time of day',
    auto: 'Automatic',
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
    sheepAboveIconsSub: 'Sheep can be clicked.',
    roundButtonsTitle: 'Round buttons on the desktop',
    roundButtonsSub: 'Farm, shop and tools.',
    autumnLeavesIconsTitle: 'Autumn leaves on icons',
    autumnLeavesIconsSub: 'Leaves settle on desktop icons, roofs and the Dock.',
    showNamesHoverTitle: 'Show names on hover',
    showMoodBubblesTitle: 'Show mood bubbles',
    sonomaTip: 'Tip (macOS): If windows move aside when clicking grass, set System Settings → Desktop & Dock → Click wallpaper to reveal desktop → Only in Stage Manager.',

    secHangingStars: 'Hanging stars',
    starsUnderBarTitle: 'Stars under the menu bar',
    starsUnderBarSub: 'From the shop (Holiday).',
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
    canPassAwaySub: 'Old age or long neglect. When off, old sheep only rest more. Closing your Mac never harms the farm.',

    secSound: 'Sound',
    ambientSoundTitle: 'Ambient sound',
    ambientSoundSub: 'Rain, wind and soft bleats.',
    toolSoundsTitle: 'Tool sounds',
    toolSoundsSub: 'Sweeping and the snow shovel.',

    secFarmReset: 'Farm',
    startNewFarmTitle: 'Start a new farm',
    startNewFarmSub: 'Your sheep, names and fences are replaced.',
    startOverBtn: 'Start over…',
    confirmResetText: 'Start a fresh farm with Vitalii & Diana? Current buildings and fences will reset.',
    cancelBtn: 'Cancel',

    items: ITEMS_EN,
    guideSections: [
      {
        title: '1. Living on your wallpaper',
        body: 'Your farm lives quietly behind all open app windows. Clicks on empty grass pass straight through to your desktop files and folders. Click directly on a sheep, gate, cottage, or the two round edge buttons to interact.',
      },
      {
        title: '2. Caring for your flock',
        body: 'Sheep graze tall grass tufts on the meadow and drink from the pond or water troughs. In winter or busy flocks, mow grass with the Scythe or buy hay for Hay Feeders. Nothing bad ever happens while your computer is asleep or turned off.',
      },
      {
        title: '3. Wool, trading & building',
        body: 'When a sheep’s fleece grows medium or full, shear it and sell the wool on the Trade tab. Dark wool (grey, brown, black sheep) sells for more, and a Trading Post boosts all wool prices by 35%. Every fleece you ever collect unlocks new cottages!',
      },
      {
        title: '4. Seasons, broom & snow shovel',
        body: 'In autumn, leaves pile up; in winter, snow drifts appear. Pick the Broom or Snow Shovel from the Tools circle and drag across piles to tidy the pasture (you might even uncover hidden coins!).',
      },
    ],
  },

  uk: {
    appName: 'WoollyDesk',
    home: 'Дім',
    tools: 'Інструменти',
    farm: 'Ферма',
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

    toolHand: 'Рука',
    toolShears: 'Ножиці',
    toolScythe: 'Коса',
    toolBroom: 'Мітла',
    toolShovel: 'Снігова лопата',

    tabFarm: 'Ферма',
    tabTrade: 'Торгівля',
    tabBuildings: 'Будівлі',
    tabDecor: 'Декор',
    tabLandscape: 'Будувати',
    tabHoliday: 'Свята',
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
    treat: 'Смаколик',
    nameBtn: 'Ім’я',
    saveName: 'Зберегти',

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
    sw_blue: 'Синій светр',
    sw_mustard: 'Гірчичний светр',
    sw_pink: 'Рожевий светр',
    sw_none: 'Без светра',

    coins: 'Монети',
    lightWool: 'Світла вовна',
    darkWool: 'Темна вовна',
    totalWoolEver: 'Усього зібрано вовни',
    nextUnlockGoal: 'Наступне відкриття',
    allUnlocked: 'Усі будівлі містечка відкрито!',
    haySupply: 'Запас сіна',
    herbalTreats: 'Трав’яні смаколики',
    flockTitle: 'Ваша отара',
    needsAttention: 'Потребують уваги',
    memoriesTitle: 'Спогади',
    memoriesEmpty: 'Тут зберігатимуться імена старих друзів, які стали легкими хмаринками.',
    sellLightWool: 'Продати світлу вовну',
    sellDarkWool: 'Продати темну вовну',
    sellAllWool: 'Продати всю вовну',
    tradingPostBonus: 'Бонус Торгової ятки активний (+35%)',
    buyHay: 'Оберемок сіна (+10)',
    buyTreat: 'Трав’яний смаколик (+1)',
    adoptSheepTitle: 'Придбати молоду овечку',
    adoptBtn: 'Купити',
    unlocksAtWool: (n) => `відкриється за ${n} вовни`,
    placeOnFarm: 'Поставити',
    buyAndPlace: 'Купити й поставити',
    owned: 'Відкрито',
    buyBtn: 'Купити',

    woodFence: 'Дерев’яний паркан',
    woodGate: 'Дерев’яна хвіртка',
    whiteFence: 'Білий парканчик',
    whiteGate: 'Біла хвіртка',
    gardenPath: 'Садова стежка',
    moveItems: 'Перемістити',
    removeItems: 'Прибрати',
    doneBuilding: 'Готово',
    buildHintPlace: 'Клацніть на лузі, щоб поставити. Натисніть Esc для завершення.',
    buildHintFence: 'Затисніть і протягніть між двома точками, щоб збудувати паркан або хвіртку.',
    buildHintPath: 'Затисніть і ведіть по траві, щоб прокласти піщану стежку.',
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
    realWeatherSub: 'Використовує приблизне розташування (~10 км). Залиште місто порожнім для автовизначення.',
    cityPlaceholder: 'Місто (необов’язково)',
    applyBtn: 'Застосувати',
    weatherLabel: 'Погода',
    seasonLabel: 'Пора року',
    timeOfDayLabel: 'Час доби',
    auto: 'Автоматично',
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
    sheepAboveIconsSub: 'На овечок можна натискати.',
    roundButtonsTitle: 'Круглі кнопки на робочому столі',
    roundButtonsSub: 'Ферма, магазин та інструменти.',
    autumnLeavesIconsTitle: 'Осіннє листя на іконках',
    autumnLeavesIconsSub: 'Листя осідає на значках робочого столу, дахах і Dock.',
    showNamesHoverTitle: 'Показувати імена при наведенні',
    showMoodBubblesTitle: 'Показувати бульбашки настрою',
    sonomaTip: 'Порада (macOS): Якщо вікна роз’їжджаються при кліку по траві, виберіть Системні параметри → Робочий стіл і Dock → Клацання шпалер для показу робочого столу → Лише в Stage Manager.',

    secHangingStars: 'Підвісні зірки',
    starsUnderBarTitle: 'Зірки під рядком меню',
    starsUnderBarSub: 'З магазину (вкладка Свята).',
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
    canPassAwaySub: 'Від старості чи довгого недогляду. Коли вимкнено, старі вівці просто більше відпочивають. Закритий Mac ніколи не шкодить фермі.',

    secSound: 'Звук',
    ambientSoundTitle: 'Звуки природи',
    ambientSoundSub: 'Дощ, вітер і тихе мекання.',
    toolSoundsTitle: 'Звуки інструментів',
    toolSoundsSub: 'Шурхіт мітли та снігової лопати.',

    secFarmReset: 'Ферма',
    startNewFarmTitle: 'Почати нову ферму',
    startNewFarmSub: 'Ваші овечки, імена та паркани оновляться.',
    startOverBtn: 'Почати спочатку…',
    confirmResetText: 'Почати нову ферму з овечками Vitalii та Diana? Поточні будівлі й паркани буде скинуто.',
    cancelBtn: 'Скасувати',

    items: ITEMS_UK,
    guideSections: [
      {
        title: '1. Ферма на ваших шпалерах',
        body: 'Ферма живе тихо позаду всіх відкритих вікон. Клацання по пустій траві проходять прямо до файлів і тек Finder. Натискайте безпосередньо на овечок, хвіртки, будиночки або дві круглі кнопки біля краю екрана.',
      },
      {
        title: '2. Турбота про отару',
        body: 'Овечки скубуть високу траву на лузі та п’ють воду з озера чи напувалок. Взимку косіть траву Косою або купуйте сіно для годівниць. Поки MacBook спить або вимкнений, з овечками ніколи не станеться нічого поганого.',
      },
      {
        title: '3. Вовна, торгівля та будівництво',
        body: 'Коли руно відросте, пострижіть овечку й продайте вовну у вкладці Торгівля. Темна вовна дорожча, а Торгова ятка підвищує ціну на 35%. Уся зібрана за час гри вовна відкриває нові казкові будиночки!',
      },
      {
        title: '4. Пори року, мітла та лопата',
        body: 'Восени збираються купи листя, а взимку — кучугури снігу. Візьміть Мітлу або Снігову лопату в колі Інструменти й проведіть по купах, щоб розчистити пасовище (і знайти сховані монетки!).',
      },
    ],
  },

  pl: {
    appName: 'WoollyDesk',
    home: 'Dom',
    tools: 'Narzędzia',
    farm: 'Farma',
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

    toolHand: 'Dłoń',
    toolShears: 'Nożyce',
    toolScythe: 'Kosa',
    toolBroom: 'Miotła',
    toolShovel: 'Łopata do śniegu',

    tabFarm: 'Farma',
    tabTrade: 'Handel',
    tabBuildings: 'Budynki',
    tabDecor: 'Dekoracje',
    tabLandscape: 'Buduj',
    tabHoliday: 'Święta',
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
    treat: 'Przysmak',
    nameBtn: 'Imię',
    saveName: 'Zapisz',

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
    sw_blue: 'Niebieski sweterek',
    sw_mustard: 'Musztardowy sweterek',
    sw_pink: 'Różowy sweterek',
    sw_none: 'Bez sweterka',

    coins: 'Monety',
    lightWool: 'Jasna wełna',
    darkWool: 'Ciemna wełna',
    totalWoolEver: 'Cała zebrana wełna',
    nextUnlockGoal: 'Następne odblokowanie',
    allUnlocked: 'Wszystkie budynki wioski odblokowane!',
    haySupply: 'Zapas siana',
    herbalTreats: 'Ziołowe przysmaki',
    flockTitle: 'Twoje stado',
    needsAttention: 'Potrzebują opieki',
    memoriesTitle: 'Wspomnienia',
    memoriesEmpty: 'Tutaj zostaną zapisane imiona starych przyjaciół, którzy zamienili się w miękkie chmurki.',
    sellLightWool: 'Sprzedaj jasną wełnę',
    sellDarkWool: 'Sprzedaj ciemną wełnę',
    sellAllWool: 'Sprzedaj całą wełnę',
    tradingPostBonus: 'Bonus Straganu aktywny (+35%)',
    buyHay: 'Wiązka siana (+10)',
    buyTreat: 'Ziołowy przysmak (+1)',
    adoptSheepTitle: 'Przygarnij młodą owieczkę',
    adoptBtn: 'Kup',
    unlocksAtWool: (n) => `odblokowanie: ${n} wełny`,
    placeOnFarm: 'Postaw',
    buyAndPlace: 'Kup i postaw',
    owned: 'Odblokowano',
    buyBtn: 'Kup',

    woodFence: 'Drewniany płot',
    woodGate: 'Drewniana furtka',
    whiteFence: 'Biały płotek',
    whiteGate: 'Biała furtka',
    gardenPath: 'Ścieżka ogrodowa',
    moveItems: 'Przesuń',
    removeItems: 'Usuń',
    doneBuilding: 'Gotowe',
    buildHintPlace: 'Kliknij na łące, aby postawić. Naciśnij Esc, aby zakończyć.',
    buildHintFence: 'Kliknij i przeciągnij między dwoma punktami, aby zbudować płot lub furtkę.',
    buildHintPath: 'Przytrzymaj i przeciągnij po trawie, aby ułożyć piaszczystą ścieżkę.',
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
    realWeatherSub: 'Używa przybliżonej lokalizacji (~10 km). Zostaw miasto puste, aby wykryć automatycznie.',
    cityPlaceholder: 'Miasto (opcjonalnie)',
    applyBtn: 'Zastosuj',
    weatherLabel: 'Pogoda',
    seasonLabel: 'Pora roku',
    timeOfDayLabel: 'Pora dnia',
    auto: 'Automatycznie',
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
    sheepAboveIconsSub: 'Można klikać owieczki.',
    roundButtonsTitle: 'Okrągłe przyciski na pulpicie',
    roundButtonsSub: 'Farma, sklep i narzędzia.',
    autumnLeavesIconsTitle: 'Jesienne liście na ikonach',
    autumnLeavesIconsSub: 'Liście opadają na ikony pulpitu, dachy i Dock.',
    showNamesHoverTitle: 'Pokazuj imiona po najechaniu',
    showMoodBubblesTitle: 'Pokazuj dymki nastroju',
    sonomaTip: 'Wskazówka (macOS): Jeśli okna rozsuwają się po kliknięciu trawy, ustaw Ustawienia systemowe → Biurko i Dock → Kliknięcie w tapetę odkrywa biurko → Tylko w Stage Manager.',

    secHangingStars: 'Wiszące gwiazdki',
    starsUnderBarTitle: 'Gwiazdki pod paskiem menu',
    starsUnderBarSub: 'Ze sklepu (zakładka Święta).',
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
    canPassAwaySub: 'Ze starości lub długiego zaniedbania. Gdy wyłączone, stare owce po prostu więcej odpoczywają. Zamknięcie Maca nigdy nie szkodzi farmie.',

    secSound: 'Dźwięk',
    ambientSoundTitle: 'Dźwięki otoczenia',
    ambientSoundSub: 'Deszcz, wiatr i ciche beczenie.',
    toolSoundsTitle: 'Dźwięki narzędzi',
    toolSoundsSub: 'Zamiatanie i łopata do śniegu.',

    secFarmReset: 'Farma',
    startNewFarmTitle: 'Zacznij nową farmę',
    startNewFarmSub: 'Twoje owce, imiona i płoty zostaną zastąpione.',
    startOverBtn: 'Zacznij od nowa…',
    confirmResetText: 'Rozpocząć nową farmę z owieczkami Vitalii i Diana? Obecne budynki i płoty zostaną zresetowane.',
    cancelBtn: 'Anuluj',

    items: ITEMS_PL,
    guideSections: [
      {
        title: '1. Życie na Twojej tapecie',
        body: 'Farma żyje spokojnie pod wszystkimi otwartymi oknami. Kliknięcia w pustą trawę przechodzą prosto do plików i folderów na pulpicie. Kliknij bezpośrednio owieczkę, furtkę, domek lub dwa okrągłe przyciski przy krawędzi ekranu.',
      },
      {
        title: '2. Opieka nad stadem',
        body: 'Owce skubią wysoką trawę na łące i piją wodę ze stawu lub poideł. Zimą koś trawę Kosą albo kupuj siano do paśników. Gdy Twój MacBook jest uśpiony lub wyłączony, owieczkom nigdy nie stanie się nic złego.',
      },
      {
        title: '3. Wełna, handel i budowanie',
        body: 'Gdy runo odrośnie, ostrzyż owcę i sprzedaj wełnę w zakładce Handel. Ciemna wełna jest cenniejsza, a Stragan zwiększa ceny o 35%. Każda zebrana wełna przybliża Cię do odblokowania nowych domków!',
      },
      {
        title: '4. Pory roku, miotła i łopata',
        body: 'Jesienią gromadzą się sterty liści, a zimą zaspy śnieżne. Wybierz Miotłę lub Łopatę z koła Narzędzia i przeciągnij po zaspach, aby posprzątać łąkę (możesz nawet znaleźć ukryte monety!).',
      },
    ],
  },

  ru: {
    appName: 'WoollyDesk',
    home: 'Дом',
    tools: 'Инструменты',
    farm: 'Ферма',
    shop: 'Магазин',
    trade: 'Торговля',
    build: 'Строить',
    guide: 'Справочник фермера',
    settings: 'Настройки…',
    pause: 'Пауза',
    resume: 'Продолжить',
    pausedBadge: 'Ферма на паузе (0% CPU)',
    quit: 'Выйти из WoollyDesk',
    macPreviewToggle: 'Макет экрана Mac',

    toolHand: 'Рука',
    toolShears: 'Ножницы',
    toolScythe: 'Коса',
    toolBroom: 'Метла',
    toolShovel: 'Снежная лопата',

    tabFarm: 'Ферма',
    tabTrade: 'Торговля',
    tabBuildings: 'Домики',
    tabDecor: 'Декор',
    tabLandscape: 'Стройка',
    tabHoliday: 'Праздники',
    tabGuide: 'Гайд',

    happy: 'Счастлива',
    hungry: 'Голодна',
    thirsty: 'Хочет пить',
    sleepy: 'Сонная',
    weak: 'Нужна забота',
    calmMood: 'Спокойна',
    ewe: 'овечка',
    ram: 'барашек',
    adult: 'Взрослая',
    lamb: 'Ягнёнок',
    newborn: 'новорождённый',
    old: 'Пожилая',
    mother: 'Мама',
    partner: 'Пара',
    food: 'Еда',
    water: 'Вода',
    energy: 'Энергия',
    health: 'Здоровье',
    wool: 'Шерсть',
    happiness: 'Счастье',
    pet: 'Погладить',
    shear: 'Стричь',
    sweater: 'Свитер',
    treat: 'Лакомство',
    nameBtn: 'Имя',
    saveName: 'Сохранить',

    p_playful: 'Игривая',
    p_shy: 'Застенчивая',
    p_curious: 'Любопытная',
    p_calm: 'Спокойная',
    p_social: 'Общительная',
    p_independent: 'Независимая',

    c_white: 'Белая',
    c_cream: 'Кремовая',
    c_grey: 'Серая',
    c_brown: 'Коричневая',
    c_black: 'Чёрная',
    sw_red: 'Красный свитер',
    sw_green: 'Хвойный свитер',
    sw_cream: 'Кремовый свитер',
    sw_blue: 'Синий свитер',
    sw_mustard: 'Горчичный свитер',
    sw_pink: 'Розовый свитер',
    sw_none: 'Без свитера',

    coins: 'Монеты',
    lightWool: 'Светлая шерсть',
    darkWool: 'Тёмная шерсть',
    totalWoolEver: 'Всего собрано шерсти',
    nextUnlockGoal: 'Следующее открытие',
    allUnlocked: 'Все постройки деревни открыты!',
    haySupply: 'Запас сена',
    herbalTreats: 'Травяные лакомства',
    flockTitle: 'Ваша отара',
    needsAttention: 'Нуждаются во внимании',
    memoriesTitle: 'Воспоминания',
    memoriesEmpty: 'Здесь будут бережно храниться имена старых друзей, ставших облачками.',
    sellLightWool: 'Продать светлую шерсть',
    sellDarkWool: 'Продать тёмную шерсть',
    sellAllWool: 'Продать всю шерсть',
    tradingPostBonus: 'Бонус Торговой лавки активен (+35%)',
    buyHay: 'Охапка сена (+10)',
    buyTreat: 'Травяное лакомство (+1)',
    adoptSheepTitle: 'Купить молодую овечку',
    adoptBtn: 'Купить',
    unlocksAtWool: (n) => `откроется за ${n} шерсти`,
    placeOnFarm: 'Поставить',
    buyAndPlace: 'Купить и поставить',
    owned: 'Открыто',
    buyBtn: 'Купить',

    woodFence: 'Деревянный забор',
    woodGate: 'Деревянная калитка',
    whiteFence: 'Белый штакетник',
    whiteGate: 'Белая калитка',
    gardenPath: 'Садовая дорожка',
    moveItems: 'Переместить',
    removeItems: 'Удалить',
    doneBuilding: 'Готово',
    buildHintPlace: 'Кликните на лугу, чтобы поставить. Нажмите Esc для выхода.',
    buildHintFence: 'Зажмите и протяните между двумя точками, чтобы построить забор или калитку.',
    buildHintPath: 'Зажмите и ведите по траве, чтобы нарисовать песчаную дорожку.',
    buildHintErase: 'Кликните по постройке, забору или дорожке, чтобы убрать.',
    refillWater: 'Налить воды',
    breakIce: 'Разбить лёд и налить',
    addHay: 'Добавить сена',

    lambBornToast: (name) => `Родился ягнёнок: ${name}!`,
    twinsBornToast: (a, b) => `Родились двойняшки: ${a} и ${b}!`,
    pairFormedToast: (a, b) => `${a} и ${b} теперь пара ♥`,
    memoryToast: (name) => `${name} превратилась в мягкое облачко…`,
    notEnoughCoins: 'Не хватает монет — постригите овечек и продайте шерсть!',
    storageFull: 'Хранилище шерсти заполнено! Продайте шерсть или постройте Хранилище.',

    settingsTitle: 'Настройки',
    secLanguage: 'Язык',
    langLabel: 'Язык приложения',
    langSystem: 'Системный (Автоматически)',

    secWeatherTime: 'Погода и время',
    realWeatherTitle: 'Реальная погода для моего региона',
    realWeatherSub: 'Использует приблизительную локацию (~10 км). Оставьте город пустым для автоопределения.',
    cityPlaceholder: 'Город (необязательно)',
    applyBtn: 'Применить',
    weatherLabel: 'Погода',
    seasonLabel: 'Время года',
    timeOfDayLabel: 'Время суток',
    auto: 'Автоматически',
    autoCalendar: 'Автоматически (календарь)',
    followClock: 'По моим часам',
    alwaysDay: 'Всегда день',
    dusk: 'Сумерки',
    alwaysNight: 'Всегда ночь',
    w_sunny: 'Солнечно',
    w_cloudy: 'Облачно',
    w_rain: 'Дождь',
    w_storm: 'Гроза',
    w_snow: 'Снег',
    s_spring: 'Весна',
    s_summer: 'Лето',
    s_autumn: 'Осень',
    s_winter: 'Зима',

    secDesktop: 'Рабочий стол',
    sheepAboveIconsTitle: 'Овечки поверх иконок рабочего стола',
    sheepAboveIconsSub: 'На овечек можно нажимать.',
    roundButtonsTitle: 'Круглые кнопки на рабочем столе',
    roundButtonsSub: 'Ферма, магазин и инструменты.',
    autumnLeavesIconsTitle: 'Осенние листья на иконках',
    autumnLeavesIconsSub: 'Листья ложатся на значки рабочего стола, крыши и Dock.',
    showNamesHoverTitle: 'Показывать имена при наведении',
    showMoodBubblesTitle: 'Показывать облачка настроения',
    sonomaTip: 'Совет (macOS): Если окна разъезжаются при клике по траве, выберите Системные настройки → Рабочий стол и Dock → Нажатие на обои для показа рабочего стола → Только в Stage Manager.',

    secHangingStars: 'Подвесные звёзды',
    starsUnderBarTitle: 'Звёзды под строкой меню',
    starsUnderBarSub: 'Из магазина (вкладка Праздники).',
    starsHangLabel: 'Расположение звёзд',
    behindWindows: 'Позади окон',
    overWindows: 'Поверх окон',
    starStyleLabel: 'Стиль звёзд',
    starClassic: 'Классические',
    starUkrainian: 'Украинские',
    starColorLabel: 'Цвет звёзд',
    mixed: 'Смешанные',

    secFolders: 'Папки рабочего стола',
    farmFoldersTitle: 'Фермерские цвета папок',
    farmFoldersSub: 'Папки со своей иконкой не меняются. Выключите, чтобы вернуть обычные значки.',
    withSeason: 'По времени года',

    secFarmLife: 'Жизнь фермы',
    lifePaceLabel: 'Темп жизни',
    lifePaceSub: 'Возраст, шерсть и беременность идут по дням фермы. Потребности и трава — в реальном времени.',
    paceRelaxed: 'Спокойный (1 овечий год = 48 ч)',
    paceNormal: 'Обычный (1 овечий год = 12 ч)',
    paceQuick: 'Быстрый (1 овечий год = 4 ч)',
    lambsBornTitle: 'Рождение ягнят',
    popLimitTitle: 'Лимит отары',
    canPassAwayTitle: 'Животные могут уходить от старости',
    canPassAwaySub: 'От старости или долгого отсутствия ухода. Когда выключено, старые овечки просто больше отдыхают. Спящий Mac никогда не вредит ферме.',

    secSound: 'Звук',
    ambientSoundTitle: 'Фоновые звуки природы',
    ambientSoundSub: 'Дождь, ветер и тихое блеяние.',
    toolSoundsTitle: 'Звуки инструментов',
    toolSoundsSub: 'Шуршание метлы и снежной лопаты.',

    secFarmReset: 'Ферма',
    startNewFarmTitle: 'Начать новую ферму',
    startNewFarmSub: 'Ваши овечки, имена и заборы будут созданы заново.',
    startOverBtn: 'Начать заново…',
    confirmResetText: 'Начать новую ферму с овечками Vitalii и Diana? Текущие постройки и заборы будут сброшены.',
    cancelBtn: 'Отмена',

    items: ITEMS_RU,
    guideSections: [
      {
        title: '1. Ферма прямо на ваших обоях',
        body: 'Ферма живёт позади всех открытых окон. Клики по пустой траве проходят насквозь к вашим файлам и папкам. Нажимайте прямо на овечек, калитки, домики или две круглые кнопки у края экрана.',
      },
      {
        title: '2. Забота об отаре',
        body: 'Овечки щиплют высокую траву на лугу и пьют воду из пруда или поилок. Зимой косите траву Косой или покупайте сено для кормушек. Пока ноутбук закрыт или спит, с овечками никогда ничего плохого не случится.',
      },
      {
        title: '3. Шерсть, торговля и строительство',
        body: 'Когда шерсть отрастёт, постригите овечку и продайте шерсть во вкладке Торговля. Тёмная шерсть стоит дороже, а Торговая лавка повышает цену на 35%. Вся собранная шерсть открывает новые сказочные домики!',
      },
      {
        title: '4. Времена года, метла и лопата',
        body: 'Осенью скапливаются кучи листьев, а зимой — сугробы снега. Выберите Метлу или Снежную лопату в кружке Инструменты и проведите по кучам, чтобы расчистить луг (и найти спрятанные монетки!).',
      },
    ],
  },
};
