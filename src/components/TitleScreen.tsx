import React, { useEffect } from 'react';
import { HelpCircle, Play, Sparkles } from 'lucide-react';

interface TitleScreenProps {
  hasSavedCity: boolean;
  savedPopulation: number;
  savedLevel: number;
  onStart: () => void;
  onStartTutorial: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedCity,
  savedPopulation,
  savedLevel,
  onStart,
  onStartTutorial,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between px-6 py-10 bg-gradient-to-b from-sky-950/65 via-sky-950/25 to-sky-950/80 pointer-events-auto">
      <div />

      {/* Center Lockup over calm scrim */}
      <div className="flex flex-col items-center text-center max-w-md w-full bg-slate-950/75 border border-white/15 rounded-3xl px-7 py-8 shadow-2xl">
        {/* Bespoke inline SVG city emblem */}
        <svg
          width="84"
          height="64"
          viewBox="0 0 84 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="mb-3"
          aria-hidden="true"
        >
          <circle cx="64" cy="16" r="10" fill="#FACC15" />
          <path d="M8 50L24 26L40 50H8Z" fill="#E2E8F0" />
          <path d="M18 35L24 26L30 35L24 33L18 35Z" fill="#FFFFFF" />
          <rect x="33" y="24" width="14" height="28" rx="2" fill="#38BDF8" />
          <rect x="37" y="29" width="3" height="3" fill="#FEF08A" />
          <rect x="42" y="29" width="3" height="3" fill="#FEF08A" />
          <rect x="37" y="36" width="3" height="3" fill="#FEF08A" />
          <rect x="42" y="36" width="3" height="3" fill="#FEF08A" />
          <rect x="50" y="32" width="16" height="20" rx="2" fill="#FB7185" />
          <path d="M48 32L58 22L68 32H48Z" fill="#F43F5E" />
          <path d="M6 52C22 48 44 56 78 51V58H6V52Z" fill="#22C55E" />
          <path d="M6 56C28 53 52 59 78 55V60H6V56Z" fill="#0284C7" />
        </svg>

        <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
          Alba Ville
        </h1>
        <p className="mt-2 text-sm sm:text-base text-sky-100/90 text-balance leading-relaxed">
          Construye tu ciudad desde una aldea hasta una gran metrópolis con granjas, trenes elevados, puertos, montañas nevadas y misiones.
        </p>

        {hasSavedCity && (
          <div className="mt-4 text-xs text-amber-200 font-medium tracking-wide font-mono-num">
            Ciudad guardada · Nivel {savedLevel} · {savedPopulation.toLocaleString('es-ES')} habitantes
          </div>
        )}

        <button
          onClick={onStart}
          className="mt-6 w-full min-h-[52px] rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-display font-bold text-lg flex items-center justify-center gap-2.5 shadow-lg transition-transform cursor-pointer"
        >
          {hasSavedCity ? <Play className="w-5 h-5 fill-current" /> : <Sparkles className="w-5 h-5" />}
          <span>{hasSavedCity ? 'Continuar Ciudad' : 'Fundar Alba Ville'}</span>
        </button>

        <button
          onClick={onStartTutorial}
          className="mt-2.5 w-full min-h-[44px] rounded-2xl bg-white/10 hover:bg-white/15 text-sky-100 font-display font-semibold text-sm flex items-center justify-center gap-2 border border-white/10 cursor-pointer transition-colors"
        >
          <HelpCircle className="w-4 h-4 text-sky-300" />
          <span>Cómo Jugar (Tutorial)</span>
        </button>
      </div>

      {/* Single flat control hint line */}
      <p className="text-xs sm:text-sm text-sky-100/85 text-center font-medium">
        Arrastra para mover · Pellizca o rueda para zoom · Toca burbujas para recoger
      </p>
    </div>
  );
};
