import React, { useEffect, useRef, useState } from 'react';
import {
  ACCESSORY_CATALOG,
  canSheepWearAccessory,
  COLLECTIBLE_FLOWERS,
  SHEEP_SHOP_PRICES,
  SHOP_ITEMS,
  SWEATER_CATALOG,
} from '../data/catalog';
import { TranslationDict } from '../i18n/translations';
import {
  getMaxHayStorage,
  getMaxWoolStorage,
  getWoolSellPrices,
  hasTradingPost,
} from '../simulation/farmEngine';
import {
  BuildModeAction,
  FarmState,
  SheepAccessory,
  SheepColor,
  ShopTabId,
  SweaterColor,
} from '../types/farm';
import { ItemPreviewThumb } from './ItemPreviewThumb';

interface ShopFarmWindowProps {
  state: FarmState;
  activeTab: ShopTabId;
  standalone?: boolean;
  t: TranslationDict;
  onSelectTab: (tab: ShopTabId) => void;
  onClose: () => void;
  onSellWool: (kind: 'light' | 'dark' | 'all') => void;
  onBuyHay: () => void;
  onBuyCatFood: () => void;
  onBuyTreat: () => void;
  onBuySeedPacket: () => void;
  onRefillSheepFood: () => void;
  onRefillSheepWater: () => void;
  onRefillCatFood: () => void;
  onRefillCatWater: () => void;
  onPlantGardenSlot: (plotId: string, slotIdx: number) => void;
  onWaterGardenSlot: (plotId: string, slotIdx: number) => void;
  onHarvestGardenSlot: (plotId: string, slotIdx: number) => void;
  onAdoptSheep: (color: SheepColor) => void;
  onBuySweater: (color: SweaterColor, useWool: boolean) => void;
  onUnlockAccessory: (acc: SheepAccessory, useWool: boolean) => void;
  onEquipAccessoryOnSheep: (sheepId: string, acc: SheepAccessory | null) => void;
  onEquipSweaterOnSheep: (sheepId: string, sw: SweaterColor | null) => void;
  onBuyStars: (ukrainian: boolean) => void;
  onPurchaseToInventoryAndPlace: (
    itemId: string,
    category: (typeof SHOP_ITEMS)[number]['category'],
    priceCoins: number
  ) => void;
  onPlaceFromInventory: (
    itemId: string,
    category: (typeof SHOP_ITEMS)[number]['category']
  ) => void;
  onStartBuild: (action: BuildModeAction) => void;
  onFocusSheep: (sheepId: string) => void;
  onPetCat: () => void;
  onUiHover: (hover: boolean) => void;
}

export const ShopFarmWindow: React.FC<ShopFarmWindowProps> = ({
  state,
  activeTab,
  standalone = false,
  t,
  onSelectTab,
  onClose,
  onSellWool,
  onBuyHay,
  onBuyCatFood,
  onBuyTreat,
  onBuySeedPacket,
  onRefillSheepFood,
  onRefillSheepWater,
  onRefillCatFood,
  onRefillCatWater,
  onPlantGardenSlot,
  onWaterGardenSlot,
  onHarvestGardenSlot,
  onAdoptSheep,
  onBuySweater,
  onUnlockAccessory,
  onEquipAccessoryOnSheep,
  onEquipSweaterOnSheep,
  onBuyStars,
  onPurchaseToInventoryAndPlace,
  onPlaceFromInventory,
  onStartBuild,
  onFocusSheep,
  onPetCat,
  onUiHover,
}) => {
  const [pos, setPos] = useState({ x: 84, y: 58 });
  const winRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ dragging: boolean; ox: number; oy: number }>({
    dragging: false,
    ox: 0,
    oy: 0,
  });

  useEffect(() => {
    if (standalone) return;
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!winRef.current || !target) return;
      if (
        !winRef.current.contains(target) &&
        !target.closest('.wd-drawer-pills, .wd-cloud-popover')
      ) {
        onClose();
      }
    };
    const timer = window.setTimeout(() => {
      document.addEventListener('pointerdown', handleOutside, true);
    }, 30);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('pointerdown', handleOutside, true);
    };
  }, [onClose, standalone]);

  const maxWool = getMaxWoolStorage(state.objects);
  const maxHay = getMaxHayStorage(state.objects);
  const prices = getWoolSellPrices(state.objects);
  const bonusActive = hasTradingPost(state.objects);

  const nextLocked = SHOP_ITEMS.filter((i) => i.unlockWool > state.totalWoolCollected).sort(
    (a, b) => a.unlockWool - b.unlockWool
  )[0];

  const tabs: Array<{ id: ShopTabId; label: string }> = [
    { id: 'farm', label: t.tabFarm },
    { id: 'garden', label: t.tabGarden },
    { id: 'trade', label: t.tabTrade },
    { id: 'buildings', label: t.tabBuildings },
    { id: 'decor', label: t.tabDecor },
    { id: 'landscape', label: t.tabLandscape },
    { id: 'holiday', label: t.tabHoliday },
    { id: 'guide', label: t.tabGuide },
  ];

  const invEntries = Object.entries(state.inventory ?? {}).filter(
    ([, cnt]) => (cnt ?? 0) > 0
  ) as Array<[string, number]>;

  const renderInventoryAndManageBar = () => (
    <div className="wd-inv-banner">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <strong style={{ fontFamily: 'var(--display)', fontSize: 14.5 }}>
          📦 {t.inventoryTitle}
        </strong>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="wd-sc-btn"
            onClick={() => {
              onStartBuild({ kind: 'move' });
              if (!standalone) onClose();
            }}
          >
            ✥ {t.moveItems}
          </button>
          <button
            type="button"
            className="wd-sc-btn"
            onClick={() => {
              onStartBuild({ kind: 'erase' });
              if (!standalone) onClose();
            }}
          >
            📦 {t.storeToInvBtn}
          </button>
        </div>
      </div>

      {invEntries.length === 0 ? (
        <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>{t.inventoryEmpty}</div>
      ) : (
        <div className="wd-inv-chips">
          {invEntries.map(([itemId, cnt]) => {
            const catItem = SHOP_ITEMS.find((i) => i.id === itemId);
            if (!catItem) return null;
            const info = t.items[itemId] ?? { name: itemId };
            return (
              <button
                key={itemId}
                type="button"
                className="wd-sc-btn primary"
                onClick={() => {
                  onPlaceFromInventory(itemId, catItem.category);
                  if (!standalone) onClose();
                }}
              >
                📦 {info.name} ({cnt})
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderCatalogCards = (
    filterFn: (item: (typeof SHOP_ITEMS)[number]) => boolean,
    showManageBar = true
  ) => {
    const items = SHOP_ITEMS.filter(filterFn);
    return (
      <div>
        {showManageBar && renderInventoryAndManageBar()}
        <div className="wd-shop-grid">
          {items.map((item) => {
            const unlocked = state.totalWoolCollected >= item.unlockWool;
            const canAfford = state.coins >= item.priceCoins;
            const invCount = state.inventory?.[item.id] ?? 0;
            const info = t.items[item.id] ?? { name: item.id, desc: '' };

            return (
              <div key={item.id} className={`wd-item-card ${unlocked ? '' : 'locked'}`}>
                <div className="wd-item-thumb">
                  {item.spriteKey.startsWith('custom:') ? (
                    <ItemPreviewThumb
                      kind={
                        item.spriteKey as
                          | 'custom:waterTrough'
                          | 'custom:hayFeeder'
                          | 'custom:catFoodBowl'
                          | 'custom:catWaterBowl'
                          | 'custom:farmBell'
                          | 'custom:gardenPlot'
                          | 'custom:catHouseCozy'
                          | 'custom:catTreeTower'
                          | 'custom:sheepHouseStraw'
                          | 'custom:sheepHouseAlpine'
                          | 'custom:vetClinic'
                      }
                      locked={!unlocked}
                    />
                  ) : (
                    <img src={`./assets/${item.spriteKey}`} alt={info.name} />
                  )}
                </div>
                <div>
                  <div className="wd-item-title">{info.name}</div>
                  <div className="wd-item-desc">{info.desc}</div>
                  <div className="wd-item-foot">
                    {unlocked ? (
                      <>
                        {invCount > 0 ? (
                          <>
                            <button
                              type="button"
                              className="wd-sc-btn primary"
                              onClick={() => {
                                onPlaceFromInventory(item.id, item.category);
                                if (!standalone) onClose();
                              }}
                            >
                              📦 {t.placeFromInv(invCount)}
                            </button>
                            <button
                              type="button"
                              className="wd-sc-btn"
                              disabled={!canAfford}
                              title={t.buyAndPlace}
                              onClick={() => {
                                onPurchaseToInventoryAndPlace(
                                  item.id,
                                  item.category,
                                  item.priceCoins
                                );
                                if (!standalone) onClose();
                              }}
                            >
                              +🪙 {item.priceCoins}
                            </button>
                          </>
                        ) : (
                          <>
                            <span className="wd-res-pill coins">🪙 {item.priceCoins}</span>
                            <button
                              type="button"
                              className="wd-sc-btn primary"
                              disabled={!canAfford}
                              onClick={() => {
                                onPurchaseToInventoryAndPlace(
                                  item.id,
                                  item.category,
                                  item.priceCoins
                                );
                                if (!standalone) onClose();
                              }}
                            >
                              {t.buyAndPlace}
                            </button>
                          </>
                        )}
                      </>
                    ) : (
                      <span className="wd-res-pill">🔒 {t.unlocksAtWool(item.unlockWool)}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const gardenPlots = state.objects.filter((o) => o.itemId === 'gardenPlot');
  const herbarium = state.herbarium ?? {};
  const discoveredFlowerCount = COLLECTIBLE_FLOWERS.filter(
    (f) => (herbarium[f.id] ?? 0) > 0
  ).length;
  const unlockedAcc = state.unlockedAccessories ?? [];

  return (
    <div
      ref={winRef}
      className={`wd-floating-win ${standalone ? 'standalone' : ''}`}
      style={
        standalone
          ? undefined
          : {
              left: `${pos.x}px`,
              top: `${pos.y}px`,
              width: 'min(720px, calc(100vw - 36px))',
              height: 'min(570px, calc(100vh - 84px))',
            }
      }
      onMouseEnter={() => onUiHover(true)}
      onMouseLeave={() => onUiHover(false)}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Titlebar */}
      <div
        className="wd-win-titlebar"
        onPointerDown={(e) => {
          if (standalone || (e.target as HTMLElement).closest('button')) return;
          dragRef.current = {
            dragging: true,
            ox: e.clientX - pos.x,
            oy: e.clientY - pos.y,
          };
          const move = (ev: PointerEvent) => {
            if (!dragRef.current.dragging) return;
            setPos({
              x: Math.max(8, Math.min(window.innerWidth - 220, ev.clientX - dragRef.current.ox)),
              y: Math.max(8, Math.min(window.innerHeight - 100, ev.clientY - dragRef.current.oy)),
            });
          };
          const up = () => {
            dragRef.current.dragging = false;
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', up);
          };
          window.addEventListener('pointermove', move);
          window.addEventListener('pointerup', up);
        }}
      >
        <div className="wd-traffic-lights">
          <button type="button" className="wd-light close" onClick={onClose} title="Close" />
          <span className="wd-light min" />
          <span className="wd-light max" />
        </div>

        <div className="wd-win-heading">
          <img src="./brand/logo.svg" alt="" width={22} height={22} />
          <span>WoollyDesk</span>
        </div>

        <div className="wd-resource-pills">
          <span className="wd-res-pill coins" title={t.coins}>
            🪙 {state.coins}
          </span>
          <span className="wd-res-pill" title={`${t.lightWool} + ${t.darkWool}`}>
            ☁️ {state.lightWool + state.darkWool}/{maxWool}
          </span>
          <span className="wd-res-pill" title={t.flowerSeeds}>
            🌱 {state.flowerSeeds ?? 0}
          </span>
          <span className="wd-res-pill" title={t.haySupply}>
            🌾 {state.hayStored}/{maxHay}
          </span>
        </div>
      </div>

      {/* 8-Tab Bar */}
      <div className="wd-tabs-bar">
        {tabs.map((tb) => (
          <button
            key={tb.id}
            type="button"
            className={`wd-tab-btn ${activeTab === tb.id ? 'active' : ''}`}
            onClick={() => onSelectTab(tb.id)}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="wd-win-body">
        {activeTab === 'farm' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              style={{
                background: '#FFFFFF',
                border: '2px solid var(--ink)',
                borderRadius: 15,
                padding: '12px 14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontFamily: 'var(--display)', fontSize: 15 }}>
                  {t.totalWoolEver}: {state.totalWoolCollected}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginTop: 2 }}>
                  {nextLocked
                    ? `${t.nextUnlockGoal}: ${
                        t.items[nextLocked.id]?.name ?? nextLocked.id
                      } (${state.totalWoolCollected}/${nextLocked.unlockWool})`
                    : t.allUnlocked}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                <span className="wd-res-pill">☁️ {t.lightWool}: {state.lightWool}</span>
                <span className="wd-res-pill">🧶 {t.darkWool}: {state.darkWool}</span>
                <span className="wd-res-pill">🍎 {t.herbalTreats}: {state.herbalTreats}</span>
                <span className="wd-res-pill">
                  🌸 {discoveredFlowerCount}/{COLLECTIBLE_FLOWERS.length}
                </span>
              </div>
            </div>

            {/* Farm Cat Companion Card (Melissa + Dedicated Cat Food & Water Refill!) */}
            {state.cat && (() => {
              const catFoodObj = state.objects.find((o) => o.itemId === 'catFoodBowl');
              const catWaterObj = state.objects.find((o) => o.itemId === 'catWaterBowl');
              const catFoodPct = Math.round(catFoodObj?.supply ?? state.cat.food ?? 85);
              const catWaterPct = Math.round(catWaterObj?.supply ?? state.cat.water ?? 90);
              return (
                <div>
                  <h3 style={{ fontFamily: 'var(--display)', margin: '0 0 8px', fontSize: 16 }}>
                    🐾 {t.catSectionTitle}
                  </h3>
                  <div
                    className="wd-item-card"
                    style={{ gridTemplateColumns: '78px 1fr' }}
                  >
                    <div className="wd-item-thumb" style={{ cursor: 'pointer' }} onClick={onPetCat}>
                      <ItemPreviewThumb kind="custom:melissaCat" />
                    </div>
                    <div>
                      <div className="wd-item-title">{state.cat.name}</div>
                      <div className="wd-item-desc">{t.catSubtitle}</div>
                      <div
                        style={{
                          display: 'flex',
                          gap: 10,
                          fontSize: 11.8,
                          fontWeight: 800,
                          marginBottom: 7,
                        }}
                      >
                        <span>🐟 {t.food}: {catFoodPct}%</span>
                        <span>💧 {t.water}: {catWaterPct}%</span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        <button type="button" className="wd-sc-btn primary" onClick={onPetCat}>
                          ♥ {t.pet}
                        </button>
                        <button type="button" className="wd-sc-btn" onClick={onRefillCatFood}>
                          🐟 {t.refillCatFoodBtn}
                        </button>
                        <button type="button" className="wd-sc-btn" onClick={onRefillCatWater}>
                          💧 {t.refillCatWaterBtn}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Dedicated Sheep Feeder & Water Trough Refill Bar */}
            {(() => {
              const feederObj = state.objects.find((o) => o.itemId === 'hayFeeder');
              const troughObj = state.objects.find((o) => o.itemId === 'waterTrough');
              const feederPct = feederObj
                ? Math.min(100, Math.round(((feederObj.supply ?? 0) / 20) * 100))
                : 0;
              const troughPct = troughObj ? Math.round(troughObj.supply ?? 0) : 0;
              return (
                <div
                  style={{
                    background: '#FFFFFF',
                    border: '2px solid var(--ink)',
                    borderRadius: 15,
                    padding: '10px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 14.5 }}>
                      🐑 {t.sheepCareTitle}
                    </div>
                    <div style={{ display: 'flex', gap: 12, fontSize: 12, fontWeight: 700, marginTop: 3 }}>
                      <span>🌾 {t.food}: {feederPct}% ({state.hayStored} {t.haySupply.toLowerCase()})</span>
                      <span>💧 {t.water}: {troughPct}%</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <button type="button" className="wd-sc-btn primary" onClick={onRefillSheepFood}>
                      🌾 {t.refillSheepFoodBtn}
                    </button>
                    <button type="button" className="wd-sc-btn" onClick={onRefillSheepWater}>
                      💧 {t.refillSheepWaterBtn}
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Flock Roster */}
            <div>
              <h3 style={{ fontFamily: 'var(--display)', margin: '0 0 8px', fontSize: 16 }}>
                {t.flockTitle} ({state.sheep.length}/{state.settings.populationLimit})
              </h3>
              <div className="wd-shop-grid">
                {state.sheep.map((sh) => {
                  const isLamb = sh.ageYears < 1;
                  const sprite = isLamb
                    ? './assets/sheep_lamb_idle.webp'
                    : sh.sweater
                    ? `./assets/sweater_${sh.sweater}_idle.webp`
                    : `./assets/sheep_${sh.color}_idle.webp`;
                  const needsCare = sh.food < 20 || sh.water < 20 || sh.health < 50;

                  return (
                    <div
                      key={sh.id}
                      className="wd-item-card"
                      style={{ cursor: 'pointer' }}
                      onClick={() => onFocusSheep(sh.id)}
                    >
                      <div className="wd-item-thumb">
                        <img src={sprite} alt={sh.name} />
                      </div>
                      <div>
                        <div className="wd-item-title">
                          {sh.name}{' '}
                          {needsCare && (
                            <span style={{ color: '#D96432', fontWeight: 800 }}>!</span>
                          )}
                        </div>
                        <div className="wd-item-desc">
                          {t[`c_${sh.color}` as keyof TranslationDict] as string} ·{' '}
                          {isLamb ? t.lamb : t.adult} ·{' '}
                          {t[`p_${sh.personality}` as keyof TranslationDict] as string}
                        </div>
                        <div style={{ display: 'flex', gap: 6, fontSize: 11.5, fontWeight: 700 }}>
                          <span>🌿 {Math.round(sh.food)}%</span>
                          <span>💧 {Math.round(sh.water)}%</span>
                          {!isLamb && <span>☁️ {Math.round(sh.wool)}%</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Memories */}
            <div>
              <h3 style={{ fontFamily: 'var(--display)', margin: '4px 0 8px', fontSize: 16 }}>
                ☁️ {t.memoriesTitle}
              </h3>
              {state.memories.length === 0 ? (
                <div
                  style={{
                    background: 'rgba(255,255,255,0.6)',
                    border: '1.8px dashed rgba(58,47,42,0.25)',
                    borderRadius: 14,
                    padding: '12px 14px',
                    fontSize: 12.5,
                    color: 'var(--ink-soft)',
                  }}
                >
                  {t.memoriesEmpty}
                </div>
              ) : (
                <div className="wd-shop-grid">
                  {state.memories.map((mem) => (
                    <div key={mem.id} className="wd-item-card">
                      <div className="wd-item-thumb">
                        <img src="./assets/sheep_spirit.webp" alt={mem.name} />
                      </div>
                      <div>
                        <div className="wd-item-title">{mem.name}</div>
                        <div className="wd-item-desc">
                          {mem.ageYears} y ·{' '}
                          {t[`p_${mem.personality}` as keyof TranslationDict] as string}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── GARDEN & 12-FLOWER HERBARIUM TAB ── */}
        {activeTab === 'garden' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Flower Garden Beds Management */}
            <div
              style={{
                background: '#FFFFFF',
                border: '2px solid var(--ink)',
                borderRadius: 16,
                padding: '13px 15px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <div>
                  <strong style={{ fontFamily: 'var(--display)', fontSize: 16 }}>
                    🌱 {t.gardenBedsTitle}
                  </strong>
                  <div style={{ fontSize: 12.2, color: 'var(--ink-soft)', marginTop: 2 }}>
                    {t.gardenBedsSub}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className="wd-res-pill">🌱 {state.flowerSeeds ?? 0}</span>
                  <button
                    type="button"
                    className="wd-sc-btn primary"
                    disabled={state.coins < 10}
                    onClick={onBuySeedPacket}
                  >
                    {t.buySeedPacket} — 🪙10
                  </button>
                </div>
              </div>

              {gardenPlots.length === 0 ? (
                <div style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
                  {t.noGardenPlotsHint}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {gardenPlots.map((plot, pIdx) => {
                    const slots = plot.gardenSlots ?? [
                      { flowerId: null, growth: 0, watered: false },
                      { flowerId: null, growth: 0, watered: false },
                      { flowerId: null, growth: 0, watered: false },
                    ];
                    return (
                      <div
                        key={plot.id}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                          gap: 8,
                          background: 'var(--paper)',
                          borderRadius: 12,
                          padding: 9,
                          border: '1.5px solid rgba(58,47,42,0.16)',
                        }}
                      >
                        {slots.map((sl, sIdx) => {
                          const flInfo = sl.flowerId ? t.flowers[sl.flowerId] : null;
                          const isReady = !!sl.flowerId && sl.growth >= 1;
                          return (
                            <div
                              key={`${pIdx}_${sIdx}`}
                              style={{
                                background: '#FFFFFF',
                                border: '1.7px solid var(--ink)',
                                borderRadius: 11,
                                padding: '8px 9px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                textAlign: 'center',
                                gap: 5,
                              }}
                            >
                              {sl.flowerId ? (
                                <>
                                  <ItemPreviewThumb kind={`flower:${sl.flowerId}`} />
                                  <div style={{ fontWeight: 800, fontSize: 12.5 }}>
                                    {flInfo?.name}
                                  </div>
                                  {isReady ? (
                                    <button
                                      type="button"
                                      className="wd-sc-btn primary"
                                      onClick={() => onHarvestGardenSlot(plot.id, sIdx)}
                                    >
                                      🌸 {t.harvestBtn}
                                    </button>
                                  ) : (
                                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                      <span style={{ fontSize: 11.5, color: 'var(--ink-soft)' }}>
                                        {t.growingLabel} {Math.round(sl.growth * 100)}%
                                      </span>
                                      {!sl.watered && (
                                        <button
                                          type="button"
                                          className="wd-sc-btn"
                                          style={{ height: 24, fontSize: 11.5 }}
                                          onClick={() => onWaterGardenSlot(plot.id, sIdx)}
                                        >
                                          💧 {t.waterBtn}
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <>
                                  <div
                                    style={{
                                      height: 68,
                                      display: 'grid',
                                      placeItems: 'center',
                                      color: 'var(--ink-soft)',
                                      fontSize: 12,
                                    }}
                                  >
                                    🌱
                                  </div>
                                  <button
                                    type="button"
                                    className="wd-sc-btn"
                                    disabled={(state.flowerSeeds ?? 0) <= 0}
                                    onClick={() => onPlantGardenSlot(plot.id, sIdx)}
                                  >
                                    🌱 {t.plantSeedBtn}
                                  </button>
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 12-Flower Herbarium Collection */}
            <div>
              <h3 style={{ fontFamily: 'var(--display)', margin: '0 0 4px', fontSize: 16 }}>
                🌸 {t.herbariumTitle} ({discoveredFlowerCount}/{COLLECTIBLE_FLOWERS.length})
              </h3>
              <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginBottom: 10 }}>
                {t.herbariumSub(discoveredFlowerCount, COLLECTIBLE_FLOWERS.length)}
              </div>

              <div className="wd-shop-grid">
                {COLLECTIBLE_FLOWERS.map((fl) => {
                  const count = herbarium[fl.id] ?? 0;
                  const found = count > 0;
                  const info = t.flowers[fl.id];

                  return (
                    <div
                      key={fl.id}
                      className={`wd-item-card ${found ? '' : 'locked'}`}
                    >
                      <div className="wd-item-thumb">
                        <ItemPreviewThumb kind={`flower:${fl.id}`} locked={!found} />
                      </div>
                      <div>
                        <div className="wd-item-title">
                          {found ? info.name : '??? · ' + info.name}
                        </div>
                        <div className="wd-item-desc">
                          {found
                            ? info.desc
                            : `${t.undiscoveredHintPrefix} ${info.condition}`}
                        </div>
                        <div className="wd-item-foot">
                          {found ? (
                            <span className="wd-res-pill coins">
                              ✓ {t.discoveredCount(count)}
                            </span>
                          ) : (
                            <span className="wd-res-pill" style={{ fontSize: 11 }}>
                              ✨ {fl.rarity.toUpperCase()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'trade' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                background: '#FFFFFF',
                border: '2px solid var(--ink)',
                borderRadius: 16,
                padding: '13px 15px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontFamily: 'var(--display)', fontSize: 16 }}>
                  🧶 {t.trade}
                </strong>
                {bonusActive && (
                  <span className="wd-res-pill coins">✨ {t.tradingPostBonus}</span>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  className="wd-sc-btn"
                  disabled={state.lightWool <= 0}
                  onClick={() => onSellWool('light')}
                >
                  {t.sellLightWool} ({state.lightWool} × 🪙{prices.light})
                </button>
                <button
                  type="button"
                  className="wd-sc-btn"
                  disabled={state.darkWool <= 0}
                  onClick={() => onSellWool('dark')}
                >
                  {t.sellDarkWool} ({state.darkWool} × 🪙{prices.dark})
                </button>
                <button
                  type="button"
                  className="wd-sc-btn primary"
                  disabled={state.lightWool + state.darkWool <= 0}
                  onClick={() => onSellWool('all')}
                >
                  {t.sellAllWool} (+🪙
                  {state.lightWool * prices.light + state.darkWool * prices.dark})
                </button>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
                <button
                  type="button"
                  className="wd-sc-btn"
                  disabled={state.coins < 12 || state.hayStored >= maxHay}
                  onClick={onBuyHay}
                >
                  🌾 {t.buyHay} — 🪙12
                </button>
                <button
                  type="button"
                  className="wd-sc-btn"
                  disabled={state.coins < 10}
                  onClick={onBuyCatFood}
                >
                  🐟 {t.buyCatFood} — 🪙10
                </button>
                <button
                  type="button"
                  className="wd-sc-btn"
                  disabled={state.coins < 14}
                  onClick={onBuyTreat}
                >
                  🍎 {t.buyTreat} — 🪙14
                </button>
                <button
                  type="button"
                  className="wd-sc-btn"
                  disabled={state.coins < 10}
                  onClick={onBuySeedPacket}
                >
                  🌱 {t.buySeedPacket} — 🪙10
                </button>
              </div>
            </div>

            <div>
              <h3 style={{ fontFamily: 'var(--display)', margin: '0 0 8px', fontSize: 16 }}>
                🐑 {t.adoptSheepTitle}
              </h3>
              <div className="wd-shop-grid">
                {(['white', 'cream', 'grey', 'brown', 'black'] as SheepColor[]).map((col) => {
                  const info = SHEEP_SHOP_PRICES[col];
                  const canBuy =
                    state.coins >= info.coins &&
                    state.sheep.length < state.settings.populationLimit;
                  return (
                    <div key={col} className="wd-item-card">
                      <div className="wd-item-thumb">
                        <img src={`./assets/sheep_${col}_idle.webp`} alt={col} />
                      </div>
                      <div>
                        <div className="wd-item-title">
                          {t[`c_${col}` as keyof TranslationDict] as string}
                        </div>
                        <div className="wd-item-desc">
                          {info.isDark ? t.darkWool : t.lightWool}
                        </div>
                        <div className="wd-item-foot">
                          <span className="wd-res-pill coins">🪙 {info.coins}</span>
                          <button
                            type="button"
                            className="wd-sc-btn primary"
                            disabled={!canBuy}
                            onClick={() => onAdoptSheep(col)}
                          >
                            {t.adoptBtn}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'buildings' &&
          renderCatalogCards((i) => i.category === 'building' || i.category === 'utility')}

        {activeTab === 'decor' && renderCatalogCards((i) => i.category === 'decor')}

        {activeTab === 'landscape' && (
          <div>
            {renderInventoryAndManageBar()}
            <div className="wd-shop-grid">
            {[
              {
                thumb: 'custom:woodFence' as const,
                title: t.woodFence,
                desc: t.buildHintFence,
                act: { kind: 'fence', style: 'wood', isGate: false } as BuildModeAction,
              },
              {
                thumb: 'custom:woodGate' as const,
                title: t.woodGate,
                desc: t.buildHintFence,
                act: { kind: 'fence', style: 'wood', isGate: true } as BuildModeAction,
              },
              {
                thumb: 'custom:whiteFence' as const,
                title: t.whiteFence,
                desc: t.buildHintFence,
                act: { kind: 'fence', style: 'white', isGate: false } as BuildModeAction,
              },
              {
                thumb: 'custom:whiteGate' as const,
                title: t.whiteGate,
                desc: t.buildHintFence,
                act: { kind: 'fence', style: 'white', isGate: true } as BuildModeAction,
              },
              {
                thumb: 'custom:sandPath' as const,
                title: t.gardenPath,
                desc: t.buildHintPath,
                act: { kind: 'path', style: 'sand' } as BuildModeAction,
              },
              {
                thumb: 'custom:stonePath' as const,
                title: t.stonePath,
                desc: t.buildHintPath,
                act: { kind: 'path', style: 'stone' } as BuildModeAction,
              },
              {
                thumb: 'custom:moveTool' as const,
                title: t.moveItems,
                desc: t.buildHintPlace,
                act: { kind: 'move' } as BuildModeAction,
              },
              {
                thumb: 'custom:eraseTool' as const,
                title: t.removeItems,
                desc: t.buildHintErase,
                act: { kind: 'erase' } as BuildModeAction,
              },
            ].map((tool, i) => (
              <div key={i} className="wd-item-card">
                <div className="wd-item-thumb">
                  <ItemPreviewThumb kind={tool.thumb} />
                </div>
                <div>
                  <div className="wd-item-title">{tool.title}</div>
                  <div className="wd-item-desc">{tool.desc}</div>
                  <button
                    type="button"
                    className="wd-sc-btn primary"
                    onClick={() => {
                      onStartBuild(tool.act);
                      if (!standalone) onClose();
                    }}
                  >
                    {t.placeOnFarm}
                  </button>
                </div>
              </div>
            ))}
          </div>
          </div>
        )}

        {/* ── WARDROBE, KNITTING CHEST & HOLIDAY TAB ── */}
        {activeTab === 'holiday' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Knitting Chest: 8 Wearable Outfits & Accessories */}
            <div>
              <h3 style={{ fontFamily: 'var(--display)', margin: '0 0 4px', fontSize: 16 }}>
                🎀 {t.knittingChestTitle}
              </h3>
              <div style={{ fontSize: 12.4, color: 'var(--ink-soft)', marginBottom: 10 }}>
                {t.knittingChestSub}
              </div>

              <div className="wd-shop-grid">
                {ACCESSORY_CATALOG.map((acc) => {
                  const owned = unlockedAcc.includes(acc.id);
                  const canKnit =
                    state.lightWool >= acc.lightWoolCost &&
                    state.darkWool >= acc.darkWoolCost;
                  const canCoin = state.coins >= acc.priceCoins;
                  return (
                    <div key={acc.id} className="wd-item-card">
                      <div className="wd-item-thumb">
                        <ItemPreviewThumb kind={`accessory:${acc.id}`} />
                      </div>
                      <div>
                        <div className="wd-item-title">{t.accessories[acc.id]}</div>
                        <div className="wd-item-desc" style={{ marginBottom: 4 }}>
                          {acc.ageGroup === 'lamb'
                            ? `🌱 ${t.ageTagLamb}`
                            : acc.ageGroup === 'adult'
                            ? `🐑 ${t.ageTagAdult}`
                            : `✨ ${t.ageTagBoth}`}
                        </div>
                        <div className="wd-item-foot" style={{ marginTop: 6 }}>
                          {owned ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                              {state.sheep
                                .filter((sh) => canSheepWearAccessory(acc.id, sh.ageYears < 1))
                                .map((sh) => {
                                  const wearing = sh.accessory === acc.id;
                                  return (
                                    <button
                                      key={sh.id}
                                      type="button"
                                      className={`wd-sc-btn ${wearing ? 'primary' : ''}`}
                                      style={{ height: 24, fontSize: 11, padding: '0 8px' }}
                                      onClick={() =>
                                        onEquipAccessoryOnSheep(sh.id, wearing ? null : acc.id)
                                      }
                                    >
                                      {wearing ? '✓ ' : '👕 '}
                                      {sh.name}
                                    </button>
                                  );
                                })}
                            </div>
                          ) : (
                            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="wd-sc-btn primary"
                                disabled={!canKnit}
                                onClick={() => onUnlockAccessory(acc.id, true)}
                              >
                                🧶 {t.knitBtn} ({acc.lightWoolCost}☁️
                                {acc.darkWoolCost > 0 ? `+${acc.darkWoolCost}🧶` : ''})
                              </button>
                              <button
                                type="button"
                                className="wd-sc-btn"
                                disabled={!canCoin}
                                onClick={() => onUnlockAccessory(acc.id, false)}
                              >
                                🪙 {acc.priceCoins}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Knitted Sweaters (Knit from wool OR buy with coins) */}
            <div>
              <h3 style={{ fontFamily: 'var(--display)', margin: '0 0 8px', fontSize: 16 }}>
                🧶 {t.sweater}
              </h3>
              <div className="wd-shop-grid">
                {SWEATER_CATALOG.map((sw) => {
                  const owned = state.unlockedSweaters.includes(sw.color);
                  const swTitle = t[`sw_${sw.color}` as keyof TranslationDict] as string;
                  const canKnit =
                    state.lightWool >= sw.lightWoolCost &&
                    state.darkWool >= sw.darkWoolCost;
                  return (
                    <div key={sw.color} className="wd-item-card">
                      <div className="wd-item-thumb">
                        <img src={`./assets/sweater_${sw.color}_idle.webp`} alt={swTitle} />
                      </div>
                      <div>
                        <div className="wd-item-title">{swTitle}</div>
                        <div className="wd-item-desc" style={{ marginBottom: 4 }}>
                          🐑 {t.ageTagAdult}
                        </div>
                        <div className="wd-item-foot" style={{ marginTop: 6 }}>
                          {owned ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' }}>
                              {state.sheep
                                .filter((sh) => sh.ageYears >= 1)
                                .map((sh) => {
                                  const wearing = sh.sweater === sw.color;
                                  return (
                                    <button
                                      key={sh.id}
                                      type="button"
                                      className={`wd-sc-btn ${wearing ? 'primary' : ''}`}
                                      style={{ height: 24, fontSize: 11, padding: '0 8px' }}
                                      onClick={() =>
                                        onEquipSweaterOnSheep(sh.id, wearing ? null : sw.color)
                                      }
                                    >
                                      {wearing ? '✓ ' : '👕 '}
                                      {sh.name}
                                    </button>
                                  );
                                })}
                            </div>
                          ) : (
                            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="wd-sc-btn primary"
                                disabled={!canKnit}
                                onClick={() => onBuySweater(sw.color, true)}
                              >
                                🧶 {t.knitBtn} ({sw.lightWoolCost}☁️
                                {sw.darkWoolCost > 0 ? `+${sw.darkWoolCost}🧶` : ''})
                              </button>
                              <button
                                type="button"
                                className="wd-sc-btn"
                                disabled={state.coins < sw.priceCoins}
                                onClick={() => onBuySweater(sw.color, false)}
                              >
                                🪙 {sw.priceCoins}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Holiday Village Decor */}
            {renderCatalogCards((i) => i.category === 'holiday')}

            {/* Hanging Desktop Stars */}
            <div>
              <h3 style={{ fontFamily: 'var(--display)', margin: '0 0 8px', fontSize: 16 }}>
                ⭐ {t.secHangingStars}
              </h3>
              <div className="wd-shop-grid">
                <div className="wd-item-card">
                  <div className="wd-item-thumb">
                    <img src="./assets/star_0.webp" alt="" />
                  </div>
                  <div>
                    <div className="wd-item-title">{t.starClassic}</div>
                    <div className="wd-item-desc">{t.starsUnderBarTitle}</div>
                    <div className="wd-item-foot">
                      {state.unlockedStars ? (
                        <span className="wd-res-pill">✓ {t.owned}</span>
                      ) : (
                        <>
                          <span className="wd-res-pill coins">🪙 40</span>
                          <button
                            type="button"
                            className="wd-sc-btn primary"
                            disabled={state.coins < 40}
                            onClick={() => onBuyStars(false)}
                          >
                            {t.buyBtn}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="wd-item-card">
                  <div className="wd-item-thumb">
                    <img src="./assets/star_ua_0.webp" alt="" />
                  </div>
                  <div>
                    <div className="wd-item-title">{t.starUkrainian}</div>
                    <div className="wd-item-desc">{t.starsUnderBarTitle}</div>
                    <div className="wd-item-foot">
                      {state.unlockedUkStars ? (
                        <span className="wd-res-pill">✓ {t.owned}</span>
                      ) : (
                        <>
                          <span className="wd-res-pill coins">🪙 45</span>
                          <button
                            type="button"
                            className="wd-sc-btn primary"
                            disabled={state.coins < 45}
                            onClick={() => onBuyStars(true)}
                          >
                            {t.buyBtn}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'guide' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {t.guideSections.map((sec, idx) => (
              <div
                key={idx}
                style={{
                  background: '#FFFFFF',
                  border: '2px solid var(--ink)',
                  borderRadius: 15,
                  padding: '12px 15px',
                }}
              >
                <h4 style={{ fontFamily: 'var(--display)', margin: '0 0 5px', fontSize: 15 }}>
                  {sec.title}
                </h4>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'var(--ink-soft)' }}>
                  {sec.body}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
