import React, { useEffect, useRef, useState } from 'react';
import type { TranslationDict } from '../i18n/translations';
import type { BuildModeAction, DesktopTool, ShopTabId } from '../types/farm';

interface EdgeRoundButtonsProps {
  edge: 'left' | 'right';
  yRatio: number;
  activeTool: DesktopTool;
  buildAction: BuildModeAction;
  closeSignal?: number;
  t: TranslationDict;
  onSelectTool: (tool: DesktopTool) => void;
  onStartBuild: (act: BuildModeAction) => void;
  onOpenShopTab: (tab: ShopTabId) => void;
  onOpenSettings: () => void;
  onDockPositionChange: (edge: 'left' | 'right', yRatio: number) => void;
  onUiHover: (hover: boolean) => void;
}

export const EdgeRoundButtons: React.FC<EdgeRoundButtonsProps> = ({
  edge,
  yRatio,
  activeTool,
  buildAction,
  closeSignal = 0,
  t,
  onSelectTool,
  onStartBuild,
  onOpenShopTab,
  onOpenSettings,
  onDockPositionChange,
  onUiHover,
}) => {
  const [openMenu, setOpenMenu] = useState<'none' | 'home' | 'tools'>('none');
  const dockRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0 });

  useEffect(() => {
    setOpenMenu('none');
  }, [closeSignal]);

  useEffect(() => {
    const onDocDown = (e: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setOpenMenu('none');
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu('none');
    };
    document.addEventListener('pointerdown', onDocDown, true);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDocDown, true);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleDragStart = (e: React.PointerEvent) => {
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
    };
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dist = Math.hypot(
        e.clientX - dragRef.current.startX,
        e.clientY - dragRef.current.startY
      );
      if (dist > 8) {
        dragRef.current.moved = true;
        const newEdge = e.clientX < window.innerWidth / 2 ? 'left' : 'right';
        const newY = Math.min(0.88, Math.max(0.12, e.clientY / window.innerHeight));
        onDockPositionChange(newEdge, newY);
      }
    };
    const onUp = () => {
      if (dragRef.current.active) {
        setTimeout(() => {
          dragRef.current.active = false;
          dragRef.current.moved = false;
        }, 40);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [onDockPositionChange]);

  const toolsList: Array<{ id: DesktopTool; label: string; icon: string }> = [
    { id: 'hand', label: t.toolHand, icon: '✋' },
    { id: 'treat', label: t.toolTreat, icon: '🍎' },
    { id: 'shears', label: t.toolShears, icon: '✂️' },
    { id: 'scythe', label: t.toolScythe, icon: '🌾' },
    { id: 'broom', label: t.toolBroom, icon: '🧹' },
    { id: 'shovel', label: t.toolShovel, icon: '❄️' },
  ];

  return (
    <div
      ref={dockRef}
      className={`wd-edge-dock ${edge}`}
      style={{ top: `${Math.round(yRatio * 100)}%`, transform: 'translateY(-50%)' }}
      onMouseEnter={() => onUiHover(true)}
      onMouseLeave={() => onUiHover(false)}
    >
      {/* Home Circle */}
      <div className="wd-edge-row">
        <button
          type="button"
          className={`wd-round-btn ${openMenu === 'home' ? 'active' : ''}`}
          title={t.home}
          onPointerDown={handleDragStart}
          onClick={() => {
            if (dragRef.current.moved) return;
            setOpenMenu((m) => (m === 'home' ? 'none' : 'home'));
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 10.5L12 3l9 7.5" />
            <path d="M5.5 9v10.5a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9" />
            <path d="M10 20.5v-6h4v6" />
          </svg>
        </button>

        {openMenu === 'home' && (
          <div className="wd-drawer-pills">
            <button
              type="button"
              className="wd-pill-btn"
              onClick={() => {
                onOpenShopTab('farm');
                setOpenMenu('none');
              }}
            >
              🐑 {t.farm}
            </button>
            <button
              type="button"
              className="wd-pill-btn"
              onClick={() => {
                onOpenShopTab('garden');
                setOpenMenu('none');
              }}
            >
              🌸 {t.garden}
            </button>
            <button
              type="button"
              className="wd-pill-btn"
              onClick={() => {
                onOpenShopTab('buildings');
                setOpenMenu('none');
              }}
            >
              🏡 {t.shop}
            </button>
            <button
              type="button"
              className="wd-pill-btn"
              onClick={() => {
                onOpenShopTab('trade');
                setOpenMenu('none');
              }}
            >
              🧶 {t.trade}
            </button>
            <button
              type="button"
              className="wd-pill-btn"
              onClick={() => {
                onOpenShopTab('landscape');
                setOpenMenu('none');
              }}
            >
              🪵 {t.build}
            </button>
            <button
              type="button"
              className="wd-pill-btn"
              onClick={() => {
                onOpenSettings();
                setOpenMenu('none');
              }}
            >
              ⚙️ {t.settings}
            </button>
          </div>
        )}
      </div>

      {/* Tools Circle */}
      <div className="wd-edge-row">
        <button
          type="button"
          className={`wd-round-btn ${
            openMenu === 'tools' || activeTool !== 'hand' || buildAction.kind !== 'none'
              ? 'active'
              : ''
          }`}
          title={t.tools}
          onPointerDown={handleDragStart}
          onClick={() => {
            if (dragRef.current.moved) return;
            setOpenMenu((m) => (m === 'tools' ? 'none' : 'tools'));
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2-2 2.6-2.6z" />
          </svg>
        </button>

        {openMenu === 'tools' && (
          <div className="wd-drawer-pills">
            {toolsList.map((tl) => (
              <button
                key={tl.id}
                type="button"
                className={`wd-pill-btn ${
                  activeTool === tl.id && buildAction.kind === 'none' ? 'selected' : ''
                }`}
                onClick={() => {
                  onSelectTool(tl.id);
                  setOpenMenu('none');
                }}
              >
                <span>{tl.icon}</span>
                <span>{tl.label}</span>
              </button>
            ))}

            <button
              type="button"
              className={`wd-pill-btn ${buildAction.kind === 'move' ? 'selected' : ''}`}
              onClick={() => {
                onStartBuild({ kind: 'move' });
                setOpenMenu('none');
              }}
            >
              <span>✥</span>
              <span>{t.moveItems}</span>
            </button>

            <button
              type="button"
              className={`wd-pill-btn ${buildAction.kind === 'erase' ? 'selected' : ''}`}
              onClick={() => {
                onStartBuild({ kind: 'erase' });
                setOpenMenu('none');
              }}
            >
              <span>📦</span>
              <span>{t.storeToInvBtn}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
