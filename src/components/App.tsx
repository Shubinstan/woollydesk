import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { farmSound } from '../audio/soundEngine';
import { nativeBridge } from '../bridge/nativeBridge';
import {
  ACCESSORY_CATALOG,
  canSheepWearAccessory,
  COLLECTIBLE_FLOWERS,
  SHEEP_SHOP_PRICES,
  SHOP_ITEMS,
  SWEATER_CATALOG,
} from '../data/catalog';
import { resolveLanguage, TRANSLATIONS } from '../i18n/translations';
import {
  applyOfflineCatchup,
  build25DPenFences,
  buildSmoothStarterPaths,
  canPlaceObjectAt,
  canSheepPairTogether,
  computeSmartPath,
  createInitialFarmState,
  createMelissaCat,
  createSheep,
  dropAnimalAt,
  findSafeExitSpot,
  getActiveSeason,
  getActiveWeather,
  getMaxHayStorage,
  getMaxWoolStorage,
  getNightFactor,
  getWoolSellPrices,
  isDarkFleece,
  isImmortalSheep,
  pickGardenSeedFlower,
  pickNewSheepName,
  rescueSheepFromMishap,
  ringPastureBell,
  sanitizePilesAroundStructures,
  spawnWildFlower,
  tickFarmSimulation,
  uid,
} from '../simulation/farmEngine';
import { fetchRealWeather } from '../simulation/weatherService';
import {
  BuildModeAction,
  CollectibleFlowerId,
  DesktopTool,
  FarmSettings,
  FarmState,
  PlacedObject,
  SheepAccessory,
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
    try {
      const q = new URLSearchParams(window.location.search);
      if (q.get('reset') === '1') {
        try {
          localStorage.removeItem('woollydesk_farm_state_v1');
        } catch {
          // ignore
        }
        const resetFresh = createInitialFarmState();
        nativeBridge.saveFarmState(resetFresh, false, true);
        return resetFresh;
      }

      const saved = nativeBridge.loadFarmState();
      if (saved && Array.isArray(saved.sheep) && saved.settings) {
        if ((saved.settings.language as string) === 'ru') {
          saved.settings.language = 'system';
        }
        // Smoothly upgrade saves (< v7) without losing user-placed buildings, sheep, or weather/time overrides!
        if ((saved.version ?? 1) < 7) {
          const isOnlinePagesDemo =
            typeof window !== 'undefined' &&
            !window.webkit?.messageHandlers?.woollyNative &&
            window.location.hostname.endsWith('github.io');
          const freshLayout = createInitialFarmState(saved.settings);

          // Convert untouched legacy starter static flower_0 / flower_2 at (0.505, 0.79) / (0.54, 0.82)
          // into genuine collectible wildFlowers so 100% of meadow flowers can be picked up!
          const existingObjs = (Array.isArray(saved.objects) ? saved.objects : []).filter(
            (o) =>
              !(
                (o.itemId === 'flower_0' && Math.hypot(o.x - 0.505, o.y - 0.79) < 0.03) ||
                (o.itemId === 'flower_2' && Math.hypot(o.x - 0.54, o.y - 0.82) < 0.03)
              )
          );

          for (const o of existingObjs) {
            // Strip stale performance.now() timestamps that caused rapid pulsation after reload!
            delete o.animUntil;
            if (o.itemId === 'tradingPost' && o.pendingCoins === undefined) {
              o.pendingCoins = 3;
              o.coinAccumSec = 0;
            }
            // Move starter bottom-left bush away from the pen entrance & bell
            if (
              o.itemId === 'decor_bush' &&
              Math.hypot(o.x - 0.215, o.y - 0.915) < 0.065
            ) {
              o.x = 0.138;
              o.y = 0.912;
            }
          }

          const vetObj = existingObjs.find((o) => o.itemId === 'vetClinic');
          if (!vetObj && (saved.version ?? 1) < 4) {
            existingObjs.push({
              id: uid('obj'),
              itemId: 'vetClinic',
              category: 'building',
              x: 0.34,
              y: 0.38,
            });
          }

          const gardenObj = existingObjs.find((o) => o.itemId === 'gardenPlot');
          if (!gardenObj && (saved.version ?? 1) < 4) {
            existingObjs.push({
              id: uid('obj'),
              itemId: 'gardenPlot',
              category: 'utility',
              x: 0.485,
              y: 0.445,
              gardenSlots: [
                { flowerId: 'meadow_daisy', growth: 0.85, watered: true },
                { flowerId: 'royal_lavender', growth: 0.45, watered: true },
                { flowerId: null, growth: 0, watered: false },
              ],
            });
          }

          const bellObj = existingObjs.find((o) => o.itemId === 'farmBell');
          if (!bellObj && (saved.version ?? 1) < 4) {
            existingObjs.push({
              id: uid('obj'),
              itemId: 'farmBell',
              category: 'utility',
              x: 0.348,
              y: 0.884,
            });
          } else if (bellObj) {
            const nearBush = existingObjs.some(
              (o) =>
                o.itemId === 'decor_bush' &&
                Math.hypot(o.x - bellObj.x, o.y - bellObj.y) < 0.082
            );
            if (
              nearBush ||
              Math.hypot(bellObj.x - 0.252, bellObj.y - 0.9) < 0.05 ||
              Math.hypot(bellObj.x - 0.242, bellObj.y - 0.875) < 0.05
            ) {
              bellObj.x = 0.348;
              bellObj.y = 0.884;
            }
          }

          if (
            !existingObjs.some((o) => o.itemId === 'catFoodBowl') &&
            !(saved.inventory?.catFoodBowl && saved.inventory.catFoodBowl > 0)
          ) {
            existingObjs.push({
              id: uid('obj'),
              itemId: 'catFoodBowl',
              category: 'utility',
              x: 0.446,
              y: 0.635,
              supply: 88,
            });
          }

          if (
            !existingObjs.some((o) => o.itemId === 'catWaterBowl') &&
            !(saved.inventory?.catWaterBowl && saved.inventory.catWaterBowl > 0)
          ) {
            existingObjs.push({
              id: uid('obj'),
              itemId: 'catWaterBowl',
              category: 'utility',
              x: 0.492,
              y: 0.635,
              supply: 92,
              frozen: false,
            });
          }

          const migratedSheep = saved.sheep.map((s) => ({
            ...s,
            x: Math.min(0.82, Math.max(0.17, s.x)),
            tx: Math.min(0.82, Math.max(0.17, s.tx)),
            // Ensure a single clean active outfit slot (no hidden leftover sweater under accessory)
            sweater: s.accessory ? null : s.sweater,
            mishap: null,
            mishapTimer: 0,
            shakeTimer: 0,
            dizzyTimer: 0,
            stuckTimer: 0,
            moodBubble: null,
            moodBubbleTimer: 0,
            waypoints: [],
            swimTimer: 0,
            vetVisitTimer: 0,
            vetClinicId: null,
            bandageTimer: s.bandageTimer ?? 0,
            shelterObjId: null,
            shelterTimer: 0,
            isImmortal: isImmortalSheep(s),
            isNightOwl:
              s.isNightOwl ??
              (s.name.toLowerCase() === 'biscuit' || s.personality === 'curious'),
          }));

          // Enforce Vitalii <-> Diana 100% exclusive soulmate bond & immortality!
          const vitaliiSheep = migratedSheep.find((s) =>
            ['vitalii', 'виталий', 'віталій', 'toffee'].includes(
              s.name.trim().toLowerCase()
            )
          );
          const dianaSheep = migratedSheep.find((s) =>
            ['diana', 'диана', 'діана', 'clover'].includes(s.name.trim().toLowerCase())
          );
          if (vitaliiSheep && dianaSheep) {
            vitaliiSheep.exclusivePartnerName = dianaSheep.name;
            dianaSheep.exclusivePartnerName = vitaliiSheep.name;
            vitaliiSheep.isImmortal = true;
            dianaSheep.isImmortal = true;
            vitaliiSheep.partnerId = dianaSheep.id;
            dianaSheep.partnerId = vitaliiSheep.id;
            for (const other of migratedSheep) {
              if (other.id !== vitaliiSheep.id && other.id !== dianaSheep.id) {
                if (
                  other.partnerId === vitaliiSheep.id ||
                  other.partnerId === dianaSheep.id
                ) {
                  other.partnerId = undefined;
                }
              }
            }
          }

          const upgradedFences =
            !saved.fences || ((saved.version ?? 1) < 4 && saved.fences.length <= 6)
              ? build25DPenFences()
              : saved.fences;

          const unlockedAcc = Array.from(
            new Set<SheepAccessory>([
              ...(saved.unlockedAccessories ?? []),
              'scarf_red',
              'flower_crown',
              'baby_bib',
            ])
          );

          const migrated: FarmState = {
            ...saved,
            version: 7,
            revision: (saved.revision ?? 1) + 1,
            inventory: saved.inventory ?? {},
            catFoodStored: saved.catFoodStored ?? 12,
            bellCombo: 0,
            bellBoostTimer: 0,
            settings: {
              ...saved.settings,
              animalsCanPassAway: true,
            },
            pond: freshLayout.pond,
            fences: upgradedFences,
            paths:
              !saved.paths || ((saved.version ?? 1) < 4 && saved.paths.length <= 28)
                ? buildSmoothStarterPaths()
                : saved.paths,
            flowerSeeds: saved.flowerSeeds ?? 4,
            unlockedAccessories: unlockedAcc,
            herbarium: saved.herbarium ?? { meadow_daisy: 1 },
            wildFlowers:
              saved.wildFlowers && saved.wildFlowers.length > 0
                ? saved.wildFlowers.slice(0, 2)
                : freshLayout.wildFlowers,
            weatherCycle: saved.weatherCycle ?? freshLayout.weatherCycle,
            cat: saved.cat
              ? {
                  ...saved.cat,
                  food: saved.cat.food ?? 92,
                  water: saved.cat.water ?? 92,
                  dizzyTimer: 0,
                  stuckTimer: 0,
                  pose:
                    saved.cat.pose === 'vet' || saved.cat.pose === 'house_sleep'
                      ? 'blep'
                      : saved.cat.pose,
                  moodBubble: null,
                  moodBubbleTimer: 0,
                  houseObjId: null,
                  vetClinicId: null,
                  meowCooldown: 999,
                }
              : createMelissaCat(isOnlinePagesDemo),
            sheep: migratedSheep,
            objects: existingObjs,
          };
          sanitizePilesAroundStructures(migrated);
          const caughtUp = applyOfflineCatchup(migrated);
          nativeBridge.saveFarmState(caughtUp, false, true);
          return caughtUp;
        }
        for (const o of saved.objects ?? []) {
          delete o.animUntil;
        }
        sanitizePilesAroundStructures(saved);
        return applyOfflineCatchup(saved);
    }
    } catch {
      // Fallback cleanly to fresh farm if corrupted storage encountered
    }
    const fresh = createInitialFarmState();
    nativeBridge.saveFarmState(fresh, false, true);
    return fresh;
  });

  // Authoritative mutable simulation ref — NEVER reassigned during React render body!
  const stateRef = useRef<FarmState>(farmState);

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
    const cur = stateRef.current;
    const nextSnapshot: FarmState = {
      ...cur,
      revision: (cur.revision ?? 1) + 1,
      lastSavedAt: Date.now(),
      sheep: cur.sheep.map((s) => ({ ...s })),
      cat: cur.cat ? { ...cur.cat } : undefined,
      objects: cur.objects.map((o) => ({ ...o })),
      inventory: { ...(cur.inventory ?? {}) },
    };
    stateRef.current = nextSnapshot;
    setFarmState(nextSnapshot);
    nativeBridge.saveFarmState(nextSnapshot, broadcast);
  }, []);

  // When a browser tab regains visibility, adopt any newer revision saved in localStorage
  useEffect(() => {
    if (nativeBridge.isNativeDesktop()) return;
    const onVisChange = () => {
      if (!document.hidden) {
        const latest = nativeBridge.loadLatestLocalStorageState();
        if (latest && (latest.revision ?? 0) > (stateRef.current.revision ?? 0)) {
          stateRef.current = latest;
          setFarmState({ ...latest });
        }
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, []);

  useEffect(() => {
    return nativeBridge.onCommand((cmd) => {
      if (cmd.type === 'STATE_SYNC' && cmd.payload) {
        const incoming = cmd.payload as FarmState;
        if ((incoming.revision ?? 0) >= (stateRef.current.revision ?? 0)) {
          stateRef.current = incoming;
          setFarmState({ ...incoming });
        }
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
        if (!urlFlags.panelParam) {
          commitMutation(true);
        } else {
          setFarmState({ ...stateRef.current });
        }
      }
    });
  }, [commitMutation, urlFlags.panelParam]);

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

  const simAccumRef = useRef({ saveSec: 0, uiSec: 0 });

  // Frame-synchronized 60 FPS simulation step (called directly by FarmCanvas when visible)
  // Zero autonomous animal sounds — animals ONLY vocalize when the player interacts with them!
  const handleFrameTickSimulation = useCallback(
    (dt: number) => {
      const st = stateRef.current;
      const isBrowserHidden = !nativeBridge.isNativeDesktop() && document.hidden;
      if (st.paused || isBrowserHidden) return;

      const curT = tRef.current;
      const ev = tickFarmSimulation(st, dt, {
        lambBorn: curT.lambBornToast,
        twinsBorn: curT.twinsBornToast,
        pairFormed: curT.pairFormedToast,
        memory: curT.memoryToast,
        melissaGift: curT.melissaGiftToast,
        flowerNames: curT.flowers,
        lambGrewUp: curT.lambGrewUpToast,
      });
      if (ev.newSpirits.length > 0) {
        spiritsRef.current.push(...ev.newSpirits);
      }
      let hadToast = false;
      for (const msg of ev.toasts) {
        hadToast = true;
        pushToast(msg);
      }
      if (st.memories.length > 100) {
        st.memories.length = 100;
      }

      simAccumRef.current.saveSec += dt;
      simAccumRef.current.uiSec += dt;
      if (simAccumRef.current.saveSec >= 25 || hadToast) {
        simAccumRef.current.saveSec = 0;
        commitMutation(true);
      } else if (uiPanelsOpenRef.current && simAccumRef.current.uiSec >= 0.45) {
        simAccumRef.current.uiSec = 0;
        setRenderTick((n) => (n + 1) % 10000);
      }
    },
    [commitMutation, pushToast]
  );

  // Ultra-low-power 2s fallback timer ONLY when native desktop is occluded behind fullscreen windows
  useEffect(() => {
    if (urlFlags.panelParam || urlFlags.renderRole === 'wallpaper') return;

    let last = performance.now();
    let timerId = 0;

    const step = () => {
      const now = performance.now();
      const rawDt = Math.max(0.01, (now - last) / 1000);
      last = now;

      const st = stateRef.current;
      const isNativeOccluded = nativeBridge.isNativeDesktop() && occludedRef.current;
      if (!st.paused && isNativeOccluded) {
        let remaining = Math.min(2.5, rawDt);
        while (remaining > 0.001) {
          const slice = Math.min(0.25, remaining);
          remaining -= slice;
          handleFrameTickSimulation(slice);
        }
      }
      timerId = window.setTimeout(step, 2000);
    };

    timerId = window.setTimeout(step, 2000);
    const onBeforeUnload = () => {
      if (nativeBridge.isNativeDesktop() || !document.hidden) {
        nativeBridge.saveFarmState(stateRef.current, false);
      }
    };
    window.addEventListener('pagehide', onBeforeUnload);

    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('pagehide', onBeforeUnload);
    };
  }, [handleFrameTickSimulation, urlFlags.panelParam, urlFlags.renderRole]);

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
  }, [
    farmState.paused,
    farmState.settings,
    isNight,
    season,
    urlFlags.panelParam,
    urlFlags.renderRole,
    weather,
  ]);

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
      if (urlFlags.panelParam === 'settings') {
        setFarmState({ ...stateRef.current });
        nativeBridge.broadcastCommand('UPDATE_SETTINGS', patch);
        return;
      }
      commitMutation(true);
    },
    [commitMutation, urlFlags.panelParam]
  );

  const handleApplyCity = useCallback(
    async (city: string) => {
      const live = await fetchRealWeather(city);
      stateRef.current.settings = {
        ...stateRef.current.settings,
        cityQuery: city,
        realWeatherEnabled: true,
      };
      if (live) {
        stateRef.current.liveWeather = live;
      }
      if (urlFlags.panelParam === 'settings') {
        setFarmState({ ...stateRef.current });
        nativeBridge.broadcastCommand('UPDATE_SETTINGS', {
          cityQuery: city,
          realWeatherEnabled: true,
        });
        return;
      }
      commitMutation(true);
    },
    [commitMutation, urlFlags.panelParam]
  );

  const recordHerbariumFlower = useCallback(
    (flowerId: CollectibleFlowerId) => {
      const st = stateRef.current;
      if (!st.herbarium) st.herbarium = {};
      st.herbarium[flowerId] = (st.herbarium[flowerId] ?? 0) + 1;
      const def = COLLECTIBLE_FLOWERS.find((f) => f.id === flowerId);
      if (def) {
        st.coins += def.rewardCoins;
      }
      farmSound.chime();
      pushToast(tRef.current.flowerDiscoveredToast(tRef.current.flowers[flowerId].name));
      commitMutation(true);
    },
    [commitMutation, pushToast]
  );

  const handlePetCat = useCallback(() => {
    const st = stateRef.current;
    if (!st.cat) return;
    st.cat.hopTimer = 0.48;
    st.cat.purrTimer = 50;
    st.cat.pose = Math.random() < 0.35 ? 'sprawl' : 'blep';
    st.cat.stateTimer = 4.5;
    st.cat.moodBubble = null;
    st.cat.moodBubbleTimer = 0;
    farmSound.purrMeow();

    // Rarer, special chance for Melissa to gift a Melissa Blossom when affectionately petted!
    if (
      st.cat.flowerGiftCooldown <= 0 &&
      (st.wildFlowers?.length ?? 0) < 2 &&
      Math.random() < 0.28
    ) {
      st.cat.flowerGiftCooldown = 240;
      spawnWildFlower(st, 'melissa_blossom', st.cat.x + 0.035, st.cat.y + 0.015);
    }
    commitMutation(true);
  }, [commitMutation]);

  const handleRescueSheep = useCallback(
    (sheepId: string) => {
      const st = stateRef.current;
      const sh = st.sheep.find((s) => s.id === sheepId);
      if (!sh || !sh.mishap) return;
      if (rescueSheepFromMishap(st, sh)) {
        sh.moodBubble = null;
        sh.moodBubbleTimer = 0;
        farmSound.chime();
        farmSound.bleat(sh.ageYears < 1);
        commitMutation(true);
      }
    },
    [commitMutation]
  );

  const handleEncourageRomance = useCallback(
    (sheepId: string) => {
      const st = stateRef.current;
      const sh = st.sheep.find((s) => s.id === sheepId);
      if (!sh || sh.ageYears < 1) return;

      const partner = sh.partnerId
        ? st.sheep.find((p) => p.id === sh.partnerId)
        : sh.exclusivePartnerName
        ? st.sheep.find(
            (p) => p.name.toLowerCase() === sh.exclusivePartnerName?.toLowerCase()
          )
        : undefined;

      if (!partner || !canSheepPairTogether(sh, partner)) return;

      sh.partnerId = partner.id;
      partner.partnerId = sh.id;

      // Bring the bonded pair nose-to-nose (respecting closed fences!)
      const meetX = (sh.x + partner.x) / 2;
      const meetY = (sh.y + partner.y) / 2;
      const chainA = computeSmartPath(sh.x, sh.y, meetX - 0.02, meetY, st.fences, st.pond);
      const chainB = computeSmartPath(partner.x, partner.y, meetX + 0.02, meetY, st.fences, st.pond);
      if (chainA && chainA.length > 0) {
        sh.tx = chainA[0].x;
        sh.ty = chainA[0].y;
        sh.waypoints = chainA.slice(1);
        sh.activity = 'walk';
        sh.stateTimer = 5;
      }
      if (chainB && chainB.length > 0) {
        partner.tx = chainB[0].x;
        partner.ty = chainB[0].y;
        partner.waypoints = chainB.slice(1);
        partner.activity = 'walk';
        partner.stateTimer = 5;
      }
      sh.dir = partner.x >= sh.x ? 1 : -1;
      partner.dir = sh.x >= partner.x ? 1 : -1;
      sh.hopTimer = 0.55;
      partner.hopTimer = 0.55;
      sh.happiness = 100;
      partner.happiness = 100;
      sh.moodBubble = null;
      partner.moodBubble = null;

      const ewe = sh.gender === 'ewe' ? sh : partner;
      if (
        st.settings.lambsEnabled &&
        st.sheep.length < st.settings.populationLimit &&
        !ewe.isPregnant
      ) {
        ewe.isPregnant = true;
        ewe.pregnancyProgress = 0.06;
      }

      farmSound.chime();
      farmSound.bleat(false);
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
      sh.moodBubble = null;
      sh.moodBubbleTimer = 0;
      farmSound.chime();
      farmSound.bleat(sh.ageYears < 1);
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleHandFeedSheep = useCallback(
    (sheepId: string) => {
      const st = stateRef.current;
      const sh = st.sheep.find((s) => s.id === sheepId);
      if (!sh) return;
      if (st.herbalTreats > 0) {
        st.herbalTreats -= 1;
      }
      sh.food = Math.min(100, sh.food + 42);
      sh.water = Math.min(100, sh.water + 18);
      sh.health = Math.min(100, sh.health + 20);
      sh.happiness = 100;
      sh.hopTimer = 0.6;
      sh.activity = 'happy';
      sh.stateTimer = 1.8;
      sh.moodBubble = null;
      sh.moodBubbleTimer = 0;
      if (sh.mishap === 'sneezing_cold') {
        rescueSheepFromMishap(st, sh);
      }
      farmSound.crunch();
      farmSound.bleat(sh.ageYears < 1);

      if (Math.random() < 0.14) {
        spawnWildFlower(st, 'sweet_clover', sh.x + 0.03, sh.y + 0.01);
      }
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

  const handleSelectSweater = useCallback(
    (sheepId: string, sweater: SweaterColor | null) => {
      const st = stateRef.current;
      const sh = st.sheep.find((s) => s.id === sheepId);
      if (!sh) return;
      if (sweater !== null && (sh.ageYears < 1 || !st.unlockedSweaters.includes(sweater))) {
        return;
      }
      sh.sweater = sweater;
      if (sweater !== null) {
        sh.accessory = null;
      }
      if (sh.activity === 'sleep') {
        sh.activity = 'happy';
        sh.stateTimer = 3.5;
      }
      sh.hopTimer = 0.45;
      farmSound.chime();
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleSelectAccessory = useCallback(
    (sheepId: string, accessory: SheepAccessory | null) => {
      const st = stateRef.current;
      const sh = st.sheep.find((s) => s.id === sheepId);
      if (!sh) return;
      if (
        accessory !== null &&
        (!(st.unlockedAccessories ?? []).includes(accessory) ||
          !canSheepWearAccessory(accessory, sh.ageYears < 1))
      ) {
        return;
      }
      sh.accessory = accessory;
      if (accessory !== null) {
        sh.sweater = null;
      }
      if (sh.activity === 'sleep') {
        sh.activity = 'happy';
        sh.stateTimer = 3.5;
      }
      sh.hopTimer = 0.45;
      farmSound.chime();
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleClearOutfit = useCallback(
    (sheepId: string) => {
      const st = stateRef.current;
      const sh = st.sheep.find((s) => s.id === sheepId);
      if (!sh) return;
      sh.accessory = null;
      sh.sweater = null;
      if (sh.activity === 'sleep') {
        sh.activity = 'happy';
        sh.stateTimer = 3.5;
      }
      sh.hopTimer = 0.38;
      farmSound.chime();
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleGiveTreat = useCallback(
    (sheepId: string) => {
      handleHandFeedSheep(sheepId);
    },
    [handleHandFeedSheep]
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

  const topUpSingleHayFeeder = (st: FarmState, feeder: PlacedObject) => {
    const cur = feeder.supply ?? 0;
    if (cur >= 20) return;
    const needed = 20 - cur;
    if (st.hayStored > 0) {
      const take = Math.min(needed, st.hayStored);
      feeder.supply = cur + take;
      st.hayStored -= take;
    } else if (st.coins >= 2) {
      st.coins -= 2;
      feeder.supply = 20;
    } else {
      feeder.supply = Math.min(20, cur + 8);
    }
  };

  const topUpSingleCatFoodBowl = (st: FarmState, bowl: PlacedObject) => {
    const cur = bowl.supply ?? 0;
    if (cur >= 100) return;
    if ((st.catFoodStored ?? 0) > 0) {
      st.catFoodStored = (st.catFoodStored ?? 1) - 1;
      bowl.supply = 100;
    } else if (st.coins >= 2) {
      st.coins -= 2;
      bowl.supply = 100;
    } else {
      bowl.supply = Math.min(100, cur + 45);
    }
  };

  const handleRefillSheepFood = useCallback(() => {
    const st = stateRef.current;
    const feeders = st.objects.filter((o) => o.itemId === 'hayFeeder');
    for (const f of feeders) {
      topUpSingleHayFeeder(st, f);
    }
    for (const sh of st.sheep) {
      sh.food = Math.min(100, sh.food + 18);
    }
    farmSound.crunch();
    commitMutation(true);
  }, [commitMutation]);

  const handleRefillSheepWater = useCallback(() => {
    const st = stateRef.current;
    for (const o of st.objects) {
      if (o.itemId === 'waterTrough') {
        o.frozen = false;
        o.supply = 100;
      }
    }
    for (const sh of st.sheep) {
      sh.water = Math.min(100, sh.water + 18);
    }
    farmSound.splash();
    commitMutation(true);
  }, [commitMutation]);

  const handleRefillCatFood = useCallback(() => {
    const st = stateRef.current;
    const bowls = st.objects.filter((o) => o.itemId === 'catFoodBowl');
    for (const b of bowls) {
      topUpSingleCatFoodBowl(st, b);
    }
    if (st.cat) {
      st.cat.food = Math.min(100, (st.cat.food ?? 85) + 25);
    }
    farmSound.pourKibble();
    commitMutation(true);
  }, [commitMutation]);

  const handleRefillCatWater = useCallback(() => {
    const st = stateRef.current;
    for (const o of st.objects) {
      if (o.itemId === 'catWaterBowl') {
        o.frozen = false;
        o.supply = 100;
      }
    }
    if (st.cat) {
      st.cat.water = Math.min(100, (st.cat.water ?? 85) + 25);
    }
    farmSound.splash();
    commitMutation(true);
  }, [commitMutation]);

  const handleClickObject = useCallback(
    (obj: PlacedObject) => {
      const st = stateRef.current;
      if (obj.itemId === 'waterTrough') {
        obj.frozen = false;
        obj.supply = 100;
        farmSound.splash();
        commitMutation(true);
      } else if (obj.itemId === 'hayFeeder') {
        topUpSingleHayFeeder(st, obj);
        farmSound.crunch();
        commitMutation(true);
      } else if (obj.itemId === 'catFoodBowl') {
        topUpSingleCatFoodBowl(st, obj);
        if (st.cat && (st.cat.food ?? 90) < 95 && st.cat.pose !== 'vet' && st.cat.pose !== 'house_sleep') {
          const chain = computeSmartPath(
            st.cat.x,
            st.cat.y,
            obj.x - 0.022,
            Math.min(0.9, obj.y + 0.008),
            st.fences,
            st.pond
          );
          if (chain && chain.length > 0) {
            st.cat.tx = chain[0].x;
            st.cat.ty = chain[0].y;
            st.cat.waypoints = chain.slice(1);
            st.cat.pose = 'walk';
            st.cat.stateTimer = 5;
          }
        }
        farmSound.pourKibble();
        commitMutation(true);
      } else if (obj.itemId === 'catWaterBowl') {
        obj.frozen = false;
        obj.supply = 100;
        if (st.cat && (st.cat.water ?? 90) < 95 && st.cat.pose !== 'vet' && st.cat.pose !== 'house_sleep') {
          const chain = computeSmartPath(
            st.cat.x,
            st.cat.y,
            obj.x - 0.022,
            Math.min(0.9, obj.y + 0.008),
            st.fences,
            st.pond
          );
          if (chain && chain.length > 0) {
            st.cat.tx = chain[0].x;
            st.cat.ty = chain[0].y;
            st.cat.waypoints = chain.slice(1);
            st.cat.pose = 'walk';
            st.cat.stateTimer = 5;
          }
        }
        farmSound.splash();
        commitMutation(true);
      } else if (obj.itemId === 'farmBell') {
        // Call all sheep briskly right into the pen (pure bell chime + visual homing trot, zero text!)
        farmSound.bell();
        ringPastureBell(st);
        commitMutation(true);
      } else if (obj.itemId === 'tradingPost') {
        // 1-Click Trading Post: collect passive stall earnings + sell stored wool at +35% bonus!
        const prices = getWoolSellPrices(st.objects);
        const pending = obj.pendingCoins ?? 0;
        const woolCount = st.lightWool + st.darkWool;
        const woolValue = st.lightWool * prices.light + st.darkWool * prices.dark;
        const totalEarned = pending + woolValue;

        if (totalEarned > 0) {
          obj.pendingCoins = 0;
          st.lightWool = 0;
          st.darkWool = 0;
          st.coins += totalEarned;
          farmSound.coin();
          pushToast(tRef.current.tradingPostCollectedToast(totalEarned, woolCount));
          commitMutation(true);
        } else {
          farmSound.chime();
          setShopTab('trade');
          if (!nativeBridge.requestFloatingPanel('shop', 'trade', stateRef.current)) {
            setShopOpen(true);
          }
        }
      } else if (obj.itemId === 'vetClinic') {
        farmSound.chime();
        for (const sh of st.sheep) {
          if (sh.mishap === 'sneezing_cold' || sh.mishap === 'tangled_burrs') {
            rescueSheepFromMishap(st, sh);
          }
          sh.health = 100;
          sh.happiness = Math.min(100, sh.happiness + 12);
          sh.neglectSeconds = 0;
          sh.hopTimer = 0.45;
          sh.moodBubble = null;
          sh.moodBubbleTimer = 0;
        }
        commitMutation(true);
      } else if (obj.itemId === 'gardenPlot') {
        if (!obj.gardenSlots) {
          obj.gardenSlots = [
            { flowerId: null, growth: 0, watered: false },
            { flowerId: null, growth: 0, watered: false },
            { flowerId: null, growth: 0, watered: false },
          ];
        }
        // Smart 1-click garden interaction right on the desktop:
        // 1) Harvest ready bloom, OR 2) Water unwatered plant, OR 3) Plant seed in empty slot!
        const readySlot = obj.gardenSlots.find((s) => s.flowerId && s.growth >= 1);
        if (readySlot && readySlot.flowerId) {
          const fid = readySlot.flowerId;
          readySlot.flowerId = null;
          readySlot.growth = 0;
          readySlot.watered = false;
          recordHerbariumFlower(fid);
          return;
        }
        const drySlot = obj.gardenSlots.find((s) => s.flowerId && !s.watered);
        if (drySlot) {
          drySlot.watered = true;
          farmSound.splash();
          commitMutation(true);
          return;
        }
        const emptySlot = obj.gardenSlots.find((s) => !s.flowerId);
        if (emptySlot && (st.flowerSeeds ?? 0) > 0) {
          st.flowerSeeds = (st.flowerSeeds ?? 1) - 1;
          emptySlot.flowerId = pickGardenSeedFlower();
          emptySlot.growth = 0.12;
          emptySlot.watered = true;
          farmSound.chime();
          commitMutation(true);
          return;
        }
        // Otherwise open the Garden & Herbarium tab!
        setShopTab('garden');
        if (!nativeBridge.requestFloatingPanel('shop', 'garden', stateRef.current)) {
          setShopOpen(true);
        }
      } else if (obj.itemId === 'flower_0' || obj.itemId === 'flower_2') {
        // Clicking user-placed decorative wildflowers collects them into Herbarium!
        const fid: CollectibleFlowerId =
          obj.itemId === 'flower_2' ? 'meadow_daisy' : 'crimson_poppy';
        st.objects = st.objects.filter((o) => o.id !== obj.id);
        recordHerbariumFlower(fid);
      }
    },
    [commitMutation, pushToast, recordHerbariumFlower]
  );

  const handleAnimalDropped = useCallback(
    (
      kind: 'sheep' | 'cat',
      id: string,
      outcome: ReturnType<typeof dropAnimalAt>
    ) => {
      const st = stateRef.current;
      const isLamb =
        kind === 'sheep'
          ? (st.sheep.find((s) => s.id === id)?.ageYears ?? 1.5) < 1
          : false;

      // Pure subtle interactive foley & animations — ZERO text notifications!
      if (outcome === 'swim') {
        farmSound.splash();
        farmSound.bleat(isLamb);
      } else if (outcome === 'cat_water_panic') {
        farmSound.splash();
        farmSound.catStartledMeow();
      } else if (outcome === 'vet') {
        farmSound.chime();
      } else if (outcome === 'cat_house') {
        farmSound.purr();
      } else if (outcome === 'sheep_house') {
        farmSound.chime();
        farmSound.bleat(isLamb);
      } else if (outcome === 'drink') {
        farmSound.lapWater();
      } else if (outcome === 'eat') {
        farmSound.crunch();
      }
    },
    []
  );

  const handlePlantGardenSlot = useCallback(
    (plotId: string, slotIdx: number) => {
      const st = stateRef.current;
      if ((st.flowerSeeds ?? 0) <= 0) return;
      const plot = st.objects.find((o) => o.id === plotId);
      if (!plot) return;
      if (!plot.gardenSlots) {
        plot.gardenSlots = [
          { flowerId: null, growth: 0, watered: false },
          { flowerId: null, growth: 0, watered: false },
          { flowerId: null, growth: 0, watered: false },
        ];
      }
      const slot = plot.gardenSlots[slotIdx];
      if (!slot || slot.flowerId) return;
      st.flowerSeeds = (st.flowerSeeds ?? 1) - 1;
      slot.flowerId = pickGardenSeedFlower();
      slot.growth = 0.1;
      slot.watered = false;
      farmSound.chime();
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleWaterGardenSlot = useCallback(
    (plotId: string, slotIdx: number) => {
      const plot = stateRef.current.objects.find((o) => o.id === plotId);
      const slot = plot?.gardenSlots?.[slotIdx];
      if (!slot || !slot.flowerId) return;
      slot.watered = true;
      farmSound.splash();
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleHarvestGardenSlot = useCallback(
    (plotId: string, slotIdx: number) => {
      const plot = stateRef.current.objects.find((o) => o.id === plotId);
      const slot = plot?.gardenSlots?.[slotIdx];
      if (!slot || !slot.flowerId || slot.growth < 1) return;
      const fid = slot.flowerId;
      slot.flowerId = null;
      slot.growth = 0;
      slot.watered = false;
      recordHerbariumFlower(fid);
    },
    [recordHerbariumFlower]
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

  const handleBuyCatFood = useCallback(() => {
    const st = stateRef.current;
    if (st.coins < 10) return;
    st.coins -= 10;
    st.catFoodStored = (st.catFoodStored ?? 0) + 8;
    for (const o of st.objects) {
      if (o.itemId === 'catFoodBowl') {
        o.supply = 100;
      }
    }
    farmSound.pourKibble();
    commitMutation(true);
  }, [commitMutation]);

  const handleBuyTreat = useCallback(() => {
    const st = stateRef.current;
    if (st.coins < 14) return;
    st.coins -= 14;
    st.herbalTreats += 2;
    farmSound.coin();
    commitMutation(true);
  }, [commitMutation]);

  const handleBuySeedPacket = useCallback(() => {
    const st = stateRef.current;
    if (st.coins < 10) return;
    st.coins -= 10;
    st.flowerSeeds = (st.flowerSeeds ?? 0) + 3;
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
    (color: SweaterColor, useWool: boolean) => {
      const st = stateRef.current;
      const item = SWEATER_CATALOG.find((s) => s.color === color);
      if (!item || st.unlockedSweaters.includes(color)) return;
      if (useWool) {
        if (st.lightWool < item.lightWoolCost || st.darkWool < item.darkWoolCost) return;
        st.lightWool -= item.lightWoolCost;
        st.darkWool -= item.darkWoolCost;
      } else {
        if (st.coins < item.priceCoins) return;
        st.coins -= item.priceCoins;
      }
      st.unlockedSweaters.push(color);
      farmSound.chime();
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleUnlockAccessory = useCallback(
    (acc: SheepAccessory, useWool: boolean) => {
      const st = stateRef.current;
      if (!st.unlockedAccessories) st.unlockedAccessories = [];
      const item = ACCESSORY_CATALOG.find((a) => a.id === acc);
      if (!item || st.unlockedAccessories.includes(acc)) return;
      if (useWool) {
        if (st.lightWool < item.lightWoolCost || st.darkWool < item.darkWoolCost) return;
        st.lightWool -= item.lightWoolCost;
        st.darkWool -= item.darkWoolCost;
      } else {
        if (st.coins < item.priceCoins) return;
        st.coins -= item.priceCoins;
      }
      st.unlockedAccessories.push(acc);
      farmSound.chime();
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

  const handleShootingStarWish = useCallback(() => {
    stateRef.current.coins += 8;
    farmSound.chime();
    pushToast(tRef.current.shootingStarToast);
    commitMutation(true);
  }, [commitMutation, pushToast]);

  const handleOpenShopTab = useCallback((tab: ShopTabId) => {
    setShopTab(tab);
    setSettingsOpen(false);
    if (!nativeBridge.requestFloatingPanel('shop', tab, stateRef.current)) {
      setShopOpen(true);
    }
  }, []);

  const handleOpenSettings = useCallback(() => {
    setShopOpen(false);
    if (!nativeBridge.requestFloatingPanel('settings', undefined, stateRef.current)) {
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
      setShopOpen(false);
      setSettingsOpen(false);
      setSelectedSheepId(null);
      setBuildAction(act);
      setActiveTool('hand');
    },
    [urlFlags.panelParam]
  );

  // Buy an item directly into saved Inventory & immediately enter placement mode
  // (if the user cancels placement with Esc / Done, the item stays safely in Inventory!)
  const handlePurchaseToInventoryAndPlace = useCallback(
    (
      itemId: string,
      category: (typeof SHOP_ITEMS)[number]['category'],
      priceCoins: number
    ) => {
      const st = stateRef.current;
      if (st.coins < priceCoins) return;
      st.coins -= priceCoins;
      if (!st.inventory) st.inventory = {};
      st.inventory[itemId] = (st.inventory[itemId] ?? 0) + 1;
      farmSound.coin();
      commitMutation(true);
      handleStartBuild({ kind: 'place', itemId, category });
    },
    [commitMutation, handleStartBuild]
  );

  const handlePlaceFromInventory = useCallback(
    (itemId: string, category: (typeof SHOP_ITEMS)[number]['category']) => {
      const st = stateRef.current;
      if ((st.inventory?.[itemId] ?? 0) <= 0) return;
      handleStartBuild({ kind: 'place', itemId, category });
    },
    [handleStartBuild]
  );

  const handlePlaceBuildingFromBuildMode = useCallback(
    (
      itemId: string,
      category: PlacedObject['category'],
      nx: number,
      ny: number,
      keepPlacing: boolean
    ): string | null => {
      const st = stateRef.current;
      const cat = SHOP_ITEMS.find((i) => i.id === itemId);
      if (!cat) return null;

      if (!canPlaceObjectAt(st, itemId, nx, ny)) {
        pushToast(tRef.current.cantPlaceOverlap);
        return null;
      }

      if (!st.inventory) st.inventory = {};
      const invCount = st.inventory[itemId] ?? 0;
      if (invCount > 0) {
        if (invCount <= 1) {
          delete st.inventory[itemId];
        } else {
          st.inventory[itemId] = invCount - 1;
        }
      } else {
        if (st.coins < cat.priceCoins) return null;
        st.coins -= cat.priceCoins;
      }

      const newId = uid('obj');
      st.objects.push({
        id: newId,
        itemId: cat.id,
        category,
        x: nx,
        y: ny,
        supply:
          cat.id === 'waterTrough' || cat.id === 'catWaterBowl'
            ? 92
            : cat.id === 'catFoodBowl'
            ? 90
            : cat.id === 'hayFeeder'
            ? 14
            : undefined,
        pendingCoins: cat.id === 'tradingPost' ? 3 : undefined,
        coinAccumSec: 0,
        gardenSlots:
          cat.id === 'gardenPlot'
            ? [
                { flowerId: null, growth: 0, watered: false },
                { flowerId: null, growth: 0, watered: false },
                { flowerId: null, growth: 0, watered: false },
              ]
            : undefined,
      });

      sanitizePilesAroundStructures(st);
      farmSound.chime();
      commitMutation(true);

      const remainingInv = st.inventory[itemId] ?? 0;
      if (!keepPlacing && remainingInv <= 0) {
        setBuildAction({ kind: 'none' });
      }
      return newId;
    },
    [commitMutation, pushToast]
  );

  const handleStoreObjectToInventory = useCallback(
    (obj: PlacedObject) => {
      const st = stateRef.current;
      st.objects = st.objects.filter((o) => o.id !== obj.id);

      // Gently release any animal resting inside this building onto a safe unobstructed spot
      for (const sh of st.sheep) {
        if (sh.shelterObjId === obj.id || sh.vetClinicId === obj.id) {
          sh.shelterObjId = null;
          sh.shelterTimer = 0;
          sh.vetClinicId = null;
          sh.vetVisitTimer = 0;
          sh.activity = 'idle';
          const safe = findSafeExitSpot(st, obj.x, obj.y);
          sh.x = safe.x;
          sh.y = safe.y;
          sh.tx = safe.x;
          sh.ty = safe.y;
        }
      }
      if (
        st.cat &&
        (st.cat.houseObjId === obj.id || st.cat.vetClinicId === obj.id)
      ) {
        st.cat.houseObjId = null;
        st.cat.houseTimer = 0;
        st.cat.vetClinicId = null;
        st.cat.vetVisitTimer = 0;
        st.cat.pose = 'blep';
        const safe = findSafeExitSpot(st, obj.x, obj.y);
        st.cat.x = safe.x;
        st.cat.y = safe.y;
        st.cat.tx = safe.x;
        st.cat.ty = safe.y;
      }

      if (!st.inventory) st.inventory = {};
      st.inventory[obj.itemId] = (st.inventory[obj.itemId] ?? 0) + 1;
      farmSound.chime();
      commitMutation(true);
    },
    [commitMutation]
  );

  const handleResetFarm = useCallback(() => {
    const fresh = createInitialFarmState(stateRef.current.settings);
    stateRef.current = fresh;
    setSelectedSheepId(null);
    commitMutation(true);
  }, [commitMutation]);

  // ── Standalone Panel Window Modes (native macOS window) ──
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
        onBuyCatFood={handleBuyCatFood}
        onBuyTreat={handleBuyTreat}
        onBuySeedPacket={handleBuySeedPacket}
        onRefillSheepFood={handleRefillSheepFood}
        onRefillSheepWater={handleRefillSheepWater}
        onRefillCatFood={handleRefillCatFood}
        onRefillCatWater={handleRefillCatWater}
        onPlantGardenSlot={handlePlantGardenSlot}
        onWaterGardenSlot={handleWaterGardenSlot}
        onHarvestGardenSlot={handleHarvestGardenSlot}
        onAdoptSheep={handleAdoptSheep}
        onBuySweater={handleBuySweater}
        onUnlockAccessory={handleUnlockAccessory}
        onEquipAccessoryOnSheep={handleSelectAccessory}
        onEquipSweaterOnSheep={handleSelectSweater}
        onBuyStars={handleBuyStars}
        onPurchaseToInventoryAndPlace={handlePurchaseToInventoryAndPlace}
        onPlaceFromInventory={handlePlaceFromInventory}
        onStartBuild={handleStartBuild}
        onFocusSheep={(id) => {
          nativeBridge.broadcastCommand('FOCUS_SHEEP', id);
        }}
        onPetCat={handlePetCat}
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
        onRescueSheep={handleRescueSheep}
        onPetCat={handlePetCat}
        onHandFeedSheep={handleHandFeedSheep}
        onCollectWildFlower={recordHerbariumFlower}
        onShearSheep={(id) => handleShearSheep(id)}
        onClickObject={(obj) => handleClickObject(obj)}
        onShootingStarWish={handleShootingStarWish}
        onStateMutated={() => commitMutation(true)}
        onTickSimulation={handleFrameTickSimulation}
        onHoverInteractiveChange={(interactive) => {
          entityHoverRef.current = interactive;
          syncClickThrough();
        }}
        onPlaceBuildingFromBuildMode={handlePlaceBuildingFromBuildMode}
        onStoreObjectToInventory={handleStoreObjectToInventory}
        onAnimalDropped={handleAnimalDropped}
      />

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

      {urlFlags.renderRole !== 'wallpaper' && farmState.settings.showRoundButtons && (
        <EdgeRoundButtons
          edge={farmState.settings.buttonsEdge}
          yRatio={farmState.settings.buttonsYRatio}
          activeTool={activeTool}
          buildAction={buildAction}
          closeSignal={outsideClickSeq}
          t={t}
          onSelectTool={(tl) => {
            setActiveTool(tl);
            setBuildAction({ kind: 'none' });
            setShopOpen(false);
            setSettingsOpen(false);
          }}
          onStartBuild={handleStartBuild}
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
                      : activeTool === 'shovel'
                      ? t.toolShovel
                      : t.toolTreat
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

      {urlFlags.renderRole !== 'wallpaper' && selectedSheep && (
        <SheepCard
          sheep={selectedSheep}
          allSheep={farmState.sheep}
          unlockedSweaters={farmState.unlockedSweaters}
          unlockedAccessories={farmState.unlockedAccessories ?? []}
          herbalTreats={farmState.herbalTreats}
          t={t}
          onPet={() => handlePetSheep(selectedSheep.id)}
          onRescue={() => handleRescueSheep(selectedSheep.id)}
          onEncourageRomance={() => handleEncourageRomance(selectedSheep.id)}
          onShear={() => handleShearSheep(selectedSheep.id)}
          onSelectSweater={(sw) => handleSelectSweater(selectedSheep.id, sw)}
          onSelectAccessory={(acc) => handleSelectAccessory(selectedSheep.id, acc)}
          onClearOutfit={() => handleClearOutfit(selectedSheep.id)}
          onOpenWardrobeShop={() => handleOpenShopTab('holiday')}
          onGiveTreat={() => handleGiveTreat(selectedSheep.id)}
          onRename={(nm) => handleRenameSheep(selectedSheep.id, nm)}
          onClose={() => setSelectedSheepId(null)}
          onUiHover={(h) => {
            uiHoverRef.current = h;
            syncClickThrough();
          }}
        />
      )}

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
          onBuyCatFood={handleBuyCatFood}
          onBuyTreat={handleBuyTreat}
          onBuySeedPacket={handleBuySeedPacket}
          onRefillSheepFood={handleRefillSheepFood}
          onRefillSheepWater={handleRefillSheepWater}
          onRefillCatFood={handleRefillCatFood}
          onRefillCatWater={handleRefillCatWater}
          onPlantGardenSlot={handlePlantGardenSlot}
          onWaterGardenSlot={handleWaterGardenSlot}
          onHarvestGardenSlot={handleHarvestGardenSlot}
          onAdoptSheep={handleAdoptSheep}
          onBuySweater={handleBuySweater}
          onUnlockAccessory={handleUnlockAccessory}
          onEquipAccessoryOnSheep={handleSelectAccessory}
          onEquipSweaterOnSheep={handleSelectSweater}
          onBuyStars={handleBuyStars}
          onPurchaseToInventoryAndPlace={handlePurchaseToInventoryAndPlace}
          onPlaceFromInventory={handlePlaceFromInventory}
          onStartBuild={handleStartBuild}
          onFocusSheep={(id) => {
            setSelectedSheepId(id);
            setShopOpen(false);
          }}
          onPetCat={handlePetCat}
          onUiHover={(h) => {
            uiHoverRef.current = h;
            syncClickThrough();
          }}
        />
      )}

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
