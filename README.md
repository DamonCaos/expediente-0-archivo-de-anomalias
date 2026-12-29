# EXPEDIENTE 0 · Archivo de anomalías

RPG por turnos estilo años 90/00 (Final Fantasy VI, Wild Arms) con terror burocrático en fantasía oscura. Vista cenital, pixel art, grupo de tres agentes, combate clásico con Atacar, Habilidades, Magias, Objetos y Huir, niveles y equipo, y encima de ese núcleo una capa especial: **el Protocolo** y contener/eliminar. Juego por capítulos: la vertical slice en curso es el capítulo 1, Brumalta. Las anomalías se clasifican por papeleo: **Archivable**, **Sellada** y **Sin expediente**.

> «Lo que está archivado, no puede tocarte.» — Lema de la Fundación del Archivo. Es mentira.

## Estado honesto

- ✅ Diseño completo del capítulo 1 y de los sistemas (`docs/diseno.md`).
- ✅ Arquitectura y hoja de ruta por hitos probables (`docs/arquitectura.md`, `docs/hoja-de-ruta.md`).
- ✅ Base de código: TypeScript + Vite + Phaser 3, escena de arranque con título y lógica de combate pura con tests.
- ❌ Todavía **no es jugable**: no hay pueblo explorable, ni diálogo, ni combate en pantalla. Eso son los hitos 2 a 4.
- ❌ Sin demo pública todavía: GitHub Pages es el hito 6.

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
src/escenas/     escenas de Phaser (exploración, combate, menús)
src/combate/     lógica de combate pura, sin Phaser, testeable
index.html       página contenedora
```

## Hoja de ruta resumida

1. Diseño y base (este commit)
2. Pueblo de Brumalta caminable con colisiones
3. Diálogo y NPCs
4. Combate clásico por turnos con Protocolo encima
5. Archivo inundado y jefe: el Relojero
6. Demo pública en GitHub Pages

Detalle y criterio de «hecho» de cada hito en `docs/hoja-de-ruta.md`.

## Autor

Proyecto personal de Javi (DamonCaos), desarrollado en abierto, commit a commit.
