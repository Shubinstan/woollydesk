import React, { useEffect, useRef, useState } from 'react';
import { TranslationDict } from '../i18n/translations';
import {
  FarmSettings,
  FarmState,
  Season,
  SeasonSetting,
  ShopTabId,
  TimeOfDaySetting,
  WeatherSetting,
} from '../types/farm';

interface MenuBarPopoverProps {
  state: FarmState;
  season: Season;
  isNight: boolean;
  showMacBar: boolean;
  t: TranslationDict;
  onOpenShopTab: (tab: ShopTabId) => void;
  onOpenSettings: () => void;
  onTogglePause: () => void;
  onUpdateSettings: (patch: Partial<FarmSettings>) => void;
  onFocusSheep: (id: string) => void;
  onQuit?: () => void;
  onUiHover: (hover: boolean) => void;
}

export const MenuBarPopover: React.FC<MenuBarPopoverProps> = ({
  state,
  season,
  isNight,
  showMacBar,
  t,
  onOpenShopTab,
  onOpenSettings,
  onTogglePause,
  onUpdateSettings,
  onFocusSheep,
  onQuit,
  onUiHover,
}) => {
  const [open, setOpen] = useState(false);
  const [clockText, setClockText] = useState('');
  const popRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        !popRef.current?.contains(target) &&
        !btnRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onOutside, true);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onOutside, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setClockText(
        d.toLocaleDateString(undefined, { weekday: 'short' }) +
          ' ' +
          d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    };
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, []);

  if (!showMacBar) return null;

  const attentionSheep = state.sheep.filter(
    (s) => s.food < 22 || s.water < 22 || s.health < 55
  );

  // Simulated desktop folders matching WoollyDesk's folder palette!
  const folderNames = ['Projects', 'Photos', 'Recipes', 'Music'];
  const getFolderImg = (idx: number) => {
    if (!state.settings.farmFoldersEnabled) {
      return './assets/folder_c2.webp'; // Classic sky blue Mac folder
    }
    if (state.settings.folderColorMode === 'season') {
      return `./assets/folder_${season}_${idx % 2}.webp`;
    }
    if (state.settings.folderColorMode === 'mixed') {
      const mix = [0, 4, 6, 5];
      return `./assets/folder_c${mix[idx % mix.length]}.webp`;
    }
    return `./assets/folder_c${state.settings.folderSingleColorIndex}.webp`;
  };

  return (
    <>
      <div
        className={`wd-mac-menubar ${isNight ? 'night' : ''}`}
        onMouseEnter={() => onUiHover(true)}
        onMouseLeave={() => onUiHover(false)}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <svg width="11" height="13" viewBox="0 0 14 17" fill="currentColor" aria-hidden="true">
              <path d="M11.6 9.1c0-2 1.6-3 1.7-3.1-.9-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.4.7-3 .7-.6 0-1.6-.7-2.6-.7-1.3 0-2.6.8-3.3 2-1.4 2.4-.4 6 1 8 .7 1 1.5 2 2.5 2 1 0 1.4-.6 2.6-.6 1.2 0 1.5.6 2.6.6 1.1 0 1.8-1 2.4-1.9.8-1.1 1.1-2.2 1.1-2.3-.1 0-2.1-.8-2.1-3.1ZM9.6 3.2c.6-.7 1-1.7.9-2.7-.8 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6.9.1 1.9-.5 2.5-1.2Z" />
            </svg>
            Finder
          </span>
          <span>File</span>
          <span>Edit</span>
          <span>View</span>
          <span>Go</span>
          <span>Window</span>
          <span>Help</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {state.paused && (
            <span
              style={{
                fontSize: 11,
                padding: '1px 8px',
                borderRadius: 999,
                background: 'var(--lamp)',
                color: 'var(--ink)',
                border: '1.5px solid var(--ink)',
                fontWeight: 700,
              }}
            >
              ⏸ {t.pausedBadge}
            </span>
          )}

          {/* WoollyDesk Cloud-and-Sun Menu Bar Icon (1:1 SVG from home.html!) */}
          <button
            ref={btnRef}
            type="button"
            className={`wd-menubar-cloud-btn ${open ? 'active' : ''}`}
            onClick={() => setOpen((v) => !v)}
            title="WoollyDesk"
          >
            <svg width="22" height="18" viewBox="0 0 30 24" aria-hidden="true">
              <circle
                cx="9"
                cy="8"
                r="4.6"
                fill="#F6CF6A"
                stroke="#3A2F2A"
                strokeWidth="1.8"
              />
              <path
                d="M8 20.5h15a4.3 4.3 0 0 0 .4-8.6 6 6 0 0 0-11.5 1.2A3.7 3.7 0 0 0 8 20.5Z"
                fill="#FBF8F1"
                stroke="#3A2F2A"
                strokeWidth="1.8"
              />
            </svg>
            <span>{t.farm}</span>
          </button>

          <span style={{ fontVariantNumeric: 'tabular-nums' }}>{clockText}</span>
        </div>
      </div>

      {/* Simulated Mac Desktop Folders */}
      <div
        className="wd-sim-folders"
        onMouseEnter={() => onUiHover(true)}
        onMouseLeave={() => onUiHover(false)}
      >
        {folderNames.map((fn, idx) => (
          <div
            key={fn}
            className={`wd-sim-folder ${isNight ? 'night' : ''}`}
            title="Mac Desktop Folder (click pass-through demo)"
          >
            <img src={getFolderImg(idx)} alt={fn} />
            <span>{fn}</span>
          </div>
        ))}
      </div>

      {/* Cloud Menu Dropdown */}
      {open && (
        <div
          ref={popRef}
          className="wd-cloud-popover"
          onMouseEnter={() => onUiHover(true)}
          onMouseLeave={() => onUiHover(false)}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '4px 8px 6px',
            }}
          >
            <span style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 14 }}>
              WoollyDesk · 🐑 {state.sheep.length}
            </span>
            <button
              type="button"
              className="wd-sc-btn primary"
              style={{ height: 25, fontSize: 11.5 }}
              onClick={onTogglePause}
            >
              {state.paused ? `▶ ${t.resume}` : `⏸ ${t.pause}`}
            </button>
          </div>

          <div className="wd-pop-sep" />

          <button
            type="button"
            className="wd-pop-item"
            onClick={() => {
              onOpenShopTab('farm');
              setOpen(false);
            }}
          >
            <span>🐑 {t.farm}</span>
            <span style={{ fontSize: 11.5, color: 'var(--ink-soft)' }}>
              🪙 {state.coins}
            </span>
          </button>
          <button
            type="button"
            className="wd-pop-item"
            onClick={() => {
              onOpenShopTab('garden');
              setOpen(false);
            }}
          >
            <span>🌸 {t.garden}</span>
            <span style={{ fontSize: 11.5, color: 'var(--ink-soft)' }}>
              🌱 {state.flowerSeeds ?? 0}
            </span>
          </button>
          <button
            type="button"
            className="wd-pop-item"
            onClick={() => {
              onOpenShopTab('buildings');
              setOpen(false);
            }}
          >
            <span>🏡 {t.shop}</span>
          </button>
          <button
            type="button"
            className="wd-pop-item"
            onClick={() => {
              onOpenShopTab('trade');
              setOpen(false);
            }}
          >
            <span>🧶 {t.trade}</span>
            <span style={{ fontSize: 11.5, color: 'var(--ink-soft)' }}>
              ☁️ {state.lightWool + state.darkWool}
            </span>
          </button>
          <button
            type="button"
            className="wd-pop-item"
            onClick={() => {
              onOpenShopTab('landscape');
              setOpen(false);
            }}
          >
            <span>🪵 {t.build}</span>
          </button>

          {attentionSheep.length > 0 && (
            <>
              <div className="wd-pop-sep" />
              <div style={{ padding: '2px 10px', fontSize: 11, fontWeight: 800, color: '#C85A32' }}>
                ! {t.needsAttention}
              </div>
              {attentionSheep.map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  className="wd-pop-item"
                  onClick={() => {
                    onFocusSheep(sh.id);
                    setOpen(false);
                  }}
                >
                  <span>🐑 {sh.name}</span>
                  <span style={{ color: '#C85A32' }}>!</span>
                </button>
              ))}
            </>
          )}

          <div className="wd-pop-sep" />

          {/* Quick Weather / Season / Time selectors */}
          <div style={{ padding: '4px 8px', display: 'grid', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>{t.weatherLabel}</span>
              <select
                className="wd-mac-select"
                style={{ height: 24, fontSize: 11.5 }}
                value={state.settings.weatherOverride}
                onChange={(e) =>
                  onUpdateSettings({ weatherOverride: e.target.value as WeatherSetting })
                }
              >
                <option value="auto">{t.auto}</option>
                <option value="sunny">{t.w_sunny}</option>
                <option value="cloudy">{t.w_cloudy}</option>
                <option value="rain">{t.w_rain}</option>
                <option value="storm">{t.w_storm}</option>
                <option value="snow">{t.w_snow}</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>{t.seasonLabel}</span>
              <select
                className="wd-mac-select"
                style={{ height: 24, fontSize: 11.5 }}
                value={state.settings.seasonOverride}
                onChange={(e) =>
                  onUpdateSettings({ seasonOverride: e.target.value as SeasonSetting })
                }
              >
                <option value="auto">{t.auto}</option>
                <option value="spring">{t.s_spring}</option>
                <option value="summer">{t.s_summer}</option>
                <option value="autumn">{t.s_autumn}</option>
                <option value="winter">{t.s_winter}</option>
              </select>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>{t.timeOfDayLabel}</span>
              <select
                className="wd-mac-select"
                style={{ height: 24, fontSize: 11.5 }}
                value={state.settings.timeOfDayOverride}
                onChange={(e) =>
                  onUpdateSettings({ timeOfDayOverride: e.target.value as TimeOfDaySetting })
                }
              >
                <option value="clock">{t.followClock}</option>
                <option value="day">{t.alwaysDay}</option>
                <option value="dusk">{t.dusk}</option>
                <option value="night">{t.alwaysNight}</option>
              </select>
            </div>
          </div>

          <div className="wd-pop-sep" />

          <button
            type="button"
            className="wd-pop-item"
            onClick={() =>
              onUpdateSettings({ sheepAboveIcons: !state.settings.sheepAboveIcons })
            }
          >
            <span>{t.sheepAboveIconsTitle}</span>
            <span>{state.settings.sheepAboveIcons ? '✓' : ''}</span>
          </button>

          <button
            type="button"
            className="wd-pop-item"
            onClick={() => {
              onOpenShopTab('guide');
              setOpen(false);
            }}
          >
            <span>📖 {t.guide}</span>
          </button>

          <button
            type="button"
            className="wd-pop-item"
            onClick={() => {
              onOpenSettings();
              setOpen(false);
            }}
          >
            <span>⚙️ {t.settings}</span>
          </button>

          {onQuit && (
            <>
              <div className="wd-pop-sep" />
              <button
                type="button"
                className="wd-pop-item"
                onClick={() => {
                  setOpen(false);
                  onQuit();
                }}
              >
                <span>{t.quit}</span>
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
};
