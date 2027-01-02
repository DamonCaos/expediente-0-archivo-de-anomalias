# Hoja de ruta — EXPEDIENTE 0

Cada hito termina con algo que Javi puede probar y juzgar. Sin prueba jugable, no hay «hecho».

## Hito 1 — Diseño y base ✅ (este commit)

Diseño, arquitectura, base Phaser con escena de arranque y lógica de combate con tests.
**Hecho cuando:** el repo existe, `npm test` pasa y la escena de arranque muestra el título.

## Hito 2 — Brumalta caminable ✅

Tilemap del pueblo generado por código (plaza con reloj 6:66, calles, casas, farolas de gas, estación, archivo municipal cerrado), grupo en fila con Fluxor de líder y Pristel y Crawly siguiéndole, movimiento en 8 direcciones con balanceo, colisiones Arcade con edificios y límites, cámara que sigue, teclado (flechas/WASD) y joystick táctil con botón de acción. Incluye adelanto del hito 3: 3 NPCs con diálogo en caja clásica y la primera clave del Protocolo junto al archivo. Sin combate ni mazmorra aún; arte placeholder por código.
**Hecho cuando:** Javi camina por el pueblo sin atravesar paredes y sin salirse del mapa. *(Pendiente de su prueba jugable.)*

## Hito 3 — Diálogo y NPCs ✅

Caja de diálogo clásica y tres NPCs. Desde el cierre de Brumalta, cada vecino da siempre la misma vuelta con su muletilla, el reloj marca las 6:66 y cada testimonio se recoge hablando o mirando, una vez, y se relee en Grupo › El caso. Con dos de los tres se abre el Archivo; el tercero sigue disponible.
**Hecho cuando:** Javi habla con la panadera, el revisor y el niño, y las tres pistas quedan claras jugando. *(Pendiente de su prueba jugable.)*

## Hito 4 — Combate clásico por turnos con Protocolo encima (adelanto jugable)

**Adelanto entregado a petición de Javi («un combate cualquiera» antes de arreglar el arte):** anomalía visible junto al archivo municipal en Brumalta que abre un combate de prueba contra Archivero ahogado y Sello viviente. Grupo Fluxor/Pristel/Crawly con PV/PM/cordura, menú clásico completo, habilidades y magias por personaje, objetos (poción y tónico de cordura), orden por agilidad, estado locura, Protocolo «Nunca repitas» con primera ruptura que avisa y segunda que castiga, Contención con opción Contener, experiencia al ganar, huida y derrota con vuelta al pueblo. Motor puro testeado en `src/combate/motor.ts`. Pendiente para cerrar el hito: balance final y encuentros de mazmorra.

**Playtest en móvil de Javi (2026-12-30) y correcciones aplicadas:** costaba elegir opciones con el dedo, los mensajes pasaban demasiado rápido y la cordura se cortaba en el HUD. Corregido con menú en rejilla de 2 columnas con celdas grandes separadas y feedback al tocar (confirmación al soltar), mensajes uno a uno con avance por toque/tecla o automático tras tiempo de lectura según longitud, y estado en dos líneas con barras de PV/PM/cordura sin recortes. Geometría y ritmo fijados con tests en `src/combate/interfaz.ts`. Arte y animaciones de magias quedan para después, como pidió Javi.

Escena de combate: grupo de tres contra una anomalía, menú clásico completo (Atacar / Habilidades / Magias / Objetos / Huir), estadísticas clásicas (PV, PM o equivalente, fuerza, defensa, agilidad, inteligencia, carisma, cordura), orden por agilidad, experiencia y subida de nivel, equipo básico, una regla de protocolo funcionando («Nunca repitas») como capa especial sobre el núcleo clásico, barra de Contención, elección contener/eliminar en enemigos comunes. Las claves del protocolo se encuentran explorando; primera ruptura avisa, segunda castiga.
**Hecho cuando:** Javi gana un combate cumpliendo el protocolo y pierde o sufre rompiéndolo a propósito.

**Progresión clásica añadida (2026-12-30):** niveles con curva y crecimiento por personaje, equipo (arma/protección/sello con una mejora por ranura y personaje), tienda y posada en Brumalta, pantalla de estado del grupo, guardado automático en localStorage con versión y opción de borrar partida. El combate usa el estado persistente (PV/PM/cordura e inventario no se resetean gratis; derrota = posada al 50% y −10% de dinero). Balance según la filosofía de Javi: experiencia decreciente al superar el nivel de la zona y escalado parcial de enemigos a partir del nivel 10 del grupo, para que currarse niveles dé ventaja sin romper el juego. Fórmulas y ejemplos en `docs/diseno.md` §7; lógica pura y tests en `src/progreso/`.

**Playtest con capturas de Javi (2026-12-30) y correcciones aplicadas:** en Grupo los botones tapaban las estadísticas de Crawly y «Cerrar» no reaccionaba a la primera; en la tienda las descripciones se salían de los botones y el pueblo se veía a través del panel con personajes pintados encima. Causas: sprites del pueblo con depth = y por encima de los paneles, y botones dentro de un Container con cámara en movimiento con la zona táctil desalineada. Corregido con paneles opacos en capa alta, objetos directos, texto ajustado dentro de cada celda, botones en zona propia y cierre tocando fuera. Añadida además la pantalla tras combate estilo Final Fantasy que pidió Javi: experiencia, dinero, botín, nivel y barra de experiencia por personaje, estadísticas que suben antes→después, y versión breve en huida/derrota. Geometría en `src/interfaz/paneles.ts`, con tests. Segunda ronda de capturas: en resultados el subtítulo y el resumen compartían Y y se superponían como texto fantasma, y en Grupo los botones tapaban la línea de guardado; corregido con cabecera en líneas separadas y zonas con márgenes, sin necesidad de scroll.

**Fallos corregidos y combate en datos (2026-12-30):** tras la revisión completa del código, jugando y simulando combates.

- *Pueblo:* el grupo conserva la fila al parar, el HUD va por encima de los personajes, el aviso de acción ya no tapa el dinero y tras un combate se reaparece lejos de la anomalía (al caer, delante de la posada).
- *Controles:* mantener E no repite la acción, cualquier toque avanza el diálogo, Escape vuelve atrás y en combate se puede corregir la orden del personaje anterior.
- *Combate:* si el objetivo ya ha caído se golpea a otro, el cursor no empieza en lo que rompería el Protocolo (lo marca ⚠) y en resultados se ven todas las estadísticas que suben.
- *Móvil:* aviso de girar la pantalla. El juego ocupa toda la pantalla, sea cual sea su forma, y pide pantalla completa al empezar; antes, al girar el móvil, se quedaba pequeño en el centro (Phaser recalculaba con el tamaño viejo).
- *Datos:* acciones, objetos, personajes, anomalías, protocolos y encuentros son catálogos en `src/datos/` (cómo añadir contenido, en `docs/arquitectura.md`). Hasta 4 anomalías por combate y se pueden repetir. El balance no cambia: el motor anterior y el nuevo dan lo mismo en 6.000 combates al azar.

**La estrategia (2026-12-30, plan aprobado por Javi):** la regla empieza oculta y se descubre; para contener hay que debilitar antes; romper el Protocolo vacía la barra y trae represalia; contener da expedientes que enseñan poderes y eliminar da dinero y equipo. Con ello llegan Defender, dos Protocolos y dos combates más en Brumalta, sus dos notas y la pantalla Archivo. Reglas y números en `docs/diseno.md` §4 y §7.

**La progresión (2026-12-30, punto 4 del plan aprobado por Javi):** elementos y estados, una técnica nueva por nivel del 2 al 7, dos mejoras por ranura entre las que elegir y el carisma como regateo. Se ve en Grupo › Agentes. Detalle en `docs/diseno.md` §4 y §7.

**Brumalta con pixel art (2026-12-30):** pueblo rehecho con *Starter Village* sobre las mismas posiciones de vecinos, notas y anomalías; grupo y vecinos con reposo y marcha en cuatro direcciones, también en combate y en resultados. El reparto de siluetas es provisional (Crawly, el anciano; Fluxor, el cazador; Pristel, la sacerdotisa) y se cambia en `src/arte/reparto.ts`.

**Pendiente de validar por Javi jugando:** el umbral del 35 %, la dureza de la represalia, el 40 % de paga al contener (quien solo contiene casi no compra equipo), los expedientes que pide cada poder, lo que cuesta caer, y qué técnica y qué equipo le toca a cada personaje.

## Hito 5 — Archivo inundado y el Relojero (jugable, pendiente de Javi)

Hecho el 2026-12-30, de tren a tren:

- **Conversación del tren** (2026-12-31): lo primero que se lee, antes de Brumalta. Nueve cajas de Javi, literales; justo después el revisor pide el billete. Recargar a media charla la empieza otra vez y, picado el billete, no vuelve.
- **Tren de llegada:** se aprende a andar y a hablar jugando, con teclado o con el dedo. El revisor repite su frase palabra por palabra y el billete acaba con dos agujeros.
- **Archivo inundado:** recepción, depósito con dos compuertas que mueven el agua a la vista, y antesala con un reloj de pie que enseña la pauta. Dos combates visibles, armarios, y un desagüe que hace de atajo. Huir deja volver a intentarlo; caer lleva a la posada sin perder lo hecho, y sin monedas hay una silla junto al fuego.
- **El Relojero:** deshace la ronda cada tres, avisando antes. Contenerlo o eliminarlo cambia Brumalta y se explica en la puerta, antes de lo irreversible.
- **Invocar al Relojero** (2026-12-31): contenido, acude una vez por combate y ninguna anomalía actúa en esa ronda; eliminado, paga entero y deja un arma. Se usa en lo que sale por el pueblo e irá con el grupo a la zona siguiente. Otro jefe contenido se añade con una entrada de datos.
- **Cierre:** tren de vuelta, el expediente del propio grupo y fin de la demo. Se relee en el vagón Archivo; empezar otra pregunta antes.

**Estabilización (2026-12-31), tras una auditoría independiente:**

- **Sin WebGL también se ve.** En Canvas 2D la noche tapaba el mapa entero. Se comprueba con `npm run visual`, que compara los dos renderizadores en ocho sitios (catorce desde la segunda zona).
- **Simulaciones fiables.** Un combate que llega al límite de rondas ya no cuenta como derrota, y los bots ya no se quedan cubriéndose para siempre: ninguna de las 43 filas llega al límite. La dificultad no se ha tocado. Cifras en `docs/diseno.md` §4 y §7.
- **Partidas.** Dos pestañas abiertas no se pisan, y un guardado con datos rotos o se rechaza o se puede jugar.
- **Controles.** Una E de más tras comprar o cambiar equipo no hace otra cosa; el botón marcado se queda donde estaba.
- **Lectura.** En combate, cada cifra va encima de su barra (la de cordura caía sobre la de PM), las de daño llevan contorno y los nombres, fondo.
- **Nombre.** Brumalta es la primera zona del acto I, no «el capítulo 1».

**Equipo, objetos y encuentros (2026-12-31):**

- **Grupo** abre con Equipo y Objetos. Antes de cambiar una pieza se ve lo que cambia, también en la tienda; un sello se puede pasar de uno a otro sin duplicarlo; la bolsa se usa andando y nunca se gasta en balde. Cada cual tiene su ficha y sitio para un retrato.
- **Lo que sale al paso.** Fuera los tres puntos fijos del pueblo. Salen tumores según lo que se anda, con reglas propias por sector y zonas tranquilas. Dos criaturas nuevas: Esqueleto del campanario y Muerto de ayer.
- **Más seguidos (2026-12-31, tras jugarlo Javi):** de 8 a 16 casillas efectivas entre uno y otro, en vez de 18 a 34; al huir, 4 más y no 12. A nivel 1, de uno en uno también en la calle sur; desde el nivel 3, ninguno suelto, para que dé tiempo a llamar al Relojero.
- **Medido con bots**, no con personas: 2,4 peleas de media en una investigación normal (3,6 con rodeos), y ninguna si se va derecho del Archivo al tren.

**Provisional de esta entrega, por validar jugando:** que un sello se comparta y cuál; los nombres, los dibujos, los textos y los números de las dos criaturas; cada cuánto y dónde salen; y que no enseñen poderes.

**Pendiente de validar por Javi:** todos los textos nuevos (`src/datos/guion.ts`), las fechas 14·11·87 y 14·11·97, la forma de las tres salas, los números del Relojero, qué cambia con cada desenlace, el nombre «Parar el reloj», sus textos y sus números.

**Sprites definitivos (2026-12-31):** de Javi, con PixelLab. *Hecho:* el grupo camina y reposa en ocho direcciones y pelea con reposo, ataque, daño y muerte (Pristel cura con la de ataque); el Relojero, además, rebobina y ya cae; Archivero ahogado, Sello viviente, Esqueleto del campanario, Muerto de ayer, Masa madre, El borrón, Revisor sin billete y Reloj de arena humano; y panadera, niño, revisor, tendera y posadero, en reposo. El grupo pelea mirando de verdad al oeste y al norte, y el Archivero y el Sello, al sur y al este. *De momento:* el Relojero y los seis tumores miran al grupo porque se les voltea; el reposo del grupo es su pose, respirando; su paso por el mapa es su cuerpo con las piernas de otra animación, porque el dibujo elegido (el de combate, desde el 2027-01-01, para todo) no trae la de caminar; la invocación del Relojero usa el gesto de rebobinar, y los retratos son el busto de la figura. *Falta:* que caminen los vecinos (se quedan en su sitio); reposo, ataque, daño y muerte hacia el este del Relojero (con su especial) y de los seis tumores; el reposo de combate del grupo hacia el oeste y el norte; y su animación de caminar en ocho direcciones.

**Cuatro criaturas más (2026-12-31, fichas de Javi):** Masa madre, El borrón, Revisor sin billete y Reloj de arena humano salen ya por el pueblo, cada una cerca de lo suyo y en el sitio de parte de los encuentros del Esqueleto y el Muerto de ayer: se pelea igual de a menudo. El Archivero y el Sello ya no salen andando. Fichas y medidas, en `diseno.md` §4 y §7. *Provisional:* sus números, sus frases y dónde salen; y que lo que van a hacer se lea en su turno y no una ronda antes, porque deciden con las órdenes ya dadas. *Falta:* jugarlo con personas.

**Objeto para revivir (2026-12-31, pedido por Javi):** sales de amoníaco, en combate y andando. *Provisional:* el precio (40), que levanten con un tercio de los PV y que una partida nueva traiga unas. Hacen la zona más fácil: las cifras, en `diseno.md` §7.

**Entornos (2026-12-31):** de Javi, con PixelLab. *Hecho:* fondos de batalla de Brumalta, el Archivo y la estación, en apaisado y en vertical; el pueblo (casas, panadería, posada, torre, Archivo, farolas, fuente y suelo); el vagón y las tres salas del Archivo; y escenas detrás del título, la tienda, la posada, el Archivo del Grupo y el cierre. No cambian planos, colisiones, rutas ni partidas guardadas. *De momento:* la tienda y la posada no se pisan por dentro, se ven detrás de su menú; las losas, los asientos, las puertas, las compuertas, el reloj de pie y las vías siguen por código, con los colores nuevos, porque en el paquete venían en isométrico o no venían; el edificio de la tienda hace de almacén, porque junto a la tendera no hay hueco sin mover colisiones. *Falta:* el Archivo municipal suelto y entero (el del paquete venía cortado y se usa el de la vista general) y casas distintas entre sí.

**Arte provisional:** los árboles, las vallas y los puestos, de Starter Village; y, por código, las láminas y lo que se dice arriba de los interiores. Hay arte del paquete en el repositorio que el juego no usa.

**Lo que no se sabe hasta que lo juegue alguien sin indicaciones:** cuánto dura, si se entiende sin ayuda y si el aviso del rebobinado se ve a tiempo. La prueba: ¿puede explicar qué descubrió en el pueblo, qué se rebobinó y por qué decidió contener o eliminar al Relojero?
**Hecho cuando:** Javi termina Brumalta entera, de tren a tren, en 30-45 minutos.

**Demo cerrada por Javi el 2027-01-01.** Queda publicada con lo provisional de arriba tal como está señalado. Los bots acaban de tren a tren, pero no miden lo que tarda una persona: la cifra de 30-45 minutos sigue siendo un objetivo.

## Hito 6 — Demo pública (adelantado en el hito 2)

GitHub Pages con build automática (workflow `.github/workflows/pages.yml`), enlace jugable en móvil y PC desde el hito 2 para que Javi pruebe cada entrega.
**Hecho cuando:** el enlace abre y se juega sin instalar nada.

## Hito 7 — La Clasificadora, segunda zona (jugable, pendiente de Javi)

Hecho el 2027-01-01 por comisión de Javi, del tren a la lista sellada. Cómo se juega, en `diseno.md` §5 bis.

- **Vagón Archivo.** Se llega con cualquiera de los dos finales de Brumalta, que cambian la charla del tren y se releen desde su cajón. Conversación y megafonía, literales de Javi; el precio sube solo, se completa con un toque y se guarda como texto.
- **El puesto.** Control de paso que cuenta a los viajeros, campamento, sala de maletas, consigna, jefe de estación y su hija, café para descansar y objetos perdidos como tienda. Declarar una maleta como persona abre las escaleras y deja a un responsable, al que nombran el primero.
- **El laberinto.** Seis bifurcaciones con enigma. Cada puerta equivocada acaba en la entrada, en un combate o con la cordura a cero: se sortea en el momento, igual en todas, sin patrón (Javi, 2027-01-02). Recargar después no quita lo que haya salido.
- **Combate.** Tres criaturas comunes, un jefe, el Protocolo «No contestes cuando te nombren», con etiqueta por agente, y una segunda invocación que comparte el límite de una por combate.
- **Dos desenlaces**, y una lista con el siguiente destino sellado.
- **Partidas.** El guardado separa lo compartido, la zona en curso y cada caso cerrado. Las de la versión 2 se migran solas.

**Corregido el 2027-01-02, tras la auditoría independiente:**

- **La pausa prometida.** La megafonía solo se da por congelada si quien invoca va a actuar. Quien pierde el turno no puede pedirla ni se la quita a los demás, y con la locura se avisa de que puede fallar.
- **La llamada que esperaba.** Cuando vuelve el tiempo se comprueba que lo que pedía se puede seguir haciendo; si no, se busca otra.
- **El precio.** Las dos líneas exactas desde una sola cadena, medio segundo de pausa y segundo y medio de cifras; ni un toque justo al final ni una tecla mantenida lo saltan, y girar no lo corta.
- **La historia.** Varela da el paso, el tictac se para al abrir el cajón y el hueco de la eliminada tiene su informe histórico.
- **Dos que salieron al probarlo.** Tras perder o huir en las escaleras, quien guarda la reja no se veía ni se podía volver a tocar; y en vertical el nombre del objetivo salía recortado.
- **Pruebas.** Las cuatro rutas entre los finales de las dos zonas, a partir de partidas de la versión 2 y con los combates peleados, y las pantallas de la zona en un móvil emulado. El balance no se ha tocado.

**De momento:** los rótulos de las puertas, la narración que no es de Javi ni de Muse, los números de las criaturas y del jefe, los precios, la cordura que cuesta equivocarse en consigna (12) y cada cuánto sale algo. Los dos lados del jefe y de las tres criaturas vienen dibujados; el jefe de estación y su hija, como los demás vecinos, no andan. El torno, la reja, la mesa de las tazas y las notas van por código.

**Falta:** jugarlo en un móvil de verdad y con personas; decidir si el laberinto frustra lo justo; sonido, también el de la megafonía y el tictac del cajón, que se leen; y el siguiente destino. «Devolver al remitente» no espera a él: tras contener y antes de subir al tren siguen saliendo criaturas por los almacenes del puesto, la barra se llena peleando y devuelve, por ejemplo, el mordisco de una Maleta mímico.

**Propuesta pendiente de Javi, sin hacer:** el abrazo. El texto lo pone por encima de la barra del café y los dos sprites están en la calle. Con lo que ya hay: durante el silencio, la cámara en la puerta del café, sin nadie en la calle, y los dos salen a donde están ahora al acabar los altavoces. Mismos textos y mismos tiempos.
**Hecho cuando:** Javi la termina por los dos caminos y da por buena la dificultad del laberinto.

## Ampliación de La Clasificadora (hecha, pendiente de Javi)

Comisión del 2027-01-02, en tres entregas. Nada se publica hasta que Javi las revise juntas.

**Primera, hecha: del campamento al traslado de Varela.**

- **Tres sitios nuevos:** el campamento de la cola, la calle de los muelles y el pasillo de la cinta, con el café como atajo de vuelta.
- **El traslado.** Firmar en la consigna tiene una consecuencia a la vista, y el primer combate con megafonía pasa de la reja a la palanca de la cinta. Mismos números y misma recompensa.
- **La familia que no quiso pasar,** presente: sus escenas del torno y de la casa.
- **Partidas de antes.** Quien ya había firmado ve el traslado sin firmar otra vez; quien ya había ganado en la reja baja como antes.

**Segunda, hecha: el laberinto en tres sectores.**

- **Tres salas** antes de los seis pasillos de siempre, que no cambian: ni enigmas, ni puertas, ni castigos. Cada una con su mecanismo, algo que encontrar y su salida.
- **Montacargas** desde el puesto hasta donde se haya llegado, y una **sala segura** que devuelve cordura con límite, atada a descansar en el café.
- **Encuentros por distancia** en las salas, con los enemigos de la zona y hasta abrir el paso.
- **Pistas más claras** para los enigmas cuarto y sexto, antes de llegar a ellos, y otra etiqueta para la maleta que practica su nombre.
- **Partidas de antes.** Quien estaba en un pasillo sigue en él, y si vuelve atrás no se queda encerrado.

**Tercera, hecha: lo que se decide con la familia, guardado y tiempos.**

- **Tres salidas,** cada una con su coste a la vista antes de firmar, y una cuarta que es no firmar. Cada hijo tiene su postura y no coinciden. Firmar no se deshace; recargar a mitad de la lectura la deja sin firmar.
- **Dónde se ve.** Nada de esto da premio, sale en el objetivo ni cambia el final de la zona.

  | | Antes del jefe | Tras contener | Tras eliminar |
  |---|---|---|---|
  | **Facturar a los hijos** | Dos maletas en la sala de maletas. Los padres, ante el torno abierto, sin pasar. La casa, a medias | La madre, con las dos maletas; el padre, en la terraza del café, de descanso | Los cuatro en el puesto, con dos maletas abiertas |
  | **Pedir dos duplicados** | El solar vacío, las tarjetas clavadas, las urnas enterradas | El solar y una postal. El trámite sigue valiendo | El solar y otra postal. Ni así se deshace |
  | **No pasar** | La casa entera, con tejado. El hijo, al final de la cola | El torno desmontado, «Salida vecinal»: se cruza sin saltar | Los cuatro en el andén, camino de cruzar. Dos sillas libres ante el torno |
  | **No firmar** | La casa, a medias | La casa entera y el permiso caducado | Igual, con el torno abierto |
  | **No enterarse** | El padre, ante el torno con dos sillas | Siguen en el campamento. Nadie le atribuye nada al grupo | Igual |

- **El trío, presente en blanco.** El cartel del tren de salida, cuatro comentarios al pasar, tres reacciones según quién firmó, el archivo y la familia, y dos charlas opcionales en el vagón. Cada hueco tiene su momento en `guion-trio.ts`, y lo que esté en blanco no para a nadie.
- **Dos rarezas más, aprobadas por Javi:** los charcos de los muelles, que enseñan a quien va dentro, y la cuerda de la cola, que tiene pulso. Con el dispensador de turnos de recepción, las tres que pedía la ampliación.
- **Tiempos.** `npm run simular -- tiempos`, en papel; las cifras, en `diseno.md` §7.

**Decidido por Javi (2027-01-02):** no firmar por la familia cuesta lo que ya costaba: caduca el permiso y se pierde la casa del otro lado. Los castigos del laberinto son imprevisibles, cualquiera en cualquier encrucijada.

**Decide Javi, jugando:** si el castigo de la entrada devuelve al principio, como ahora, o a la sala del sector. Lo que cuesta cada uno está medido en `diseno.md`, al final de los números de la zona.

**De momento:** todo el texto de los vecinos, de la familia y de las tres salas, sus nombres, y el narrador. También lo que cura el té y cuántas rondas hay. Del jefe de estación y de su hija no hay frases nuevas. Las del trío están en blanco, con su sitio puesto, en `src/datos/guion-trio.ts`. La bolsa del equipaje acompañado, los letreros de las bocas, la palanca y los reflejos de los charcos van por código. El torno desmontado es el torno abierto con un letrero.

**Falta:** las frases del trío, y medir tiempos con personas.

## Apertura — «Gracias por su colaboración» (hecha, pendiente de Javi)

Hecha el 2027-01-02 con el guion de Javi, sin cambiarle una letra. Noventa segundos, de la consulta del dentista al título, y de ahí a la conversación del tren, que no se ha tocado.

- Se salta desde el primer fotograma, también mientras carga, y el toque que la salta no se come la primera frase del tren.
- Se entiende sin sonido: todo lo que se dice está escrito. La aclaración ocupa toda la pantalla más de cinco segundos y la frase de Brumalta, cuatro.
- Se adapta al móvil tumbado y de pie, con la letra a tamaño de pantalla.
- Solo sale al empezar una partida. Continuar y releer no la enseñan.

**De momento:** los movimientos de cámara y de las manos, hechos con las piezas del paquete; la familia del portal son la madre y la hija.

**Falta:** el sonido (la voz de la locutora y el traqueteo antes de la imagen), verla en un móvil de verdad y cronometrar a alguien leyéndola.

## Después de Brumalta

El juego crece por actos y zonas, sin rehacer la arquitectura: cada zona nueva añade pueblo/mazmorra, anomalías con su clase (Archivable / Sellada / Sin expediente) y reglas de protocolo nuevas. Los personajes los escribe Javi.
