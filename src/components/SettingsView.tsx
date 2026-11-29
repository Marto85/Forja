import React from 'react';
import { Download, Smartphone, Upload } from 'lucide-react';
import type { AppSettings } from '../types/workout';

interface SettingsViewProps {
  isStandalone: boolean;
  settings: AppSettings;
  backupMessage: string | null;
  storagePersisted?: boolean | null;
  onRequestStoragePersistence?: () => void;
  onUpdateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  onExportBackup: () => void;
  onImportBackup: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  isStandalone,
  settings,
  backupMessage,
  storagePersisted,
  onRequestStoragePersistence,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
}) => {
  return (
    <section className="space-y-4">
      {!isStandalone && (
        <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
            <Smartphone className="w-4 h-4" />
            Instalar en iPhone sin App Store
          </div>
          <ol className="text-xs text-zinc-300 space-y-1.5 list-decimal list-inside">
            <li>Abrí la URL de Forja desde <strong>Safari</strong> en tu iPhone.</li>
            <li>Tocá el botón <strong>Compartir</strong> (cuadrado con flecha hacia arriba).</li>
            <li>Elegí <strong>&quot;Agregar a pantalla de inicio&quot;</strong> y confirmá.</li>
            <li>¡Listo! Se abre en pantalla completa y funciona sin internet en el gym.</li>
          </ol>
        </div>
      )}

      {/* Preferencias */}
      <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-4 space-y-3.5">
        <h3 className="text-sm font-bold text-zinc-100">Preferencias de Entrenamiento</h3>

        <div className="flex items-center justify-between gap-3">
          <label htmlFor="pref-rest" className="cursor-pointer">
            <div className="text-xs font-semibold text-zinc-200">Descanso por defecto</div>
            <div className="text-[11px] text-zinc-400">Al completar cada serie</div>
          </label>
          <select
            id="pref-rest"
            name="defaultRestSeconds"
            value={settings.defaultRestSeconds}
            onChange={(e) =>
              onUpdateSettings((prev) => ({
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
              onUpdateSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            className={`min-h-[44px] px-4 rounded-xl text-xs font-bold transition-colors ${
              settings.soundEnabled ? 'bg-blue-600 text-white' : 'bg-zinc-800 text-zinc-400'
            }`}
          >
            {settings.soundEnabled ? 'Activado' : 'Silenciado'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <label htmlFor="pref-bar" className="cursor-pointer">
            <div className="text-xs font-semibold text-zinc-200">Barra por defecto</div>
            <div className="text-[11px] text-zinc-400">Para calculadora de discos</div>
          </label>
          <select
            id="pref-bar"
            name="defaultBarWeight"
            value={settings.defaultBarWeight}
            onChange={(e) =>
              onUpdateSettings((prev) => ({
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
            onClick={onExportBackup}
            className="min-h-[44px] py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-100 flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            Exportar JSON
          </button>
          <label
            htmlFor="backup-import-file"
            className="min-h-[44px] py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-100 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Importar JSON
            <input
              id="backup-import-file"
              name="backupFile"
              type="file"
              accept="application/json"
              onChange={onImportBackup}
              className="hidden"
            />
          </label>
        </div>
        {backupMessage && <p className="text-xs text-emerald-400 font-medium">{backupMessage}</p>}
        {storagePersisted !== null && storagePersisted !== undefined && (
          <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between gap-2 text-[11px]">
            <span className={storagePersisted ? 'text-emerald-400' : 'text-amber-400'}>
              {storagePersisted
                ? 'Almacenamiento local protegido por el navegador'
                : 'El navegador podría limpiar datos si falta espacio'}
            </span>
            {!storagePersisted && onRequestStoragePersistence && (
              <button
                type="button"
                onClick={onRequestStoragePersistence}
                className="min-h-[36px] px-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold shrink-0"
              >
                Proteger
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
