import type { EquipmentId, EquipmentTag, MuscleSubzoneId, MuscleZoneId } from '../types/workout';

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
      { id: 'espalda_alta', label: 'Espalda Superior y Trapecio', zone: 'espalda' },
      { id: 'lumbares', label: 'Espalda Baja / Lumbares', zone: 'espalda' },
    ],
  },
  {
    id: 'hombros',
    label: 'Hombros',
    subzones: [
      { id: 'deltoides_anterior', label: 'Deltoides Anterior', zone: 'hombros' },
      { id: 'deltoides_lateral', label: 'Deltoides Lateral', zone: 'hombros' },
      { id: 'deltoides_posterior', label: 'Deltoides Posterior', zone: 'hombros' },
      { id: 'manguito_rotador', label: 'Manguito Rotador', zone: 'hombros' },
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
      { id: 'gemelos', label: 'Pantorrillas / Gemelos', zone: 'piernas' },
      { id: 'aductores_abductores', label: 'Aductores y Abductores', zone: 'piernas' },
    ],
  },
  {
    id: 'core',
    label: 'Core / Abdomen',
    subzones: [
      { id: 'abdominales', label: 'Abdominales', zone: 'core' },
      { id: 'oblicuos', label: 'Oblicuos', zone: 'core' },
      { id: 'estabilidad', label: 'Estabilidad / Zona Media', zone: 'core' },
    ],
  },
  {
    id: 'cardio',
    label: 'Cardio',
    subzones: [
      { id: 'cardio', label: 'Cardio / Metabólico', zone: 'cardio' },
    ],
  },
  {
    id: 'cuerpo_entero',
    label: 'Cuerpo Entero / Potencia',
    subzones: [
      { id: 'cuerpo_entero', label: 'Cuerpo Entero / Potencia', zone: 'cuerpo_entero' },
    ],
  },
  {
    id: 'movilidad',
    label: 'Movilidad y Calentamiento',
    subzones: [],
  },
];

export const EQUIPMENT_OPTIONS: { id: EquipmentId; label: string }[] = [
  { id: 'barra', label: 'Barra' },
  { id: 'mancuerna', label: 'Mancuerna' },
  { id: 'pesa_rusa', label: 'Pesa Rusa' },
  { id: 'maquina', label: 'Máquina' },
  { id: 'disco', label: 'Disco' },
  { id: 'otro', label: 'Otro' },
];

export const EQUIPMENT_TAG_OPTIONS: {
  id: EquipmentTag;
  label: string;
  parent: EquipmentId;
}[] = [
  { id: 'cable', label: 'Polea', parent: 'maquina' },
  { id: 'smith', label: 'Smith', parent: 'maquina' },
  { id: 'lever', label: 'Palanca / Máquina', parent: 'maquina' },
  { id: 'bodyweight', label: 'Peso Corporal', parent: 'otro' },
  { id: 'band', label: 'Banda', parent: 'otro' },
];

export const EQUIPMENT_TAG_LABEL_MAP: Record<EquipmentTag, string> = EQUIPMENT_TAG_OPTIONS.reduce(
  (acc, tag) => {
    acc[tag.id] = tag.label;
    return acc;
  },
  {} as Record<EquipmentTag, string>
);

export function normalizeEquipment(raw: string): EquipmentId {
  switch (raw) {
    case 'barra':
      return 'barra';
    case 'mancuerna':
    case 'mancuernas':
      return 'mancuerna';
    case 'pesa_rusa':
    case 'kettlebell':
      return 'pesa_rusa';
    case 'maquina':
    case 'polea':
    case 'smith':
      return 'maquina';
    case 'disco':
      return 'disco';
    default:
      return 'otro';
  }
}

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
