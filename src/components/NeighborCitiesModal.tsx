import React from 'react';
import { Building2, Eye, Gift, Globe, Smile, Users, X } from 'lucide-react';
import { NeighborCityPreset } from '../data/neighborCities';

interface NeighborCitiesModalProps {
  open: boolean;
  neighbors: NeighborCityPreset[];
  claimedGifts: Record<string, number>;
  onVisitCity: (city: NeighborCityPreset) => void;
  onClose: () => void;
}

export const NeighborCitiesModal: React.FC<NeighborCitiesModalProps> = ({
  open,
  neighbors,
  claimedGifts,
  onVisitCity,
  onClose,
}) => {
  if (!open) return null;

  const now = Date.now();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-950 text-white rounded-3xl border border-white/15 shadow-2xl flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">Ciudades Vecinas (Bots)</h2>
              <p className="text-xs text-slate-400">
                Visita metrópolis vecinas para inspirarte y recoger un regalo diario
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Cerrar ciudades vecinas"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto flex flex-col gap-3">
          {neighbors.map((city) => {
            const nextGiftAt = claimedGifts[city.id] ?? 0;
            const giftReady = now >= nextGiftAt;

            return (
              <div
                key={city.id}
                className="rounded-2xl bg-slate-900 border border-white/12 p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: city.badgeColor }}
                      />
                      <h3 className="font-display font-bold text-base text-white">{city.name}</h3>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {city.mayorBotName} · Nivel {city.level} · {city.metrics.cityTierName}
                    </div>
                  </div>
                  {giftReady && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 bg-amber-400/15 px-2.5 py-1 rounded-lg shrink-0">
                      <Gift className="w-3.5 h-3.5" />
                      Regalo listo
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{city.tagline}</p>

                <div className="grid grid-cols-3 gap-2 text-xs font-mono-num">
                  <div className="rounded-xl bg-slate-950/70 px-2.5 py-2 border border-white/5 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>{city.metrics.population.toLocaleString('es-ES')} hab.</span>
                  </div>
                  <div className="rounded-xl bg-slate-950/70 px-2.5 py-2 border border-white/5 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{city.buildings.length} edif.</span>
                  </div>
                  <div className="rounded-xl bg-slate-950/70 px-2.5 py-2 border border-white/5 flex items-center gap-1.5">
                    <Smile className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{city.metrics.happiness}%</span>
                  </div>
                </div>

                <button
                  onClick={() => onVisitCity(city)}
                  className="w-full min-h-[46px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  <span>Visitar {city.name}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
