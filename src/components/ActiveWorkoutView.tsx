import React, { useEffect, useState } from 'react';
import {
  Check,
  Plus,
  Trash2,
  Trophy,
  Info,
  Clock,
  StickyNote,
  X,
  Disc,
  Timer,
} from 'lucide-react';
import type {
  AppSettings,
  Exercise,
  LoggedExercise,
  LoggedSet,
  PreviousSetData,
  SetType,
  WorkoutSession,
} from '../types/workout';
import { getBestWeightForExercise, getPreviousSetsForExercise } from '../db/database';
import { getProgressionSuggestion } from '../utils/fitnessMetrics';
import { unlockAudioContext } from '../utils/audio';
import { RestTimerBar } from './RestTimerBar';
import { PlateCalculatorModal } from './PlateCalculatorModal';
import { ExerciseMedia } from './ExerciseMedia';

const REST_END_STORAGE_KEY = 'forja_rest_end_v1';

interface ActiveWorkoutViewProps {
  session: WorkoutSession;
  exercisesMap: Record<string, Exercise>;
  settings: AppSettings;
  routineTargetReps?: Record<string, string>;
  onToggleSound: () => void;
  onUpdateSession: (updated: WorkoutSession) => void;
  onFinishSession: (finalSession: WorkoutSession) => Promise<void>;
  onCancelSession: () => void;
  onOpenExercisePicker: () => void;
  onInspectExercise: (exercise: Exercise) => void;
}

const SET_TYPE_CYCLE: SetType[] = ['normal', 'warmup', 'dropset', 'failure'];
const SET_TYPE_BADGE: Record<SetType, { label: string; style: string }> = {
  normal: { label: '', style: 'bg-zinc-800 text-zinc-200' },
  warmup: { label: 'C', style: 'bg-amber-500/20 text-amber-400 border border-amber-500/40' },
  dropset: { label: 'D', style: 'bg-purple-500/20 text-purple-400 border border-purple-500/40' },
  failure: { label: 'F', style: 'bg-red-500/20 text-red-400 border border-red-500/40' },
};

export const ActiveWorkoutView: React.FC<ActiveWorkoutViewProps> = ({
  session,
  exercisesMap,
  settings,
  routineTargetReps,
  onToggleSound,
  onUpdateSession,
  onFinishSession,
  onCancelSession,
  onOpenExercisePicker,
  onInspectExercise,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(() =>
    Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000))
  );
  const [restEndTime, setRestEndTime] = useState<number | null>(() => {
    try {
      const raw = localStorage.getItem(REST_END_STORAGE_KEY);
      if (!raw) return null;
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed > Date.now() ? parsed : null;
    } catch {
      return null;
    }
  });
  const [previousMap, setPreviousMap] = useState<Record<string, PreviousSetData[]>>({});
  const [bestWeightMap, setBestWeightMap] = useState<Record<string, number>>({});
  const [plateCalcWeight, setPlateCalcWeight] = useState<number | null>(null);
  const [dismissedSuggestions, setDismissedSuggestions] = useState<Record<string, boolean>>({});

  const REST_PRESETS = [60, 90, 120, 150, 180];

  useEffect(() => {
    try {
      if (restEndTime && restEndTime > Date.now()) {
        localStorage.setItem(REST_END_STORAGE_KEY, String(restEndTime));
      } else {
        localStorage.removeItem(REST_END_STORAGE_KEY);
      }
    } catch {
      // Ignorar errores de storage
    }
  }, [restEndTime]);

  // Reloj de duración del entrenamiento
  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [session.startedAt]);

  // Wake Lock para que el iPhone no apague la pantalla entre series
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null;
    const requestLock = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Ignorar si no está disponible
      }
    };
    requestLock();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') requestLock();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      wakeLock?.release().catch(() => {});
    };
  }, []);

  const exerciseIdsKey = session.exercises.map((e) => e.exerciseId).join(',');

  // Cargar historial ("Anterior" + mejor peso para PRs)
  useEffect(() => {
    let active = true;
    const ids = exerciseIdsKey ? exerciseIdsKey.split(',') : [];
    const loadHistory = async () => {
      const nextPrev: Record<string, PreviousSetData[]> = {};
      const nextBest: Record<string, number> = {};
      await Promise.all(
        ids.map(async (exerciseId) => {
          const [prev, best] = await Promise.all([
            getPreviousSetsForExercise(exerciseId),
            getBestWeightForExercise(exerciseId, session.id),
          ]);
          nextPrev[exerciseId] = prev;
          nextBest[exerciseId] = best;
        })
      );
      if (active) {
        setPreviousMap(nextPrev);
        setBestWeightMap(nextBest);
      }
    };
    loadHistory();
    return () => {
      active = false;
    };
  }, [exerciseIdsKey, session.id]);

  const formatElapsed = (totalSec: number) => {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const updateExercise = (exIndex: number, updater: (ex: LoggedExercise) => LoggedExercise) => {
    const nextExercises = session.exercises.map((ex, i) => (i === exIndex ? updater(ex) : ex));
    onUpdateSession({ ...session, exercises: nextExercises });
  };

  const handleSetChange = (
    exIndex: number,
    setIndex: number,
    patch: Partial<LoggedSet>,
    autoStartRest = false
  ) => {
    const exItem = session.exercises[exIndex];
    const prevBest = bestWeightMap[exItem.exerciseId] ?? 0;
    const tType = exercisesMap[exItem.exerciseId]?.trackingType ?? 'weight_reps';

    updateExercise(exIndex, (ex) => ({
      ...ex,
      sets: ex.sets.map((s, idx) => {
        if (idx !== setIndex) return s;
        const merged = { ...s, ...patch };
        const isPR =
          tType === 'weight_reps' &&
          merged.completed &&
          merged.weight !== null &&
          merged.weight > 0 &&
          prevBest > 0 &&
          merged.weight > prevBest;
        return { ...merged, isPR };
      }),
    }));

    if (autoStartRest) {
      unlockAudioContext();
      const secs = exItem.restSeconds || settings.defaultRestSeconds || 90;
      setRestEndTime(() => Date.now() + secs * 1000);
    }
  };

  const handleCycleSetType = (exIndex: number, setIndex: number) => {
    const currentType = session.exercises[exIndex].sets[setIndex].type;
    const nextType = SET_TYPE_CYCLE[(SET_TYPE_CYCLE.indexOf(currentType) + 1) % SET_TYPE_CYCLE.length];
    handleSetChange(exIndex, setIndex, { type: nextType });
  };

  const handleAddSet = (exIndex: number) => {
    updateExercise(exIndex, (ex) => {
      const last = ex.sets[ex.sets.length - 1];
      const nextNum = ex.sets.length + 1;
      return {
        ...ex,
        sets: [
          ...ex.sets,
          {
            id: `set-${Date.now()}-${nextNum}`,
            setNumber: nextNum,
            type: 'normal',
            weight: last?.weight ?? null,
            reps: last?.reps ?? null,
            durationSec: last?.durationSec ?? null,
            distanceKm: last?.distanceKm ?? null,
            completed: false,
          },
        ],
      };
    });
  };

  const handleRemoveSet = (exIndex: number, setIndex: number) => {
    updateExercise(exIndex, (ex) => {
      const filtered = ex.sets
        .filter((_, idx) => idx !== setIndex)
        .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
      return { ...ex, sets: filtered };
    });
  };

  const handleAddWarmupSets = (exIndex: number) => {
    const exItem = session.exercises[exIndex];
    const prevSets = previousMap[exItem.exerciseId] ?? [];
    const workingWeight =
      exItem.sets.find((s) => s.type !== 'warmup' && s.weight && s.weight > 0)?.weight ??
      prevSets.find((s) => s.type !== 'warmup' && s.weight && s.weight > 0)?.weight ??
      40;
    const round25 = (val: number) => Math.max(2.5, Math.round(val / 2.5) * 2.5);
    const now = Date.now();
    const warmups: LoggedSet[] = [
      {
        id: `set-wu1-${now}`,
        setNumber: 1,
        type: 'warmup',
        weight: round25(workingWeight * 0.5),
        reps: 8,
        completed: false,
      },
      {
        id: `set-wu2-${now + 1}`,
        setNumber: 2,
        type: 'warmup',
        weight: round25(workingWeight * 0.75),
        reps: 5,
        completed: false,
      },
    ];
    updateExercise(exIndex, (ex) => {
      const merged = [...warmups, ...ex.sets].map((s, idx) => ({
        ...s,
        setNumber: idx + 1,
      }));
      return { ...ex, sets: merged };
    });
  };

  const handleRemoveExercise = (exIndex: number) => {
    onUpdateSession({
      ...session,
      exercises: session.exercises.filter((_, idx) => idx !== exIndex),
    });
  };

  const completedSetsCount = session.exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
    0
  );

  return (
    <div className="pb-28 space-y-4">
      {/* Barra superior fija con controles >= 44px */}
      <div className="sticky top-0 z-20 bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800 -mx-4 px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <input
            id="active-session-name"
            name="sessionName"
            type="text"
            value={session.name}
            onChange={(e) => onUpdateSession({ ...session, name: e.target.value })}
            aria-label="Nombre del entrenamiento"
            className="min-h-[44px] bg-transparent text-base font-bold text-zinc-100 focus:outline-none truncate w-full"
          />
          <div className="flex items-center gap-3 text-xs text-zinc-400">
            <span className="flex items-center gap-1 tabular-nums text-blue-400 font-medium">
              <Clock className="w-3.5 h-3.5" />
              {formatElapsed(elapsedSeconds)}
            </span>
            <span>
              {completedSetsCount} {completedSetsCount === 1 ? 'serie completada' : 'series completadas'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancelSession}
            aria-label="Cancelar entrenamiento"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-zinc-900 text-zinc-400 hover:text-red-400 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setRestEndTime(null);
              onFinishSession({ ...session, endedAt: Date.now() });
            }}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold tracking-wide"
          >
            Finalizar
          </button>
        </div>
      </div>

      {/* Lista de ejercicios en curso */}
      {session.exercises.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center space-y-3">
          <p className="text-sm text-zinc-400">
            Entrenamiento libre listo. Agregá tu primer ejercicio para empezar a registrar peso y series.
          </p>
          <button
            type="button"
            onClick={onOpenExercisePicker}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Agregar Ejercicio
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {session.exercises.map((exItem, exIdx) => {
            const meta = exercisesMap[exItem.exerciseId];
            const prevSets = previousMap[exItem.exerciseId] ?? [];

            return (
              <div
                key={exItem.id}
                className="rounded-2xl bg-zinc-900/50 border border-zinc-800/80 p-3.5 space-y-3"
              >
                {/* Header con miniatura visual y título completo en 2 líneas sin recorte */}
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => meta && onInspectExercise(meta)}
                      className="text-left group flex items-center gap-3 flex-1 min-w-0"
                    >
                      {meta && <ExerciseMedia exercise={meta} compact />}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-1.5">
                          <h3 className="text-sm font-bold text-blue-400 group-hover:text-blue-300 leading-snug line-clamp-2">
                            {meta?.name ?? 'Ejercicio'}
                          </h3>
                          <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                        </div>
                        {meta?.pinnedNote && (
                          <p className="text-xs text-amber-300/90 mt-1 flex items-center gap-1">
                            <StickyNote className="w-3 h-3 shrink-0" />
                            {meta.pinnedNote}
                          </p>
                        )}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveExercise(exIdx)}
                      aria-label="Quitar ejercicio"
                      className="min-w-[44px] min-h-[44px] text-zinc-400 hover:text-red-400 rounded-xl flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const cur = exItem.restSeconds || settings.defaultRestSeconds || 90;
                        const next = REST_PRESETS[(REST_PRESETS.indexOf(cur) + 1) % REST_PRESETS.length];
                        updateExercise(exIdx, (ex) => ({ ...ex, restSeconds: next }));
                      }}
                      title="Cambiar tiempo de descanso automático"
                      className="min-h-[44px] px-3 rounded-xl bg-zinc-800/80 text-xs font-semibold text-zinc-300 hover:text-blue-400 flex items-center gap-1.5 tabular-nums"
                    >
                      <Timer className="w-3.5 h-3.5" />
                      Descanso: {exItem.restSeconds || settings.defaultRestSeconds || 90}s
                    </button>
                    {(!meta?.trackingType || meta.trackingType === 'weight_reps') && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const firstWeight = exItem.sets.find((s) => s.weight && s.weight > 0)?.weight ?? 60;
                            setPlateCalcWeight(firstWeight);
                          }}
                          aria-label="Abrir calculadora de discos"
                          title="Calculadora de discos"
                          className="min-h-[44px] px-3 text-xs font-semibold text-zinc-300 hover:text-blue-400 bg-zinc-800/80 rounded-xl flex items-center gap-1.5"
                        >
                          <Disc className="w-4 h-4" />
                          Discos
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddWarmupSets(exIdx)}
                          aria-label="Agregar series de calentamiento"
                          title="Generar 2 series de calentamiento progresivo"
                          className="min-h-[44px] px-3 text-xs font-semibold text-amber-300 hover:text-amber-200 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center gap-1"
                        >
                          + Calent.
                        </button>
                      </>
                    )}
                  </div>
                  {(() => {
                    if (dismissedSuggestions[exItem.id]) return null;
                    const suggestion = getProgressionSuggestion(
                      meta,
                      prevSets,
                      routineTargetReps?.[exItem.exerciseId]
                    );
                    if (!suggestion) return null;
                    return (
                      <div className="flex items-center justify-between gap-2 rounded-lg bg-blue-500/10 border border-blue-500/20 px-2.5 py-1.5 text-[11px] text-blue-300">
                        <span>Sugerencia: {suggestion}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDismissedSuggestions((prev) => ({ ...prev, [exItem.id]: true }))
                          }
                          aria-label="Descartar sugerencia"
                          className="min-w-[44px] min-h-[44px] -my-1.5 -mr-1.5 text-blue-300/80 hover:text-white flex items-center justify-center"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })()}
                </div>

                {/* Encabezados de tabla adaptados según tipo de medición */}
                {(() => {
                  const tType = meta?.trackingType ?? 'weight_reps';
                  const col3 = tType === 'duration_distance' ? 'Min' : tType === 'time' ? 'Lastre' : 'kg';
                  const col4 = tType === 'duration_distance' ? 'km' : tType === 'time' ? 'Seg' : 'Reps';
                  return (
                    <div className="grid grid-cols-[44px_1fr_76px_68px_44px] gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 px-1">
                      <span className="text-center">Serie</span>
                      <span className="text-center">Anterior</span>
                      <span className="text-center">{col3}</span>
                      <span className="text-center">{col4}</span>
                      <span className="text-center">Ok</span>
                    </div>
                  );
                })()}

                {/* Filas de series (>= 44px de alto) */}
                <div className="space-y-1.5">
                  {exItem.sets.map((set, setIdx) => {
                    const prev = prevSets[setIdx];
                    const badge = SET_TYPE_BADGE[set.type];
                    const displayLabel = badge.label || String(set.setNumber);
                    const tType = meta?.trackingType ?? 'weight_reps';

                    const prevLabel = (() => {
                      if (!prev) return '—';
                      if (tType === 'duration_distance') {
                        if (prev.durationSec == null && prev.distanceKm == null) return '—';
                        const mins = prev.durationSec != null ? Math.round((prev.durationSec / 60) * 10) / 10 : 0;
                        return `${mins}m × ${prev.distanceKm ?? 0}km`;
                      }
                      if (tType === 'time') {
                        if (prev.durationSec == null) return '—';
                        return prev.weight ? `${prev.weight}kg × ${prev.durationSec}s` : `${prev.durationSec}s`;
                      }
                      if (prev.weight !== null && prev.reps !== null) {
                        return `${prev.weight} × ${prev.reps}`;
                      }
                      return '—';
                    })();

                    return (
                      <div
                        key={set.id}
                        className={`grid grid-cols-[44px_1fr_76px_68px_44px] gap-1.5 items-center rounded-xl p-1 transition-colors ${
                          set.completed ? 'bg-emerald-500/10' : 'bg-zinc-950/60'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleCycleSetType(exIdx, setIdx)}
                          title="Tocar para cambiar tipo (Normal, Calentamiento, Dropset, Fallo)"
                          className={`h-11 rounded-lg text-xs font-bold flex items-center justify-center ${badge.style}`}
                        >
                          {displayLabel}
                        </button>

                        <button
                          type="button"
                          disabled={prevLabel === '—'}
                          onClick={() => {
                            if (!prev) return;
                            if (tType === 'duration_distance') {
                              handleSetChange(exIdx, setIdx, {
                                weight: null,
                                reps: null,
                                durationSec: prev.durationSec ?? null,
                                distanceKm: prev.distanceKm ?? null,
                              });
                            } else if (tType === 'time') {
                              handleSetChange(exIdx, setIdx, {
                                weight: prev.weight,
                                reps: null,
                                durationSec: prev.durationSec ?? null,
                              });
                            } else {
                              handleSetChange(exIdx, setIdx, {
                                weight: prev.weight,
                                reps: prev.reps,
                              });
                            }
                          }}
                          className="h-11 rounded-lg text-xs text-zinc-400 hover:text-zinc-200 disabled:opacity-50 flex items-center justify-center tabular-nums"
                        >
                          {prevLabel}
                        </button>

                        {tType === 'duration_distance' ? (
                          <>
                            <input
                              id={`duration-${set.id}`}
                              name={`duration-${set.id}`}
                              type="number"
                              inputMode="decimal"
                              step="0.5"
                              min="0"
                              aria-label={`Minutos serie ${set.setNumber}`}
                              value={
                                set.durationSec != null
                                  ? Math.round((set.durationSec / 60) * 10) / 10
                                  : ''
                              }
                              placeholder={
                                prev?.durationSec != null
                                  ? String(Math.round((prev.durationSec / 60) * 10) / 10)
                                  : '0'
                              }
                              onChange={(e) => {
                                const val =
                                  e.target.value === '' ? null : Math.round(Number(e.target.value) * 60);
                                handleSetChange(exIdx, setIdx, {
                                  durationSec: val,
                                  weight: null,
                                  reps: null,
                                });
                              }}
                              className="h-11 w-full bg-zinc-900 border border-zinc-800 rounded-lg text-center text-sm font-semibold text-zinc-100 tabular-nums focus:outline-none focus:border-blue-500"
                            />
                            <input
                              id={`distance-${set.id}`}
                              name={`distance-${set.id}`}
                              type="number"
                              inputMode="decimal"
                              step="0.1"
                              min="0"
                              aria-label={`Kilómetros serie ${set.setNumber}`}
                              value={set.distanceKm ?? ''}
                              placeholder={prev?.distanceKm != null ? String(prev.distanceKm) : '0'}
                              onChange={(e) => {
                                const val = e.target.value === '' ? null : Number(e.target.value);
                                handleSetChange(exIdx, setIdx, {
                                  distanceKm: val,
                                  weight: null,
                                  reps: null,
                                });
                              }}
                              className="h-11 w-full bg-zinc-900 border border-zinc-800 rounded-lg text-center text-sm font-semibold text-zinc-100 tabular-nums focus:outline-none focus:border-blue-500"
                            />
                          </>
                        ) : tType === 'time' ? (
                          <>
                            <input
                              id={`weight-${set.id}`}
                              name={`weight-${set.id}`}
                              type="number"
                              inputMode="decimal"
                              step="0.5"
                              min="0"
                              aria-label={`Lastre serie ${set.setNumber}`}
                              value={set.weight ?? ''}
                              placeholder={
                                prev?.weight !== null && prev?.weight !== undefined
                                  ? String(prev.weight)
                                  : '0'
                              }
                              onChange={(e) => {
                                const val = e.target.value === '' ? null : Number(e.target.value);
                                handleSetChange(exIdx, setIdx, { weight: val, reps: null });
                              }}
                              className="h-11 w-full bg-zinc-900 border border-zinc-800 rounded-lg text-center text-sm font-semibold text-zinc-100 tabular-nums focus:outline-none focus:border-blue-500"
                            />
                            <input
                              id={`duration-${set.id}`}
                              name={`duration-${set.id}`}
                              type="number"
                              inputMode="numeric"
                              min="0"
                              aria-label={`Segundos serie ${set.setNumber}`}
                              value={set.durationSec ?? ''}
                              placeholder={prev?.durationSec != null ? String(prev.durationSec) : '0'}
                              onChange={(e) => {
                                const val = e.target.value === '' ? null : Number(e.target.value);
                                handleSetChange(exIdx, setIdx, { durationSec: val, reps: null });
                              }}
                              className="h-11 w-full bg-zinc-900 border border-zinc-800 rounded-lg text-center text-sm font-semibold text-zinc-100 tabular-nums focus:outline-none focus:border-blue-500"
                            />
                          </>
                        ) : (
                          <>
                            <input
                              id={`weight-${set.id}`}
                              name={`weight-${set.id}`}
                              type="number"
                              inputMode="decimal"
                              step="0.5"
                              min="0"
                              aria-label={`Peso serie ${set.setNumber}`}
                              value={set.weight ?? ''}
                              placeholder={
                                prev?.weight !== null && prev?.weight !== undefined
                                  ? String(prev.weight)
                                  : '0'
                              }
                              onChange={(e) => {
                                const val = e.target.value === '' ? null : Number(e.target.value);
                                handleSetChange(exIdx, setIdx, { weight: val });
                              }}
                              className="h-11 w-full bg-zinc-900 border border-zinc-800 rounded-lg text-center text-sm font-semibold text-zinc-100 tabular-nums focus:outline-none focus:border-blue-500"
                            />
                            <input
                              id={`reps-${set.id}`}
                              name={`reps-${set.id}`}
                              type="number"
                              inputMode="numeric"
                              min="0"
                              aria-label={`Repeticiones serie ${set.setNumber}`}
                              value={set.reps ?? ''}
                              placeholder={
                                prev?.reps !== null && prev?.reps !== undefined ? String(prev.reps) : '0'
                              }
                              onChange={(e) => {
                                const val = e.target.value === '' ? null : Number(e.target.value);
                                handleSetChange(exIdx, setIdx, { reps: val });
                              }}
                              className="h-11 w-full bg-zinc-900 border border-zinc-800 rounded-lg text-center text-sm font-semibold text-zinc-100 tabular-nums focus:outline-none focus:border-blue-500"
                            />
                          </>
                        )}

                        <div className="flex items-center justify-center">
                          <button
                            type="button"
                            aria-label={`Completar serie ${set.setNumber}`}
                            onClick={() => {
                              const nextCompleted = !set.completed;
                              handleSetChange(
                                exIdx,
                                setIdx,
                                { completed: nextCompleted },
                                nextCompleted
                              );
                            }}
                            className={`h-11 w-11 rounded-lg flex items-center justify-center transition-colors relative ${
                              set.completed
                                ? 'bg-emerald-600 text-white'
                                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                            }`}
                          >
                            <Check className="w-4 h-4" />
                            {set.isPR && (
                              <Trophy className="w-3 h-3 text-amber-300 absolute -top-1 -right-1 drop-shadow" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Acciones de series */}
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => handleAddSet(exIdx)}
                    className="min-h-[44px] text-xs font-semibold text-zinc-200 hover:text-white bg-zinc-800/80 hover:bg-zinc-800 px-3.5 rounded-xl flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar serie
                  </button>
                  {exItem.sets.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveSet(exIdx, exItem.sets.length - 1)}
                      className="min-h-[44px] text-xs text-zinc-400 hover:text-red-400 px-3"
                    >
                      Quitar última
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={onOpenExercisePicker}
            className="w-full min-h-[44px] py-3 rounded-2xl border border-dashed border-zinc-700 hover:border-blue-500/60 text-zinc-300 hover:text-blue-400 text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Agregar otro ejercicio
          </button>
        </div>
      )}

      <RestTimerBar
        endTime={restEndTime}
        soundEnabled={settings.soundEnabled}
        onToggleSound={onToggleSound}
        onAdjust={(delta) =>
          setRestEndTime((prev) => {
            if (!prev) return null;
            const next = prev + delta * 1000;
            return next > Date.now() ? next : null;
          })
        }
        onSkip={() => setRestEndTime(null)}
      />

      {plateCalcWeight !== null && (
        <PlateCalculatorModal
          initialWeight={plateCalcWeight}
          defaultBarWeight={settings.defaultBarWeight}
          onClose={() => setPlateCalcWeight(null)}
        />
      )}
    </div>
  );
};
