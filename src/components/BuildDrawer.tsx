import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { BUILDINGS, CATEGORY_LABELS, getMaxAllowedForLevel } from '../data/buildings';
import { BuildingCategory, BuildingDef, BuildingId, PlacedBuilding } from '../types/game';

interface BuildDrawerProps {
  open: boolean;
  playerLevel: number;
  coins: number;
  food: number;
  buildings: PlacedBuilding[];
  unlockedEventBuildings: BuildingId[];
  creativeMode: boolean;
  onSelectBuilding: (id: BuildingId) => void;
  onClose: () => void;
}

const CATEGORIES: BuildingCategory[] = [
  'transport',
  'residential',
  'farming',
  'commerce',
  'services',
  'utilities',
  'tourism',
  'special',
];

function getPlacementHint(def: BuildingDef): string | null {
  const parts: string[] = [];
  switch (def.terrainRule) {
    case 'river':
      parts.push('Solo sobre río');
      break;
    case 'near_river':
      parts.push('Requiere río/agua');
      break;
    case 'coast':
      parts.push('En costa / playa');
      break;
    case 'snow':
      parts.push('Montaña nevada');
      break;
    case 'rail_overlay':
      parts.push('Sobre tierra, vía o río');
      break;
  }
  if (def.roadProximityMax === 1) parts.push('Pegado a carretera');
  else if (def.roadProximityMax === 2) parts.push('Máx. 2 casillas de vía');
  return parts.length > 0 ? parts.join(' · ') : null;
}

export const BuildDrawer: React.FC<BuildDrawerProps> = ({
  open,
  playerLevel,
  coins,
  food,
  buildings,
  unlockedEventBuildings,
  creativeMode,
  onSelectBuilding,
  onClose,
}) => {
  const [category, setCategory] = useState<BuildingCategory>('residential');

  if (!open) return null;

  const items = BUILDINGS.filter((b) => b.category === category);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/45" onClick={onClose}>
      <div
        className="w-full max-w-3xl bg-slate-950 text-white rounded-t-3xl border-t border-white/15 shadow-2xl flex flex-col max-h-[76vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle & Header */}
        <div className="px-4 pt-3 pb-2 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">Catálogo de Alba Ville</h2>
            <p className="text-xs text-slate-400">
              {creativeMode
                ? 'Modo Creativo: todo desbloqueado y gratis'
                : 'Toca un edificio para colocarlo en el mapa'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Cerrar catálogo"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 px-4 py-2.5 overflow-x-auto no-scrollbar border-b border-white/10">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Building Cards Grid */}
        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((def) => {
            const builtCount = buildings.filter((b) => b.defId === def.id).length;
            const maxAllowed = getMaxAllowedForLevel(def, playerLevel, creativeMode);
            const levelLocked = !creativeMode && playerLevel < def.unlockLevel;
            const eventLocked =
              !creativeMode && def.eventUnlockOnly && !unlockedEventBuildings.includes(def.id);
            const limitReached = !creativeMode && maxAllowed < 999 && builtCount >= maxAllowed;
            const cantAfford =
              !creativeMode && (coins < def.costCoins || (def.costFood ?? 0) > food);
            const disabled = levelLocked || eventLocked || limitReached || cantAfford;

            const placementHint = getPlacementHint(def);
            const radiusVal =
              def.powerRadius ??
              def.waterRadius ??
              def.educationRadius ??
              def.safetyRadius ??
              def.fireRadius ??
              def.internetRadius;

            return (
              <button
                key={def.id}
                disabled={disabled}
                onClick={() => onSelectBuilding(def.id)}
                className={`text-left rounded-2xl p-3.5 border transition-colors flex flex-col justify-between gap-2 min-h-[112px] ${
                  disabled
                    ? 'bg-slate-900/50 border-white/5 opacity-60 cursor-not-allowed'
                    : 'bg-slate-900 hover:bg-slate-800 border-white/15 cursor-pointer'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-4 h-4 rounded-md shrink-0"
                      style={{ backgroundColor: def.accentColor }}
                    />
                    <div>
                      <div className="font-display font-bold text-sm text-white leading-tight">
                        {def.name}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {def.size}×{def.size} {placementHint ? `· ${placementHint}` : ''}
                      </div>
                    </div>
                  </div>

                  {/* Limit or Lock */}
                  <div className="text-right shrink-0">
                    {levelLocked ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                        <Lock className="w-3 h-3" /> Nv.{def.unlockLevel}
                      </span>
                    ) : eventLocked ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-300">
                        <Lock className="w-3 h-3" /> Evento
                      </span>
                    ) : maxAllowed < 999 ? (
                      <span
                        className={`font-mono-num text-xs font-bold ${
                          limitReached ? 'text-rose-400' : 'text-sky-300'
                        }`}
                      >
                        {builtCount}/{maxAllowed}
                      </span>
                    ) : (
                      <span className="font-mono-num text-xs text-slate-400">∞</span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-snug">{def.description}</p>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-slate-300 font-mono-num">
                    {def.population && <span>+{def.population} hab</span>}
                    {def.powerMW && (
                      <span className={def.powerMW > 0 ? 'text-amber-300' : 'text-slate-400'}>
                        {def.powerMW > 0 ? `+${def.powerMW}` : def.powerMW} MW
                      </span>
                    )}
                    {def.waterUnits && (
                      <span className={def.waterUnits > 0 ? 'text-sky-300' : 'text-slate-400'}>
                        {def.waterUnits > 0 ? `+${def.waterUnits}` : def.waterUnits} Agua
                      </span>
                    )}
                    {radiusVal && <span className="text-emerald-300">Radio {radiusVal}</span>}
                    {def.produceFood && <span className="text-lime-300">+{def.produceFood} Comida</span>}
                  </div>

                  <div className="font-mono-num font-bold text-amber-300 shrink-0">
                    {creativeMode
                      ? 'Gratis'
                      : `$${def.costCoins}${def.costFood ? ` · ${def.costFood}🌾` : ''}`}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
