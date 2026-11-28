import Dexie, { type Table } from 'dexie';
import type {
  Exercise,
  PreviousSetData,
  Routine,
  WorkoutSession,
} from '../types/workout';
import { DEFAULT_EXERCISES } from '../data/exercises';

export class KinetixDB extends Dexie {
  exercises!: Table<Exercise, string>;
  routines!: Table<Routine, string>;
  sessions!: Table<WorkoutSession, string>;

  constructor(dbName = 'KinetixDB') {
    super(dbName);
    this.version(1).stores({
      exercises: 'id, name, zone, primarySubzone, equipment, isCustom',
      routines: 'id, name, updatedAt',
      sessions: 'id, startedAt, endedAt, routineId',
    });
  }
}

export const db = new KinetixDB();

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

export async function seedDatabaseIfNeeded(database: KinetixDB = db): Promise<void> {
  const existing = await database.exercises.toArray();
  if (existing.length === 0) {
    await database.exercises.bulkPut(DEFAULT_EXERCISES);
  } else {
    // Sincronizar mediaFolder en ejercicios precargados existentes sin pisar notas ni custom
    const existingMap = new Map(existing.map((e) => [e.id, e]));
    const toUpdate: Exercise[] = [];
    for (const def of DEFAULT_EXERCISES) {
      const cur = existingMap.get(def.id);
      if (!cur) {
        toUpdate.push(def);
      } else if (def.mediaFolder && cur.mediaFolder !== def.mediaFolder) {
        toUpdate.push({ ...cur, mediaFolder: def.mediaFolder });
      }
    }
    if (toUpdate.length > 0) {
      await database.exercises.bulkPut(toUpdate);
    }
  }
  const routineCount = await database.routines.count();
  if (routineCount === 0) {
    await database.routines.bulkPut(STARTER_ROUTINES);
  }
}

/**
 * Busca la última sesión finalizada donde se realizó el ejercicio indicado
 * y devuelve los datos de cada serie (peso, repeticiones) para la columna "Anterior".
 */
export async function getPreviousSetsForExercise(
  exerciseId: string,
  database: KinetixDB = db
): Promise<PreviousSetData[]> {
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
          weight: set.weight,
          reps: set.reps,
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
  database: KinetixDB = db
): Promise<number> {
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

export function calculateSessionVolume(session: WorkoutSession): number {
  let total = 0;
  for (const ex of session.exercises) {
    for (const set of ex.sets) {
      if (set.completed && set.weight !== null && set.reps !== null) {
        total += set.weight * set.reps;
      }
    }
  }
  return Math.round(total);
}

export async function exportDatabaseBackup(database: KinetixDB = db): Promise<string> {
  const [exercises, routines, sessions] = await Promise.all([
    database.exercises.toArray(),
    database.routines.toArray(),
    database.sessions.toArray(),
  ]);
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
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
  database: KinetixDB = db
): Promise<{ exercises: number; routines: number; sessions: number }> {
  const parsed = JSON.parse(jsonText) as {
    version?: number;
    exercises?: Exercise[];
    routines?: Routine[];
    sessions?: WorkoutSession[];
  };
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Archivo de respaldo inválido.');
  }
  if (!('exercises' in parsed) && !('routines' in parsed) && !('sessions' in parsed)) {
    throw new Error('El archivo no contiene datos válidos de Kinetix.');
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

  return {
    exercises: exercises.length,
    routines: routines.length,
    sessions: sessions.length,
  };
}
