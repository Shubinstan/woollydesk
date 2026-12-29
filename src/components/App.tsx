import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { farmSound } from '../audio/soundEngine';
import { nativeBridge } from '../bridge/nativeBridge';
import { SHEEP_SHOP_PRICES, SWEATER_CATALOG } from '../data/catalog';
import { resolveLanguage, TRANSLATIONS } from '../i18n/translations';
import {
  applyOfflineCatchup,
  createInitialFarmState,
  createSheep,
  getActiveSeason,
  getActiveWeather,
  getMaxHayStorage,
  getMaxWoolStorage,
  getNightFactor,
  getWoolSellPrices,
  isDarkFleece,
  pickNewSheepName,
  tickFarmSimulation,
  uid,
} from '../simulation/farmEngine';
import { fetchRealWeather } from '../simulation/weatherService';
import {
  BuildModeAction,
  DesktopTool,
  FarmSettings,
  FarmState,
  PlacedObject,
  SheepColor,
  ShopTabId,
  SpiritCloud,
  SweaterColor,
  ToastNotice,
} from '../types/farm';
import { EdgeRoundButtons } from './EdgeRoundButtons';
import { FarmCanvas } from './FarmCanvas';
import { HangingStarsLayer } from './HangingStarsLayer';
import { MenuBarPopover } from './MenuBarPopover';
import { SettingsWindow } from './SettingsWindow';
import { SheepCard } from './SheepCard';
import { ShopFarmWindow } from './ShopFarmWindow';

function getInitialUrlFlags() {
  const q = new URLSearchParams(window.location.search);
  const roleParam = q.get('role');
  const panelParam = q.get('panel') as 'shop' | 'settings' | 'stars' | null;
  const tabParam = (q.get('tab') as ShopTabId | null) ?? 'farm';
  const renderRole: 'full' | 'wallpaper' | 'overlay' =
    roleParam === 'wallpaper'
      ? 'wallpaper'
      : roleParam === 'overlay'
      ? 'overlay'
      : 'full';
  return { renderRole, panelParam, tabParam };
}

export const App: React.FC = () => {
  const urlFlags = useMemo(() => getInitialUrlFlags(), []);

  const [farmState, setFarmState] = useState<FarmState>(() => {
    const saved = nativeBridge.loadFarmState();
    if (saved && Array.isArray(saved.sheep) && saved.settings) {
      if ((saved.settings.language as string) === 'ru') {
        saved.settings.language = 'system';
      }
      // Upgrade v1 layout (where starter fence/trees sat inside desktop icon margins) to safe v2 pasture!
      if ((saved.version ?? 1) < 2) {
        const freshLayout = createInitialFarmState(saved.settings);
        const migrated: FarmState = {
          ...saved,
          version: 2,
          pond: freshLayout.pond,
          fences: freshLayout.fences,
          paths: freshLayout.paths,
          grass: freshLayout.grass,
          sheep: saved.sheep.map((s) => ({
            ...s,
            x: Math.min(0.81, Math.max(0.18, s.x)),
            tx: Math.min(0.81, Math.max(0.18, s.tx)),
          })),
          objects: saved.objects.map((o) => ({
            ...o,
            x: Math.min(0.81, Math.max(0.18, o.x)),
          })),
        };
        const caughtUp = applyOfflineCatchup(migrated);
        nativeBridge.saveFarmState(caughtUp, false);
        return caughtUp;
      }
      return applyOfflineCatchup(saved);
    }
    const fresh = createInitialFarmState();
    nativeBridge.saveFarmState(fresh, false);
    return fresh;
  });

  const stateRef = useRef<FarmState>(farmState);
  stateRef.current = farmState;

  const spiritsRef = useRef<SpiritCloud[]>([]);
  const [, setRenderTick] = useState(0);

  const [activeTool, setActiveTool] = useState<DesktopTool>('hand');
  const [buildAction, setBuildAction] = useState<BuildModeAction>({ kind: 'none' });
  const [selectedSheepId, setSelectedSheepId] = useState<string | null>(null);
  const [shopOpen, setShopOpen] = useState(urlFlags.panelParam === 'shop');
  const [shopTab, setShopTab] = useState<ShopTabId>(urlFlags.tabParam);
  const [settingsOpen, setSettingsOpen] = useState(urlFlags.panelParam === 'settings');
  const [outsideClickSeq, setOutsideClickSeq] = useState(0);
  const [occluded, setOccluded] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const uiPanelsOpenRef = useRef(false);
  uiPanelsOpenRef.current = Boolean(selectedSheepId || shopOpen || settingsOpen);
  const occludedRef = useRef(false);
  occludedRef.current = occluded;

  // Click-through coordination for native overlay windows
  const entityHoverRef = useRef(false);
  const uiHoverRef = useRef(false);

  const syncClickThrough = useCallback(() => {
    if (urlFlags.renderRole !== 'overlay') return;
    const interactive =
      uiHoverRef.current ||
      entityHoverRef.current ||
      activeTool !== 'hand' ||
      buildAction.kind !== 'none';
    nativeBridge.setClickThrough(!interactive);
  }, [activeTool, buildAction.kind, urlFlags.renderRole]);

  useEffect(() => {
    syncClickThrough();
  }, [syncClickThrough]);

  const lang = resolveLanguage(farmState.settings.language);
  const t = TRANSLATIONS[lang];
  const tRef = useRef(t);
  tRef.current = t;

  const pushToast = useCallback((text: string) => {
    const notice: ToastNotice = { id: uid('toast'), text, createdAt: Date.now() };
    setToasts((prev) => [...prev.slice(-2), notice]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== notice.id));
    }, 3600);
  }, []);

  const commitMutation = useCallback((broadcast = true) => {
    const snapshot = { ...stateRef.current, lastSavedAt: Date.now() };
    setFarmState(snapshot);
    nativeBridge.saveFarmState(snapshot, broadcast);
  }, []);

  // Listen for native menu / cross-window IPC commands
  useEffect(() => {
    return nativeBridge.onCommand((cmd) => {
      if (cmd.type === 'STATE_SYNC' && cmd.payload) {
        const incoming = cmd.payload as FarmState;
        stateRef.current = incoming;
        setFarmState(incoming);
      } else if (cmd.type === 'OPEN_SHOP') {
        const tab = (cmd.payload as ShopTabId) || 'farm';
        setShopTab(tab);
        if (!urlFlags.panelParam) setShopOpen(true);
      } else if (cmd.type === 'OPEN_SETTINGS') {
        if (!urlFlags.panelParam) setSettingsOpen(true);
      } else if (cmd.type === 'TOGGLE_PAUSE') {
        stateRef.current.paused = !stateRef.current.paused;
        commitMutation(true);
      } else if (cmd.type === 'START_BUILD' && cmd.payload) {
        if (!urlFlags.panelParam) {
          setBuildAction(cmd.payload as BuildModeAction);
          setActiveTool('hand');
        }
      } else if (cmd.type === 'FOCUS_SHEEP' && typeof cmd.payload === 'string') {
        if (!urlFlags.panelParam) {
          setSelectedSheepId(cmd.payload);
        }
      } else if (cmd.type === 'SET_OCCLUDED') {
        setOccluded(Boolean(cmd.payload));
      } else if (cmd.type === 'OUTSIDE_CLICK') {
        setSelectedSheepId(null);
        setShopOpen(false);
        setSettingsOpen(false);
        setOutsideClickSeq((n) => n + 1);
      } else if (cmd.type === 'UPDATE_SETTINGS' && cmd.payload) {
        stateRef.current.settings = {
          ...stateRef.current.settings,
          ...(cmd.payload as Partial<FarmSettings>),
        };
        commitMutation(true);
      }
    });
  }, [commitMutation, urlFlags.panelParam]);

  // Escape key cancels active tool / build mode / selection / open windows
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (buildAction.kind !== 'none') setBuildAction({ kind: 'none' });
        else if (activeTool !== 'hand') setActiveTool('hand');
        else if (settingsOpen) setSettingsOpen(false);
        else if (shopOpen) setShopOpen(false);
        else if (selectedSheepId) setSelectedSheepId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTool, buildAction.kind, selectedSheepId, settingsOpen, shopOpen]);

  // Main Simulation Tick — adaptive frequency (250ms normal, 2000ms when occluded by fullscreen app)
  // Avoids unnecessary React re-renders unless an inspection card or window is open!
  useEffect(() => {
    if (urlFlags.panelParam || urlFlags.renderRole === 'wallpaper') return;

    let last = performance.now();
    let saveAccum = 0;
    let uiRefreshAccum = 0;
    let timerId = 0;

    const step = () => {
      const now = performance.now();
      const rawDt = Math.max(0.01, (now - last) / 1000);
      last = now;

      const st = stateRef.current;
      const isOcc = occludedRef.current || document.hidden;

      if (!st.paused) {
        // Step in safe <= 0.25s slices if coming back from an occluded 2s interval
        let remaining = Math.min(2.5, rawDt);
        let hadToast = false;
        const curT = tRef.current;

        while (remaining > 0.001) {
          const slice = Math.min(0.25, remaining);
          remaining -= slice;
          const ev = tickFarmSimulation(st, slice, {
            lambBorn: curT.lambBornToast,
            twinsBorn: curT.twinsBornToast,
            pairFormed: curT.pairFormedToast,
            memory: curT.memoryToast,
          });
          if (ev.newSpirits.length > 0) {
            spiritsRef.current.push(...ev.newSpirits);
          }
          if (ev.bleatLamb && !isOcc) {
            farmSound.bleat(true);
          }
          for (const msg of ev.toasts) {
            hadToast = true;
            pushToast(msg);
          }
        }

        if (st.memories.length > 100) {
          st.memories.length = 100;
        }

        saveAccum += rawDt;
        uiRefreshAccum += rawDt;

        if (saveAccum >= 25 || hadToast) {
          saveAccum = 0;
          commitMutation(true);
        } else if (uiPanelsOpenRef.current && uiRefreshAccum >= 0.5) {
          uiRefreshAccum = 0;
          setRenderTick((n) => (n + 1) % 10000);
        }
      }

      const nextDelay = st.paused ? 1000 : isOcc ? 2000 : 250;
      timerId = window.setTimeout(step, nextDelay);
    };

    timerId = window.setTimeout(step, 250);
    const onBeforeUnload = () => nativeBridge.saveFarmState(stateRef.current, false);
    window.addEventListener('pagehide', onBeforeUnload);

    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('pagehide', onBeforeUnload);
    };
  }, [commitMutation, pushToast, urlFlags.panelParam, urlFlags.renderRole]);

  // Sync audio & native environment (window levels, folder icons, desktop wallpaper)
  const season = getActiveSeason(farmState);
  const weather = getActiveWeather(farmState, season);
  const nightFactor = getNightFactor(farmState);
  const isNight = nightFactor > 0.55;

  useEffect(() => {
    if (urlFlags.panelParam || urlFlags.renderRole === 'wallpaper') return;

    farmSound.configure({
      ambientEnabled: farmState.settings.ambientSoundEnabled,
      toolEnabled: farmState.settings.toolSoundsEnabled,
      volume: farmState.settings.soundVolume,
      paused: farmState.paused,
    });

    const raining = weather === 'rain' || weather === 'storm';
    const snowing = weather === 'snow';
    farmSound.setAmbience({
      rain: raining,
      wind: snowing || (season === 'winter' && !raining),
      crickets: isNight && !raining && !snowing,
      meadow: !isNight && !raining && !snowing,
    });

    nativeBridge.syncDesktopEnvironment({
      settings: farmState.settings,
      season,
      isNight,
      paused: farmState.paused,
    });
  }, [farmState.paused, farmState.settings, isNight, season, urlFlags.panelParam, urlFlags.renderRole, weather]);

  // Periodic Open-Meteo real weather refresh
  useEffect(() => {
    if (urlFlags.panelParam || !farmState.settings.realWeatherEnabled) return;
    let cancelled = false;

    const pull = async () => {
      const data = await fetchRealWeather(stateRef.current.settings.cityQuery);
      if (!cancelled && data) {
        stateRef.current.liveWeather = data;
        commitMutation(true);
      }
    };

    const age = Date.now() - (farmState.liveWeather?.fetchedAt ?? 0);
    if (!farmState.liveWeather || age > 20 * 60 * 1000) {
      pull();
    }
    const timer = window.setInterval(pull, 25 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [
    commitMutation,
    farmState.liveWeather,
    farmState.settings.realWeatherEnabled,
    urlFlags.panelParam,
  ]);

  // ── User Actions ──
  const updateSettings = useCallback(
    (patch: Partial<FarmSettings>) => {
      stateRef.current.settings = { ...stateRef.current.settings, ...patch };
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleApplyCity = useCallback(
    async (city: string) => {
      stateRef.current.settings = {
        ...stateRef.current.settings,
        cityQuery: city,
        realWeatherEnabled: true,
      };
      const live = await fetchRealWeather(city);
      if (live) {
        stateRef.current.liveWeather = live;
      }
      commitMutation(true);
    },
    [commitMutation]
  );

  const handlePetSheep = useCallback(
    (sheepId: string) => {
      const sh = stateRef.current.sheep.find((s) => s.id === sheepId);
      if (!sh) return;
      sh.hopTimer = 0.62;
      sh.activity = 'happy';
      sh.stateTimer = 1.4;
      sh.happiness = Math.min(100, sh.happiness + 8);
      sh.moodBubble = '♥';
      sh.moodBubbleTimer = 2.6;
      farmSound.chime();
      farmSound.bleat(sh.ageYears < 1);
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleShearSheep = useCallback(
    (sheepId: string) => {
      const st = stateRef.current;
      const sh = st.sheep.find((s) => s.id === sheepId);
      if (!sh || sh.ageYears < 1 || sh.wool < 50) return;

      const maxWool = getMaxWoolStorage(st.objects);
      const currentWool = st.lightWool + st.darkWool;
      if (currentWool >= maxWool) {
        pushToast(tRef.current.storageFull);
        return;
      }

      const amount = Math.min(maxWool - currentWool, sh.wool >= 85 ? 5 : 3);
      if (isDarkFleece(sh.color)) st.darkWool += amount;
      else st.lightWool += amount;
      st.totalWoolCollected += amount;

      sh.wool = 8;
      sh.hopTimer = 0.5;
      sh.happiness = Math.min(100, sh.happiness + 5);
      farmSound.snip();
      farmSound.bleat(false);
      commitMutation(true);
    },
    [commitMutation, pushToast]
  );

  const handleCycleSweater = useCallback(
    (sheepId: string) => {
      const st = stateRef.current;
      const sh = st.sheep.find((s) => s.id === sheepId);
      if (!sh || sh.ageYears < 1) return;
      const options: Array<SweaterColor | null> = [null, ...st.unlockedSweaters];
      const idx = options.indexOf(sh.sweater);
      sh.sweater = options[(idx + 1) % options.length];
      sh.hopTimer = 0.52;
      farmSound.chime();
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleGiveTreat = useCallback(
    (sheepId: string) => {
      const st = stateRef.current;
      const sh = st.sheep.find((s) => s.id === sheepId);
      if (!sh || st.herbalTreats <= 0) return;
      st.herbalTreats -= 1;
      sh.health = 100;
      sh.food = Math.min(100, sh.food + 35);
      sh.water = Math.min(100, sh.water + 35);
      sh.happiness = 100;
      sh.neglectSeconds = 0;
      sh.hopTimer = 0.6;
      sh.moodBubble = '♥';
      sh.moodBubbleTimer = 3.5;
      farmSound.chime();
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleRenameSheep = useCallback(
    (sheepId: string, newName: string) => {
      const sh = stateRef.current.sheep.find((s) => s.id === sheepId);
      if (!sh) return;
      sh.name = newName;
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleClickObject = useCallback(
    (obj: PlacedObject) => {
      const st = stateRef.current;
      if (obj.itemId === 'waterTrough') {
        obj.frozen = false;
        obj.supply = 100;
        commitMutation(true);
      } else if (obj.itemId === 'hayFeeder') {
        if (st.hayStored > 0 && (obj.supply ?? 0) < 20) {
          const take = Math.min(20 - (obj.supply ?? 0), st.hayStored);
          obj.supply = (obj.supply ?? 0) + take;
          st.hayStored -= take;
          commitMutation(true);
        }
      }
    },
    [commitMutation]
  );

  const handleSellWool = useCallback(
    (kind: 'light' | 'dark' | 'all') => {
      const st = stateRef.current;
      const prices = getWoolSellPrices(st.objects);
      let earned = 0;
      if (kind === 'light' || kind === 'all') {
        earned += st.lightWool * prices.light;
        st.lightWool = 0;
      }
      if (kind === 'dark' || kind === 'all') {
        earned += st.darkWool * prices.dark;
        st.darkWool = 0;
      }
      if (earned > 0) {
        st.coins += earned;
        farmSound.coin();
        commitMutation(true);
      }
    },
    [commitMutation]
  );

  const handleBuyHay = useCallback(() => {
    const st = stateRef.current;
    const maxHay = getMaxHayStorage(st.objects);
    if (st.coins < 12 || st.hayStored >= maxHay) return;
    st.coins -= 12;
    st.hayStored = Math.min(maxHay, st.hayStored + 10);
    farmSound.coin();
    commitMutation(true);
  }, [commitMutation]);

  const handleBuyTreat = useCallback(() => {
    const st = stateRef.current;
    if (st.coins < 15) return;
    st.coins -= 15;
    st.herbalTreats += 1;
    farmSound.coin();
    commitMutation(true);
  }, [commitMutation]);

  const handleAdoptSheep = useCallback(
    (color: SheepColor) => {
      const st = stateRef.current;
      const price = SHEEP_SHOP_PRICES[color].coins;
      if (st.coins < price || st.sheep.length >= st.settings.populationLimit) return;
      st.coins -= price;
      const name = pickNewSheepName(st.sheep);
      const newcomer = createSheep({
        name,
        color,
        gender: Math.random() < 0.5 ? 'ewe' : 'ram',
        ageYears: 1.05,
        x: 0.45 + (Math.random() - 0.5) * 0.12,
        y: 0.68 + (Math.random() - 0.5) * 0.1,
        wool: 65,
      });
      newcomer.hopTimer = 0.62;
      st.sheep.push(newcomer);
      farmSound.coin();
      farmSound.bleat(false);
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleBuySweater = useCallback(
    (color: SweaterColor) => {
      const st = stateRef.current;
      const item = SWEATER_CATALOG.find((s) => s.color === color);
      if (!item || st.coins < item.priceCoins || st.unlockedSweaters.includes(color)) return;
      st.coins -= item.priceCoins;
      st.unlockedSweaters.push(color);
      farmSound.coin();
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleBuyStars = useCallback(
    (ukrainian: boolean) => {
      const st = stateRef.current;
      const cost = ukrainian ? 45 : 40;
      if (st.coins < cost) return;
      st.coins -= cost;
      if (ukrainian) {
        st.unlockedUkStars = true;
        st.settings.starStyle = 'ukrainian';
      } else {
        st.unlockedStars = true;
        st.settings.starStyle = 'classic';
      }
      st.settings.hangingStarsEnabled = true;
      farmSound.chime();
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleOpenShopTab = useCallback((tab: ShopTabId) => {
    setShopTab(tab);
    setSettingsOpen(false);
    if (!nativeBridge.requestFloatingPanel('shop', tab)) {
      setShopOpen(true);
    }
  }, []);

  const handleOpenSettings = useCallback(() => {
    setShopOpen(false);
    if (!nativeBridge.requestFloatingPanel('settings')) {
      setSettingsOpen(true);
    }
  }, []);

  const handleStartBuild = useCallback(
    (act: BuildModeAction) => {
      if (urlFlags.panelParam === 'shop') {
        nativeBridge.broadcastCommand('START_BUILD', act);
        window.close();
        return;
      }
      setBuildAction(act);
      setActiveTool('hand');
    },
    [urlFlags.panelParam]
  );

  const handleResetFarm = useCallback(() => {
    const fresh = createInitialFarmState(stateRef.current.settings);
    stateRef.current = fresh;
    setSelectedSheepId(null);
    commitMutation(true);
  }, [commitMutation]);

  // ── Standalone Panel Window Modes (when opened as separate native OS window) ──
  if (urlFlags.panelParam === 'shop') {
    return (
      <ShopFarmWindow
        state={farmState}
        activeTab={shopTab}
        standalone
        t={t}
        onSelectTab={setShopTab}
        onClose={() => window.close()}
        onSellWool={handleSellWool}
        onBuyHay={handleBuyHay}
        onBuyTreat={handleBuyTreat}
        onAdoptSheep={handleAdoptSheep}
        onBuySweater={handleBuySweater}
        onBuyStars={handleBuyStars}
        onStartBuild={handleStartBuild}
        onFocusSheep={(id) => {
          nativeBridge.broadcastCommand('FOCUS_SHEEP', id);
        }}
        onUiHover={() => {}}
      />
    );
  }

  if (urlFlags.panelParam === 'settings') {
    return (
      <SettingsWindow
        settings={farmState.settings}
        liveWeather={farmState.liveWeather}
        standalone
        t={t}
        onUpdateSettings={updateSettings}
        onApplyCityWeather={handleApplyCity}
        onResetFarm={handleResetFarm}
        onClose={() => window.close()}
        onUiHover={() => {}}
      />
    );
  }

  if (urlFlags.panelParam === 'stars') {
    return (
      <HangingStarsLayer
        layer="over"
        styleKind={farmState.settings.starStyle}
        colorIndex={farmState.settings.starColorIndex}
        isNight={isNight}
        onUiHover={(h) => nativeBridge.setClickThrough(!h)}
      />
    );
  }

  const selectedSheep = selectedSheepId
    ? farmState.sheep.find((s) => s.id === selectedSheepId) ?? null
    : null;

  const isWebSimulator = urlFlags.renderRole === 'full' && !nativeBridge.isNativeDesktop();

  return (
    <div className="wd-root">
      <FarmCanvas
        stateRef={stateRef}
        spiritsRef={spiritsRef}
        renderRole={urlFlags.renderRole}
        occluded={occluded}
        activeTool={activeTool}
        buildAction={buildAction}
        selectedSheepId={selectedSheepId}
        onSelectSheep={(id) => setSelectedSheepId(id)}
        onPetSheep={handlePetSheep}
        onShearSheep={(id) => handleShearSheep(id)}
        onClickObject={(obj) => handleClickObject(obj)}
        onStateMutated={() => commitMutation(true)}
        onHoverInteractiveChange={(interactive) => {
          entityHoverRef.current = interactive;
          syncClickThrough();
        }}
        onPushToast={pushToast}
      />

      {/* Top Menu Bar & Folders in Web/Mac Simulator mode */}
      {isWebSimulator && (
        <MenuBarPopover
          state={farmState}
          season={season}
          isNight={isNight}
          showMacBar
          t={t}
          onOpenShopTab={handleOpenShopTab}
          onOpenSettings={handleOpenSettings}
          onTogglePause={() => {
            stateRef.current.paused = !stateRef.current.paused;
            commitMutation(true);
          }}
          onUpdateSettings={updateSettings}
          onFocusSheep={(id) => setSelectedSheepId(id)}
          onUiHover={(h) => {
            uiHoverRef.current = h;
            syncClickThrough();
          }}
        />
      )}

      {/* Hanging Desktop Stars */}
      {urlFlags.renderRole !== 'wallpaper' && farmState.settings.hangingStarsEnabled && (
        <HangingStarsLayer
          layer={farmState.settings.starsHangLayer}
          styleKind={farmState.settings.starStyle}
          colorIndex={farmState.settings.starColorIndex}
          isNight={isNight}
          topOffsetPx={isWebSimulator ? 28 : 0}
          onUiHover={(h) => {
            uiHoverRef.current = h;
            syncClickThrough();
          }}
        />
      )}

      {/* Two Draggable Round Desktop Buttons (Home & Tools) */}
      {urlFlags.renderRole !== 'wallpaper' && farmState.settings.showRoundButtons && (
        <EdgeRoundButtons
          edge={farmState.settings.buttonsEdge}
          yRatio={farmState.settings.buttonsYRatio}
          activeTool={activeTool}
          closeSignal={outsideClickSeq}
          t={t}
          onSelectTool={(tl) => {
            setActiveTool(tl);
            setBuildAction({ kind: 'none' });
            setShopOpen(false);
            setSettingsOpen(false);
          }}
          onOpenShopTab={handleOpenShopTab}
          onOpenSettings={handleOpenSettings}
          onDockPositionChange={(edge, yRatio) =>
            updateSettings({ buttonsEdge: edge, buttonsYRatio: yRatio })
          }
          onUiHover={(h) => {
            uiHoverRef.current = h;
            syncClickThrough();
          }}
        />
      )}

      {/* Active Build / Tool Banner */}
      {urlFlags.renderRole !== 'wallpaper' &&
        (buildAction.kind !== 'none' || activeTool !== 'hand') && (
          <div
            className="wd-build-bar"
            onMouseEnter={() => {
              uiHoverRef.current = true;
              syncClickThrough();
            }}
            onMouseLeave={() => {
              uiHoverRef.current = false;
              syncClickThrough();
            }}
          >
            <span>
              {buildAction.kind === 'place'
                ? t.buildHintPlace
                : buildAction.kind === 'fence'
                ? t.buildHintFence
                : buildAction.kind === 'path'
                ? t.buildHintPath
                : buildAction.kind === 'erase'
                ? t.buildHintErase
                : `${t.tools}: ${
                    activeTool === 'shears'
                      ? t.toolShears
                      : activeTool === 'scythe'
                      ? t.toolScythe
                      : activeTool === 'broom'
                      ? t.toolBroom
                      : t.toolShovel
                  }`}
            </span>
            <button
              type="button"
              className="wd-sc-btn primary"
              onClick={() => {
                setBuildAction({ kind: 'none' });
                setActiveTool('hand');
              }}
            >
              {t.doneBuilding}
            </button>
          </div>
        )}

      {/* Sheep Inspection Card (1:1 shot_3.webp!) */}
      {urlFlags.renderRole !== 'wallpaper' && selectedSheep && (
        <SheepCard
          sheep={selectedSheep}
          allSheep={farmState.sheep}
          unlockedSweaters={farmState.unlockedSweaters}
          herbalTreats={farmState.herbalTreats}
          t={t}
          onPet={() => handlePetSheep(selectedSheep.id)}
          onShear={() => handleShearSheep(selectedSheep.id)}
          onCycleSweater={() => handleCycleSweater(selectedSheep.id)}
          onGiveTreat={() => handleGiveTreat(selectedSheep.id)}
          onRename={(nm) => handleRenameSheep(selectedSheep.id, nm)}
          onClose={() => setSelectedSheepId(null)}
          onUiHover={(h) => {
            uiHoverRef.current = h;
            syncClickThrough();
          }}
        />
      )}

      {/* Inline Draggable Shop / Farm / Guide Window */}
      {shopOpen && (
        <ShopFarmWindow
          state={farmState}
          activeTab={shopTab}
          t={t}
          onSelectTab={setShopTab}
          onClose={() => {
            setShopOpen(false);
            uiHoverRef.current = false;
            syncClickThrough();
          }}
          onSellWool={handleSellWool}
          onBuyHay={handleBuyHay}
          onBuyTreat={handleBuyTreat}
          onAdoptSheep={handleAdoptSheep}
          onBuySweater={handleBuySweater}
          onBuyStars={handleBuyStars}
          onStartBuild={handleStartBuild}
          onFocusSheep={(id) => {
            setSelectedSheepId(id);
            setShopOpen(false);
          }}
          onUiHover={(h) => {
            uiHoverRef.current = h;
            syncClickThrough();
          }}
        />
      )}

      {/* Inline Draggable Grouped Settings Window */}
      {settingsOpen && (
        <SettingsWindow
          settings={farmState.settings}
          liveWeather={farmState.liveWeather}
          t={t}
          onUpdateSettings={updateSettings}
          onApplyCityWeather={handleApplyCity}
          onResetFarm={handleResetFarm}
          onClose={() => {
            setSettingsOpen(false);
            uiHoverRef.current = false;
            syncClickThrough();
          }}
          onUiHover={(h) => {
            uiHoverRef.current = h;
            syncClickThrough();
          }}
        />
      )}

      {/* Story Toast Notifications ("Twins are born: ...") */}
      {toasts.length > 0 && (
        <div className="wd-toast-stack">
          {toasts.map((notice) => (
            <div key={notice.id} className="wd-story-toast">
              {notice.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
