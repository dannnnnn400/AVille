import React, { useEffect, useRef } from 'react';
import {
  CameraState,
  renderIsoWorld,
  screenToWorld,
  tileToWorld,
  worldToTile,
} from '../engine/isoRenderer';
import { MAP_SIZE } from '../engine/mapGenerator';
import { canPlaceBuilding } from '../engine/simulation';
import {
  ActiveTool,
  Disaster,
  FloatingText,
  GamePhase,
  MovingUnit,
  PlacedBuilding,
  TileData,
} from '../types/game';

interface GameCanvasProps {
  phase: GamePhase;
  tiles: TileData[][];
  buildings: PlacedBuilding[];
  unlockedParcels: string[];
  activeTool: ActiveTool;
  selectedBuildingUid: string | null;
  units: MovingUnit[];
  disasters: Disaster[];
  floatingTexts: FloatingText[];
  creativeMode: boolean;
  cameraRef: React.MutableRefObject<CameraState>;
  onTileTap: (tx: number, ty: number) => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  phase,
  tiles,
  buildings,
  unlockedParcels,
  activeTool,
  selectedBuildingUid,
  units,
  disasters,
  floatingTexts,
  creativeMode,
  cameraRef,
  onTileTap,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverTileRef = useRef<{ x: number; y: number } | null>(null);
  const velocityRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });

  // Keep latest props in refs so RAF loop never stutters or restarts on React state updates
  const stateRef = useRef({
    phase,
    tiles,
    buildings,
    unlockedParcels: new Set(unlockedParcels),
    activeTool,
    selectedBuildingUid,
    units,
    disasters,
    floatingTexts,
    creativeMode,
    onTileTap,
  });

  useEffect(() => {
    stateRef.current = {
      phase,
      tiles,
      buildings,
      unlockedParcels: new Set(unlockedParcels),
      activeTool,
      selectedBuildingUid,
      units,
      disasters,
      floatingTexts,
      creativeMode,
      onTileTap,
    };
  }, [
    phase,
    tiles,
    buildings,
    unlockedParcels,
    activeTool,
    selectedBuildingUid,
    units,
    disasters,
    floatingTexts,
    creativeMode,
    onTileTap,
  ]);

  // Center camera on starter town on initial mount
  useEffect(() => {
    const startWorld = tileToWorld(21, 22);
    cameraRef.current.x = startWorld.wx;
    cameraRef.current.y = startWorld.wy;
    cameraRef.current.zoom = window.innerWidth < 640 ? 0.95 : 1.15;
  }, [cameraRef]);

  // RAF Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const clampCamera = () => {
      const cam = cameraRef.current;
      cam.zoom = Math.max(0.45, Math.min(2.1, cam.zoom));
      // Keep within map world bounding box
      cam.x = Math.max(-1650, Math.min(1650, cam.x));
      cam.y = Math.max(-120, Math.min(1650, cam.y));
    };

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      const dt = Math.min(rawDt, 0.05);
      lastTime = now;
      const timeSec = now / 1000;

      const s = stateRef.current;
      const cam = cameraRef.current;

      if (s.phase === 'TITLE') {
        // Gentle scenic pan around Alba Ville valley on Title Screen
        const center = tileToWorld(22, 23);
        cam.x = center.wx + Math.sin(timeSec * 0.25) * 260;
        cam.y = center.wy + Math.cos(timeSec * 0.18) * 140;
        cam.zoom = window.innerWidth < 640 ? 0.85 : 1.05;
      } else {
        // Apply touch/drag inertia
        if (Math.abs(velocityRef.current.vx) > 0.1 || Math.abs(velocityRef.current.vy) > 0.1) {
          cam.x += velocityRef.current.vx * dt;
          cam.y += velocityRef.current.vy * dt;
          velocityRef.current.vx *= Math.pow(0.06, dt);
          velocityRef.current.vy *= Math.pow(0.06, dt);
        }
        clampCamera();
      }

      renderIsoWorld(ctx, window.innerWidth, window.innerHeight, {
        tiles: s.tiles,
        buildings: s.buildings,
        unlockedParcels: s.unlockedParcels,
        camera: cam,
        activeTool: s.activeTool,
        hoverTile: hoverTileRef.current,
        selectedBuildingUid: s.selectedBuildingUid,
        units: s.units,
        disasters: s.disasters,
        floatingTexts: s.floatingTexts,
        creativeMode: s.creativeMode,
        time: timeSec,
        canPlaceFn: (defId, tx, ty) =>
          canPlaceBuilding(
            s.tiles,
            s.unlockedParcels,
            defId,
            tx,
            ty,
            s.creativeMode,
            s.activeTool.mode === 'move' ? s.activeTool.buildingUid : undefined
          ),
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [cameraRef]);

  // Pointer & Multi-Touch Pan / Pinch-to-Zoom / Tap handling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const pointers = new Map<number, { x: number; y: number }>();
    let dragStart = { x: 0, y: 0 };
    let movedDist = 0;
    let lastPanPos = { x: 0, y: 0 };
    let lastPinchDist: number | null = null;
    let lastMoveTime = performance.now();

    const getTileAtClient = (clientX: number, clientY: number) => {
      const world = screenToWorld(
        clientX,
        clientY,
        cameraRef.current,
        window.innerWidth,
        window.innerHeight
      );
      const { tx, ty } = worldToTile(world.wx, world.wy);
      const ix = Math.floor(tx);
      const iy = Math.floor(ty);
      if (ix >= 0 && iy >= 0 && ix < MAP_SIZE && iy < MAP_SIZE) {
        return { x: ix, y: iy };
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (stateRef.current.phase !== 'PLAYING') return;
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      velocityRef.current = { vx: 0, vy: 0 };

      if (pointers.size === 1) {
        dragStart = { x: e.clientX, y: e.clientY };
        lastPanPos = { x: e.clientX, y: e.clientY };
        movedDist = 0;
        lastPinchDist = null;
        hoverTileRef.current = getTileAtClient(e.clientX, e.clientY);
      } else if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        movedDist = 999; // cancel tap when pinching
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (stateRef.current.phase !== 'PLAYING') return;

      if (!pointers.has(e.pointerId)) {
        // Desktop mouse hover preview
        hoverTileRef.current = getTileAtClient(e.clientX, e.clientY);
        return;
      }

      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size === 1) {
        const dx = e.clientX - lastPanPos.x;
        const dy = e.clientY - lastPanPos.y;
        const now = performance.now();
        const dt = Math.max(0.008, (now - lastMoveTime) / 1000);
        lastMoveTime = now;

        movedDist += Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) * 0.25;
        if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 9) {
          movedDist = 999;
        }

        const cam = cameraRef.current;
        cam.x -= dx / cam.zoom;
        cam.y -= dy / cam.zoom;
        velocityRef.current = {
          vx: -(dx / cam.zoom) / dt * 0.35,
          vy: -(dy / cam.zoom) / dt * 0.35,
        };
        lastPanPos = { x: e.clientX, y: e.clientY };
        hoverTileRef.current = getTileAtClient(e.clientX, e.clientY);
      } else if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (lastPinchDist && dist > 10) {
          const factor = dist / lastPinchDist;
          cameraRef.current.zoom = Math.max(0.45, Math.min(2.1, cameraRef.current.zoom * factor));
        }
        lastPinchDist = dist;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (stateRef.current.phase !== 'PLAYING') return;
      const wasSingle = pointers.size === 1;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) lastPinchDist = null;

      if (wasSingle && movedDist < 12) {
        const tile = getTileAtClient(e.clientX, e.clientY);
        if (tile) {
          stateRef.current.onTileTap(tile.x, tile.y);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (stateRef.current.phase !== 'PLAYING') return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      cameraRef.current.zoom = Math.max(0.45, Math.min(2.1, cameraRef.current.zoom * factor));
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [cameraRef]);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full h-full touch-none cursor-grab active:cursor-grabbing"
    />
  );
};
