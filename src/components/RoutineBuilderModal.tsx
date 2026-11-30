import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X, Check, ArrowUp, ArrowDown } from 'lucide-react';
import type { Exercise, Routine, RoutineExerciseItem } from '../types/workout';
import { ZONE_LABEL_MAP, EQUIPMENT_LABEL_MAP } from '../data/muscleHierarchy';

interface RoutineBuilderModalProps {
  initialRoutine?: Routine;
  exercisesMap: Record<string, Exercise>;
  onSave: (routine: Routine) => Promise<void>;
  onClose: () => void;
  onOpenPicker: (onPicked: (exercises: Exercise[]) => void) => void;
}

export const RoutineBuilderModal: React.FC<RoutineBuilderModalProps> = ({
  initialRoutine,
  exercisesMap,
  onSave,
  onClose,
  onOpenPicker,
}) => {
  const [name, setName] = useState(initialRoutine?.name ?? '');
  const [description, setDescription] = useState(initialRoutine?.description ?? '');
  const [items, setItems] = useState<RoutineExerciseItem[]>(initialRoutine?.items ?? []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleAddExercise = () => {
    onOpenPicker((selectedExercises) => {
      const now = Date.now();
      setItems((prev) => [
        ...prev,
        ...selectedExercises.map((exercise, idx) => ({
          id: `ri-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          exerciseId: exercise.id,
          targetSets: 3,
          targetReps: '8-12',
          restSeconds: 90,
        })),
      ]);
    });
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setItems(copy);
  };

  const handleUpdateItem = (index: number, patch: Partial<RoutineExerciseItem>) => {
    setItems((prev) => prev.map((it, idx) => (idx === index ? { ...it, ...patch } : it)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || items.length === 0) return;
    const now = Date.now();
    await onSave({
      id: initialRoutine?.id ?? `routine-${now}`,
      name: name.trim(),
      description: description.trim() || undefined,
      items,
      createdAt: initialRoutine?.createdAt ?? now,
      updatedAt: now,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-30 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center">
      <form
        role="dialog"
        aria-modal="true"
        aria-label={initialRoutine ? 'Editar Rutina' : 'Nueva Rutina'}
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-t-2xl sm:rounded-2xl h-[88dvh] flex flex-col"
      >
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-zinc-800">
          <h2 className="text-base font-bold text-zinc-100">
            {initialRoutine ? 'Editar Rutina' : 'Nueva Rutina'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar constructor de rutina"
            className="p-1.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-zinc-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-4">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Nombre de la rutina
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Pecho + Espalda o Piernas Día A"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Descripción (opcional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ej: Enfoque en hipertrofia, 2 veces por semana"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Ejercicios ({items.length})
              </h3>
              <button
                type="button"
                onClick={handleAddExercise}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar ejercicio
              </button>
            </div>

            {items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
                Agregá ejercicios individuales de cualquier zona muscular para armar tu rutina combinada.
              </div>
            ) : (
              <div className="space-y-2.5">
                {items.map((item, idx) => {
                  const ex = exercisesMap[item.exerciseId];
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-zinc-900/70 border border-zinc-800 p-3 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-zinc-100">
                            {ex?.name ?? 'Ejercicio'}
                          </div>
                          {ex && (
                            <div className="text-[11px] text-zinc-400">
                              {ZONE_LABEL_MAP[ex.zone]} · {EQUIPMENT_LABEL_MAP[ex.equipment]}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMove(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 text-zinc-500 hover:text-zinc-200 disabled:opacity-30"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(idx, 1)}
                            disabled={idx === items.length - 1}
                            className="p-1 text-zinc-500 hover:text-zinc-200 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1 text-zinc-500 hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] text-zinc-500 mb-0.5">Series</label>
                          <input
                            type="number"
                            min={1}
                            max={15}
                            value={item.targetSets}
                            onChange={(e) =>
                              handleUpdateItem(idx, { targetSets: Math.max(1, Number(e.target.value) || 1) })
                            }
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100 text-center"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-zinc-500 mb-0.5">Reps obj.</label>
                          <input
                            type="text"
                            value={item.targetReps}
                            onChange={(e) => handleUpdateItem(idx, { targetReps: e.target.value })}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100 text-center"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-zinc-500 mb-0.5">Descanso (s)</label>
                          <input
                            type="number"
                            step={15}
                            min={0}
                            value={item.restSeconds}
                            onChange={(e) =>
                              handleUpdateItem(idx, { restSeconds: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100 text-center"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-zinc-800">
          <button
            type="submit"
            disabled={!name.trim() || items.length === 0}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            Guardar Rutina
          </button>
        </div>
      </form>
    </div>
  );
};
