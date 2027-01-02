# Arquitectura — EXPEDIENTE 0

## Decisiones base

- **TypeScript + Vite + Phaser 3**, esta vez Phaser de verdad desde el día uno: escenas, tilemaps, sprites y física Arcade para colisiones. Sin capas mezcladas sin declarar.
- **Lógica de combate separada de Phaser**: `src/combate/` contiene tipos y funciones puras (sin imports de Phaser), testeables con Vitest. La escena de combate solo pinta el estado y recoge órdenes.
- **El combate son datos**: el motor no conoce a nadie por su nombre. Acciones, objetos, equipo, elementos, estados, personajes, anomalías, protocolos y encuentros son catálogos en `src/datos/`; el motor solo sabe aplicar sus efectos.
- **Arte con permiso y por capas** (cambia el 2026-12-30; antes, solo por código): se usa la selección de *Starter Village* de `public/assets/brumalta/`, con su licencia y créditos en `public/assets/CREDITOS-ARTE.md`. Nada entra sin licencia confirmada, y no se suben packs enteros. Desde el 2026-12-31, los entornos son de PixelLab (`public/assets/entornos/`). Lo que no trae nadie (notas, vías, losas, asientos, puertas, compuertas y luces) se dibuja por código en `src/arte/`.

## Estructura de carpetas

```
docs/                 diseño, arquitectura, hoja de ruta
src/main.ts           configuración de Phaser (tamaño, pixel art, escenas)
src/escenas/          EscenaArranque, EscenaIntro, EscenaMapa (con MenusMapa), EscenaCombate, EscenaExpediente
src/combate/          tipos, motor, combatientes y geometría del combate (puro, con tests)
src/datos/            catálogos de combate y equipo, mapas, guion y pistas de Brumalta
src/arte/             carga del pixel art, figuras animadas, suelo, interiores, fondos de batalla, telones, noche; por código: objetos, láminas y trazos de combate
src/progreso/         niveles, equipo, economía y guardado (puro, con tests)
src/mapa/             fila del grupo por el mapa y cuenta de los encuentros al azar (puro, con tests)
src/entrada/          una pulsación, una acción; tocar fuera cierra el panel (puro, con tests)
src/interfaz/         geometría de paneles y del título (puro, con tests), pantalla adaptable y pantalla completa
src/historia/         por dónde va la historia (puro, con tests)
tools/                simulador de balance, regresión visual y conversión de sprites y entornos (no van en el juego)
index.html            contenedor
```

## Añadir contenido de combate

| Para añadir… | Se toca |
|---|---|
| Una habilidad o magia | `acciones.ts` y, en `personajes.ts`, `acciones` (desde el principio) o `aprende` (al llegar a un nivel) de quien la use. Caben cinco por menú y personaje |
| Un objeto consumible | `objetos.ts` (sale solo en la tienda): sus efectos y su `uso` (`ambos`, `mapa`, `combate`, o `caso` si es una llave o un papel, que ni se gasta ni se vende). Lo que un efecto hace andando está en `ANDANDO`, de `src/progreso/bolsa.ts`. Con el efecto `reanimar` es para quien ha caído, y solo para él: menús, bolsa y bots lo saben por `esParaCaidos` |
| Una pieza de equipo | `equipo.ts`: bonos, elemento del arma, elementos que refuerza o resiste, estados que evita y `compartida` si la puede llevar cualquiera |
| El retrato de alguien | el fichero en `public/` y su ruta en `retrato`, en `personajes.ts`. Sin él sale su dibujo del mapa (`src/arte/retrato.ts`) |
| Una anomalía | su ficha en `anomalias.ts` (con qué teme y qué resiste, su botín y los poderes que enseñan sus expedientes) y su figura en `src/arte/figuras.ts`; si espera a la vista en un mapa, también en `AL_ACECHO` |
| Una anomalía que se salga de lo normal | en su ficha: `clase` y `numero`; `observaciones`, si no hay expediente que leer; `rebobina`, si deshace rondas y cada cuántas; `arena`, si lleva un reloj de arena, con cuántas rondas dura y cuánto cura al darse la vuelta; `sinTocar`, el estado que gana si nadie le hace daño en una ronda. El motor mira la ficha, nunca el nombre |
| Un combate | `encuentros.ts`: qué anomalías (hasta 4, se pueden repetir), qué Protocolo, qué nivel de zona y `unico` si solo pasa una vez. Si está a la vista, su `cosa(...)` en `src/historia/cosas.ts`; si sale andando, en su sector de `tumores.ts` |
| Encuentros al azar en una zona | `tumores.ts`: el mapa y sus sectores, con cuánta `actividad` y qué formaciones, su peso y desde qué nivel; dónde no sale nada (`tranquilo`) y cada cuántas casillas (`cada`). Un mapa que no esté ahí no tiene |
| Una regla de Protocolo | `protocolos.ts`: qué orden la rompe, qué pista da, cuánta Contención carga, cuántas veces avisa y qué castigo pone; y su nota en `CLAVES` de `brumalta.ts` |
| Un poder de expediente | la acción en `acciones.ts` y su entrada en `poderes` de la anomalía; no va en `personajes.ts` |
| La invocación de un jefe | una entrada en `invocaciones.ts`: de qué especie es, a quién va, sus efectos y sus textos. La barra, el menú, el Archivo y el guardado la leen de ahí; se tiene en cuanto hay expediente suyo (`invocacionesDe`) |
| Un elemento o un estado | su tipo en `tipos.ts` y su ficha en `elementos.ts` o `estados.ts`; lo que hace un estado, en `actuar()` y `pasarEstados()` de `motor.ts` (si solo quita el turno, basta con `pierdeTurno` en su ficha; si se cuenta por rondas enteras y no por turnos, `porRondas`) |
| Un efecto que aún no existe | el tipo `Efecto` de `tipos.ts` y `EFECTOS` de `motor.ts`; si falta uno de los dos, no compila |

`src/datos/catalogos.test.ts` comprueba que todo encaja: un nombre mal escrito falla en los tests y no jugando. Los menús del pueblo con más de seis opciones van por páginas solos (`paginaMenu()`).

**Lo que se puede ordenar sale de un solo sitio**: `ordenesLegales()` (`src/combate/ordenes.ts`) da las órdenes posibles de cada cual, con los objetos ya apartados y el sello de la ronda; la escena pinta sus menús con ella y los bots eligen de la misma lista. `planificarRonda()` ordena los turnos y `cerrarRonda()` pasa a la siguiente; ahí, y solo ahí, se deshace la ronda (`inicioRonda` es la foto del grupo al empezarla). Antes de aplicar nada, el motor pregunta `porQueNo()`: es la misma respuesta para el menú y para el combate.

**Lo que se ve al ejecutar una orden** sale de sus efectos: `gestoDe()` (`src/arte/trazos.ts`) elige golpe, magia (con el color de su elemento), ayuda, mirada, guardia o Contención. Una acción nueva ya tiene gesto. Ninguno dura más que el mensaje más corto: ver más no alarga los turnos.

El balance se mide con bots (`src/combate/bots.ts`, que el juego no usa): `npm run simular` juega la demo entera (`tools/simulador.ts` lleva las cuentas, con tests; `tools/recorridos.ts` la anda casilla a casilla para medir lo que sale al paso, y `tools/ruta.ts` las imprime; un combate que llega al límite de rondas no es una derrota: se cuenta aparte) y `balance.test.ts` fija lo que tiene que sentirse: ignorar la regla sale peor, y con cabeza se gana. Al cambiar números de `src/datos/`, es lo primero que avisa.

## La historia y el mapa

- **`src/historia/` decide y `EscenaMapa` pinta.** `cosasDe(partida)` dice qué hay en el mapa de ahora y con qué se puede tocar; `interactuar(partida, id)` devuelve un `Suceso`: la partida nueva, lo que se lee, la lámina que se enseña y qué viene después (viaje, combate, tienda, agua…). `alLlegar`, `trasCombate`, `darCuerda`, `volverALaPosada` y `subirAlTren` hacen lo mismo en sus momentos. La escena no sabe nada del argumento: guarda la partida, lee las líneas y atiende a `despues`.
- **Una sola escena de mapa.** Mapa y casilla salen de la partida (`mapa`, `posicion`); viajar es volver a abrir la escena. La casilla se apunta al interactuar, cada dos segundos y medio si ha cambiado, al ocultar la página y al salir al título.
- **Lo que sale al paso va por distancia, no por tiempo** (`src/mapa/tumores.ts`). Se sortea cuántas casillas faltan y se descuenta lo que el líder avanza de verdad, ya resueltos los choques, píxel a píxel: con la misma semilla sale lo mismo en la misma casilla a 30, 60 o 120 fotogramas. Empujar una pared, estar quieto, hablar, los menús y lo que esté al alcance de la mano no cuentan. Al saltar uno ya queda sorteado el siguiente, así que nunca hay dos esperando ni sale otro por recargar. Su azar es aparte del de los combates.
- **Se guarda de una vez. Lo que ocurre y lo que se cobra van en el mismo `sesion.guardar()`, antes de leerlo: recargar a mitad de un diálogo o en los resultados de un combate no repite nada.
- **Se recorre en los tests.** `historia.test.ts` anda por la rejilla de casa en casa, prueba las dos vías y explora todas las situaciones del Archivo (compuertas, desagüe, combates, recargas) para asegurar que nunca se encierra a nadie.

| Para añadir… | Se toca |
|---|---|
| Un mapa | `mapas.ts`: letras, entrada, ambiente; si trae una letra nueva, quién la pinta en `src/arte/interiores.ts` (un test avisa) |
| Algo que tocar | su `cosa(...)` en `cosas.ts` y qué pasa en `historia.ts`; lo que se lee, en `guion.ts` |
| Una pista del caso | `PISTAS` en `caso.ts`; sale sola en Grupo › El caso |
| Una pantalla de menú del mapa | `MenusMapa.ts` |
| Una zona | su entrada en `ZONAS` (`zonas.ts`): vagón, calle, lo que se pisa antes y después de abrir el sitio del jefe, dónde se despierta, quién cobra, tienda y descanso; su hoja final en `hojas.ts`, sus pistas en `caso.ts` y su historia en un fichero propio de `src/historia/`, como `clasificadora.ts`. El orden de las zonas es `ORDEN_ZONAS` |

**Cada zona decide lo suyo y comparte lo demás.** `historia.ts` reparte según `partida.zona`; los pasos que valen para todas (leer, apuntar una pista, viajar, pelear una vez) están en `pasos.ts`. Un suceso puede acabar además en una pregunta (`pregunta`, con sus opciones), un `paron` del tren o un `silencio` antes de lo siguiente. `paseo.ts` recorre las zonas en los tests como lo haría quien juega.

**La ciudad de la segunda zona** va aparte: los sitios en `src/datos/ciudad.ts`, lo que se lee en `guion-ciudad.ts`, lo que hay en `src/historia/cosas-ciudad.ts` y lo que pasa en `src/historia/ciudad.ts`. Lo que la historia pone y quita en un mapa (la casa a medio montar, las sillas del torno) sale de `piezasDe` y cuenta para colisiones, guardado y pruebas igual que el decorado fijo. Las frases del trío que faltan por escribir tienen su hueco en `guion-trio.ts`: con algo dentro, salen solas. Las que se dicen andando (`AL_PASAR`) van en un globo sobre quien habla, sin parar la marcha, y se callan al abrir otra cosa; dónde saltan, en `src/historia/al-pasar.ts`.

**La familia** son tres ficheros: `guion-familia.ts`, lo que se lee; `cosas-familia.ts`, una tabla `SITIOS` con quién está dónde según lo firmado y cómo acabó la zona; y `familia.ts`, qué hace falta para poder firmar. Lo decidido es una marca, `ibarra-…`, que se pone al terminar de leer. Una pregunta que no se puede deshacer lleva `sinVuelta` y empieza en la opción de no hacerlo.

**El laberinto** va igual, en `laberinto.ts` y `cosas-laberinto.ts`, con sus tres salas en `src/datos/sectores.ts` y lo que se lee en `guion-laberinto.ts`. El orden entero es una lista, `CAMINO` (`src/datos/clasificadora.ts`): de ahí salen el «adelante» y el «atrás» de cada sitio. Lo que abre cada sala es una marca (`ABIERTO`) y no se pide dos veces. Las maletas de las cintas son una sola marca, `cintas-XY`. Hasta dónde se vuelve al fallar lo dice `REGRESO`, y `npm run simular -- regreso` mide lo que cuesta cada opción.

**El azar del laberinto** se tira en el momento de fallar (`azar`, en el `Contexto` de `pasos.ts`; en el juego, `Math.random`), no sale de la partida guardada: cualquiera de los tres castigos puede tocar en cualquier puerta, y el mismo fallo desde el mismo guardado no trae lo mismo. La escena guarda el resultado antes de contarlo, así que recargar después no lo quita. Las pruebas y las simulaciones pasan su propio `azar` para repetirse. Las puertas, sus rótulos y cuál es la buena son datos (`ENIGMAS`, en `guion-clasificadora.ts`).

**La megafonía** es un Protocolo con `anuncia`: `anunciar()` (`src/combate/llamada.ts`) elige a quién nombra y qué le pide entre las órdenes que de verdad puede dar, y el motor solo compara. La etiqueta de cada agente va en el estado del combate y no se guarda en la partida; quién firmó en consigna, sí (`responsable`).

## La partida y cómo se guarda

- **Una partida por sesión** (`sesion`, en `src/progreso/guardado.ts`). Las escenas leen `sesion.partida` y escriben con `sesion.guardar()`; ninguna toca `localStorage`. Manda la de memoria: si el navegador no deja escribir, no se pierde nada mientras la página siga abierta, se dice («Solo en esta sesión») y se vuelve a intentar en cada cambio.
- **Versión 3** (2027-01-01), en tres partes: `compartido`, lo que viaja con el grupo (niveles, dinero, bolsa, equipo, claves, expedientes, afinidades); `zona`, la que se está jugando (fase, mapa, casilla, pistas, encuentros resueltos, marcas, desenlace, responsable y lo que falta para el próximo encuentro); y `casos`, cómo quedó cada zona cerrada. Por dentro sigue siendo una sola `Partida` plana: la separación está en `serializarPartida()` y `leerPartida()`. `empezarZona()` archiva la zona cerrada y abre la siguiente sin tocar lo compartido. Las de la versión 2 se migran a esa forma, también con Brumalta terminada, y su final se sigue pudiendo releer; las de la 1, pasan antes por la 2. Al subir la versión, el paso va en `migrar()` y su prueba en `guardado.test.ts`.
- **`leerPartida()` no se fía**: exactamente un Fluxor, una Pristel y un Crawly, una casilla que se pueda pisar y una fase que cuadre con el desenlace. Lo que no se entiende o viene de una versión más nueva no se pisa: solo al empezar de cero se aparta una copia (`expediente-0-partida-apartada`) y se escribe encima.

## El mapa y su arte

- **Rejilla lógica y dibujo van por separado.** La rejilla es de 16 px (`TAM_TILE`): con ella se camina, se choca y se interactúa. El arte de Starter Village viene a 32 px, que es el mismo dibujo de 16 doblado, y se pinta a la mitad (`ESCALA_ARTE`), nítido y sin filtrar; el de PixelLab ya está a su tamaño.
- **El suelo** es el texto de `MAPA_BRUMALTA` (`brumalta.ts`) y se pinta una vez en un lienzo (`suelo.ts`), con los bordes de cada camino sacados de sus esquinas. **Lo que se levanta del suelo** está en `decorado.ts`: qué dibujo, en qué casilla y cuánto ocupa. De ahí salen a la vez el choque y el orden de pintado, así que no se pueden desajustar; un test comprueba que nada tapa a un vecino, una nota o una anomalía.
- **Los entornos** salen del ZIP de PixelLab con `python3 tools/entornos.py <zip>`, que recorta, limpia nieblas y halos, endereza lo que viene en isométrico y separa lo que cambia con la historia (la hora de la torre). Cada carpeta de `public/assets/entornos/` tiene su tabla, y un test que avisa si falta o sobra un fichero:
  - `pueblo/`, en `DIBUJOS` (`decorado.ts`). Con `eje`, el dibujo es de PixelLab y puede ser más ancho o más alto que su huella: el choque sigue saliendo solo de la huella. Los demás se oscurecen al cargarlos, porque los nuevos ya son de noche.
  - `clasificadora/`, las salas enteras en `DE_MAPA` (`salas.ts`) y las piezas del puesto en `decorado.ts`. Sale de sus ZIP con `python3 tools/clasificadora.py <zip>` y, lo de la ampliación, `python3 tools/ampliacion.py <zip>`.
  - `interiores/`, en `PIEZAS_INTERIOR` (`interiores.ts`). Lo que asoma por encima de la primera fila va en `SOBRE_EL_MAPA`, y la cámara lo tiene en cuenta.
  - `batalla/`, en `FONDOS` (`fondos.ts`): uno por sitio y postura. El centro se ensancha repitiendo tejas, sin estirar; la hora de la torre va en una pieza aparte.
  - `telones/`, en `TELONES` (`telones.ts`): escenas enteras detrás de un menú o de un texto, a tamaño entero y con un punto que nunca se recorta.
- **La apertura** son un guion, un montaje y una escena. Los textos de Javi, tal cual, en `src/datos/guion-intro.ts`. Qué se ve y qué se lee en cada instante, en `src/interfaz/intro.ts`: `verEn(t)` y `textosEn(t)` son funciones del segundo, sin estado, así que cualquier momento se puede pintar o probar suelto. Lo que se mueve es una toma: una hoja de poses (`TOMAS`, con lo que mide cada una) y una tabla de exposiciones en milisegundos desde el principio de la apertura, que `toma()` pasa una sola vez al tiempo de su plano. Cada plano declara en `usa` las imágenes que enseña, y un test lo recorre a la milésima. El rebobinado es el mismo rescate con el tiempo al revés. `EscenaIntro` solo lo pinta, con una cámara para el plano, que recorta lo que se sale, y otra para el texto y «Saltar». Sus imágenes (`public/assets/intro/`, de `python3 tools/intro.py`, que lee lo que hay en `assets-source/pixellab/intro-gracias-por-su-colaboracion/`, dibuja las tomas en `tools/intro_tomas.py` y quita lo que ya no se usa; con `--comprobar` solo avisa si algo no coincide) se cargan ya dentro, con el botón puesto, y se sueltan al salir; si alguna no llega, se va al tren. Lo escrito en las cosas (carteles, fichas, la portada) va a tamaño de pantalla y pegado a su pieza.
- **Las figuras** (el grupo, las anomalías y los vecinos) están en `FIGURAS` (`src/arte/figuras.ts`): qué gestos tiene cada una, a qué ritmo y con qué órdenes ataca. Salen de los ZIP de PixelLab con `python3 tools/sprites.py <carpeta>`, ya a su tamaño en pantalla: no se escalan al pintar. En combate las mueve `FiguraCombate` (`figura.ts`), que vuelve sola al reposo. Cada bando mira al otro: el lado lo elige `ladoDe()` según dónde esté el rival (de perfil en apaisado; con la pantalla de pie, el grupo de espaldas y las anomalías de frente). Una anomalía usa la suya con poner su nombre en el campo `dibujo` de su ficha. El Reloj de arena no ataca con su gesto de ataque: es ponerse boca abajo, y se guarda para cuando se le acaba la arena.
- **Lados de combate.** El grupo tiene ataque, daño y muerte hacia el oeste y el norte; el Archivero y el Sello, todo hacia el sur y el este. **Provisional**, en `tools/gestos.py`: el Relojero y los tumores, que solo vienen mirando al sur, se voltean hacia el grupo; y el reposo del grupo sale de su pose. Cuando un ZIP trae gestos hacia el este, `tools/sprites.py` los usa sin tocar nada más. Cada ZIP se llama como quien sale dibujado, y la herramienta lo comprueba.
- **Un solo dibujo del grupo**, para mapa, retrato y combate: el de `fluxor-oeste-norte.zip` y sus parecidos (2027-01-01, lo elige Javi). A Fluxor y a Crawly se les aclara la ropa, que de noche no se distinguía (`ROPA`, en `tools/sprites.py`). **Provisional**, en `tools/gestos.py`: ese dibujo no trae animación de caminar, y las piernas de los tres salen de la del dibujo anterior de Fluxor (`fluxor.zip`), con los colores de cada cual; el cuerpo es el suyo y los brazos no se mueven. Cuando haya `Walking` en ocho direcciones, sobran `ANDARES` y `mapa_del_grupo`.
- **En el mapa**, una lámina por persona (`mapa.png`): ocho direcciones por columnas, cuatro filas de reposo y, en el grupo, seis de paso. El reposo va con el reloj y el paso, con lo andado: empujar una pared no mueve las piernas. Los vecinos no tienen animación de caminar, así que no se mueven del sitio: miran a un lado y a otro, y a quien se les acerca. Quien espera dentro del Archivo (`AL_ACECHO`) lleva ahí su reposo de combate, de frente.
- **Andar parejo en cualquier pantalla** (`src/mapa/marcha.ts`). Nada del movimiento cuenta fotogramas: la física avanza lo que dure cada uno (`customUpdate` en `main.ts`), las piernas aguantan un fotograma en blanco sin pararse y la cámara la lleva `Seguimiento`, no `startFollow`. El líder es solo el cuerpo que choca; los tres dibujos (`grupo`) van aparte y siempre en un píxel entero de la pantalla. Lo que se toque aquí se prueba a 30, 60, 90, 120 y 144 Hz: los navegadores de prueba van despacio y no enseñan estos fallos.
- **La noche** (`noche.ts`) es un velo por encima de todo, con las luces sumadas encima y los rótulos por encima de las luces. La del farol del grupo y la de quien espera en el Archivo son la excepción: alumbran el suelo, porque encima blanqueaban los dibujos. El vagón y el Archivo llevan su propio velo, y sus luces están donde hay una llama dibujada (`llamas()`, en `interiores.ts`). Con WebGL el velo multiplica; en Canvas 2D Phaser 3.90 no lo hace nunca (lo decide antes de saber si puede) y va uno translúcido que da casi la misma luz (`velo.ts`).
- **Todo se tiene que ver igual sin WebGL.** Ahí no hay tintes ni degradados de Phaser: el color de una luz va en su mancha y el cielo del título va por franjas. `npm run visual` compara los dos en Chromium, en veinte sitios de las dos zonas y en tres segundos de la apertura, y falla si no se parecen, si dos sitios salen iguales o si alguno no es el que dice ser: cada uno declara escena, mapa, encuentro y fase, y una espera agotada es un fallo. `npm run pantallas` juega en un móvil emulado (390 × 844 y 844 × 390) la apertura y lo que de la segunda zona solo se comprueba en pantalla, mira el texto que pinta Phaser y deja las capturas en `capturas/`; con `--solo` y un trozo del nombre, una parte. Los dos llegan al juego desde fuera (`tools/navegador.mjs`): la compilación no lleva nada para ellos.
- **Los interiores** (`interiores.ts`) se pintan una vez por mapa en lienzos: suelo y paredes, una tira por fila de muebles (para que se ordenen con quien anda) y cuatro fotogramas de agua sacados de `water_tileset_animated.png`. Al mover una compuerta, el agua se funde y se ve el canal que ya estaba debajo.

## Resolución interna

Diseño sobre 480×270 con `pixelArt: true` y `roundPixels`, pero el lienzo toma la forma de la pantalla (`Scale.EXPAND`): nunca menos que 480×270 y, lo que sobra, es más escenario en vez de franjas. Las coordenadas de diseño no cambian: `vistaDe()` (`src/interfaz/vista.ts`) dice hasta dónde llega cada borde y lo que va pegado a uno se ancla a él. En los mapas hay dos cámaras, mapa e interfaz: todo lo que se cree en la interfaz pasa por `soloInterfaz()`. El combate se vuelve a pintar entero al cambiar de tamaño (`montar()`), y sus medidas salen de `geometriaCombate()`. Al empezar en un móvil se pide pantalla completa (`src/interfaz/pantalla.ts`); el iPhone no la ofrece en páginas web, solo si se añade a la pantalla de inicio.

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

## Crecimiento por zonas

El juego es algo grande, por actos y zonas, y la demo es la primera zona del acto I, Brumalta. La arquitectura debe aguantar crecer sin rehacerse: contenido nuevo (pueblos, mazmorras, anomalías, diálogos) entra como datos en `src/datos/` y escenas reutilizables, no como sistemas nuevos por zona. Las clases de anomalía (Archivable / Sellada / Sin expediente) y las reglas de protocolo son datos configurables, no código duro por enemigo.
