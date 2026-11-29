import React, { useEffect } from 'react';
import { Trophy, Clock, Dumbbell, CheckCircle2 } from 'lucide-react';
import type { Exercise, WorkoutSession } from '../types/workout';
import { calculateSessionVolume, DEFAULT_EXERCISES_MAP } from '../db/database';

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

        {/* Desglose por ejercicio */}
        {session.exercises.some((ex) => ex.sets.some((s) => s.completed)) && (
          <div className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-3 space-y-2 max-h-44 overflow-y-auto">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Desglose por ejercicio
            </div>
            <div className="space-y-1.5">
              {session.exercises.map((ex) => {
                const doneSets = ex.sets.filter((s) => s.completed);
                if (doneSets.length === 0) return null;
                const meta =
                  (exercisesMap && exercisesMap[ex.exerciseId]) ??
                  DEFAULT_EXERCISES_MAP[ex.exerciseId];
                const tType = meta?.trackingType ?? 'weight_reps';
                const hasPR = doneSets.some((s) => s.isPR);

                let detailLabel: string;
                if (tType === 'duration_distance') {
                  const totalMin = Math.round(
                    (doneSets.reduce((sum, s) => sum + (s.durationSec ?? 0), 0) / 60) * 10
                  ) / 10;
                  const totalKm = Math.round(
                    doneSets.reduce((sum, s) => sum + (s.distanceKm ?? 0), 0) * 100
                  ) / 100;
                  detailLabel = `${totalMin} min · ${totalKm} km`;
                } else if (tType === 'time') {
                  const bestSec = Math.max(...doneSets.map((s) => s.durationSec ?? 0));
                  detailLabel = `Mejor: ${bestSec} s`;
                } else {
                  const bestSet = doneSets.reduce((best, cur) =>
                    (cur.weight ?? 0) > (best.weight ?? 0) ? cur : best
                  );
                  detailLabel = `${bestSet.weight ?? 0} kg × ${bestSet.reps ?? 0}`;
                }

                return (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between gap-2 text-xs text-zinc-200"
                  >
                    <span className="truncate flex items-center gap-1.5">
                      <span className="text-zinc-400 tabular-nums">{doneSets.length}×</span>
                      <span className="truncate">{meta?.name ?? 'Ejercicio'}</span>
                      {hasPR && <Trophy className="w-3 h-3 text-amber-400 shrink-0" />}
                    </span>
                    <span className="text-zinc-400 tabular-nums shrink-0">{detailLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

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

