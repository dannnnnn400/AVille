import React from 'react';
import {
  AlertTriangle,
  Car,
  Coins,
  Droplets,
  GraduationCap,
  Package,
  ShieldAlert,
  Smile,
  Users,
  Wheat,
  Wifi,
  Zap,
} from 'lucide-react';
import { getLevelXpThreshold } from '../data/buildings';
import { CityMetrics, Complaint, Disaster } from '../types/game';

interface TopHudProps {
  level: number;
  xp: number;
  coins: number;
  food: number;
  goods: number;
  metrics: CityMetrics;
  complaints: Complaint[];
  disasters: Disaster[];
  creativeMode: boolean;
  onOpenStatus: () => void;
  onFocusDisaster: (d: Disaster) => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  level,
  xp,
  coins,
  food,
  goods,
  metrics,
  complaints,
  disasters,
  creativeMode,
  onOpenStatus,
  onFocusDisaster,
}) => {
  const xpNeeded = getLevelXpThreshold(level);
  const xpPct = Math.min(100, Math.round((xp / xpNeeded) * 100));
  const popPct = Math.min(100, Math.round((metrics.population / metrics.nextTierPop) * 100));

  const powerOk =
    creativeMode ||
    (metrics.powerSupply >= metrics.powerDemand && !complaints.some((c) => c.id === 'c_power_range'));
  const waterOk =
    creativeMode ||
    (metrics.waterSupply >= metrics.waterDemand && !complaints.some((c) => c.id === 'c_water_range'));
  const netOk = creativeMode || metrics.population < 220 || metrics.internetCoveragePct >= 55;
  const eduOk = creativeMode || metrics.population <= 260 || metrics.educationPct >= 55;
  const crimeOk = creativeMode || metrics.crimeRate < 25;
  const trafficOk = creativeMode || metrics.trafficCongestion < 35;

  return (
    <div className="fixed top-0 left-0 right-0 z-30 pointer-events-none px-2 pt-2 sm:px-4 sm:pt-3 flex flex-col gap-1.5">
      {/* Main single compact HUD strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
        {/* Left: Level + Resources */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 bg-slate-950/88 text-white rounded-2xl px-2.5 py-1.5 border border-white/15 shadow-lg">
          {/* Level Badge */}
          <div className="flex items-center gap-1.5 pr-2 border-r border-white/15">
            <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 font-display font-extrabold text-sm flex items-center justify-center shrink-0">
              {level}
            </div>
            <div className="hidden sm:flex flex-col w-16">
              <span className="text-[10px] text-sky-200 font-medium leading-none">Nivel {level}</span>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
                <div className="h-full bg-amber-400 transition-all" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </div>

          {/* Coins */}
          <div className="flex items-center gap-1 px-1">
            <Coins className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-mono-num text-xs sm:text-sm font-bold whitespace-nowrap">
              {creativeMode ? '∞' : coins.toLocaleString('es-ES')}
            </span>
          </div>

          {/* Food */}
          <div className="flex items-center gap-1 px-1">
            <Wheat className="w-4 h-4 text-lime-400 shrink-0" />
            <span className="font-mono-num text-xs sm:text-sm font-bold whitespace-nowrap">
              {creativeMode ? '∞' : food.toLocaleString('es-ES')}
            </span>
          </div>

          {/* Goods */}
          <div className="flex items-center gap-1 px-1">
            <Package className="w-4 h-4 text-sky-300 shrink-0" />
            <span className="font-mono-num text-xs sm:text-sm font-bold whitespace-nowrap">
              {creativeMode ? '∞' : goods.toLocaleString('es-ES')}
            </span>
          </div>
        </div>

        {/* Right: Population Bar + Happiness + Utilities Button */}
        <button
          onClick={onOpenStatus}
          className="flex items-center gap-2 sm:gap-3 bg-slate-950/88 hover:bg-slate-900 text-white rounded-2xl px-3 py-1.5 border border-white/15 shadow-lg min-h-[44px] cursor-pointer transition-colors"
          aria-label="Ver estado de la ciudad y quejas"
        >
          {/* Population progress */}
          <div className="flex items-center gap-1.5">
            <Users className="w-4 h-4 text-sky-300 shrink-0" />
            <div className="flex flex-col items-start">
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono-num text-xs sm:text-sm font-bold">
                  {metrics.population.toLocaleString('es-ES')}
                </span>
                <span className="hidden md:inline text-[11px] text-sky-200 whitespace-nowrap">
                  · {metrics.cityTierName}
                </span>
              </div>
              <div className="w-16 sm:w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-sky-400" style={{ width: `${popPct}%` }} />
              </div>
            </div>
          </div>

          {/* Happiness */}
          <div className="flex items-center gap-1 pl-2 border-l border-white/15">
            <Smile
              className={`w-4 h-4 shrink-0 ${
                metrics.happiness >= 75
                  ? 'text-emerald-400'
                  : metrics.happiness >= 45
                  ? 'text-amber-400'
                  : 'text-rose-400'
              }`}
            />
            <span className="font-mono-num text-xs sm:text-sm font-bold">{metrics.happiness}%</span>
          </div>

          {/* Utility indicators */}
          <div className="hidden xs:flex items-center gap-1 pl-2 border-l border-white/15">
            <Zap className={`w-3.5 h-3.5 ${powerOk ? 'text-amber-300' : 'text-rose-500'}`} />
            <Droplets className={`w-3.5 h-3.5 ${waterOk ? 'text-sky-300' : 'text-rose-500'}`} />
            <GraduationCap className={`w-3.5 h-3.5 ${eduOk ? 'text-yellow-300' : 'text-amber-400'}`} />
            <Wifi className={`w-3.5 h-3.5 ${netOk ? 'text-violet-300' : 'text-amber-400'}`} />
            <ShieldAlert className={`w-3.5 h-3.5 ${crimeOk ? 'text-emerald-300' : 'text-rose-500'}`} />
            <Car className={`w-3.5 h-3.5 ${trafficOk ? 'text-emerald-300' : 'text-rose-500'}`} />
          </div>

          {complaints.length > 0 && (
            <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
              {complaints.length}
            </span>
          )}
        </button>
      </div>

      {/* Active Disaster or Creative Mode subtle indicator */}
      <div className="flex flex-wrap items-center gap-2 pointer-events-none">
        {creativeMode && (
          <div className="bg-amber-400 text-slate-950 text-[11px] font-bold px-2.5 py-0.5 rounded-lg shadow">
            Modo Prueba / Creativo Activo
          </div>
        )}
        {disasters.map((d) => (
          <button
            key={d.id}
            onClick={() => onFocusDisaster(d)}
            className="pointer-events-auto flex items-center gap-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow-lg cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{d.title} · Toca para ir</span>
          </button>
        ))}
      </div>
    </div>
  );
};
