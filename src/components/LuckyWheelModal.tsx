import React, { useEffect, useState } from 'react';
import { Clock, Gift, Sparkles, X } from 'lucide-react';

export interface WheelReward {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  textColor: string;
  coins?: number;
  food?: number;
  goods?: number;
  xp?: number;
  isSpecial?: boolean;
}

export const WHEEL_REWARDS: WheelReward[] = [
  { id: 'c250', label: '+200 Monedas', shortLabel: '$200', color: '#f59e0b', textColor: '#0f172a', coins: 200 },
  { id: 'f120', label: '+85 Comida', shortLabel: '85🌾', color: '#65a30d', textColor: '#ffffff', food: 85 },
  { id: 'x100', label: '+90 XP', shortLabel: '90 XP', color: '#0284c7', textColor: '#ffffff', xp: 90 },
  { id: 'c500', label: '+400 Monedas', shortLabel: '$400', color: '#d97706', textColor: '#ffffff', coins: 400 },
  { id: 'g90', label: '+65 Bienes', shortLabel: '65📦', color: '#475569', textColor: '#ffffff', goods: 65 },
  { id: 'f220', label: '+150 Comida', shortLabel: '150🌾', color: '#16a34a', textColor: '#ffffff', food: 150 },
  { id: 'x220', label: '+175 XP', shortLabel: '175 XP', color: '#2563eb', textColor: '#ffffff', xp: 175 },
  {
    id: 'special',
    label: '¡Premio Especial Alba!',
    shortLabel: '★ ESPECIAL',
    color: '#9333ea',
    textColor: '#fef08a',
    coins: 1800,
    food: 180,
    goods: 90,
    xp: 260,
    isSpecial: true,
  },
];

interface LuckyWheelModalProps {
  open: boolean;
  nextWheelAt: number;
  creativeMode: boolean;
  onSpinWin: (reward: WheelReward) => void;
  onClose: () => void;
}

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const LuckyWheelModal: React.FC<LuckyWheelModalProps> = ({
  open,
  nextWheelAt,
  creativeMode,
  onSpinWin,
  onClose,
}) => {
  const [now, setNow] = useState(() => Date.now());
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastReward, setLastReward] = useState<WheelReward | null>(null);

  useEffect(() => {
    if (!open) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [open]);

  if (!open) return null;

  const remainingMs = Math.max(0, nextWheelAt - now);
  const canSpin = !spinning && (creativeMode || remainingMs <= 0);
  const sliceAngle = 360 / WHEEL_REWARDS.length;

  const handleSpin = () => {
    if (!canSpin) return;
    setSpinning(true);
    setLastReward(null);

    // Weighted roll: ~10% special reward, rest varied simple rewards
    const r = Math.random();
    const chosenIdx =
      r < 0.11 ? 7 : Math.floor(Math.random() * (WHEEL_REWARDS.length - 1));
    const reward = WHEEL_REWARDS[chosenIdx];

    // Pointer is at top (0deg / 270deg canvas). Each slice center is at chosenIdx * sliceAngle + sliceAngle/2
    const sliceCenter = chosenIdx * sliceAngle + sliceAngle / 2;
    const targetMod = (360 - sliceCenter) % 360;
    const currentMod = rotation % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const nextRot = rotation + 5 * 360 + delta;

    setRotation(nextRot);

    setTimeout(() => {
      setSpinning(false);
      setLastReward(reward);
      onSpinWin(reward);
    }, 3450);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65" onClick={onClose}>
      <div
        className="w-full max-w-md bg-slate-950 text-white rounded-3xl border border-white/15 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">Ruleta de Alba</h2>
              <p className="text-xs text-slate-400">Disponible cada 30 minutos</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col items-center gap-4">
          {/* Wheel Container */}
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
            {/* Top Pointer */}
            <div
              className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-amber-300 drop-shadow"
              aria-hidden="true"
            />

            {/* Rotating SVG Wheel */}
            <svg
              viewBox="-110 -110 220 220"
              className="w-full h-full drop-shadow-2xl"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 3.4s cubic-bezier(0.12, 0.85, 0.2, 1)' : 'none',
              }}
            >
              <circle cx="0" cy="0" r="106" fill="#0f172a" stroke="#facc15" strokeWidth="4" />
              {WHEEL_REWARDS.map((seg, i) => {
                const startDeg = i * sliceAngle - 90;
                const endDeg = startDeg + sliceAngle;
                const startRad = (startDeg * Math.PI) / 180;
                const endRad = (endDeg * Math.PI) / 180;
                const x1 = Math.cos(startRad) * 100;
                const y1 = Math.sin(startRad) * 100;
                const x2 = Math.cos(endRad) * 100;
                const y2 = Math.sin(endRad) * 100;
                const midDeg = startDeg + sliceAngle / 2;

                return (
                  <g key={seg.id}>
                    <path
                      d={`M 0 0 L ${x1} ${y1} A 100 100 0 0 1 ${x2} ${y2} Z`}
                      fill={seg.color}
                      stroke="#0f172a"
                      strokeWidth="1.5"
                    />
                    <text
                      x="64"
                      y="4"
                      fill={seg.textColor}
                      fontSize={seg.isSpecial ? '9.5' : '10.5'}
                      fontWeight="800"
                      fontFamily="Outfit, sans-serif"
                      textAnchor="middle"
                      transform={`rotate(${midDeg})`}
                    >
                      {seg.shortLabel}
                    </text>
                  </g>
                );
              })}
              <circle cx="0" cy="0" r="18" fill="#fef08a" stroke="#0f172a" strokeWidth="3" />
            </svg>
          </div>

          {lastReward && (
            <div
              className={`w-full rounded-2xl p-3 text-center text-sm font-bold border ${
                lastReward.isSpecial
                  ? 'bg-purple-950/70 border-purple-400 text-amber-300'
                  : 'bg-emerald-950/60 border-emerald-400/40 text-emerald-200'
              }`}
            >
              {lastReward.isSpecial ? '★ ' : ''}¡Ganaste {lastReward.label}!
            </div>
          )}

          {/* Spin Button or Countdown */}
          <button
            disabled={!canSpin}
            onClick={handleSpin}
            className={`w-full min-h-[50px] rounded-2xl font-display font-bold text-base flex items-center justify-center gap-2 transition-colors ${
              canSpin
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                : 'bg-slate-800 text-slate-400 cursor-not-allowed'
            }`}
          >
            {spinning ? (
              <span>Girando ruleta...</span>
            ) : canSpin ? (
              <>
                <Sparkles className="w-5 h-5" />
                <span>{creativeMode ? 'Girar Gratis (Modo Creativo)' : '¡Girar Ruleta!'}</span>
              </>
            ) : (
              <>
                <Clock className="w-4 h-4" />
                <span className="font-mono-num">Disponible en {formatRemaining(remainingMs)}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
