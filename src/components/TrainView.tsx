import React from 'react';
import { Play, Plus, Pencil, Trash2 } from 'lucide-react';
import type { Exercise, Routine } from '../types/workout';
import { ZONE_LABEL_MAP } from '../data/muscleHierarchy';

interface TrainViewProps {
  routines: Routine[];
  exercisesMap: Record<string, Exercise>;
  onStartFreeWorkout: () => void;
  onStartRoutine: (routine: Routine) => void;
  onNewRoutine: () => void;
  onEditRoutine: (routine: Routine) => void;
  onDeleteRoutine: (routine: Routine) => void;
}

export const TrainView: React.FC<TrainViewProps> = ({
  routines,
  exercisesMap,
  onStartFreeWorkout,
  onStartRoutine,
  onNewRoutine,
  onEditRoutine,
  onDeleteRoutine,
}) => {
  return (
    <>
      <section className="rounded-2xl bg-gradient-to-br from-blue-600/25 via-zinc-900 to-zinc-900 border border-blue-500/30 p-4 space-y-3">
        <div>
          <h2 className="text-base font-bold text-white">Entrenamiento Libre</h2>
          <p className="text-xs text-zinc-300 mt-0.5">
            Empezá una sesión vacía y sumá ejercicios de cualquier zona muscular sobre la marcha.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartFreeWorkout}
          className="w-full min-h-[44px] py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-950/50 transition-colors"
        >
          <Play className="w-4 h-4 fill-current" />
          Iniciar Entrenamiento Libre
        </button>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
            Mis Rutinas ({routines.length})
          </h2>
          <button
            type="button"
            onClick={onNewRoutine}
            className="min-h-[44px] text-xs font-semibold px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-blue-500/50 text-blue-400 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva Rutina
          </button>
        </div>

        {routines.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-400">
            Todavía no creaste rutinas. Tocá &quot;Nueva Rutina&quot; para combinar músculos a tu gusto.
          </div>
        ) : (
          <div className="space-y-3">
            {routines.map((rt) => {
              const zonesInRoutine = Array.from(
                new Set(
                  rt.items.map((it) => exercisesMap[it.exerciseId]?.zone).filter(Boolean)
                )
              );
              return (
                <div
                  key={rt.id}
                  className="rounded-2xl bg-zinc-900/60 border border-zinc-800/80 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-zinc-100">{rt.name}</h3>
                      {rt.description && (
                        <p className="text-xs text-zinc-400 mt-0.5">{rt.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditRoutine(rt)}
                        aria-label={`Editar ${rt.name}`}
                        className="min-w-[44px] min-h-[44px] rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 flex items-center justify-center"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRoutine(rt)}
                        aria-label={`Eliminar ${rt.name}`}
                        className="min-w-[44px] min-h-[44px] rounded-xl text-zinc-400 hover:text-red-400 hover:bg-zinc-800 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {zonesInRoutine.map((z) => (
                      <span
                        key={z}
                        className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300"
                      >
                        {ZONE_LABEL_MAP[z!]}
                      </span>
                    ))}
                    <span className="text-[11px] text-zinc-400 px-1.5 py-0.5">
                      {rt.items.length} {rt.items.length === 1 ? 'ejercicio' : 'ejercicios'}
                    </span>
                  </div>

                  <div className="text-xs text-zinc-400 line-clamp-2">
                    {rt.items
                      .map((it) => exercisesMap[it.exerciseId]?.name)
                      .filter(Boolean)
                      .join(' · ')}
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartRoutine(rt)}
                    className="w-full min-h-[44px] py-2.5 rounded-xl bg-zinc-800 hover:bg-blue-600 text-zinc-100 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Entrenar esta Rutina
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
};
