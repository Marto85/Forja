import React, { useEffect, useState } from 'react';
import { X, Disc } from 'lucide-react';
import { calculatePlatesPerSide } from '../utils/fitnessMetrics';

interface PlateCalculatorModalProps {
  initialWeight?: number;
  defaultBarWeight?: number;
  onClose: () => void;
}

const PLATE_COLORS: Record<number, string> = {
  25: 'bg-blue-600 text-white h-16 w-4',
  20: 'bg-blue-600 text-white h-15 w-4',
  15: 'bg-amber-500 text-zinc-950 h-13 w-3.5',
  10: 'bg-emerald-600 text-white h-11 w-3.5',
  5: 'bg-zinc-200 text-zinc-950 h-9 w-3',
  2.5: 'bg-zinc-400 text-zinc-950 h-8 w-2.5',
  1.25: 'bg-zinc-500 text-white h-6 w-2',
};

const BAR_OPTIONS = [
  { label: 'Olímpica (20 kg)', value: 20 },
  { label: 'Femenina / Z (15 kg)', value: 15 },
  { label: 'Corta (10 kg)', value: 10 },
  { label: 'Sin barra (0 kg)', value: 0 },
];

export const PlateCalculatorModal: React.FC<PlateCalculatorModalProps> = ({
  initialWeight = 60,
  defaultBarWeight = 20,
  onClose,
}) => {
  const [targetWeight, setTargetWeight] = useState(initialWeight > 0 ? initialWeight : 60);
  const [barWeight, setBarWeight] = useState(defaultBarWeight);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const { plates, perSide, achievableWeight } = calculatePlatesPerSide(targetWeight, barWeight);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Calculadora de Discos"
        className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-t-2xl sm:rounded-2xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-blue-400 font-bold text-base">
            <Disc className="w-5 h-5" />
            Calculadora de Discos
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar calculadora"
            className="p-1.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-zinc-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Peso total (kg)</label>
            <input
              type="number"
              inputMode="decimal"
              step="2.5"
              min="0"
              value={targetWeight}
              onChange={(e) => setTargetWeight(Math.max(0, Number(e.target.value) || 0))}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-base font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Barra / Base</label>
            <select
              value={barWeight}
              onChange={(e) => setBarWeight(Number(e.target.value))}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs font-semibold text-zinc-100"
            >
              {BAR_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Vista visual de la barra y discos */}
        <div className="rounded-2xl bg-zinc-900/80 border border-zinc-800 p-4 flex flex-col items-center justify-center min-h-[120px] space-y-3">
          {plates.length === 0 ? (
            <p className="text-xs text-zinc-500">
              {targetWeight <= barWeight
                ? `Solo la barra (${barWeight} kg), sin discos adicionales.`
                : 'Ingresá un peso mayor al de la barra.'}
            </p>
          ) : (
            <>
              <div className="flex items-center justify-center gap-0.5">
                {/* Lado izquierdo espejo */}
                <div className="flex items-center gap-0.5 flex-row-reverse">
                  {plates.map((p, idx) => (
                    <div
                      key={`l-${idx}`}
                      title={`${p} kg`}
                      className={`rounded-sm flex items-center justify-center text-[8px] font-bold ${
                        PLATE_COLORS[p] ?? 'bg-zinc-600 h-8 w-2.5'
                      }`}
                    />
                  ))}
                </div>
                {/* Barra central */}
                <div className="h-2.5 w-20 bg-zinc-500 rounded-xs mx-0.5" />
                {/* Lado derecho */}
                <div className="flex items-center gap-0.5">
                  {plates.map((p, idx) => (
                    <div
                      key={`r-${idx}`}
                      title={`${p} kg`}
                      className={`rounded-sm flex items-center justify-center text-[8px] font-bold ${
                        PLATE_COLORS[p] ?? 'bg-zinc-600 h-8 w-2.5'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="text-center">
                <div className="text-xs text-zinc-400">Por cada lado cargar:</div>
                <div className="text-sm font-bold text-zinc-100 mt-0.5 tabular-nums">
                  {plates.map((p) => `${p} kg`).join(' + ')} ({perSide} kg c/lado)
                </div>
                {achievableWeight !== targetWeight && (
                  <div className="text-[11px] text-amber-400 mt-1">
                    Peso exacto más cercano: {achievableWeight} kg
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
