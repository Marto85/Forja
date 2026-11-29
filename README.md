# Forja

Aplicación web progresiva (**PWA**) gratuita y *offline-first* para entrenar en el gimnasio, diseñada para instalarse en iPhone y Android sin pasar por tiendas y funcionar con **0 consumo de datos móviles**.

## Características principales
- **218+ ejercicios con fotos WebP optimizadas y miniaturas de 128 px** (0 bytes de consumo al entrenar).
- **6 categorías de equipamiento** (*Barra, Mancuerna, Pesa Rusa, Máquina, Disco, Otro*) con sub-filtros (*Polea, Smith, Palanca, Peso Corporal, Banda*) y nombres estandarizados `Nombre (Equipamiento)`.
- **9 zonas musculares con subdivisiones**, incluyendo **Cardio**, **Cuerpo Entero / Potencia** y **Movilidad y Calentamiento**, con mapas anatómicos écorché en tema oscuro.
- **Entrenamiento libre y por rutinas combinadas** con selección múltiple, columna *"Anterior"*, sugerencia de **doble progresión**, series de calentamiento automático (`+ Calent.`), tipos de serie (`Normal`, `C`, `D`, `F`), calculadora de discos y temporizador con marca de tiempo real.
- **Volumen semanal, 1RM estimado y constancia de 12 semanas** + respaldo completo en JSON (incluyendo ajustes).

## Scripts
```bash
npm install
npm run dev            # Servidor local
npm run lint           # Verificación ESLint
npm test               # Pruebas unitarias y de integración (Vitest)
npm run test:coverage  # Cobertura con umbrales (85 % líneas/sentencias)
npm run test:e2e       # Pruebas E2E offline en Playwright
npm run build          # Build de producción PWA
node scripts/optimize-media.mjs  # Optimizar nuevas fotos a WebP 480 px
```

