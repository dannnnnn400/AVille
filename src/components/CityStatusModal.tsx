import React from 'react';
import {
  AlertCircle,
  Car,
  CheckCircle2,
  Droplets,
  GraduationCap,
  ShieldCheck,
  Smile,
  TrendingUp,
  Users,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { CityMetrics, Complaint } from '../types/game';

interface CityStatusModalProps {
  open: boolean;
  townName?: string;
  metrics: CityMetrics;
  complaints: Complaint[];
  creativeMode: boolean;
  onClose: () => void;
}

export const CityStatusModal: React.FC<CityStatusModalProps> = ({
  open,
  townName,
  metrics,
  complaints,
  creativeMode,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-slate-950 text-white rounded-3xl border border-white/15 shadow-2xl flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">Estado de {townName || 'Alba Ville'}</h2>
            <p className="text-xs text-slate-400">
              {metrics.cityTierName} · Meta siguiente: {metrics.nextTierPop.toLocaleString('es-ES')} hab.
            </p>
          </div>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex flex-col gap-4">
          {/* Core city meters */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-900 p-3.5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Users className="w-4 h-4 text-sky-400" />
                <span>Población</span>
              </div>
              <div className="font-mono-num text-xl font-bold mt-1">
                {metrics.population.toLocaleString('es-ES')}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900 p-3.5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Smile className="w-4 h-4 text-emerald-400" />
                <span>Felicidad</span>
              </div>
              <div className="font-mono-num text-xl font-bold mt-1">{metrics.happiness}%</div>
            </div>

            <div className="rounded-2xl bg-slate-900 p-3.5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Red Eléctrica</span>
              </div>
              <div className="font-mono-num text-base font-bold mt-1">
                {creativeMode ? '∞' : `${metrics.powerSupply} / ${metrics.powerDemand} MW`}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900 p-3.5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Droplets className="w-4 h-4 text-sky-400" />
                <span>Agua Potable</span>
              </div>
              <div className="font-mono-num text-base font-bold mt-1">
                {creativeMode ? '∞' : `${metrics.waterSupply} / ${metrics.waterDemand}`}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900 p-3.5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Wifi className="w-4 h-4 text-violet-400" />
                <span>Cobertura Internet</span>
              </div>
              <div className="font-mono-num text-base font-bold mt-1">
                {metrics.internetCoveragePct}%
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900 p-3.5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                <span>Criminalidad</span>
              </div>
              <div className="font-mono-num text-base font-bold mt-1">{metrics.crimeRate}%</div>
            </div>

            <div className="rounded-2xl bg-slate-900 p-3.5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Car
                  className={`w-4 h-4 ${
                    metrics.trafficCongestion >= 70
                      ? 'text-rose-400'
                      : metrics.trafficCongestion >= 35
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                />
                <span>Atascos / Tráfico</span>
              </div>
              <div className="font-mono-num text-base font-bold mt-1">
                {creativeMode ? 'Fluido (0%)' : `${metrics.trafficCongestion}%`}
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900 p-3.5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <GraduationCap className="w-4 h-4 text-yellow-400" />
                <span>Educación</span>
              </div>
              <div className="font-mono-num text-base font-bold mt-1">
                {metrics.educationPct}%
              </div>
            </div>

            <div className="rounded-2xl bg-slate-900 p-3.5 border border-white/10">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <TrendingUp className="w-4 h-4 text-amber-300" />
                <span>Ingresos Est.</span>
              </div>
              <div className="font-mono-num text-base font-bold mt-1">
                ${metrics.incomePerMinEstimate.toLocaleString('es-ES')}/min
              </div>
            </div>
          </div>

          {/* Citizen Complaints */}
          <div>
            <h3 className="font-display font-bold text-sm text-slate-200 mb-2">
              Opinión y Quejas Ciudadanas
            </h3>
            {complaints.length === 0 ? (
              <div className="rounded-2xl bg-emerald-950/50 border border-emerald-500/30 p-4 flex items-center gap-3 text-emerald-200 text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>¡Todo funciona genial! Los habitantes de Alba Ville están contentos.</span>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {complaints.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-2xl p-3.5 border flex items-start gap-2.5 text-xs ${
                      c.severity === 'critical'
                        ? 'bg-rose-950/60 border-rose-500/40 text-rose-100'
                        : 'bg-amber-950/50 border-amber-500/30 text-amber-100'
                    }`}
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{c.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
