import React, { useState } from 'react';
import { CheckCircle2, Sparkles, Trophy, X } from 'lucide-react';
import { Mission, SpecialEvent } from '../types/game';

interface MissionsModalProps {
  open: boolean;
  missions: Mission[];
  events: SpecialEvent[];
  onClaimMission: (id: string) => void;
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  open,
  missions,
  events,
  onClaimMission,
  onClose,
}) => {
  const [tab, setTab] = useState<'daily' | 'events'>('daily');
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-slate-950 text-white rounded-3xl border border-white/15 shadow-2xl flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-lg font-bold">Misiones y Eventos</h2>
          </div>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="px-5 pt-3 flex gap-2">
          <button
            onClick={() => setTab('daily')}
            className={`flex-1 min-h-[44px] rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              tab === 'daily' ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-slate-300'
            }`}
          >
            Misiones Diarias
          </button>
          <button
            onClick={() => setTab('events')}
            className={`flex-1 min-h-[44px] rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              tab === 'events' ? 'bg-purple-500 text-white' : 'bg-slate-900 text-slate-300'
            }`}
          >
            Eventos Especiales
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex flex-col gap-3">
          {tab === 'daily' &&
            missions.map((m) => {
              const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
              const done = m.progress >= m.target;
              return (
                <div
                  key={m.id}
                  className="rounded-2xl bg-slate-900 border border-white/10 p-4 flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display font-bold text-sm text-white">{m.title}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{m.description}</p>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-amber-300 shrink-0">
                      {Math.min(m.progress, m.target)}/{m.target}
                    </span>
                  </div>

                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${done ? 'bg-emerald-400' : 'bg-sky-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="text-xs text-slate-300 font-mono-num">
                      Premio: +${m.rewardCoins} · +{m.rewardFood}🌾 · +{m.rewardXp} XP
                    </div>
                    <button
                      disabled={!done}
                      onClick={() => onClaimMission(m.id)}
                      className={`min-h-[40px] px-4 rounded-xl text-xs font-bold ${
                        done
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {done ? 'Reclamar' : 'En curso'}
                    </button>
                  </div>
                </div>
              );
            })}

          {tab === 'events' &&
            events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-2xl bg-slate-900 border border-purple-500/30 p-4 flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
                      <h3 className="font-display font-bold text-sm text-white">{ev.title}</h3>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{ev.subtitle}</p>
                  </div>
                  {ev.completed && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  {ev.steps.map((st, idx) => {
                    const stepDone = ev.completed || idx < ev.stage;
                    const active = !ev.completed && idx === ev.stage;
                    return (
                      <div
                        key={idx}
                        className={`text-xs flex items-center justify-between px-3 py-2 rounded-xl ${
                          stepDone
                            ? 'bg-emerald-950/60 text-emerald-300'
                            : active
                            ? 'bg-slate-800 text-white'
                            : 'bg-slate-950/60 text-slate-500'
                        }`}
                      >
                        <span>
                          {idx + 1}. {st.label}
                        </span>
                        <span className="font-mono-num font-bold">
                          {stepDone ? 'Listo' : active ? 'Activo' : 'Pendiente'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="text-xs font-semibold text-purple-300 pt-1">
                  Desbloquea edificio raro: {ev.rewardBuildingName}
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};
