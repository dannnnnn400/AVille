import { BUILDING_MAP } from '../data/buildings';
import { MAP_SIZE, PARCEL_GRID, PARCEL_SIZE, getParcelCost, getParcelKey } from './mapGenerator';
import {
  ActiveTool,
  BuildingDef,
  BuildingId,
  Disaster,
  FloatingText,
  MovingUnit,
  PlacedBuilding,
  TileData,
} from '../types/game';

export const TILE_W = 64;
export const TILE_H = 32;

export interface CameraState {
  x: number; // world screen X offset at center
  y: number; // world screen Y offset at center
  zoom: number;
}

export function tileToWorld(tx: number, ty: number): { wx: number; wy: number } {
  return {
    wx: (tx - ty) * (TILE_W / 2),
    wy: (tx + ty) * (TILE_H / 2),
  };
}

export function worldToTile(wx: number, wy: number): { tx: number; ty: number } {
  const tx = (wx / (TILE_W / 2) + wy / (TILE_H / 2)) / 2;
  const ty = (wy / (TILE_H / 2) - wx / (TILE_W / 2)) / 2;
  return { tx, ty };
}

export function screenToWorld(
  sx: number,
  sy: number,
  cam: CameraState,
  canvasW: number,
  canvasH: number
): { wx: number; wy: number } {
  return {
    wx: (sx - canvasW / 2) / cam.zoom + cam.x,
    wy: (sy - canvasH / 2) / cam.zoom + cam.y,
  };
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  w = TILE_W,
  h = TILE_H
) {
  ctx.beginPath();
  ctx.moveTo(wx, wy);
  ctx.lineTo(wx + w / 2, wy + h / 2);
  ctx.lineTo(wx, wy + h);
  ctx.lineTo(wx - w / 2, wy + h / 2);
  ctx.closePath();
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  sizeTiles: number,
  heightPx: number,
  topColor: string,
  leftColor: string,
  rightColor: string,
  inset = 3
) {
  const hw = (TILE_W * sizeTiles) / 2 - inset;
  const hh = (TILE_H * sizeTiles) / 2 - inset * 0.5;
  const baseY = wy + (TILE_H * sizeTiles) / 2;

  // Center of footprint diamond is (wx, baseY)
  const topX = wx;
  const topY = baseY - hh - heightPx;
  const rightX = wx + hw;
  const rightY = baseY - heightPx;
  const bottomX = wx;
  const bottomY = baseY + hh - heightPx;
  const leftX = wx - hw;
  const leftY = baseY - heightPx;

  // Left wall
  ctx.fillStyle = leftColor;
  ctx.beginPath();
  ctx.moveTo(leftX, leftY);
  ctx.lineTo(bottomX, bottomY);
  ctx.lineTo(bottomX, bottomY + heightPx);
  ctx.lineTo(leftX, leftY + heightPx);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Right wall
  ctx.fillStyle = rightColor;
  ctx.beginPath();
  ctx.moveTo(bottomX, bottomY);
  ctx.lineTo(rightX, rightY);
  ctx.lineTo(rightX, rightY + heightPx);
  ctx.lineTo(bottomX, bottomY + heightPx);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Roof
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(topX, topY);
  ctx.lineTo(rightX, rightY);
  ctx.lineTo(bottomX, bottomY);
  ctx.lineTo(leftX, leftY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawPitchedRoof(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  sizeTiles: number,
  wallHeight: number,
  peakHeight: number,
  leftSlope: string,
  rightSlope: string,
  inset = 3
) {
  const hw = (TILE_W * sizeTiles) / 2 - inset;
  const hh = (TILE_H * sizeTiles) / 2 - inset * 0.5;
  const baseY = wy + (TILE_H * sizeTiles) / 2 - wallHeight;

  const apexX = wx;
  const apexY = baseY - peakHeight;

  // Left slope
  ctx.fillStyle = leftSlope;
  ctx.beginPath();
  ctx.moveTo(wx - hw, baseY);
  ctx.lineTo(wx, baseY + hh);
  ctx.lineTo(apexX, apexY);
  ctx.lineTo(wx, baseY - hh);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Right slope
  ctx.fillStyle = rightSlope;
  ctx.beginPath();
  ctx.moveTo(wx, baseY + hh);
  ctx.lineTo(wx + hw, baseY);
  ctx.lineTo(wx, baseY - hh);
  ctx.lineTo(apexX, apexY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawTree(ctx: CanvasRenderingContext2D, wx: number, wy: number, snowy: boolean, scale = 1) {
  // Soft ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.beginPath();
  ctx.ellipse(wx + 2 * scale, wy + 1 * scale, 7 * scale, 3.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#78350f';
  ctx.fillRect(wx - 2 * scale, wy - 6 * scale, 4 * scale, 8 * scale);

  if (snowy) {
    ctx.fillStyle = '#14532d';
    ctx.beginPath();
    ctx.moveTo(wx, wy - 25 * scale);
    ctx.lineTo(wx + 9.5 * scale, wy - 6 * scale);
    ctx.lineTo(wx - 9.5 * scale, wy - 6 * scale);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(wx, wy - 25 * scale);
    ctx.lineTo(wx, wy - 6 * scale);
    ctx.lineTo(wx - 9.5 * scale, wy - 6 * scale);
    ctx.closePath();
    ctx.fill();

    // Snow cap
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(wx, wy - 25 * scale);
    ctx.lineTo(wx + 5 * scale, wy - 14 * scale);
    ctx.lineTo(wx - 5 * scale, wy - 14 * scale);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.arc(wx + 2 * scale, wy - 11 * scale, 7.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(wx - 1.5 * scale, wy - 12 * scale, 7.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(wx - 2.5 * scale, wy - 14.5 * scale, 5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBuildingVisual(
  ctx: CanvasRenderingContext2D,
  b: PlacedBuilding,
  def: BuildingDef,
  wx: number,
  wy: number,
  time: number,
  selected: boolean
) {
  const s = b.size;
  const centerY = wy + (TILE_H * s) / 2;

  // Base pad shadow
  drawDiamond(ctx, wx, wy + 2, TILE_W * s - 4, TILE_H * s - 2);
  ctx.fillStyle = selected ? 'rgba(56, 189, 248, 0.35)' : 'rgba(15, 23, 42, 0.14)';
  ctx.fill();
  if (selected) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const lvlBoost = Math.min(3, b.level - 1) * 4;

  switch (def.id) {
    case 'cottage': {
      drawIsoBox(ctx, wx, wy, 1, 14 + lvlBoost, '#fca5a5', '#fef3c7', '#fde68a', 8);
      drawPitchedRoof(ctx, wx, wy, 1, 14 + lvlBoost, 10, '#ef4444', '#dc2626', 6);
      // Door
      ctx.fillStyle = '#78350f';
      ctx.fillRect(wx - 3, centerY - 8, 5, 7);
      break;
    }
    case 'townhouse': {
      drawIsoBox(ctx, wx, wy, 1, 22 + lvlBoost, '#fdba74', '#fff7ed', '#fed7aa', 7);
      drawPitchedRoof(ctx, wx, wy, 1, 22 + lvlBoost, 9, '#ea580c', '#c2410c', 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(wx - 7, centerY - 17, 4, 4);
      ctx.fillRect(wx + 3, centerY - 17, 4, 4);
      break;
    }
    case 'beach_house': {
      // Wooden coastal deck on stilts
      drawIsoBox(ctx, wx, wy + 2, 0.95, 5, '#d97706', '#b45309', '#92400e', 6);
      // Pastel beach cabin
      drawIsoBox(ctx, wx - 2, wy - 2, 0.72, 14 + lvlBoost, '#bae6fd', '#f0f9ff', '#e0f2fe', 7);
      drawPitchedRoof(ctx, wx - 2, wy - 2, 0.72, 14 + lvlBoost, 8, '#0284c7', '#0369a1', 6);
      // Beach umbrella on deck
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(wx + 11, centerY - 2);
      ctx.lineTo(wx + 11, centerY - 12);
      ctx.stroke();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(wx + 11, centerY - 12, 5.5, Math.PI, 0);
      ctx.fill();
      break;
    }
    case 'mansion': {
      // Lawn & pool
      drawDiamond(ctx, wx, wy + 4, TILE_W * 2 - 8, TILE_H * 2 - 4);
      ctx.fillStyle = '#86efac';
      ctx.fill();
      drawDiamond(ctx, wx + 12, wy + 24, 24, 12);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();

      drawIsoBox(ctx, wx - 6, wy + 2, 1.4, 24 + lvlBoost, '#fef08a', '#fefce8', '#fef9c3', 4);
      drawPitchedRoof(ctx, wx - 6, wy + 2, 1.4, 24 + lvlBoost, 11, '#ca8a04', '#a16207', 2);
      break;
    }
    case 'apartment': {
      const h = 44 + lvlBoost * 2;
      drawIsoBox(ctx, wx, wy, 2, h, '#e2e8f0', '#94a3b8', '#cbd5e1', 10);
      // Window grid
      ctx.fillStyle = b.hasPower ? '#fef08a' : '#334155';
      for (let row = 0; row < 4; row++) {
        ctx.fillRect(wx - 22, centerY - 12 - row * 9, 6, 4);
        ctx.fillRect(wx - 11, centerY - 7 - row * 9, 6, 4);
        ctx.fillRect(wx + 6, centerY - 7 - row * 9, 6, 4);
        ctx.fillRect(wx + 17, centerY - 12 - row * 9, 6, 4);
      }
      break;
    }
    case 'neon_district': {
      const h = 68 + lvlBoost * 3;
      drawIsoBox(ctx, wx, wy, 2, h, '#312e81', '#0f172a', '#1e1b4b', 10);
      // Glowing Asian metropolis windows & vertical neon signs
      ctx.fillStyle = b.hasPower ? '#38bdf8' : '#334155';
      for (let row = 0; row < 6; row++) {
        ctx.fillRect(wx - 20, centerY - 12 - row * 9, 14, 3);
        ctx.fillRect(wx + 6, centerY - 12 - row * 9, 14, 3);
      }
      // Vertical neon billboard strips
      ctx.fillStyle = b.hasPower ? '#ec4899' : '#475569';
      ctx.fillRect(wx - 25, centerY - 52, 4, 28);
      ctx.fillStyle = b.hasPower ? '#22d3ee' : '#475569';
      ctx.fillRect(wx + 21, centerY - 46, 4, 24);
      // Spire
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx, centerY - h);
      ctx.lineTo(wx, centerY - h - 18);
      ctx.stroke();
      break;
    }
    case 'skyscraper_res': {
      const h = 76 + lvlBoost * 3;
      drawIsoBox(ctx, wx, wy, 2, h, '#93c5fd', '#1e40af', '#2563eb', 12);
      drawIsoBox(ctx, wx, wy - h, 1.2, 12, '#dbeafe', '#3b82f6', '#60a5fa', 12);
      ctx.fillStyle = b.hasPower ? '#bae6fd' : '#1e293b';
      for (let row = 0; row < 7; row++) {
        ctx.fillRect(wx - 18, centerY - 14 - row * 9, 12, 3);
        ctx.fillRect(wx + 6, centerY - 14 - row * 9, 12, 3);
      }
      break;
    }
    case 'wheat_farm': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#a16207';
      ctx.fill();
      // Golden crop rows
      ctx.strokeStyle = b.readyToCollect ? '#facc15' : '#84cc16';
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(wx - 24 + i * 7, centerY - 6 + i * 3);
        ctx.lineTo(wx + 12 + i * 7, centerY + 12 + i * 3);
        ctx.stroke();
      }
      // Barn
      drawIsoBox(ctx, wx - 16, wy + 8, 0.8, 16, '#fca5a5', '#dc2626', '#b91c1c', 2);
      drawPitchedRoof(ctx, wx - 16, wy + 8, 0.8, 16, 8, '#f8fafc', '#cbd5e1', 1);
      break;
    }
    case 'greenhouse': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#86efac';
      ctx.fill();
      drawIsoBox(ctx, wx, wy, 1.8, 18, 'rgba(186,230,253,0.9)', 'rgba(125,211,252,0.85)', 'rgba(56,189,248,0.85)', 8);
      break;
    }
    case 'animal_ranch': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#bef264';
      ctx.fill();
      drawIsoBox(ctx, wx - 16, wy + 6, 0.85, 16, '#fdba74', '#b45309', '#92400e', 2);
      // Animated tiny cows/sheep
      const hop = Math.sin(time * 3 + b.x) * 2;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(wx + 10, centerY + 2 + hop, 5, 3.5, 0, 0, Math.PI * 2);
      ctx.ellipse(wx + 20, centerY - 4 - hop * 0.5, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx + 10, centerY + hop, 2, 2);
      break;
    }
    case 'wildlife_sanctuary': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#4ade80';
      ctx.fill();
      drawTree(ctx, wx - 14, centerY + 2, false, 1.1);
      drawTree(ctx, wx + 14, centerY - 2, false, 1.0);
      drawTree(ctx, wx, centerY + 10, false, 0.9);
      break;
    }
    case 'bakery_shop': {
      drawIsoBox(ctx, wx, wy, 1, 18, '#fda4af', '#fff1f2', '#ffe4e6', 7);
      // Awning stripes
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(wx - 11, centerY - 12, 22, 4);
      break;
    }
    case 'supermarket': {
      drawIsoBox(ctx, wx, wy, 2, 22, '#f8fafc', '#f43f5e', '#e11d48', 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(wx - 16, centerY - 14, 32, 5);
      break;
    }
    case 'mall': {
      drawIsoBox(ctx, wx, wy, 2, 28 + lvlBoost, '#fbcfe8', '#db2777', '#be185d', 6);
      drawIsoBox(ctx, wx, wy - 28 - lvlBoost, 1.2, 8, '#bae6fd', '#0284c7', '#38bdf8', 8);
      break;
    }
    case 'textile_factory': {
      drawIsoBox(ctx, wx, wy, 2, 24, '#cbd5e1', '#64748b', '#475569', 8);
      // Chimney & smoke
      drawIsoBox(ctx, wx + 16, wy + 6, 0.4, 38, '#475569', '#334155', '#1e293b', 2);
      const puff = (time * 18) % 18;
      ctx.fillStyle = `rgba(226,232,240,${1 - puff / 18})`;
      ctx.beginPath();
      ctx.arc(wx + 16, centerY - 38 - puff, 4 + puff * 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'tech_park': {
      drawIsoBox(ctx, wx, wy, 2, 30, '#a5f3fc', '#0e7490', '#155e75', 8);
      drawIsoBox(ctx, wx + 8, wy + 8, 1, 42, '#cffafe', '#06b6d4', '#0891b2', 10);
      break;
    }
    case 'police_station': {
      drawIsoBox(ctx, wx, wy, 2, 24, '#dbeafe', '#1e3a8a', '#1d4ed8', 9);
      // Police flashing beacon
      const flash = Math.sin(time * 8) > 0;
      ctx.fillStyle = flash ? '#ef4444' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(wx, centerY - 28, 3.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'fire_station': {
      drawIsoBox(ctx, wx, wy, 2, 22, '#fecaca', '#b91c1c', '#dc2626', 9);
      // Garage bays
      ctx.fillStyle = '#fef2f2';
      ctx.fillRect(wx - 18, centerY - 8, 8, 10);
      ctx.fillRect(wx + 8, centerY - 8, 8, 10);
      break;
    }
    case 'maternity_hospital': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#ffe4e6';
      ctx.fill();
      drawIsoBox(ctx, wx, wy, 1.8, 26 + lvlBoost, '#fff1f2', '#fecdd3', '#fda4af', 8);
      // Warm coral cross + heart accent
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(wx - 5, centerY - 30 - lvlBoost, 10, 3.5);
      ctx.fillRect(wx - 1.7, centerY - 33 - lvlBoost, 3.5, 10);
      break;
    }
    case 'hospital': {
      drawIsoBox(ctx, wx, wy, 2, 34, '#ffffff', '#e2e8f0', '#cbd5e1', 8);
      // Red cross on roof
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(wx - 6, centerY - 40, 12, 4);
      ctx.fillRect(wx - 2, centerY - 44, 4, 12);
      break;
    }
    case 'elementary_school': {
      // Schoolyard patio
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#fef3c7';
      ctx.fill();
      // Main brick & warm yellow school building
      drawIsoBox(ctx, wx, wy + 2, 1.5, 20 + lvlBoost, '#fde047', '#f59e0b', '#d97706', 8);
      drawPitchedRoof(ctx, wx, wy + 2, 1.5, 20 + lvlBoost, 9, '#b45309', '#92400e', 7);
      // Flagpole in courtyard
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(wx + 18, centerY + 6);
      ctx.lineTo(wx + 18, centerY - 18);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(wx + 18, centerY - 18, 7, 4);
      break;
    }
    case 'high_school': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();
      // Sports basketball court in front
      drawDiamond(ctx, wx + 10, wy + 22, 26, 13);
      ctx.fillStyle = '#0284c7';
      ctx.fill();
      // Two-wing campus building
      drawIsoBox(ctx, wx - 6, wy - 2, 1.5, 24 + lvlBoost, '#f8fafc', '#ea580c', '#c2410c', 6);
      drawIsoBox(ctx, wx - 6, wy - 26 - lvlBoost, 0.8, 6, '#fed7aa', '#9a3412', '#7c2d12', 4);
      break;
    }
    case 'university': {
      // Lush university quad
      drawDiamond(ctx, wx, wy + 2, TILE_W * 3 - 8, TILE_H * 3 - 4);
      ctx.fillStyle = '#4ade80';
      ctx.fill();
      drawDiamond(ctx, wx, wy + 12, TILE_W * 2.2, TILE_H * 2.2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      // Main grand hall
      drawIsoBox(ctx, wx, wy + 2, 2.1, 30 + lvlBoost, '#f8fafc', '#e2e8f0', '#cbd5e1', 10);
      drawPitchedRoof(ctx, wx, wy + 2, 2.1, 30 + lvlBoost, 11, '#4f46e5', '#4338ca', 8);
      // Classical dome
      ctx.fillStyle = '#6366f1';
      ctx.beginPath();
      ctx.arc(wx, centerY - 38 - lvlBoost, 12, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(wx - 1.5, centerY - 54 - lvlBoost, 3, 6);
      break;
    }
    case 'recycling_center': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();
      drawIsoBox(ctx, wx - 4, wy + 2, 1.4, 20 + lvlBoost, '#bbf7d0', '#16a34a', '#15803d', 6);
      // Solar panels on roof
      drawIsoBox(ctx, wx - 4, wy - 18 - lvlBoost, 0.9, 3, '#1e3a8a', '#1d4ed8', '#0f172a', 4);
      // Sorting bins (blue, yellow, green)
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(wx + 12, centerY + 2, 5, 5);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(wx + 18, centerY - 1, 5, 5);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(wx + 24, centerY - 4, 5, 5);
      break;
    }
    case 'city_hall': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 3 - 8, TILE_H * 3 - 4);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      // Civic hall base
      drawIsoBox(ctx, wx, wy + 6, 2.3, 26 + lvlBoost, '#f8fafc', '#cbd5e1', '#94a3b8', 8);
      // Central clock & golden dome tower
      drawIsoBox(ctx, wx, wy - 20 - lvlBoost, 0.9, 24, '#f1f5f9', '#94a3b8', '#64748b', 4);
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(wx, centerY - 52 - lvlBoost, 11, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(wx, centerY - 36 - lvlBoost, 3.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'roundabout': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 4, TILE_H * 2 - 2);
      ctx.fillStyle = '#334155';
      ctx.fill();
      // Outer asphalt ring & dashed markings
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(wx, centerY, 34, 17, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Central landscaped green island + fountain
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(wx, centerY, 17, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(wx, centerY, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bus_station': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#475569';
      ctx.fill();
      // Bus bays & shelter canopy
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(wx - 20, centerY - 4, 40, 12);
      drawIsoBox(ctx, wx - 4, wy + 2, 1.3, 14, '#fbbf24', '#d97706', '#b45309', 8);
      break;
    }
    case 'metro_station': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();
      // Glass subway canopy
      drawIsoBox(ctx, wx, wy + 4, 1.4, 14, '#bae6fd', '#38bdf8', '#0284c7', 10);
      // Iconic Metro M totem
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(wx + 18, centerY - 18, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('M', wx + 18, centerY - 15);
      break;
    }
    case 'internet_tower': {
      drawIsoBox(ctx, wx, wy, 1, 10, '#ddd6fe', '#5b21b6', '#6d28d9', 14);
      ctx.strokeStyle = '#7c3aed';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(wx, centerY - 10);
      ctx.lineTo(wx, centerY - 38);
      ctx.stroke();
      const pulse = (time * 1.5) % 1;
      ctx.strokeStyle = `rgba(139, 92, 246, ${1 - pulse})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(wx, centerY - 38, 4 + pulse * 12, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'data_center': {
      drawIsoBox(ctx, wx, wy, 2, 26, '#ede9fe', '#4c1d95', '#5b21b6', 8);
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, centerY - 32, 9, Math.PI, 0);
      ctx.stroke();
      break;
    }
    case 'wind_turbine': {
      drawIsoBox(ctx, wx, wy, 1, 6, '#e2e8f0', '#94a3b8', '#cbd5e1', 16);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wx, centerY - 6);
      ctx.lineTo(wx, centerY - 38);
      ctx.stroke();
      // Spinning blades
      const hubX = wx;
      const hubY = centerY - 38;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) {
        const ang = time * 3.2 + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(hubX, hubY);
        ctx.lineTo(hubX + Math.cos(ang) * 14, hubY + Math.sin(ang) * 14);
        ctx.stroke();
      }
      break;
    }
    case 'solar_plant': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#fef9c3';
      ctx.fill();
      for (let r = -1; r <= 1; r++) {
        drawIsoBox(ctx, wx + r * 14, wy + 12 + Math.abs(r) * 2, 0.7, 5, '#1d4ed8', '#1e3a8a', '#0f172a', 2);
      }
      break;
    }
    case 'hydro_dam': {
      drawIsoBox(ctx, wx, wy, 2, 32, '#e2e8f0', '#475569', '#64748b', 6);
      // Blue turbine water spill
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(wx - 12, centerY - 22);
      ctx.lineTo(wx + 4, centerY - 14);
      ctx.lineTo(wx + 4, centerY + 8);
      ctx.lineTo(wx - 12, centerY);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'nuclear_plant': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 3 - 8, TILE_H * 3 - 4);
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();
      // Twin cooling towers
      [-20, 18].forEach((ox) => {
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(wx + ox - 12, centerY);
        ctx.lineTo(wx + ox - 8, centerY - 46);
        ctx.lineTo(wx + ox + 8, centerY - 46);
        ctx.lineTo(wx + ox + 12, centerY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.ellipse(wx + ox, centerY - 46, 8, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        const steam = (time * 16 + ox) % 20;
        ctx.fillStyle = `rgba(255,255,255,${0.8 - steam / 25})`;
        ctx.beginPath();
        ctx.arc(wx + ox, centerY - 50 - steam, 5 + steam * 0.25, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
    case 'water_tower': {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx - 7, centerY + 2);
      ctx.lineTo(wx - 4, centerY - 18);
      ctx.moveTo(wx + 7, centerY + 2);
      ctx.lineTo(wx + 4, centerY - 18);
      ctx.stroke();
      drawIsoBox(ctx, wx, wy - 14, 0.7, 14, '#7dd3fc', '#0284c7', '#0369a1', 6);
      break;
    }
    case 'water_plant': {
      drawIsoBox(ctx, wx, wy, 2, 16, '#cffafe', '#0891b2', '#0e7490', 8);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(wx - 12, centerY - 16, 12, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(wx + 12, centerY - 16, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'nature_park': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#4ade80';
      ctx.fill();
      drawDiamond(ctx, wx, wy + 18, 22, 11);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      drawTree(ctx, wx - 18, centerY, false, 1.0);
      drawTree(ctx, wx + 18, centerY, false, 1.0);
      drawTree(ctx, wx, centerY - 10, false, 0.9);
      break;
    }
    case 'botanical_garden': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#86efac';
      ctx.fill();
      // Glass dome conservatory
      ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.beginPath();
      ctx.arc(wx, centerY - 4, 20, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.beginPath();
      ctx.ellipse(wx, centerY - 4, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      drawTree(ctx, wx - 20, centerY + 6, false, 0.75);
      drawTree(ctx, wx + 20, centerY + 6, false, 0.75);
      break;
    }
    case 'cinema': {
      drawIsoBox(ctx, wx, wy, 2, 26 + lvlBoost, '#334155', '#1e293b', '#0f172a', 8);
      // Glowing marquee sign & neon strips
      ctx.fillStyle = b.hasPower ? '#facc15' : '#475569';
      ctx.fillRect(wx - 20, centerY - 16, 40, 6);
      ctx.fillStyle = b.hasPower ? '#f43f5e' : '#334155';
      ctx.fillRect(wx - 16, centerY - 26 - lvlBoost, 32, 5);
      // Red carpet
      ctx.fillStyle = '#e11d48';
      ctx.fillRect(wx - 4, centerY + 2, 8, 10);
      break;
    }
    case 'bowling_arcade': {
      drawIsoBox(ctx, wx, wy, 2, 22 + lvlBoost, '#c084fc', '#7e22ce', '#581c87', 8);
      // Neon arcade band
      ctx.fillStyle = b.hasPower ? '#f472b6' : '#475569';
      ctx.fillRect(wx - 18, centerY - 14, 36, 4);
      // Iconic bowling pin on roof
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(wx, centerY - 30 - lvlBoost, 4, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(wx - 3, centerY - 33 - lvlBoost, 6, 2);
      break;
    }
    case 'theater': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      drawIsoBox(ctx, wx, wy + 2, 1.7, 28 + lvlBoost, '#fda4af', '#be123c', '#9f1239', 8);
      drawPitchedRoof(ctx, wx, wy + 2, 1.7, 28 + lvlBoost, 10, '#facc15', '#eab308', 7);
      // White classical facade columns
      ctx.fillStyle = '#f8fafc';
      for (let ox = -12; ox <= 12; ox += 8) {
        ctx.fillRect(wx + ox - 1.5, centerY - 12, 3, 14);
      }
      break;
    }
    case 'soccer_stadium': {
      // Stadium outer apron
      drawDiamond(ctx, wx, wy + 2, TILE_W * 3 - 4, TILE_H * 3 - 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fill();
      // Grandstand tiered seating
      drawIsoBox(ctx, wx, wy + 2, 2.8, 18 + lvlBoost, '#e2e8f0', '#475569', '#334155', 4);
      // Inner lush green soccer pitch
      drawDiamond(ctx, wx, wy + 18 - lvlBoost, TILE_W * 2.1, TILE_H * 2.1);
      ctx.fillStyle = '#16a34a';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Center circle & halfway line
      const pitchCY = wy + 18 - lvlBoost + TILE_H * 1.05;
      ctx.beginPath();
      ctx.ellipse(wx, pitchCY, 10, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(wx - 22, pitchCY + 11);
      ctx.lineTo(wx + 22, pitchCY - 11);
      ctx.stroke();
      // 4 corner floodlight towers
      const towers = [
        [wx - 58, centerY - 10],
        [wx + 58, centerY - 10],
        [wx, centerY - 48],
        [wx, centerY + 18],
      ];
      for (const [txp, typ] of towers) {
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(txp, typ);
        ctx.lineTo(txp, typ - 22);
        ctx.stroke();
        ctx.fillStyle = b.hasPower ? '#fef08a' : '#475569';
        ctx.fillRect(txp - 4, typ - 25, 8, 4);
      }
      break;
    }
    case 'amusement_park': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 3 - 8, TILE_H * 3 - 4);
      ctx.fillStyle = '#fde68a';
      ctx.fill();
      // Rotating Ferris Wheel
      const cx = wx;
      const cy = centerY - 28;
      const r = 24;
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      // Support legs
      ctx.strokeStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 14, centerY + 6);
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 14, centerY + 6);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = time * 1.1 + (i * Math.PI) / 4;
        const gx = cx + Math.cos(a) * r;
        const gy = cy + Math.sin(a) * r;
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(gx, gy);
        ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(gx, gy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'beach_resort': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#fde68a';
      ctx.fill();
      drawIsoBox(ctx, wx - 4, wy - 2, 1.5, 34, '#fffbeb', '#f59e0b', '#fbbf24', 6);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(wx + 16, centerY + 8, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'ski_resort': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      // Alpine chalet
      drawIsoBox(ctx, wx - 12, wy + 6, 1.1, 18, '#fef3c7', '#92400e', '#78350f', 4);
      drawPitchedRoof(ctx, wx - 12, wy + 6, 1.1, 18, 12, '#f1f5f9', '#cbd5e1', 2);
      // Ski slope flags
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(wx + 8, centerY - 24);
      ctx.lineTo(wx + 28, centerY + 12);
      ctx.stroke();
      break;
    }
    case 'train_station': {
      drawIsoBox(ctx, wx, wy, 2, 20, '#e0f2fe', '#0369a1', '#0284c7', 7);
      drawPitchedRoof(ctx, wx, wy, 2, 20, 8, '#38bdf8', '#0284c7', 7);
      break;
    }
    case 'heliport': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(wx, centerY, 20, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 12px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('H', wx, centerY + 4);
      break;
    }
    case 'port': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#94a3b8';
      ctx.fill();
      drawIsoBox(ctx, wx - 10, wy + 4, 1, 16, '#dbeafe', '#1d4ed8', '#1e40af', 4);
      // Crane
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wx + 12, centerY + 4);
      ctx.lineTo(wx + 12, centerY - 26);
      ctx.lineTo(wx + 28, centerY - 18);
      ctx.stroke();
      break;
    }
    case 'airport': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 3 - 8, TILE_H * 3 - 4);
      ctx.fillStyle = '#475569';
      ctx.fill();
      // Runway dashes
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(wx - 45, centerY - 16);
      ctx.lineTo(wx + 45, centerY + 24);
      ctx.stroke();
      ctx.setLineDash([]);
      // Control tower + terminal
      drawIsoBox(ctx, wx - 18, wy + 12, 1.2, 22, '#e0f2fe', '#0284c7', '#0369a1', 4);
      drawIsoBox(ctx, wx + 10, wy + 2, 0.5, 42, '#bae6fd', '#64748b', '#94a3b8', 2);
      break;
    }
    case 'chapel': {
      // Stone churchyard plaza
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();
      // Main church nave
      drawIsoBox(ctx, wx, wy + 2, 1.5, 22 + lvlBoost, '#fef3c7', '#f8fafc', '#e2e8f0', 8);
      drawPitchedRoof(ctx, wx, wy + 2, 1.5, 22 + lvlBoost, 11, '#b45309', '#92400e', 6);
      // Bell tower steeple
      drawIsoBox(ctx, wx - 14, wy - 2, 0.65, 42 + lvlBoost, '#f8fafc', '#f1f5f9', '#cbd5e1', 3);
      drawPitchedRoof(ctx, wx - 14, wy - 2, 0.65, 42 + lvlBoost, 15, '#78350f', '#451a03', 2);
      // Golden cross atop steeple
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(wx - 14, centerY - 58 - lvlBoost);
      ctx.lineTo(wx - 14, centerY - 68 - lvlBoost);
      ctx.moveTo(wx - 18, centerY - 64 - lvlBoost);
      ctx.lineTo(wx - 10, centerY - 64 - lvlBoost);
      ctx.stroke();
      // Stained glass rose window
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(wx + 6, centerY - 12, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1;
      ctx.stroke();
      break;
    }
    case 'cathedral': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 3 - 8, TILE_H * 3 - 4);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      // Central grand nave
      drawIsoBox(ctx, wx, wy + 4, 2.2, 34 + lvlBoost, '#f1f5f9', '#f8fafc', '#cbd5e1', 10);
      drawPitchedRoof(ctx, wx, wy + 4, 2.2, 34 + lvlBoost, 15, '#475569', '#334155', 8);
      // Twin Gothic spires
      [-20, 18].forEach((ox) => {
        drawIsoBox(ctx, wx + ox, wy - 4, 0.7, 56 + lvlBoost, '#f8fafc', '#e2e8f0', '#cbd5e1', 3);
        drawPitchedRoof(ctx, wx + ox, wy - 4, 0.7, 56 + lvlBoost, 18, '#1e293b', '#0f172a', 2);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx + ox, centerY - 68 - lvlBoost);
        ctx.lineTo(wx + ox, centerY - 77 - lvlBoost);
        ctx.moveTo(wx + ox - 3, centerY - 73 - lvlBoost);
        ctx.lineTo(wx + ox + 3, centerY - 73 - lvlBoost);
        ctx.stroke();
      });
      // Ornate Rose Window
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(wx, centerY - 18, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      break;
    }
    case 'ocean_aquarium': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 2 - 6, TILE_H * 2 - 3);
      ctx.fillStyle = '#bae6fd';
      ctx.fill();
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(wx, centerY - 8, 22, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = 'rgba(125,211,252,0.7)';
      ctx.beginPath();
      ctx.ellipse(wx, centerY - 8, 22, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'observatory': {
      drawIsoBox(ctx, wx, wy, 2, 48, '#f3e8ff', '#6b21a8', '#7e22ce', 12);
      ctx.fillStyle = '#e9d5ff';
      ctx.beginPath();
      ctx.arc(wx, centerY - 52, 14, Math.PI, 0);
      ctx.fill();
      break;
    }
    case 'space_center': {
      drawDiamond(ctx, wx, wy + 2, TILE_W * 3 - 8, TILE_H * 3 - 4);
      ctx.fillStyle = '#334155';
      ctx.fill();
      // Launch pad & tall rocket
      drawIsoBox(ctx, wx - 16, wy + 20, 1.1, 14, '#cbd5e1', '#64748b', '#475569', 4);
      // Gantry tower
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wx + 12, centerY);
      ctx.lineTo(wx + 12, centerY - 64);
      ctx.stroke();
      // Rocket body
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(wx - 5, centerY - 58, 10, 50);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(wx, centerY - 72);
      ctx.lineTo(wx + 6, centerY - 58);
      ctx.lineTo(wx - 6, centerY - 58);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default: {
      drawIsoBox(ctx, wx, wy, s, 22, def.accentColor, '#cbd5e1', '#94a3b8', 8);
    }
  }

  // Fire overlay
  if (b.onFire) {
    const f = Math.sin(time * 12) * 3;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.beginPath();
    ctx.arc(wx, centerY - 18 + f, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(wx, centerY - 16 - f * 0.5, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.damaged) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.arc(wx, centerY - 14, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', wx, centerY - 10);
  }
}

export interface RenderContextData {
  tiles: TileData[][];
  buildings: PlacedBuilding[];
  unlockedParcels: Set<string>;
  camera: CameraState;
  activeTool: ActiveTool;
  hoverTile: { x: number; y: number } | null;
  selectedBuildingUid: string | null;
  units: MovingUnit[];
  disasters: Disaster[];
  floatingTexts: FloatingText[];
  creativeMode: boolean;
  time: number;
  canPlaceFn: (defId: BuildingId, tx: number, ty: number) => boolean;
}

export function renderIsoWorld(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  data: RenderContextData
) {
  const {
    tiles,
    buildings,
    unlockedParcels,
    camera,
    activeTool,
    hoverTile,
    selectedBuildingUid,
    units,
    disasters,
    floatingTexts,
    creativeMode,
    time,
    canPlaceFn,
  } = data;

  // Sky / Sea ambient backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, '#0ea5e9');
  skyGrad.addColorStop(1, '#0369a1');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  // Build quick lookup of buildings anchored at (x,y) -> wait, draw at front-most tile!
  const buildingFrontMap = new Map<string, PlacedBuilding>();
  for (const b of buildings) {
    const fx = b.x + b.size - 1;
    const fy = b.y + b.size - 1;
    buildingFrontMap.set(`${fx},${fy}`, b);
  }

  // Visible world bounds for culling
  const pad = 160;
  const minWX = camera.x - width / (2 * camera.zoom) - pad;
  const maxWX = camera.x + width / (2 * camera.zoom) + pad;
  const minWY = camera.y - height / (2 * camera.zoom) - pad;
  const maxWY = camera.y + height / (2 * camera.zoom) + pad;

  // 1. Render Terrain + Roads + Buildings in isometric painter order
  for (let sum = 0; sum <= (MAP_SIZE - 1) * 2; sum++) {
    const startX = Math.max(0, sum - (MAP_SIZE - 1));
    const endX = Math.min(MAP_SIZE - 1, sum);

    for (let x = startX; x <= endX; x++) {
      const y = sum - x;
      const tile = tiles[y][x];
      const { wx, wy } = tileToWorld(x, y);

      if (wx < minWX || wx > maxWX || wy < minWY || wy > maxWY) {
        // Still check if a multi-tile building spans onto screen
        const bFront = buildingFrontMap.get(`${x},${y}`);
        if (!bFront) continue;
      }

      const parcelKey = getParcelKey(tile.parcelX, tile.parcelY);
      const isUnlocked = unlockedParcels.has(parcelKey) || creativeMode;

      // Base terrain color & richer procedural surface texture (no moving water tide)
      let fill = '#65a30d';
      if (tile.terrain === 'grass') {
        fill = (x + y) % 2 === 0 ? '#65a30d' : '#5e990d';
      } else if (tile.terrain === 'fertile') {
        fill = (x + y) % 2 === 0 ? '#84cc16' : '#7ac212';
      } else if (tile.terrain === 'forest') {
        fill = (x + y) % 2 === 0 ? '#4d7c0f' : '#436e0d';
      } else if (tile.terrain === 'sand') {
        fill = (x + y) % 2 === 0 ? '#fde68a' : '#fbd872';
      } else if (tile.terrain === 'river') {
        fill = (x + y) % 2 === 0 ? '#0284c7' : '#037bb8';
      } else if (tile.terrain === 'sea') {
        fill = (x + y) % 2 === 0 ? '#0369a1' : '#075985';
      } else if (tile.terrain === 'snow') {
        fill = (x + y) % 2 === 0 ? '#f8fafc' : '#edf2f7';
      } else if (tile.terrain === 'mountain') {
        fill = '#cbd5e1';
      }

      const elevOffset = tile.elevation * 5;
      drawDiamond(ctx, wx, wy - elevOffset);
      ctx.fillStyle = fill;
      ctx.fill();

      // Subtle isometric tile bevel/grid texture
      ctx.strokeStyle =
        tile.terrain === 'river' || tile.terrain === 'sea'
          ? 'rgba(186, 230, 253, 0.08)'
          : 'rgba(15, 23, 42, 0.07)';
      ctx.lineWidth = 0.7;
      ctx.stroke();

      // Surface micro-textures (tufts, wildflowers, pebbles, calm water sheen, snow drifts)
      const cy = wy + TILE_H / 2 - elevOffset;
      if (tile.terrain === 'grass' || tile.terrain === 'fertile') {
        if (tile.decoSeed > 0.62) {
          ctx.fillStyle = 'rgba(22, 101, 52, 0.25)';
          ctx.fillRect(wx - 8 + tile.decoSeed * 10, cy - 2, 2, 3);
          ctx.fillRect(wx - 4 + tile.decoSeed * 10, cy - 1, 2, 2.5);
        }
        if (tile.terrain === 'fertile' && tile.decoSeed > 0.82) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(wx + 5, cy - 3, 2, 2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(wx - 7, cy + 2, 2, 2);
        }
      } else if (tile.terrain === 'sand') {
        if (tile.decoSeed > 0.55) {
          ctx.fillStyle = 'rgba(180, 83, 9, 0.24)';
          ctx.fillRect(wx - 5 + tile.decoSeed * 8, cy, 2, 1.5);
          ctx.fillRect(wx + 4, cy + 3, 1.5, 1.5);
        }
      } else if (tile.terrain === 'river' || tile.terrain === 'sea') {
        // Calm static water reflection streaks (no moving tide)
        if (tile.decoSeed > 0.58) {
          ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
          ctx.fillRect(wx - 7, cy - 1, 10, 1.4);
          ctx.fillRect(wx - 2, cy + 3, 6, 1.2);
        }
        // Static shoreline foam along land borders
        const landN = y > 0 && tiles[y - 1][x].terrain !== 'river' && tiles[y - 1][x].terrain !== 'sea';
        const landW = x > 0 && tiles[y][x - 1].terrain !== 'river' && tiles[y][x - 1].terrain !== 'sea';
        if (landN || landW) {
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          if (landN) {
            ctx.moveTo(wx, wy);
            ctx.lineTo(wx + TILE_W / 2, wy + TILE_H / 2);
          }
          if (landW) {
            ctx.moveTo(wx, wy);
            ctx.lineTo(wx - TILE_W / 2, wy + TILE_H / 2);
          }
          ctx.stroke();
        }
      } else if (tile.terrain === 'snow' || tile.terrain === 'mountain') {
        if (tile.decoSeed > 0.65) {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.beginPath();
          ctx.moveTo(wx - 6, cy + 2);
          ctx.lineTo(wx + 2, cy - 2);
          ctx.lineTo(wx + 8, cy + 3);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Dim locked parcels gently
      if (!isUnlocked) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
        ctx.fill();
      }

      // Subtle parcel borders
      if (x % PARCEL_SIZE === 0) {
        ctx.strokeStyle = isUnlocked ? 'rgba(255,255,255,0.14)' : 'rgba(251, 191, 36, 0.38)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(wx, wy - elevOffset);
        ctx.lineTo(wx - TILE_W / 2, wy + TILE_H / 2 - elevOffset);
        ctx.stroke();
      }
      if (y % PARCEL_SIZE === 0) {
        ctx.strokeStyle = isUnlocked ? 'rgba(255,255,255,0.14)' : 'rgba(251, 191, 36, 0.38)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(wx, wy - elevOffset);
        ctx.lineTo(wx + TILE_W / 2, wy + TILE_H / 2 - elevOffset);
        ctx.stroke();
      }

      // Forest / Mountain trees if empty
      if (!tile.buildingUid && !tile.road) {
        if (tile.terrain === 'forest') {
          drawTree(ctx, wx, wy + TILE_H / 2, false, 0.9);
        } else if (tile.terrain === 'mountain') {
          drawTree(ctx, wx, wy + TILE_H / 2 - elevOffset, true, 1.05);
        } else if (tile.terrain === 'snow' && tile.decoSeed > 0.72) {
          drawTree(ctx, wx, wy + TILE_H / 2 - elevOffset, true, 0.85);
        }
      }

      // Roads & Bridges with textured curbs
      if (tile.road || tile.bridge) {
        drawDiamond(ctx, wx, wy, TILE_W - 6, TILE_H - 3);
        ctx.fillStyle = tile.bridge ? '#94a3b8' : '#334155';
        ctx.fill();
        ctx.strokeStyle = tile.bridge ? '#cbd5e1' : '#64748b';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.3;
        ctx.setLineDash([4, 4]);
        // Connect along X or Y neighbors
        const hasN = y > 0 && (tiles[y - 1][x].road || tiles[y - 1][x].bridge);
        const hasS = y < MAP_SIZE - 1 && (tiles[y + 1][x].road || tiles[y + 1][x].bridge);
        const hasW = x > 0 && (tiles[y][x - 1].road || tiles[y][x - 1].bridge);
        const hasE = x < MAP_SIZE - 1 && (tiles[y][x + 1].road || tiles[y][x + 1].bridge);
        if (hasN || hasS) {
          ctx.beginPath();
          ctx.moveTo(wx + TILE_W / 4, wy + TILE_H / 4);
          ctx.lineTo(wx - TILE_W / 4, wy + (TILE_H * 3) / 4);
          ctx.stroke();
        }
        if (hasW || hasE || (!hasN && !hasS)) {
          ctx.beginPath();
          ctx.moveTo(wx - TILE_W / 4, wy + TILE_H / 4);
          ctx.lineTo(wx + TILE_W / 4, wy + (TILE_H * 3) / 4);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      // Buildings anchored with front corner at (x, y)
      const building = buildingFrontMap.get(`${x},${y}`);
      if (building) {
        const def = BUILDING_MAP[building.defId];
        const anchorWorld = tileToWorld(building.x, building.y);
        drawBuildingVisual(
          ctx,
          building,
          def,
          anchorWorld.wx,
          anchorWorld.wy,
          time,
          building.uid === selectedBuildingUid
        );
      }

      // Elevated Rail Viaduct (clean concrete viaduct & twin steel tracks, no blue square bug!)
      if (tile.elevatedRail) {
        const deckY = wy + TILE_H / 2 - 18;
        // Concrete support pillar
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(wx, wy + TILE_H / 2);
        ctx.lineTo(wx, deckY + 2);
        ctx.stroke();

        const rN = y > 0 && tiles[y - 1][x].elevatedRail;
        const rS = y < MAP_SIZE - 1 && tiles[y + 1][x].elevatedRail;
        const rW = x > 0 && tiles[y][x - 1].elevatedRail;
        const rE = x < MAP_SIZE - 1 && tiles[y][x + 1].elevatedRail;

        // Viaduct girder deck segments
        ctx.lineCap = 'round';
        const drawTrackSeg = (x1: number, y1: number, x2: number, y2: number) => {
          // Concrete deck bed
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          // Sleepers
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 6;
          ctx.setLineDash([2, 4]);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.setLineDash([]);
          // Twin metallic rails
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x1 - 2, y1 - 1);
          ctx.lineTo(x2 - 2, y2 - 1);
          ctx.moveTo(x1 + 2, y1 + 1);
          ctx.lineTo(x2 + 2, y2 + 1);
          ctx.stroke();
        };

        if (rN) drawTrackSeg(wx, deckY, wx + TILE_W / 4, deckY - TILE_H / 4);
        if (rS) drawTrackSeg(wx, deckY, wx - TILE_W / 4, deckY + TILE_H / 4);
        if (rW) drawTrackSeg(wx, deckY, wx - TILE_W / 4, deckY - TILE_H / 4);
        if (rE) drawTrackSeg(wx, deckY, wx + TILE_W / 4, deckY + TILE_H / 4);
        if (!rN && !rS && !rW && !rE) {
          drawTrackSeg(wx - TILE_W / 4, deckY - TILE_H / 4, wx + TILE_W / 4, deckY + TILE_H / 4);
        }
        ctx.lineCap = 'butt';
      }

      // Elevated Highway Overpass (high viaduct over streets for Asian metropolis mobility)
      if (tile.overpass) {
        const deckY = wy + TILE_H / 2 - 26;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(wx, wy + TILE_H / 2);
        ctx.lineTo(wx, deckY + 2);
        ctx.stroke();

        const oN = y > 0 && tiles[y - 1][x].overpass;
        const oS = y < MAP_SIZE - 1 && tiles[y + 1][x].overpass;
        const oW = x > 0 && tiles[y][x - 1].overpass;
        const oE = x < MAP_SIZE - 1 && tiles[y][x + 1].overpass;

        ctx.lineCap = 'round';
        const drawOverpassSeg = (x1: number, y1: number, x2: number, y2: number) => {
          // Outer concrete parapet
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 15;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          // Asphalt roadbed
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 11;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          // Lane divider
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.setLineDash([]);
        };

        if (oN) drawOverpassSeg(wx, deckY, wx + TILE_W / 4, deckY - TILE_H / 4);
        if (oS) drawOverpassSeg(wx, deckY, wx - TILE_W / 4, deckY + TILE_H / 4);
        if (oW) drawOverpassSeg(wx, deckY, wx - TILE_W / 4, deckY - TILE_H / 4);
        if (oE) drawOverpassSeg(wx, deckY, wx + TILE_W / 4, deckY + TILE_H / 4);
        if (!oN && !oS && !oW && !oE) {
          drawOverpassSeg(wx - TILE_W / 4, deckY - TILE_H / 4, wx + TILE_W / 4, deckY + TILE_H / 4);
        }
        ctx.lineCap = 'butt';
      }
    }
  }

  // 2. Render locked parcel badges when in Expand mode or nearby
  if (activeTool.mode === 'expand' || !creativeMode) {
    for (let py = 0; py < PARCEL_GRID; py++) {
      for (let px = 0; px < PARCEL_GRID; px++) {
        const key = getParcelKey(px, py);
        if (unlockedParcels.has(key) || creativeMode) continue;
        // Check if adjacent to any unlocked parcel
        const adj =
          unlockedParcels.has(getParcelKey(px - 1, py)) ||
          unlockedParcels.has(getParcelKey(px + 1, py)) ||
          unlockedParcels.has(getParcelKey(px, py - 1)) ||
          unlockedParcels.has(getParcelKey(px, py + 1));
        if (!adj && activeTool.mode !== 'expand') continue;

        const cx = px * PARCEL_SIZE + PARCEL_SIZE / 2;
        const cy = py * PARCEL_SIZE + PARCEL_SIZE / 2;
        const { wx, wy } = tileToWorld(cx, cy);
        if (wx < minWX || wx > maxWX || wy < minWY || wy > maxWY) continue;

        const cost = getParcelCost(px, py);
        ctx.fillStyle = activeTool.mode === 'expand' ? 'rgba(245, 158, 11, 0.92)' : 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath();
        ctx.roundRect(wx - 40, wy - 14, 80, 28, 14);
        ctx.fill();
        ctx.fillStyle = activeTool.mode === 'expand' ? '#0f172a' : '#fef3c7';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`🔒 $${cost}`, wx, wy + 4);
      }
    }
  }

  // 2.5 Coverage Radius Rings (for selected building or placement preview)
  const drawCoverageRing = (
    cxTile: number,
    cyTile: number,
    radiusTiles: number,
    strokeColor: string,
    fillColor: string | null,
    dashed = false
  ) => {
    const { wx, wy } = tileToWorld(cxTile, cyTile);
    const rx = radiusTiles * (TILE_W / Math.SQRT2);
    const ry = radiusTiles * (TILE_H / Math.SQRT2);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(wx, wy, rx, ry, 0, 0, Math.PI * 2);
    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
    if (dashed) ctx.setLineDash([6, 5]);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = dashed ? 1.5 : 2.2;
    ctx.stroke();
    ctx.restore();
  };

  const renderDefRadii = (
    def: BuildingDef,
    tx: number,
    ty: number,
    level: number,
    showExistingGrid = false
  ) => {
    const cx = tx + def.size / 2;
    const cy = ty + def.size / 2;
    const lvlBoost = level - 1;
    if (def.powerRadius) {
      drawCoverageRing(cx, cy, def.powerRadius + lvlBoost * 1.5, 'rgba(250, 204, 21, 0.85)', 'rgba(250, 204, 21, 0.12)');
    }
    if (def.waterRadius) {
      drawCoverageRing(cx, cy, def.waterRadius + lvlBoost * 1.5, 'rgba(56, 189, 248, 0.85)', 'rgba(56, 189, 248, 0.12)');
    }
    if (def.safetyRadius) {
      drawCoverageRing(cx, cy, def.safetyRadius + lvlBoost * 2, 'rgba(59, 130, 246, 0.85)', 'rgba(59, 130, 246, 0.10)');
    }
    if (def.fireRadius) {
      drawCoverageRing(cx, cy, def.fireRadius + lvlBoost * 2, 'rgba(239, 68, 68, 0.85)', 'rgba(239, 68, 68, 0.10)');
    }
    if (def.internetRadius) {
      drawCoverageRing(cx, cy, def.internetRadius + lvlBoost * 2, 'rgba(168, 85, 247, 0.85)', 'rgba(168, 85, 247, 0.10)');
    }
    if (def.educationRadius) {
      drawCoverageRing(cx, cy, def.educationRadius + lvlBoost * 2, 'rgba(234, 179, 8, 0.85)', 'rgba(234, 179, 8, 0.10)');
    }

    // When placing a consumer that needs power/water, faintly display existing grid coverage
    if (showExistingGrid) {
      const needsP = (def.powerMW ?? 0) < 0 && !def.powerRadius;
      const needsW = (def.waterUnits ?? 0) < 0 && !def.waterRadius;
      if (needsP || needsW) {
        for (const eb of buildings) {
          if (eb.damaged || eb.onFire) continue;
          const ed = BUILDING_MAP[eb.defId];
          if (!ed) continue;
          const ecx = eb.x + eb.size / 2;
          const ecy = eb.y + eb.size / 2;
          if (needsP && ed.powerRadius) {
            drawCoverageRing(ecx, ecy, ed.powerRadius + (eb.level - 1) * 1.5, 'rgba(250, 204, 21, 0.42)', 'rgba(250, 204, 21, 0.05)', true);
          }
          if (needsW && ed.waterRadius) {
            drawCoverageRing(ecx, ecy, ed.waterRadius + (eb.level - 1) * 1.5, 'rgba(56, 189, 248, 0.42)', 'rgba(56, 189, 248, 0.05)', true);
          }
        }
      }
    }
  };

  if (selectedBuildingUid) {
    const selB = buildings.find((b) => b.uid === selectedBuildingUid);
    if (selB && BUILDING_MAP[selB.defId]) {
      renderDefRadii(BUILDING_MAP[selB.defId], selB.x, selB.y, selB.level, false);
    }
  }

  // 3. Placement Ghost Preview
  if (hoverTile && (activeTool.mode === 'build' || activeTool.mode === 'move')) {
    const def =
      activeTool.mode === 'build'
        ? BUILDING_MAP[activeTool.defId]
        : (() => {
            const mb = buildings.find((b) => b.uid === activeTool.buildingUid);
            return mb ? BUILDING_MAP[mb.defId] : null;
          })();
    if (def) {
      renderDefRadii(def, hoverTile.x, hoverTile.y, 1, true);
      const valid = canPlaceFn(def.id, hoverTile.x, hoverTile.y);
      const { wx, wy } = tileToWorld(hoverTile.x, hoverTile.y);
      drawDiamond(ctx, wx, wy, TILE_W * def.size, TILE_H * def.size);
      ctx.fillStyle = valid ? 'rgba(34, 197, 94, 0.45)' : 'rgba(239, 68, 68, 0.45)';
      ctx.fill();
      ctx.strokeStyle = valid ? '#16a34a' : '#dc2626';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  }

  // 4. Moving Units (Cars, Elevated Trains, Helicopters, Planes, Ships)
  for (const u of units) {
    const { wx, wy } = tileToWorld(u.x, u.y);
    if (wx < minWX || wx > maxWX || wy < minWY || wy > maxWY) continue;
    const cy = wy + TILE_H / 2;

    if (u.kind === 'car') {
      ctx.fillStyle = u.color;
      ctx.beginPath();
      ctx.roundRect(wx - 4.5, cy - 3.5, 9, 5.5, 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.4)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    } else if (u.kind === 'bus') {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(wx - 7, cy - 5, 14, 7.5, 2.5);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(wx - 5, cy - 3.5, 10, 2.5);
    } else if (u.kind === 'overpass_car') {
      ctx.fillStyle = u.color;
      ctx.beginPath();
      ctx.roundRect(wx - 4.5, cy - 29, 9, 5.5, 2);
      ctx.fill();
    } else if (u.kind === 'train') {
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.roundRect(wx - 11, cy - 23, 22, 8, 3);
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(wx - 7, cy - 21, 14, 3);
    } else if (u.kind === 'ship') {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(wx - 14, cy);
      ctx.lineTo(wx + 14, cy);
      ctx.lineTo(wx + 9, cy + 7);
      ctx.lineTo(wx - 9, cy + 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(wx - 6, cy - 6, 10, 6);
    } else if (u.kind === 'helicopter') {
      const hy = cy - 46 + Math.sin(time * 4) * 3;
      ctx.fillStyle = 'rgba(15,23,42,0.22)';
      ctx.beginPath();
      ctx.ellipse(wx, cy, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = u.color;
      ctx.beginPath();
      ctx.ellipse(wx, hy, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Rotor blur
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      const rx = Math.cos(time * 24) * 14;
      ctx.beginPath();
      ctx.moveTo(wx - rx, hy - 6);
      ctx.lineTo(wx + rx, hy - 6);
      ctx.stroke();
    } else if (u.kind === 'plane') {
      const py = cy - 66;
      ctx.fillStyle = 'rgba(15,23,42,0.16)';
      ctx.beginPath();
      ctx.ellipse(wx, cy, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(wx, py, 16, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(wx - 3, py - 10, 6, 20);
    }
  }

  // 5. Active Disasters (Tornado, Flood, Earthquake)
  for (const d of disasters) {
    const { wx, wy } = tileToWorld(d.x, d.y);
    const cy = wy + TILE_H / 2;
    if (d.type === 'tornado') {
      for (let i = 0; i < 6; i++) {
        const r = 6 + i * 4.5;
        const sway = Math.sin(time * 8 + i) * 4;
        ctx.fillStyle = `rgba(148, 163, 184, ${0.55 - i * 0.05})`;
        ctx.beginPath();
        ctx.ellipse(wx + sway, cy - i * 11, r, r * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (d.type === 'flood') {
      ctx.fillStyle = 'rgba(14, 165, 233, 0.45)';
      drawDiamond(ctx, wx, wy - 16, TILE_W * 3, TILE_H * 3);
      ctx.fill();
    } else if (d.type === 'earthquake') {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(wx - 22, cy - 4);
      ctx.lineTo(wx - 4, cy + 5);
      ctx.lineTo(wx + 8, cy - 3);
      ctx.lineTo(wx + 24, cy + 6);
      ctx.stroke();
    }
  }

  // 6. Floating Collectable Bubbles & Warning Badges above Buildings
  for (const b of buildings) {
    const def = BUILDING_MAP[b.defId];
    const { wx, wy } = tileToWorld(b.x, b.y);
    if (wx < minWX || wx > maxWX || wy < minWY || wy > maxWY) continue;
    const bob = Math.sin(time * 3.2 + b.x + b.y) * 3;
    const anchorY = wy - 18 + bob;

    // Ready-to-collect bubble (FarmVille / CityVille iconic tap!)
    if (b.readyToCollect && !b.damaged && !b.onFire) {
      const bubbleColor =
        def.id === 'space_center'
          ? '#ef4444'
          : def.produceBabies
          ? '#fb7185'
          : def.produceFood && (!def.produceCoins || def.category === 'farming')
          ? '#22c55e'
          : '#f59e0b';
      const label =
        def.id === 'space_center'
          ? '🚀'
          : def.produceBabies
          ? '👶'
          : def.category === 'farming'
          ? '🌾'
          : '🪙';

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(wx, anchorY - 12, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = bubbleColor;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, wx, anchorY - 7);
    } else if (!b.hasPower || !b.hasWater || b.hasCrimeRisk || b.onFire) {
      // Utility / Citizen warning badge
      const icon = b.onFire
        ? '🔥'
        : !b.hasPower
        ? '⚡'
        : !b.hasWater
        ? '💧'
        : '🚨';
      ctx.fillStyle = '#fef2f2';
      ctx.beginPath();
      ctx.arc(wx, anchorY - 10, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(icon, wx, anchorY - 6);
    }
  }

  // 7. Floating XP/Coin Text Popups
  for (const ft of floatingTexts) {
    const { wx, wy } = tileToWorld(ft.x, ft.y);
    const pct = ft.age / ft.maxAge;
    ctx.globalAlpha = Math.max(0, 1 - pct);
    ctx.font = 'bold 13px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(ft.text, wx + 1, wy - 20 - pct * 28 + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, wx, wy - 20 - pct * 28);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}
