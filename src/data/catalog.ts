import {
  CollectibleFlowerId,
  PlacedCategory,
  SheepAccessory,
  SheepColor,
  SweaterColor,
} from '../types/farm';

export interface ShopCatalogItem {
  id: string;
  category: PlacedCategory;
  /** Asset key for preview & canvas rendering */
  spriteKey: string;
  /** Width as fraction of screen width on desktop */
  widthRatio: number;
  priceCoins: number;
  unlockWool: number;
  glowsAtNight?: boolean;
  /** Functional bonuses */
  shelterCapacity?: number;
  hayCapacityBonus?: number;
  woolStorageBonus?: number;
  tradeBonusMultiplier?: number;
  vetHealingRadius?: number;
}

export function getObjectFootprint(itemId: string): { rx: number; ry: number } {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  const w = item?.widthRatio ?? 0.06;
  if (itemId === 'lantern' || itemId === 'farmBell') {
    return { rx: 0.024, ry: 0.02 };
  }
  if (itemId === 'catFoodBowl' || itemId === 'catWaterBowl') {
    return { rx: 0.021, ry: 0.016 };
  }
  if (itemId === 'flower_0' || itemId === 'flower_2') {
    return { rx: 0.018, ry: 0.015 };
  }
  if (itemId === 'waterTrough' || itemId === 'hayFeeder') {
    return { rx: 0.032, ry: 0.024 };
  }
  if (itemId === 'gardenPlot') {
    return { rx: 0.048, ry: 0.028 };
  }
  if (itemId === 'decor_bush' || itemId === 'decor_tree' || itemId === 'decor_blossomTree') {
    return { rx: w * 0.52, ry: 0.028 };
  }
  return { rx: Math.max(0.038, w * 0.58), ry: 0.042 };
}

export function isCatHouseItem(itemId: string): boolean {
  return itemId === 'catHouseCozy' || itemId === 'catTreeTower';
}

export function isSheepHouseItem(itemId: string): boolean {
  return (
    itemId === 'sheepHouseStraw' ||
    itemId === 'sheepHouseAlpine' ||
    itemId === 'barn' ||
    itemId === 'gardenShed' ||
    itemId === 'lineHouse' ||
    itemId === 'pinkCottage' ||
    itemId === 'whiteHata' ||
    itemId === 'lavenderCottage' ||
    itemId === 'whiteCottage' ||
    itemId === 'paintedHata' ||
    itemId === 'aFrameCabin' ||
    itemId === 'forestCottage' ||
    itemId === 'logCabin'
  );
}

export const SHOP_ITEMS: ShopCatalogItem[] = [
  // Essential Farm Utility & Core Buildings
  {
    id: 'waterTrough',
    category: 'utility',
    spriteKey: 'custom:waterTrough',
    widthRatio: 0.048,
    priceCoins: 18,
    unlockWool: 0,
  },
  {
    id: 'hayFeeder',
    category: 'utility',
    spriteKey: 'custom:hayFeeder',
    widthRatio: 0.048,
    priceCoins: 22,
    unlockWool: 0,
  },
  {
    id: 'catFoodBowl',
    category: 'utility',
    spriteKey: 'custom:catFoodBowl',
    widthRatio: 0.036,
    priceCoins: 14,
    unlockWool: 0,
  },
  {
    id: 'catWaterBowl',
    category: 'utility',
    spriteKey: 'custom:catWaterBowl',
    widthRatio: 0.036,
    priceCoins: 14,
    unlockWool: 0,
  },
  {
    id: 'farmBell',
    category: 'utility',
    spriteKey: 'custom:farmBell',
    widthRatio: 0.032,
    priceCoins: 20,
    unlockWool: 0,
  },
  {
    id: 'gardenPlot',
    category: 'utility',
    spriteKey: 'custom:gardenPlot',
    widthRatio: 0.072,
    priceCoins: 26,
    unlockWool: 0,
  },
  {
    id: 'catHouseCozy',
    category: 'building',
    spriteKey: 'custom:catHouseCozy',
    widthRatio: 0.056,
    priceCoins: 32,
    unlockWool: 0,
    glowsAtNight: true,
  },
  {
    id: 'catTreeTower',
    category: 'building',
    spriteKey: 'custom:catTreeTower',
    widthRatio: 0.054,
    priceCoins: 48,
    unlockWool: 4,
    glowsAtNight: true,
  },
  {
    id: 'sheepHouseStraw',
    category: 'building',
    spriteKey: 'custom:sheepHouseStraw',
    widthRatio: 0.078,
    priceCoins: 42,
    unlockWool: 0,
    glowsAtNight: true,
    shelterCapacity: 2,
  },
  {
    id: 'sheepHouseAlpine',
    category: 'building',
    spriteKey: 'custom:sheepHouseAlpine',
    widthRatio: 0.084,
    priceCoins: 68,
    unlockWool: 6,
    glowsAtNight: true,
    shelterCapacity: 3,
  },
  {
    id: 'vetClinic',
    category: 'building',
    spriteKey: 'custom:vetClinic',
    widthRatio: 0.082,
    priceCoins: 65,
    unlockWool: 5,
    glowsAtNight: true,
    vetHealingRadius: 0.25,
  },
  {
    id: 'tradingPost',
    category: 'building',
    spriteKey: 'house_tradingPost_summer.webp',
    widthRatio: 0.068,
    priceCoins: 45,
    unlockWool: 8,
    glowsAtNight: true,
    tradeBonusMultiplier: 1.35,
  },
  {
    id: 'barn',
    category: 'building',
    spriteKey: 'house_barn_summer.webp',
    widthRatio: 0.088,
    priceCoins: 110,
    unlockWool: 15,
    glowsAtNight: true,
    shelterCapacity: 4,
    hayCapacityBonus: 30,
  },
  {
    id: 'woolStorage',
    category: 'building',
    spriteKey: 'house_woolStorage_summer.webp',
    widthRatio: 0.062,
    priceCoins: 60,
    unlockWool: 20,
    glowsAtNight: true,
    woolStorageBonus: 40,
  },

  // Village Cottages
  {
    id: 'gardenShed',
    category: 'building',
    spriteKey: 'house_gardenShed_summer.webp',
    widthRatio: 0.056,
    priceCoins: 90,
    unlockWool: 35,
    glowsAtNight: true,
  },
  {
    id: 'lineHouse',
    category: 'building',
    spriteKey: 'house_lineHouse_summer.webp',
    widthRatio: 0.074,
    priceCoins: 100,
    unlockWool: 40,
    glowsAtNight: true,
  },
  {
    id: 'pinkCottage',
    category: 'building',
    spriteKey: 'house_pinkCottage_summer.webp',
    widthRatio: 0.078,
    priceCoins: 120,
    unlockWool: 45,
    glowsAtNight: true,
  },
  {
    id: 'whiteHata',
    category: 'building',
    spriteKey: 'house_whiteHata_summer.webp',
    widthRatio: 0.08,
    priceCoins: 115,
    unlockWool: 45,
    glowsAtNight: true,
  },
  {
    id: 'lavenderCottage',
    category: 'building',
    spriteKey: 'house_lavenderCottage_summer.webp',
    widthRatio: 0.074,
    priceCoins: 120,
    unlockWool: 50,
    glowsAtNight: true,
  },
  {
    id: 'whiteCottage',
    category: 'building',
    spriteKey: 'house_whiteCottage_summer.webp',
    widthRatio: 0.074,
    priceCoins: 130,
    unlockWool: 55,
    glowsAtNight: true,
  },
  {
    id: 'paintedHata',
    category: 'building',
    spriteKey: 'house_paintedHata_summer.webp',
    widthRatio: 0.082,
    priceCoins: 135,
    unlockWool: 55,
    glowsAtNight: true,
  },
  {
    id: 'aFrameCabin',
    category: 'building',
    spriteKey: 'house_aFrameCabin_summer.webp',
    widthRatio: 0.074,
    priceCoins: 140,
    unlockWool: 60,
    glowsAtNight: true,
  },
  {
    id: 'forestCottage',
    category: 'building',
    spriteKey: 'house_forestCottage_summer.webp',
    widthRatio: 0.084,
    priceCoins: 150,
    unlockWool: 65,
    glowsAtNight: true,
  },
  {
    id: 'logCabin',
    category: 'building',
    spriteKey: 'house_logCabin_summer.webp',
    widthRatio: 0.08,
    priceCoins: 160,
    unlockWool: 70,
    glowsAtNight: true,
  },

  // Decor & Nature
  {
    id: 'lantern',
    category: 'decor',
    spriteKey: 'house_lantern_summer.webp',
    widthRatio: 0.026,
    priceCoins: 24,
    unlockWool: 5,
    glowsAtNight: true,
  },
  {
    id: 'decor_tree',
    category: 'decor',
    spriteKey: 'decor_tree_summer.webp',
    widthRatio: 0.068,
    priceCoins: 20,
    unlockWool: 0,
  },
  {
    id: 'decor_blossomTree',
    category: 'decor',
    spriteKey: 'decor_blossomTree_summer.webp',
    widthRatio: 0.062,
    priceCoins: 28,
    unlockWool: 10,
  },
  {
    id: 'decor_bush',
    category: 'decor',
    spriteKey: 'decor_bush_summer.webp',
    widthRatio: 0.056,
    priceCoins: 16,
    unlockWool: 0,
  },
  {
    id: 'flower_0',
    category: 'decor',
    spriteKey: 'flower_0.webp',
    widthRatio: 0.022,
    priceCoins: 8,
    unlockWool: 0,
  },
  {
    id: 'flower_2',
    category: 'decor',
    spriteKey: 'flower_2.webp',
    widthRatio: 0.024,
    priceCoins: 8,
    unlockWool: 0,
  },

  // Holiday Decor
  {
    id: 'holiday_christmasTree',
    category: 'holiday',
    spriteKey: 'holiday_christmasTree.webp',
    widthRatio: 0.072,
    priceCoins: 75,
    unlockWool: 12,
    glowsAtNight: true,
  },
  {
    id: 'holiday_garlandWarm',
    category: 'holiday',
    spriteKey: 'holiday_garlandWarm.webp',
    widthRatio: 0.076,
    priceCoins: 38,
    unlockWool: 10,
    glowsAtNight: true,
  },
  {
    id: 'holiday_garlandColor',
    category: 'holiday',
    spriteKey: 'holiday_garlandColor.webp',
    widthRatio: 0.076,
    priceCoins: 42,
    unlockWool: 15,
    glowsAtNight: true,
  },
  {
    id: 'holiday_stockingLine',
    category: 'holiday',
    spriteKey: 'holiday_stockingLine.webp',
    widthRatio: 0.074,
    priceCoins: 36,
    unlockWool: 12,
    glowsAtNight: true,
  },
  {
    id: 'holiday_didukhPoppy',
    category: 'holiday',
    spriteKey: 'holiday_didukhPoppy.webp',
    widthRatio: 0.045,
    priceCoins: 48,
    unlockWool: 18,
  },
  {
    id: 'holiday_didukhSunflower',
    category: 'holiday',
    spriteKey: 'holiday_didukhSunflower.webp',
    widthRatio: 0.045,
    priceCoins: 48,
    unlockWool: 18,
  },
  {
    id: 'holiday_zvizdaRed',
    category: 'holiday',
    spriteKey: 'holiday_zvizdaRed.webp',
    widthRatio: 0.046,
    priceCoins: 52,
    unlockWool: 22,
    glowsAtNight: true,
  },
  {
    id: 'holiday_zvizdaGold',
    category: 'holiday',
    spriteKey: 'holiday_zvizdaGold.webp',
    widthRatio: 0.046,
    priceCoins: 52,
    unlockWool: 22,
    glowsAtNight: true,
  },
];

export const SWEATER_CATALOG: Array<{
  color: SweaterColor;
  priceCoins: number;
  lightWoolCost: number;
  darkWoolCost: number;
  hex: string;
}> = [
  { color: 'red', priceCoins: 28, lightWoolCost: 3, darkWoolCost: 0, hex: '#BC473B' },
  { color: 'green', priceCoins: 28, lightWoolCost: 3, darkWoolCost: 0, hex: '#4F7754' },
  { color: 'cream', priceCoins: 26, lightWoolCost: 3, darkWoolCost: 0, hex: '#EAE0C8' },
  { color: 'blue', priceCoins: 28, lightWoolCost: 2, darkWoolCost: 1, hex: '#6388A8' },
  { color: 'mustard', priceCoins: 28, lightWoolCost: 2, darkWoolCost: 1, hex: '#D8A648' },
  { color: 'pink', priceCoins: 30, lightWoolCost: 3, darkWoolCost: 1, hex: '#DF95A3' },
];

export interface AccessoryCatalogItem {
  id: SheepAccessory;
  ageGroup: 'both' | 'adult' | 'lamb';
  priceCoins: number;
  lightWoolCost: number;
  darkWoolCost: number;
  primaryHex: string;
  accentHex: string;
}

export const ACCESSORY_CATALOG: AccessoryCatalogItem[] = [
  {
    id: 'scarf_red',
    ageGroup: 'both',
    priceCoins: 22,
    lightWoolCost: 2,
    darkWoolCost: 0,
    primaryHex: '#C84F42',
    accentHex: '#F6E8C8',
  },
  {
    id: 'flower_crown',
    ageGroup: 'both',
    priceCoins: 24,
    lightWoolCost: 2,
    darkWoolCost: 0,
    primaryHex: '#7FA868',
    accentHex: '#F6CF6A',
  },
  {
    id: 'bow_ribbon',
    ageGroup: 'both',
    priceCoins: 18,
    lightWoolCost: 1,
    darkWoolCost: 0,
    primaryHex: '#E8839B',
    accentHex: '#FFF5F7',
  },
  {
    id: 'bell_collar',
    ageGroup: 'both',
    priceCoins: 25,
    lightWoolCost: 1,
    darkWoolCost: 1,
    primaryHex: '#9C5144',
    accentHex: '#F6CF6A',
  },
  {
    id: 'winter_earmuffs',
    ageGroup: 'both',
    priceCoins: 28,
    lightWoolCost: 2,
    darkWoolCost: 1,
    primaryHex: '#7AA6C9',
    accentHex: '#FBF8F1',
  },
  {
    id: 'beret_berry',
    ageGroup: 'adult',
    priceCoins: 26,
    lightWoolCost: 2,
    darkWoolCost: 1,
    primaryHex: '#A64662',
    accentHex: '#F8DCE4',
  },
  {
    id: 'raincoat_yellow',
    ageGroup: 'adult',
    priceCoins: 32,
    lightWoolCost: 2,
    darkWoolCost: 1,
    primaryHex: '#F2C54E',
    accentHex: '#D98E2B',
  },
  {
    id: 'heart_cape',
    ageGroup: 'adult',
    priceCoins: 36,
    lightWoolCost: 2,
    darkWoolCost: 2,
    primaryHex: '#8E6DA8',
    accentHex: '#EA707E',
  },
  {
    id: 'baby_bib',
    ageGroup: 'lamb',
    priceCoins: 14,
    lightWoolCost: 1,
    darkWoolCost: 0,
    primaryHex: '#FFFDF7',
    accentHex: '#F29AB0',
  },
  {
    id: 'baby_bonnet',
    ageGroup: 'lamb',
    priceCoins: 16,
    lightWoolCost: 1,
    darkWoolCost: 0,
    primaryHex: '#A8D0E6',
    accentHex: '#FFFDF7',
  },
  {
    id: 'propeller_cap',
    ageGroup: 'lamb',
    priceCoins: 20,
    lightWoolCost: 1,
    darkWoolCost: 1,
    primaryHex: '#F6CF6A',
    accentHex: '#DF6558',
  },
];

export function canSheepWearAccessory(acc: SheepAccessory, isLamb: boolean): boolean {
  const def = ACCESSORY_CATALOG.find((a) => a.id === acc);
  if (!def) return true;
  if (def.ageGroup === 'both') return true;
  return isLamb ? def.ageGroup === 'lamb' : def.ageGroup === 'adult';
}

export interface CollectibleFlowerDef {
  id: CollectibleFlowerId;
  rarity: 'common' | 'uncommon' | 'rare' | 'legendary';
  petalHex: string;
  centerHex: string;
  stemHex: string;
  canGrowInGarden: boolean;
  rewardCoins: number;
}

export const COLLECTIBLE_FLOWERS: CollectibleFlowerDef[] = [
  {
    id: 'meadow_daisy',
    rarity: 'common',
    petalHex: '#FFFDF7',
    centerHex: '#F2C14E',
    stemHex: '#699457',
    canGrowInGarden: true,
    rewardCoins: 4,
  },
  {
    id: 'golden_buttercup',
    rarity: 'common',
    petalHex: '#F6CF57',
    centerHex: '#D98C2B',
    stemHex: '#689154',
    canGrowInGarden: true,
    rewardCoins: 5,
  },
  {
    id: 'crimson_poppy',
    rarity: 'common',
    petalHex: '#DF5246',
    centerHex: '#3A2F2A',
    stemHex: '#5F8750',
    canGrowInGarden: true,
    rewardCoins: 6,
  },
  {
    id: 'royal_lavender',
    rarity: 'uncommon',
    petalHex: '#9D84C7',
    centerHex: '#CAB7EA',
    stemHex: '#66885E',
    canGrowInGarden: true,
    rewardCoins: 8,
  },
  {
    id: 'sweet_clover',
    rarity: 'uncommon',
    petalHex: '#EA96B0',
    centerHex: '#FCE1E9',
    stemHex: '#6A9958',
    canGrowInGarden: true,
    rewardCoins: 8,
  },
  {
    id: 'dewdrop_bluebell',
    rarity: 'uncommon',
    petalHex: '#6CA2D8',
    centerHex: '#DDF0FF',
    stemHex: '#58825A',
    canGrowInGarden: true,
    rewardCoins: 10,
  },
  {
    id: 'autumn_crocus',
    rarity: 'rare',
    petalHex: '#B67CD4',
    centerHex: '#F4A63B',
    stemHex: '#6E8A58',
    canGrowInGarden: false,
    rewardCoins: 14,
  },
  {
    id: 'frost_snowdrop',
    rarity: 'rare',
    petalHex: '#EBF6FF',
    centerHex: '#9BC78E',
    stemHex: '#61876A',
    canGrowInGarden: false,
    rewardCoins: 14,
  },
  {
    id: 'moonlight_lily',
    rarity: 'rare',
    petalHex: '#DCE9FF',
    centerHex: '#FFF6B3',
    stemHex: '#4F7768',
    canGrowInGarden: false,
    rewardCoins: 16,
  },
  {
    id: 'rainbow_iris',
    rarity: 'rare',
    petalHex: '#7E7CE0',
    centerHex: '#F6CF6A',
    stemHex: '#5E8D63',
    canGrowInGarden: false,
    rewardCoins: 18,
  },
  {
    id: 'melissa_blossom',
    rarity: 'legendary',
    petalHex: '#F2A7C3',
    centerHex: '#E6E265',
    stemHex: '#5E8C61',
    canGrowInGarden: false,
    rewardCoins: 22,
  },
  {
    id: 'starlight_edelweiss',
    rarity: 'legendary',
    petalHex: '#FFFBE6',
    centerHex: '#F6CF6A',
    stemHex: '#7A9A7E',
    canGrowInGarden: false,
    rewardCoins: 25,
  },
];

export const SHEEP_SHOP_PRICES: Record<SheepColor, { coins: number; isDark: boolean }> = {
  white: { coins: 40, isDark: false },
  cream: { coins: 45, isDark: false },
  grey: { coins: 60, isDark: true },
  brown: { coins: 65, isDark: true },
  black: { coins: 70, isDark: true },
};

export const FOLDER_PALETTE: Array<{ id: number; nameKey: string; hex: string }> = [
  { id: 0, nameKey: 'Meadow green', hex: '#93B784' },
  { id: 1, nameKey: 'Sage', hex: '#B9C995' },
  { id: 2, nameKey: 'Sky blue', hex: '#8FB0CF' },
  { id: 3, nameKey: 'Wool cream', hex: '#EFE3CC' },
  { id: 4, nameKey: 'Cottage pink', hex: '#EFB3BE' },
  { id: 5, nameKey: 'Lavender', hex: '#BBA9D6' },
  { id: 6, nameKey: 'Hay yellow', hex: '#F2D27A' },
  { id: 7, nameKey: 'Pumpkin', hex: '#D98A5E' },
  { id: 8, nameKey: 'Barn red', hex: '#C9645B' },
  { id: 9, nameKey: 'Kraft brown', hex: '#C9A47A' },
  { id: 10, nameKey: 'Snow grey', hex: '#D9DFE6' },
];

export const STAR_SWATCHES: Array<{ id: number; hex: string }> = [
  { id: 0, hex: '#F6E8C8' },
  { id: 1, hex: '#E5C353' },
  { id: 2, hex: '#BC5449' },
  { id: 3, hex: '#C79F79' },
  { id: 4, hex: '#EAECEF' },
  { id: 5, hex: '#DF94A3' },
  { id: 6, hex: '#85A7C7' },
  { id: 7, hex: '#8CB07E' },
  { id: 8, hex: '#A896C8' },
  { id: 9, hex: '#B6BDC6' },
];

export const COZY_SHEEP_NAMES = [
  'Clover',
  'Biscuit',
  'Pebble',
  'Toffee',
  'Rooibos',
  'Button',
  'Cloud',
  'Pudding',
  'Muffin',
  'Rowan',
  'Daisy',
  'Hazel',
  'Mochi',
  'Cinnamon',
  'Pippin',
  'Willow',
  'Honey',
  'Acorn',
];
