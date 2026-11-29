import React, { useEffect, useRef, useState } from 'react';
import { Timer, Plus, Minus, X, Volume2, VolumeX } from 'lucide-react';
import { playRestCompleteBeep } from '../utils/audio';

interface RestTimerBarProps {
  endTime: number | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onAdjust: (deltaSeconds: number) => void;
  onSkip: () => void;
}

export const RestTimerBar: React.FC<RestTimerBarProps> = ({
  endTime,
  soundEnabled,
  onToggleSound,
  onAdjust,
  onSkip,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const completedFiredRef = useRef(false);

  useEffect(() => {
    if (!endTime) {
      completedFiredRef.current = false;
      return;
    }

    completedFiredRef.current = false;
    const tick = () => {
      const current = Date.now();
      setNowMs(current);
      const diff = Math.max(0, Math.ceil((endTime - current) / 1000));
      if (diff === 0 && !completedFiredRef.current) {
        completedFiredRef.current = true;
        if (soundEnabled) {
          playRestCompleteBeep();
        }
        if ('vibrate' in navigator) {
          navigator.vibrate?.([200, 100, 200]);
        }
      }
    };

    const immediateId = window.setTimeout(tick, 0);
    const intervalId = window.setInterval(tick, 250);
    return () => {
      window.clearTimeout(immediateId);
      window.clearInterval(intervalId);
    };
  }, [endTime, soundEnabled]);

  const remainingSeconds = endTime ? Math.max(0, Math.ceil((endTime - nowMs) / 1000)) : 0;

  if (!endTime || remainingSeconds <= 0) return null;

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const formatted = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1.5rem)] max-w-md bg-zinc-900 border border-blue-500/40 shadow-xl shadow-black/70 rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-full bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0">
          <Timer className="w-4 h-4 animate-pulse" />
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
            Descanso
          </div>
          <div className="text-lg font-bold tabular-nums text-zinc-100 leading-none">
            {formatted}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Silenciar temporizador' : 'Activar sonido del temporizador'}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-zinc-800 text-zinc-300 hover:text-zinc-100 flex items-center justify-center"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-zinc-400" />}
        </button>
        <button
          type="button"
          onClick={() => onAdjust(-15)}
          className="min-h-[44px] px-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 flex items-center gap-0.5"
        >
          <Minus className="w-3 h-3" />
          15s
        </button>
        <button
          type="button"
          onClick={() => onAdjust(15)}
          className="min-h-[44px] px-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 flex items-center gap-0.5"
        >
          <Plus className="w-3 h-3" />
          15s
        </button>
        <button
          type="button"
          onClick={onSkip}
          aria-label="Saltar descanso"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
