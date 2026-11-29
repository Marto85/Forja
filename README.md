# Kinetix

Aplicación web progresiva (**PWA**) gratuita y *offline-first* para entrenar en el gimnasio, diseñada para instalarse en iPhone desde Safari sin pasar por el App Store y funcionar con **0 consumo de datos móviles**.

## Características principales
- **178+ ejercicios con fotos WebP locales y miniaturas de 128 px** (0 bytes de consumo al entrenar).
- **6 categorías de equipamiento** (*Barra, Mancuerna, Pesa Rusa, Máquina, Disco, Otro*) y zonas musculares agrupadas con subdivisiones.
- **Mapas anatómicos écorché** (frente y espalda) resaltando músculos primarios y secundarios.
- **Entrenamiento libre y por rutinas combinadas** con selección múltiple, columna *"Anterior"* automática, tipos de serie (`Normal`, `C`, `D`, `F`), calculadora de discos y temporizador con marca de tiempo real.
- **Volumen semanal y 1RM estimado** por ejercicio + respaldo completo en JSON.

## Scripts
```bash
npm install
npm run dev      # Servidor local
npm test         # Pruebas automatizadas (Vitest)
npm run build    # Build de producción PWA
```

