import React, { useEffect, useRef, useState } from 'react';
import { FOLDER_PALETTE, STAR_SWATCHES } from '../data/catalog';
import { TranslationDict } from '../i18n/translations';
import {
  FarmSettings,
  LanguageCode,
  LifePace,
  LiveWeatherData,
  SeasonSetting,
  TimeOfDaySetting,
  WeatherSetting,
} from '../types/farm';

interface SettingsWindowProps {
  settings: FarmSettings;
  liveWeather: LiveWeatherData | null;
  standalone?: boolean;
  t: TranslationDict;
  onUpdateSettings: (patch: Partial<FarmSettings>) => void;
  onApplyCityWeather: (city: string) => void;
  onResetFarm: () => void;
  onClose: () => void;
  onUiHover: (hover: boolean) => void;
}

export const SettingsWindow: React.FC<SettingsWindowProps> = ({
  settings,
  liveWeather,
  standalone = false,
  t,
  onUpdateSettings,
  onApplyCityWeather,
  onResetFarm,
  onClose,
  onUiHover,
}) => {
  const [pos, setPos] = useState({ x: 180, y: 54 });
  const [cityDraft, setCityDraft] = useState(settings.cityQuery);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const winRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ dragging: boolean; ox: number; oy: number }>({
    dragging: false,
    ox: 0,
    oy: 0,
  });

  // Close Settings when clicking anywhere outside the window!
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

  const Toggle = ({
    on,
    onChange,
  }: {
    on: boolean;
    onChange: (next: boolean) => void;
  }) => (
    <button
      type="button"
      className={`wd-toggle ${on ? 'on' : ''}`}
      aria-pressed={on}
      onClick={() => onChange(!on)}
    />
  );

  return (
    <div
      ref={winRef}
      className={`wd-floating-win wd-settings-win ${standalone ? 'standalone' : ''}`}
      style={
        standalone
          ? undefined
          : {
              left: `${pos.x}px`,
              top: `${pos.y}px`,
              width: 'min(490px, calc(100vw - 40px))',
              height: 'min(620px, calc(100vh - 80px))',
            }
      }
      onMouseEnter={() => onUiHover(true)}
      onMouseLeave={() => onUiHover(false)}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Titlebar */}
      <div
        className="wd-win-titlebar"
        style={{ background: '#B9BCB5', borderBottomColor: 'rgba(0,0,0,0.12)' }}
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
        <div style={{ fontWeight: 700, fontSize: 14, color: '#2B2B2B' }}>
          {t.settingsTitle}
        </div>
        <div style={{ width: 42 }} />
      </div>

      {/* Grouped Cards Body (1:1 ui_settings.webp!) */}
      <div className="wd-settings-scroll">
        {/* 0. Language */}
        <div className="wd-set-card">
          <div className="wd-set-header">🌐 {t.secLanguage}</div>
          <div className="wd-set-row">
            <div className="wd-set-label-title">{t.langLabel}</div>
            <select
              className="wd-mac-select"
              value={settings.language}
              onChange={(e) =>
                onUpdateSettings({ language: e.target.value as LanguageCode })
              }
            >
              <option value="system">{t.langSystem}</option>
              <option value="uk">Українська</option>
              <option value="pl">Polski</option>
              <option value="en">English</option>
              <option value="ru">Русский</option>
            </select>
          </div>
        </div>

        {/* 1. Weather and time */}
        <div className="wd-set-card">
          <div className="wd-set-header">⛅ {t.secWeatherTime}</div>
          <div className="wd-set-row">
            <div>
              <div className="wd-set-label-title">{t.realWeatherTitle}</div>
              <div className="wd-set-label-sub">{t.realWeatherSub}</div>
            </div>
            <Toggle
              on={settings.realWeatherEnabled}
              onChange={(v) => onUpdateSettings({ realWeatherEnabled: v })}
            />
          </div>

          <form
            className="wd-city-row"
            onSubmit={(e) => {
              e.preventDefault();
              onApplyCityWeather(cityDraft);
            }}
          >
            <input
              type="text"
              className="wd-city-input"
              placeholder={t.cityPlaceholder}
              value={cityDraft}
              onChange={(e) => setCityDraft(e.target.value)}
            />
            <button type="submit" className="wd-mac-pill-btn">
              {t.applyBtn}
            </button>
          </form>

          {liveWeather && (
            <div className="wd-set-label-sub">
              {t[`w_${liveWeather.weather}` as keyof TranslationDict] as string} ·{' '}
              {liveWeather.temperatureC}°C · {liveWeather.locationLabel} · Open-Meteo
            </div>
          )}

          <div className="wd-set-divider" />

          <div className="wd-set-row">
            <div className="wd-set-label-title">{t.weatherLabel}</div>
            <select
              className="wd-mac-select"
              value={settings.weatherOverride}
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

          <div className="wd-set-row">
            <div className="wd-set-label-title">{t.seasonLabel}</div>
            <select
              className="wd-mac-select"
              value={settings.seasonOverride}
              onChange={(e) =>
                onUpdateSettings({ seasonOverride: e.target.value as SeasonSetting })
              }
            >
              <option value="auto">{t.autoCalendar}</option>
              <option value="spring">{t.s_spring}</option>
              <option value="summer">{t.s_summer}</option>
              <option value="autumn">{t.s_autumn}</option>
              <option value="winter">{t.s_winter}</option>
            </select>
          </div>

          <div className="wd-set-row">
            <div className="wd-set-label-title">{t.timeOfDayLabel}</div>
            <select
              className="wd-mac-select"
              value={settings.timeOfDayOverride}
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

        {/* 2. Desktop */}
        <div className="wd-set-card">
          <div className="wd-set-header">🖥️ {t.secDesktop}</div>

          <div className="wd-set-row">
            <div>
              <div className="wd-set-label-title">{t.sheepAboveIconsTitle}</div>
              <div className="wd-set-label-sub">{t.sheepAboveIconsSub}</div>
            </div>
            <Toggle
              on={settings.sheepAboveIcons}
              onChange={(v) => onUpdateSettings({ sheepAboveIcons: v })}
            />
          </div>

          <div className="wd-set-row">
            <div>
              <div className="wd-set-label-title">{t.roundButtonsTitle}</div>
              <div className="wd-set-label-sub">{t.roundButtonsSub}</div>
            </div>
            <Toggle
              on={settings.showRoundButtons}
              onChange={(v) => onUpdateSettings({ showRoundButtons: v })}
            />
          </div>

          <div className="wd-set-row">
            <div>
              <div className="wd-set-label-title">{t.autumnLeavesIconsTitle}</div>
              <div className="wd-set-label-sub">{t.autumnLeavesIconsSub}</div>
            </div>
            <Toggle
              on={settings.autumnLeavesOnIcons}
              onChange={(v) => onUpdateSettings({ autumnLeavesOnIcons: v })}
            />
          </div>

          <div className="wd-set-row">
            <div className="wd-set-label-title">{t.showNamesHoverTitle}</div>
            <Toggle
              on={settings.showNamesOnHover}
              onChange={(v) => onUpdateSettings({ showNamesOnHover: v })}
            />
          </div>

          <div className="wd-set-row">
            <div className="wd-set-label-title">{t.showMoodBubblesTitle}</div>
            <Toggle
              on={settings.showMoodBubbles}
              onChange={(v) => onUpdateSettings({ showMoodBubbles: v })}
            />
          </div>

          <div className="wd-set-divider" />
          <div className="wd-set-label-sub">{t.sonomaTip}</div>
        </div>

        {/* 3. Hanging stars */}
        <div className="wd-set-card">
          <div className="wd-set-header">⭐ {t.secHangingStars}</div>

          <div className="wd-set-row">
            <div>
              <div className="wd-set-label-title">{t.starsUnderBarTitle}</div>
              <div className="wd-set-label-sub">{t.starsUnderBarSub}</div>
            </div>
            <Toggle
              on={settings.hangingStarsEnabled}
              onChange={(v) => onUpdateSettings({ hangingStarsEnabled: v })}
            />
          </div>

          <div className="wd-set-row">
            <div className="wd-set-label-title">{t.starsHangLabel}</div>
            <div className="wd-mac-segmented">
              <button
                type="button"
                className={settings.starsHangLayer === 'behind' ? 'active' : ''}
                onClick={() => onUpdateSettings({ starsHangLayer: 'behind' })}
              >
                {t.behindWindows}
              </button>
              <button
                type="button"
                className={settings.starsHangLayer === 'over' ? 'active' : ''}
                onClick={() => onUpdateSettings({ starsHangLayer: 'over' })}
              >
                {t.overWindows}
              </button>
            </div>
          </div>

          <div className="wd-set-row">
            <div className="wd-set-label-title">{t.starStyleLabel}</div>
            <div className="wd-mac-segmented">
              <button
                type="button"
                className={settings.starStyle === 'classic' ? 'active' : ''}
                onClick={() => onUpdateSettings({ starStyle: 'classic' })}
              >
                {t.starClassic}
              </button>
              <button
                type="button"
                className={settings.starStyle === 'ukrainian' ? 'active' : ''}
                onClick={() => onUpdateSettings({ starStyle: 'ukrainian' })}
              >
                {t.starUkrainian}
              </button>
            </div>
          </div>

          <div className="wd-set-divider" />

          <div className="wd-set-row">
            <div className="wd-set-label-title">{t.starColorLabel}</div>
            <button
              type="button"
              className="wd-mac-pill-btn"
              style={
                settings.starColorIndex === 'mixed'
                  ? { boxShadow: '0 0 0 2px var(--sage-toggle)' }
                  : undefined
              }
              onClick={() => onUpdateSettings({ starColorIndex: 'mixed' })}
            >
              ✨ {t.mixed}
            </button>
          </div>

          <div className="wd-swatch-row">
            {STAR_SWATCHES.map((sw) => (
              <button
                key={sw.id}
                type="button"
                className={`wd-color-swatch ${
                  settings.starColorIndex === sw.id ? 'active' : ''
                }`}
                style={{ background: sw.hex }}
                onClick={() => onUpdateSettings({ starColorIndex: sw.id })}
              />
            ))}
          </div>
        </div>

        {/* 4. Desktop folders */}
        <div className="wd-set-card">
          <div className="wd-set-header">📁 {t.secFolders}</div>

          <div className="wd-set-row">
            <div>
              <div className="wd-set-label-title">{t.farmFoldersTitle}</div>
              <div className="wd-set-label-sub">{t.farmFoldersSub}</div>
            </div>
            <Toggle
              on={settings.farmFoldersEnabled}
              onChange={(v) => onUpdateSettings({ farmFoldersEnabled: v })}
            />
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="wd-mac-pill-btn"
              style={
                settings.folderColorMode === 'season'
                  ? { boxShadow: '0 0 0 2px var(--sage-toggle)' }
                  : undefined
              }
              onClick={() => onUpdateSettings({ folderColorMode: 'season' })}
            >
              🍃 {t.withSeason}
            </button>
            <button
              type="button"
              className="wd-mac-pill-btn"
              style={
                settings.folderColorMode === 'mixed'
                  ? { boxShadow: '0 0 0 2px var(--sage-toggle)' }
                  : undefined
              }
              onClick={() => onUpdateSettings({ folderColorMode: 'mixed' })}
            >
              ⊞ {t.mixed}
            </button>
          </div>

          <div className="wd-swatch-row">
            {FOLDER_PALETTE.map((fp) => (
              <button
                key={fp.id}
                type="button"
                title={fp.nameKey}
                className={`wd-color-swatch ${
                  settings.folderColorMode === 'single' &&
                  settings.folderSingleColorIndex === fp.id
                    ? 'active'
                    : ''
                }`}
                style={{ background: fp.hex }}
                onClick={() =>
                  onUpdateSettings({
                    folderColorMode: 'single',
                    folderSingleColorIndex: fp.id,
                  })
                }
              />
            ))}
          </div>
        </div>

        {/* 5. Farm life */}
        <div className="wd-set-card">
          <div className="wd-set-header">🌿 {t.secFarmLife}</div>

          <div className="wd-set-row">
            <div>
              <div className="wd-set-label-title">{t.lifePaceLabel}</div>
              <div className="wd-set-label-sub">{t.lifePaceSub}</div>
            </div>
            <select
              className="wd-mac-select"
              value={settings.lifePace}
              onChange={(e) =>
                onUpdateSettings({ lifePace: e.target.value as LifePace })
              }
            >
              <option value="relaxed">{t.paceRelaxed}</option>
              <option value="normal">{t.paceNormal}</option>
              <option value="quick">{t.paceQuick}</option>
            </select>
          </div>

          <div className="wd-set-divider" />

          <div className="wd-set-row">
            <div className="wd-set-label-title">{t.lambsBornTitle}</div>
            <Toggle
              on={settings.lambsEnabled}
              onChange={(v) => onUpdateSettings({ lambsEnabled: v })}
            />
          </div>

          <div className="wd-set-row">
            <div className="wd-set-label-title">{t.popLimitTitle}</div>
            <input
              type="number"
              min={3}
              max={60}
              className="wd-mac-select"
              style={{ width: 72, textAlign: 'center' }}
              value={settings.populationLimit}
              onChange={(e) =>
                onUpdateSettings({
                  populationLimit: Math.min(60, Math.max(3, Number(e.target.value) || 20)),
                })
              }
            />
          </div>

          <div className="wd-set-row">
            <div>
              <div className="wd-set-label-title">{t.canPassAwayTitle}</div>
              <div className="wd-set-label-sub">{t.canPassAwaySub}</div>
            </div>
            <Toggle
              on={settings.animalsCanPassAway}
              onChange={(v) => onUpdateSettings({ animalsCanPassAway: v })}
            />
          </div>
        </div>

        {/* 6. Sound */}
        <div className="wd-set-card">
          <div className="wd-set-header">🔊 {t.secSound}</div>

          <div className="wd-set-row">
            <div>
              <div className="wd-set-label-title">{t.ambientSoundTitle}</div>
              <div className="wd-set-label-sub">{t.ambientSoundSub}</div>
            </div>
            <Toggle
              on={settings.ambientSoundEnabled}
              onChange={(v) => onUpdateSettings({ ambientSoundEnabled: v })}
            />
          </div>

          <div className="wd-set-row">
            <div>
              <div className="wd-set-label-title">{t.toolSoundsTitle}</div>
              <div className="wd-set-label-sub">{t.toolSoundsSub}</div>
            </div>
            <Toggle
              on={settings.toolSoundsEnabled}
              onChange={(v) => onUpdateSettings({ toolSoundsEnabled: v })}
            />
          </div>

          <div className="wd-set-row" style={{ gap: 10 }}>
            <span>🔉</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.soundVolume * 100)}
              onChange={(e) =>
                onUpdateSettings({ soundVolume: Number(e.target.value) / 100 })
              }
              style={{ flex: 1, accentColor: 'var(--sage-toggle)' }}
            />
            <span>🔊</span>
          </div>
        </div>

        {/* 7. Farm Reset */}
        <div className="wd-set-card">
          <div className="wd-set-header">🏠 {t.secFarmReset}</div>
          <div className="wd-set-row">
            <div>
              <div className="wd-set-label-title">{t.startNewFarmTitle}</div>
              <div className="wd-set-label-sub">{t.startNewFarmSub}</div>
            </div>
            {!confirmingReset ? (
              <button
                type="button"
                className="wd-mac-pill-btn"
                onClick={() => setConfirmingReset(true)}
              >
                {t.startOverBtn}
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="wd-mac-pill-btn"
                  style={{ background: '#D95B50', color: '#fff', borderColor: '#B84137' }}
                  onClick={() => {
                    onResetFarm();
                    setConfirmingReset(false);
                  }}
                >
                  ✓ {t.startOverBtn}
                </button>
                <button
                  type="button"
                  className="wd-mac-pill-btn"
                  onClick={() => setConfirmingReset(false)}
                >
                  {t.cancelBtn}
                </button>
              </div>
            )}
          </div>
          {confirmingReset && (
            <div className="wd-set-label-sub" style={{ color: '#A94136', fontWeight: 600 }}>
              {t.confirmResetText}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
