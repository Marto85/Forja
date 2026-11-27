import React, { useEffect, useState } from 'react';
import type { Exercise } from '../types/workout';
import { ExerciseAnimationSVG } from './ExerciseAnimationSVG';

const BASE_MEDIA_URL = '/exercises';

// Carpetas que cuentan con render 3D propio generado en Blender (thumb.png + anim.mp4)
const READY_3D_FOLDERS = new Set<string>();

interface ExerciseMediaProps {
  exercise: Exercise;
  compact?: boolean;
}

/**
 * Muestra la imagen o video 3D local del ejercicio (0 consumo de datos móviles).
 * Prioriza los renders 3D propios de Blender (thumb.png en listas, anim.mp4 en bucle al abrir).
 */
export const ExerciseMedia: React.FC<ExerciseMediaProps> = ({ exercise, compact = false }) => {
  const [frame, setFrame] = useState<0 | 1>(0);
  const [failed, setFailed] = useState(false);

  const has3D = Boolean(exercise.mediaFolder && READY_3D_FOLDERS.has(exercise.mediaFolder));

  useEffect(() => {
    setFailed(false);
    setFrame(0);
  }, [exercise.id]);

  useEffect(() => {
    if (compact || has3D || !exercise.mediaFolder || failed) return;
    const id = window.setInterval(() => {
      setFrame((prev) => (prev === 0 ? 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [compact, has3D, exercise.mediaFolder, failed]);

  if (!exercise.mediaFolder || failed) {
    return (
      <ExerciseAnimationSVG
        pattern={exercise.pattern}
        equipment={exercise.equipment}
        compact={compact}
      />
    );
  }

  if (has3D) {
    const thumbUrl = `${BASE_MEDIA_URL}/${exercise.mediaFolder}/thumb.png`;
    const videoUrl = `${BASE_MEDIA_URL}/${exercise.mediaFolder}/anim.mp4`;

    if (compact) {
      return (
        <div className="w-16 h-16 rounded-xl bg-white border border-zinc-800 overflow-hidden shrink-0 flex items-center justify-center">
          <img
            src={thumbUrl}
            alt={exercise.name}
            loading="lazy"
            onError={() => setFailed(true)}
            className="w-full h-full object-contain"
          />
        </div>
      );
    }

    return (
      <div className="w-full h-56 rounded-2xl bg-white border border-zinc-800 overflow-hidden relative flex items-center justify-center">
        <video
          src={videoUrl}
          poster={thumbUrl}
          autoPlay
          loop
          muted
          playsInline
          onError={() => setFailed(true)}
          className="w-full h-full object-contain"
        />
      </div>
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
