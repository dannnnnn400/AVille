import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Car,
  Check,
  Compass,
  Globe,
  Hand,
  HeartPulse,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';

interface TutorialModalProps {
  open: boolean;
  onClose: () => void;
  onOpenNeighbors?: () => void;
}

const STEPS = [
  {
    badge: 'Paso 1 de 4 · Bienvenida',
    title: '¡Hola, Alcalde! Bienvenido a Alba Ville',
    subtitle: 'Tu objetivo es hacer crecer esta pequeña aldea junto al río hasta convertirla en una gran metrópolis.',
    icon: Sparkles,
    iconBg: 'bg-amber-400/20 text-amber-300',
    tips: [
      {
        title: 'Progreso a tu ritmo',
        text: 'Construye casas, granjas y comercios para ganar Monedas, Comida y XP. Al subir de nivel desbloquearás edificios más grandes y límites mayores.',
      },
      {
        title: 'Toca las burbujas flotantes',
        text: 'Cuando un edificio termine su ciclo verás una burbuja encima (💰, 🌾 o 👶). Tócale o pulsa «Recoger» en la barra inferior para cobrar.',
      },
    ],
  },
  {
    badge: 'Paso 2 de 4 · Controles Táctiles',
    title: 'Cómo moverte y construir en el mapa',
    subtitle: 'Todo está diseñado para jugar cómodo con una mano o en tablet y computadora.',
    icon: Hand,
    iconBg: 'bg-sky-400/20 text-sky-300',
    tips: [
      {
        title: 'Mover y hacer zoom',
        text: 'Arrastra con 1 dedo para recorrer el valle. Pellizca con 2 dedos (o usa los botones + / - de la derecha) para acercar o alejar.',
      },
      {
        title: 'Construir y ampliar parcelas',
        text: 'Pulsa «Construir» abajo para elegir carreteras, casas o servicios. Cuando necesites más espacio, pulsa «Parcelas» y compra terrenos vecinos.',
      },
    ],
  },
  {
    badge: 'Paso 3 de 4 · Ciudad Equilibrada',
    title: 'Cuida energía, agua, tráfico y salud',
    subtitle: 'Si la ciudad crece rápido sin servicios, los vecinos te avisarán en el panel superior.',
    icon: Zap,
    iconBg: 'bg-emerald-400/20 text-emerald-300',
    tips: [
      {
        title: 'Carreteras, agua y radios de cobertura',
        text: 'Las casas y tiendas deben ir pegadas a una carretera (fábricas a máx. 2 casillas) y la Hidroeléctrica requiere agua del río. Cada planta eléctrica y de agua tiene un radio de alcance visible al colocarla.',
      },
      {
        title: 'Educación, ocio y movilidad',
        text: 'Construye Escuelas, Universidades, Cines y Estadios para elevar la felicidad. Para evitar atascos usa Autobuses, Metro, Rotondas y Vías Altas.',
      },
    ],
  },
  {
    badge: 'Paso 4 de 4 · Inspiración y Metas',
    title: 'Misiones, Ruleta y Ciudades Vecinas',
    subtitle: 'Completa retos diarios y visita metrópolis vecinas para ver hasta dónde puedes llegar.',
    icon: Globe,
    iconBg: 'bg-pink-400/20 text-pink-300',
    tips: [
      {
        title: 'Eventos, Exportaciones y Ruleta',
        text: 'Usa el Puerto o Aeropuerto para exportar bienes por grandes recompensas, gira la Ruleta cada 30 minutos y supera eventos para desbloquear edificios raros.',
      },
      {
        title: 'Visita Mega Metrópolis vecinas',
        text: 'Abre «Vecinos» en la barra inferior para recorrer ciudades construidas por bots (¡incluida Neo Alba Megalópolis con torres neón y viaductos!) y recibir un regalo.',
      },
    ],
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({
  open,
  onClose,
  onOpenNeighbors,
}) => {
  const [stepIdx, setStepIdx] = useState(0);

  if (!open) return null;

  const step = STEPS[stepIdx];
  const Icon = step.icon;
  const isLast = stepIdx === STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-950 text-white rounded-3xl border border-white/15 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${step.iconBg}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                {step.badge}
              </div>
              <h2 className="font-display text-base sm:text-lg font-bold leading-tight">
                {step.title}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            aria-label="Cerrar guía"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-3.5">
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{step.subtitle}</p>

          <div className="flex flex-col gap-2.5">
            {step.tips.map((tip, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-slate-900 border border-white/10 p-3.5 flex items-start gap-3"
              >
                <div className="w-7 h-7 rounded-xl bg-white/10 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                  {stepIdx === 0 && idx === 0 && <Building2 className="w-4 h-4" />}
                  {stepIdx === 0 && idx === 1 && <Sparkles className="w-4 h-4" />}
                  {stepIdx === 1 && idx === 0 && <Hand className="w-4 h-4" />}
                  {stepIdx === 1 && idx === 1 && <Compass className="w-4 h-4" />}
                  {stepIdx === 2 && idx === 0 && <Zap className="w-4 h-4" />}
                  {stepIdx === 2 && idx === 1 && (
                    <div className="flex items-center">
                      <Car className="w-3.5 h-3.5" />
                      <HeartPulse className="w-3.5 h-3.5 -ml-0.5 text-rose-400" />
                    </div>
                  )}
                  {stepIdx === 3 && idx === 0 && <Sparkles className="w-4 h-4" />}
                  {stepIdx === 3 && idx === 1 && <Globe className="w-4 h-4" />}
                </div>
                <div>
                  <div className="font-display font-bold text-sm text-white">{tip.title}</div>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{tip.text}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Step dots */}
          <div className="flex items-center justify-center gap-1.5 pt-1">
            {STEPS.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setStepIdx(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === stepIdx ? 'w-6 bg-amber-400' : 'w-2 bg-slate-700 hover:bg-slate-600'
                }`}
                aria-label={`Ir al paso ${idx + 1}`}
              />
            ))}
          </div>

          {/* Navigation buttons */}
          <div className="flex items-center gap-2 pt-1">
            {stepIdx > 0 ? (
              <button
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="min-h-[46px] px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Anterior</span>
              </button>
            ) : (
              <button
                onClick={onClose}
                className="min-h-[46px] px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Saltar
              </button>
            )}

            {isLast && onOpenNeighbors && (
              <button
                onClick={() => {
                  onClose();
                  onOpenNeighbors();
                }}
                className="min-h-[46px] px-3.5 rounded-2xl bg-pink-600 hover:bg-pink-500 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Globe className="w-4 h-4" />
                <span>Ver Metrópolis</span>
              </button>
            )}

            <button
              onClick={() => {
                if (isLast) {
                  setStepIdx(0);
                  onClose();
                } else {
                  setStepIdx((i) => i + 1);
                }
              }}
              className="flex-1 min-h-[46px] px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isLast ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>¡Empezar a Construir!</span>
                </>
              ) : (
                <>
                  <span>Siguiente</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
