import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MUSCLE_ZONES } from '../data/muscleHierarchy';
import { DEFAULT_EXERCISES } from '../data/exercises';
import { DEFAULT_EXERCISES_MAP } from '../db/database';
import type { AppSettings, WorkoutSession } from '../types/workout';
import { MuscleAnatomySVG } from '../components/MuscleAnatomySVG';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { ProgressDashboard } from '../components/ProgressDashboard';
import { SettingsView } from '../components/SettingsView';
import { ActiveWorkoutView } from '../components/ActiveWorkoutView';
import { HistoryView } from '../components/HistoryView';
import { ExercisePickerModal } from '../components/ExercisePickerModal';
import { playRestCompleteBeep, unlockAudioContext } from '../utils/audio';
import {
  cleanupOutdatedMediaCaches,
  getAllExerciseMediaUrls,
  OFFLINE_MEDIA_CACHE_NAME,
  syncAppVersion,
} from '../utils/offlineMediaCache';

describe('MuscleAnatomySVG', () => {
  it('resalta al menos una figura SVG para cada subzona definida en MUSCLE_ZONES', () => {
    for (const zone of MUSCLE_ZONES) {
      for (const sub of zone.subzones) {
        const { container } = render(<MuscleAnatomySVG primary={sub.id} secondary={[]} />);
        const shapes = Array.from(container.querySelectorAll('path, rect, ellipse'));
        const highlighted = shapes.filter((el) => {
          const fill = el.getAttribute('fill');
          return fill && fill !== 'transparent';
        });
        expect(highlighted.length, `Falta figura anatómica para subzona ${sub.id}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('ExerciseDetailModal', () => {
  it('navega las 3 pestañas, guarda nota fijada y cierra con Escape', async () => {
    const onClose = vi.fn();
    const onSaveNote = vi.fn().mockResolvedValue(undefined);
    const ex = DEFAULT_EXERCISES[0];
    const session: WorkoutSession = {
      id: 's-det-1',
      name: 'Pecho',
      startedAt: 1000,
      endedAt: 5000,
      exercises: [
        {
          id: 'le-1',
          exerciseId: ex.id,
          restSeconds: 90,
          sets: [{ id: 'st-1', setNumber: 1, type: 'normal', weight: 80, reps: 8, completed: true }],
        },
      ],
    };

    render(
      <ExerciseDetailModal
        exercise={ex}
        sessions={[session]}
        onClose={onClose}
        onSaveNote={onSaveNote}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Historial/i }));
    expect(screen.getByText(/80 kg/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Indicaciones/i }));
    const noteInput = screen.getByPlaceholderText(/Asiento en punto/i);
    fireEvent.change(noteInput, { target: { value: 'Asiento 4' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar/i }));

    await waitFor(() => {
      expect(onSaveNote).toHaveBeenCalledWith(ex.id, 'Asiento 4');
    });

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});

describe('ProgressDashboard', () => {
  it('muestra volumen semanal y evolución de un ejercicio entrenado', () => {
    const ex = DEFAULT_EXERCISES[0];
    const now = Date.now();
    const session: WorkoutSession = {
      id: 's-prog-1',
      name: 'Fuerza',
      startedAt: now - 3600_000,
      endedAt: now,
      exercises: [
        {
          id: 'le-1',
          exerciseId: ex.id,
          restSeconds: 120,
          sets: [
            { id: 'st-1', setNumber: 1, type: 'normal', weight: 100, reps: 5, completed: true },
          ],
        },
      ],
    };

    render(<ProgressDashboard sessions={[session]} exercisesMap={DEFAULT_EXERCISES_MAP} />);
    expect(screen.getByText(/Volumen Semanal/i)).toBeInTheDocument();
    expect(screen.getByText(ex.name)).toBeInTheDocument();
  });
});

describe('SettingsView', () => {
  it('muestra respaldo Nunca, uso de almacenamiento y botón Proteger', async () => {
    const estimateMock = vi.fn().mockResolvedValue({ usage: 2.5 * 1024 * 1024 });
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { estimate: estimateMock },
    });

    const onRequestPersist = vi.fn();
    const onSyncApp = vi.fn();
    const onUpdateSettings = vi.fn();
    const settings: AppSettings = {
      defaultRestSeconds: 90,
      soundEnabled: true,
      defaultBarWeight: 20,
    };

    render(
      <SettingsView
        isStandalone={false}
        settings={settings}
        backupMessage={null}
        storagePersisted={false}
        syncMessage="Ya tenés la última versión instalada."
        onSyncApp={onSyncApp}
        onRequestStoragePersistence={onRequestPersist}
        onUpdateSettings={onUpdateSettings}
        onExportBackup={vi.fn()}
        onImportBackup={vi.fn()}
      />
    );

    expect(screen.getByText(/Último:\s*Nunca/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/2\.5 MB/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Proteger' }));
    expect(onRequestPersist).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Sincronizar/i }));
    expect(onSyncApp).toHaveBeenCalled();
    expect(screen.getByText('Ya tenés la última versión instalada.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Activado' }));
    expect(onUpdateSettings).toHaveBeenCalled();
  });
});

describe('audio utils', () => {
  it('desbloquea AudioContext y reproduce beep con oscilador simulado', () => {
    const start = vi.fn();
    const stop = vi.fn();
    const resume = vi.fn().mockResolvedValue(undefined);
    const oscMock = {
      type: 'sine',
      frequency: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      start,
      stop,
    };
    const gainMock = {
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(),
    };

    class MockAudioContext {
      state = 'suspended';
      currentTime = 0;
      destination = {};
      resume = resume;
      createOscillator = vi.fn(() => oscMock);
      createGain = vi.fn(() => gainMock);
    }

    Object.defineProperty(window, 'AudioContext', {
      configurable: true,
      value: MockAudioContext,
    });

    unlockAudioContext();
    expect(resume).toHaveBeenCalled();

    playRestCompleteBeep();
    expect(start).toHaveBeenCalledTimes(2);
    expect(stop).toHaveBeenCalledTimes(2);
  });
});

describe('ActiveWorkoutView rest timer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('restaura el temporizador de descanso desde localStorage y permite cerrarlo', async () => {
    const now = Date.now();
    vi.setSystemTime(now);
    localStorage.setItem('forja_rest_end_v1', String(now + 45_000));

    const session: WorkoutSession = {
      id: 's-timer',
      name: 'Timer Test',
      startedAt: now,
      exercises: [],
    };

    await act(async () => {
      render(
        <ActiveWorkoutView
          session={session}
          exercisesMap={DEFAULT_EXERCISES_MAP}
          settings={{ defaultRestSeconds: 90, soundEnabled: false, defaultBarWeight: 20 }}
          onToggleSound={vi.fn()}
          onUpdateSession={vi.fn()}
          onFinishSession={vi.fn().mockResolvedValue(undefined)}
          onCancelSession={vi.fn()}
          onOpenExercisePicker={vi.fn()}
          onInspectExercise={vi.fn()}
        />
      );
    });

    expect(screen.getByText('0:45')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Saltar descanso/i }));
    expect(screen.queryByText('0:45')).not.toBeInTheDocument();
    expect(localStorage.getItem('forja_rest_end_v1')).toBeNull();
  });

  it('genera series de calentamiento progresivo con el botón + Calent.', async () => {
    const onUpdateSession = vi.fn();
    const session: WorkoutSession = {
      id: 's-wu',
      name: 'Fuerza',
      startedAt: Date.now(),
      exercises: [
        {
          id: 'le-1',
          exerciseId: 'ex-press-banca-barra',
          restSeconds: 120,
          sets: [{ id: 'st-1', setNumber: 1, type: 'normal', weight: 100, reps: 8, completed: false }],
        },
      ],
    };

    await act(async () => {
      render(
        <ActiveWorkoutView
          session={session}
          exercisesMap={DEFAULT_EXERCISES_MAP}
          settings={{ defaultRestSeconds: 90, soundEnabled: false, defaultBarWeight: 20 }}
          onToggleSound={vi.fn()}
          onUpdateSession={onUpdateSession}
          onFinishSession={vi.fn().mockResolvedValue(undefined)}
          onCancelSession={vi.fn()}
          onOpenExercisePicker={vi.fn()}
          onInspectExercise={vi.fn()}
        />
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /Agregar series de calentamiento/i }));
    expect(onUpdateSession).toHaveBeenCalled();
    const updated = onUpdateSession.mock.calls[0][0] as WorkoutSession;
    expect(updated.exercises[0].sets).toHaveLength(3);
    expect(updated.exercises[0].sets[0]).toMatchObject({ type: 'warmup', weight: 50, reps: 8 });
    expect(updated.exercises[0].sets[1]).toMatchObject({ type: 'warmup', weight: 75, reps: 5 });
  });
});

describe('HistoryView & ExercisePickerModal', () => {
  it('muestra sesiones con cardio/fuerza, permite eliminar y cambiar a progreso', () => {
    const onDelete = vi.fn();
    const cardioEx = DEFAULT_EXERCISES.find((e) => e.trackingType === 'duration_distance')!;
    const sessions: WorkoutSession[] = [
      {
        id: 'h-1',
        name: 'Sesión Mixta',
        startedAt: 1_000_000,
        endedAt: 2_800_000,
        exercises: [
          {
            id: 'le-1',
            exerciseId: 'ex-press-banca-barra',
            restSeconds: 90,
            sets: [{ id: 's1', setNumber: 1, type: 'normal', weight: 80, reps: 10, completed: true }],
          },
          {
            id: 'le-2',
            exerciseId: cardioEx.id,
            restSeconds: 60,
            sets: [
              {
                id: 's2',
                setNumber: 1,
                type: 'normal',
                weight: null,
                reps: null,
                durationSec: 1200,
                distanceKm: 3.5,
                completed: true,
              },
            ],
          },
        ],
      },
    ];

    render(
      <HistoryView
        sessions={sessions}
        exercisesMap={DEFAULT_EXERCISES_MAP}
        onDeleteSession={onDelete}
      />
    );

    expect(screen.getByText('Sesión Mixta')).toBeInTheDocument();
    expect(screen.getByText(/20 min · 3\.5 km/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Eliminar entrenamiento Sesión Mixta/i }));
    expect(onDelete).toHaveBeenCalledWith(sessions[0]);

    fireEvent.click(screen.getByRole('button', { name: /Volumen y Progreso/i }));
    expect(screen.getByText(/Constancia \(12 semanas\)/i)).toBeInTheDocument();
  });

  it('permite filtrar por sub-equipo Polea y buscar por alias en ExercisePickerModal', () => {
    render(
      <ExercisePickerModal
        exercises={DEFAULT_EXERCISES}
        onSelect={vi.fn()}
        onCreateCustom={vi.fn().mockResolvedValue(undefined)}
        onInspectExercise={vi.fn()}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Filtrar por Equipamiento/i }));
    fireEvent.click(screen.getByRole('option', { name: 'Máquina' }));
    fireEvent.click(screen.getByRole('button', { name: /Filtrar por Equipamiento/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Polea' }));
    expect(screen.getByText('Jalón al Pecho (Polea)')).toBeInTheDocument();

    // Multi-selección de zonas y botón Quitar todos
    fireEvent.click(screen.getByRole('button', { name: /Filtrar por Zonas musculares/i }));
    fireEvent.click(screen.getByRole('option', { name: 'Pecho' }));
    fireEvent.click(screen.getByRole('option', { name: 'Espalda' }));
    expect(screen.getByText('2 zonas')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Quitar todos' }));
    expect(screen.getByText('Todas las zonas')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/Buscar \(ej\./i);
    fireEvent.change(searchInput, { target: { value: 'face pull' } });
    expect(screen.getByText('Face Pull con Soga (Polea)')).toBeInTheDocument();
  });

  it('genera lista única de URLs WebP para caché offline', () => {
    const urls = getAllExerciseMediaUrls(DEFAULT_EXERCISES);
    expect(urls.length).toBeGreaterThan(600);
    expect(urls[0]).toMatch(/^\/exercises\/.+\/thumb\.webp$/);
  });

  it('muestra tarjeta de fotos offline y versión en SettingsView', async () => {
    const onWarm = vi.fn();
    await act(async () => {
      render(
        <SettingsView
          isStandalone={true}
          settings={{ defaultRestSeconds: 90, soundEnabled: true, defaultBarWeight: 20 }}
          backupMessage={null}
          buildId="2026-11-30T11:00:00.000Z"
          offlineMedia={{ cached: 120, total: 642, downloading: false, swActive: true }}
          onWarmOfflineMedia={onWarm}
          onSyncApp={vi.fn()}
          onUpdateSettings={vi.fn()}
          onExportBackup={vi.fn()}
          onImportBackup={vi.fn()}
        />
      );
    });

    expect(screen.getByText('Fotos offline: 120 / 642')).toBeInTheDocument();
    expect(screen.getByText(/Versión: 2026-11-30 11:00/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Descargar fotos' }));
    expect(onWarm).toHaveBeenCalled();
  });
});

describe('syncAppVersion & cache cleanup', () => {
  const origOnLine = navigator.onLine;
  const origFetch = globalThis.fetch;
  const origSW = navigator.serviceWorker;
  const origCaches = globalThis.caches;

  afterEach(() => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: origOnLine });
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: origSW });
    globalThis.fetch = origFetch;
    globalThis.caches = origCaches;
    vi.restoreAllMocks();
  });

  it('retorna offline cuando navigator.onLine es false', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    expect(await syncAppVersion('build-1')).toBe('offline');
  });

  it('retorna error cuando /version.json falla aunque haya red', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network down'));
    expect(await syncAppVersion('build-1')).toBe('error');
  });

  it('retorna updated cuando /version.json tiene un buildId distinto', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ buildId: 'build-2' }),
    });
    const fakeReg = {
      installing: null,
      waiting: null,
      update: vi.fn().mockResolvedValue(undefined),
    };
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        getRegistration: vi.fn().mockResolvedValue(fakeReg),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });
    expect(await syncAppVersion('build-1')).toBe('updated');
  });

  it('retorna error si el Service Worker nuevo pasa a redundant', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ buildId: 'build-1' }),
    });
    const listeners: Record<string, Array<() => void>> = {};
    const pendingSw = {
      state: 'installing',
      addEventListener: (evt: string, cb: () => void) => {
        listeners[evt] = listeners[evt] ?? [];
        listeners[evt].push(cb);
      },
    };
    const fakeReg = {
      installing: pendingSw,
      waiting: null,
      update: vi.fn().mockImplementation(async () => {
        setTimeout(() => {
          pendingSw.state = 'redundant';
          listeners.statechange?.forEach((cb) => cb());
        }, 0);
      }),
    };
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        getRegistration: vi.fn().mockResolvedValue(fakeReg),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });
    expect(await syncAppVersion('build-1')).toBe('error');
  });

  it('retorna up_to_date cuando buildId coincide y no hay SW pendiente', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ buildId: 'build-1' }),
    });
    const fakeReg = {
      installing: null,
      waiting: null,
      update: vi.fn().mockResolvedValue(undefined),
    };
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        getRegistration: vi.fn().mockResolvedValue(fakeReg),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });
    expect(await syncAppVersion('build-1')).toBe('up_to_date');
  });

  it('elimina caches antiguos de fotos pero conserva el actual', async () => {
    const deleteMock = vi.fn().mockResolvedValue(true);
    globalThis.caches = {
      keys: vi.fn().mockResolvedValue([
        'forja-exercises-media-v1',
        OFFLINE_MEDIA_CACHE_NAME,
        'workbox-precache-v2',
      ]),
      delete: deleteMock,
    } as unknown as CacheStorage;

    const deleted = await cleanupOutdatedMediaCaches();
    expect(deleted).toBe(1);
    expect(deleteMock).toHaveBeenCalledWith('forja-exercises-media-v1');
  });
});
