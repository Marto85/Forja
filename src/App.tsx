import React, { useEffect, useMemo, useState } from 'react';
import {
  Dumbbell,
  History,
  BookOpen,
  Settings,
  Play,
  Plus,
  Pencil,
  Trash2,
  Download,
  Upload,
  Smartphone,
  Trophy,
  Calendar,
} from 'lucide-react';
import type { AppSettings, Exercise, LoggedExercise, Routine, WorkoutSession } from './types/workout';
import {
  calculateSessionVolume,
  db,
  exportDatabaseBackup,
  importDatabaseBackup,
  seedDatabaseIfNeeded,
} from './db/database';
import {
  EQUIPMENT_LABEL_MAP,
  EQUIPMENT_OPTIONS,
  MUSCLE_ZONES,
  SUBZONE_LABEL_MAP,
  ZONE_LABEL_MAP,
} from './data/muscleHierarchy';
import { ActiveWorkoutView } from './components/ActiveWorkoutView';
import { ExerciseDetailModal } from './components/ExerciseDetailModal';
import { ExercisePickerModal } from './components/ExercisePickerModal';
import { RoutineBuilderModal } from './components/RoutineBuilderModal';
import { ExerciseMedia } from './components/ExerciseMedia';
import { ProgressDashboard } from './components/ProgressDashboard';
import { ConfirmModal } from './components/ConfirmModal';
import { WorkoutSummaryModal } from './components/WorkoutSummaryModal';

const ACTIVE_SESSION_STORAGE_KEY = 'kinetix_active_session_v1';
const SETTINGS_STORAGE_KEY = 'kinetix_settings_v1';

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
    // Soporta formato versionado { version: 1, session } o legado directo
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

type TabId = 'train' | 'exercises' | 'history' | 'settings';

export function App() {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('train');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);

  // Sesión activa (validada y versionada en localStorage)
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
      // Ignorar si storage está lleno o bloqueado
    }
  }, [activeSession]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignorar errores de storage
    }
  }, [settings]);

  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  // Modales
  const [inspectedExercise, setInspectedExercise] = useState<Exercise | null>(null);
  const [pickerCallback, setPickerCallback] = useState<((exList: Exercise[]) => void) | null>(null);
  const [editingRoutine, setEditingRoutine] = useState<Routine | 'new' | null>(null);

  // Filtros en pestaña Ejercicios
  const [libZone, setLibZone] = useState<string>('all');
  const [libSubzone, setLibSubzone] = useState<string>('all');
  const [libEquip, setLibEquip] = useState<string>('all');
  const [libSearch, setLibSearch] = useState('');
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [historySubTab, setHistorySubTab] = useState<'sessions' | 'progress'>('sessions');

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
    loadAll();
    if ('storage' in navigator && typeof navigator.storage.persist === 'function') {
      navigator.storage.persist().catch(() => {});
    }
  }, []);

  const exercisesMap = useMemo(() => {
    const map: Record<string, Exercise> = {};
    for (const ex of exercises) map[ex.id] = ex;
    return map;
  }, [exercises]);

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
    setActiveSession(null);
    await loadAll();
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
        await db.sessions.delete(session.id);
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
    const json = await exportDatabaseBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kinetix-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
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
      await loadAll();
      setBackupMessage(
        `Importado: ${res.exercises} ejercicios, ${res.routines} rutinas y ${res.sessions} entrenamientos.`
      );
    } catch {
      setBackupMessage('No se pudo importar el archivo. Verificá que sea un JSON válido de Kinetix.');
    }
    e.target.value = '';
  };

  const filteredLibrary = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (libZone !== 'all' && ex.zone !== libZone) return false;
      if (libSubzone !== 'all' && ex.primarySubzone !== libSubzone) return false;
      if (libEquip !== 'all' && ex.equipment !== libEquip) return false;
      if (
        q &&
        !ex.name.toLowerCase().includes(q) &&
        !(ex.aliases ?? []).some((a) => a.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [exercises, libZone, libSubzone, libEquip, libSearch]);

  const activeLibZoneMeta = useMemo(
    () => MUSCLE_ZONES.find((z) => z.id === libZone),
    [libZone]
  );

  if (!ready) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center text-sm">
        Cargando Kinetix...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex justify-center">
      <div className="w-full max-w-lg min-h-screen flex flex-col px-4 pt-4 pb-24 relative">
        {/* Header principal cuando no hay sesión activa */}
        {!activeSession && (
          <header className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-white leading-none">
                  Kinetix
                </h1>
                <span className="text-[11px] text-zinc-400">Musculación &amp; Rutinas</span>
              </div>
            </div>
          </header>
        )}

        {/* MODO ENTRENAMIENTO ACTIVO */}
        {activeSession ? (
          <ActiveWorkoutView
            session={activeSession}
            exercisesMap={exercisesMap}
            settings={settings}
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
            {/* PESTAÑA: ENTRENAR */}
            {activeTab === 'train' && (
              <>
                <section className="rounded-2xl bg-gradient-to-br from-blue-600/25 via-zinc-900 to-zinc-900 border border-blue-500/30 p-4 space-y-3">
                  <div>
                    <h2 className="text-base font-bold text-white">Entrenamiento Libre</h2>
                    <p className="text-xs text-zinc-300 mt-0.5">
                      Empezá una sesión vacía y sumá ejercicios de cualquier zona muscular sobre la marcha.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startFreeWorkout}
                    className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-950/50 transition-colors"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Iniciar Entrenamiento Libre
                  </button>
                </section>

                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
                      Mis Rutinas ({routines.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingRoutine('new')}
                      className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-blue-500/50 text-blue-400 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Nueva Rutina
                    </button>
                  </div>

                  {routines.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
                      Todavía no creaste rutinas. Tocá &quot;Nueva Rutina&quot; para combinar músculos a tu gusto.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {routines.map((rt) => {
                        const zonesInRoutine = Array.from(
                          new Set(
                            rt.items
                              .map((it) => exercisesMap[it.exerciseId]?.zone)
                              .filter(Boolean)
                          )
                        );
                        return (
                          <div
                            key={rt.id}
                            className="rounded-2xl bg-zinc-900/60 border border-zinc-800/80 p-4 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="text-base font-bold text-zinc-100">{rt.name}</h3>
                                {rt.description && (
                                  <p className="text-xs text-zinc-400 mt-0.5">{rt.description}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingRoutine(rt)}
                                  aria-label={`Editar ${rt.name}`}
                                  className="min-w-[44px] min-h-[44px] rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 flex items-center justify-center"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRoutine(rt)}
                                  aria-label={`Eliminar ${rt.name}`}
                                  className="min-w-[44px] min-h-[44px] rounded-xl text-zinc-400 hover:text-red-400 hover:bg-zinc-800 flex items-center justify-center"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {zonesInRoutine.map((z) => (
                                <span
                                  key={z}
                                  className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300"
                                >
                                  {ZONE_LABEL_MAP[z!]}
                                </span>
                              ))}
                              <span className="text-[11px] text-zinc-400 px-1.5 py-0.5">
                                {rt.items.length} ejercicios
                              </span>
                            </div>

                            <div className="text-xs text-zinc-400 line-clamp-2">
                              {rt.items
                                .map((it) => exercisesMap[it.exerciseId]?.name)
                                .filter(Boolean)
                                .join(' · ')}
                            </div>

                            <button
                              type="button"
                              onClick={() => startRoutineWorkout(rt)}
                              className="w-full min-h-[44px] py-2.5 rounded-xl bg-zinc-800 hover:bg-blue-600 text-zinc-100 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              Entrenar esta Rutina
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </>
            )}

            {/* PESTAÑA: EJERCICIOS */}
            {activeTab === 'exercises' && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
                    Biblioteca por Zonas ({filteredLibrary.length})
                  </h2>
                </div>

                <input
                  type="text"
                  value={libSearch}
                  onChange={(e) => setLibSearch(e.target.value)}
                  placeholder="Buscar por nombre..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                />

                {/* Zonas */}
                <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => {
                      setLibZone('all');
                      setLibSubzone('all');
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                      libZone === 'all' ? 'bg-blue-600 text-white' : 'bg-zinc-900 text-zinc-400'
                    }`}
                  >
                    Todas
                  </button>
                  {MUSCLE_ZONES.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => {
                        setLibZone(z.id);
                        setLibSubzone('all');
                      }}
                      className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                        libZone === z.id ? 'bg-blue-600 text-white' : 'bg-zinc-900 text-zinc-400'
                      }`}
                    >
                      {z.label}
                    </button>
                  ))}
                </div>

                {/* Subdivisiones */}
                {activeLibZoneMeta && (
                  <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setLibSubzone('all')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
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
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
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

                {/* Equipamiento */}
                <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setLibEquip('all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                      libEquip === 'all' ? 'bg-zinc-800 text-zinc-100' : 'bg-zinc-900/50 text-zinc-500'
                    }`}
                  >
                    Cualquier equipo
                  </button>
                  {EQUIPMENT_OPTIONS.map((eq) => (
                    <button
                      key={eq.id}
                      type="button"
                      onClick={() => setLibEquip(eq.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap ${
                        libEquip === eq.id ? 'bg-zinc-700 text-white' : 'bg-zinc-900/50 text-zinc-500'
                      }`}
                    >
                      {eq.label}
                    </button>
                  ))}
                </div>

                {/* Lista */}
                <div className="space-y-2">
                  {filteredLibrary.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => setInspectedExercise(ex)}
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
                            · {EQUIPMENT_LABEL_MAP[ex.equipment]}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] text-zinc-400 shrink-0">Ver →</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* PESTAÑA: HISTORIAL Y PROGRESO */}
            {activeTab === 'history' && (
              <section className="space-y-4">
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setHistorySubTab('sessions')}
                    className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                      historySubTab === 'sessions'
                        ? 'bg-blue-600 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Sesiones ({sessions.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistorySubTab('progress')}
                    className={`py-2 rounded-lg text-xs font-bold transition-colors ${
                      historySubTab === 'progress'
                        ? 'bg-blue-600 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Volumen y Progreso
                  </button>
                </div>

                {historySubTab === 'progress' ? (
                  <ProgressDashboard sessions={sessions} exercisesMap={exercisesMap} />
                ) : (
                  <>
                    <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
                      Historial de Entrenamientos ({sessions.length})
                    </h2>

                {sessions.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-500">
                    Aún no finalizaste ningún entrenamiento. Cuando completes uno, quedará guardado acá y se mostrará en la columna &quot;Anterior&quot; la próxima vez.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {sessions.map((ss) => {
                      const vol = calculateSessionVolume(ss);
                      const mins = ss.endedAt
                        ? Math.max(1, Math.round((ss.endedAt - ss.startedAt) / 60000))
                        : 0;
                      const prs = ss.exercises.reduce(
                        (acc, ex) => acc + ex.sets.filter((s) => s.isPR).length,
                        0
                      );

                      return (
                        <div
                          key={ss.id}
                          className="rounded-2xl bg-zinc-900/60 border border-zinc-800/80 p-4 space-y-2.5"
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="text-sm font-bold text-zinc-100">{ss.name}</h3>
                              <p className="text-xs text-zinc-400 flex items-center gap-1.5 mt-0.5">
                                <Calendar className="w-3.5 h-3.5" />
                                {new Date(ss.startedAt).toLocaleDateString('es-AR', {
                                  weekday: 'short',
                                  day: 'numeric',
                                  month: 'short',
                                })}{' '}
                                · {mins} min
                              </p>
                            </div>
                            <div className="flex items-start gap-2">
                              <div className="text-right">
                                <div className="text-xs font-bold text-zinc-200 tabular-nums">
                                  {vol.toLocaleString('es-AR')} kg
                                </div>
                                {prs > 0 && (
                                  <div className="text-[11px] text-amber-400 flex items-center justify-end gap-1">
                                    <Trophy className="w-3 h-3" />
                                    {prs} PR
                                  </div>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteSession(ss)}
                                aria-label={`Eliminar entrenamiento ${ss.name}`}
                                className="min-w-[44px] min-h-[44px] rounded-xl text-zinc-400 hover:text-red-400 hover:bg-zinc-800 flex items-center justify-center"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1 pt-1 border-t border-zinc-800/70">
                            {ss.exercises.map((ex) => {
                              const doneSets = ex.sets.filter((s) => s.completed);
                              if (doneSets.length === 0) return null;
                              const bestSet = doneSets.reduce((best, cur) =>
                                (cur.weight ?? 0) > (best.weight ?? 0) ? cur : best
                              );
                              return (
                                <div
                                  key={ex.id}
                                  className="flex items-center justify-between text-xs text-zinc-300"
                                >
                                  <span className="truncate pr-2">
                                    {doneSets.length}× {exercisesMap[ex.exerciseId]?.name ?? 'Ejercicio'}
                                  </span>
                                  <span className="text-zinc-400 tabular-nums shrink-0">
                                    Mejor: {bestSet.weight ?? 0} kg × {bestSet.reps ?? 0}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                  </>
                )}
              </section>
            )}

            {/* PESTAÑA: DATOS Y AJUSTES */}
            {activeTab === 'settings' && (
              <section className="space-y-4">
                {!isStandalone && (
                  <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
                      <Smartphone className="w-4 h-4" />
                      Instalar en iPhone sin App Store
                    </div>
                    <ol className="text-xs text-zinc-300 space-y-1.5 list-decimal list-inside">
                      <li>Abrí la URL de Kinetix desde <strong>Safari</strong> en tu iPhone.</li>
                      <li>Tocá el botón <strong>Compartir</strong> (cuadrado con flecha hacia arriba).</li>
                      <li>Elegí <strong>&quot;Agregar a pantalla de inicio&quot;</strong> y confirmá.</li>
                      <li>¡Listo! Se abre en pantalla completa y funciona sin internet en el gym.</li>
                    </ol>
                  </div>
                )}

                {/* Ajustes de Entrenamiento */}
                <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-4 space-y-3.5">
                  <h3 className="text-sm font-bold text-zinc-100">Preferencias de Entrenamiento</h3>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-zinc-200">Descanso por defecto</div>
                      <div className="text-[11px] text-zinc-400">Al completar cada serie</div>
                    </div>
                    <select
                      aria-label="Descanso por defecto"
                      value={settings.defaultRestSeconds}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          defaultRestSeconds: Number(e.target.value),
                        }))
                      }
                      className="min-h-[44px] bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs font-semibold text-zinc-100"
                    >
                      {[60, 90, 120, 150, 180].map((sec) => (
                        <option key={sec} value={sec}>
                          {sec} seg
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-zinc-200">Sonido del temporizador</div>
                      <div className="text-[11px] text-zinc-400">Aviso al terminar el descanso</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
                      }
                      className={`min-h-[44px] px-4 rounded-xl text-xs font-bold transition-colors ${
                        settings.soundEnabled
                          ? 'bg-blue-600 text-white'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {settings.soundEnabled ? 'Activado' : 'Silenciado'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-zinc-200">Barra por defecto</div>
                      <div className="text-[11px] text-zinc-400">Para calculadora de discos</div>
                    </div>
                    <select
                      aria-label="Barra por defecto"
                      value={settings.defaultBarWeight}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          defaultBarWeight: Number(e.target.value),
                        }))
                      }
                      className="min-h-[44px] bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs font-semibold text-zinc-100"
                    >
                      <option value={20}>Olímpica (20 kg)</option>
                      <option value={15}>Femenina / Z (15 kg)</option>
                      <option value={10}>Corta (10 kg)</option>
                      <option value={0}>Sin barra (0 kg)</option>
                    </select>
                  </div>
                </div>

                {/* Respaldo JSON */}
                <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-zinc-100">Respaldo de Datos (JSON)</h3>
                    {settings.lastBackupAt && (
                      <span className="text-[11px] text-zinc-400">
                        Último:{' '}
                        {new Date(settings.lastBackupAt).toLocaleDateString('es-AR', {
                          day: '2-digit',
                          month: '2-digit',
                        })}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400">
                    Tus rutinas, ejercicios y marcas se guardan localmente en tu teléfono. Exportá un respaldo periódico para no perder tu progreso.
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleExportBackup}
                      className="min-h-[44px] py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-100 flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-4 h-4" />
                      Exportar JSON
                    </button>
                    <label className="min-h-[44px] py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-100 flex items-center justify-center gap-1.5 cursor-pointer">
                      <Upload className="w-4 h-4" />
                      Importar JSON
                      <input
                        type="file"
                        accept="application/json"
                        onChange={handleImportBackup}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {backupMessage && (
                    <p className="text-xs text-emerald-400 font-medium">{backupMessage}</p>
                  )}
                </div>
              </section>
            )}
          </main>
        )}

        {/* Navegación inferior fija (oculta durante entrenamiento activo) */}
        {!activeSession && (
          <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800/80 px-2 py-2 grid grid-cols-4 gap-1 z-20">
            <button
              type="button"
              onClick={() => setActiveTab('train')}
              className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                activeTab === 'train' ? 'text-blue-400' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Dumbbell className="w-5 h-5 mb-0.5" />
              Entrenar
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('exercises')}
              className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                activeTab === 'exercises' ? 'text-blue-400' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <BookOpen className="w-5 h-5 mb-0.5" />
              Ejercicios
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                activeTab === 'history' ? 'text-blue-400' : 'text-zinc-500 hover:text-zinc-300'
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

        {/* Modales globales */}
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
