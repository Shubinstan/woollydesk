import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { farmSound } from '../audio/soundEngine';
import { nativeBridge } from '../bridge/nativeBridge';
import {
  ACCESSORY_CATALOG,
  COLLECTIBLE_FLOWERS,
  SHEEP_SHOP_PRICES,
  SWEATER_CATALOG,
} from '../data/catalog';
import { resolveLanguage, TRANSLATIONS } from '../i18n/translations';
import {
  applyOfflineCatchup,
  build25DPenFences,
  buildSmoothStarterPaths,
  canSheepPairTogether,
  computeSmartPath,
  createInitialFarmState,
  createMelissaCat,
  createSheep,
  dropAnimalAt,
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
        // Smoothly upgrade saves (< v5) without losing user-placed buildings, sheep, or weather/time overrides!
        if ((saved.version ?? 1) < 5) {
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
          if (o.itemId === 'tradingPost' && o.pendingCoins === undefined) {
            o.pendingCoins = 3;
            o.coinAccumSec = 0;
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
            x: 0.252,
            y: 0.9,
          });
        } else if (
          bellObj &&
          (Math.hypot(bellObj.x - 0.34, bellObj.y - 0.855) < 0.07 ||
            Math.hypot(bellObj.x - 0.242, bellObj.y - 0.875) < 0.04)
        ) {
          bellObj.x = 0.252;
          bellObj.y = 0.9;
        }

        const migratedSheep = saved.sheep.map((s) => ({
          ...s,
          x: Math.min(0.82, Math.max(0.17, s.x)),
          tx: Math.min(0.82, Math.max(0.17, s.tx)),
          mishap: null,
          mishapTimer: 0,
          shakeTimer: 0,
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

        const migrated: FarmState = {
          ...saved,
          version: 5,
          revision: (saved.revision ?? 1) + 1,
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
          unlockedAccessories: saved.unlockedAccessories ?? ['scarf_red', 'flower_crown'],
          herbarium: saved.herbarium ?? { meadow_daisy: 1 },
          wildFlowers:
            saved.wildFlowers && saved.wildFlowers.length > 0
              ? saved.wildFlowers.slice(0, 2)
              : freshLayout.wildFlowers,
          weatherCycle: saved.weatherCycle ?? freshLayout.weatherCycle,
          cat: saved.cat
            ? {
                ...saved.cat,
                pose:
                  saved.cat.pose === 'vet' || saved.cat.pose === 'house_sleep'
                    ? 'blep'
                    : saved.cat.pose,
                houseObjId: null,
                vetClinicId: null,
                meowCooldown: 25,
              }
            : createMelissaCat(isOnlinePagesDemo),
          sheep: migratedSheep,
          objects: existingObjs,
        };
        const caughtUp = applyOfflineCatchup(migrated);
        nativeBridge.saveFarmState(caughtUp, false, true);
        return caughtUp;
      }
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
    stateRef.current.revision = (stateRef.current.revision ?? 1) + 1;
    stateRef.current.lastSavedAt = Date.now();
    const snapshot = { ...stateRef.current };
    setFarmState(snapshot);
    nativeBridge.saveFarmState(snapshot, broadcast);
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
      const isBrowserHidden = !nativeBridge.isNativeDesktop() && document.hidden;
      const isOcc = occludedRef.current || document.hidden;

      // Never simulate or overwrite localStorage from a hidden background browser tab!
      if (!st.paused && !isBrowserHidden) {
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
            melissaGift: curT.melissaGiftToast,
            flowerNames: curT.flowers,
            lambGrewUp: curT.lambGrewUpToast,
            mishapStarted: curT.mishapStartedToast,
            mishapLabels: curT.mishapLabels,
            vetCheckupDone: curT.vetCheckupDoneToast,
          });
          if (ev.newSpirits.length > 0) {
            spiritsRef.current.push(...ev.newSpirits);
          }
          if (ev.bleatLamb && !isOcc) {
            farmSound.bleat(true);
          }
          if (ev.catVocal === 'meow' && !isOcc) {
            farmSound.meow(true);
          } else if (ev.catVocal === 'purr' && !isOcc) {
            farmSound.purr();
          }
          if (ev.vetDone && !isOcc) {
            farmSound.chime();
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
  }, [commitMutation, pushToast, urlFlags.panelParam, urlFlags.renderRole]);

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
    st.cat.moodBubble = Math.random() < 0.5 ? 'мур~ ♥' : 'мяу~ ♪';
    st.cat.moodBubbleTimer = 2.8;
    farmSound.purrMeow();

    // Rarer, special chance for Melissa to gift a Melissa Blossom when affectionately petted!
    if (
      st.cat.flowerGiftCooldown <= 0 &&
      (st.wildFlowers?.length ?? 0) < 2 &&
      Math.random() < 0.28
    ) {
      st.cat.flowerGiftCooldown = 240;
      spawnWildFlower(st, 'melissa_blossom', st.cat.x + 0.035, st.cat.y + 0.015);
      pushToast(
        tRef.current.melissaGiftToast(st.cat.name, tRef.current.flowers.melissa_blossom.name)
      );
    }
    commitMutation(true);
  }, [commitMutation, pushToast]);

  const handleRescueSheep = useCallback(
    (sheepId: string) => {
      const st = stateRef.current;
      const sh = st.sheep.find((s) => s.id === sheepId);
      if (!sh || !sh.mishap) return;
      if (rescueSheepFromMishap(st, sh)) {
        farmSound.chime();
        farmSound.bleat(sh.ageYears < 1);
        pushToast(tRef.current.mishapSavedToast(sh.name));
        commitMutation(true);
      }
    },
    [commitMutation, pushToast]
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
      sh.moodBubble = '💕';
      sh.moodBubbleTimer = 4.0;
      partner.moodBubble = '💕';
      partner.moodBubbleTimer = 4.0;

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
      sh.moodBubble = '♥';
      sh.moodBubbleTimer = 2.6;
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
      sh.moodBubble = '♥';
      sh.moodBubbleTimer = 3.0;
      if (sh.mishap === 'sneezing_cold') {
        rescueSheepFromMishap(st, sh);
        pushToast(tRef.current.mishapSavedToast(sh.name));
      }
      farmSound.crunch();
      farmSound.bleat(sh.ageYears < 1);

      if (Math.random() < 0.14) {
        spawnWildFlower(st, 'sweet_clover', sh.x + 0.03, sh.y + 0.01);
      }
      commitMutation(true);
    },
    [commitMutation, pushToast]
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

  const handleCycleAccessory = useCallback(
    (sheepId: string) => {
      const st = stateRef.current;
      const sh = st.sheep.find((s) => s.id === sheepId);
      if (!sh) return;
      const list = st.unlockedAccessories ?? [];
      const options: Array<SheepAccessory | null> = [null, ...list];
      const idx = options.indexOf(sh.accessory ?? null);
      sh.accessory = options[(idx + 1) % options.length];
      sh.hopTimer = 0.52;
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

  const handleClickObject = useCallback(
    (obj: PlacedObject) => {
      const st = stateRef.current;
      if (obj.itemId === 'waterTrough') {
        obj.frozen = false;
        obj.supply = 100;
        farmSound.splash();
        commitMutation(true);
      } else if (obj.itemId === 'hayFeeder') {
        if (st.hayStored > 0 && (obj.supply ?? 0) < 20) {
          const take = Math.min(20 - (obj.supply ?? 0), st.hayStored);
          obj.supply = (obj.supply ?? 0) + take;
          st.hayStored -= take;
          farmSound.chime();
          commitMutation(true);
        }
      } else if (obj.itemId === 'farmBell') {
        // Call all sheep home right into the pen (auto-opens gate if closed & navigates around corners!)
        farmSound.bell();
        ringPastureBell(st);
        pushToast(tRef.current.bellCalledToast);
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
          pushToast(tRef.current.tradingPostOpenedToast);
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
          sh.moodBubble = '✚';
          sh.moodBubbleTimer = 2.8;
        }
        pushToast(tRef.current.vetHealedToast);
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
      const name =
        kind === 'cat'
          ? st.cat?.name ?? 'Melissa'
          : st.sheep.find((s) => s.id === id)?.name ?? 'Sheep';

      if (outcome === 'swim') {
        farmSound.splash();
        farmSound.bleat(false);
        pushToast(tRef.current.sheepSwimToast(name));
      } else if (outcome === 'cat_water_panic') {
        farmSound.splash();
        farmSound.catStartledMeow();
        pushToast(tRef.current.catWaterPanicToast(name));
      } else if (outcome === 'vet') {
        farmSound.chime();
        pushToast(tRef.current.vetCheckupStartedToast(name));
      } else if (outcome === 'cat_house') {
        farmSound.purr();
      } else if (outcome === 'sheep_house') {
        farmSound.chime();
        farmSound.bleat(false);
      } else if (outcome === 'drink') {
        farmSound.splash();
      } else if (outcome === 'eat') {
        farmSound.crunch();
      }
    },
    [pushToast]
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
        onBuyTreat={handleBuyTreat}
        onBuySeedPacket={handleBuySeedPacket}
        onPlantGardenSlot={handlePlantGardenSlot}
        onWaterGardenSlot={handleWaterGardenSlot}
        onHarvestGardenSlot={handleHarvestGardenSlot}
        onAdoptSheep={handleAdoptSheep}
        onBuySweater={handleBuySweater}
        onUnlockAccessory={handleUnlockAccessory}
        onBuyStars={handleBuyStars}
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
        onHoverInteractiveChange={(interactive) => {
          entityHoverRef.current = interactive;
          syncClickThrough();
        }}
        onPushToast={pushToast}
        onExitPlaceBuildMode={() => setBuildAction({ kind: 'none' })}
        onAnimalDropped={handleAnimalDropped}
        dropHints={{
          swim: t.dropSwim,
          cat_water: t.dropCatWater,
          drink: t.dropDrink,
          eat: t.dropEat,
          vet: t.dropVet,
          cat_house: t.dropCatHouse,
          sheep_house: t.dropSheepHouse,
        }}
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
          onCycleSweater={() => handleCycleSweater(selectedSheep.id)}
          onCycleAccessory={() => handleCycleAccessory(selectedSheep.id)}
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
          onBuyTreat={handleBuyTreat}
          onBuySeedPacket={handleBuySeedPacket}
          onPlantGardenSlot={handlePlantGardenSlot}
          onWaterGardenSlot={handleWaterGardenSlot}
          onHarvestGardenSlot={handleHarvestGardenSlot}
          onAdoptSheep={handleAdoptSheep}
          onBuySweater={handleBuySweater}
          onUnlockAccessory={handleUnlockAccessory}
          onBuyStars={handleBuyStars}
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
