import React from 'react';
import {
  ArrowLeft,
  Compass,
  Gift,
  Globe,
  Hammer,
  HelpCircle,
  Map,
  Minus,
  Plus,
  Settings,
  Ship,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { BUILDING_MAP } from '../data/buildings';
import { ActiveTool } from '../types/game';

interface BottomBarProps {
  activeTool: ActiveTool;
  readyCount: number;
  missionBadgeCount: number;
  wheelReady: boolean;
  neighborGiftReady: boolean;
  visitingCityName: string | null;
  onExitVisit: () => void;
  onOpenNeighbors: () => void;
  onOpenTutorial: () => void;
  onOpenBuild: () => void;
  onToggleExpand: () => void;
  onOpenMissions: () => void;
  onOpenWheel: () => void;
  onOpenExports: () => void;
  onCollectAll: () => void;
  onOpenSettings: () => void;
  onCancelTool: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  activeTool,
  readyCount,
  missionBadgeCount,
  wheelReady,
  neighborGiftReady,
  visitingCityName,
  onExitVisit,
  onOpenNeighbors,
  onOpenTutorial,
  onOpenBuild,
  onToggleExpand,
  onOpenMissions,
  onOpenWheel,
  onOpenExports,
  onCollectAll,
  onOpenSettings,
  onCancelTool,
  onZoomIn,
  onZoomOut,
}) => {
  const activeLabel =
    activeTool.mode === 'build'
      ? `Construyendo: ${BUILDING_MAP[activeTool.defId]?.name}`
      : activeTool.mode === 'expand'
      ? 'Modo Parcelas: toca una parcela bloqueada para comprarla'
      : activeTool.mode === 'move'
      ? 'Toca una nueva posición válida para mover el edificio'
      : activeTool.mode === 'demolish'
      ? 'Modo Demoler: toca un edificio o vía para quitarlo'
      : null;

  return (
    <>
      {/* Left-side ergonomic Neighbors & Tutorial buttons */}
      {!visitingCityName && (
        <div className="fixed left-3 bottom-24 z-20 flex flex-col gap-2">
          <button
            onClick={onOpenNeighbors}
            className="relative min-w-[44px] h-11 px-3 rounded-2xl bg-slate-950/88 hover:bg-slate-900 text-white border border-white/15 shadow-lg flex items-center gap-1.5 cursor-pointer"
            aria-label="Visitar ciudades vecinas"
          >
            <Globe className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="text-xs font-bold whitespace-nowrap">Vecinos</span>
            {neighborGiftReady && (
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-slate-950 shrink-0" />
            )}
          </button>
          <button
            onClick={onOpenTutorial}
            className="w-11 h-11 rounded-2xl bg-slate-950/88 hover:bg-slate-900 text-white border border-white/15 shadow-lg flex items-center justify-center cursor-pointer"
            aria-label="Abrir saludo y tutorial"
          >
            <HelpCircle className="w-5 h-5 text-amber-300" />
          </button>
        </div>
      )}

      {/* Right-side ergonomic Zoom controls */}
      <div className="fixed right-3 bottom-24 z-20 flex flex-col gap-2">
        <button
          onClick={onZoomIn}
          className="w-11 h-11 rounded-2xl bg-slate-950/85 hover:bg-slate-900 text-white border border-white/15 shadow-lg flex items-center justify-center cursor-pointer"
          aria-label="Acercar mapa"
        >
          <Plus className="w-5 h-5" />
        </button>
        <button
          onClick={onZoomOut}
          className="w-11 h-11 rounded-2xl bg-slate-950/85 hover:bg-slate-900 text-white border border-white/15 shadow-lg flex items-center justify-center cursor-pointer"
          aria-label="Alejar mapa"
        >
          <Minus className="w-5 h-5" />
        </button>
      </div>

      {/* Active Tool Banner above bottom bar */}
      {!visitingCityName && activeLabel && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-slate-950/95 text-white px-3.5 py-2 rounded-2xl border border-amber-400/50 shadow-xl max-w-[92vw]">
          <Compass className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-xs sm:text-sm font-medium truncate">{activeLabel}</span>
          <button
            onClick={onCancelTool}
            className="ml-1 min-w-[36px] min-h-[36px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Cancelar herramienta"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Visiting Mode Bar OR Thumb-Zone Bottom Bar */}
      {visitingCityName ? (
        <div className="fixed bottom-0 left-0 right-0 z-30 flex justify-center px-3 pb-3 pointer-events-none">
          <div className="pointer-events-auto flex items-center justify-between gap-3 bg-slate-950/95 border border-sky-400/35 rounded-2xl px-4 py-2.5 shadow-2xl w-full max-w-lg text-white">
            <div className="text-xs text-slate-300 leading-snug">
              Recorre <strong className="text-white">{visitingCityName}</strong> arrastrando el mapa y haciendo zoom.
            </div>
            <button
              onClick={onExitVisit}
              className="min-h-[44px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Mi Ciudad</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="fixed bottom-0 left-0 right-0 z-30 flex justify-center px-1.5 pb-2 sm:pb-3 pointer-events-none">
          <div className="pointer-events-auto flex items-center justify-around sm:justify-center gap-0.5 sm:gap-2 bg-slate-950/92 border border-white/15 rounded-2xl px-1.5 py-1.5 shadow-2xl w-full max-w-2xl">
            <button
              onClick={onOpenBuild}
              className={`flex flex-col items-center justify-center min-w-[44px] min-h-[50px] px-1.5 sm:px-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTool.mode === 'build'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              <Hammer className="w-5 h-5" />
              <span className="text-[10px] sm:text-[11px] font-semibold mt-0.5 whitespace-nowrap">Construir</span>
            </button>

            <button
              onClick={onToggleExpand}
              className={`flex flex-col items-center justify-center min-w-[44px] min-h-[50px] px-1.5 sm:px-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTool.mode === 'expand'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              <Map className="w-5 h-5" />
              <span className="text-[10px] sm:text-[11px] font-semibold mt-0.5 whitespace-nowrap">Parcelas</span>
            </button>

            <button
              onClick={onCollectAll}
              className={`relative flex flex-col items-center justify-center min-w-[46px] min-h-[50px] px-1.5 sm:px-2.5 rounded-xl transition-colors cursor-pointer ${
                readyCount > 0
                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <Sparkles className="w-5 h-5" />
              <span className="text-[10px] sm:text-[11px] font-semibold mt-0.5 whitespace-nowrap">Recoger</span>
              {readyCount > 0 && (
                <span className="absolute -top-1 -right-0.5 bg-amber-300 text-slate-950 text-[10px] font-extrabold px-1.5 rounded-full font-mono-num">
                  {readyCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenWheel}
              className="relative flex flex-col items-center justify-center min-w-[44px] min-h-[50px] px-1.5 sm:px-2.5 rounded-xl text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Gift className={`w-5 h-5 ${wheelReady ? 'text-purple-400' : 'text-slate-400'}`} />
              <span className="text-[10px] sm:text-[11px] font-semibold mt-0.5 whitespace-nowrap">Ruleta</span>
              {wheelReady && (
                <span className="absolute -top-1 -right-0.5 bg-purple-500 text-white text-[9px] font-bold px-1.5 rounded-full">
                  1
                </span>
              )}
            </button>

            <button
              onClick={onOpenMissions}
              className="relative flex flex-col items-center justify-center min-w-[44px] min-h-[50px] px-1.5 sm:px-2.5 rounded-xl text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Trophy className="w-5 h-5 text-amber-400" />
              <span className="text-[10px] sm:text-[11px] font-semibold mt-0.5 whitespace-nowrap">Misiones</span>
              {missionBadgeCount > 0 && (
                <span className="absolute -top-1 -right-0.5 bg-rose-500 text-white text-[10px] font-bold px-1.5 rounded-full font-mono-num">
                  {missionBadgeCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenExports}
              className="flex flex-col items-center justify-center min-w-[44px] min-h-[50px] px-1.5 sm:px-2.5 rounded-xl text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Ship className="w-5 h-5 text-sky-400" />
              <span className="text-[10px] sm:text-[11px] font-semibold mt-0.5 whitespace-nowrap">Exportar</span>
            </button>

            <button
              onClick={onOpenSettings}
              className="flex flex-col items-center justify-center min-w-[44px] min-h-[50px] px-1.5 sm:px-2.5 rounded-xl text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Settings className="w-5 h-5 text-slate-300" />
              <span className="text-[10px] sm:text-[11px] font-semibold mt-0.5 whitespace-nowrap">Ajustes</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
