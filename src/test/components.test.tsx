import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MUSCLE_ZONES } from '../data/muscleHierarchy';
import { DEFAULT_EXERCISES } from '../data/exercises';
import { DEFAULT_EXERCISES_MAP } from '../db/database';
import type { AppSettings, WorkoutSession } from '../types/workout';
import { MuscleAnatomySVG } from '../components/MuscleAnatomySVG';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { ProgressDashboard } from '../components/ProgressDashboard';
import { SettingsView } from '../components/SettingsView';
import { ActiveWorkoutView } from '../components/ActiveWorkoutView';
import { playRestCompleteBeep, unlockAudioContext } from '../utils/audio';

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

  it('restaura el temporizador de descanso desde localStorage y permite cerrarlo', () => {
    const now = Date.now();
    vi.setSystemTime(now);
    localStorage.setItem('forja_rest_end_v1', String(now + 45_000));

    const session: WorkoutSession = {
      id: 's-timer',
      name: 'Timer Test',
      startedAt: now,
      exercises: [],
    };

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

    expect(screen.getByText('0:45')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Saltar descanso/i }));
    expect(screen.queryByText('0:45')).not.toBeInTheDocument();
    expect(localStorage.getItem('forja_rest_end_v1')).toBeNull();
  });
});
