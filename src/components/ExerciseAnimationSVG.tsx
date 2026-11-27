import React from 'react';
import type { EquipmentId, MovementPattern } from '../types/workout';

interface ExerciseAnimationSVGProps {
  pattern: MovementPattern;
  equipment?: EquipmentId;
  compact?: boolean;
}

/**
 * Ilustración anatómica animada en bucle que muestra el equipamiento,
 * la biomecánica articular del ejercicio y resalta en rojo el músculo activo.
 * En modo `compact` se usa como miniatura identificatoria en las listas.
 */
export const ExerciseAnimationSVG: React.FC<ExerciseAnimationSVGProps> = ({
  pattern,
  equipment = 'barra',
  compact = false,
}) => {
  const svgContent = (
    <svg
      viewBox="0 0 200 130"
      className={compact ? 'w-full h-full' : 'w-60 h-36'}
      aria-label="Demostración del ejercicio"
    >
      <defs>
        <filter id="muscleGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Piso */}
      <line x1="16" y1="114" x2="184" y2="114" stroke="#3f3f46" strokeWidth="2.5" strokeLinecap="round" />

      {/* PRESS HORIZONTAL (Banca / Máquina / Mancuernas / Bandas) */}
      {pattern === 'press_horizontal' && (
        <g>
          {/* Banco */}
          <rect x="42" y="84" width="94" height="8" rx="3" fill="#3f3f46" />
          <rect x="52" y="92" width="6" height="22" rx="2" fill="#27272a" />
          <rect x="118" y="92" width="6" height="22" rx="2" fill="#27272a" />
          {/* Rack si es barra */}
          {equipment === 'barra' && (
            <line x1="72" y1="42" x2="72" y2="114" stroke="#27272a" strokeWidth="4" />
          )}
          {/* Atleta acostado */}
          <circle cx="52" cy="72" r="8" fill="#a1a1aa" />
          <path d="M62 72 Q86 68 110 74 L110 83 L62 83 Z" fill="#71717a" />
          {/* Piernas apoyadas */}
          <path d="M110 77 L134 80 L138 113" fill="none" stroke="#71717a" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          {/* Músculo Pectoral en rojo */}
          <ellipse cx="78" cy="74" rx="10" ry="6" fill="#f43f5e" filter="url(#muscleGlow)">
            <animate attributeName="opacity" values="0.7;1;0.7" dur="2s" repeatCount="indefinite" />
          </ellipse>
          {/* Brazo + Carga animados */}
          <g>
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0,0; 0,-26; 0,0"
              dur="2s"
              repeatCount="indefinite"
            />
            <line x1="78" y1="73" x2="78" y2="54" stroke="#d4d4d8" strokeWidth="6" strokeLinecap="round" />
            <line x1="56" y1="52" x2="100" y2="52" stroke="#e4e4e7" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="53" y="43" width="6" height="18" rx="2" fill="#f43f5e" />
            <rect x="97" y="43" width="6" height="18" rx="2" fill="#f43f5e" />
          </g>
        </g>
      )}

      {/* PRESS VERTICAL / ELEVACIONES LATERALES */}
      {(pattern === 'press_vertical' || pattern === 'elevacion_lateral') && (
        <g>
          {/* Banco respaldo si es press sentado */}
          {pattern === 'press_vertical' && (
            <rect x="86" y="44" width="8" height="68" rx="3" fill="#27272a" />
          )}
          {/* Cabeza y Torso */}
          <circle cx="100" cy="30" r="8.5" fill="#a1a1aa" />
          <path d="M90 42 L110 42 L107 78 L93 78 Z" fill="#71717a" />
          {/* Piernas */}
          <line x1="95" y1="78" x2="92" y2="113" stroke="#71717a" strokeWidth="7" strokeLinecap="round" />
          <line x1="105" y1="78" x2="108" y2="113" stroke="#71717a" strokeWidth="7" strokeLinecap="round" />
          {/* Deltoides en rojo */}
          <circle cx="88" cy="46" r="6" fill="#f43f5e" filter="url(#muscleGlow)" />
          <circle cx="112" cy="46" r="6" fill="#f43f5e" filter="url(#muscleGlow)" />

          {pattern === 'press_vertical' ? (
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0,0; 0,-24; 0,0"
                dur="2s"
                repeatCount="indefinite"
              />
              <line x1="86" y1="46" x2="80" y2="28" stroke="#d4d4d8" strokeWidth="5.5" strokeLinecap="round" />
              <line x1="114" y1="46" x2="120" y2="28" stroke="#d4d4d8" strokeWidth="5.5" strokeLinecap="round" />
              <rect x="72" y="23" width="16" height="6" rx="2" fill="#f43f5e" />
              <rect x="112" y="23" width="16" height="6" rx="2" fill="#f43f5e" />
            </g>
          ) : (
            <g>
              <line x1="87" y1="46" x2="66" y2="72" stroke="#d4d4d8" strokeWidth="5.5" strokeLinecap="round">
                <animate attributeName="x2" values="74;52;74" dur="2.1s" repeatCount="indefinite" />
                <animate attributeName="y2" values="76;46;76" dur="2.1s" repeatCount="indefinite" />
              </line>
              <line x1="113" y1="46" x2="134" y2="72" stroke="#d4d4d8" strokeWidth="5.5" strokeLinecap="round">
                <animate attributeName="x2" values="126;148;126" dur="2.1s" repeatCount="indefinite" />
                <animate attributeName="y2" values="76;46;76" dur="2.1s" repeatCount="indefinite" />
              </line>
            </g>
          )}
        </g>
      )}

      {/* JALON VERTICAL / REMO HORIZONTAL / APERTURA */}
      {(pattern === 'jalon_vertical' || pattern === 'remo_horizontal' || pattern === 'apertura') && (
        <g>
          {pattern === 'jalon_vertical' && (
            <>
              {/* Estructura polea */}
              <line x1="100" y1="6" x2="100" y2="24" stroke="#71717a" strokeWidth="2.5" strokeDasharray="3 2" />
              <rect x="76" y="4" width="48" height="4" rx="2" fill="#3f3f46" />
              <circle cx="100" cy="36" r="8.5" fill="#a1a1aa" />
              <path d="M88 47 L112 47 L107 82 L93 82 Z" fill="#71717a" />
              {/* Dorsales en rojo */}
              <path d="M88 49 L100 58 L112 49 L107 76 L93 76 Z" fill="#f43f5e" filter="url(#muscleGlow)" />
              <line x1="95" y1="82" x2="92" y2="113" stroke="#71717a" strokeWidth="7" strokeLinecap="round" />
              <line x1="105" y1="82" x2="108" y2="113" stroke="#71717a" strokeWidth="7" strokeLinecap="round" />
              <g>
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="0,-14; 0,12; 0,-14"
                  dur="2s"
                  repeatCount="indefinite"
                />
                <line x1="68" y1="26" x2="132" y2="26" stroke="#e4e4e7" strokeWidth="3.5" strokeLinecap="round" />
                <line x1="72" y1="26" x2="87" y2="48" stroke="#d4d4d8" strokeWidth="5" strokeLinecap="round" />
                <line x1="128" y1="26" x2="113" y2="48" stroke="#d4d4d8" strokeWidth="5" strokeLinecap="round" />
              </g>
            </>
          )}

          {pattern === 'remo_horizontal' && (
            <>
              {/* Polea o soporte frontal */}
              <rect x="28" y="34" width="6" height="80" rx="2" fill="#3f3f46" />
              <circle cx="128" cy="44" r="8.5" fill="#a1a1aa" />
              <path d="M122 55 L136 57 L130 88 L114 86 Z" fill="#71717a" />
              {/* Espalda media en rojo */}
              <ellipse cx="127" cy="67" rx="7" ry="10" fill="#f43f5e" filter="url(#muscleGlow)" />
              <path d="M114 86 L82 90 L76 113" fill="none" stroke="#71717a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
              {/* Cable */}
              <line x1="34" y1="68" x2="104" y2="68" stroke="#71717a" strokeWidth="2" strokeDasharray="3 2" />
              <g>
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="-18,0; 10,0; -18,0"
                  dur="2s"
                  repeatCount="indefinite"
                />
                <line x1="124" y1="58" x2="104" y2="68" stroke="#d4d4d8" strokeWidth="5.5" strokeLinecap="round" />
                <rect x="98" y="62" width="8" height="12" rx="2" fill="#f43f5e" />
              </g>
            </>
          )}

          {pattern === 'apertura' && (
            <>
              <circle cx="100" cy="30" r="8.5" fill="#a1a1aa" />
              <path d="M88 42 L112 42 L108 78 L92 78 Z" fill="#71717a" />
              <ellipse cx="100" cy="54" rx="10" ry="7" fill="#f43f5e" filter="url(#muscleGlow)" />
              <line x1="95" y1="78" x2="92" y2="113" stroke="#71717a" strokeWidth="7" strokeLinecap="round" />
              <line x1="105" y1="78" x2="108" y2="113" stroke="#71717a" strokeWidth="7" strokeLinecap="round" />
              <line x1="88" y1="48" x2="64" y2="56" stroke="#d4d4d8" strokeWidth="5.5" strokeLinecap="round">
                <animate attributeName="x2" values="60;92;60" dur="2s" repeatCount="indefinite" />
              </line>
              <line x1="112" y1="48" x2="136" y2="56" stroke="#d4d4d8" strokeWidth="5.5" strokeLinecap="round">
                <animate attributeName="x2" values="140;108;140" dur="2s" repeatCount="indefinite" />
              </line>
            </>
          )}
        </g>
      )}

      {/* CURL BICEPS / EXTENSION TRICEPS */}
      {(pattern === 'curl' || pattern === 'extension_triceps') && (
        <g>
          <circle cx="94" cy="26" r="8.5" fill="#a1a1aa" />
          <path d="M85 37 L103 37 L101 76 L87 76 Z" fill="#71717a" />
          <line x1="90" y1="76" x2="88" y2="113" stroke="#71717a" strokeWidth="7" strokeLinecap="round" />
          <line x1="99" y1="76" x2="102" y2="113" stroke="#71717a" strokeWidth="7" strokeLinecap="round" />
          {/* Brazo superior */}
          <line x1="103" y1="42" x2="103" y2="66" stroke="#f43f5e" strokeWidth="7" strokeLinecap="round" filter="url(#muscleGlow)" />
          {/* Antebrazo */}
          <line x1="103" y1="66" x2="128" y2="48" stroke="#e4e4e7" strokeWidth="5.5" strokeLinecap="round">
            <animate
              attributeName="x2"
              values={pattern === 'curl' ? '114;122;114' : '128;106;128'}
              dur="1.9s"
              repeatCount="indefinite"
            />
            <animate
              attributeName="y2"
              values={pattern === 'curl' ? '88;42;88' : '44;92;44'}
              dur="1.9s"
              repeatCount="indefinite"
            />
          </line>
        </g>
      )}

      {/* PIERNAS: SENTADILLA / PRENSA / EXTENSION / FEMORAL / BISAGRA / GEMELOS */}
      {(pattern === 'sentadilla' ||
        pattern === 'extension_pierna' ||
        pattern === 'curl_femoral' ||
        pattern === 'bisagra_cadera' ||
        pattern === 'gemelos') && (
        <g>
          {pattern === 'extension_pierna' || pattern === 'curl_femoral' ? (
            <>
              {/* Máquina sentada/camilla */}
              <rect x="64" y="76" width="46" height="8" rx="3" fill="#3f3f46" />
              <rect x="64" y="42" width="8" height="42" rx="3" fill="#3f3f46" />
              <circle cx="78" cy="34" r="8" fill="#a1a1aa" />
              <path d="M73 44 L86 44 L88 74 L74 74 Z" fill="#71717a" />
              {/* Muslo en rojo */}
              <line x1="84" y1="74" x2="114" y2="74" stroke="#f43f5e" strokeWidth="8" strokeLinecap="round" filter="url(#muscleGlow)" />
              {/* Pierna inferior animada */}
              <line x1="114" y1="74" x2="118" y2="108" stroke="#e4e4e7" strokeWidth="6.5" strokeLinecap="round">
                <animate
                  attributeName="x2"
                  values={pattern === 'extension_pierna' ? '114;146;114' : '146;114;146'}
                  dur="2.1s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="y2"
                  values={pattern === 'extension_pierna' ? '106;74;106' : '74;106;74'}
                  dur="2.1s"
                  repeatCount="indefinite"
                />
              </line>
            </>
          ) : pattern === 'bisagra_cadera' ? (
            <>
              <line x1="94" y1="78" x2="90" y2="113" stroke="#71717a" strokeWidth="8" strokeLinecap="round" />
              <line x1="96" y1="78" x2="100" y2="113" stroke="#f43f5e" strokeWidth="8" strokeLinecap="round" filter="url(#muscleGlow)" />
              <g>
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  values="0 95 76; 52 95 76; 0 95 76"
                  dur="2.2s"
                  repeatCount="indefinite"
                />
                <line x1="95" y1="76" x2="95" y2="40" stroke="#71717a" strokeWidth="9" strokeLinecap="round" />
                <circle cx="95" cy="28" r="8" fill="#a1a1aa" />
                <line x1="95" y1="44" x2="106" y2="76" stroke="#d4d4d8" strokeWidth="5" strokeLinecap="round" />
                <circle cx="106" cy="80" r="5" fill="#f43f5e" />
              </g>
            </>
          ) : (
            <>
              {/* Sentadilla / Prensa / Gemelos */}
              <g>
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="0,0; 0,20; 0,0"
                  dur="2.2s"
                  repeatCount="indefinite"
                />
                <circle cx="96" cy="26" r="8.5" fill="#a1a1aa" />
                <path d="M88 37 L104 37 L102 70 L90 70 Z" fill="#71717a" />
                {equipment === 'barra' && (
                  <>
                    <line x1="68" y1="39" x2="124" y2="39" stroke="#e4e4e7" strokeWidth="3.5" strokeLinecap="round" />
                    <rect x="64" y="32" width="5" height="14" rx="1.5" fill="#f43f5e" />
                    <rect x="123" y="32" width="5" height="14" rx="1.5" fill="#f43f5e" />
                  </>
                )}
              </g>
              <line x1="96" y1="70" x2="114" y2="90" stroke="#f43f5e" strokeWidth="8.5" strokeLinecap="round" filter="url(#muscleGlow)">
                <animate attributeName="y1" values="70;90;70" dur="2.2s" repeatCount="indefinite" />
                <animate attributeName="x1" values="96;82;96" dur="2.2s" repeatCount="indefinite" />
              </line>
              <line x1="114" y1="90" x2="104" y2="113" stroke="#71717a" strokeWidth="7.5" strokeLinecap="round" />
            </>
          )}
        </g>
      )}

      {/* ABDOMEN / CORE */}
      {pattern === 'abdomen' && (
        <g>
          <path d="M52 104 L94 104 L116 86 L132 112" fill="none" stroke="#71717a" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="70" y="96" width="24" height="10" rx="5" fill="#f43f5e" filter="url(#muscleGlow)" />
          <g>
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 80 104; 30 80 104; 0 80 104"
              dur="2.1s"
              repeatCount="indefinite"
            />
            <line x1="80" y1="102" x2="48" y2="96" stroke="#71717a" strokeWidth="9" strokeLinecap="round" />
            <circle cx="38" cy="93" r="8" fill="#a1a1aa" />
          </g>
        </g>
      )}
    </svg>
  );

  if (compact) {
    return (
      <div className="w-14 h-12 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0 overflow-hidden">
        {svgContent}
      </div>
    );
  }

  return (
    <div className="w-full h-40 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center overflow-hidden relative">
      {svgContent}
      <span className="absolute bottom-1.5 right-2.5 text-[10px] text-zinc-500 font-medium">
        Ejecución y zona activa
      </span>
    </div>
  );
};
