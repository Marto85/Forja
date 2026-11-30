import React, { useEffect, useMemo, useState } from 'react';
import { Dumbbell, History, BookOpen, Settings } from 'lucide-react';
import type { AppSettings, Exercise, LoggedExercise, Routine, WorkoutSession } from './types/workout';
import {
  db,
  exportDatabaseBackup,
  importDatabaseBackup,
  rebuildExerciseStats,
  seedDatabaseIfNeeded,
  updateExerciseStatsForSession,
} from './db/database';
import { ActiveWorkoutView } from './components/ActiveWorkoutView';
import { ExerciseDetailModal } from './components/ExerciseDetailModal';
import { ExercisePickerModal } from './components/ExercisePickerModal';
import { RoutineBuilderModal } from './components/RoutineBuilderModal';
import { ConfirmModal } from './components/ConfirmModal';
import { WorkoutSummaryModal } from './components/WorkoutSummaryModal';
import { TrainView } from './components/TrainView';
import { ExercisesLibraryView } from './components/ExercisesLibraryView';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import {
  APP_BUILD_ID,
  cleanupOutdatedMediaCaches,
  getAllExerciseMediaUrls,
  getOfflineMediaCount,
  isServiceWorkerControlling,
  syncAppVersion,
  warmOfflineMediaCache,
  type OfflineMediaStatus,
} from './utils/offlineMediaCache';

type TabId = 'train' | 'exercises' | 'history' | 'settings';

const ACTIVE_SESSION_STORAGE_KEY = 'forja_active_session_v1';
const SETTINGS_STORAGE_KEY = 'forja_settings_v1';
const SYNC_TARGET_BUILD_KEY = 'forja_sync_prev_build_v1';

const LEGACY_LOCAL_STORAGE_PAIRS: ReadonlyArray<[string, string]> = [
  ['kinetix_active_session_v1', ACTIVE_SESSION_STORAGE_KEY],
  ['kinetix_settings_v1', SETTINGS_STORAGE_KEY],
  ['kinetix_rest_end_v1', 'forja_rest_end_v1'],
];

function migrateLegacyLocalStorage(): void {
  try {
    for (const [legacyKey, nextKey] of LEGACY_LOCAL_STORAGE_PAIRS) {
      if (localStorage.getItem(nextKey) === null) {
        const legacyVal = localStorage.getItem(legacyKey);
        if (legacyVal !== null) {
          localStorage.setItem(nextKey, legacyVal);
        }
      }
    }
  } catch {
    // ignore storage errors
  }
}

migrateLegacyLocalStorage();

const DEFAULT_SETTINGS: AppSettings = {
  defaultRestSeconds: 90,
  soundEnabled: true,
  defaultBarWeight: 20,
};

function loadValidatedActiveSession(): WorkoutSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    const candidate =
      parsed && typeof parsed === 'object' && 'version' in parsed && 'session' in parsed
        ? (parsed as { version: number; session: unknown }).session
        : parsed;

    if (
      candidate &&
      typeof candidate === 'object' &&
      typeof (candidate as WorkoutSession).id === 'string' &&
      typeof (candidate as WorkoutSession).startedAt === 'number' &&
      Array.isArray((candidate as WorkoutSession).exercises)
    ) {
      return candidate as WorkoutSession;
    }
    return null;
  } catch {
    return null;
  }
}

function loadAppSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      defaultRestSeconds:
        typeof parsed.defaultRestSeconds === 'number' ? parsed.defaultRestSeconds : 90,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      defaultBarWeight:
        typeof parsed.defaultBarWeight === 'number' ? parsed.defaultBarWeight : 20,
      lastBackupAt: typeof parsed.lastBackupAt === 'string' ? parsed.lastBackupAt : undefined,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function App() {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('train');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);

  const [activeSession, setActiveSession] = useState<WorkoutSession | null>(loadValidatedActiveSession);
  const [settings, setSettings] = useState<AppSettings>(loadAppSettings);
  const [completedSummary, setCompletedSummary] = useState<WorkoutSession | null>(null);

  const isStandalone = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
      (navigator as unknown as { standalone?: boolean }).standalone === true
    );
  }, []);

  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);
  const [storagePersisted, setStoragePersisted] = useState<boolean | null>(null);
  const [syncingApp, setSyncingApp] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(() => {
    try {
      const prevBuild = sessionStorage.getItem(SYNC_TARGET_BUILD_KEY);
      if (prevBuild) {
        sessionStorage.removeItem(SYNC_TARGET_BUILD_KEY);
        if (APP_BUILD_ID !== 'dev' && prevBuild === APP_BUILD_ID) {
          return 'No se pudo aplicar la actualización.';
        }
      }
    } catch {
      // Ignore storage errors
    }
    return null;
  });
  const [updateAvailable, setUpdateAvailable] = useState(false);

  const checkOrRequestStoragePersistence = async (): Promise<boolean | null> => {
    if (!('storage' in navigator)) return null;
    try {
      if (typeof navigator.storage.persisted === 'function') {
        const already = await navigator.storage.persisted();
        if (already) return true;
      }
      if (typeof navigator.storage.persist === 'function') {
        return await navigator.storage.persist();
      }
      return null;
    } catch {
      return false;
    }
  };

  const requestStoragePersistence = async () => {
    const granted = await checkOrRequestStoragePersistence();
    if (granted !== null) setStoragePersisted(granted);
  };

  const [inspectedExercise, setInspectedExercise] = useState<Exercise | null>(null);
  const [pickerCallback, setPickerCallback] = useState<((exList: Exercise[]) => void) | null>(null);
  const [editingRoutine, setEditingRoutine] = useState<Routine | 'new' | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [offlineMedia, setOfflineMedia] = useState<OfflineMediaStatus>({
    cached: 0,
    total: 0,
    downloading: false,
    swActive: false,
  });

  useEffect(() => {
    try {
      if (activeSession) {
        localStorage.setItem(
          ACTIVE_SESSION_STORAGE_KEY,
          JSON.stringify({ version: 1, session: activeSession })
        );
      } else {
        localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignorar errores de storage
    }
  }, [activeSession]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignorar errores de storage
    }
  }, [settings]);

  const loadAll = async () => {
    await seedDatabaseIfNeeded();
    const [exList, rtList, ssList] = await Promise.all([
      db.exercises.orderBy('name').toArray(),
      db.routines.orderBy('updatedAt').reverse().toArray(),
      db.sessions.orderBy('startedAt').reverse().toArray(),
    ]);
    setExercises(exList);
    setRoutines(rtList);
    setSessions(ssList.filter((s) => Boolean(s.endedAt)));
    setReady(true);
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      await seedDatabaseIfNeeded();
      const [exList, rtList, ssList, persisted] = await Promise.all([
        db.exercises.orderBy('name').toArray(),
        db.routines.orderBy('updatedAt').reverse().toArray(),
        db.sessions.orderBy('startedAt').reverse().toArray(),
        checkOrRequestStoragePersistence(),
      ]);
      if (!active) return;
      setExercises(exList);
      setRoutines(rtList);
      setSessions(ssList.filter((s) => Boolean(s.endedAt)));
      if (persisted !== null) setStoragePersisted(persisted);
      setReady(true);
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const mediaFoldersKey = useMemo(
    () =>
      exercises
        .map((e) => e.mediaFolder ?? '')
        .filter(Boolean)
        .join('|'),
    [exercises]
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mediaUrls = useMemo(() => getAllExerciseMediaUrls(exercises), [mediaFoldersKey]);

  const handleWarmOfflineMedia = async () => {
    if (mediaUrls.length === 0) return;
    const swActive = await isServiceWorkerControlling();
    setOfflineMedia((prev) => ({
      ...prev,
      total: mediaUrls.length,
      downloading: true,
      swActive,
    }));
    const finalCount = await warmOfflineMediaCache(mediaUrls, (cached, total) => {
      setOfflineMedia((prev) => ({ ...prev, cached, total }));
    });
    const swAfter = await isServiceWorkerControlling();
    setOfflineMedia({
      cached: finalCount,
      total: mediaUrls.length,
      downloading: false,
      swActive: swAfter,
    });
  };

  const handleSyncApp = async () => {
    if (syncingApp) return;
    setSyncingApp(true);
    setSyncMessage(null);
    const status = await syncAppVersion();
    if (status === 'updated') {
      try {
        sessionStorage.setItem(SYNC_TARGET_BUILD_KEY, APP_BUILD_ID);
      } catch {
        // Ignore storage errors in private browsing
      }
      setSyncMessage('Nueva versión lista. Recargando...');
      window.location.reload();
      return;
    }
    if (status === 'up_to_date') {
      await handleWarmOfflineMedia();
      setUpdateAvailable(false);
      setSyncMessage('Ya tenés la última versión instalada.');
    } else if (status === 'offline') {
      setSyncMessage('Sin conexión. Conectate a Wi-Fi o datos para sincronizar.');
    } else if (status === 'error') {
      setSyncMessage('No se pudo conectar con el servidor.');
    } else {
      setSyncMessage('Actualizá la página para comprobar cambios.');
    }
    setSyncingApp(false);
  };

  useEffect(() => {
    if (!ready || mediaUrls.length === 0) return;
    let active = true;
    const syncCache = async () => {
      await cleanupOutdatedMediaCaches();
      const [swActive, cached] = await Promise.all([
        isServiceWorkerControlling(),
        getOfflineMediaCount(mediaUrls),
      ]);
      if (!active) return;
      setOfflineMedia({
        cached,
        total: mediaUrls.length,
        downloading: false,
        swActive,
      });
      const saveData =
        typeof navigator !== 'undefined' &&
        (navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData ===
          true;
      if (
        cached < mediaUrls.length &&
        !saveData &&
        (typeof navigator === 'undefined' || navigator.onLine !== false)
      ) {
        setOfflineMedia((prev) => ({ ...prev, downloading: true }));
        const finalCount = await warmOfflineMediaCache(mediaUrls, (done, total) => {
          if (!active) return;
          setOfflineMedia((prev) => ({ ...prev, cached: done, total }));
        });
        if (!active) return;
        const swAfter = await isServiceWorkerControlling();
        setOfflineMedia({
          cached: finalCount,
          total: mediaUrls.length,
          downloading: false,
          swActive: swAfter,
        });
      }
    };
    void syncCache();
    return () => {
      active = false;
    };
  }, [ready, mediaUrls]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    let active = true;
    let registration: ServiceWorkerRegistration | undefined;
    const onUpdateFound = () => {
      const installing = registration?.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (active && installing.state === 'installed' && navigator.serviceWorker.controller) {
          setUpdateAvailable(true);
        }
      });
    };
    void navigator.serviceWorker.getRegistration().then((reg) => {
      if (!active || !reg) return;
      registration = reg;
      if (reg.waiting && navigator.serviceWorker.controller) {
        setUpdateAvailable(true);
      }
      reg.addEventListener('updatefound', onUpdateFound);
    });
    return () => {
      active = false;
      registration?.removeEventListener('updatefound', onUpdateFound);
    };
  }, []);

  const exercisesMap = useMemo(() => {
    const map: Record<string, Exercise> = {};
    for (const ex of exercises) map[ex.id] = ex;
    return map;
  }, [exercises]);

  const activeRoutineId = activeSession?.routineId;
  const activeRoutineTargetReps = useMemo(() => {
    if (!activeRoutineId) return undefined;
    const rt = routines.find((r) => r.id === activeRoutineId);
    if (!rt) return undefined;
    return Object.fromEntries(rt.items.map((item) => [item.exerciseId, item.targetReps]));
  }, [activeRoutineId, routines]);

  const startFreeWorkout = () => {
    const now = Date.now();
    setActiveSession({
      id: `session-${now}`,
      name: 'Entrenamiento Libre',
      startedAt: now,
      exercises: [],
    });
  };

  const startRoutineWorkout = (routine: Routine) => {
    const now = Date.now();
    const loggedExercises: LoggedExercise[] = routine.items.map((item, idx) => ({
      id: `le-${now}-${idx}`,
      exerciseId: item.exerciseId,
      restSeconds: item.restSeconds,
      sets: Array.from({ length: item.targetSets }, (_, sIdx) => ({
        id: `set-${now}-${idx}-${sIdx}`,
        setNumber: sIdx + 1,
        type: 'normal',
        weight: null,
        reps: null,
        completed: false,
      })),
    }));

    setActiveSession({
      id: `session-${now}`,
      name: routine.name,
      routineId: routine.id,
      startedAt: now,
      exercises: loggedExercises,
    });
  };

  const handleAddExercisesToActiveSession = (selected: Exercise[]) => {
    if (!activeSession) return;
    const now = Date.now();
    const newItems: LoggedExercise[] = selected.map((exercise, idx) => ({
      id: `le-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      exerciseId: exercise.id,
      restSeconds: settings.defaultRestSeconds,
      sets: [
        {
          id: `set-${now}-${idx}-1`,
          setNumber: 1,
          type: 'normal',
          weight: null,
          reps: null,
          completed: false,
        },
      ],
    }));
    setActiveSession({
      ...activeSession,
      exercises: [...activeSession.exercises, ...newItems],
    });
  };

  const handleFinishSession = async (finalSession: WorkoutSession) => {
    await db.sessions.put(finalSession);
    await updateExerciseStatsForSession(finalSession);
    setActiveSession(null);
    await loadAll();
    if (storagePersisted === false) {
      void requestStoragePersistence();
    }
    setCompletedSummary(finalSession);
  };

  const handleSaveExerciseNote = async (exerciseId: string, note: string) => {
    await db.exercises.update(exerciseId, { pinnedNote: note || undefined });
    setExercises((prev) =>
      prev.map((ex) => (ex.id === exerciseId ? { ...ex, pinnedNote: note || undefined } : ex))
    );
    setInspectedExercise((prev) =>
      prev && prev.id === exerciseId ? { ...prev, pinnedNote: note || undefined } : prev
    );
  };

  const handleCreateCustomExercise = async (exercise: Exercise) => {
    await db.exercises.put(exercise);
    setExercises((prev) => [...prev, exercise].sort((a, b) => a.name.localeCompare(b.name)));
  };

  const handleSaveRoutine = async (routine: Routine) => {
    await db.routines.put(routine);
    await loadAll();
  };

  const handleDeleteRoutine = (routine: Routine) => {
    setPendingConfirm({
      title: '¿Eliminar rutina?',
      message: `Se eliminará "${routine.name}". Tu historial de entrenamientos previos no se verá afectado.`,
      confirmLabel: 'Eliminar',
      onConfirm: async () => {
        await db.routines.delete(routine.id);
        setPendingConfirm(null);
        await loadAll();
      },
    });
  };

  const handleDeleteSession = (session: WorkoutSession) => {
    setPendingConfirm({
      title: '¿Eliminar entrenamiento?',
      message: `Se borrará "${session.name}" del historial y de tus estadísticas de volumen.`,
      confirmLabel: 'Eliminar',
      onConfirm: async () => {
        const affectedIds = session.exercises.map((e) => e.exerciseId);
        await db.sessions.delete(session.id);
        await rebuildExerciseStats(db, affectedIds);
        setPendingConfirm(null);
        await loadAll();
      },
    });
  };

  const handleRequestCancelActiveSession = () => {
    if (!activeSession || activeSession.exercises.length === 0) {
      setActiveSession(null);
      return;
    }
    setPendingConfirm({
      title: '¿Cancelar entrenamiento?',
      message: 'Se perderán las series registradas en esta sesión que todavía no finalizaste.',
      confirmLabel: 'Sí, cancelar',
      onConfirm: () => {
        setActiveSession(null);
        setPendingConfirm(null);
      },
    });
  };

  const handleExportBackup = async () => {
    const json = await exportDatabaseBackup(db, settings);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `forja-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    const nowIso = new Date().toISOString();
    setSettings((prev) => ({ ...prev, lastBackupAt: nowIso }));
    setBackupMessage('Respaldo descargado correctamente.');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importDatabaseBackup(text);
      if (res.settings) {
        setSettings((prev) => ({
          ...prev,
          defaultRestSeconds:
            typeof res.settings?.defaultRestSeconds === 'number'
              ? res.settings.defaultRestSeconds
              : prev.defaultRestSeconds,
          soundEnabled:
            typeof res.settings?.soundEnabled === 'boolean'
              ? res.settings.soundEnabled
              : prev.soundEnabled,
          defaultBarWeight:
            typeof res.settings?.defaultBarWeight === 'number'
              ? res.settings.defaultBarWeight
              : prev.defaultBarWeight,
        }));
      }
      await loadAll();
      setBackupMessage(
        `Importado: ${res.exercises} ejercicios, ${res.routines} rutinas y ${res.sessions} entrenamientos.`
      );
    } catch {
      setBackupMessage('No se pudo importar el archivo. Verificá que sea un JSON válido de Forja.');
    }
    e.target.value = '';
  };

  const hasOpenModal = Boolean(
    editingRoutine || pickerCallback || inspectedExercise || pendingConfirm || completedSummary
  );

  useEffect(() => {
    if (!hasOpenModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [hasOpenModal]);

  if (!ready) {
    return (
      <div className="min-h-dvh bg-zinc-950 text-zinc-400 flex items-center justify-center text-sm">
        Cargando Forja...
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 flex justify-center">
      <div className="w-full max-w-lg min-h-dvh flex flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] relative">
        {!activeSession && (
          <header className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-white leading-none">
                  Forja
                </h1>
                <span className="text-[11px] text-zinc-400">Musculación &amp; Rutinas</span>
              </div>
            </div>
            {updateAvailable && (
              <button
                type="button"
                onClick={handleSyncApp}
                disabled={syncingApp}
                className="min-h-[44px] px-3 rounded-xl bg-blue-600/20 border border-blue-500/40 text-xs font-semibold text-blue-300 hover:bg-blue-600/30"
              >
                {syncingApp ? 'Actualizando...' : 'Hay una versión nueva'}
              </button>
            )}
          </header>
        )}

        {activeSession ? (
          <ActiveWorkoutView
            session={activeSession}
            exercisesMap={exercisesMap}
            settings={settings}
            routineTargetReps={activeRoutineTargetReps}
            onToggleSound={() =>
              setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            onUpdateSession={setActiveSession}
            onFinishSession={handleFinishSession}
            onCancelSession={handleRequestCancelActiveSession}
            onOpenExercisePicker={() =>
              setPickerCallback(() => (selected: Exercise[]) => {
                handleAddExercisesToActiveSession(selected);
                setPickerCallback(null);
              })
            }
            onInspectExercise={setInspectedExercise}
          />
        ) : (
          <main className="flex-1 space-y-5">
            {activeTab === 'train' && (
              <TrainView
                routines={routines}
                exercisesMap={exercisesMap}
                onStartFreeWorkout={startFreeWorkout}
                onStartRoutine={startRoutineWorkout}
                onNewRoutine={() => setEditingRoutine('new')}
                onEditRoutine={setEditingRoutine}
                onDeleteRoutine={handleDeleteRoutine}
              />
            )}

            {activeTab === 'exercises' && (
              <ExercisesLibraryView
                exercises={exercises}
                onInspectExercise={setInspectedExercise}
              />
            )}

            {activeTab === 'history' && (
              <HistoryView
                sessions={sessions}
                exercisesMap={exercisesMap}
                weeklyGoal={settings.weeklyGoalSessions ?? 3}
                onDeleteSession={handleDeleteSession}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                isStandalone={isStandalone}
                settings={settings}
                backupMessage={backupMessage}
                storagePersisted={storagePersisted}
                offlineMedia={offlineMedia}
                buildId={APP_BUILD_ID}
                syncingApp={syncingApp}
                syncMessage={syncMessage}
                onSyncApp={handleSyncApp}
                onWarmOfflineMedia={handleWarmOfflineMedia}
                onRequestStoragePersistence={requestStoragePersistence}
                onUpdateSettings={setSettings}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
              />
            )}
          </main>
        )}

        {!activeSession && (
          <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800/80 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-4 gap-1 z-20">
            <button
              type="button"
              onClick={() => setActiveTab('train')}
              className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                activeTab === 'train' ? 'text-blue-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Dumbbell className="w-5 h-5 mb-0.5" />
              Entrenar
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('exercises')}
              className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                activeTab === 'exercises' ? 'text-blue-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <BookOpen className="w-5 h-5 mb-0.5" />
              Ejercicios
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                activeTab === 'history' ? 'text-blue-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <History className="w-5 h-5 mb-0.5" />
              Historial
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                activeTab === 'settings' ? 'text-blue-400' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Settings className="w-5 h-5 mb-0.5" />
              Datos
            </button>
          </nav>
        )}

        {editingRoutine && (
          <RoutineBuilderModal
            initialRoutine={editingRoutine === 'new' ? undefined : editingRoutine}
            exercisesMap={exercisesMap}
            onSave={handleSaveRoutine}
            onClose={() => setEditingRoutine(null)}
            onOpenPicker={(cb) => setPickerCallback(() => cb)}
          />
        )}

        {pickerCallback && (
          <ExercisePickerModal
            exercises={exercises}
            onSelectMultiple={(selected) => {
              pickerCallback(selected);
              setPickerCallback(null);
            }}
            onCreateCustom={handleCreateCustomExercise}
            onInspectExercise={setInspectedExercise}
            onClose={() => setPickerCallback(null)}
          />
        )}

        {inspectedExercise && (
          <ExerciseDetailModal
            exercise={inspectedExercise}
            sessions={sessions}
            onClose={() => setInspectedExercise(null)}
            onSaveNote={handleSaveExerciseNote}
          />
        )}

        {pendingConfirm && (
          <ConfirmModal
            title={pendingConfirm.title}
            message={pendingConfirm.message}
            confirmLabel={pendingConfirm.confirmLabel}
            onConfirm={pendingConfirm.onConfirm}
            onCancel={() => setPendingConfirm(null)}
          />
        )}

        {completedSummary && (
          <WorkoutSummaryModal
            session={completedSummary}
            exercisesMap={exercisesMap}
            onClose={() => {
              setCompletedSummary(null);
              setActiveTab('history');
            }}
          />
        )}
      </div>
    </div>
  );
}

export default App;
