import React, { useEffect, useMemo, useState } from 'react';
import { X, Save, CheckCircle2, Dumbbell, Trophy, TrendingUp, Calendar } from 'lucide-react';
import type { Exercise, WorkoutSession } from '../types/workout';
import { EQUIPMENT_LABEL_MAP, SUBZONE_LABEL_MAP, ZONE_LABEL_MAP } from '../data/muscleHierarchy';
import { MuscleAnatomySVG } from './MuscleAnatomySVG';
import { ExerciseMedia } from './ExerciseMedia';
import { getExerciseProgressPoints } from '../utils/fitnessMetrics';

interface ExerciseDetailModalProps {
  exercise: Exercise;
  sessions?: WorkoutSession[];
  onClose: () => void;
  onSaveNote: (exerciseId: string, note: string) => Promise<void>;
}

type DetailTab = 'summary' | 'history' | 'instructions';

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  sessions = [],
  onClose,
  onSaveNote,
}) => {
  const [tab, setTab] = useState<DetailTab>('summary');
  const [note, setNote] = useState(exercise.pinnedNote ?? '');
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const progressPoints = useMemo(
    () => getExerciseProgressPoints(sessions, exercise.id),
    [sessions, exercise.id]
  );

  const exerciseSessions = useMemo(() => {
    return sessions
      .filter((s) => Boolean(s.endedAt) && s.exercises.some((e) => e.exerciseId === exercise.id))
      .sort((a, b) => b.startedAt - a.startedAt);
  }, [sessions, exercise.id]);

  const bestWeight = progressPoints.reduce((m, p) => Math.max(m, p.maxWeight), 0);
  const best1RM = progressPoints.reduce((m, p) => Math.max(m, p.est1RM), 0);
  const bestVolume = progressPoints.reduce((m, p) => Math.max(m, p.volume), 0);

  const handleSave = async () => {
    await onSaveNote(exercise.id, note.trim());
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={exercise.name}
        className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-t-2xl sm:rounded-2xl max-h-[90dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 pb-3 border-b border-zinc-800/80 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400">
                  {ZONE_LABEL_MAP[exercise.zone]} · {SUBZONE_LABEL_MAP[exercise.primarySubzone]}
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-200 flex items-center gap-1">
                  <Dumbbell className="w-3 h-3" />
                  {exercise.zone === 'movilidad'
                    ? 'Movilidad'
                    : EQUIPMENT_LABEL_MAP[exercise.equipment]}
                </span>
              </div>
              <h2 className="text-lg font-bold text-zinc-100 leading-snug">{exercise.name}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ficha del ejercicio"
              className="min-w-[44px] min-h-[44px] rounded-full bg-zinc-900 text-zinc-400 hover:text-zinc-100 flex items-center justify-center shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 3 Pestañas estilo Hevy */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
            <button
              type="button"
              onClick={() => setTab('summary')}
              className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
                tab === 'summary' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Estadísticas
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
                tab === 'history' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Historial ({exerciseSessions.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('instructions')}
              className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
                tab === 'instructions' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Indicaciones
            </button>
          </div>
        </div>

        {/* Contenido con scroll */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-5">
          {tab === 'summary' && (
            <>
              <ExerciseMedia exercise={exercise} />

              {/* Récords Personales */}
              {progressPoints.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-2.5 text-center">
                    <div className="text-[10px] uppercase text-zinc-400 flex items-center justify-center gap-1">
                      <Trophy className="w-3 h-3 text-amber-400" />
                      Mejor Peso
                    </div>
                    <div className="text-sm font-bold text-zinc-100 mt-0.5 tabular-nums">
                      {bestWeight} kg
                    </div>
                  </div>
                  <div className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-2.5 text-center">
                    <div className="text-[10px] uppercase text-zinc-400 flex items-center justify-center gap-1">
                      <TrendingUp className="w-3 h-3 text-blue-400" />
                      1RM Est.
                    </div>
                    <div className="text-sm font-bold text-blue-400 mt-0.5 tabular-nums">
                      {best1RM} kg
                    </div>
                  </div>
                  <div className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-2.5 text-center">
                    <div className="text-[10px] uppercase text-zinc-400">Volumen Máx</div>
                    <div className="text-sm font-bold text-zinc-100 mt-0.5 tabular-nums">
                      {bestVolume} kg
                    </div>
                  </div>
                </div>
              )}

              {/* Mapa anatómico */}
              <div className="rounded-xl bg-zinc-900/60 border border-zinc-800/80 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3 text-center">
                  Músculos Involucrados
                </h3>
                <MuscleAnatomySVG
                  primary={exercise.primarySubzone}
                  secondary={exercise.secondarySubzones}
                />
                {exercise.secondarySubzones.length > 0 && (
                  <p className="text-xs text-zinc-400 text-center mt-2">
                    Secundarios:{' '}
                    <span className="text-zinc-200">
                      {exercise.secondarySubzones.map((s) => SUBZONE_LABEL_MAP[s]).join(', ')}
                    </span>
                  </p>
                )}
              </div>
            </>
          )}

          {tab === 'history' && (
            <div className="space-y-3">
              {exerciseSessions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-400">
                  Todavía no registraste series completadas para este ejercicio.
                </div>
              ) : (
                exerciseSessions.map((ss) => {
                  const exData = ss.exercises.find((e) => e.exerciseId === exercise.id);
                  const doneSets = exData?.sets.filter((s) => s.completed) ?? [];
                  if (doneSets.length === 0) return null;

                  return (
                    <div
                      key={ss.id}
                      className="rounded-xl bg-zinc-900/60 border border-zinc-800 p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-100">{ss.name}</span>
                        <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(ss.startedAt).toLocaleDateString('es-AR', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {doneSets.map((s) => {
                          const typeBadge =
                            s.type === 'warmup'
                              ? 'Calent.'
                              : s.type === 'dropset'
                              ? 'Dropset'
                              : s.type === 'failure'
                              ? 'Fallo'
                              : null;
                          const tType = exercise.trackingType ?? 'weight_reps';
                          const valueLabel =
                            tType === 'duration_distance'
                              ? `${s.durationSec != null ? Math.round((s.durationSec / 60) * 10) / 10 : 0} min · ${s.distanceKm ?? 0} km`
                              : tType === 'time'
                              ? `${s.durationSec ?? 0} s${s.weight ? ` (+${s.weight} kg)` : ''}`
                              : `${s.weight ?? 0} kg × ${s.reps ?? 0}`;

                          return (
                            <div
                              key={s.id}
                              className="flex items-center justify-between text-xs text-zinc-300 bg-zinc-950/60 rounded-lg px-2.5 py-1.5"
                            >
                              <span className="text-zinc-400 flex items-center gap-1.5">
                                <span>Serie {s.setNumber}</span>
                                {typeBadge && (
                                  <span
                                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                      s.type === 'warmup'
                                        ? 'bg-amber-500/20 text-amber-400'
                                        : s.type === 'dropset'
                                        ? 'bg-purple-500/20 text-purple-400'
                                        : 'bg-red-500/20 text-red-400'
                                    }`}
                                  >
                                    {typeBadge}
                                  </span>
                                )}
                              </span>
                              <span className="font-semibold tabular-nums">{valueLabel}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'instructions' && (
            <div className="space-y-4">
              {exercise.instructions.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Claves de Ejecución
                  </h3>
                  <ul className="space-y-2">
                    {exercise.instructions.map((step, idx) => (
                      <li
                        key={idx}
                        className="text-sm text-zinc-300 bg-zinc-900/50 border border-zinc-800/60 rounded-lg px-3 py-2.5 flex gap-2.5"
                      >
                        <span className="text-blue-400 font-bold text-xs mt-0.5">{idx + 1}.</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Mi Nota Fija (asiento, polea, agarre)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ej: Asiento en punto 4, agarre neutro..."
                    className="flex-1 min-h-[44px] bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleSave}
                    className="min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    {savedFeedback ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Listo</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>Guardar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
