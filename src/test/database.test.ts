import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  ForjaDB,
  seedDatabaseIfNeeded,
  getPreviousSetsForExercise,
  getBestWeightForExercise,
  calculateSessionVolume,
  exportDatabaseBackup,
  importDatabaseBackup,
  migrateLegacyKinetixDBIfNeeded,
  updateExerciseStatsForSession,
  rebuildExerciseStats,
} from '../db/database';
import { getExerciseProgressPoints } from '../utils/fitnessMetrics';
import { DEFAULT_EXERCISES } from '../data/exercises';
import { EQUIPMENT_OPTIONS, MUSCLE_ZONES } from '../data/muscleHierarchy';
import type { WorkoutSession } from '../types/workout';

describe('Forja Database & Catalog', () => {
  let testDb: ForjaDB;

  beforeEach(async () => {
    testDb = new ForjaDB(`TestDB-${Math.random()}`);
    await seedDatabaseIfNeeded(testDb);
  });

  it('agrupa correctamente las subdivisiones de Piernas y demás zonas', () => {
    const piernas = MUSCLE_ZONES.find((z) => z.id === 'piernas');
    expect(piernas).toBeDefined();
    const subIds = piernas!.subzones.map((s) => s.id);
    expect(subIds).toEqual(
      expect.arrayContaining([
        'cuadriceps',
        'isquiotibiales',
        'gluteos',
        'gemelos',
        'aductores_abductores',
      ])
    );

    for (const ex of DEFAULT_EXERCISES) {
      if (ex.zone === 'movilidad') {
        const subExists = MUSCLE_ZONES.some((z) =>
          z.subzones.some((s) => s.id === ex.primarySubzone)
        );
        expect(subExists).toBe(true);
      } else {
        const zone = MUSCLE_ZONES.find((z) => z.id === ex.zone);
        expect(zone).toBeDefined();
        expect(zone!.subzones.some((s) => s.id === ex.primarySubzone)).toBe(true);
      }
    }
  });

  it('siembra ejercicios y rutinas iniciales en IndexedDB', async () => {
    const exCount = await testDb.exercises.count();
    const rtCount = await testDb.routines.count();
    expect(exCount).toBe(DEFAULT_EXERCISES.length);
    expect(rtCount).toBeGreaterThanOrEqual(2);
  });

  it('recupera la última marca ("Anterior") y el mejor peso histórico', async () => {
    const olderSession: WorkoutSession = {
      id: 's-1',
      name: 'Día 1',
      startedAt: 1000,
      endedAt: 2000,
      exercises: [
        {
          id: 'le-1',
          exerciseId: 'ex-prensa-45',
          restSeconds: 120,
          sets: [
            { id: 'st-1', setNumber: 1, type: 'normal', weight: 120, reps: 10, completed: true },
            { id: 'st-2', setNumber: 2, type: 'normal', weight: 140, reps: 8, completed: true },
          ],
        },
      ],
    };

    const newerSession: WorkoutSession = {
      id: 's-2',
      name: 'Día 2',
      startedAt: 5000,
      endedAt: 6000,
      exercises: [
        {
          id: 'le-2',
          exerciseId: 'ex-prensa-45',
          restSeconds: 120,
          sets: [
            { id: 'st-3', setNumber: 1, type: 'normal', weight: 130, reps: 10, completed: true },
            { id: 'st-4', setNumber: 2, type: 'normal', weight: 130, reps: 10, completed: false },
          ],
        },
      ],
    };

    await testDb.sessions.bulkPut([olderSession, newerSession]);

    const prev = await getPreviousSetsForExercise('ex-prensa-45', testDb);
    expect(prev).toHaveLength(1);
    expect(prev[0]).toMatchObject({ weight: 130, reps: 10 });

    const best = await getBestWeightForExercise('ex-prensa-45', undefined, testDb);
    expect(best).toBe(140);
  });

  it('calcula correctamente el volumen total de una sesión', () => {
    const session: WorkoutSession = {
      id: 's-vol',
      name: 'Volumen',
      startedAt: 1000,
      endedAt: 2000,
      exercises: [
        {
          id: 'le-1',
          exerciseId: 'ex-press-banca-barra',
          restSeconds: 120,
          sets: [
            { id: '1', setNumber: 1, type: 'normal', weight: 60, reps: 10, completed: true }, // 600
            { id: '2', setNumber: 2, type: 'normal', weight: 65, reps: 8, completed: true }, // 520
            { id: '3', setNumber: 3, type: 'normal', weight: 70, reps: 6, completed: false }, // no cuenta
          ],
        },
      ],
    };
    expect(calculateSessionVolume(session)).toBe(1120);
  });

  it('exporta e importa respaldos JSON sin pérdida de datos', async () => {
    const json = await exportDatabaseBackup(testDb);
    const freshDb = new ForjaDB(`ImportDB-${Math.random()}`);
    const result = await importDatabaseBackup(json, freshDb);

    expect(result.exercises).toBe(DEFAULT_EXERCISES.length);
    expect(await freshDb.exercises.count()).toBe(DEFAULT_EXERCISES.length);
  });

  it('rechaza un archivo de respaldo JSON inválido', async () => {
    await expect(importDatabaseBackup('{invalid json', testDb)).rejects.toThrow();
    await expect(importDatabaseBackup(JSON.stringify({ foo: 'bar' }), testDb)).rejects.toThrow();
  });

  it('verifica integridad del catálogo: IDs únicos, 6 equipos, fotos WebP únicas existentes en disco', () => {
    const ids = new Set<string>();
    const names = new Set<string>();
    const folders = new Set<string>();
    const validEquip = new Set(EQUIPMENT_OPTIONS.map((e) => e.id));

    expect(DEFAULT_EXERCISES.length).toBeGreaterThanOrEqual(170);

    for (const ex of DEFAULT_EXERCISES) {
      expect(ids.has(ex.id)).toBe(false);
      ids.add(ex.id);
      expect(names.has(ex.name)).toBe(false);
      names.add(ex.name);

      expect(validEquip.has(ex.equipment)).toBe(true);
      expect(ex.name.includes('/')).toBe(false);
      expect((ex.name.match(/\(/g) ?? []).length).toBeLessThanOrEqual(1);
      if (ex.zone !== 'movilidad') {
        expect(ex.name.endsWith(')')).toBe(true);
      }
      expect(ex.instructions.length).toBeGreaterThanOrEqual(3);
      expect(ex.secondarySubzones.length).toBeGreaterThan(0);
      expect(ex.aliases && ex.aliases.length > 0).toBe(true);

      if (ex.mediaFolder) {
        expect(folders.has(ex.mediaFolder)).toBe(false);
        folders.add(ex.mediaFolder);

        const dir = path.resolve('public/exercises', ex.mediaFolder);
        expect(fs.existsSync(path.join(dir, '0.webp'))).toBe(true);
        expect(fs.existsSync(path.join(dir, '1.webp'))).toBe(true);
        expect(fs.existsSync(path.join(dir, 'thumb.webp'))).toBe(true);
      }
    }
  });

  it('excluye ejercicios de cardio y tiempo del volumen, PR y 1RM', async () => {
    const cardioEx = DEFAULT_EXERCISES.find((e) => e.trackingType === 'duration_distance');
    const timeEx = DEFAULT_EXERCISES.find((e) => e.trackingType === 'time');
    expect(cardioEx).toBeDefined();
    expect(timeEx).toBeDefined();

    const session: WorkoutSession = {
      id: 's-mixed',
      name: 'Mixta',
      startedAt: 1000,
      endedAt: 5000,
      exercises: [
        {
          id: 'le-press',
          exerciseId: 'ex-press-banca-barra',
          restSeconds: 120,
          sets: [{ id: 'st-1', setNumber: 1, type: 'normal', weight: 80, reps: 10, completed: true }],
        },
        {
          id: 'le-cardio',
          exerciseId: cardioEx!.id,
          restSeconds: 60,
          sets: [
            {
              id: 'st-2',
              setNumber: 1,
              type: 'normal',
              weight: null,
              reps: null,
              durationSec: 1800,
              distanceKm: 5.5,
              completed: true,
            },
          ],
        },
        {
          id: 'le-time',
          exerciseId: timeEx!.id,
          restSeconds: 60,
          sets: [
            {
              id: 'st-3',
              setNumber: 1,
              type: 'normal',
              weight: 10,
              reps: null,
              durationSec: 60,
              completed: true,
            },
          ],
        },
      ],
    };

    expect(calculateSessionVolume(session)).toBe(800);
    await testDb.sessions.put(session);
    expect(await getBestWeightForExercise(cardioEx!.id, undefined, testDb)).toBe(0);
    expect(await getBestWeightForExercise(timeEx!.id, undefined, testDb)).toBe(0);
    expect(getExerciseProgressPoints([session], cardioEx!.id)).toEqual([]);
    expect(getExerciseProgressPoints([session], timeEx!.id)).toEqual([]);
  });

  it('elimina ejercicios retirados sin historial al sincronizar el catálogo', async () => {
    await testDb.exercises.put({
      ...DEFAULT_EXERCISES[0],
      id: 'ex-hip-thrust-smith',
      name: 'Hip Thrust en Smith (retirado)',
      isCustom: false,
    });
    expect(await testDb.exercises.get('ex-hip-thrust-smith')).toBeDefined();

    await seedDatabaseIfNeeded(testDb);
    expect(await testDb.exercises.get('ex-hip-thrust-smith')).toBeUndefined();
  });

  it('migra datos desde KinetixDB legado hacia ForjaDB si está vacío', async () => {
    const legacyName = `LegacyKinetix-${Math.random()}`;
    const legacyDb = new ForjaDB(legacyName);
    await legacyDb.routines.put({
      id: 'rt-legacy',
      name: 'Rutina Legada',
      items: [],
      createdAt: 1000,
      updatedAt: 1000,
    });
    legacyDb.close();

    const targetDb = new ForjaDB(`TargetForja-${Math.random()}`);
    const migrated = await migrateLegacyKinetixDBIfNeeded(targetDb, legacyName);
    expect(migrated).toBe(true);
    expect(await targetDb.routines.get('rt-legacy')).toMatchObject({ name: 'Rutina Legada' });
    targetDb.close();
  });

  it('exporta e importa ajustes opcionales en el respaldo JSON', async () => {
    const json = await exportDatabaseBackup(testDb, {
      defaultRestSeconds: 120,
      soundEnabled: false,
      defaultBarWeight: 15,
    });
    const freshDb = new ForjaDB(`SettingsImportDB-${Math.random()}`);
    const res = await importDatabaseBackup(json, freshDb);
    expect(res.settings).toMatchObject({
      defaultRestSeconds: 120,
      soundEnabled: false,
      defaultBarWeight: 15,
    });
    freshDb.close();
  });

  it('mantiene sincronizada la tabla exerciseStats y reconstruye al borrar o sembrar', async () => {
    const s1: WorkoutSession = {
      id: 'stat-s1',
      name: 'Sesión 1',
      startedAt: 1000,
      endedAt: 2000,
      exercises: [
        {
          id: 'le-1',
          exerciseId: 'ex-press-banca-barra',
          restSeconds: 90,
          sets: [{ id: 'st-1', setNumber: 1, type: 'normal', weight: 90, reps: 5, completed: true }],
        },
      ],
    };
    const s2: WorkoutSession = {
      id: 'stat-s2',
      name: 'Sesión 2',
      startedAt: 3000,
      endedAt: 4000,
      exercises: [
        {
          id: 'le-2',
          exerciseId: 'ex-press-banca-barra',
          restSeconds: 90,
          sets: [{ id: 'st-2', setNumber: 1, type: 'normal', weight: 80, reps: 8, completed: true }],
        },
      ],
    };

    await testDb.sessions.bulkPut([s1, s2]);
    await updateExerciseStatsForSession(s1, testDb);
    await updateExerciseStatsForSession(s2, testDb);

    const record = await testDb.exerciseStats.get('ex-press-banca-barra');
    expect(record?.bestWeight).toBe(90);
    expect(record?.previousSets[0]?.weight).toBe(80);
    expect(await getBestWeightForExercise('ex-press-banca-barra', undefined, testDb)).toBe(90);

    await testDb.sessions.delete('stat-s1');
    await rebuildExerciseStats(testDb, ['ex-press-banca-barra']);
    expect(await getBestWeightForExercise('ex-press-banca-barra', undefined, testDb)).toBe(80);
  });
});
