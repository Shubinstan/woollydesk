import { PlacedCategory, SheepColor, SweaterColor } from '../types/farm';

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

  // Village Cottages (exact 1:1 WoollyDesk unlock thresholds & prices)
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
  hex: string;
}> = [
  { color: 'red', priceCoins: 28, hex: '#BC473B' },
  { color: 'green', priceCoins: 28, hex: '#4F7754' },
  { color: 'cream', priceCoins: 26, hex: '#EAE0C8' },
  { color: 'blue', priceCoins: 28, hex: '#6388A8' },
  { color: 'mustard', priceCoins: 28, hex: '#D8A648' },
  { color: 'pink', priceCoins: 30, hex: '#DF95A3' },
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
