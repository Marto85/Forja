import type { Exercise, MuscleZoneId, TrackingType, WorkoutSession } from '../types/workout';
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
