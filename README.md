# Forja

Aplicación web progresiva (**PWA**) gratuita y *offline-first* para entrenar en el gimnasio, diseñada para instalarse en iPhone y Android sin pasar por tiendas y funcionar con **consumo mínimo, una sola vez** (~0,75 MB de la app + ~5,3 MB de fotos, y **0 bytes** al entrenar).

## Características principales
- **218+ ejercicios con fotos WebP optimizadas y miniaturas de 128 px** cacheadas en `forja-exercises-media-v2` (0 bytes de consumo al entrenar).
- **6 categorías de equipamiento** (*Barra, Mancuerna, Pesa Rusa, Máquina, Disco, Otro*) con sub-filtros (*Polea, Smith, Palanca, Peso Corporal, Banda*), desplegables multi-selección con *Quitar todos* y nombres estandarizados `Nombre (Equipamiento)`.
- **9 zonas musculares con subdivisiones**, incluyendo **Cardio**, **Cuerpo Entero / Potencia** y **Movilidad y Calentamiento**, con mapas anatómicos écorché en tema oscuro (y silueta de respaldo).
- **Entrenamiento libre y por rutinas combinadas** con selección múltiple, columna *"Anterior"* y PRs acelerados por tabla resumen en Dexie `version(2)`, sugerencia de **doble progresión**, series de calentamiento automático (`+ Calent.`), tipos de serie (`Normal`, `C`, `D`, `F`), calculadora de discos y temporizador con marca de tiempo real.
- **Volumen semanal, 1RM estimado y constancia de 12 semanas** + respaldo completo en JSON (incluyendo ajustes) + botón **Sincronizar** (`/version.json` y aviso automático de nueva versión).

## Scripts
```bash
npm install
npm run dev            # Servidor local
npm run lint           # Verificación ESLint
npm test               # Pruebas unitarias y de integración (Vitest)
npm run test:coverage  # Cobertura con umbrales (85 % líneas/sentencias)
npm run test:e2e       # Pruebas E2E offline y layout (Chromium + WebKit iPhone)
npm run build          # Build de producción PWA + version.json
node scripts/optimize-media.mjs  # Optimizar nuevas fotos a WebP 480 px
```

