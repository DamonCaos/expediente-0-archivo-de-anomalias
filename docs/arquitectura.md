# Arquitectura — EXPEDIENTE 0

## Decisiones base

- **TypeScript + Vite + Phaser 3**, esta vez Phaser de verdad desde el día uno: escenas, tilemaps, sprites y física Arcade para colisiones. Sin capas mezcladas sin declarar.
- **Lógica de combate separada de Phaser**: `src/combate/` contiene tipos y funciones puras (sin imports de Phaser), testeables con Vitest. La escena de combate solo pinta el estado y recoge órdenes.
- **El combate son datos**: el motor no conoce a nadie por su nombre. Acciones, objetos, equipo, elementos, estados, personajes, anomalías, protocolos y encuentros son catálogos en `src/datos/`; el motor solo sabe aplicar sus efectos.
- **Arte con permiso y por capas** (cambia el 2026-12-30; antes, solo por código): se usa la selección de *Starter Village* de `public/assets/brumalta/`, con su licencia y créditos en `public/assets/CREDITOS-ARTE.md`. Nada entra sin licencia confirmada, y no se suben packs enteros. Lo que el paquete no trae (anomalías, notas, vías, luces) se dibuja por código en `src/arte/`.

## Estructura de carpetas

```
docs/                 diseño, arquitectura, hoja de ruta
src/main.ts           configuración de Phaser (tamaño, pixel art, escenas)
src/escenas/          EscenaArranque, EscenaPueblo, EscenaCombate
src/combate/          tipos, motor, combatientes y geometría del combate (puro, con tests)
src/datos/            catálogos de combate, equipo y mapa de Brumalta
src/arte/             carga del pixel art, reparto de siluetas, suelo, noche y anomalías por código
src/progreso/         niveles, equipo, economía y guardado (puro, con tests)
src/mapa/             fila del grupo por el mapa (puro, con tests)
src/entrada/          una pulsación, una acción; tocar fuera cierra el panel (puro, con tests)
src/interfaz/         geometría de paneles y del título (puro, con tests), pantalla adaptable y pantalla completa
src/historia/         por dónde va el capítulo (puro, con tests)
index.html            contenedor
```

## Añadir contenido de combate

| Para añadir… | Se toca |
|---|---|
| Una habilidad o magia | `acciones.ts` y, en `personajes.ts`, `acciones` (desde el principio) o `aprende` (al llegar a un nivel) de quien la use. Caben cinco por menú y personaje |
| Un objeto consumible | `objetos.ts` (sale solo en la tienda) |
| Una pieza de equipo | `equipo.ts`: bonos, elemento del arma, elementos que refuerza o resiste y estados que evita |
| Una anomalía | su ficha en `anomalias.ts` (con qué teme y qué resiste, su botín y los poderes que enseñan sus expedientes) y su dibujo en `src/arte/anomalias.ts` |
| Una anomalía que se salga de lo normal | en su ficha: `clase` y `numero`; `observaciones`, si no hay expediente que leer; `rebobina`, si deshace rondas y cada cuántas. El motor mira la ficha, nunca el nombre |
| Un combate | `encuentros.ts`: qué anomalías (hasta 4, se pueden repetir), qué Protocolo, qué nivel de zona y `unico` si solo pasa una vez; y dónde está, en `ANOMALIAS` de `brumalta.ts` o en `src/historia/cosas.ts` |
| Una regla de Protocolo | `protocolos.ts`: qué orden la rompe, qué pista da, cuánta Contención carga, cuántas veces avisa y qué castigo pone; y su nota en `CLAVES` de `brumalta.ts` |
| Un poder de expediente | la acción en `acciones.ts` y su entrada en `poderes` de la anomalía; no va en `personajes.ts` |
| Un elemento o un estado | su tipo en `tipos.ts` y su ficha en `elementos.ts` o `estados.ts`; lo que hace un estado, en `actuar()` y `pasarEstados()` de `motor.ts` |
| Un efecto que aún no existe | el tipo `Efecto` de `tipos.ts` y `EFECTOS` de `motor.ts`; si falta uno de los dos, no compila |

`src/datos/catalogos.test.ts` comprueba que todo encaja: un nombre mal escrito falla en los tests y no jugando. Los menús del pueblo con más de seis opciones van por páginas solos (`paginaMenu()`).

**Lo que se puede ordenar sale de un solo sitio**: `ordenesLegales()` (`src/combate/ordenes.ts`) da las órdenes posibles de cada cual, con los objetos ya apartados y el sello de la ronda; la escena pinta sus menús con ella y los bots eligen de la misma lista. `planificarRonda()` ordena los turnos y `cerrarRonda()` pasa a la siguiente; ahí, y solo ahí, se deshace la ronda (`inicioRonda` es la foto del grupo al empezarla). Antes de aplicar nada, el motor pregunta `porQueNo()`: es la misma respuesta para el menú y para el combate.

El balance se mide con bots (`src/combate/bots.ts`, que el juego no usa) y `balance.test.ts` fija lo que tiene que sentirse: ignorar la regla sale peor, y con cabeza se gana. Al cambiar números de `src/datos/`, es lo primero que avisa.

## La partida y cómo se guarda

- **Una partida por sesión** (`sesion`, en `src/progreso/guardado.ts`). Las escenas leen `sesion.partida` y escriben con `sesion.guardar()`; ninguna toca `localStorage`. Manda la de memoria: si el navegador no deja escribir, no se pierde nada mientras la página siga abierta, se dice («Solo en esta sesión») y se vuelve a intentar en cada cambio.
- **Versión 2**: a lo de siempre (grupo, dinero, bolsa, equipo, claves, expedientes, afinidades) añade fase, mapa, casilla, pistas, encuentros resueltos, marcas (compuertas, armarios) y desenlace. Una de la versión 1 se migra entera y queda en Brumalta con el caso por investigar. Al subir la versión, el paso va en `migrar()` y su prueba en `guardado.test.ts`.
- **`leerPartida()` no se fía**: exactamente un Fluxor, una Pristel y un Crawly, una casilla que se pueda pisar y una fase que cuadre con el desenlace. Lo que no se entiende o viene de una versión más nueva no se pisa: solo al empezar de cero se aparta una copia (`expediente-0-partida-apartada`) y se escribe encima.

## El mapa y su arte

- **Rejilla lógica y dibujo van por separado.** La rejilla es de 16 px (`TAM_TILE`): con ella se camina, se choca y se interactúa. El arte viene a 32 px, que es el mismo dibujo de 16 doblado, y se pinta a la mitad (`ESCALA_ARTE`), nítido y sin filtrar.
- **El suelo** es el texto de `MAPA_BRUMALTA` (`brumalta.ts`) y se pinta una vez en un lienzo (`suelo.ts`), con los bordes de cada camino sacados de sus esquinas. **Lo que se levanta del suelo** está en `decorado.ts`: qué dibujo, en qué casilla y cuánto ocupa. De ahí salen a la vez el choque y el orden de pintado, así que no se pueden desajustar; un test comprueba que nada tapa a un vecino, una nota o una anomalía.
- **Quién lleva qué silueta**, en `REPARTO` (`src/arte/reparto.ts`). Cambiar a Crawly de aspecto es cambiar una palabra. Las láminas son `<gesto>_<dirección>.png`, de 48×64 por fotograma (4 en reposo, 6 andando), con los pies en el mismo punto.
- **La noche** (`noche.ts`) es un velo por encima de todo, con las luces sumadas encima y los rótulos por encima de las luces.

## Resolución interna

Diseño sobre 480×270 con `pixelArt: true` y `roundPixels`, pero el lienzo toma la forma de la pantalla (`Scale.EXPAND`): nunca menos que 480×270 y, lo que sobra, es más escenario en vez de franjas. Las coordenadas de diseño no cambian: `vistaDe()` (`src/interfaz/vista.ts`) dice hasta dónde llega cada borde y lo que va pegado a uno se ancla a él. En el pueblo hay dos cámaras, mapa e interfaz: todo lo que se cree en la interfaz pasa por `soloInterfaz()`. El combate se vuelve a pintar entero al cambiar de tamaño (`montar()`), y sus medidas salen de `geometriaCombate()`. Al empezar en un móvil se pide pantalla completa (`src/interfaz/pantalla.ts`); el iPhone no la ofrece en páginas web, solo si se añade a la pantalla de inicio.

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
