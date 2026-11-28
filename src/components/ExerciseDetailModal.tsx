import React, { useEffect, useState } from 'react';
import { X, Save, CheckCircle2, Dumbbell } from 'lucide-react';
import type { Exercise } from '../types/workout';
import { EQUIPMENT_LABEL_MAP, SUBZONE_LABEL_MAP, ZONE_LABEL_MAP } from '../data/muscleHierarchy';
import { MuscleAnatomySVG } from './MuscleAnatomySVG';
import { ExerciseMedia } from './ExerciseMedia';

interface ExerciseDetailModalProps {
  exercise: Exercise;
  onClose: () => void;
  onSaveNote: (exerciseId: string, note: string) => Promise<void>;
}

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  onClose,
  onSaveNote,
}) => {
  const [note, setNote] = useState(exercise.pinnedNote ?? '');
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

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
        className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto p-5 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400">
                {ZONE_LABEL_MAP[exercise.zone]} · {SUBZONE_LABEL_MAP[exercise.primarySubzone]}
              </span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 flex items-center gap-1">
                <Dumbbell className="w-3 h-3" />
                {EQUIPMENT_LABEL_MAP[exercise.equipment]}
              </span>
            </div>
            <h2 className="text-lg font-bold text-zinc-100 leading-snug">{exercise.name}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar ficha del ejercicio"
            className="p-2 rounded-full bg-zinc-900 text-zinc-400 hover:text-zinc-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Demostración de movimiento */}
        <ExerciseMedia exercise={exercise} />

        {/* Mapa anatómico en rojo */}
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

        {/* Técnica / Instrucciones */}
        {exercise.instructions.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Claves de Ejecución
            </h3>
            <ul className="space-y-2">
              {exercise.instructions.map((step, idx) => (
                <li
                  key={idx}
                  className="text-sm text-zinc-300 bg-zinc-900/50 border border-zinc-800/60 rounded-lg px-3 py-2 flex gap-2.5"
                >
                  <span className="text-blue-400 font-bold text-xs mt-0.5">{idx + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Nota fija del usuario (ej: altura de asiento, agarre) */}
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
              className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500"
            />
            <button
              onClick={handleSave}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center gap-1.5 transition-colors"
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
    </div>
  );
};
