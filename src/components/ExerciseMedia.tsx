import React, { useEffect, useState } from 'react';
import type { Exercise } from '../types/workout';
import { ExerciseAnimationSVG } from './ExerciseAnimationSVG';

const BASE_MEDIA_URL = '/exercises';

interface ExerciseMediaProps {
  exercise: Exercise;
  compact?: boolean;
}

/**
 * Muestra la foto local del ejercicio (0 consumo de datos móviles).
 * En listas muestra la miniatura; en la ficha completa alterna con fundido
 * suave entre posición inicial y ejecución en bucle.
 */
export const ExerciseMedia: React.FC<ExerciseMediaProps> = ({ exercise, compact = false }) => {
  const [frame, setFrame] = useState<0 | 1>(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    setFrame(0);
  }, [exercise.id]);

  useEffect(() => {
    if (compact || !exercise.mediaFolder || failed) return;
    const id = window.setInterval(() => {
      setFrame((prev) => (prev === 0 ? 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [compact, exercise.mediaFolder, failed]);

  if (!exercise.mediaFolder || failed) {
    return (
      <ExerciseAnimationSVG
        pattern={exercise.pattern}
        equipment={exercise.equipment}
        compact={compact}
      />
    );
  }

  const img0 = `${BASE_MEDIA_URL}/${exercise.mediaFolder}/0.jpg`;
  const img1 = `${BASE_MEDIA_URL}/${exercise.mediaFolder}/1.jpg`;

  if (compact) {
    return (
      <div className="w-16 h-16 rounded-xl bg-white border border-zinc-800 overflow-hidden shrink-0 flex items-center justify-center">
        <img
          src={img0}
          alt={exercise.name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="w-full h-56 rounded-2xl bg-zinc-100 border border-zinc-800 overflow-hidden relative flex items-center justify-center">
      <img
        src={img0}
        alt={`${exercise.name} - inicio`}
        onError={() => setFailed(true)}
        className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-500 ${
          frame === 0 ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <img
        src={img1}
        alt={`${exercise.name} - ejecución`}
        onError={() => setFailed(true)}
        className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-500 ${
          frame === 1 ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div className="absolute bottom-2 right-2.5 px-2.5 py-0.5 rounded-full bg-zinc-950/80 text-[11px] font-semibold text-zinc-100 backdrop-blur-sm z-10">
        {frame === 0 ? 'Inicio (1/2)' : 'Ejecución (2/2)'}
      </div>
    </div>
  );
};
