import React from 'react';
import {
  ArrowUpCircle,
  Flame,
  Move,
  Rocket,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { BUILDING_MAP, getUpgradeCost } from '../data/buildings';
import { PlacedBuilding } from '../types/game';

interface BuildingInspectorProps {
  building: PlacedBuilding | null;
  coins: number;
  creativeMode: boolean;
  onCollect: (uid: string) => void;
  onUpgrade: (uid: string) => void;
  onMove: (uid: string) => void;
  onDemolish: (uid: string) => void;
  onRepairOrExtinguish: (uid: string) => void;
  onClose: () => void;
}

export const BuildingInspector: React.FC<BuildingInspectorProps> = ({
  building,
  coins,
  creativeMode,
  onCollect,
  onUpgrade,
  onMove,
  onDemolish,
  onRepairOrExtinguish,
  onClose,
}) => {

  if (!building) return null;
  const def = BUILDING_MAP[building.defId];
  if (!def) return null;

  const upgradeCost = getUpgradeCost(def, building.level);
  const canUpgrade = def.upgradeable && building.level < 5 && (creativeMode || coins >= upgradeCost);
  const progressPct = def.cycleSeconds
    ? Math.min(100, Math.round((building.progress / def.cycleSeconds) * 100))
    : 0;

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-30 w-[94vw] max-w-md bg-slate-950/95 text-white rounded-3xl border border-white/15 shadow-2xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="w-3.5 h-3.5 rounded-sm shrink-0"
              style={{ backgroundColor: def.accentColor }}
            />
            <h3 className="font-display font-bold text-base leading-tight">{def.name}</h3>
            <span className="font-mono-num text-xs text-amber-300 font-bold">
              Nv.{building.level}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">{def.description}</p>
        </div>
        <button
          onClick={onClose}
          className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          aria-label="Cerrar inspector"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Radius badge if generator/service */}
      {(def.powerRadius ||
        def.waterRadius ||
        def.educationRadius ||
        def.safetyRadius ||
        def.fireRadius ||
        def.internetRadius) && (
        <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-sky-300 font-mono-num">
          {def.powerRadius && (
            <span>⚡ Radio eléctrico: {def.powerRadius + (building.level - 1) * 1.5} casillas</span>
          )}
          {def.waterRadius && (
            <span>💧 Radio de agua: {def.waterRadius + (building.level - 1) * 1.5} casillas</span>
          )}
          {def.educationRadius && (
            <span>🎓 Radio educativo: {def.educationRadius + (building.level - 1) * 2} casillas</span>
          )}
          {def.safetyRadius && (
            <span>🛡️ Radio policial: {def.safetyRadius + (building.level - 1) * 2} casillas</span>
          )}
          {def.fireRadius && (
            <span>🚒 Radio bomberos: {def.fireRadius + (building.level - 1) * 2} casillas</span>
          )}
          {def.internetRadius && (
            <span>📶 Radio 5G: {def.internetRadius + (building.level - 1) * 2} casillas</span>
          )}
        </div>
      )}

      {/* Status warnings inside inspector */}
      {(!building.hasPower || !building.hasWater || building.hasCrimeRisk || building.onFire || building.damaged) && (
        <div className="mt-2.5 flex flex-wrap gap-2 text-xs text-rose-300 font-medium">
          {!building.hasPower && (
            <span>
              {building.inPowerRange === false
                ? '⚡ Fuera del radio eléctrico'
                : '⚡ Falta energía en la red'}
            </span>
          )}
          {!building.hasWater && (
            <span>
              {building.inWaterRange === false
                ? '💧 Fuera del radio de agua'
                : '💧 Falta agua en la red'}
            </span>
          )}
          {building.hasCrimeRisk && <span>🚨 Zona sin policía</span>}
          {building.onFire && <span>🔥 ¡En llamas!</span>}
          {building.damaged && <span>🛠️ Dañado por desastre</span>}
        </div>
      )}

      {/* Production bar */}
      {def.cycleSeconds && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
            <span>
              {building.readyToCollect
                ? def.id === 'space_center'
                  ? '¡Cohete listo para lanzar!'
                  : '¡Listo para recoger!'
                : 'Produciendo...'}
            </span>
            <span className="font-mono-num">{progressPct}%</span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${
                building.readyToCollect ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Action Buttons (44px+ touch targets) */}
      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        {(building.onFire || building.damaged) && (
          <button
            onClick={() => onRepairOrExtinguish(building.uid)}
            className="flex-1 min-h-[44px] px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {building.onFire ? <Flame className="w-4 h-4" /> : <Wrench className="w-4 h-4" />}
            <span>{building.onFire ? 'Apagar Fuego' : 'Reparar Gratis'}</span>
          </button>
        )}

        {building.readyToCollect && !building.onFire && !building.damaged && (
          <button
            onClick={() => onCollect(building.uid)}
            className="flex-1 min-h-[44px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {def.id === 'space_center' ? (
              <Rocket className="w-4 h-4" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{def.id === 'space_center' ? 'Lanzar Cohete' : 'Recoger'}</span>
          </button>
        )}

        {def.upgradeable && building.level < 5 && (
          <button
            disabled={!canUpgrade}
            onClick={() => onUpgrade(building.uid)}
            className={`flex-1 min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
              canUpgrade
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <ArrowUpCircle className="w-4 h-4" />
            <span>
              Mejorar {creativeMode ? '(Gratis)' : `($${upgradeCost})`}
            </span>
          </button>
        )}

        <button
          onClick={() => onMove(building.uid)}
          className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
          aria-label="Mover edificio"
        >
          <Move className="w-4 h-4" />
          <span className="hidden sm:inline">Mover</span>
        </button>

        <button
          onClick={() => onDemolish(building.uid)}
          className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-rose-950/80 hover:bg-rose-900 text-rose-200 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
          aria-label="Demoler edificio"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
