import React, { useState } from 'react';
import type { MuscleSubzoneId } from '../types/workout';

interface MuscleAnatomySVGProps {
  primary: MuscleSubzoneId;
  secondary?: MuscleSubzoneId[];
}

const SilhouetteFallback: React.FC = () => (
  <g fill="#27272a" stroke="#3f3f46" strokeWidth="1">
    <circle cx="100" cy="24" r="11" />
    <path d="M84 40 Q100 36 116 40 L126 52 L134 98 L125 100 L118 66 L116 108 L119 182 L106 182 L101 124 L99 124 L94 182 L81 182 L84 108 L82 66 L75 100 L66 98 L74 52 Z" />
  </g>
);

/**
 * Mapa anatómico de frente y espalda usando ilustraciones écorché reales
 * con capas vectoriales en modo multiply para resaltar en rojo los músculos
 * primarios y en naranja los secundarios sin tapar las fibras musculares.
 */
export const MuscleAnatomySVG: React.FC<MuscleAnatomySVGProps> = ({
  primary,
  secondary = [],
}) => {
  const [frontFailed, setFrontFailed] = useState(false);
  const [backFailed, setBackFailed] = useState(false);

  const getColor = (ids: MuscleSubzoneId[]) => {
    if (ids.includes(primary)) return 'rgba(239, 68, 68, 0.55)'; // rojo muscular
    if (ids.some((id) => secondary.includes(id))) return 'rgba(245, 158, 11, 0.45)'; // ámbar sobrio
    return 'transparent';
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="grid grid-cols-2 gap-3 w-full max-w-[340px]">
        {/* VISTA FRONTAL */}
        <div className="flex flex-col items-center">
          <div className="w-full aspect-square rounded-xl bg-zinc-900 overflow-hidden border border-zinc-800 relative">
            <svg viewBox="0 0 200 200" className="w-full h-full" aria-label="Mapa muscular frontal">
              {frontFailed ? (
                <SilhouetteFallback />
              ) : (
                <image
                  href="/anatomy/front.jpg"
                  x="0"
                  y="0"
                  width="200"
                  height="200"
                  preserveAspectRatio="xMidYMid meet"
                  className="invert hue-rotate-180 opacity-85"
                  onError={() => setFrontFailed(true)}
                />
              )}
              <g style={{ mixBlendMode: 'screen' }}>
                {/* Cuello / Trapecio / Cuerpo entero fallback */}
                <ellipse cx="100" cy="40" rx="8" ry="5" fill={getColor(['cuerpo_entero', 'cardio'])} />
                {/* Deltoides Anterior / Lateral */}
                <ellipse cx="77" cy="54" rx="7" ry="8" fill={getColor(['deltoides_anterior', 'deltoides_lateral', 'manguito_rotador'])} />
                <ellipse cx="123" cy="54" rx="7" ry="8" fill={getColor(['deltoides_anterior', 'deltoides_lateral', 'manguito_rotador'])} />

                {/* Pecho Superior */}
                <path d="M84 48 Q100 46 116 48 L114 55 Q100 53 86 55 Z" fill={getColor(['pecho_superior', 'pecho_medio'])} />
                {/* Pecho Medio */}
                <path d="M84 55 L99 55 L99 65 L85 64 Z" fill={getColor(['pecho_medio'])} />
                <path d="M101 55 L116 55 L115 64 L101 65 Z" fill={getColor(['pecho_medio'])} />
                {/* Pecho Inferior */}
                <path d="M85 64 Q92 68 99 65 L99 69 Q92 71 86 67 Z" fill={getColor(['pecho_inferior', 'pecho_medio'])} />
                <path d="M115 64 Q108 68 101 65 L101 69 Q108 71 114 67 Z" fill={getColor(['pecho_inferior', 'pecho_medio'])} />

                {/* Recto Abdominal */}
                <rect x="92" y="69" width="16" height="29" rx="4" fill={getColor(['abdominales', 'estabilidad'])} />
                {/* Oblicuos */}
                <path d="M84 71 L91 73 L91 96 L85 92 Z" fill={getColor(['oblicuos', 'estabilidad'])} />
                <path d="M116 71 L109 73 L109 96 L115 92 Z" fill={getColor(['oblicuos', 'estabilidad'])} />

                {/* Bíceps */}
                <ellipse cx="75" cy="72" rx="5" ry="10" fill={getColor(['biceps'])} />
                <ellipse cx="125" cy="72" rx="5" ry="10" fill={getColor(['biceps'])} />

                {/* Antebrazos */}
                <ellipse cx="71" cy="94" rx="4.5" ry="10" fill={getColor(['antebrazos'])} />
                <ellipse cx="129" cy="94" rx="4.5" ry="10" fill={getColor(['antebrazos'])} />

                {/* Cuádriceps */}
                <path d="M83 114 L98 116 L97 148 L85 147 Z" fill={getColor(['cuadriceps'])} />
                <path d="M117 114 L102 116 L103 148 L115 147 Z" fill={getColor(['cuadriceps'])} />

                {/* Aductores */}
                <path d="M95 117 L99 117 L98 139 L94 139 Z" fill={getColor(['aductores_abductores'])} />
                <path d="M105 117 L101 117 L102 139 L106 139 Z" fill={getColor(['aductores_abductores'])} />

                {/* Gemelos */}
                <ellipse cx="89" cy="166" rx="4.5" ry="12" fill={getColor(['gemelos'])} />
                <ellipse cx="111" cy="166" rx="4.5" ry="12" fill={getColor(['gemelos'])} />
              </g>
            </svg>
          </div>
          <span className="text-[11px] uppercase tracking-wider text-zinc-400 mt-1">Frente</span>
        </div>

        {/* VISTA TRASERA */}
        <div className="flex flex-col items-center">
          <div className="w-full aspect-square rounded-xl bg-zinc-900 overflow-hidden border border-zinc-800 relative">
            <svg viewBox="0 0 200 200" className="w-full h-full" aria-label="Mapa muscular posterior">
              {backFailed ? (
                <SilhouetteFallback />
              ) : (
                <image
                  href="/anatomy/back.jpg"
                  x="0"
                  y="0"
                  width="200"
                  height="200"
                  preserveAspectRatio="xMidYMid meet"
                  className="invert hue-rotate-180 opacity-85"
                  onError={() => setBackFailed(true)}
                />
              )}
              <g style={{ mixBlendMode: 'screen' }}>
                {/* Deltoides Posterior y Lateral */}
                <ellipse cx="77" cy="54" rx="7" ry="8" fill={getColor(['deltoides_posterior', 'deltoides_lateral', 'manguito_rotador'])} />
                <ellipse cx="123" cy="54" rx="7" ry="8" fill={getColor(['deltoides_posterior', 'deltoides_lateral', 'manguito_rotador'])} />

                {/* Espalda Alta y Trapecio */}
                <path d="M88 42 L100 39 L112 42 L109 66 L100 71 L91 66 Z" fill={getColor(['espalda_alta'])} />

                {/* Dorsales */}
                <path d="M81 58 L93 64 L94 87 L85 82 Z" fill={getColor(['dorsales'])} />
                <path d="M119 58 L107 64 L106 87 L115 82 Z" fill={getColor(['dorsales'])} />

                {/* Lumbares */}
                <rect x="93" y="76" width="14" height="20" rx="4" fill={getColor(['lumbares', 'estabilidad'])} />

                {/* Tríceps */}
                <ellipse cx="75" cy="72" rx="5" ry="10" fill={getColor(['triceps'])} />
                <ellipse cx="125" cy="72" rx="5" ry="10" fill={getColor(['triceps'])} />

                {/* Antebrazos */}
                <ellipse cx="71" cy="94" rx="4.5" ry="10" fill={getColor(['antebrazos'])} />
                <ellipse cx="129" cy="94" rx="4.5" ry="10" fill={getColor(['antebrazos'])} />

                {/* Glúteos */}
                <path d="M83 98 Q91 95 99 100 L99 116 Q90 119 83 113 Z" fill={getColor(['gluteos', 'aductores_abductores'])} />
                <path d="M117 98 Q109 95 101 100 L101 116 Q110 119 117 113 Z" fill={getColor(['gluteos', 'aductores_abductores'])} />

                {/* Isquiotibiales */}
                <path d="M84 118 L98 118 L97 148 L85 147 Z" fill={getColor(['isquiotibiales'])} />
                <path d="M116 118 L102 118 L103 148 L115 147 Z" fill={getColor(['isquiotibiales'])} />

                {/* Gemelos */}
                <ellipse cx="89" cy="166" rx="5.5" ry="13" fill={getColor(['gemelos'])} />
                <ellipse cx="111" cy="166" rx="5.5" ry="13" fill={getColor(['gemelos'])} />
              </g>
            </svg>
          </div>
          <span className="text-[11px] uppercase tracking-wider text-zinc-400 mt-1">Espalda</span>
        </div>
      </div>

      {/* Leyenda */}
      <div className="flex items-center gap-4 text-xs text-zinc-400 mt-1">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-700 inline-block" />
          Primario
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-600 inline-block" />
          Secundario
        </span>
      </div>
    </div>
  );
};
