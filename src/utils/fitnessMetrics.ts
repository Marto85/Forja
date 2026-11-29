import type {
  Exercise,
  MuscleZoneId,
  PreviousSetData,
  TrackingType,
  WorkoutSession,
} from '../types/workout';
import { MUSCLE_ZONES } from '../data/muscleHierarchy';
import { DEFAULT_EXERCISES_MAP } from '../db/database';

export const STANDARD_PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25];

/**
 * Estima el 1RM usando la fórmula de Epley.
 */
export function estimate1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight * 10) / 10;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

/**
 * Calcula los discos necesarios por lado para alcanzar un peso objetivo.
 */
export function calculatePlatesPerSide(
  targetWeight: number,
  barWeight = 20,
  availablePlates: number[] = STANDARD_PLATES_KG
): { plates: number[]; perSide: number; achievableWeight: number } {
  if (targetWeight <= barWeight) {
    return { plates: [], perSide: 0, achievableWeight: barWeight };
  }
  let remaining = (targetWeight - barWeight) / 2;
  const plates: number[] = [];

  for (const plate of availablePlates) {
    while (remaining + 1e-6 >= plate) {
      plates.push(plate);
      remaining = Math.round((remaining - plate) * 100) / 100;
    }
  }

  const perSide = plates.reduce((acc, p) => acc + p, 0);
  return {
    plates,
    perSide,
    achievableWeight: barWeight + perSide * 2,
  };
}

export interface WeeklyZoneVolume {
  zone: MuscleZoneId;
  label: string;
  sets: number;
}

/**
 * Cuenta las series efectivas (no calentamiento) completadas en los últimos 7 días
 * por cada zona muscular principal.
 */
export function getWeeklyMuscleVolume(
  sessions: WorkoutSession[],
  exercisesMap: Record<string, Exercise>,
  now = Date.now()
): WeeklyZoneVolume[] {
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const counts: Record<MuscleZoneId, number> = {
    pecho: 0,
    espalda: 0,
    hombros: 0,
    brazos: 0,
    piernas: 0,
    core: 0,
    cardio: 0,
    cuerpo_entero: 0,
    movilidad: 0,
  };

  for (const session of sessions) {
    if (!session.endedAt) continue;
    if (now - session.startedAt > sevenDaysMs) continue;

    for (const loggedEx of session.exercises) {
      const exMeta = exercisesMap[loggedEx.exerciseId];
      if (!exMeta || exMeta.zone === 'movilidad') continue;
      const effectiveSets = loggedEx.sets.filter(
        (s) => s.completed && s.type !== 'warmup'
      ).length;
      counts[exMeta.zone] += effectiveSets;
    }
  }

  return MUSCLE_ZONES.filter((z) => z.id !== 'movilidad').map((z) => ({
    zone: z.id,
    label: z.label,
    sets: counts[z.id],
  }));
}

export interface ExerciseProgressPoint {
  date: number;
  maxWeight: number;
  est1RM: number;
  volume: number;
}

/**
 * Devuelve la evolución cronológica (peso máximo, 1RM estimado y volumen) de un ejercicio.
 */
export function getExerciseProgressPoints(
  sessions: WorkoutSession[],
  exerciseId: string,
  trackingType?: TrackingType
): ExerciseProgressPoint[] {
  const effectiveType =
    trackingType ?? DEFAULT_EXERCISES_MAP[exerciseId]?.trackingType ?? 'weight_reps';
  if (effectiveType !== 'weight_reps') return [];

  const completed = sessions
    .filter((s) => Boolean(s.endedAt))
    .sort((a, b) => a.startedAt - b.startedAt);

  const points: ExerciseProgressPoint[] = [];

  for (const session of completed) {
    const match = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (!match) continue;
    const validSets = match.sets.filter(
      (s) => s.completed && s.weight !== null && s.reps !== null && s.type !== 'warmup'
    );
    if (validSets.length === 0) continue;

    let maxWeight = 0;
    let best1RM = 0;
    let volume = 0;

    for (const s of validSets) {
      const w = s.weight ?? 0;
      const r = s.reps ?? 0;
      if (w > maxWeight) maxWeight = w;
      const orm = estimate1RM(w, r);
      if (orm > best1RM) best1RM = orm;
      volume += w * r;
    }

    points.push({
      date: session.startedAt,
      maxWeight,
      est1RM: best1RM,
      volume: Math.round(volume),
    });
  }

  return points;
}

/**
 * Rango de repeticiones por defecto según tipo de ejercicio (para entrenamiento libre).
 */
export function getDefaultRepRange(exercise: Exercise): string {
  if (exercise.primarySubzone === 'gemelos' || exercise.pattern === 'gemelos') {
    return '12-20';
  }
  if (
    (exercise.equipment === 'barra' || exercise.isCompound) &&
    (exercise.pattern === 'sentadilla' ||
      exercise.pattern === 'bisagra_cadera' ||
      exercise.pattern === 'press_horizontal' ||
      exercise.pattern === 'press_vertical')
  ) {
    return '6-10';
  }
  if (
    exercise.pattern === 'apertura' ||
    exercise.pattern === 'elevacion_lateral' ||
    exercise.pattern === 'curl' ||
    exercise.pattern === 'extension_triceps' ||
    exercise.pattern === 'extension_pierna' ||
    exercise.pattern === 'curl_femoral' ||
    exercise.pattern === 'abdomen'
  ) {
    return '10-15';
  }
  return '8-12';
}

/**
 * Sugerencia de doble progresión basada en la última sesión del ejercicio.
 */
export function getProgressionSuggestion(
  exercise: Exercise | undefined,
  prevSets: PreviousSetData[],
  targetRepsRange?: string,
  now = Date.now()
): string | null {
  if (!exercise) return null;
  if ((exercise.trackingType ?? 'weight_reps') !== 'weight_reps') return null;

  const workingSets = prevSets.filter(
    (s) =>
      s.type !== 'warmup' &&
      s.weight !== null &&
      s.weight > 0 &&
      s.reps !== null &&
      s.reps > 0
  );
  if (workingSets.length === 0) return null;

  const maxWeight = Math.max(...workingSets.map((s) => s.weight ?? 0));
  const daysSince = (now - workingSets[0].date) / (24 * 60 * 60 * 1000);
  if (daysSince > 14) {
    return `Mantener ${maxWeight} kg (última vez hace >14 días)`;
  }

  const effectiveRange = targetRepsRange || getDefaultRepRange(exercise);
  const rangeMatch = effectiveRange.match(/(\d+)\s*[-–]\s*(\d+)/);
  const topReps = rangeMatch ? Number(rangeMatch[2]) : Number(effectiveRange) || 12;

  const topWeightSets = workingSets.filter((s) => s.weight === maxWeight);
  const allReachedTop = topWeightSets.every((s) => (s.reps ?? 0) >= topReps);
  if (allReachedTop) {
    const inc =
      exercise.equipment === 'mancuerna' || exercise.equipment === 'pesa_rusa' ? 2 : 2.5;
    return `Subir a ${maxWeight + inc} kg (tope de ${topReps} reps logrado)`;
  }

  return `Intentar +1 rep con ${maxWeight} kg`;
}

export interface WeeklyConsistencyWeek {
  weekStartMs: number;
  label: string;
  sessionsCount: number;
  goalMet: boolean;
}

/**
 * Grilla de constancia semanal (lunes a domingo) para las últimas `weeks` semanas.
 */
export function getWeeklyConsistencyGrid(
  sessions: WorkoutSession[],
  weeklyGoal = 3,
  weeksCount = 12,
  now = Date.now()
): { weeks: WeeklyConsistencyWeek[]; streakWeeks: number } {
  const goal = Math.max(1, weeklyGoal);
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0=Dom, 1=Lun
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  const currentMondayMs = d.getTime();
  const weekMs = 7 * 24 * 60 * 60 * 1000;

  const completedSessions = sessions.filter((s) => Boolean(s.endedAt));
  const weeks: WeeklyConsistencyWeek[] = [];

  for (let i = weeksCount - 1; i >= 0; i--) {
    const startMs = currentMondayMs - i * weekMs;
    const endMs = startMs + weekMs;
    const uniqueDays = new Set<string>();
    for (const s of completedSessions) {
      if (s.startedAt >= startMs && s.startedAt < endMs) {
        const dt = new Date(s.startedAt);
        uniqueDays.add(`${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`);
      }
    }
    const count = uniqueDays.size;
    const label = new Date(startMs).toLocaleDateString('es-AR', {
      day: '2-digit',
      month: '2-digit',
    });
    weeks.push({
      weekStartMs: startMs,
      label,
      sessionsCount: count,
      goalMet: count >= goal,
    });
  }

  // Racha de semanas cumplidas (si la semana actual aún no cumple, contamos desde la anterior)
  let streakWeeks = 0;
  const startIdx = weeks[weeks.length - 1]?.goalMet ? weeks.length - 1 : weeks.length - 2;
  for (let i = startIdx; i >= 0; i--) {
    if (weeks[i].goalMet) {
      streakWeeks++;
    } else {
      break;
    }
  }

  return { weeks, streakWeeks };
}
