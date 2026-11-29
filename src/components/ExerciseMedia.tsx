import React, { useEffect, useState } from 'react';
import { Pause, Play, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Exercise } from '../types/workout';
import { ExerciseAnimationSVG } from './ExerciseAnimationSVG';

const BASE_MEDIA_URL = '/exercises';

interface ExerciseMediaProps {
  exercise: Exercise;
  compact?: boolean;
}

/**
 * Muestra la foto WebP optimizada del ejercicio (0 consumo de datos móviles).
 * La imagen 0 queda siempre opaca y solo la imagen 1 hace fundido encima
 * para evitar doble exposición al alternar.
 */
export const ExerciseMedia: React.FC<ExerciseMediaProps> = ({ exercise, compact = false }) => {
  const [prevId, setPrevId] = useState(exercise.id);
  const [frame, setFrame] = useState<0 | 1>(0);
  const [paused, setPaused] = useState(false);
  const [secondReady, setSecondReady] = useState(false);
  const [failed, setFailed] = useState(false);

  if (prevId !== exercise.id) {
    setPrevId(exercise.id);
    setFrame(0);
    setPaused(false);
    setSecondReady(false);
    setFailed(false);
  }

  useEffect(() => {
    if (compact || !exercise.mediaFolder || failed || paused || !secondReady) return;
    const id = window.setInterval(() => {
      setFrame((prev) => (prev === 0 ? 1 : 0));
    }, 1050);
    return () => window.clearInterval(id);
  }, [compact, exercise.mediaFolder, failed, paused, secondReady]);

  if (!exercise.mediaFolder || failed) {
    return (
      <ExerciseAnimationSVG
        pattern={exercise.pattern}
        equipment={exercise.equipment}
        compact={compact}
      />
    );
  }

  const thumbUrl = `${BASE_MEDIA_URL}/${exercise.mediaFolder}/thumb.webp`;
  const img0 = `${BASE_MEDIA_URL}/${exercise.mediaFolder}/0.webp`;
  const img1 = `${BASE_MEDIA_URL}/${exercise.mediaFolder}/1.webp`;

  if (compact) {
    return (
      <div className="w-14 h-14 rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden shrink-0 flex items-center justify-center">
        <img
          src={thumbUrl}
          alt={exercise.name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain p-0.5"
        />
      </div>
    );
  }

  const stepManual = (e: React.MouseEvent, target: 0 | 1) => {
    e.stopPropagation();
    setPaused(true);
    setFrame(target);
  };

  return (
    <div
      onClick={() => setPaused((p) => !p)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          setPaused((p) => !p);
        }
      }}
      aria-label={paused ? 'Reanudar demostración' : 'Pausar demostración'}
      className="w-full aspect-[4/3] max-h-64 rounded-2xl bg-zinc-900 border border-zinc-800 overflow-hidden relative flex items-center justify-center cursor-pointer select-none"
    >
      <img
        src={img0}
        alt={`${exercise.name} - inicio`}
        onError={() => setFailed(true)}
        className="absolute inset-0 w-full h-full object-contain p-2"
      />
      <img
        src={img1}
        alt={`${exercise.name} - ejecución`}
        onLoad={() => setSecondReady(true)}
        onError={() => setFailed(true)}
        className={`absolute inset-0 w-full h-full object-contain p-2 transition-opacity duration-300 ${
          frame === 1 ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <div className="absolute bottom-2 inset-x-2.5 flex items-center justify-between z-10 pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={(e) => stepManual(e, 0)}
            aria-label="Ver posición inicial"
            className={`min-w-[44px] min-h-[44px] p-2 rounded-full backdrop-blur-sm transition-colors flex items-center justify-center ${
              frame === 0
                ? 'bg-blue-600 text-white'
                : 'bg-zinc-950/75 text-zinc-200 hover:bg-zinc-900'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => stepManual(e, 1)}
            aria-label="Ver posición de ejecución"
            className={`min-w-[44px] min-h-[44px] p-2 rounded-full backdrop-blur-sm transition-colors flex items-center justify-center ${
              frame === 1
                ? 'bg-blue-600 text-white'
                : 'bg-zinc-950/75 text-zinc-200 hover:bg-zinc-900'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="px-2.5 py-1 rounded-full bg-zinc-950/85 text-[11px] font-semibold text-zinc-100 backdrop-blur-sm flex items-center gap-1.5">
          {paused ? <Play className="w-3 h-3 text-blue-400" /> : <Pause className="w-3 h-3" />}
          <span>{frame === 0 ? 'Inicio (1/2)' : 'Ejecución (2/2)'}</span>
        </div>
      </div>
    </div>
  );
};
