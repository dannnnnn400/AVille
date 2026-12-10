import React, { useEffect, useState } from 'react';
import {
  Check,
  CloudLightning,
  Flame,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { Disaster, GameSettings } from '../types/game';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  townName: string;
  onRenameTown: (name: string) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onTriggerDisaster: (type: Disaster['type']) => void;
  onOpenTutorial: () => void;
  onResetCity: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  townName,
  onRenameTown,
  onUpdateSettings,
  onTriggerDisaster,
  onOpenTutorial,
  onResetCity,
  onClose,
}) => {
  const [draftName, setDraftName] = useState(townName);

  useEffect(() => {
    setDraftName(townName);
  }, [townName, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={onClose}>
      <div
        className="w-full max-w-md bg-slate-950 text-white rounded-3xl border border-white/15 shadow-2xl flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Ajustes de Alba Ville</h2>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex flex-col gap-3.5">
          {/* Open Tutorial Button */}
          <button
            onClick={() => {
              onClose();
              onOpenTutorial();
            }}
            className="min-h-[46px] rounded-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-sky-200 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Ver Saludo y Tutorial de Alba Ville</span>
          </button>

          {/* City Name */}
          <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 flex flex-col gap-2">
            <div className="font-display font-bold text-sm">Nombre de tu Ciudad</div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={14}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="ALBA VILLE"
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-slate-950 border border-white/15 text-white text-sm font-bold uppercase tracking-wider focus:outline-none focus:border-amber-400"
              />
              <button
                onClick={() => onRenameTown(draftName.trim() || 'ALBA VILLE')}
                className="min-h-[42px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Guardar</span>
              </button>
            </div>
          </div>

          {/* Creative / Test Mode Toggle */}
          <div className="rounded-2xl bg-amber-500/15 border border-amber-400/40 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 font-display font-bold text-sm text-amber-300">
                <Sparkles className="w-4 h-4" />
                <span>Modo Prueba / Creativo</span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Recursos infinitos, parcelas abiertas, edificios raros y límites libres para probar todo.
              </p>
            </div>
            <button
              onClick={() => onUpdateSettings({ creativeMode: !settings.creativeMode })}
              className={`min-w-[64px] min-h-[40px] px-3 rounded-xl font-bold text-xs cursor-pointer transition-colors ${
                settings.creativeMode
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {settings.creativeMode ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Sound Toggle */}
          <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {settings.soundEnabled ? (
                <Volume2 className="w-5 h-5 text-sky-400" />
              ) : (
                <VolumeX className="w-5 h-5 text-slate-400" />
              )}
              <div>
                <div className="font-display font-bold text-sm">Efectos de Sonido</div>
                <div className="text-xs text-slate-400">Audio táctil de construcción y cobros</div>
              </div>
            </div>
            <button
              onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`min-w-[64px] min-h-[40px] px-3 rounded-xl font-bold text-xs cursor-pointer ${
                settings.soundEnabled ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {settings.soundEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Disasters Toggle */}
          <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-display font-bold text-sm">Desastres Aleatorios</div>
                <div className="text-xs text-slate-400">
                  Tornados, incendios, terremotos e inundaciones
                </div>
              </div>
              <button
                onClick={() => onUpdateSettings({ disastersEnabled: !settings.disastersEnabled })}
                className={`min-w-[64px] min-h-[40px] px-3 rounded-xl font-bold text-xs cursor-pointer ${
                  settings.disastersEnabled
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {settings.disastersEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Test disaster triggers */}
            <div className="pt-2 border-t border-white/10">
              <div className="text-[11px] text-slate-400 mb-2">Probar desastre ahora:</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    onTriggerDisaster('tornado');
                    onClose();
                  }}
                  className="min-h-[40px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Wind className="w-3.5 h-3.5 text-sky-300" /> Tornado
                </button>
                <button
                  onClick={() => {
                    onTriggerDisaster('fire');
                    onClose();
                  }}
                  className="min-h-[40px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5 text-rose-400" /> Incendio
                </button>
                <button
                  onClick={() => {
                    onTriggerDisaster('earthquake');
                    onClose();
                  }}
                  className="min-h-[40px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CloudLightning className="w-3.5 h-3.5 text-amber-400" /> Terremoto
                </button>
                <button
                  onClick={() => {
                    onTriggerDisaster('flood');
                    onClose();
                  }}
                  className="min-h-[40px] px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Waves className="w-3.5 h-3.5 text-cyan-400" /> Inundación
                </button>
              </div>
            </div>
          </div>

          {/* Reset City */}
          <button
            onClick={onResetCity}
            className="min-h-[46px] rounded-2xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/30 text-rose-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reiniciar Alba Ville desde cero</span>
          </button>
        </div>
      </div>
    </div>
  );
};
