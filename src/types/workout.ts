export type MuscleZoneId =
  | 'pecho'
  | 'espalda'
  | 'hombros'
  | 'brazos'
  | 'piernas'
  | 'core'
  | 'cardio'
  | 'cuerpo_entero'
  | 'movilidad';

export type MuscleSubzoneId =
  | 'pecho_medio'
  | 'pecho_superior'
  | 'pecho_inferior'
  | 'dorsales'
  | 'espalda_alta'
  | 'lumbares'
  | 'deltoides_anterior'
  | 'deltoides_lateral'
  | 'deltoides_posterior'
  | 'manguito_rotador'
  | 'biceps'
  | 'triceps'
  | 'antebrazos'
  | 'cuadriceps'
  | 'isquiotibiales'
  | 'gluteos'
  | 'gemelos'
  | 'aductores_abductores'
  | 'abdominales'
  | 'oblicuos'
  | 'estabilidad'
  | 'cardio'
  | 'cuerpo_entero'
  | 'movilidad';

export type EquipmentId =
  | 'barra'
  | 'mancuerna'
  | 'pesa_rusa'
  | 'maquina'
  | 'disco'
  | 'otro';

export type EquipmentTag = 'cable' | 'smith' | 'lever' | 'bodyweight' | 'band';

export type TrackingType = 'weight_reps' | 'time' | 'duration_distance';

export type SetType = 'normal' | 'warmup' | 'dropset' | 'failure';

export type MovementPattern =
  | 'press_horizontal'
  | 'press_vertical'
  | 'apertura'
  | 'jalon_vertical'
  | 'remo_horizontal'
  | 'elevacion_lateral'
  | 'curl'
  | 'extension_triceps'
  | 'sentadilla'
  | 'extension_pierna'
  | 'curl_femoral'
  | 'bisagra_cadera'
  | 'gemelos'
  | 'abdomen';

export interface Exercise {
  id: string;
  name: string;
  zone: MuscleZoneId;
  primarySubzone: MuscleSubzoneId;
  secondarySubzones: MuscleSubzoneId[];
  equipment: EquipmentId;
  equipmentTag?: EquipmentTag;
  pattern: MovementPattern;
  instructions: string[];
  aliases?: string[];
  trackingType?: TrackingType;
  unilateral?: boolean;
  isCompound?: boolean;
  mediaFolder?: string;
  pinnedNote?: string;
  isCustom?: boolean;
}

export interface RoutineExerciseItem {
  id: string;
  exerciseId: string;
  targetSets: number;
  targetReps: string;
  restSeconds: number;
}

export interface Routine {
  id: string;
  name: string;
  description?: string;
  items: RoutineExerciseItem[];
  createdAt: number;
  updatedAt: number;
}

export interface LoggedSet {
  id: string;
  setNumber: number;
  type: SetType;
  weight: number | null;
  reps: number | null;
  durationSec?: number | null;
  distanceKm?: number | null;
  completed: boolean;
  isPR?: boolean;
}

export interface LoggedExercise {
  id: string;
  exerciseId: string;
  sets: LoggedSet[];
  restSeconds: number;
}

export interface WorkoutSession {
  id: string;
  name: string;
  routineId?: string;
  startedAt: number;
  endedAt?: number;
  exercises: LoggedExercise[];
  notes?: string;
}

export interface PreviousSetData {
  type?: SetType;
  weight: number | null;
  reps: number | null;
  durationSec?: number | null;
  distanceKm?: number | null;
  date: number;
}

export interface AppSettings {
  defaultRestSeconds: number;
  soundEnabled: boolean;
  defaultBarWeight: number;
  weeklyGoalSessions?: number;
  lastBackupAt?: string;
}

