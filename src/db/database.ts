import Dexie, { type Table } from 'dexie';
import type {
  AppSettings,
  Exercise,
  PreviousSetData,
  Routine,
  WorkoutSession,
} from '../types/workout';
import { DEFAULT_EXERCISES } from '../data/exercises';

export interface ExerciseStatsRecord {
  exerciseId: string;
  lastSessionId: string;
  lastStartedAt: number;
  previousSets: PreviousSetData[];
  bestWeight: number;
  updatedAt: number;
}

export class ForjaDB extends Dexie {
  exercises!: Table<Exercise, string>;
  routines!: Table<Routine, string>;
  sessions!: Table<WorkoutSession, string>;
  exerciseStats!: Table<ExerciseStatsRecord, string>;

  constructor(dbName = 'ForjaDB') {
    super(dbName);
    this.version(1).stores({
      exercises: 'id, name, zone, primarySubzone, equipment, isCustom',
      routines: 'id, name, updatedAt',
      sessions: 'id, startedAt, endedAt, routineId',
    });
    this.version(2).stores({
      exercises: 'id, name, zone, primarySubzone, equipment, isCustom',
      routines: 'id, name, updatedAt',
      sessions: 'id, startedAt, endedAt, routineId',
      exerciseStats: 'exerciseId, updatedAt',
    });
  }
}

export const db = new ForjaDB();

export const STARTER_ROUTINES: Routine[] = [
  {
    id: 'routine-torso-base',
    name: 'Torso Completo (Pecho + Espalda + Hombros)',
    description: 'Rutina equilibrada combinando empujes y tracciones.',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    items: [
      { id: 'ri-1', exerciseId: 'ex-press-pecho-maquina', targetSets: 3, targetReps: '8-12', restSeconds: 120 },
      { id: 'ri-2', exerciseId: 'ex-jalon-pecho-polea', targetSets: 3, targetReps: '10-12', restSeconds: 120 },
      { id: 'ri-3', exerciseId: 'ex-vuelos-laterales-polea', targetSets: 3, targetReps: '12-15', restSeconds: 90 },
      { id: 'ri-4', exerciseId: 'ex-remo-polea-baja', targetSets: 3, targetReps: '10-12', restSeconds: 120 },
      { id: 'ri-5', exerciseId: 'ex-curl-polea-baja', targetSets: 2, targetReps: '10-14', restSeconds: 90 },
      { id: 'ri-6', exerciseId: 'ex-extension-triceps-polea', targetSets: 2, targetReps: '10-14', restSeconds: 90 },
    ],
  },
  {
    id: 'routine-piernas-base',
    name: 'Piernas Completo',
    description: 'Cuádriceps, isquiotibiales, glúteos y gemelos.',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    items: [
      { id: 'ri-7', exerciseId: 'ex-prensa-45', targetSets: 3, targetReps: '8-12', restSeconds: 150 },
      { id: 'ri-8', exerciseId: 'ex-camilla-femoral-acostado', targetSets: 3, targetReps: '10-12', restSeconds: 120 },
      { id: 'ri-9', exerciseId: 'ex-sillon-cuadriceps', targetSets: 3, targetReps: '12-15', restSeconds: 90 },
      { id: 'ri-10', exerciseId: 'ex-abduccion-maquina', targetSets: 3, targetReps: '12-15', restSeconds: 90 },
      { id: 'ri-11', exerciseId: 'ex-gemelos-maquina-pie', targetSets: 3, targetReps: '12-16', restSeconds: 60 },
    ],
  },
];

export const DEFAULT_EXERCISES_MAP: Record<string, Exercise> = Object.fromEntries(
  DEFAULT_EXERCISES.map((ex) => [ex.id, ex])
);

export const RETIRED_EXERCISE_IDS = ['ex-hip-thrust-smith'] as const;

export async function migrateLegacyKinetixDBIfNeeded(
  database: ForjaDB = db,
  legacyDbName = 'KinetixDB'
): Promise<boolean> {
  try {
    const [routineCount, sessionCount] = await Promise.all([
      database.routines.count(),
      database.sessions.count(),
    ]);
    if (routineCount > 0 || sessionCount > 0) return false;

    if (typeof indexedDB !== 'undefined' && typeof indexedDB.databases === 'function') {
      const dbs = await indexedDB.databases();
      if (!dbs.some((info) => info.name === legacyDbName)) {
        return false;
      }
    }

    const legacy = new ForjaDB(legacyDbName);
    try {
      const [legacyEx, legacyRt, legacySs] = await Promise.all([
        legacy.exercises.toArray(),
        legacy.routines.toArray(),
        legacy.sessions.toArray(),
      ]);
      const hasCustomOrNotes = legacyEx.some((e) => e.isCustom || Boolean(e.pinnedNote));
      if (legacyRt.length === 0 && legacySs.length === 0 && !hasCustomOrNotes) {
        return false;
      }

      if (legacyEx.length > 0) await database.exercises.bulkPut(legacyEx);
      if (legacyRt.length > 0) await database.routines.bulkPut(legacyRt);
      if (legacySs.length > 0) await database.sessions.bulkPut(legacySs);
      legacy.close();
      if (typeof indexedDB !== 'undefined' && typeof indexedDB.deleteDatabase === 'function') {
        indexedDB.deleteDatabase(legacyDbName);
      }
      return true;
    } finally {
      legacy.close();
    }
  } catch {
    return false;
  }
}

function hasExerciseCatalogChanged(cur: Exercise, def: Exercise): boolean {
  return (
    cur.name !== def.name ||
    cur.zone !== def.zone ||
    cur.primarySubzone !== def.primarySubzone ||
    cur.equipment !== def.equipment ||
    cur.equipmentTag !== def.equipmentTag ||
    cur.pattern !== def.pattern ||
    cur.trackingType !== def.trackingType ||
    cur.mediaFolder !== def.mediaFolder ||
    Boolean(cur.unilateral) !== Boolean(def.unilateral) ||
    Boolean(cur.isCompound) !== Boolean(def.isCompound) ||
    JSON.stringify(cur.aliases ?? []) !== JSON.stringify(def.aliases ?? []) ||
    JSON.stringify(cur.secondarySubzones) !== JSON.stringify(def.secondarySubzones) ||
    JSON.stringify(cur.instructions) !== JSON.stringify(def.instructions)
  );
}

export async function seedDatabaseIfNeeded(database: ForjaDB = db): Promise<void> {
  if (database.name === 'ForjaDB') {
    await migrateLegacyKinetixDBIfNeeded(database);
  }

  const existing = await database.exercises.toArray();
  if (existing.length === 0) {
    await database.exercises.bulkPut(DEFAULT_EXERCISES);
  } else {
    const existingMap = new Map(existing.map((e) => [e.id, e]));
    const toUpdate: Exercise[] = [];
    for (const def of DEFAULT_EXERCISES) {
      const cur = existingMap.get(def.id);
      if (!cur) {
        toUpdate.push(def);
      } else if (hasExerciseCatalogChanged(cur, def)) {
        toUpdate.push({
          ...def,
          pinnedNote: cur.pinnedNote,
        });
      }
    }
    if (toUpdate.length > 0) {
      await database.exercises.bulkPut(toUpdate);
    }

    // Limpiar ejercicios retirados del catálogo que no tengan rutinas ni sesiones asociadas
    const retiredCandidates = existing.filter(
      (cur) =>
        !cur.isCustom &&
        (!DEFAULT_EXERCISES_MAP[cur.id] ||
          (RETIRED_EXERCISE_IDS as readonly string[]).includes(cur.id))
    );
    if (retiredCandidates.length > 0) {
      const [allRoutines, allSessions] = await Promise.all([
        database.routines.toArray(),
        database.sessions.toArray(),
      ]);
      const referencedIds = new Set<string>();
      for (const r of allRoutines) {
        for (const item of r.items) referencedIds.add(item.exerciseId);
      }
      for (const s of allSessions) {
        for (const ex of s.exercises) referencedIds.add(ex.exerciseId);
      }
      const toDelete = retiredCandidates
        .map((c) => c.id)
        .filter((id) => !referencedIds.has(id));
      if (toDelete.length > 0) {
        await database.exercises.bulkDelete(toDelete);
      }
    }
  }
  const routineCount = await database.routines.count();
  if (routineCount === 0) {
    await database.routines.bulkPut(STARTER_ROUTINES);
  }
  const statsCount = await database.exerciseStats.count();
  if (statsCount === 0 && (await database.sessions.count()) > 0) {
    await rebuildExerciseStats(database);
  }
}

/**
 * Reconstruye la tabla resumen de estadísticas por ejercicio a partir de las sesiones finalizadas.
 */
export async function rebuildExerciseStats(
  database: ForjaDB = db,
  onlyExerciseIds?: string[]
): Promise<void> {
  const targetSet = onlyExerciseIds ? new Set(onlyExerciseIds) : null;
  const completedSessions = await database.sessions
    .orderBy('startedAt')
    .reverse()
    .filter((s) => Boolean(s.endedAt))
    .toArray();

  const statsMap = new Map<string, ExerciseStatsRecord>();
  const now = Date.now();

  for (const session of completedSessions) {
    for (const ex of session.exercises) {
      if (targetSet && !targetSet.has(ex.exerciseId)) continue;
      const completedSets = ex.sets.filter((s) => s.completed);
      if (completedSets.length === 0) continue;

      let maxWeightInSession = 0;
      for (const s of completedSets) {
        if (s.weight !== null && s.weight > maxWeightInSession) {
          maxWeightInSession = s.weight;
        }
      }

      const existing = statsMap.get(ex.exerciseId);
      if (!existing) {
        statsMap.set(ex.exerciseId, {
          exerciseId: ex.exerciseId,
          lastSessionId: session.id,
          lastStartedAt: session.startedAt,
          previousSets: completedSets.map((set) => ({
            type: set.type,
            weight: set.weight,
            reps: set.reps,
            durationSec: set.durationSec ?? null,
            distanceKm: set.distanceKm ?? null,
            date: session.startedAt,
          })),
          bestWeight: maxWeightInSession,
          updatedAt: now,
        });
      } else if (maxWeightInSession > existing.bestWeight) {
        existing.bestWeight = maxWeightInSession;
      }
    }
  }

  if (targetSet) {
    const toDelete = Array.from(targetSet).filter((id) => !statsMap.has(id));
    await database.transaction('rw', database.exerciseStats, async () => {
      if (toDelete.length > 0) await database.exerciseStats.bulkDelete(toDelete);
      if (statsMap.size > 0) await database.exerciseStats.bulkPut(Array.from(statsMap.values()));
    });
  } else {
    await database.transaction('rw', database.exerciseStats, async () => {
      await database.exerciseStats.clear();
      if (statsMap.size > 0) await database.exerciseStats.bulkPut(Array.from(statsMap.values()));
    });
  }
}

/**
 * Actualiza en O(1) las estadísticas cacheadas al finalizar una sesión.
 */
export async function updateExerciseStatsForSession(
  session: WorkoutSession,
  database: ForjaDB = db
): Promise<void> {
  if (!session.endedAt) return;
  const now = Date.now();
  const updates: ExerciseStatsRecord[] = [];

  for (const ex of session.exercises) {
    const completedSets = ex.sets.filter((s) => s.completed);
    if (completedSets.length === 0) continue;

    let sessionBest = 0;
    for (const s of completedSets) {
      if (s.weight !== null && s.weight > sessionBest) {
        sessionBest = s.weight;
      }
    }

    const prev = await database.exerciseStats.get(ex.exerciseId);
    const isNewer = !prev || session.startedAt >= prev.lastStartedAt;
    updates.push({
      exerciseId: ex.exerciseId,
      lastSessionId: isNewer ? session.id : prev.lastSessionId,
      lastStartedAt: isNewer ? session.startedAt : prev.lastStartedAt,
      previousSets: isNewer
        ? completedSets.map((set) => ({
            type: set.type,
            weight: set.weight,
            reps: set.reps,
            durationSec: set.durationSec ?? null,
            distanceKm: set.distanceKm ?? null,
            date: session.startedAt,
          }))
        : prev.previousSets,
      bestWeight: Math.max(prev?.bestWeight ?? 0, sessionBest),
      updatedAt: now,
    });
  }

  if (updates.length > 0) {
    await database.exerciseStats.bulkPut(updates);
  }
}

/**
 * Busca la última sesión finalizada donde se realizó el ejercicio indicado
 * y devuelve los datos de cada serie (peso, repeticiones) para la columna "Anterior".
 */
export async function getPreviousSetsForExercise(
  exerciseId: string,
  database: ForjaDB = db
): Promise<PreviousSetData[]> {
  const cached = await database.exerciseStats.get(exerciseId);
  if (cached) return cached.previousSets;

  const completedSessions = await database.sessions
    .orderBy('startedAt')
    .reverse()
    .filter((s) => Boolean(s.endedAt))
    .toArray();

  for (const session of completedSessions) {
    const match = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (match) {
      const completedSets = match.sets.filter((set) => set.completed);
      if (completedSets.length > 0) {
        return completedSets.map((set) => ({
          type: set.type,
          weight: set.weight,
          reps: set.reps,
          durationSec: set.durationSec ?? null,
          distanceKm: set.distanceKm ?? null,
          date: session.startedAt,
        }));
      }
    }
  }
  return [];
}

/**
 * Calcula el mayor peso registrado anteriormente para un ejercicio (para detectar PRs).
 */
export async function getBestWeightForExercise(
  exerciseId: string,
  excludeSessionId?: string,
  database: ForjaDB = db
): Promise<number> {
  const exMeta = (await database.exercises.get(exerciseId)) ?? DEFAULT_EXERCISES_MAP[exerciseId];
  const trackingType = exMeta?.trackingType ?? 'weight_reps';
  if (trackingType !== 'weight_reps') return 0;

  const cached = await database.exerciseStats.get(exerciseId);
  if (cached && (!excludeSessionId || cached.lastSessionId !== excludeSessionId)) {
    return cached.bestWeight;
  }

  const completedSessions = await database.sessions
    .filter((s) => Boolean(s.endedAt) && s.id !== excludeSessionId)
    .toArray();

  let best = 0;
  for (const session of completedSessions) {
    const ex = session.exercises.find((e) => e.exerciseId === exerciseId);
    if (!ex) continue;
    for (const set of ex.sets) {
      if (set.completed && set.weight !== null && set.weight > best) {
        best = set.weight;
      }
    }
  }
  return best;
}

export function calculateSessionVolume(
  session: WorkoutSession,
  exercisesMap: Record<string, Exercise> = DEFAULT_EXERCISES_MAP
): number {
  let total = 0;
  for (const ex of session.exercises) {
    const meta = exercisesMap[ex.exerciseId] ?? DEFAULT_EXERCISES_MAP[ex.exerciseId];
    const trackingType = meta?.trackingType ?? 'weight_reps';
    if (trackingType !== 'weight_reps') continue;

    for (const set of ex.sets) {
      if (set.completed && set.weight !== null && set.reps !== null) {
        total += set.weight * set.reps;
      }
    }
  }
  return Math.round(total);
}

export async function exportDatabaseBackup(
  database: ForjaDB = db,
  settings?: AppSettings
): Promise<string> {
  const [exercises, routines, sessions] = await Promise.all([
    database.exercises.toArray(),
    database.routines.toArray(),
    database.sessions.toArray(),
  ]);
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...(settings ? { settings } : {}),
      exercises,
      routines,
      sessions,
    },
    null,
    2
  );
}

export async function importDatabaseBackup(
  jsonText: string,
  database: ForjaDB = db
): Promise<{ exercises: number; routines: number; sessions: number; settings?: AppSettings }> {
  const parsed = JSON.parse(jsonText) as {
    version?: number;
    settings?: AppSettings;
    exercises?: Exercise[];
    routines?: Routine[];
    sessions?: WorkoutSession[];
  };
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Archivo de respaldo inválido.');
  }
  if (!('exercises' in parsed) && !('routines' in parsed) && !('sessions' in parsed)) {
    throw new Error('El archivo no contiene datos válidos de Forja.');
  }

  const exercises = Array.isArray(parsed.exercises)
    ? parsed.exercises.filter((e) => e && typeof e.id === 'string' && typeof e.name === 'string')
    : [];
  const routines = Array.isArray(parsed.routines)
    ? parsed.routines.filter((r) => r && typeof r.id === 'string' && Array.isArray(r.items))
    : [];
  const sessions = Array.isArray(parsed.sessions)
    ? parsed.sessions.filter((s) => s && typeof s.id === 'string' && Array.isArray(s.exercises))
    : [];

  if (exercises.length === 0 && routines.length === 0 && sessions.length === 0) {
    throw new Error('No se encontraron registros válidos para importar.');
  }

  await database.transaction('rw', database.exercises, database.routines, database.sessions, async () => {
    if (exercises.length > 0) await database.exercises.bulkPut(exercises);
    if (routines.length > 0) await database.routines.bulkPut(routines);
    if (sessions.length > 0) await database.sessions.bulkPut(sessions);
  });
  if (sessions.length > 0) {
    await rebuildExerciseStats(database);
  }

  return {
    exercises: exercises.length,
    routines: routines.length,
    sessions: sessions.length,
    ...(parsed.settings && typeof parsed.settings === 'object' ? { settings: parsed.settings } : {}),
  };
}
