import React, { useEffect, useRef, useState } from 'react';
import { SHEEP_SHOP_PRICES, SHOP_ITEMS, SWEATER_CATALOG } from '../data/catalog';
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
  SheepColor,
  ShopTabId,
  SweaterColor,
} from '../types/farm';

interface ShopFarmWindowProps {
  state: FarmState;
  activeTab: ShopTabId;
  standalone?: boolean;
  t: TranslationDict;
  onSelectTab: (tab: ShopTabId) => void;
  onClose: () => void;
  onSellWool: (kind: 'light' | 'dark' | 'all') => void;
  onBuyHay: () => void;
  onBuyTreat: () => void;
  onAdoptSheep: (color: SheepColor) => void;
  onBuySweater: (color: SweaterColor) => void;
  onBuyStars: (ukrainian: boolean) => void;
  onStartBuild: (action: BuildModeAction) => void;
  onFocusSheep: (sheepId: string) => void;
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
  onBuyTreat,
  onAdoptSheep,
  onBuySweater,
  onBuyStars,
  onStartBuild,
  onFocusSheep,
  onUiHover,
}) => {
  const [pos, setPos] = useState({ x: 90, y: 64 });
  const winRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ dragging: boolean; ox: number; oy: number }>({
    dragging: false,
    ox: 0,
    oy: 0,
  });

  // Close window when clicking anywhere outside of it!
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
    { id: 'trade', label: t.tabTrade },
    { id: 'buildings', label: t.tabBuildings },
    { id: 'decor', label: t.tabDecor },
    { id: 'landscape', label: t.tabLandscape },
    { id: 'holiday', label: t.tabHoliday },
    { id: 'guide', label: t.tabGuide },
  ];

  const renderCatalogCards = (filterFn: (item: (typeof SHOP_ITEMS)[number]) => boolean) => {
    const items = SHOP_ITEMS.filter(filterFn);
    return (
      <div className="wd-shop-grid">
        {items.map((item) => {
          const unlocked = state.totalWoolCollected >= item.unlockWool;
          const canAfford = state.coins >= item.priceCoins;
          const info = t.items[item.id] ?? { name: item.id, desc: '' };

          return (
            <div
              key={item.id}
              className={`wd-item-card ${unlocked ? '' : 'locked'}`}
            >
              <div className="wd-item-thumb">
                {item.spriteKey === 'custom:waterTrough' ? (
                  <span style={{ fontSize: 38 }}>🪣</span>
                ) : item.spriteKey === 'custom:hayFeeder' ? (
                  <span style={{ fontSize: 38 }}>🌾</span>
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
                      <span className="wd-res-pill coins">🪙 {item.priceCoins}</span>
                      <button
                        type="button"
                        className="wd-sc-btn primary"
                        disabled={!canAfford}
                        onClick={() => {
                          onStartBuild({
                            kind: 'place',
                            itemId: item.id,
                            category: item.category,
                          });
                          if (!standalone) onClose();
                        }}
                      >
                        {t.buyAndPlace}
                      </button>
                    </>
                  ) : (
                    <span className="wd-res-pill">
                      🔒 {t.unlocksAtWool(item.unlockWool)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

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
              width: 'min(670px, calc(100vw - 40px))',
              height: 'min(540px, calc(100vh - 90px))',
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
          <span className="wd-res-pill" title={t.haySupply}>
            🌾 {state.hayStored}/{maxHay}
          </span>
        </div>
      </div>

      {/* 7-Tab Bar */}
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
            {/* Unlock milestone box */}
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
              <div style={{ display: 'flex', gap: 8 }}>
                <span className="wd-res-pill">☁️ {t.lightWool}: {state.lightWool}</span>
                <span className="wd-res-pill">🧶 {t.darkWool}: {state.darkWool}</span>
                <span className="wd-res-pill">🌿 {t.herbalTreats}: {state.herbalTreats}</span>
              </div>
            </div>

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

        {activeTab === 'trade' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Sell Wool Card */}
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
                  disabled={state.coins < 15}
                  onClick={onBuyTreat}
                >
                  🌿 {t.buyTreat} — 🪙15
                </button>
              </div>
            </div>

            {/* Adopt Young Sheep */}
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
          <div className="wd-shop-grid">
            {[
              {
                title: `🪵 ${t.woodFence}`,
                desc: t.buildHintFence,
                act: { kind: 'fence', style: 'wood', isGate: false } as BuildModeAction,
              },
              {
                title: `🚪 ${t.woodGate}`,
                desc: t.buildHintFence,
                act: { kind: 'fence', style: 'wood', isGate: true } as BuildModeAction,
              },
              {
                title: `🤍 ${t.whiteFence}`,
                desc: t.buildHintFence,
                act: { kind: 'fence', style: 'white', isGate: false } as BuildModeAction,
              },
              {
                title: `🚪 ${t.whiteGate}`,
                desc: t.buildHintFence,
                act: { kind: 'fence', style: 'white', isGate: true } as BuildModeAction,
              },
              {
                title: `🏖️ ${t.gardenPath}`,
                desc: t.buildHintPath,
                act: { kind: 'path' } as BuildModeAction,
              },
              {
                title: `✋ ${t.moveItems}`,
                desc: 'Drag any building or decoration to a new spot.',
                act: { kind: 'move' } as BuildModeAction,
              },
              {
                title: `🧹 ${t.removeItems}`,
                desc: t.buildHintErase,
                act: { kind: 'erase' } as BuildModeAction,
              },
            ].map((tool, i) => (
              <div key={i} className="wd-item-card" style={{ gridTemplateColumns: '1fr' }}>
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
        )}

        {activeTab === 'holiday' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {renderCatalogCards((i) => i.category === 'holiday')}

            {/* Knitted Sweaters for Sheep */}
            <div>
              <h3 style={{ fontFamily: 'var(--display)', margin: '0 0 8px', fontSize: 16 }}>
                🧶 {t.sweater}
              </h3>
              <div className="wd-shop-grid">
                {SWEATER_CATALOG.map((sw) => {
                  const owned = state.unlockedSweaters.includes(sw.color);
                  const swTitle = t[`sw_${sw.color}` as keyof TranslationDict] as string;
                  return (
                    <div key={sw.color} className="wd-item-card">
                      <div className="wd-item-thumb">
                        <img src={`./assets/sweater_${sw.color}_idle.webp`} alt={swTitle} />
                      </div>
                      <div>
                        <div className="wd-item-title">{swTitle}</div>
                        <div className="wd-item-foot" style={{ marginTop: 6 }}>
                          {owned ? (
                            <span className="wd-res-pill">✓ {t.owned}</span>
                          ) : (
                            <>
                              <span className="wd-res-pill coins">🪙 {sw.priceCoins}</span>
                              <button
                                type="button"
                                className="wd-sc-btn primary"
                                disabled={state.coins < sw.priceCoins}
                                onClick={() => onBuySweater(sw.color)}
                              >
                                {t.buyBtn}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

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
