import React, { useEffect, useMemo, useState } from 'react';
import { Search, Plus, Info, Check, Dumbbell } from 'lucide-react';
import type {
  EquipmentId,
  EquipmentTag,
  Exercise,
  MuscleSubzoneId,
  MuscleZoneId,
} from '../types/workout';
import {
  EQUIPMENT_LABEL_MAP,
  EQUIPMENT_OPTIONS,
  EQUIPMENT_TAG_OPTIONS,
  MUSCLE_ZONES,
  SUBZONE_LABEL_MAP,
  ZONE_LABEL_MAP,
} from '../data/muscleHierarchy';
import { ExerciseMedia } from './ExerciseMedia';

interface ExercisePickerModalProps {
  exercises: Exercise[];
  onSelect?: (exercise: Exercise) => void;
  onSelectMultiple?: (exercises: Exercise[]) => void;
  onCreateCustom: (exercise: Exercise) => Promise<void>;
  onInspectExercise: (exercise: Exercise) => void;
  onClose: () => void;
  title?: string;
}

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  exercises,
  onSelect,
  onSelectMultiple,
  onCreateCustom,
  onInspectExercise,
  onClose,
  title = 'Agregar Ejercicios',
}) => {
  const isMulti = Boolean(onSelectMultiple);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [selectedZone, setSelectedZone] = useState<MuscleZoneId | 'all'>('all');
  const [selectedSubzone, setSelectedSubzone] = useState<MuscleSubzoneId | 'all'>('all');
  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentId | 'all'>('all');
  const [selectedEquipTag, setSelectedEquipTag] = useState<EquipmentTag | 'all'>('all');
  const [showCustomForm, setShowCustomForm] = useState(false);

  // Estado para crear ejercicio custom
  const [customName, setCustomName] = useState('');
  const [customZone, setCustomZone] = useState<MuscleZoneId>('piernas');
  const [customSubzone, setCustomSubzone] = useState<MuscleSubzoneId>('cuadriceps');
  const [customEquipment, setCustomEquipment] = useState<EquipmentId>('maquina');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeZoneMeta = useMemo(
    () => MUSCLE_ZONES.find((z) => z.id === selectedZone),
    [selectedZone]
  );

  const customZoneMeta = useMemo(
    () => MUSCLE_ZONES.find((z) => z.id === customZone) ?? MUSCLE_ZONES[0],
    [customZone]
  );

  const availableEquipTags = useMemo(
    () => EQUIPMENT_TAG_OPTIONS.filter((t) => t.parent === selectedEquipment),
    [selectedEquipment]
  );

  const filteredExercises = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (selectedZone !== 'all' && ex.zone !== selectedZone) return false;
      if (selectedSubzone !== 'all' && ex.primarySubzone !== selectedSubzone) return false;
      if (selectedEquipment !== 'all' && ex.equipment !== selectedEquipment) return false;
      if (selectedEquipTag !== 'all' && ex.equipmentTag !== selectedEquipTag) return false;
      if (
        q &&
        !ex.name.toLowerCase().includes(q) &&
        !(ex.aliases ?? []).some((a) => a.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [exercises, search, selectedZone, selectedSubzone, selectedEquipment, selectedEquipTag]);

  const handleZoneChange = (zone: MuscleZoneId | 'all') => {
    setSelectedZone(zone);
    setSelectedSubzone('all');
  };

  const handleRowClick = (ex: Exercise) => {
    if (isMulti) {
      setSelectedIds((prev) =>
        prev.includes(ex.id) ? prev.filter((id) => id !== ex.id) : [...prev, ex.id]
      );
    } else if (onSelect) {
      onSelect(ex);
    }
  };

  const handleConfirmMultiple = () => {
    if (!onSelectMultiple || selectedIds.length === 0) return;
    const picked = selectedIds
      .map((id) => exercises.find((e) => e.id === id))
      .filter((e): e is Exercise => Boolean(e));
    onSelectMultiple(picked);
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const newExercise: Exercise = {
      id: `custom-${Date.now()}`,
      name: customName.trim(),
      zone: customZone,
      primarySubzone: customSubzone,
      secondarySubzones: [],
      equipment: customEquipment,
      pattern:
        customZone === 'piernas'
          ? 'sentadilla'
          : customZone === 'espalda'
          ? 'remo_horizontal'
          : customZone === 'hombros'
          ? 'press_vertical'
          : customZone === 'brazos'
          ? 'curl'
          : customZone === 'core'
          ? 'abdomen'
          : 'press_horizontal',
      instructions: ['Ejercicio personalizado creado por vos.'],
      isCustom: true,
    };
    await onCreateCustom(newExercise);
    if (isMulti) {
      setSelectedIds((prev) => [...prev, newExercise.id]);
      setShowCustomForm(false);
      setCustomName('');
    } else if (onSelect) {
      onSelect(newExercise);
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-t-2xl sm:rounded-2xl h-[90dvh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-2 text-sm font-medium text-zinc-400 hover:text-zinc-100"
          >
            Cancelar
          </button>
          <h2 className="text-base font-bold text-zinc-100">{title}</h2>
          <button
            type="button"
            onClick={() => setShowCustomForm(!showCustomForm)}
            className="min-h-[44px] text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            {showCustomForm ? 'Ver lista' : 'Crear'}
          </button>
        </div>

        {showCustomForm ? (
          <form onSubmit={handleCreateCustom} className="p-4 space-y-4 overflow-y-auto flex-1">
            <h3 className="text-sm font-semibold text-zinc-200">Crear Ejercicio Personalizado</h3>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Nombre del ejercicio</label>
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Ej: Prensa Hack en Máquina"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Zona Muscular</label>
                <select
                  value={customZone}
                  onChange={(e) => {
                    const z = e.target.value as MuscleZoneId;
                    setCustomZone(z);
                    const meta = MUSCLE_ZONES.find((m) => m.id === z);
                    if (meta?.subzones[0]) setCustomSubzone(meta.subzones[0].id);
                  }}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-zinc-100"
                >
                  {MUSCLE_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Subdivisión</label>
                <select
                  value={customSubzone}
                  onChange={(e) => setCustomSubzone(e.target.value as MuscleSubzoneId)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-zinc-100"
                >
                  {customZoneMeta.subzones.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Equipamiento</label>
              <select
                value={customEquipment}
                onChange={(e) => setCustomEquipment(e.target.value as EquipmentId)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-zinc-100"
              >
                {EQUIPMENT_OPTIONS.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              Guardar y Seleccionar
            </button>
          </form>
        ) : (
          <>
            {/* Buscador + Filtros */}
            <div className="p-3 space-y-2.5 border-b border-zinc-800/80">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar ejercicio (ej. press, polea, sentadilla)..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Zonas musculares */}
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                <button
                  type="button"
                  onClick={() => handleZoneChange('all')}
                  className={`min-h-[44px] px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                    selectedZone === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Todas las zonas
                </button>
                {MUSCLE_ZONES.map((zone) => (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => handleZoneChange(zone.id)}
                    className={`min-h-[44px] px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                      selectedZone === zone.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {zone.label}
                  </button>
                ))}
              </div>

              {/* Subdivisiones dentro de la zona elegida */}
              {activeZoneMeta && activeZoneMeta.subzones.length > 0 && (
                <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedSubzone('all')}
                    className={`min-h-[44px] px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                      selectedSubzone === 'all'
                        ? 'bg-zinc-700 text-white'
                        : 'bg-zinc-900/70 text-zinc-400'
                    }`}
                  >
                    Todo {activeZoneMeta.label}
                  </button>
                  {activeZoneMeta.subzones.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSelectedSubzone(sub.id)}
                      className={`min-h-[44px] px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                        selectedSubzone === sub.id
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                          : 'bg-zinc-900/70 text-zinc-400'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Filtro por equipamiento */}
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEquipment('all');
                    setSelectedEquipTag('all');
                  }}
                  className={`min-h-[44px] px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                    selectedEquipment === 'all'
                      ? 'bg-zinc-800 text-zinc-100'
                      : 'bg-zinc-900/50 text-zinc-500'
                  }`}
                >
                  Cualquier equipo
                </button>
                {EQUIPMENT_OPTIONS.map((eq) => (
                  <button
                    key={eq.id}
                    type="button"
                    onClick={() => {
                      setSelectedEquipment(eq.id);
                      setSelectedEquipTag('all');
                    }}
                    className={`min-h-[44px] px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                      selectedEquipment === eq.id
                        ? 'bg-zinc-700 text-white'
                        : 'bg-zinc-900/50 text-zinc-500'
                    }`}
                  >
                    {eq.label}
                  </button>
                ))}
              </div>

              {availableEquipTags.length > 0 && (
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedEquipTag('all')}
                    className={`min-h-[44px] px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                      selectedEquipTag === 'all'
                        ? 'bg-zinc-700 text-white'
                        : 'bg-zinc-900/70 text-zinc-400'
                    }`}
                  >
                    Todos ({EQUIPMENT_LABEL_MAP[selectedEquipment as EquipmentId]})
                  </button>
                  {availableEquipTags.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => setSelectedEquipTag(tag.id)}
                      className={`min-h-[44px] px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                        selectedEquipTag === tag.id
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                          : 'bg-zinc-900/70 text-zinc-400'
                      }`}
                    >
                      {tag.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Lista de ejercicios con miniatura visual */}
            <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-zinc-900 px-2 py-1">
              {filteredExercises.length === 0 ? (
                <div className="text-center py-12 text-zinc-500 text-sm">
                  No se encontraron ejercicios con esos filtros.
                </div>
              ) : (
                filteredExercises.map((ex) => {
                  const isSelected = selectedIds.includes(ex.id);
                  return (
                    <div
                      key={ex.id}
                      className={`flex items-center justify-between gap-2.5 py-2.5 px-2.5 rounded-xl transition-colors ${
                        isSelected
                          ? 'bg-blue-500/15 border-l-4 border-l-blue-500'
                          : 'hover:bg-zinc-900/50 border-l-4 border-l-transparent'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleRowClick(ex)}
                        className="flex items-center gap-3 flex-1 text-left min-w-0"
                      >
                        <ExerciseMedia exercise={ex} compact />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-zinc-100 leading-snug line-clamp-2">
                            {ex.name}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className="text-[11px] text-blue-400 font-medium">
                              {ZONE_LABEL_MAP[ex.zone]} · {SUBZONE_LABEL_MAP[ex.primarySubzone]}
                            </span>
                            <span className="text-[11px] text-zinc-400 flex items-center gap-0.5">
                              <Dumbbell className="w-3 h-3" />
                              {ex.zone === 'movilidad'
                                ? 'Movilidad'
                                : EQUIPMENT_LABEL_MAP[ex.equipment]}
                            </span>
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onInspectExercise(ex)}
                        aria-label={`Ver técnica y músculos de ${ex.name}`}
                        className="min-w-[44px] min-h-[44px] rounded-xl text-zinc-400 hover:text-blue-400 hover:bg-zinc-800/70 flex items-center justify-center shrink-0"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Botón flotante de confirmación multi-selección */}
            {isMulti && selectedIds.length > 0 && (
              <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-zinc-800 bg-zinc-950">
                <button
                  type="button"
                  onClick={handleConfirmMultiple}
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-950/50"
                >
                  <Check className="w-4 h-4" />
                  Agregar {selectedIds.length}{' '}
                  {selectedIds.length === 1 ? 'ejercicio' : 'ejercicios'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
