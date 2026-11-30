import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface FilterOption<T extends string = string> {
  id: T;
  label: string;
}

interface MultiSelectFilterDropdownProps<T extends string = string> {
  label: string;
  allLabel: string;
  pluralUnit: string;
  options: FilterOption<T>[];
  selected: T[];
  onChange: (next: T[]) => void;
}

/**
 * Menú desplegable multi-selección con botón "Quitar todos" para filtrar por
 * zonas musculares o equipamiento sin requerir scroll horizontal.
 */
export function MultiSelectFilterDropdown<T extends string = string>({
  label,
  allLabel,
  pluralUnit,
  options,
  selected,
  onChange,
}: MultiSelectFilterDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const toggleOption = (id: T) => {
    if (selected.includes(id)) {
      onChange(selected.filter((item) => item !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  let triggerText = allLabel;
  if (selected.length === 1) {
    triggerText = options.find((o) => o.id === selected[0])?.label ?? allLabel;
  } else if (selected.length > 1) {
    triggerText = `${selected.length} ${pluralUnit}`;
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Filtrar por ${label}`}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
          selected.length > 0
            ? 'bg-blue-600/15 border-blue-500/40 text-blue-300'
            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
        }`}
      >
        <span className="truncate">{triggerText}</span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          aria-label={label}
          className="absolute left-0 right-0 mt-1.5 z-30 rounded-xl bg-zinc-900 border border-zinc-700 shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-3 py-1 border-b border-zinc-800 bg-zinc-950/60">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              {label}
            </span>
            <button
              type="button"
              onClick={() => onChange([])}
              disabled={selected.length === 0}
              className="min-h-[44px] px-2 text-[11px] font-semibold text-blue-400 hover:text-blue-300 disabled:text-zinc-600 disabled:cursor-not-allowed"
            >
              Quitar todos
            </button>
          </div>
          <div className="relative">
            <div className="max-h-[55dvh] overflow-y-auto overscroll-contain divide-y divide-zinc-800/60 pb-2">
              {options.map((opt) => {
                const isChecked = selected.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={isChecked}
                    onClick={() => toggleOption(opt.id)}
                    className={`w-full min-h-[44px] px-3 py-2 text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                      isChecked
                        ? 'bg-blue-600/15 text-blue-200'
                        : 'text-zinc-300 hover:bg-zinc-800/60'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        isChecked
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'border-zinc-600 bg-zinc-950'
                      }`}
                    >
                      {isChecked && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-zinc-900 to-transparent"
            />
          </div>
        </div>
      )}
    </div>
  );
}
