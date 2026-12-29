# Arquitectura — EXPEDIENTE 0

## Decisiones base

- **TypeScript + Vite + Phaser 3**, esta vez Phaser de verdad desde el día uno: escenas, tilemaps, sprites y física Arcade para colisiones. Sin capas mezcladas sin declarar.
- **Lógica de combate separada de Phaser**: `src/combate/` contiene tipos y funciones puras (sin imports de Phaser), testeables con Vitest. La escena de combate solo pinta el estado y recoge órdenes.
- **Sin assets con copyright**: gráficos generados por código o placeholders propios hasta tener arte original.

## Estructura de carpetas

```
docs/                 diseño, arquitectura, hoja de ruta
src/main.ts           configuración de Phaser (tamaño, pixel art, escenas)
src/escenas/          EscenaArranque, EscenaPueblo, EscenaCombate, EscenaDialogo
src/combate/          tipos, resolución de turno, protocolo (puro, con tests)
src/datos/            (futuro) personajes, enemigos, objetos, diálogos
index.html            contenedor
```

## Resolución interna

480×270 escalado con `pixelArt: true` y `roundPixels`, para el aspecto 16:9 de RPG clásico sin deformar sprites.

## Convenciones de trabajo

- **Commits pequeños y verificables**: cada commit deja el proyecto ejecutable o, como mínimo, con tests en verde.
- **Un hito = una rama** cuando el cambio es grande (`feature/pueblo-caminable`); merge solo tras prueba jugable de Javi.
- **Claridad de estado**: en cada entrega se dice qué está hecho, qué es placeholder y qué falta. Nunca «completo» si solo funciona una parte.
- **Tests**: la lógica pura (combate, protocolo, guardado) lleva tests; lo visual lo juzga el ojo de Javi jugando.

## Cómo entra Claude después

Claude y Muse no trabajan a la vez sobre lo mismo. Reparto previsto:

- Muse: base, diseño, revisión franca y prompts precisos.
- Claude: implementación de sistemas grandes en ramas propias, con el mismo criterio: rama nueva, commits pequeños, tests en verde, sin merge sin aprobación de Javi.
- Este documento y `docs/diseno.md` son la fuente de verdad compartida; quien cambie una decisión, la actualiza aquí en el mismo commit.

## Crecimiento por capítulos

El juego es algo grande por capítulos y la vertical slice es el capítulo 1. La arquitectura debe aguantar crecer sin rehacerse: contenido nuevo (pueblos, mazmorras, anomalías, diálogos) entra como datos en `src/datos/` y escenas reutilizables, no como sistemas nuevos por capítulo. Las clases de anomalía (Archivable / Sellada / Sin expediente) y las reglas de protocolo son datos configurables, no código duro por enemigo.
