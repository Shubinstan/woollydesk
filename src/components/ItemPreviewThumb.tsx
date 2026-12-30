import React, { useEffect, useRef } from 'react';
import { ACCESSORY_CATALOG } from '../data/catalog';
import {
  drawCatFoodBowl,
  drawCatHouseCozy,
  drawCatTreeTower,
  drawCatWaterBowl,
  drawCollectibleFlower,
  drawContinuousGardenPaths,
  drawFarmBell,
  drawFenceSegment,
  drawGardenPlot,
  drawHayFeeder,
  drawMelissaCat,
  drawSheepAccessory,
  drawSheepHouseAlpine,
  drawSheepHouseStraw,
  drawVetClinic,
  drawWaterTrough,
  getSprite,
  isReady,
} from '../graphics/assetLoader';
import { CollectibleFlowerId, SheepAccessory } from '../types/farm';

interface ItemPreviewThumbProps {
  kind:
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
    | 'custom:melissaCat'
    | 'custom:woodFence'
    | 'custom:woodGate'
    | 'custom:whiteFence'
    | 'custom:whiteGate'
    | 'custom:sandPath'
    | 'custom:stonePath'
    | 'custom:moveTool'
    | 'custom:eraseTool'
    | `flower:${CollectibleFlowerId}`
    | `accessory:${SheepAccessory}`;
  locked?: boolean;
}

export const ItemPreviewThumb: React.FC<ItemPreviewThumbProps> = ({ kind, locked = false }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 74;
    const H = 68;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // Subtle warm meadow ground oval under preview
    ctx.fillStyle = 'rgba(185, 204, 152, 0.32)';
    ctx.beginPath();
    ctx.ellipse(W / 2, H - 11, 28, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    if (kind === 'custom:waterTrough') {
      drawWaterTrough(ctx, W / 2, H - 12, 0.9, 88, false, false);
    } else if (kind === 'custom:hayFeeder') {
      drawHayFeeder(ctx, W / 2, H - 10, 0.9, 14, false);
    } else if (kind === 'custom:catFoodBowl') {
      drawCatFoodBowl(ctx, W / 2, H - 14, 1.15, 92, false);
    } else if (kind === 'custom:catWaterBowl') {
      drawCatWaterBowl(ctx, W / 2, H - 14, 1.15, 92, false, false, 600);
    } else if (kind === 'custom:farmBell') {
      drawFarmBell(ctx, W / 2 - 4, H - 7, 0.9, 0.16, false);
    } else if (kind === 'custom:gardenPlot') {
      drawGardenPlot(
        ctx,
        W / 2,
        H - 11,
        0.68,
        [
          { flowerId: 'meadow_daisy', growth: 1, watered: true },
          { flowerId: 'crimson_poppy', growth: 1, watered: true },
          { flowerId: 'royal_lavender', growth: 1, watered: true },
        ],
        false,
        0
      );
    } else if (kind === 'custom:catHouseCozy') {
      drawCatHouseCozy(ctx, W / 2, H - 7, 0.84, 'summer', false, 1200, true);
    } else if (kind === 'custom:catTreeTower') {
      drawCatTreeTower(ctx, W / 2 - 2, H - 5, 0.74, 'summer', false, 1200, true);
    } else if (kind === 'custom:sheepHouseStraw') {
      drawSheepHouseStraw(ctx, W / 2, H - 7, 0.64, 'summer', false, 1200, 'white');
    } else if (kind === 'custom:sheepHouseAlpine') {
      drawSheepHouseAlpine(ctx, W / 2, H - 6, 0.58, 'summer', false, 1200, 'brown');
    } else if (kind === 'custom:vetClinic') {
      drawVetClinic(ctx, W / 2, H - 6, 0.56, 'summer', false, 0);
    } else if (kind === 'custom:melissaCat') {
      drawMelissaCat(ctx, W / 2 - 2, H - 11, 1.35, 1, 'blep', 1200, false, 0);
    } else if (kind === 'custom:woodFence') {
      drawFenceSegment(ctx, 10, H - 14, W - 10, H - 14, 'wood', false, false, 1.0, false);
    } else if (kind === 'custom:woodGate') {
      drawFenceSegment(ctx, 14, H - 13, W - 14, H - 13, 'wood', true, true, 1.0, false);
    } else if (kind === 'custom:whiteFence') {
      drawFenceSegment(ctx, 10, H - 14, W - 10, H - 14, 'white', false, false, 1.0, false);
    } else if (kind === 'custom:whiteGate') {
      drawFenceSegment(ctx, 14, H - 13, W - 14, H - 13, 'white', true, true, 1.0, false);
    } else if (kind === 'custom:sandPath' || kind === 'custom:stonePath') {
      const st = kind === 'custom:stonePath' ? 'stone' : 'sand';
      drawContinuousGardenPaths(
        ctx,
        [
          { x: 0.16, y: 0.76, r: 0.02, style: st },
          { x: 0.38, y: 0.58, r: 0.02, style: st },
          { x: 0.62, y: 0.48, r: 0.02, style: st },
          { x: 0.84, y: 0.3, r: 0.02, style: st },
        ],
        W,
        H,
        'summer',
        0.72,
        false
      );
    } else if (kind === 'custom:moveTool') {
      ctx.strokeStyle = '#3A2F2A';
      ctx.fillStyle = '#F6CF6A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(W / 2 - 9, H / 2);
      ctx.lineTo(W / 2 + 9, H / 2);
      ctx.moveTo(W / 2, H / 2 - 9);
      ctx.lineTo(W / 2, H / 2 + 9);
      ctx.stroke();
    } else if (kind === 'custom:eraseTool') {
      ctx.strokeStyle = '#3A2F2A';
      ctx.fillStyle = '#EA8A7E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 14, H / 2 - 9, 28, 18, 5);
      ctx.fill();
      ctx.stroke();
    } else if (kind.startsWith('flower:')) {
      const fid = kind.slice(7) as CollectibleFlowerId;
      drawCollectibleFlower(ctx, fid, W / 2, H - 10, 1.55, 1.0, locked ? 0 : 1.2);
    } else if (kind.startsWith('accessory:')) {
      const aid = kind.slice(10) as SheepAccessory;
      const isLambOnly = ACCESSORY_CATALOG.find((a) => a.id === aid)?.ageGroup === 'lamb';
      const spr = getSprite(isLambOnly ? 'sheep_lamb_idle.webp' : 'sheep_white_idle.webp');
      ctx.save();
      ctx.translate(W / 2 - 2, H - 6);
      const bw = isLambOnly ? 60 : 66;
      const bh = bw * 0.75;
      if (isReady(spr)) {
        ctx.drawImage(spr, -bw * 0.48, -bh * 0.9, bw, bh);
      } else {
        ctx.fillStyle = '#FFFDF7';
        ctx.strokeStyle = '#3A2F2A';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(-2, -20, 15, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isLambOnly ? '#BFAEA4' : '#3A2F2A';
        ctx.beginPath();
        ctx.ellipse(12, -26, 6, 5, 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      drawSheepAccessory(ctx, aid, bw, bh, 1, {
        isLamb: isLambOnly,
        nowMs: 800,
      });
      ctx.restore();
    }
  }, [kind, locked]);

  return (
    <canvas
      ref={ref}
      style={{
        width: 74,
        height: 68,
        filter: locked ? 'grayscale(0.85) opacity(0.55)' : undefined,
      }}
    />
  );
};
