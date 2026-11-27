import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  calculatePlatesPerSide,
  estimate1RM,
  getExerciseProgressPoints,
  getWeeklyMuscleVolume,
} from '../utils/fitnessMetrics';
import { DEFAULT_EXERCISES } from '../data/exercises';
import type { Exercise, WorkoutSession } from '../types/workout';
import { PlateCalculatorModal } from '../components/PlateCalculatorModal';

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
});
