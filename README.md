# EXPEDIENTE 0 · Archivo de anomalías

RPG por turnos estilo años 90/00 (Final Fantasy VI, Wild Arms) con terror burocrático en fantasía oscura. Vista cenital, pixel art, grupo de tres agentes, combate clásico con Atacar, Habilidades, Magias, Objetos y Huir, niveles y equipo, y encima de ese núcleo una capa especial: **el Protocolo** y contener/eliminar. Juego por capítulos: la vertical slice en curso es el capítulo 1, Brumalta. Las anomalías se clasifican por papeleo: **Archivable**, **Sellada** y **Sin expediente**.

> «Lo que está archivado, no puede tocarte.» — Lema de la Fundación del Archivo. Es mentira.

## Estado honesto

- ✅ Diseño completo del capítulo 1 y de los sistemas (`docs/diseno.md`).
- ✅ Arquitectura y hoja de ruta por hitos probables (`docs/arquitectura.md`, `docs/hoja-de-ruta.md`).
- ✅ Base de código: TypeScript + Vite + Phaser 3, escena de arranque con título y lógica de combate pura con tests.
- ✅ **Hito 2: Brumalta caminable.** Pueblo por tiles generado por código (plaza con reloj 6:66, calles, casas, farolas de gas, estación y archivo municipal cerrado), grupo en fila (Fluxor, Pristel y Crawly), colisiones, cámara que sigue, teclado (flechas/WASD) y joystick táctil con botón de acción. Adelanto del hito 3: 3 NPCs con diálogo (panadera, revisor y niño) y la primera clave del Protocolo escondida junto al archivo.
- ❌ Aún sin combate en pantalla ni mazmorra: hitos 4 y 5. Arte placeholder generado por código, sin assets externos.
- 🌐 Demo pública en GitHub Pages con despliegue automático desde `main` (workflow incluido): https://damoncaos.github.io/expediente-0-archivo-de-anomalias/

## Cómo ejecutar en local

Requisitos: Node.js 20 o superior.

```bash
npm install
npm run dev      # servidor de desarrollo (Vite)
npm test         # tests de la lógica de combate (Vitest)
npm run build    # comprobación de tipos + build de producción
```

## Estructura

```
docs/            diseño, arquitectura y hoja de ruta
src/main.ts      configuración de Phaser y arranque
src/escenas/     escenas de Phaser (arranque, pueblo, combate)
src/datos/       contenido como datos puros (mapa de Brumalta, NPCs, claves)
src/combate/     lógica de combate pura, sin Phaser, testeable
index.html       página contenedora
```

## Hoja de ruta resumida

1. Diseño y base (este commit)
2. ✅ Pueblo de Brumalta caminable con colisiones
3. Diálogo y NPCs (adelanto incluido en el hito 2; rutinas pendientes)
4. Combate clásico por turnos con Protocolo encima
5. Archivo inundado y jefe: el Relojero
6. Demo pública en GitHub Pages

Detalle y criterio de «hecho» de cada hito en `docs/hoja-de-ruta.md`.

## Autor

Proyecto personal de Javi (DamonCaos), desarrollado en abierto, commit a commit.
