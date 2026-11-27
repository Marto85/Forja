import type { EquipmentId, MuscleSubzoneId, MuscleZoneId } from '../types/workout';

export interface MuscleSubzoneMeta {
  id: MuscleSubzoneId;
  label: string;
  zone: MuscleZoneId;
}

export interface MuscleZoneMeta {
  id: MuscleZoneId;
  label: string;
  subzones: MuscleSubzoneMeta[];
}

export const MUSCLE_ZONES: MuscleZoneMeta[] = [
  {
    id: 'pecho',
    label: 'Pecho',
    subzones: [
      { id: 'pecho_medio', label: 'Pectoral Medio', zone: 'pecho' },
      { id: 'pecho_superior', label: 'Pectoral Superior (Clavicular)', zone: 'pecho' },
      { id: 'pecho_inferior', label: 'Pectoral Inferior', zone: 'pecho' },
    ],
  },
  {
    id: 'espalda',
    label: 'Espalda',
    subzones: [
      { id: 'dorsales', label: 'Dorsales (Amplitud)', zone: 'espalda' },
      { id: 'espalda_alta', label: 'Espalda Alta y Trapecio (Densidad)', zone: 'espalda' },
      { id: 'lumbares', label: 'Lumbares / Erectores', zone: 'espalda' },
    ],
  },
  {
    id: 'hombros',
    label: 'Hombros',
    subzones: [
      { id: 'deltoides_anterior', label: 'Deltoides Anterior', zone: 'hombros' },
      { id: 'deltoides_lateral', label: 'Deltoides Lateral', zone: 'hombros' },
      { id: 'deltoides_posterior', label: 'Deltoides Posterior', zone: 'hombros' },
    ],
  },
  {
    id: 'brazos',
    label: 'Brazos',
    subzones: [
      { id: 'biceps', label: 'Bíceps', zone: 'brazos' },
      { id: 'triceps', label: 'Tríceps', zone: 'brazos' },
      { id: 'antebrazos', label: 'Antebrazos', zone: 'brazos' },
    ],
  },
  {
    id: 'piernas',
    label: 'Piernas',
    subzones: [
      { id: 'cuadriceps', label: 'Cuádriceps', zone: 'piernas' },
      { id: 'isquiotibiales', label: 'Isquiotibiales', zone: 'piernas' },
      { id: 'gluteos', label: 'Glúteos', zone: 'piernas' },
      { id: 'gemelos', label: 'Gemelos', zone: 'piernas' },
      { id: 'aductores_abductores', label: 'Aductores y Abductores', zone: 'piernas' },
    ],
  },
  {
    id: 'core',
    label: 'Core / Abdomen',
    subzones: [
      { id: 'abdominales', label: 'Recto Abdominal', zone: 'core' },
      { id: 'oblicuos', label: 'Oblicuos', zone: 'core' },
      { id: 'estabilidad', label: 'Estabilidad / Zona Media', zone: 'core' },
    ],
  },
];

export const EQUIPMENT_OPTIONS: { id: EquipmentId; label: string }[] = [
  { id: 'maquina', label: 'Máquina' },
  { id: 'polea', label: 'Polea / Cable' },
  { id: 'mancuernas', label: 'Mancuernas' },
  { id: 'barra', label: 'Barra' },
  { id: 'bandas', label: 'Bandas Elásticas' },
  { id: 'peso_corporal', label: 'Peso Corporal' },
  { id: 'smith', label: 'Máquina Smith' },
  { id: 'kettlebell', label: 'Kettlebell' },
];

export const SUBZONE_LABEL_MAP: Record<MuscleSubzoneId, string> = MUSCLE_ZONES.reduce(
  (acc, zone) => {
    for (const sub of zone.subzones) {
      acc[sub.id] = sub.label;
    }
    return acc;
  },
  {} as Record<MuscleSubzoneId, string>
);

export const ZONE_LABEL_MAP: Record<MuscleZoneId, string> = MUSCLE_ZONES.reduce(
  (acc, zone) => {
    acc[zone.id] = zone.label;
    return acc;
  },
  {} as Record<MuscleZoneId, string>
);

export const EQUIPMENT_LABEL_MAP: Record<EquipmentId, string> = EQUIPMENT_OPTIONS.reduce(
  (acc, eq) => {
    acc[eq.id] = eq.label;
    return acc;
  },
  {} as Record<EquipmentId, string>
);
