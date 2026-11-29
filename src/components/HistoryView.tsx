import React, { useState } from 'react';
import { Calendar, Trash2, Trophy } from 'lucide-react';
import type { Exercise, WorkoutSession } from '../types/workout';
import { calculateSessionVolume } from '../db/database';
import { ProgressDashboard } from './ProgressDashboard';

interface HistoryViewProps {
  sessions: WorkoutSession[];
  exercisesMap: Record<string, Exercise>;
  weeklyGoal?: number;
  onDeleteSession: (session: WorkoutSession) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  sessions,
  exercisesMap,
  weeklyGoal,
  onDeleteSession,
}) => {
  const [historySubTab, setHistorySubTab] = useState<'sessions' | 'progress'>('sessions');

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
        <button
          type="button"
          onClick={() => setHistorySubTab('sessions')}
          className={`min-h-[40px] py-2 rounded-lg text-xs font-bold transition-colors ${
            historySubTab === 'sessions'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Sesiones ({sessions.length})
        </button>
        <button
          type="button"
          onClick={() => setHistorySubTab('progress')}
          className={`min-h-[40px] py-2 rounded-lg text-xs font-bold transition-colors ${
            historySubTab === 'progress'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Volumen y Progreso
        </button>
      </div>

      {historySubTab === 'progress' ? (
        <ProgressDashboard sessions={sessions} exercisesMap={exercisesMap} weeklyGoal={weeklyGoal} />
      ) : (
        <>
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
            Historial de Entrenamientos ({sessions.length})
          </h2>

          {sessions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-400">
              Aún no finalizaste ningún entrenamiento. Cuando completes uno, quedará guardado acá y se mostrará en la columna &quot;Anterior&quot; la próxima vez.
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((ss) => {
                const vol = calculateSessionVolume(ss, exercisesMap);
                const mins = ss.endedAt
                  ? Math.max(1, Math.round((ss.endedAt - ss.startedAt) / 60000))
                  : 0;
                const prs = ss.exercises.reduce(
                  (acc, ex) => acc + ex.sets.filter((s) => s.isPR).length,
                  0
                );

                return (
                  <div
                    key={ss.id}
                    className="rounded-2xl bg-zinc-900/60 border border-zinc-800/80 p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-zinc-100">{ss.name}</h3>
                        <p className="text-xs text-zinc-400 flex items-center gap-1.5 mt-0.5">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(ss.startedAt).toLocaleDateString('es-AR', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                          })}{' '}
                          · {mins} min
                        </p>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="text-right">
                          <div className="text-xs font-bold text-zinc-200 tabular-nums">
                            {vol.toLocaleString('es-AR')} kg
                          </div>
                          {prs > 0 && (
                            <div className="text-[11px] text-amber-400 flex items-center justify-end gap-1">
                              <Trophy className="w-3 h-3" />
                              {prs} PR
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteSession(ss)}
                          aria-label={`Eliminar entrenamiento ${ss.name}`}
                          className="min-w-[44px] min-h-[44px] rounded-xl text-zinc-400 hover:text-red-400 hover:bg-zinc-800 flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1 pt-1 border-t border-zinc-800/70">
                      {ss.exercises.map((ex) => {
                        const doneSets = ex.sets.filter((s) => s.completed);
                        if (doneSets.length === 0) return null;
                        const exMeta = exercisesMap[ex.exerciseId];
                        const tType = exMeta?.trackingType ?? 'weight_reps';

                        let bestLabel: string;
                        if (tType === 'duration_distance') {
                          const bestSet = doneSets.reduce((best, cur) =>
                            (cur.distanceKm ?? 0) > (best.distanceKm ?? 0) ||
                            ((cur.distanceKm ?? 0) === (best.distanceKm ?? 0) &&
                              (cur.durationSec ?? 0) > (best.durationSec ?? 0))
                              ? cur
                              : best
                          );
                          const mins =
                            bestSet.durationSec != null
                              ? Math.round((bestSet.durationSec / 60) * 10) / 10
                              : 0;
                          bestLabel = `Mejor: ${mins} min · ${bestSet.distanceKm ?? 0} km`;
                        } else if (tType === 'time') {
                          const bestSet = doneSets.reduce((best, cur) =>
                            (cur.durationSec ?? 0) > (best.durationSec ?? 0) ? cur : best
                          );
                          const ballast =
                            bestSet.weight && bestSet.weight > 0 ? ` (+${bestSet.weight} kg)` : '';
                          bestLabel = `Mejor: ${bestSet.durationSec ?? 0} s${ballast}`;
                        } else {
                          const bestSet = doneSets.reduce((best, cur) =>
                            (cur.weight ?? 0) > (best.weight ?? 0) ? cur : best
                          );
                          bestLabel = `Mejor: ${bestSet.weight ?? 0} kg × ${bestSet.reps ?? 0}`;
                        }

                        return (
                          <div
                            key={ex.id}
                            className="flex items-center justify-between text-xs text-zinc-300"
                          >
                            <span className="truncate pr-2">
                              {doneSets.length}× {exMeta?.name ?? 'Ejercicio'}
                            </span>
                            <span className="text-zinc-400 tabular-nums shrink-0">
                              {bestLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
};
