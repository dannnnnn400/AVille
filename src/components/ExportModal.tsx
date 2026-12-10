import React from 'react';
import { Plane, Ship, X } from 'lucide-react';
import { EXPORT_CONTRACTS } from '../data/missions';
import { ExportContract, PlacedBuilding } from '../types/game';

interface ExportModalProps {
  open: boolean;
  buildings: PlacedBuilding[];
  food: number;
  goods: number;
  creativeMode: boolean;
  onExecuteExport: (contract: ExportContract) => void;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  buildings,
  food,
  goods,
  creativeMode,
  onExecuteExport,
  onClose,
}) => {
  if (!open) return null;

  const hasPort = creativeMode || buildings.some((b) => b.defId === 'port');
  const hasAirport = creativeMode || buildings.some((b) => b.defId === 'airport');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-slate-950 text-white rounded-3xl border border-white/15 shadow-2xl flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">Exportaciones y Comercio</h2>
            <p className="text-xs text-slate-400">
              Envía mercancías por Puerto Marítimo o Aeropuerto Internacional
            </p>
          </div>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex flex-col gap-3">
          {EXPORT_CONTRACTS.map((c) => {
            const channelReady = c.channel === 'port' ? hasPort : hasAirport;
            const hasResources = creativeMode || (food >= c.costFood && goods >= c.costGoods);
            const canSend = channelReady && hasResources;

            return (
              <div
                key={c.id}
                className="rounded-2xl bg-slate-900 border border-white/10 p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0">
                    {c.channel === 'port' ? <Ship className="w-5 h-5" /> : <Plane className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="font-display font-bold text-sm">{c.title}</div>
                    <div className="text-xs text-slate-400 mt-0.5 font-mono-num">
                      {creativeMode
                        ? 'Sin coste (Modo Creativo)'
                        : `Requiere: ${c.costFood}🌾${c.costGoods ? ` · ${c.costGoods}📦` : ''}`}
                    </div>
                    {!channelReady && (
                      <div className="text-[11px] text-amber-300 mt-1">
                        Construye un {c.channel === 'port' ? 'Puerto Marítimo en la costa' : 'Aeropuerto'} primero
                      </div>
                    )}
                  </div>
                </div>

                <button
                  disabled={!canSend}
                  onClick={() => onExecuteExport(c)}
                  className={`min-h-[44px] px-3.5 rounded-xl text-xs font-bold shrink-0 ${
                    canSend
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  +${c.rewardCoins}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
