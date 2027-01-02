# Créditos de arte

## Personajes y anomalías (PixelLab) — `public/assets/personajes/`

Generados por Javi (DamonCaos) con **PixelLab** (https://www.pixellab.ai):

- Grupo: Fluxor, Pristel y Crawly.
- Anomalías: el Relojero, Archivero ahogado, Sello viviente, Esqueleto del
  campanario, Muerto de ayer, Masa madre, El borrón, Revisor sin billete y Reloj
  de arena humano.
- Vecinos: panadera, niño, revisor, tendera y posadero.
- De La Clasificadora: Maleta mímico, Enjambre de tickets, Burocrático fentanilo
  y Burocrático máximo; el jefe de estación, su hija, la familia de la tienda de
  campaña y los siete vecinos del campamento.

Condiciones:

- **Uso comercial permitido.** Según sus condiciones, los derechos de lo
  generado son de quien lo crea, para uso comercial y no comercial
  (https://www.pixellab.ai/termsofservice, https://www.pixellab.ai/docs/faq;
  consultado el 2026-12-31).
- PixelLab pide **no entrenar modelos de IA** con estas imágenes.
- Son arte propio de este juego: no van con la licencia del código.

No están los ZIP exportados, solo lo que usa el juego, preparado con
`tools/sprites.py`:

- `<lado>-<gesto>.png`: 9 fotogramas de combate. Reposo (`idle`), ataque, daño
  y muerte; el Relojero, además, su ataque especial (`rebobinado`). Los lados:
  `frente`, `perfil` y `espaldas`, para que cada bando mire al otro. Vienen así,
  salvo el perfil del Relojero y de los tumores, que es su gesto de frente
  volteado, y el reposo del grupo, que es su pose con el tronco subiendo y
  bajando (`tools/gestos.py`).
- `mapa.png`: una columna por dirección, desde el sur y en contra de las agujas
  del reloj. Las cuatro primeras filas son el reposo y, en el grupo, las seis
  siguientes, el paso. Quien espera en su sitio (el Archivero, el Sello, la
  maleta y los dos burocráticos) solo lleva su reposo de frente. El paso del grupo es su cuerpo con las piernas
  de otra animación de PixelLab, mientras no tenga la suya.

Se conservan las proporciones y los colores originales, salvo en la ropa de
Fluxor y Crawly, que se aclara para que se distinga de noche. En combate van a vez y
media; el Relojero y el Burocrático máximo, al doble, y los tickets, a su tamaño; en el mapa, a tres cuartos, y el niño algo más
pequeño, porque venía tan alto como los mayores. Dos retoques: al caer, fuera
las motas sueltas del último fotograma; y el Esqueleto se queda en el suelo, sin
los dos últimos, en los que se incorporaba.

## Entornos (PixelLab) — `public/assets/entornos/`

Generados por Javi (DamonCaos) con **PixelLab**, con las mismas condiciones que los
personajes: **uso comercial permitido**, no entrenar modelos de IA con ellos y
fuera de la licencia del código. El ZIP exportado no está: solo los PNG que usa el
juego, recortados y a su tamaño con `tools/entornos.py`.

- `batalla/` — un fondo por sitio (`brumalta`, `archivo`, `tren`, `puesto` y
  `laberinto`), apaisado y
  `-vertical`, y la torre del reloj aparte (`torre`), en tres cuadros: 6:66, 7:07
  y sin hora. El 7:07 está hecho a mano con el cuerpo de sus cifras.
- `pueblo/` — los edificios de Brumalta, recortados de su vista general, que está
  de frente como el mapa; la torre, con otras agujas (la del dibujo daba una hora
  cualquiera) y sin ellas (`torre-sin-agujas`); farola y fuente, más o menos a la
  mitad; y `suelo`, con la hierba y los adoquines del tileset y las losas del
  andén. La tierra es esa hierba en pardo.
- `clasificadora/` — el puesto fronterizo y sus salas, preparado con
  `tools/clasificadora.py`. Las `sala-` son láminas enteras, recortadas a 21
  por 12 casillas; lo demás son piezas sueltas sacadas de ellas y de la lámina del
  puesto: cintas, máquina, ventanillas, maletas y tienda de campaña. Dos retoques:
  el rótulo del laberinto traía letras inventadas y en su sitio sigue la tubería,
  y a los fondos de batalla del puesto y del laberinto, que eran más bajos que la
  pantalla, se les ha dado más pared repitiendo la suya. La maleta abierta va más
  pequeña, para que sea la misma que estaba cerrada. Lo de la ampliación (tiendas,
  caseta, casa desmontable, cuerdas, buzón, los bultos que pasan por la cinta, tres
  salas más y las tres del laberinto por sectores) sale de `tools/ampliacion.py`: piezas recortadas de sus láminas, las dos
  sillas del torno, también sin las urnas, y la
  pared de la cinta, montada con trozos de la misma lámina para poder moverla.
- `interiores/` — paredes, archivadores, mostrador, faroles, agua y tarima del
  vagón y del Archivo. Lo que venía en isométrico está enderezado, sin estirar:
  cada columna baja medio píxel más que la anterior. El reloj de la antesala
  lleva otras agujas y el agua, cuatro fotogramas hechos meciendo sus filas.
  Las losas, los asientos, las puertas y las compuertas siguen siendo nuestras,
  con esos colores.
- `telones/` — ocho escenas enteras: el tren exterior (título), la tienda, la
  posada, el puesto (su café), la sala de maletas (sus objetos perdidos), el vagón
  sellado (Grupo › Archivo), el vagón de pasajeros (cierre) y la sala de las tazas. Al título se le ha
  puesto la hora de la torre; al vagón sellado, noche alrededor en vez de gris.

## Apertura (PixelLab) — `public/assets/intro/`

Generada por Javi (DamonCaos) con **PixelLab**, con las mismas condiciones. Son los
planos de «Gracias por su colaboración» y las piezas que se mueven en ellos,
preparados con `tools/intro.py`; los originales están en `assets-source/pixellab/`.
Los gestos de las personas, el gato y las manos son 67 poses suyas, también de
PixelLab; las que faltaban entre una y otra (un paso, un giro de muñeca, la cinta
que cae, las hojas de la puerta, la cámara del empleado) se han sacado aquí de las
mismas piezas o dibujado a mano. Donde la lámina no
contaba lo que dice el guion, el plano se ha montado aquí con sus mismos trozos y
con personajes sueltos: la boca y el patio, las manos de la vitrina, el vigilante
que pierde la suya, la familia y su portal, las fichas y la comida de empresa. Los
textos no van dibujados: los escribe el juego.

## Starter Village (TheTogi) — `public/assets/brumalta/`

Selección curada y mínima del pack **Starter Village — Top-Down RPG Pixel Art Pack**
(versión 32×32) para usarla dentro de este juego: pueblo nocturno de Brumalta,
personajes en cuatro direcciones y enemigos/ambiente. **No es el pack completo**
ni debe tratarse como tal.

- Autor: **Art by TheTogi** — https://thetogi.itch.io/starter-village-top-down-rpg-pack
- Licencia del pack: uso en juegos y proyectos personales y comerciales,
  modificar/recolorear permitido; **no** revender ni redistribuir los assets
  en sí (originales o modificados), ni usarlos para entrenar modelos de IA,
  ni en proyectos NFT/cripto. Crédito apreciado, no obligatorio.
- En este repositorio público los ficheros están **solo como parte del juego
  jugable**. El arte **no** está cubierto por la licencia del código de este
  repo y **no puede sacarse de aquí y compartirse por separado**. Quien quiera
  usarlo en otro proyecto debe descargar su propia copia del pack.

### Qué hay y cómo se carga

Vite copia `public/` tal cual a `dist/` y el `base` es relativo, así que en
Phaser se cargan con rutas tipo `assets/brumalta/pueblo/house_night_red.png`.

- `pueblo/` — tilesets de suelo/camino/agua, casas nocturnas, posada,
  panadería, capilla, almacén, pozo, puestos de mercado, farola de calle
  animada, árboles, vallas, props y cementerio/mausoleo (candidato a archivo
  municipal).
- `personajes/<nombre>/` — tiras `idle_<dir>.png` y `walk_<dir>.png` en
  4 direcciones (down/left/right/up); héroe, cazador y caballero traen además
  `attack_<dir>.png`. En la escala 32×32 del pack las tiras miden 64 px de
  alto (idle/attack 192×64, walk 288×64 en el héroe): verificar el ancho de
  frame al integrar.
- `enemigos/` — conde y bruja del pantano (idle/walk 4 direcciones). El pack
  no trae monstruos como tal; el espantapájaros y el cementerio están en
  `pueblo/`.

Todos los personajes del juego tienen ya dibujo propio: las láminas de
`personajes/` y de `enemigos/` no se usan.
Del pueblo quedan suyos los árboles, las vallas, los puestos, las tumbas y los
objetos sueltos, oscurecidos al cargarlos para que casen con los edificios. Las
casas, el suelo, el agua, las farolas y el pozo ya no se usan.

## Fuera del repo por licencia

Los packs de mazmorra/enemigos y Tiny RPG que Javi tiene en local **no** se
han subido: sus ZIP no traen licencia y no se publican hasta confirmarla en
la página de origen.
