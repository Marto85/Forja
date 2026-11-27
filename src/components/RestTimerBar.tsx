import React, { useEffect, useRef, useState } from 'react';
import { Timer, Plus, Minus, X, Volume2, VolumeX } from 'lucide-react';

interface RestTimerBarProps {
  remainingSeconds: number;
  onAdjust: (delta: number) => void;
  onSkip: () => void;
}

function playRestCompleteBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [0, 0.2].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now + offset);
      gain.gain.setValueAtTime(0.15, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  } catch {
    // Ignorar si AudioContext no está disponible
  }
}

export const RestTimerBar: React.FC<RestTimerBarProps> = ({
  remainingSeconds,
  onAdjust,
  onSkip,
}) => {
  const [muted, setMuted] = useState(false);
  const prevSecondsRef = useRef(remainingSeconds);

  useEffect(() => {
    if (prevSecondsRef.current > 0 && remainingSeconds === 0 && !muted) {
      playRestCompleteBeep();
      if ('vibrate' in navigator) {
        navigator.vibrate?.([200, 100, 200]);
      }
    }
    prevSecondsRef.current = remainingSeconds;
  }, [remainingSeconds, muted]);

  if (remainingSeconds <= 0) return null;

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const formatted = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-md bg-zinc-900 border border-rose-500/40 shadow-xl shadow-black/60 rounded-2xl px-4 py-2.5 flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full bg-rose-500/15 text-rose-400 flex items-center justify-center">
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

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Activar sonido del temporizador' : 'Silenciar temporizador'}
          className="p-1.5 rounded-xl bg-zinc-800 text-zinc-400 hover:text-zinc-100"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => onAdjust(-15)}
          className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 flex items-center gap-0.5"
        >
          <Minus className="w-3 h-3" />
          15s
        </button>
        <button
          type="button"
          onClick={() => onAdjust(15)}
          className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 flex items-center gap-0.5"
        >
          <Plus className="w-3 h-3" />
          15s
        </button>
        <button
          type="button"
          onClick={onSkip}
          aria-label="Saltar descanso"
          className="p-1.5 rounded-xl bg-rose-600/20 text-rose-400 hover:bg-rose-600/30 ml-0.5"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
