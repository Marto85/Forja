import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import {
  calculatePlatesPerSide,
  estimate1RM,
  getDefaultRepRange,
  getExerciseProgressPoints,
  getProgressionSuggestion,
  getWeeklyConsistencyGrid,
  getWeeklyMuscleVolume,
} from '../utils/fitnessMetrics';
import { DEFAULT_EXERCISES } from '../data/exercises';
import type { Exercise, WorkoutSession } from '../types/workout';
import { PlateCalculatorModal } from '../components/PlateCalculatorModal';
import { RestTimerBar } from '../components/RestTimerBar';
import { ExerciseMedia } from '../components/ExerciseMedia';
import { ConfirmModal } from '../components/ConfirmModal';

const exercisesMap: Record<string, Exercise> = Object.fromEntries(
  DEFAULT_EXERCISES.map((e) => [e.id, e])
);

describe('Phase 2 Fitness Metrics & Plate Calculator', () => {
  it('estima correctamente el 1RM con fórmula de Epley', () => {
    expect(estimate1RM(100, 1)).toBe(100);
    expect(estimate1RM(100, 10)).toBeCloseTo(133.3, 1);
    expect(estimate1RM(0, 10)).toBe(0);
  });

  it('calcula los discos por lado para un peso dado', () => {
    const res = calculatePlatesPerSide(100, 20);
    // (100 - 20) / 2 = 40 kg por lado => 25 + 15
    expect(res.perSide).toBe(40);
    expect(res.plates).toEqual([25, 15]);
    expect(res.achievableWeight).toBe(100);

    const onlyBar = calculatePlatesPerSide(20, 20);
    expect(onlyBar.plates).toEqual([]);
  });

  it('calcula el volumen semanal excluyendo series de calentamiento y sesiones viejas', () => {
    const now = 1_000_000_000_000;
    const tenDaysAgo = now - 10 * 24 * 60 * 60 * 1000;
    const twoDaysAgo = now - 2 * 24 * 60 * 60 * 1000;

    const sessions: WorkoutSession[] = [
      {
        id: 'old',
        name: 'Vieja',
        startedAt: tenDaysAgo,
        endedAt: tenDaysAgo + 3600,
        exercises: [
          {
            id: 'e1',
            exerciseId: 'ex-press-banca-barra',
            restSeconds: 90,
            sets: [
              { id: 's1', setNumber: 1, type: 'normal', weight: 80, reps: 8, completed: true },
            ],
          },
        ],
      },
      {
        id: 'recent',
        name: 'Reciente',
        startedAt: twoDaysAgo,
        endedAt: twoDaysAgo + 3600,
        exercises: [
          {
            id: 'e2',
            exerciseId: 'ex-press-banca-barra',
            restSeconds: 90,
            sets: [
              { id: 's2', setNumber: 1, type: 'warmup', weight: 40, reps: 12, completed: true },
              { id: 's3', setNumber: 2, type: 'normal', weight: 80, reps: 8, completed: true },
              { id: 's4', setNumber: 3, type: 'failure', weight: 80, reps: 6, completed: true },
            ],
          },
        ],
      },
    ];

    const vol = getWeeklyMuscleVolume(sessions, exercisesMap, now);
    const pecho = vol.find((v) => v.zone === 'pecho');
    expect(pecho?.sets).toBe(2); // excluye warmup y excluye sesión de hace 10 días
  });

  it('construye los puntos de progresión de fuerza de un ejercicio', () => {
    const sessions: WorkoutSession[] = [
      {
        id: 's1',
        name: 'S1',
        startedAt: 1000,
        endedAt: 2000,
        exercises: [
          {
            id: 'e1',
            exerciseId: 'ex-sentadilla-barra',
            restSeconds: 120,
            sets: [
              { id: '1', setNumber: 1, type: 'normal', weight: 100, reps: 5, completed: true },
            ],
          },
        ],
      },
      {
        id: 's2',
        name: 'S2',
        startedAt: 3000,
        endedAt: 4000,
        exercises: [
          {
            id: 'e2',
            exerciseId: 'ex-sentadilla-barra',
            restSeconds: 120,
            sets: [
              { id: '2', setNumber: 1, type: 'normal', weight: 110, reps: 5, completed: true },
            ],
          },
        ],
      },
    ];

    const pts = getExerciseProgressPoints(sessions, 'ex-sentadilla-barra');
    expect(pts).toHaveLength(2);
    expect(pts[0].maxWeight).toBe(100);
    expect(pts[1].maxWeight).toBe(110);
    expect(pts[1].est1RM).toBeGreaterThan(pts[0].est1RM);
  });

  it('renderiza PlateCalculatorModal y actualiza discos al cambiar el peso', () => {
    render(<PlateCalculatorModal initialWeight={60} onClose={() => {}} />);
    expect(screen.getByText(/20 kg \(20 kg c\/lado\)/i)).toBeInTheDocument();

    const input = screen.getByDisplayValue('60');
    fireEvent.change(input, { target: { value: '100' } });
    expect(screen.getByText(/25 kg \+ 15 kg \(40 kg c\/lado\)/i)).toBeInTheDocument();
  });

  describe('RestTimerBar, ExerciseMedia & ConfirmModal', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('cuenta regresiva por timestamp, ajusta +15s y salta descanso', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(1_000_000));
      const onAdjust = vi.fn();
      const onSkip = vi.fn();

      render(
        <RestTimerBar
          endTime={1_000_000 + 60_000}
          soundEnabled={true}
          onToggleSound={() => {}}
          onAdjust={onAdjust}
          onSkip={onSkip}
        />
      );

      expect(screen.getByText('1:00')).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(screen.getByText('0:55')).toBeInTheDocument();

      fireEvent.click(screen.getAllByText('15s')[1]);
      expect(onAdjust).toHaveBeenCalledWith(15);

      fireEvent.click(screen.getByLabelText('Saltar descanso'));
      expect(onSkip).toHaveBeenCalledTimes(1);
    });

    it('permite pausar y alternar manualmente en ExerciseMedia y hace fallback si falla la imagen', () => {
      const ex = DEFAULT_EXERCISES[0];
      render(<ExerciseMedia exercise={ex} />);

      expect(screen.getByText('Inicio (1/2)')).toBeInTheDocument();
      fireEvent.click(screen.getByLabelText('Ver posición de ejecución'));
      expect(screen.getByText('Ejecución (2/2)')).toBeInTheDocument();

      fireEvent.click(screen.getByLabelText('Ver posición inicial'));
      expect(screen.getByText('Inicio (1/2)')).toBeInTheDocument();

      // Simular error de carga de imagen -> fallback SVG
      const img = screen.getByAltText(`${ex.name} - inicio`);
      fireEvent.error(img);
      expect(screen.getByLabelText('Demostración del ejercicio')).toBeInTheDocument();
    });

    it('ConfirmModal tiene atributos ARIA de diálogo y se cierra con Escape', () => {
      const onCancel = vi.fn();
      render(
        <ConfirmModal
          title="Confirmar"
          message="Mensaje"
          onConfirm={() => {}}
          onCancel={onCancel}
        />
      );
      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-modal', 'true');

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('calcula sugerencia de doble progresión según reps, equipo y días', () => {
      const bench = DEFAULT_EXERCISES.find((e) => e.id === 'ex-press-banca-barra')!;
      const dbPress = DEFAULT_EXERCISES.find((e) => e.id === 'ex-press-inclinado-mancuernas')!;
      const now = 1_000_000_000_000;

      // Todas al tope (12) -> subir 2.5 kg barra
      expect(
        getProgressionSuggestion(
          bench,
          [
            { weight: 80, reps: 12, date: now - 3 * 86_400_000 },
            { weight: 80, reps: 12, date: now - 3 * 86_400_000 },
          ],
          '8-12',
          now
        )
      ).toMatch(/Subir a 82\.5 kg/);

      // Mancuerna sube 2 kg
      expect(
        getProgressionSuggestion(
          dbPress,
          [{ weight: 24, reps: 12, date: now - 2 * 86_400_000 }],
          '8-12',
          now
        )
      ).toMatch(/Subir a 26 kg/);

      // No llegó al tope -> +1 rep
      expect(
        getProgressionSuggestion(
          bench,
          [{ weight: 80, reps: 10, date: now - 2 * 86_400_000 }],
          '8-12',
          now
        )
      ).toMatch(/Intentar \+1 rep/);

      // >14 días -> mantener
      expect(
        getProgressionSuggestion(
          bench,
          [{ weight: 80, reps: 12, date: now - 20 * 86_400_000 }],
          '8-12',
          now
        )
      ).toMatch(/Mantener 80 kg/);

      // Regresión: calentamiento 40x8 + 3 series 80x12 -> ignora calentamiento y sugiere subir
      expect(
        getProgressionSuggestion(
          bench,
          [
            { type: 'warmup', weight: 40, reps: 8, date: now - 2 * 86_400_000 },
            { type: 'normal', weight: 80, reps: 12, date: now - 2 * 86_400_000 },
            { type: 'normal', weight: 80, reps: 12, date: now - 2 * 86_400_000 },
            { type: 'normal', weight: 80, reps: 12, date: now - 2 * 86_400_000 },
          ],
          '8-12',
          now
        )
      ).toMatch(/Subir a 82\.5 kg/);

      // Rangos por defecto en entrenamiento libre
      const calf = DEFAULT_EXERCISES.find((e) => e.primarySubzone === 'gemelos')!;
      expect(getDefaultRepRange(calf)).toBe('12-20');
      expect(getDefaultRepRange(bench)).toBe('6-10');
    });

    it('calcula grilla de constancia de 12 semanas y racha con vi.setSystemTime', () => {
      vi.useFakeTimers();
      const baseWed = new Date(2026, 10, 25, 12, 0, 0); // Miércoles 25 Nov 2026
      vi.setSystemTime(baseWed);

      const dayMs = 86_400_000;
      const sessions: WorkoutSession[] = [
        // Semana pasada (2 sesiones -> cumple meta 2)
        { id: 's1', name: 'A', startedAt: baseWed.getTime() - 7 * dayMs, endedAt: baseWed.getTime() - 7 * dayMs + 1000, exercises: [] },
        { id: 's2', name: 'B', startedAt: baseWed.getTime() - 6 * dayMs, endedAt: baseWed.getTime() - 6 * dayMs + 1000, exercises: [] },
        // Esta semana (2 sesiones el MISMO día -> cuenta como 1 día)
        { id: 's3', name: 'C', startedAt: baseWed.getTime(), endedAt: baseWed.getTime() + 1000, exercises: [] },
        { id: 's4', name: 'D', startedAt: baseWed.getTime() + 3600_000, endedAt: baseWed.getTime() + 4000_000, exercises: [] },
      ];

      const grid = getWeeklyConsistencyGrid(sessions, 2, 12, baseWed.getTime());
      expect(grid.weeks).toHaveLength(12);
      expect(grid.weeks[11].sessionsCount).toBe(1);
      expect(grid.weeks[11].goalMet).toBe(false);
      expect(grid.weeks[10].goalMet).toBe(true);
      expect(grid.streakWeeks).toBe(1);
    });
  });
});
