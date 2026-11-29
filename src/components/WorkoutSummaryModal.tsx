import React, { useEffect } from 'react';
import { Trophy, Clock, Dumbbell, CheckCircle2 } from 'lucide-react';
import type { Exercise, WorkoutSession } from '../types/workout';
import { calculateSessionVolume } from '../db/database';

interface WorkoutSummaryModalProps {
  session: WorkoutSession;
  exercisesMap?: Record<string, Exercise>;
  onClose: () => void;
}

export const WorkoutSummaryModal: React.FC<WorkoutSummaryModalProps> = ({
  session,
  exercisesMap,
  onClose,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const durationMin = session.endedAt
    ? Math.max(1, Math.round((session.endedAt - session.startedAt) / 60000))
    : 1;
  const totalVolume = calculateSessionVolume(session, exercisesMap);
  const completedSets = session.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
    0
  );
  const prsCount = session.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.isPR).length,
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="summary-modal-title"
        className="w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-2xl p-5 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h2 id="summary-modal-title" className="text-lg font-extrabold text-white">
            ¡Entrenamiento Completado!
          </h2>
          <p className="text-xs text-zinc-400">{session.name}</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3">
            <div className="text-[11px] text-zinc-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-blue-400" />
              Duración
            </div>
            <div className="text-lg font-bold text-zinc-100 mt-0.5 tabular-nums">
              {durationMin} min
            </div>
          </div>
          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3">
            <div className="text-[11px] text-zinc-400 flex items-center gap-1">
              <Dumbbell className="w-3.5 h-3.5 text-blue-400" />
              Volumen Total
            </div>
            <div className="text-lg font-bold text-zinc-100 mt-0.5 tabular-nums">
              {totalVolume.toLocaleString('es-AR')} kg
            </div>
          </div>
          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3">
            <div className="text-[11px] text-zinc-400">Series Completadas</div>
            <div className="text-lg font-bold text-zinc-100 mt-0.5 tabular-nums">
              {completedSets}
            </div>
          </div>
          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3">
            <div className="text-[11px] text-zinc-400 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              Récords (PRs)
            </div>
            <div className="text-lg font-bold text-amber-400 mt-0.5 tabular-nums">
              {prsCount}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm"
        >
          Ver en Historial
        </button>
      </div>
    </div>
  );
};

