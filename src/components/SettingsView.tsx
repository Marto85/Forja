import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, Smartphone, Upload } from 'lucide-react';
import type { AppSettings } from '../types/workout';
import type { OfflineMediaStatus } from '../utils/offlineMediaCache';

interface SettingsViewProps {
  isStandalone: boolean;
  settings: AppSettings;
  backupMessage: string | null;
  storagePersisted?: boolean | null;
  offlineMedia?: OfflineMediaStatus;
  buildId?: string;
  syncingApp?: boolean;
  syncMessage?: string | null;
  onSyncApp?: () => void;
  onWarmOfflineMedia?: () => void;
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
  offlineMedia,
  buildId,
  syncingApp = false,
  syncMessage = null,
  onSyncApp,
  onWarmOfflineMedia,
  onRequestStoragePersistence,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
}) => {
  const [storageUsageText, setStorageUsageText] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!('storage' in navigator) || typeof navigator.storage.estimate !== 'function') {
      return;
    }
    navigator.storage
      .estimate()
      .then((est) => {
        if (!active || typeof est.usage !== 'number') return;
        const mb = est.usage / (1024 * 1024);
        setStorageUsageText(
          mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(est.usage / 1024))} KB`
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="space-y-4">
      {!isStandalone && (
        <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-blue-400 font-bold text-sm">
            <Smartphone className="w-4 h-4" />
            Instalar en tu celular sin App Store
          </div>
          <ol className="text-xs text-zinc-300 space-y-1.5 list-decimal list-inside">
            <li>
              <strong>iPhone (Safari):</strong> Tocá <strong>Compartir</strong> y elegí{' '}
              <strong>&quot;Agregar a pantalla de inicio&quot;</strong>.
            </li>
            <li>
              <strong>Android (Chrome):</strong> Tocá el menú <strong>⋮</strong> y elegí{' '}
              <strong>&quot;Instalar aplicación&quot;</strong>.
            </li>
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

        <div className="flex items-center justify-between gap-3">
          <label htmlFor="pref-weekly-goal" className="cursor-pointer">
            <div className="text-xs font-semibold text-zinc-200">Meta semanal</div>
            <div className="text-[11px] text-zinc-400">Sesiones para constancia</div>
          </label>
          <select
            id="pref-weekly-goal"
            name="weeklyGoalSessions"
            value={settings.weeklyGoalSessions ?? 3}
            onChange={(e) =>
              onUpdateSettings((prev) => ({
                ...prev,
                weeklyGoalSessions: Number(e.target.value),
              }))
            }
            className="min-h-[44px] bg-zinc-950 border border-zinc-800 rounded-xl px-3 text-xs font-semibold text-zinc-100"
          >
            <option value={2}>2 días / semana</option>
            <option value={3}>3 días / semana</option>
            <option value={4}>4 días / semana</option>
            <option value={5}>5 días / semana</option>
            <option value={6}>6 días / semana</option>
          </select>
        </div>
      </div>

      {/* Respaldo JSON */}
      <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-zinc-100">Respaldo de Datos (JSON)</h3>
          <span className="text-[11px] text-zinc-400">
            Último:{' '}
            {settings.lastBackupAt
              ? new Date(settings.lastBackupAt).toLocaleDateString('es-AR', {
                  day: '2-digit',
                  month: '2-digit',
                })
              : 'Nunca'}
          </span>
        </div>
        {storageUsageText && (
          <div className="text-[11px] text-zinc-400">
            Espacio usado en el dispositivo: <strong className="text-zinc-200">{storageUsageText}</strong>
          </div>
        )}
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
        {offlineMedia && offlineMedia.total > 0 && (
          <div className="pt-2 border-t border-zinc-800/80 space-y-2 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span
                className={
                  offlineMedia.cached >= offlineMedia.total
                    ? 'text-emerald-400 font-medium'
                    : 'text-zinc-300'
                }
              >
                {offlineMedia.downloading
                  ? `Descargando fotos offline: ${offlineMedia.cached} / ${offlineMedia.total}...`
                  : offlineMedia.cached >= offlineMedia.total
                  ? `Fotos offline listas (${offlineMedia.cached} / ${offlineMedia.total})`
                  : `Fotos offline: ${offlineMedia.cached} / ${offlineMedia.total}`}
              </span>
              {offlineMedia.cached < offlineMedia.total &&
                !offlineMedia.downloading &&
                onWarmOfflineMedia && (
                  <button
                    type="button"
                    onClick={onWarmOfflineMedia}
                    className="min-h-[44px] px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold shrink-0"
                  >
                    Descargar fotos
                  </button>
                )}
            </div>
            {offlineMedia.total > 0 && (
              <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    offlineMedia.cached >= offlineMedia.total ? 'bg-emerald-500' : 'bg-blue-500'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.round((offlineMedia.cached / offlineMedia.total) * 100))}%`,
                  }}
                />
              </div>
            )}
            <div className="flex items-center justify-between gap-2 text-zinc-400">
              <span>
                Modo offline:{' '}
                <strong className={offlineMedia.swActive ? 'text-emerald-400' : 'text-amber-400'}>
                  {offlineMedia.swActive ? 'Service Worker activo' : 'Esperando activación (recargá una vez)'}
                </strong>
                {buildId && buildId !== 'dev' && (
                  <span className="block text-[10px] text-zinc-500 mt-0.5">
                    Versión: {buildId.slice(0, 16).replace('T', ' ')}
                  </span>
                )}
              </span>
              {onSyncApp && (
                <button
                  type="button"
                  onClick={onSyncApp}
                  disabled={syncingApp}
                  className="min-h-[44px] px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-zinc-100 font-semibold flex items-center gap-1.5 shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingApp ? 'animate-spin' : ''}`} />
                  {syncingApp ? 'Sincronizando...' : 'Sincronizar'}
                </button>
              )}
            </div>
            {syncMessage && <p className="text-xs text-blue-300 font-medium">{syncMessage}</p>}
          </div>
        )}
        {(!offlineMedia || offlineMedia.total === 0) && onSyncApp && (
          <div className="pt-2 border-t border-zinc-800/80 space-y-1.5">
            <button
              type="button"
              onClick={onSyncApp}
              disabled={syncingApp}
              className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-xs font-semibold text-zinc-100 flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-4 h-4 ${syncingApp ? 'animate-spin' : ''}`} />
              {syncingApp ? 'Sincronizando...' : 'Sincronizar actualización'}
            </button>
            {syncMessage && <p className="text-xs text-blue-300 font-medium">{syncMessage}</p>}
          </div>
        )}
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
                className="min-h-[44px] px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold shrink-0"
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
