# EXPEDIENTE 0 · Archivo de anomalías

RPG por turnos estilo años 90/00 (Final Fantasy VI, Wild Arms) de terror cósmico y sátira, en una Tierra distópica donde PEC se hizo cargo de lo inexplicable. Vista cenital, pixel art, grupo de tres exagentes, combate clásico con Atacar, Habilidades, Magias, Objetos, Defender y Huir, niveles y equipo, y encima de ese núcleo una capa especial: **el Protocolo** y contener/eliminar. El juego crece por actos y zonas: la demo es **Brumalta, la primera zona del acto I**, y la segunda es **La Clasificadora**. Las anomalías se clasifican por papeleo: **Archivable**, **Sellada** y **Sin expediente**.

> «Lo que está archivado, no puede tocarte.» Es mentira.

## Estado honesto

- ✅ Diseño completo de Brumalta y de los sistemas (`docs/diseno.md`).
- ✅ Arquitectura y hoja de ruta por hitos probables (`docs/arquitectura.md`, `docs/hoja-de-ruta.md`).
- ✅ Base de código: TypeScript + Vite + Phaser 3, escena de arranque con título y lógica de combate pura con tests.
- ✅ **Hito 2: Brumalta caminable.** Pueblo por tiles generado por código (plaza con reloj 6:66, calles, casas, farolas de gas, estación y archivo municipal cerrado), grupo en fila (Fluxor, Pristel y Crawly), colisiones, cámara que sigue, teclado (flechas/WASD) y joystick táctil con botón de acción. Adelanto del hito 3: 3 NPCs con diálogo (panadera, revisor y niño) y la primera clave del Protocolo escondida junto al archivo.
- ⚔️ **Adelanto del hito 4: primer combate jugable de prueba.** Combate por turnos clásico con Fluxor, Pristel y Crawly (PV/PM/cordura, orden por agilidad, menú Atacar/Habilidades/Magias/Objetos/Huir), capa Protocolo «Nunca repitas» (primera ruptura avisa, segunda castiga), barra de Contención con opción Contener al llenarla, victoria por eliminar o contener, huida y derrota sin castigo duro. Controles de teclado y menús táctiles.
- 📱 **Correcciones del playtest en móvil (2026-12-30):** menú de combate en rejilla de 2 columnas con celdas grandes separadas y feedback al tocar (se confirma al soltar), mensajes uno a uno que avanzan con toque/tecla o solos tras tiempo de lectura suficiente, y HUD de estado en dos líneas con barras de PV/PM/cordura para que nada se corte en pantalla. Medidas en `src/combate/interfaz.ts`, con tests.
- 📈 **Progresión clásica persistente (2026-12-30):** niveles con curva de experiencia y crecimiento por personaje, equipo (arma/protección/sello, una mejora por ranura y personaje), tienda y posada en Brumalta, pantalla de estado del grupo (botón GRUPO o tecla G) y guardado automático en el dispositivo con opción de borrar partida. PV/PM/cordura e inventario persisten entre combates; derrota = posada al 50% y −10% de dinero. Balance anti-rotura según Javi: experiencia decreciente al superar el nivel de la zona y enemigos que escalan en parte si el grupo pasa del nivel 10, para que subir niveles dé ventaja sin convertir el juego en un paseo (fórmulas en `docs/diseno.md` §7).
- 🖥️ **Paneles corregidos y pantalla de resultados (2026-12-30, playtest con capturas):** Grupo, tienda, posada y diálogo son paneles opacos en capa alta (ningún sprite del pueblo se pinta encima ni se ve a través), con texto ajustado dentro de cada botón, botones en su propia zona sin tapar estadísticas, táctil fiable con objetos directos (sin contenedores) y cierre tocando fuera. Tras cada combate, pantalla de resultados estilo Final Fantasy: experiencia, dinero, botín, nivel y barra de experiencia por personaje, y estadísticas que suben antes→después; versión breve en huida/derrota. Geometría y ajuste de texto en `src/interfaz/paneles.ts`, con tests. Segunda ronda de capturas el mismo día: cabecera de resultados en líneas separadas (subtítulo, experiencia, dinero y botín ya no se superponen) y pantalla de Grupo con zonas separadas para que los botones no tapen la línea de guardado; todo se lee completo sin scroll.
- 🛠️ **Fallos corregidos y combate en datos (2026-12-30):** el grupo camina en fila sin amontonarse, HUD siempre visible, controles sin repeticiones y con vuelta atrás, orden corregible en combate, aviso de girar el móvil y, por dentro, acciones, anomalías, protocolos y encuentros como datos en `src/datos/`. Detalle en `docs/hoja-de-ruta.md`.
- 📺 **Pantalla completa y adaptable (2026-12-30):** el juego ocupa toda la pantalla en móvil, tableta y PC, también al girar en mitad de un combate. Pide pantalla completa al empezar en el móvil; en PC, tecla F.
- 🗂️ **La estrategia (2026-12-30):** el Protocolo empieza oculto y hay que descubrirlo; para contener, primero debilitar; romper la regla vacía la Contención y trae represalia. Contener da expedientes que enseñan poderes; eliminar, dinero y equipo. Tres reglas en Brumalta, cada una en su sitio y con su nota. Detalle en `docs/diseno.md` §4.
- 🧪 **La progresión (2026-12-30):** cada anomalía teme un elemento y resiste otro, hay estados (veneno, ceguera, mudez y en trámite, entre otros), cada nivel del 2 al 7 enseña una técnica y el equipo obliga a elegir entre dos mejoras por ranura. Todo en Grupo › Agentes. Detalle en `docs/diseno.md` §4 y §7.
- 🎨 **Brumalta con pixel art (2026-12-30):** el pueblo empezó con una selección de *Starter Village*, de TheTogi (créditos y licencia en `public/assets/CREDITOS-ARTE.md`). Quedan suyos los árboles, las vallas, los puestos y los objetos sueltos.
- 🌫️ **Entornos de PixelLab (2026-12-31):** Brumalta, el vagón, las tres salas del Archivo y los fondos de batalla, con el mismo plano, las mismas colisiones y las mismas rutas. El fondo cambia con el sitio de la pelea y con cómo se coja el móvil, y la tienda, la posada, el título y el cierre tienen su escena detrás. Qué sigue por código: `docs/hoja-de-ruta.md`, hito 5.
- 🕰️ **Brumalta se juega de tren a tren (2026-12-30):** llegada, investigación, Archivo inundado, el Relojero, dos desenlaces y cierre. Se ha recorrido entero en navegador, por las dos vías, con guiones que juegan solos. **Falta que lo juegue una persona**: ni la duración ni si se entiende están medidas.
- 🚂 **Conversación en el tren (2026-12-31):** el grupo se presenta antes de llegar, con el texto de Javi.
- ⏱️ **Invocar a un jefe contenido (2026-12-31):** contener al Relojero deja llamarlo una vez por combate para que ninguna anomalía actúe en una ronda; eliminarlo paga entero y deja un arma. La barra sube cumpliendo el Protocolo y recibiendo golpes. Detalle en `docs/diseno.md` §4. El nombre, los textos y la animación son provisionales.
- 🔧 **Estabilización de Brumalta (2026-12-31):** se ve igual con WebGL y sin él, las simulaciones distinguen perder de no acabar, dos pestañas no se pisan la partida y el combate se lee mejor. Detalle en `docs/hoja-de-ruta.md`, hito 5.
- 🎒 **Equipo, objetos y encuentros (2026-12-31):** Grupo abre con Equipo y Objetos: se compara antes de cambiar, un sello se puede pasar de uno a otro y la bolsa se usa también andando. Por el pueblo ya no hay anomalías esperando con cartel: salen tumores al andar, por distancia, con seis criaturas comunes, cada una en su sitio y con su regla, y del Archivo al tren se vuelve sin peleas. Detalle en `docs/diseno.md` §4 y §7.
- 🕴️ **Sprites definitivos (2026-12-31):** hechos por Javi con PixelLab. El grupo camina y reposa en ocho direcciones y en combate reposa, ataca, encaja golpes y cae; igual el Relojero, que además rebobina, el Archivero ahogado, el Sello viviente y los tumores del pueblo. Cada bando mira al otro, con el móvil tumbado o de pie; los giros del Relojero y de los tumores son **provisionales**. Los vecinos, también quienes llevan la tienda y la posada, respiran y miran a quien se les acerca. Detalle en `docs/hoja-de-ruta.md`, hito 5.
- 🧂 **Sales de amoníaco (2026-12-31):** levantan a quien ha caído, en combate o andando, con un tercio de sus PV. Se compran en la tienda y una partida nueva trae unas. Precio y cifra, provisionales.
- 🏁 **Demo cerrada (2027-01-01):** Brumalta entera, de tren a tren, con entornos propios, un solo dibujo del grupo para el mapa, los retratos y el combate, y dos poderes que se aprenden conteniendo: *Marea de tinta*, del Archivero, y *Precinto*, de los dos Sellos.
- 🧷 **Provisional, para validar por Javi:** los textos de Brumalta (menos la conversación del tren, que es suya), la forma de la mazmorra, los números del Relojero y lo que cambia en Brumalta con cada desenlace. Lista en `docs/hoja-de-ruta.md`, hito 5.
- 🧳 **La Clasificadora, segunda zona (2027-01-01), pendiente de que Javi la juegue:** al cerrar Brumalta, el título ofrece «Continuar el viaje» con el mismo grupo, equipo y dinero. Vagón Archivo, puesto fronterizo con su tienda y su café, sala de maletas, un laberinto de enigmas, tres criaturas comunes, un jefe, dos desenlaces y un Protocolo nuevo, «No contestes cuando te nombren». Las partidas de antes siguen valiendo. Qué es provisional: `docs/hoja-de-ruta.md`, hito 7.
- ⛺ **Ampliación de La Clasificadora (2027-01-02), pendiente de que Javi la juegue:** el puesto pasa a ser una ciudad con campamento, muelles y cinta, vecinos con oficio y una familia que lleva veintisiete años en la cola. Firmar en la consigna tiene una consecuencia que hay que arreglar antes de bajar. El laberinto son ahora tres sectores con algo que hacer en cada uno, montacargas y una sala para recuperar la cordura. Lo que se firme por esa familia, o no firmar, cambia quién está dónde al final. Detalle en `docs/hoja-de-ruta.md`.
- 📼 **Apertura (2027-01-02), pendiente de que Javi la vea:** «Gracias por su colaboración», noventa segundos con guion de Javi al empezar una partida. Se salta desde el primer fotograma, se entiende sin sonido y acaba en la conversación del tren. Continuar no la repite.
- ❌ Aún sin sonido ni música.
- 🌐 Demo pública en GitHub Pages con despliegue automático desde `main` (workflow incluido): https://damoncaos.github.io/expediente-0-archivo-de-anomalias/

## Cómo ejecutar en local

Requisitos: Node.js 20 o superior.

```bash
npm install
npm run dev      # servidor de desarrollo (Vite)
npm test         # tests de la lógica pura (Vitest)
npm run build    # comprobación de tipos + build de producción
npm run simular  # las dos zonas peleadas por bots, con semillas fijas (balance)
npm run visual   # ¿se ve igual con y sin WebGL? (tras el build; pide Playwright)
npm run pantallas # la apertura y la segunda zona en un móvil emulado, de pie y tumbado, con capturas (igual)
```

## Estructura

```
docs/            diseño, arquitectura y hoja de ruta
src/main.ts      configuración de Phaser y arranque
src/escenas/     escenas de Phaser (arranque, apertura, mapa, combate, expediente final)
src/datos/       contenido como datos puros (mapas, guion, pistas, acciones, anomalías, protocolos, encuentros, qué sale en cada zona)
src/historia/    por dónde va la historia y qué pasa al tocar cada cosa (puro, con tests)
src/combate/     motor de combate puro, sin Phaser, testeable
src/arte/        carga del pixel art, figuras animadas, suelo, noche, reparto de vecinos y dibujos por código
src/mapa/        fila del grupo por el mapa y encuentros al azar (puro, con tests)
src/entrada/     teclado: una pulsación, una acción (puro, con tests)
src/progreso/    niveles, equipo, economía y guardado (puro, con tests)
src/interfaz/    geometría y ajuste de texto de paneles (puro, con tests)
tools/           simulador de balance y regresión visual
index.html       página contenedora
```

## Hoja de ruta resumida

1. Diseño y base (este commit)
2. ✅ Pueblo de Brumalta caminable con colisiones
3. ✅ Diálogo, rutinas y tres pistas
4. ✅ Combate clásico por turnos con Protocolo encima
5. Archivo inundado y jefe, el Relojero: hecho y estabilizado, a falta de la prueba de Javi
6. Demo pública en GitHub Pages
7. La Clasificadora, segunda zona: jugable, a falta de la prueba de Javi

Detalle y criterio de «hecho» de cada hito en `docs/hoja-de-ruta.md`.

Cómo probar las dos zonas, con y sin ayuda: `docs/guia-de-prueba.md`.

## Autor

Proyecto personal de Javi (DamonCaos), desarrollado en abierto, commit a commit.

## Arte

Los entornos, el grupo, las anomalías y los vecinos son de Javi,
generados con **PixelLab** (https://www.pixellab.ai), que permite el uso
comercial. Los árboles y los objetos del pueblo son de *Starter Village*, de
**TheTogi**
(https://thetogi.itch.io/starter-village-top-down-rpg-pack). Ningún arte está
cubierto por la licencia del código y el de TheTogi no puede sacarse de aquí
para compartirse suelto; condiciones y detalle en
`public/assets/CREDITOS-ARTE.md`. No subir packs ni ZIP enteros al repo.
