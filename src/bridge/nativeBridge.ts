import { FarmSettings, FarmState, Season } from '../types/farm';

const STORAGE_KEY = 'woollydesk_farm_state_v1';

interface ElectronBridgeAPI {
  platform: 'win32' | 'darwin' | 'linux';
  isDesktopOverlay: boolean;
  setIgnoreMouseEvents: (ignore: boolean) => void;
  saveState: (json: string) => void;
  loadStateSync?: () => string | null;
  syncDesktopEnvironment: (payload: {
    settings: FarmSettings;
    season: Season;
    isNight: boolean;
    paused: boolean;
  }) => void;
  openFloatingWindow: (kind: 'shop' | 'settings', tab?: string) => void;
  quitApp: () => void;
  onNativeCommand: (cb: (cmd: { type: string; payload?: unknown }) => void) => () => void;
}

interface WebKitMessageHandler {
  postMessage: (msg: unknown) => void;
}

declare global {
  interface Window {
    woollyElectron?: ElectronBridgeAPI;
    webkit?: {
      messageHandlers?: {
        woollyNative?: WebKitMessageHandler;
      };
    };
    __WOOLLY_INITIAL_STATE__?: FarmState;
    __onWoollyNativeCommand__?: (cmd: { type: string; payload?: unknown }) => void;
  }
}

class NativeBridge {
  private lastIgnoreState: string | null = null;
  private listeners = new Set<(cmd: { type: string; payload?: unknown }) => void>();
  private useCrossWindowChannel = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search);
      const isSplitWindowRole = Boolean(q.get('role') || q.get('panel'));
      this.useCrossWindowChannel = Boolean(window.woollyElectron || isSplitWindowRole);

      // macOS WKWebView command receiver
      window.__onWoollyNativeCommand__ = (cmd) => {
        this.listeners.forEach((fn) => fn(cmd));
      };
      // Electron IPC command receiver
      if (window.woollyElectron?.onNativeCommand) {
        window.woollyElectron.onNativeCommand((cmd) => {
          this.listeners.forEach((fn) => fn(cmd));
        });
      }
      // Cross-window sync channel ONLY for split-window desktop roles (NEVER across independent browser tabs!)
      if (this.useCrossWindowChannel && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('woollydesk_ipc');
        bc.onmessage = (ev) => {
          if (ev.data && typeof ev.data.type === 'string') {
            this.listeners.forEach((fn) => fn(ev.data));
          }
        };
      }
    }
  }

  public isNativeDesktop(): boolean {
    return !!(
      window.woollyElectron?.isDesktopOverlay ||
      window.webkit?.messageHandlers?.woollyNative
    );
  }

  public isMacNative(): boolean {
    return !!window.webkit?.messageHandlers?.woollyNative;
  }

  public isElectron(): boolean {
    return !!window.woollyElectron;
  }

  /** Sends compact interactive hitbox rects [x, y, w, h] to native macOS host so Swift performs
      zero-overhead CGRect hit-testing in compiled ARM64 code without polling JS on mouse move */
  public syncNativeHitboxes(
    rects: Array<[number, number, number, number]>,
    forceInteractive: boolean,
    needsKey: boolean
  ) {
    if (window.webkit?.messageHandlers?.woollyNative) {
      window.webkit.messageHandlers.woollyNative.postMessage({
        action: 'updateHitboxes',
        rects,
        forceInteractive,
        needsKey,
      });
    }
  }

  /** Dynamically toggles click-through on macOS NSWindow & Windows HWND_BOTTOM overlay */
  public setClickThrough(ignoreMouse: boolean, needsKey = false) {
    const keySig = `${ignoreMouse}_${needsKey}`;
    if (this.lastIgnoreState === keySig) return;
    this.lastIgnoreState = keySig;

    if (window.woollyElectron) {
      window.woollyElectron.setIgnoreMouseEvents(ignoreMouse);
    } else if (window.webkit?.messageHandlers?.woollyNative) {
      window.webkit.messageHandlers.woollyNative.postMessage({
        action: 'setIgnoreMouse',
        ignore: ignoreMouse,
        needsKey,
      });
    }
  }

  public loadFarmState(): FarmState | null {
    try {
      if (window.__WOOLLY_INITIAL_STATE__) {
        return window.__WOOLLY_INITIAL_STATE__;
      }
      if (window.woollyElectron?.loadStateSync) {
        const raw = window.woollyElectron.loadStateSync();
        if (raw) return JSON.parse(raw) as FarmState;
      }
      const local = localStorage.getItem(STORAGE_KEY);
      if (local) return JSON.parse(local) as FarmState;
    } catch {
      // ignore corrupted save
    }
    return null;
  }

  public loadLatestLocalStorageState(): FarmState | null {
    try {
      const local = localStorage.getItem(STORAGE_KEY);
      if (local) return JSON.parse(local) as FarmState;
    } catch {
      // ignore
    }
    return null;
  }

  public saveFarmState(state: FarmState, broadcast = true, forceOverwrite = false) {
    try {
      // Guard against stale hidden browser tabs overwriting a newer tab's localStorage state!
      if (!forceOverwrite && !this.isNativeDesktop()) {
        const existingRaw = localStorage.getItem(STORAGE_KEY);
        if (existingRaw) {
          try {
            const existing = JSON.parse(existingRaw) as { revision?: number };
            if ((existing.revision ?? 0) > (state.revision ?? 0)) {
              return;
            }
          } catch {
            // proceed with overwrite if corrupted
          }
        }
      }

      const payloadState: FarmState = { ...state, lastSavedAt: Date.now() };
      const serialized = JSON.stringify(payloadState);
      localStorage.setItem(STORAGE_KEY, serialized);

      if (window.woollyElectron) {
        window.woollyElectron.saveState(serialized);
      } else if (window.webkit?.messageHandlers?.woollyNative) {
        window.webkit.messageHandlers.woollyNative.postMessage({
          action: 'saveState',
          json: serialized,
        });
      }
      if (broadcast && this.useCrossWindowChannel && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('woollydesk_ipc');
        bc.postMessage({ type: 'STATE_SYNC', payload: payloadState });
        bc.close();
      }
    } catch {
      // ignore quota errors
    }
  }

  public broadcastCommand(type: string, payload?: unknown) {
    if (this.useCrossWindowChannel && 'BroadcastChannel' in window) {
      const bc = new BroadcastChannel('woollydesk_ipc');
      bc.postMessage({ type, payload });
      bc.close();
    }
    if (window.webkit?.messageHandlers?.woollyNative) {
      window.webkit.messageHandlers.woollyNative.postMessage({
        action: 'command',
        type,
        payload,
      });
    }
  }

  public syncDesktopEnvironment(payload: {
    settings: FarmSettings;
    season: Season;
    isNight: boolean;
    paused: boolean;
  }) {
    if (window.woollyElectron) {
      window.woollyElectron.syncDesktopEnvironment(payload);
    } else if (window.webkit?.messageHandlers?.woollyNative) {
      window.webkit.messageHandlers.woollyNative.postMessage({
        action: 'syncEnvironment',
        ...payload,
      });
    }
  }

  public requestFloatingPanel(
    kind: 'shop' | 'settings',
    tab?: string,
    latestState?: FarmState
  ): boolean {
    if (latestState) {
      this.saveFarmState(latestState, false, true);
    }
    if (window.woollyElectron?.isDesktopOverlay) {
      window.woollyElectron.openFloatingWindow(kind, tab);
      return true;
    }
    if (window.webkit?.messageHandlers?.woollyNative) {
      const params = new URLSearchParams(window.location.search);
      if (params.get('role') === 'overlay') {
        window.webkit.messageHandlers.woollyNative.postMessage({
          action: 'openPanel',
          kind,
          tab,
        });
        return true;
      }
    }
    return false;
  }

  public quitApp() {
    if (window.woollyElectron) {
      window.woollyElectron.quitApp();
    } else if (window.webkit?.messageHandlers?.woollyNative) {
      window.webkit.messageHandlers.woollyNative.postMessage({ action: 'quit' });
    }
  }

  public onCommand(cb: (cmd: { type: string; payload?: unknown }) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
}

export const nativeBridge = new NativeBridge();
