import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App';
import { db } from '../db/database';

describe('Forja App Integration', () => {
  beforeEach(async () => {
    localStorage.clear();
    await db.exercises.clear();
    await db.routines.clear();
    await db.sessions.clear();
  });

  it('renderiza en español y permite filtrar Piernas -> Cuádriceps -> Máquina', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Entrenamiento Libre')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Ejercicios/i }));

    await waitFor(() => {
      expect(screen.getByText(/Biblioteca por Zonas/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Filtrar por Zonas musculares/i }));
    fireEvent.click(screen.getByRole('option', { name: 'Piernas' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cuádriceps' }));
    fireEvent.click(screen.getByRole('button', { name: /Filtrar por Equipamiento/i }));
    fireEvent.click(screen.getByRole('option', { name: 'Máquina' }));

    expect(screen.getByText('Prensa de Piernas 45° (Máquina)')).toBeInTheDocument();
    expect(screen.getByText('Extensión de Cuádriceps en Sillón (Máquina)')).toBeInTheDocument();
    expect(screen.queryByText('Press de Banca Plano (Barra)')).not.toBeInTheDocument();
  });

  it('permite seleccionar múltiples ejercicios a la vez al armar una rutina', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Nueva Rutina')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Nueva Rutina'));
    fireEvent.change(screen.getByPlaceholderText(/Pecho \+ Espalda/i), {
      target: { value: 'Mi Rutina Combinada' },
    });

    fireEvent.click(screen.getByText('Agregar ejercicio'));

    await waitFor(() => {
      expect(screen.getByText('Press de Banca Plano (Barra)')).toBeInTheDocument();
    });

    // Seleccionar 2 ejercicios sin cerrar el modal
    fireEvent.click(screen.getByText('Press de Banca Plano (Barra)'));
    fireEvent.click(screen.getByText('Jalón al Pecho (Polea)'));

    const confirmBtn = screen.getByRole('button', { name: /Agregar 2 ejercicios/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(screen.getByText('Ejercicios (2)')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Guardar Rutina'));

    await waitFor(() => {
      expect(screen.getByText('Mi Rutina Combinada')).toBeInTheDocument();
    });
  });

  it('permite iniciar un entrenamiento libre, registrar peso/reps y mostrarlo en Anterior la próxima vez', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Iniciar Entrenamiento Libre')).toBeInTheDocument();
    });

    // Sesión 1: Entrenamiento libre
    fireEvent.click(screen.getByText('Iniciar Entrenamiento Libre'));
    fireEvent.click(screen.getByText('Agregar Ejercicio'));

    await waitFor(() => {
      expect(screen.getByText('Press de Banca Plano (Barra)')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Press de Banca Plano (Barra)'));
    fireEvent.click(screen.getByRole('button', { name: /Agregar 1 ejercicio/i }));

    const weightInput = screen.getByLabelText('Peso serie 1');
    const repsInput = screen.getByLabelText('Repeticiones serie 1');
    fireEvent.change(weightInput, { target: { value: '80' } });
    fireEvent.change(repsInput, { target: { value: '8' } });

    fireEvent.click(screen.getByLabelText('Completar serie 1'));
    fireEvent.click(screen.getByText('Finalizar'));

    await waitFor(() => {
      expect(screen.getByText('¡Entrenamiento Completado!')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Ver en Historial'));

    // Verifica que pasó al historial
    await waitFor(() => {
      expect(screen.getByText(/Historial de Entrenamientos \(1\)/i)).toBeInTheDocument();
    });

    // Sesión 2: Inicia otro entrenamiento libre con el mismo ejercicio y verifica columna Anterior
    fireEvent.click(screen.getByRole('button', { name: /Entrenar/i }));
    fireEvent.click(screen.getByText('Iniciar Entrenamiento Libre'));
    fireEvent.click(screen.getByText('Agregar Ejercicio'));
    await waitFor(() => {
      expect(screen.getByText('Press de Banca Plano (Barra)')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Press de Banca Plano (Barra)'));
    fireEvent.click(screen.getByRole('button', { name: /Agregar 1 ejercicio/i }));

    await waitFor(() => {
      expect(screen.getByText('80 × 8')).toBeInTheDocument();
    });
  });

  it('persiste la sesión activa al recargar y pide confirmación antes de cancelar', async () => {
    const { unmount } = render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Iniciar Entrenamiento Libre')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Iniciar Entrenamiento Libre'));
    fireEvent.click(screen.getByText('Agregar Ejercicio'));
    await waitFor(() => {
      expect(screen.getByText('Press de Banca Plano (Barra)')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Press de Banca Plano (Barra)'));
    fireEvent.click(screen.getByRole('button', { name: /Agregar 1 ejercicio/i }));

    // Simular cierre/recarga de Safari
    unmount();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Press de Banca Plano (Barra)')).toBeInTheDocument();
    });

    // Intentar cancelar pide confirmación
    fireEvent.click(screen.getByLabelText('Cancelar entrenamiento'));
    expect(screen.getByText('¿Cancelar entrenamiento?')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Sí, cancelar'));

    await waitFor(() => {
      expect(screen.getByText('Iniciar Entrenamiento Libre')).toBeInTheDocument();
    });
  });

  it('muestra aviso de nueva versión cuando hay un SW en espera', async () => {
    const origSW = navigator.serviceWorker;
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        controller: {},
        getRegistration: vi.fn().mockResolvedValue({
          waiting: {},
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });

    try {
      render(<App />);
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Hay una versión nueva/i })).toBeInTheDocument();
      });
    } finally {
      Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: origSW });
    }
  });
});
