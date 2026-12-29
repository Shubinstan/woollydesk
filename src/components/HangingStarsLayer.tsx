import React from 'react';
import { farmSound } from '../audio/soundEngine';
import { STAR_SWATCHES } from '../data/catalog';
import { StarHangLayer, StarStyle } from '../types/farm';

interface HangingStarsLayerProps {
  layer: StarHangLayer;
  styleKind: StarStyle;
  colorIndex: number | 'mixed';
  isNight: boolean;
  topOffsetPx?: number;
  onUiHover: (hover: boolean) => void;
}

const STAR_POSITIONS: Array<[number, number, number]> = [
  [8, 62, 0],
  [21, 96, 1],
  [35, 52, 2],
  [49, 84, 1],
  [63, 58, 0],
  [78, 92, 2],
  [91, 66, 1],
];

export const HangingStarsLayer: React.FC<HangingStarsLayerProps> = ({
  layer,
  styleKind,
  colorIndex,
  isNight,
  topOffsetPx = 0,
  onUiHover,
}) => {
  const pushStar = (el: HTMLElement) => {
    farmSound.chime();
    if (!el.animate) return;
    el.getAnimations()
      .filter((a) => a.id === 'push')
      .forEach((a) => a.cancel());
    const T = 3800;
    const P = 1350;
    const frames: Keyframe[] = [];
    for (let i = 0; i <= 60; i++) {
      const s = (i / 60) * T;
      const w = (2 * Math.PI * s) / P;
      const deg = (Math.exp(-s / 1350) * 18 * Math.sin(w)).toFixed(2);
      frames.push({ rotate: `${deg}deg` });
    }
    el.animate(frames, { duration: T, easing: 'linear', id: 'push' });
  };

  return (
    <div
      className={`wd-hanging-stars ${layer}`}
      style={{ top: `${topOffsetPx}px` }}
    >
      {STAR_POSITIONS.map(([leftPct, lenPx, variant], idx) => {
        const prefix = styleKind === 'ukrainian' ? `star_ua_${variant}` : `star_${variant}`;
        const src = `./assets/${prefix}${isNight ? '_night' : ''}.webp`;

        const swatchIdx =
          colorIndex === 'mixed' ? idx % STAR_SWATCHES.length : colorIndex;
        const hueDeg =
          colorIndex === 'mixed' && idx % 3 === 0
            ? 0
            : ((swatchIdx * 34) % 360) - 30;

        return (
          <span
            key={idx}
            className={`wd-hang-star ${isNight ? 'night' : ''}`}
            style={
              {
                left: `${leftPct}%`,
                '--len': `${lenPx}px`,
                '--dur': `${4.2 + (idx % 3) * 0.65}s`,
                '--del': `${-idx * 1.3}s`,
                '--amp': `${(3.2 + lenPx / 55).toFixed(1)}deg`,
              } as React.CSSProperties
            }
            onMouseEnter={() => onUiHover(true)}
            onMouseLeave={() => onUiHover(false)}
            onClick={(e) => pushStar(e.currentTarget)}
          >
            <img
              src={src}
              alt=""
              style={
                colorIndex !== 'mixed' && swatchIdx > 1
                  ? { filter: `hue-rotate(${hueDeg}deg)` }
                  : undefined
              }
            />
          </span>
        );
      })}
    </div>
  );
};
