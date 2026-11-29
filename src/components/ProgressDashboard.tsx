import React, { useMemo, useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import { TrendingUp, BarChart3 } from 'lucide-react';
import type { Exercise, WorkoutSession } from '../types/workout';
import {
  getExerciseProgressPoints,
  getWeeklyConsistencyGrid,
  getWeeklyMuscleVolume,
} from '../utils/fitnessMetrics';

interface ProgressDashboardProps {
  sessions: WorkoutSession[];
  exercisesMap: Record<string, Exercise>;
  weeklyGoal?: number;
}

export const ProgressDashboard: React.FC<ProgressDashboardProps> = ({
  sessions,
  exercisesMap,
  weeklyGoal = 3,
}) => {
  const consistency = useMemo(
    () => getWeeklyConsistencyGrid(sessions, weeklyGoal),
    [sessions, weeklyGoal]
  );
  const weeklyVolume = useMemo(
    () => getWeeklyMuscleVolume(sessions, exercisesMap),
    [sessions, exercisesMap]
  );

  // Ejercicios que aparecen en al menos una sesión completada
  const trainedExercises = useMemo(() => {
    const ids = new Set<string>();
    for (const s of sessions) {
      if (!s.endedAt) continue;
      for (const e of s.exercises) {
        if (e.sets.some((st) => st.completed && st.type !== 'warmup')) {
          ids.add(e.exerciseId);
        }
      }
    }
    return Array.from(ids)
      .map((id) => exercisesMap[id])
      .filter((e): e is Exercise => Boolean(e))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [sessions, exercisesMap]);

  const [selectedExId, setSelectedExId] = useState<string>(trainedExercises[0]?.id ?? '');
  const activeExId = trainedExercises.some((e) => e.id === selectedExId)
    ? selectedExId
    : trainedExercises[0]?.id ?? '';

  const points = useMemo(
    () => (activeExId ? getExerciseProgressPoints(sessions, activeExId) : []),
    [sessions, activeExId]
  );

  const max1RM = points.reduce((m, p) => Math.max(m, p.est1RM), 0);
  const maxWeight = points.reduce((m, p) => Math.max(m, p.maxWeight), 0);

  return (
    <div className="space-y-4">
      {/* Volumen Semanal por Zona Muscular */}
      <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/80 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-400" />
            Volumen Semanal (últimos 7 días)
          </h3>
          <span className="text-[11px] text-zinc-400">Meta hipertrofia: 10–20</span>
        </div>

        <div className="space-y-2.5">
          {weeklyVolume.map((item) => {
            const pct = Math.min(100, Math.round((item.sets / 20) * 100));
            const inOptimal = item.sets >= 10 && item.sets <= 20;
            return (
              <div key={item.zone} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-200">{item.label}</span>
                  <span
                    className={`font-bold tabular-nums ${
                      inOptimal
                        ? 'text-emerald-400'
                        : item.sets > 0
                        ? 'text-blue-400'
                        : 'text-zinc-500'
                    }`}
                  >
                    {item.sets} {item.sets === 1 ? 'serie' : 'series'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      inOptimal ? 'bg-emerald-500' : 'bg-blue-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Constancia semanal (12 semanas) */}
      <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/80 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-emerald-400" />
            Constancia (12 semanas)
          </h3>
          <span className="text-[11px] text-zinc-400">
            Racha: <strong className="text-emerald-400">{consistency.streakWeeks}</strong>{' '}
            {consistency.streakWeeks === 1 ? 'semana' : 'semanas'} · Meta {weeklyGoal}/sem
          </span>
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {consistency.weeks.map((wk) => (
            <div
              key={wk.weekStartMs}
              title={`Semana ${wk.label}: ${wk.sessionsCount} sesiones`}
              className={`rounded-lg p-2 text-center border ${
                wk.goalMet
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : wk.sessionsCount > 0
                  ? 'bg-blue-500/15 border-blue-500/30 text-blue-300'
                  : 'bg-zinc-950/60 border-zinc-800 text-zinc-500'
              }`}
            >
              <div className="text-xs font-bold tabular-nums">{wk.sessionsCount}</div>
              <div className="text-[9px] mt-0.5">{wk.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Evolución por Ejercicio */}
      <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/80 p-4 space-y-3">
        <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-blue-400" />
          Evolución de Fuerza (1RM Estimado)
        </h3>

        {trainedExercises.length === 0 ? (
          <p className="text-xs text-zinc-500 py-4 text-center">
            Completá al menos un entrenamiento para ver tu curva de progresión.
          </p>
        ) : (
          <>
            <select
              value={activeExId}
              onChange={(e) => setSelectedExId(e.target.value)}
              aria-label="Seleccionar ejercicio para ver progreso"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-100"
            >
              {trainedExercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>

            {points.length > 0 && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-zinc-950 border border-zinc-800/80 p-2.5">
                    <div className="text-[11px] text-zinc-400">Mejor Peso</div>
                    <div className="text-base font-bold text-zinc-100 tabular-nums">
                      {maxWeight} kg
                    </div>
                  </div>
                  <div className="rounded-xl bg-zinc-950 border border-zinc-800/80 p-2.5">
                    <div className="text-[11px] text-zinc-400">1RM Estimado Máx</div>
                    <div className="text-base font-bold text-blue-400 tabular-nums">
                      {max1RM} kg
                    </div>
                  </div>
                </div>

                {/* Gráfico de barras/línea SVG liviano */}
                <div className="pt-2">
                  <div className="flex items-end gap-2 h-28 px-1">
                    {points.slice(-10).map((pt, idx) => {
                      const heightPct = max1RM > 0 ? Math.max(15, Math.round((pt.est1RM / max1RM) * 100)) : 20;
                      const labelDate = new Date(pt.date).toLocaleDateString('es-AR', {
                        day: '2-digit',
                        month: '2-digit',
                      });
                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                          <span className="text-[10px] font-semibold text-zinc-300 tabular-nums">
                            {pt.maxWeight}
                          </span>
                          <div
                            className="w-full max-w-[28px] rounded-t-md bg-gradient-to-t from-blue-600 to-blue-400"
                            style={{ height: `${heightPct}%` }}
                            title={`${pt.maxWeight} kg (1RM est: ${pt.est1RM} kg)`}
                          />
                          <span className="text-[9px] text-zinc-500">{labelDate}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};
