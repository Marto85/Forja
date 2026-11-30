import React, { useMemo, useState } from 'react';
import type { EquipmentId, EquipmentTag, Exercise, MuscleZoneId } from '../types/workout';
import {
  EQUIPMENT_LABEL_MAP,
  EQUIPMENT_OPTIONS,
  EQUIPMENT_TAG_LABEL_MAP,
  EQUIPMENT_TAG_OPTIONS,
  MUSCLE_ZONES,
  SUBZONE_LABEL_MAP,
  ZONE_LABEL_MAP,
} from '../data/muscleHierarchy';
import { ExerciseMedia } from './ExerciseMedia';
import { MultiSelectFilterDropdown } from './MultiSelectFilterDropdown';

interface ExercisesLibraryViewProps {
  exercises: Exercise[];
  onInspectExercise: (exercise: Exercise) => void;
}

export const ExercisesLibraryView: React.FC<ExercisesLibraryViewProps> = ({
  exercises,
  onInspectExercise,
}) => {
  const [libZones, setLibZones] = useState<MuscleZoneId[]>([]);
  const [libSubzone, setLibSubzone] = useState<string>('all');
  const [libEquips, setLibEquips] = useState<EquipmentId[]>([]);
  const [libEquipTag, setLibEquipTag] = useState<EquipmentTag | 'all'>('all');
  const [libSearch, setLibSearch] = useState('');

  const activeLibZoneMeta = useMemo(
    () => (libZones.length === 1 ? MUSCLE_ZONES.find((z) => z.id === libZones[0]) : undefined),
    [libZones]
  );

  const availableEquipTags = useMemo(
    () => EQUIPMENT_TAG_OPTIONS.filter((t) => libEquips.includes(t.parent)),
    [libEquips]
  );

  const filteredLibrary = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (libZones.length > 0 && !libZones.includes(ex.zone)) return false;
      if (libSubzone !== 'all' && ex.primarySubzone !== libSubzone) return false;
      if (libEquips.length > 0 && !libEquips.includes(ex.equipment)) return false;
      if (libEquipTag !== 'all' && ex.equipmentTag !== libEquipTag) return false;
      if (
        q &&
        !ex.name.toLowerCase().includes(q) &&
        !(ex.aliases ?? []).some((a) => a.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [exercises, libZones, libSubzone, libEquips, libEquipTag, libSearch]);

  const handleZonesChange = (next: MuscleZoneId[]) => {
    setLibZones(next);
    setLibSubzone('all');
  };

  const handleEquipsChange = (next: EquipmentId[]) => {
    setLibEquips(next);
    setLibEquipTag('all');
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
          Biblioteca por Zonas ({filteredLibrary.length})
        </h2>
      </div>

      <input
        id="library-search"
        name="library-search"
        type="text"
        aria-label="Buscar ejercicio por nombre o sinónimo"
        value={libSearch}
        onChange={(e) => setLibSearch(e.target.value)}
        placeholder="Buscar por nombre (ej. squat, estocada, polea)..."
        className="w-full min-h-[44px] bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-blue-500"
      />

      {/* Zonas y Equipamiento desplegables */}
      <div className="grid grid-cols-2 gap-2">
        <MultiSelectFilterDropdown
          label="Zonas musculares"
          allLabel="Todas las zonas"
          pluralUnit="zonas"
          options={MUSCLE_ZONES.map((z) => ({ id: z.id, label: z.label }))}
          selected={libZones}
          onChange={handleZonesChange}
        />
        <MultiSelectFilterDropdown
          label="Equipamiento"
          allLabel="Cualquier equipo"
          pluralUnit="equipos"
          options={EQUIPMENT_OPTIONS.map((eq) => ({ id: eq.id, label: eq.label }))}
          selected={libEquips}
          onChange={handleEquipsChange}
        />
      </div>

      {/* Subdivisiones */}
      {activeLibZoneMeta && activeLibZoneMeta.subzones.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <button
            type="button"
            onClick={() => setLibSubzone('all')}
            className={`min-h-[44px] px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
              libSubzone === 'all' ? 'bg-zinc-700 text-white' : 'bg-zinc-900 text-zinc-400'
            }`}
          >
            Todo {activeLibZoneMeta.label}
          </button>
          {activeLibZoneMeta.subzones.map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => setLibSubzone(sub.id)}
              className={`min-h-[44px] px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                libSubzone === sub.id
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                  : 'bg-zinc-900 text-zinc-400'
              }`}
            >
              {sub.label}
            </button>
          ))}
        </div>
      )}

      {/* Sub-filtro de equipamiento */}
      {availableEquipTags.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <button
            type="button"
            onClick={() => setLibEquipTag('all')}
            className={`min-h-[44px] px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
              libEquipTag === 'all' ? 'bg-zinc-700 text-white' : 'bg-zinc-900 text-zinc-400'
            }`}
          >
            {libEquips.length === 1
              ? `Todos (${EQUIPMENT_LABEL_MAP[libEquips[0]]})`
              : 'Todos los subtipos'}
          </button>
          {availableEquipTags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => setLibEquipTag(tag.id)}
              className={`min-h-[44px] px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                libEquipTag === tag.id
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                  : 'bg-zinc-900 text-zinc-400'
              }`}
            >
              {tag.label}
            </button>
          ))}
        </div>
      )}

      {/* Lista */}
      <div className="space-y-2">
        {filteredLibrary.map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => onInspectExercise(ex)}
            className="w-full text-left rounded-xl bg-zinc-900/60 border border-zinc-800/80 hover:border-blue-500/40 p-2.5 flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <ExerciseMedia exercise={ex} compact />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-zinc-100 leading-snug line-clamp-2">
                  {ex.name}
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  <span className="text-blue-400">
                    {ZONE_LABEL_MAP[ex.zone]} · {SUBZONE_LABEL_MAP[ex.primarySubzone]}
                  </span>{' '}
                  ·{' '}
                  {ex.zone === 'movilidad'
                    ? 'Movilidad'
                    : `${EQUIPMENT_LABEL_MAP[ex.equipment]}${
                        ex.equipmentTag ? ` (${EQUIPMENT_TAG_LABEL_MAP[ex.equipmentTag]})` : ''
                      }`}
                </div>
              </div>
            </div>
            <span className="text-[11px] text-zinc-400 shrink-0">Ver →</span>
          </button>
        ))}
      </div>
    </section>
  );
};
