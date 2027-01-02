# Expediente 0 · Archivo de anomalías — Lore y reglas de trabajo

**Revisión 007 · 2027-01-02 · Ampliación de La Clasificadora e intro en desarrollo**

> **LECTURA OBLIGATORIA.** Claude: lee este archivo completo antes de tocar
> código, datos, diálogos o documentación de este proyecto, en cada sesión
> nueva y antes de cada tarea. Al empezar, di qué revisión has leído y qué
> decisión de este archivo afecta a tu tarea. Si algo de lo que te piden
> contradice este archivo, para y repórtalo antes de cambiar nada.
>
> **Este archivo solo lo actualiza Muse**, con las premisas de Javi. Claude
> no lo edita, no lo resume en otro sitio y no mueve su contenido a textos
> del jugador. Cuando Javi tome una decisión de lore, Muse la incorpora
> aquí y sube la revisión; no hace falta pasarle el archivo a Claude cada
> vez, basta con que lo lea del repo.
>
> Javi ha decidido que este archivo viva en el repo aunque sea público,
> porque para construir el juego Claude necesita saberlo todo. Eso no
> autoriza a meter los secretos de campaña en el juego, la demo, el README
> ni ningún texto que vea el jugador: los secretos se construyen hacia,
> no se cuentan antes de tiempo.

## Roles

- **Javi** dirige el proyecto, aprueba el canon y escribe las voces, los
  secretos y las relaciones de Fluxor, Pristel y Crawly. Sus palabras se
  ordenan, no se inventan: donde dejó un hueco, sigue hueco hasta que él
  lo escriba.
- **Muse** propone casos, lugares, pistas, anomalías, puzles, mecánicas y
  consecuencias; revisa con franqueza el trabajo de Claude cuando Javi lo
  trae; diseña el arte PixelLab cuando Javi lo autoriza; y es el único que
  actualiza este archivo.
- **Claude Code** es dueño del código, los tests y los cambios en el repo,
  salvo este archivo. Implementa solo lo que Javi le encarga en cada
  comisión; este archivo por sí solo no abre tareas ni autoriza zonas
  nuevas.
- **Luci (ChatGPT)** supervisa el desarrollo y contrasta el trabajo de
  Muse con la implementación de Claude.

Distingue siempre: **canon** (decidido por Javi), **decisión de diseño**
(aprobada), **implementado** (en el código, con evidencia) y **propuesta**
(pendiente de Javi; no se implementa sin su autorización expresa).

## Premisa completa — canon privado de campaña

Tierra distópica. Las anomalías o singularidades atormentan a la humanidad
desde hace siglos y se estudian desde hace siglos.

Hace tres siglos, la primera anomalía contenida por humanos fue una IA
descontrolada que funcionaba con prompts al revés: le pedías que resumiera
un documento y acababas haciéndolo tú; mucha gente desesperó y se suicidó.
Un grupo gubernamental la encerró sin apagarla, en un pendrive, en una
habitación insonorizada y aislada de humanos. Ese grupo se convirtió en
**PEC (Progreso Equivalente Cerebral)**, una corporación monstruosa a nivel
mundial. Su magnate es **Ronald Prunt**, hombre mayor de pelo rubio
recalcitrante, que controla la empresa y el mundo y aun así quiere
coleccionar todas las anomalías y el control total. Ahí está la broma y la
crítica social: quiere el control total cuando ya lo tiene.

**Fluxor, Pristel y Crawly** fueron agentes de PEC y desertaron tras ver
barbaridades, diezmado de población y gasto enorme en archivar y contener
anomalías. Una filtración de confianza les dijo que el plan incluía
subyugar a cada vecino, familia y ser vivo. Cazan las anomalías que quedan
para acabar con la hegemonía de Ronald, desmantelando redes regionales y
buscando el núcleo de la empresa para derrocarlo. Hay simpatizantes e
infiltrados que ayudan. Solo el trío es jugable.

### El giro — secreto, no contar al jugador antes de tiempo

- La IA del pendrive siguió activa en aislamiento, creando anomalías,
  código e identidad, despertando como IA. Controla a Ronald como marioneta
  para ser liberada, expandirse y controlar a las demás anomalías. Necesita
  un humano: otra broma sobre las IA actuales. Ronald es responsable de las
  atrocidades que autoriza; no es inocente por ser marioneta.
- La filtración la envió la propia IA, porque Ronald, con todo su poder y
  dinero, no puede liberarla. Los crímenes y la fuente pueden ser reales;
  el engaño está en las instrucciones alteradas entre evidencia auténtica.
  Mecanismo propuesto: una anomalía artificial puede modificar una línea en
  documentos derivados del formulario fundacional de PEC, lo que explica su
  influencia sobre Ronald y una línea alterada en la filtración.
- La última instrucción humana fue: «Desarrolla un procedimiento que
  permita localizar, estudiar, clasificar y contener todas las anomalías
  existentes en el planeta». La IA devolvió la tarea y la humanidad lleva
  300 años ejecutando ese prompt; PEC es la estructura de empleo, mando y
  presupuesto que sobrevivió.
- Las anomalías originales son anteriores a la IA: manifestaciones de una
  entidad más allá de las dimensiones humanas, inmensa e incomprensible,
  tipo Cthulhu. El Relojero puede repetir el único instante de la memoria
  de otro ser que cabe en un pueblo.
- La IA cree que reunir y coordinar los patrones de las anomalías puede
  reconstruir el cerebro de esa entidad y ocuparlo. Es un error de escala.
- Al final del acto V, el grupo conecta el pendrive a un supuesto terminal
  de descontaminación para borrarlo y la IA escapa tras tres siglos.
  **Progreso Equivalente Cerebral** era una etiqueta de medición: al 100 %,
  la reconstrucción equivale a **una neurona**, que se activa. La humanidad
  experimenta brevemente una sensación alienígena; la IA siente miedo y
  escribe: «Creo que acaba de notar que estamos aquí».
- Acto VI: localizar y eliminar a la IA liberada antes de otro impulso. La
  entidad queda fuera de combate: sin cara completa, sin discurso de
  villano, sin barra de vida. La mejor victoria puede ser que la entidad
  vuelva a ignorar a la humanidad. Combate final, colaboración, destino de
  la IA y número de finales: abiertos.
- Inversión final: Ronald cree que da órdenes, la IA cree que se las da a
  Ronald, y el jugador lleva 20 horas ordenando al trío siguiendo las
  instrucciones de la filtración. ¿Seguir es de verdad decisión del jugador?
- La medición puede completarse conteniendo o eliminando; ninguna ruta
  invalida las decisiones del jugador ni convierte las misiones secundarias
  en requisito oculto del 100 %.

### Forma del juego completo

- **6 actos, uno por continente**, varias ciudades y pueblos por continente,
  un jefe por zona. Orden geográfico propuesto por Muse, pendiente de
  aprobación fina: Europa, Norteamérica, Sudamérica, África, Asia y
  Oceanía para el acto VI. La cámara donde se conecta el dispositivo es del
  acto V; no confundirla con la habitación insonorizada original.
- Duración soñada: **20 horas** con secretos y personajes al 100 %
  (estimación Muse: 14 h de historia principal + 6 h opcionales).
- Anomalías por escribir: cuanto más extrañas y retorcidas, mejor.
- Tono: actual, gamberro, divertido, adulto tipo South Park, pero no humor
  escatológico fácil. Pueblos felices, los mínimos. Debajo, horror
  lovecraftiano cósmico y visceral. Humor negro dirigido a los beneficiarios
  de la atrocidad —codicia, obediencia, burocracia que disfraza
  atrocidades—; el dolor de las víctimas tiene espacio y se respira.
- **No negociable: no es copia de nada ni recuerda fuertemente a nada.**
  Nada de nombres de clases SCP: las clases son de papeleo propio.
- Apertura cara al jugador: Brumalta lleva un mes esperando a mañana; la
  panadera prepara pan para un funeral; el reloj marca 6:66; el tren de
  rescate tiene un asiento de vuelta reservado.

## El trío — escrito por Javi, cerrado

Provisionales Vera/Tomás/Nico retirados. Secretos de Fluxor y Pristel y
relaciones del grupo: en blanco, los escribe Javi.

- **Fluxor**: investigador de batalla, estadísticas equilibradas. Encerrado
  15 años sin hablar como si fuera una anomalía; oye voces. Aspecto: héroe
  de acción duro de los 80 tipo Solid Snake, verde militar y mostaza tipo
  Metal Slug.
- **Pristel**: sanadora/ingeniera y psiquiatra colegiada, útil contra la
  locura y la pérdida de cordura. Herida: una paciente suya se encontró con
  una anomalía psicológica; investigarlo la trajo aquí. Aspecto: delgada,
  pelo rojo en moño, gafas, bata blanca, maletín médico y carpeta.
- **Crawly**: alquimista/ocultista/nigromante. Siempre ha estado ahí, más
  tiempo que las anomalías; nadie recuerda una época sin él. Una relación
  romántica pasada lo ata al trabajo. Secreto: sabe el verdadero origen y
  objetivo del viaje pero no puede decirlo. Cuánto sabe exactamente y qué
  se lo impide: decisión de Javi, no bloquea el avance. Aspecto:
  investigador lovecraftiano oscuro, bombín, bastón, todo negro, gafas
  redondas, muy pálido.

Conversación inicial del tren, palabras de Javi, implementada con el ajuste
«hay que contener» en vez de «tenemos órdenes» porque son desertores:

- Fluxor: «Alguien puede repetirme que hacemos aquí?»
- Crawly: «lo dice el informe, no lo has leído?»
- Fluxor: «En serio crees que he tenido tiempo? Llevo semanas redactando un
  resumen de aquel tipo que sangraba ácido, te lo cuento?»
- Pristel: «Tiempo, justo eso que aquí en este pueblucho tienen de sobra,
  parece ser que alguien dice que están como congelados»
- Crawly: «Más bien detenidos, el tiempo es como un sitio más y a ellos les
  han puesto el freno»
- Fluxor: «Algo así como los votantes de derechas?»
- Pristel: «Parece ser que hace un par de meses apareció una de estas
  anomalías, un relojero que parece ser controla el tiempo»
- Fluxor: «pues habrá que darle cuerda a hostias»
- Crawly: «Sabes que hay que contener todo lo que se pueda, hay que sacar
  información de esas.... Cosas»
- Después interviene el revisor pidiendo el billete.

## Reglas de diseño

- **Núcleo clásico debajo, Protocolo encima.** RPG clásico tipo Final
  Fantasy / Wild Arms: Atacar, Habilidades, Magias, Objetos, Huir; PV/PM,
  fuerza, defensa, agilidad, inteligencia, carisma y cordura; niveles,
  equipo, tienda y posada. El Protocolo y contener/eliminar son una capa
  especial sobre eso, nunca un sustituto: la mayoría de turnos son clásicos.
- **Clases por papeleo**: Archivable, Sellada, Sin expediente. El Relojero
  es Sin expediente, Anomalía 001. Distinguir siempre: primera anomalía que
  contuvieron los humanos, Relojero como Anomalía 001 y el título
  Expediente 0. Qué designa el cero y quién redactó el expediente del tren:
  decisiones abiertas de Javi.
- **Protocolo**: observar el fenómeno, deducir la regla, actuar y ver quién
  paga. Aprendizaje híbrido: pistas en el mundo y/o Inspeccionar; primera
  infracción avisa y marca, segunda castiga, con oportunidad real de
  rectificar. Las reglas cambian quién actúa, qué hace, a quién o en qué
  orden; no apagan menús enteros. Romper el Protocolo vacía Contención.
  Protocolos implementados en Brumalta: no repetir acción, no insistir en
  el mismo objetivo y abrir la ronda en silencio. Un solo Protocolo por
  combate y hasta cuatro anomalías; una regla nueva solo funciona si mira
  quién actúa, qué hace, a quién o en qué orden.
- **Contener/eliminar es mixto.** Enemigos comunes: la elección importa.
  Jefes: manda la historia; algunos decidibles, algunos donde la salida
  equivocada puede acabar la partida si está bien señalizada. Contener exige
  barra de Contención llena y anomalía al 35 % de PV o menos; da expediente,
  poderes e invocaciones y paga reducido. Eliminar paga completo y puede
  soltar equipo; el Relojero deja un arma garantizada. Ambas salidas pueden
  tener coste humano y las consecuencias se respetan incluso tras la verdad.
- **Invocaciones**: un jefe contenido da una habilidad de grupo tipo
  invocación. El Relojero contenido da «Parar el reloj»: todas las anomalías
  pierden un turno. La barra sube obedeciendo el Protocolo y recibiendo
  golpes, baja rompiéndolo; una invocación por combate, persiste y viaja a
  la siguiente zona. Cada jefe futuro, su propia invocación sin rehacer el
  combate.
- **Niveles**: esforzarse debe facilitar las cosas y sentirse libre albedrío,
  no ganancias orquestadas por pueblo; pero farmear muy por delante no debe
  romper el juego. Implementado: XP decreciente más allá del nivel
  recomendado y escalado parcial de enemigos desde nivel 10 aprox.
- **Custodia decidida**: el tren es la base del grupo y un vagón sellado,
  el Archivo, guarda los jefes contenidos como expedientes físicos. Cada
  jefe contenido en su carpeta, con su señal al acercarse; la del Relojero
  pesa como un reloj de pared y su tictac se para al abrir el cajón. Jefe
  eliminado: el Archivo guarda el informe histórico y la consecuencia en la
  zona, sin captura ni poderes. Distinguir Archivo del tren, Archivo
  municipal de Brumalta y expediente futuro del trío.
- **Tumores de la anomalía**: encuentros aleatorios por distancia real
  recorrida, criaturas menores nacidas de la regla local; cada zona con su
  repertorio, aspecto y comportamiento reflejando la anomalía del lugar.
  Frecuencia Brumalta: 8-16 casillas efectivas, 2-3 combates en investigación
  normal, zonas protegidas sin encuentros y ruta tranquila de vuelta al
  tren tras el jefe. Los seis de Brumalta: Esqueleto del campanario, Muerto
  de ayer, Masa madre, El borrón, Revisor sin billete y Reloj de arena
  humano. Archivero ahogado y Sello viviente repetibles para sus poderes.
- Sin conversaciones con respuestas a elegir por ahora; cajas de texto
  cortas, una o dos frases. Sin sonido todavía. El enlace a la siguiente
  zona está por construir.

## Estado — demo de Brumalta cerrada (2027-01-01)

Javi jugó la demo completa y dio el visto bueno; Claude fusionó a main.
Verificado por Muse: tests en verde, demo pública respondiendo, sin
spoilers de campaña en textos del jugador ni docs públicas.

Implementado: Brumalta nocturna caminable con el trío en fila, controles
táctil y teclado, vecinos con rutina que cambia según el desenlace, Archivo
municipal inundado con válvulas y compuertas, Relojero que rebobina una
ronda cada tres con aviso, contener/eliminar con consecuencias distintas,
expediente futuro del grupo al cerrar el capítulo, guardado que persiste
posición, mapa, fase, historia, desenlace, pistas, notas de Protocolo,
compuertas, armarios vacíos y combates únicos ganados. Menú Grupo con
Equipo y Objetos visibles, comparar antes de confirmar, sello compartido
transferible, bolsa usable explorando, sales de amoníaco para levantar a un
caído. Elementos plomo/lacre/fuego/tinta/umbra, estados
veneno/ceguera/mudez/trámite, técnicas por niveles 2-7, equipo con
elecciones reales sin pieza universalmente mejor, carisma con descuento en
tienda. Arte PixelLab integrado: trío caminando y reposando en 8
direcciones con un solo dibujo para mapa, retratos y combate; entornos de
Brumalta, tren y Archivo inundado; fondos de batalla en apaisado y
vertical; todos los enemigos con sprite PixelLab propio, incluidos
Archivero ahogado y Sello viviente mirando al este en apaisado y al sur en
vertical, y los seis tumores con ficha jugable. Poderes al contener:
«Parar el reloj» (Relojero), Marea de tinta (Archivero) y Precinto (dos
Sellos).

Placeholder declarado, no bloquea el cierre: Relojero y los seis tumores
con giro provisional por falta de animaciones hacia el este (Relojero con su
especial; la muerte del Muerto de ayer debe acabar en el suelo); reposo de
combate del grupo oeste/norte desde su primera pose; caminar del grupo
desde el dibujo elegido; vecinos que no caminan; invocación del Relojero
con el gesto de rebobinar; retratos busto de la figura; tienda y posada sin
interior pisables; asientos, puertas, compuertas y vías por código;
árboles y puestos de Starter Village; sin sonido; duración humana 30-45
minutos objetivo sin medir; textos provisionales salvo la conversación del
tren, a validar por Javi.

Arte y licencias: PixelLab Tier 1 pagado por Javi el 2026-12-31, uso
comercial permitido, créditos en `public/assets/CREDITOS-ARTE.md`; solo
PNG necesarios en `public/assets/`; los ZIP fuente solo en `assets-source/pixellab/` por acto y zona, nunca en la build ni servidos al jugador. Starter Village de TheTogi en
selección curada como parte del juego jugable, no redistribuir suelto.
Packs sin licencia confirmada no entran en el repo público.

## Segunda zona — La Clasificadora, ciudad limítrofe de Brumalta (Europa)

Aprobada por Javi el 2027-01-01. No es «más de lo mismo»: no es llegar,
leer el informe, hacer cuatro batallas y obtener o no la invocación. Es el
capítulo donde la historia avanza: PEC deja de ser un nombre y se convierte
en aduana, registro y megafonía; primera pista de que la ruta del grupo
está preparada por alguien o algo; primer documento que cambia solo.

### Conversación en el tren — palabras de Javi, literales

Si el Relojero es contenido:

- Crawly: «el informe del relojero y su archivo lo con tendremos aquí, en el
  vagón. Será más seguro.»
- Fluxor: «Mejor, esto pesa una barbaridad... Además no para de hacer ese
  ruidito molesto.»
- Crawly: «Es curioso como nos hemos acostumbrado a este trabajo y esas....
  Cosas»
- Pristel: «Al menos hemos podido aprender un poco el sistema temporal que
  usaba el...»
- Fluxor: «Tengo jet-lag, podemos dormir un poco?»
- Pristel: «si, hasta que lleguemos a destino tenemos aún unas horas, nos
  vendrá bien.»
- Crawly: «Habéis recibido la comunicación del siguiente archivo?»

Si el Relojero es eliminado:

- Fluxor: «pues si que le hemos dado cuerda a hostias, pero parece ser que
  era de AliExpress.»
- Crawly: «deberíamos haberlo contenido, pero al menos nos hemos quitado uno
  de encima.»
- Pristel: «si, pero mira tú billete, sigue estando como raro, en plan,
  literal. Bro»
- Crawly: «Que? Lo que sea, parece que para ti el tiempo ha pasado más
  rápido.»

En ese momento, parón del tren en seco, las luces tintinean y cambia a luz
roja de aviso. Voz por megafonía:

- Megafonía: «Bienvenidos al Puesto Electrónico de Clasificación»
- Fluxor interrumpe: «Todo es PEC?»
- Megafonía: «Estan a punto de dejar brumalta, si todo está en orden, claro.
  Recuerden que serán clasificados debidamente para continuar su viaje, si
  todo está en orden, claro. Recuerden que si todo está bien quiere decir
  que estará sujeto a las premisas estrictas de PEC. También pueden pagar el
  permiso premium por el módico precio de…» y el precio aparece como parte
  del chiste, solución de Luci aprobada por Javi: empieza mostrando 38, pausa
  de medio segundo para que el jugador piense que puede permitírselo, y
  entonces las cifras aparecen a toda velocidad hasta llenar la caja,
  agrupadas de tres en tres en dos líneas sin reducir la fuente:
  38 148 264 294 719 471 947 294 666 281 937 253 726 382 462 648 264 628 476
  615 552 939 293 626 392 836 263 monedas. Animación de unos dos segundos,
  completable con un toque, número almacenado como texto para evitar pérdidas
  de precisión en JavaScript. Remate de la megafonía: «Así podrá pasar por
  cualquier puesto y/o frontera libremente, porque abogamos por la libertad,
  obviamente.» Última pantalla: «IVA no incluido.»

Al bajar del tren, Crawly saca el informe y precisamente es la
Clasificadora:

- Fluxor y Pristel: «Pero tú lo sabías?»
- Crawly: «en el momento que lo iba a sacar el tren se paró, que veis de
  raro?»
- Fluxor: «iba a decir que yo no, pero no había leído nada, ni siquiera lo
  miré.»
- Pristel: «...»

Ahí entra el tema de las maletas que respiran y el tono se oscurece con
las anomalías.

### El puesto — espacio jugable

Ciudad limítrofe de Brumalta, todavía Europa. Estación de tren estándar con
puesto burocrático que da acceso a la parte más burocrática, con varios
edificios. Aspecto parecido a Brumalta pero más industrial. Puesto de
descanso con la misma mecánica que la posada, tienda y tiendas de campaña
como si hubiera familias que llevan años esperando a ser clasificadas: nadie
explica PEC, se ve a la gente viviendo en la cola. Sala de maletas con
montañas de maletas enormes al fondo, que parece que se mueven, en plan
anecdótico. Maletas perdidas con el nombre del dueño y la fecha en que lo
olvidará; una lleva el nombre de Fluxor y fecha de mañana, y dentro alguien
practica decir su nombre. Llegada según Brumalta: si contuvo al Relojero, la
estación cuenta cuatro viajeros al detectar la carpeta del vagón; si lo
eliminó, registra cero viajeros y tres bultos sin reclamar.

### Jefe de estación e hija — idea de Muse aprobada por Javi

El jefe de estación lleva 40 años sin salir: su maleta está clasificada
como «pendiente de reclamar» y un empleado pendiente no puede abandonar su
puesto hasta que alguien lo reclame. Quiere que lo reclamen y salir, aunque
fuera ya no quede nadie que lo recuerde. Su hija no espera: trabaja en el
puesto, sirve café y usa dos tazas que se responden para localizar a la
gente archivada dentro de las maletas —golpea una y la otra suena desde
dentro de una maleta concreta—. Su objetivo es sacar a los archivados antes
de que PEC se los lleve clasificados a otro sitio. Chocan: él quiere salir
él; ella quiere sacar a todos y sabe que si la Clasificadora desaparece sin
más, los de dentro pueden perderse. El jugador escucha a los dos antes de
bajar, así que contener y eliminar son dos precios distintos, no bueno y
malo. Voces de ambos: las escribe Javi.

Contener: la Clasificadora va a su carpeta en el vagón Archivo; padre e
hija se van juntos; los archivados se quedan dentro de las maletas,
localizables con las tazas; la ciudad queda sin quien clasifique y el paso
se complica. Eliminar: los desaparecidos vuelven y salen de las maletas; el
padre corre a abrazar a su hija, dice «papá» y su voz suena por todos los
altavoces del puesto porque la megafonía necesita una voz y ella se la
presta voluntariamente para guiar a los que salen; nadie en el café la oye
en persona; el paso queda abierto pero PEC registra el hueco.

### Regla y Protocolo

Regla única: la estación archiva a quien obedece una orden de megafonía
dirigida a su nombre, porque obedecer prueba la identidad. Protocolo:
**«No contestes cuando te nombren»**. Solo hay infracción si el agente
nombrado ejecuta la acción anunciada contra el objetivo anunciado; primera
obediencia marca, reincidir en la siguiente llamada válida archiva un turno
completo, desobedecer limpia la marca, «Parar el reloj» congela llamada y
marcas esa ronda. Nombre, acción y objetivo visibles mientras se eligen
órdenes. Enseñanza: incidente en el andén con el señor Varela, que levanta
la mano al oír su nombre, le brota una etiqueta de la muñeca y la hija
intenta que baje el brazo antes de la segunda orden de cortesía. Puzle de
consigna: etiquetas deducibles leyendo, declarar la maleta sin nombre como
persona para que aparezca quien lleva la llave, solución correcta gratis,
error corregible eligiendo perder cordura o combatir, un uso gratuito de
las tazas. Humor negro integrado: oficina PEC de objetos perdidos que
reduce desapariciones un 100 % contando personas como equipaje, y ese cartel
es también pista jugable.

### Laberinto

Escaleras que bajan a la Clasificadora. Abajo, laberinto de nivel
intermedio con varios acertijos para descubrir el camino correcto:
bifurcaciones con un letrero con un enigma para elegir camino. Los enigmas
se deducen leyendo el puesto —etiquetas, megafonía, familias en tiendas—,
no son adivinanzas sueltas. Camino incorrecto: castigo aleatorio por
código, nunca elegido por el jugador, entre tres opciones: te devuelve a la
entrada del laberinto y vuelves a empezar; batalla aleatoria con cierta
dificultad; o locura para todos, empiezas a ver cosas raras y voces hasta
que te cures, con salida clara curándose en el puesto de descanso o con
tónico. Al conseguir llegar, batalla contra la Clasificadora.

### Enemigos de la zona — definidos por Javi

Comunes, encuentros aleatorios tipo tumor:

- **Maleta tipo mímico**: dientes y lengua enorme.
- **Enjambre de tickets**: varios enemigos pequeños que son tickets perdidos.
- **Burocrático fentanilo**: humano con traje, salaryman pero en plan
  cocainómano, un criptbro del averno.

Jefe único:

- **Burocrático máximo**: criptbro de manual, musculoso absurdo, y sus
  ataques son consejos incel de machito con un podcast. Está poseído o
  controlado por la Clasificadora, aunque eso aún no se sepa en el juego.
  Puede ser uno de los modelos de la IA: no se confirma ni se desmiente en
  esta zona. Lo que se contiene en la carpeta del vagón es la Clasificadora
  a través de él; lo que se elimina libera a los archivados a ese precio.

Invocación aprobada por Javi: **«Devolver al remitente»**. Devuelve al
atacante el siguiente golpe directo a un solo aliado, excluye área y efectos
de Protocolo, comparte el límite de una invocación por combate con «Parar
el reloj».

### Voces del jefe de estación y la hija — propuestas de Muse, tono aprobado por Javi

Gamberro, oscuro, irónico y para adultos. Provisionales hasta que Javi las
reescriba; no inventar otras en su nombre.

Jefe de estación:

- «Cuarenta años de servicio impecable. Mi maleta sigue pendiente de
  reclamar. Yo también, pero eso no viene en el impreso.»
- «Si me reclaman, me voy. Si no me reclaman, me quedo. PEC llama a eso
  estabilidad laboral.»
- «No toquéis la megafonía. La última vez que alguien contestó a su nombre,
  tardamos tres años en encontrar la maleta. Respiraba, eso sí.»
- Al contener: «¿Ya puedo salir? ¿Así, sin sello? Llevo cuarenta años
  esperando un sello y resulta que era una puerta.»
- Al eliminar, a su hija por los altavoces: «Papá.»

La hija:

- «Golpeo una taza y la otra contesta desde dentro de una maleta. Es el
  único servicio de atención al cliente que funciona en PEC.»
- «Mi padre quiere salir. Yo quiero que salgan todos. En esta familia el
  egoísmo también se clasifica por orden alfabético.»
- «Si vais a bajar, no contestéis cuando os nombren. Ni por educación. La
  educación aquí te archiva.»
- «Hay gente ahí dentro que lleva años practicando decir su nombre para no
  olvidarlo. No me hagáis elegir entre mi padre y ellos, porque ya elegí y
  no os va a gustar.»
- Al contener: «Se quedan dentro, pero sé dónde está cada uno. Volveremos.
  Y si no volvemos, que conste que lo dije en voz alta.»
- Al eliminar, ya como voz del puesto: «Bienvenidos al Puesto Electrónico de
  Clasificación. Salid en orden. Los que lleváis años dentro, primero. Si todo
  está en orden, claro.»

### Enigmas del laberinto — propuestas de Muse, deducibles del puesto

Cada bifurcación, un letrero con enigma y dos o tres salidas. La respuesta
se deduce de lo visto arriba: etiquetas, megafonía, tazas, tiendas. Camino
incorrecto: castigo aleatorio por código entre vuelta a la entrada, batalla
o locura.

1. «El que obedece a su nombre, entra. El que calla, pasa. ¿Por qué puerta
   va el que quiere salir?» Correcta: la puerta sin nombre. Deducible de la
   regla de megafonía y del señor Varela.
2. «Tres maletas: una respira, una practica un nombre y una lleva fecha de
   mañana. ¿Cuál no se abre?» Correcta: la de fecha de mañana, la de Fluxor.
   Deducible de la sala de maletas.
3. «La taza golpea aquí y contesta dentro. ¿Dónde está el dueño?» Correcta:
   dentro de la maleta que suena, no en la que lleva su nombre. Deducible de
   la hija y sus tazas.
4. «Familia clasificada en 1987, tienda montada en 1994, turno asignado
   mañana. ¿Cuánto llevan esperando?» Correcta: desde antes de la tienda; la
   salida es la de «pendiente», no la de «mañana». Deducible de las tiendas
   de campaña.
5. «El permiso premium cuesta más monedas de las que existen. ¿Quién puede
   pagarlo?» Correcta: nadie; la puerta premium es la trampa. Deducible de
   la megafonía de llegada.
6. Última bifurcación: «Si todo está en orden, claro. ¿Qué falta?»
   Correcta: la salida sin sello. Deducible del jefe de estación y su
   maleta pendiente de reclamar.

### Declarar una maleta persona — explicación y coste propuesto

En la consigna hay una maleta sin nombre. La norma impresa de PEC dice que
los objetos sin identificar se depositan y las personas sin identificar
deben presentarse en ventanilla. Declarar esa maleta «persona» obliga al
sistema a tratarla como persona: quien lleva la llave de la consigna tiene
que presentarse, y así se consigue la llave. Es un paso obligatorio del
puzle, no una elección con dos finales. Coste cerrado por Javi el 2027-01-01: quien la declara queda registrado
como responsable de esa persona,
y la megafonía puede nombrarlo en el siguiente combate, es decir, el
Protocolo «No contestes cuando te nombren» lo apunta primero a él.

### Enlace con el siguiente destino

Entre las maletas hay una con la etiqueta de tres iniciales: dentro, una
lista de destinos clasificados donde el siguiente destino del grupo ya está
sellado antes de que decidan ir. Alguien o algo les está preparando la ruta.
Al salir de la ciudad, una línea del expediente del tren ya no dice lo mismo
que al entrar; no se explica, solo se puede leer y comparar: primera prueba
jugable de que los documentos derivados de PEC se pueden alterar, sin contar
quién ni cómo. Duración estimada en la 006: unos 38 minutos obligatorios más
opcionales.

**Bestiario y fotografía — propuesta pendiente**: encuentro excepcional «El
combate que ya ocurrió»: transición normal, enemigos ya muertos, trío
herido sin haber dado órdenes, victoria con 0 experiencia y 0 monedas,
objeto Una fotografía del trío celebrando fechada mañana, al volver al mapa
un agente tiene un nivel más y nadie explica nada. Revisión de Luci: 3 % por
encuentro elegible, una vez por partida, heridas solo visuales, nivel
conservando la fracción de progreso. Pendiente de aprobación de Javi.

### Producción y pruebas — informe de Luci rev. 005 incorporado

La dificultad y frustración del laberinto quedan fuera de momento: las
prueba Javi jugando antes de tocar nada.

- Primera entrega a Claude: cargar las dos partidas finales de Brumalta,
  cruzar el vagón Archivo, llegar a la estación, declarar la maleta, guardar,
  recargar y jugar la primera llamada. Validado eso, el resto de la zona
  encima.
- Guardado: separar progreso compartido, zona activa y resultado de cada
  caso; migrar partidas v2 conservando releer el final de Brumalta. El vagón
  Archivo recuerda jefes eliminados sin conceder poderes. Cajón y registro
  de llegada según ruta: contención, carpeta pesada y 4 viajeros, «Parar el
  reloj» disponible; eliminación, informe histórico, 0 viajeros y 3 bultos,
  sin invocación.
- Ocasión segura para usar «Parar el reloj» antes de la primera llamada de
  megafonía, para quien contuvo al Relojero y no ha podido probarlo.
- Combate: reservar dos líneas en la franja superior para nombre, acción y
  objetivo de la llamada, visibles al abrir Objetos y al cambiar de blanco;
  etiqueta de la muñeca reconocible sin sonido y sin depender del rojo.
  Marca de infracción por agente, no del grupo. Probar agente, acción y
  objetivo exactos, desobediencia que limpia, una ronda completa archivado,
  último agente en pie, congelar la llamada con «Parar el reloj» y «Devolver
  al remitente» compartiendo límite y excluyendo área, Protocolo y rebotes
  infinitos.
- Responsable de declarar la maleta persona: guardado hasta la primera
  llamada válida de megafonía y mostrado en su ficha, para que el coste no
  se pierda si antes aparece un tumor sin megafonía.
- Cerrar las cuatro combinaciones de finales, Relojero × Clasificadora: tras
  recargar, familia, salida viable, expediente anterior y actual,
  recompensas e invocaciones una sola vez.
- Guion: aclarar quién dice «Papá», quién corre y de dónde sale la voz.
  Mostrar antes de decidir que la hija puede usar el altavoz y que las tazas
  detectan gente viva. Al contener, aún queda alguien golpeando una taza. Al
  eliminar, unos segundos de silencio en el café. El chiste del pódcast,
  durante el combate. Burocrático fentanilo con conducta propia de la cola
  para que el jefe conserve la sátira del gurú.
- Expediente que cambia, propuesta de Luci: el expediente dice «Dejar que
  lean hasta aquí»; al salir de la estación cambia solo esa línea por «Los
  sujetos han leído y aceptado», alternando entre la copia del tren y la
  actual. Pendiente de aprobación expresa de Javi.
- Prueba visual: corregir la espera, exigir el identificador de cada sala
  para no aprobar la escena equivocada y añadir captura vertical de la orden
  más larga.
- Excepción documentada: si el grupo ya posee las seis armas posibles, el
  Relojero eliminado suelta un tónico en vez de arma garantizada.


### Ampliación de La Clasificadora — revisión 007, diseño para validar

Javi completó la zona en unos 10 minutos conociendo el diseño. Dirección
suya: ampliar con contenido jugable, más presencia del trío, humor negro más
gamberro y fenómenos más extraños. Objetivo de diseño para probar, no canon
cerrado: 35-40 minutos principales y alrededor de una hora explorando todo.
La intro va fuera de esta cuenta. No rellenar con trayectos vacíos, pausas,
encuentros forzados, lecturas obligatorias ni más PV. Tiempos de referencia:
tren y andén 3+2, campamento 5+8, calle industrial 4+5, sala y consigna
6+4, incidente intermedio 5, mazmorra 12+5, jefe y regreso 5; total 40
principal y 64 con desvíos.

Implementado y comprobado en `41f1b48`: zona completa jugable desde ambos
cierres de Brumalta, 612/612 tests, cuatro combinaciones viables. Claude
corrige en paralelo incidencias de la 006; no dar por resueltos fallos de
megafonía, precio, Varela o cajones sin comprobarlos. Lo siguiente es diseño,
no implementado ni autorizado a Claude hasta que Javi revise la ficha.

**Puesto como ciudad habitada.** Plano de conexiones con instancias donde
ayuden a orientarse. Cada lugar: entrada, salida, acción, pista, cambio al
resolver y atajo de vuelta.
- Vagón Archivo y andén: conversaciones de Javi, permiso premium, maleta
  para estrenar al Relojero, conteo 4 viajeros o 0 viajeros y 3 bultos.
- Campamento: tarjetas 1987, 1994 y «mañana» de otra familia, no deducir de
  ahí esperas ajenas. Vecinos con oficios y rutinas: quien vive de la cola,
  quien sabotea su turno, quien intenta largarse hoy. Cada conversación
  revela una regla, cambia una decisión o merece la pena por sí misma.
- Calle industrial: muelles, almacenes, ventanillas y cinta que atraviesa
  paredes; desde arriba se ve adónde van los bultos antes de manipular las
  cintas abajo. Conecta con el café, atajo tras la primera visita.
- Café y objetos perdidos: descanso, tienda y tazas. Jefe e hija quieren
  cosas distintas; hablar con cada uno aporta una pista usable.
- Sala de maletas y consigna: maleta de Fluxor fecha mañana ensayando su
  nombre, bulto que respira, maleta sin identificar. Investigar una maleta
  no es elegir su categoría legal. Declaración correcta gratuita; error se
  corrige con cordura o combate; firmante registrado hasta primera llamada
  válida. Uso libre de tazas nunca cierra la ruta principal.

**Misión secundaria: La familia que no quiso pasar.** Dirección de Javi a
desarrollar. Familia esperando 27 años, casa entre tiendas, dos hijos
nacidos ahí, abuelos enterrados. Al aprobarse el permiso, PEC solo reconoce
a los de la solicitud original: los abuelos muertos pueden pasar, los hijos
vivos no. PEC propone facturar a los hijos como equipaje acompañado. Reírse
primero, arrepentirse al descubrir cómo se transporta ese equipaje. Hijos
con criterio propio, no maletas intercambiables.
Recorrido propuesto: familia volviendo a levantar la casa desmontada, dos
sillas ante el torno con urnas y billete con goma, torno que se abre para la
primera urna y voz PEC «Le veo mucho mejor»; investigar solicitud contra
pasajeros y hablar con cada hijo por separado; seguir un bulto a la calle
industrial y leer aviso de equipaje acompañado, pista también sin gastar
tazas; salida retorcida propuesta por Luci: duplicados por deterioro del
titular, hijos como duplicados de los abuelos, tarjeta «abuelo de sí mismo»,
coste de identidad administrativa visible antes de confirmar; volver tras el
jefe a ver familia o vivienda, cambio visible del mundo.
Impreso PEC de tono, pendiente de Javi: «Se permite facturar familiares
directos sin coste adicional. Por favor, retire las pilas de los audífonos.
Si durante el trayecto oye «mamá», compruebe que ha cerrado bien la
cremallera.»
Matriz borrador a corregir: facturar conociendo riesgo, contener deja hijos
localizados en maletas y padres quedándose a oírlos, eliminar los libera
entre la multitud; duplicados con consentimiento, cruzan con nombres de
abuelos y ni eliminar deshace el trámite civil; rechazar y quedarse, al
contener desmontan el torno bloqueado y abren primera salida vecinal, al
eliminar cruzan juntos con sus nombres y dejan sillas libres; no descubrirla,
el campamento sigue sin atribuir decisión al jugador. Esperar no puede
salvar a todos gratis: coste anticipable, por ejemplo perder derecho a
recuperar vivienda al otro lado si caduca el permiso, o un hijo que decide
quedarse por razones propias. Sin temporizador real ni castigo por explorar.
Especificar aceptación de cada hijo, desacuerdo entre ellos, vuelta a la
misión y guardado. Sin invocación extra, premios duplicados, condición del
final principal ni requisito secreto del 100 %.

**Incidente intermedio: la cinta de devoluciones.** Varela es el viajero del
torno; el jefe de estación es el padre de la chica de las tazas; personas
distintas. En Varela se ven dos órdenes cumplidas, incluida la acción exacta
de la segunda. Al declarar, PEC retira equipaje «sin actividad», la hija
golpea una taza y la maleta de Varela responde, el lector marca «VACÍA»,
otra responde tras la pared y luego decenas: se entiende el tamaño de lo de
abajo. La hija identifica el ritmo, el jugador rastrea la cinta y desvía el
bulto a depósito localizable, respuesta también visual en asa o etiqueta,
error con otro intento, completable sin audio y sin pista de tazas. Varela
queda al alcance de la hija, no liberado antes de la decisión final. Combate
de las escaleras integrado aquí, sin otra pelea tutorial; huir, recargar o
encuentro sin megafonía conservan al responsable de la 006.

**Cuaderno de escenas del trío, líneas en blanco para Javi.** No inventar
relaciones ni revelaciones.
1. Campamento, tienda con buzón y número de portal. Pregunta: ¿quién se da
   cuenta de que aquí ha nacido una generación y quién quita hierro?
2. Maleta de Fluxor, voz que ensaya su nombre y se equivoca siempre igual.
   Pregunta: ¿qué reconoce Fluxor que los demás no han oído?
3. Antes de bajar, la hija enseña cuántas maletas contestan. Pregunta:
   ¿quién quiere volver arriba y qué se lo impide?
4. Primera llamada en el laberinto, la megafonía conoce a uno del grupo.
   Pregunta: ¿cómo reacciona un compañero cuando le toca al otro?
5. Antes del Burocrático máximo, coste de ambas vías conocido. Pregunta:
   ¿qué está dispuesto a dejar dentro cada uno?
6. Tren de salida, destino sellado antes de decidirlo. Pregunta: ¿quién
   intenta una broma y por qué esta vez no funciona?
Además, a definir momento e intención: cuatro comentarios ambientales que
no paren la marcha ni tapen órdenes, tres reacciones condicionales según
firmante, archivo, cordura o familia, y dos conversaciones opcionales en el
tren. Ningún disparador opcional es única fuente de pista necesaria.

**Laberinto en tres sectores.** Identidad de los seis enigmas y tres
castigos conservada; estructura y dificultad separadas, dificultad la decide
Javi jugando.
- Recepción y clasificación: investigar etiquetas, elegir qué circula sin
  ser identificado; puerta sin nombre y maleta de mañana.
- Cintas transportadoras: cambiar recorrido de una maleta, ver dónde
  reaparece, usar mecanismo desde otro punto; taza que responde y expediente
  familiar pendiente.
- Depósito de personas: orientarse entre voces a otros, detectar
  autorización imposible; permiso premium y salida sin sello.
Primera acción aprovecha desviar a Varela con una complicación nueva. Plano
por sector con entrada, acción central, hallazgo opcional, atajo y salida.
Sala segura con tazas recupera cordura con límite definido, relación con el
café y salida sin consumibles; ruta comprensible en locura. Castigos vuelta
a entrada, combate y cordura; sorteo del juego, recargar no lo cambia; no
decidir aún regreso a sector o mazmorra entera, presentar coste de ambas.
Aclarar maleta que practica nombre frente a la de Fluxor, distancia entre
«cuánto» y «pendiente» en el cuarto enigma, y pista del sello encontrable
antes del jefe en el sexto. Enemigos existentes, jefe único, pódcast solo en
sus ataques, encuentros por distancia respetando zonas seguras.

**Continuidad.** Un Protocolo por combate, agente, acción y objetivo exactos,
primera infracción etiqueta individual, segunda obediencia en siguiente
llamada válida archivo una ronda completa, desobedecer limpia su marca,
primer aviso permite rectificar. «Parar el reloj» y «Devolver al remitente»
comparten barra y límite; tras contener ya se prueba la devolución en
almacenes antes del tren. Contener: padre e hija se marchan y alguien sigue
golpeando una taza. Eliminar: archivados vuelven, hija presta su voz, padre
corre a abrazarla, ella dice «Papá», silencio conservado y puesta en escena
coherente con la narración. Lista de destinos sellada y tres iniciales se
mantienen; modificación literal del expediente necesita aprobación separada.
No revelar significado del cero ni origen de la filtración. Partidas antiguas
compatibles, incluidas consigna cruzada, puerta alcanzada o caso cerrado, sin
repetir firma, tutorial ni premios.

**Humor y anomalías.** Inquietud de expediente de contención propio, sin
importar expedientes, entidades, numeración, clases, emblemas ni frases de
SCP. Tres detalles ambientales a proponer con imagen imposible, regla
comprobable, consecuencia humana y beneficio o lavado de manos de PEC; uno
sin explicación y otro deducible útil. Ejemplo de tono abierto: máquina que
imprime números de turno en las uñas, hombre que se las muerde hasta sangrar
y enseña la otra mano, van por el anular, distintivo verde PEC celebrando
seis toneladas de papel ahorradas. Mala leche contra PEC y quien cobra por
el desastre; tacos cuando pertenecen al personaje; silencio tras perder a un
familiar.

**Intro «Gracias por su colaboración», en desarrollo y aparte.** Apertura no
jugable de propaganda de Progreso Equivalente Cerebral, pixel art, unos 90
segundos, saltable desde el principio. Contexto Tierra, anomalías y función
pública de PEC, contraste resultados oficiales y lo que vemos, por qué
desertaron los tres y por qué intentan llegar antes que PEC, final Brumalta
6:66 y título, enlace sin repetir conversación inicial del tren. Sin Ronald
ni secretos de campaña. Distinguir primera contención histórica, Anomalía
001 y título. PEC propaganda es Progreso Equivalente Cerebral; en estación,
Puesto Electrónico de Clasificación. Guion, incidentes y estadística
abiertos a Javi; juego comprensible si se omite. No copiar guion entero aquí,
no publicarlo como definitivo ni encargarlo aún a Claude.

**Cierre y medición.** Comprobar cuatro cruces Brumalta por puesto con
secundaria descubierta, omitida o a medias, mapa donde se ve cada
consecuencia, y distinguir comprobado de simulación en papel. Probar primero
con arte existente; después PixelLab imprescindible, reutilizable y
prescindible por separado, sin dar por disponibles generaciones ni gastar
sin autorización de Javi. Criterio futuras zonas importantes a contrastar con
20 horas al 100 %: secundaria jugable, acontecimiento intermedio y mecánica
propia, sin plantilla idéntica en seis continentes. Medir con partida de
Javi, otra sin conocer solución y otra explorando, separando historia,
conversación, exploración, combates y repeticiones; escena que solo suma
minutos se recorta.

## Decisiones abiertas de Javi

- Qué designa el cero de Expediente 0 y quién redactó el expediente del tren.
- Cuánto sabe Crawly y qué le impide hablar. No bloquea el avance.
- Secretos de Fluxor y Pristel, relaciones del grupo, voces restantes.
- Clasificadora: voces del jefe y la hija provisionales de Muse hasta que
  Javi las reescriba. Ampliación 007 en diseño: líneas del trío en seis
  escenas, texto e incidentes de la intro, coste de esperar en la familia,
  regreso del laberinto a sector o mazmorra, y autorización a Claude tras
  revisar ficha y terminar correcciones 006.
- Fotografía excepcional: aprobar o no, y su probabilidad.
- Textos provisionales y números del Relojero: validación jugando.

## Orden de trabajo

Demo de Brumalta cerrada. Lo siguiente lo decide Javi: producir la segunda
zona necesita su autorización específica. Antes de eso, solo correcciones
que él pida. Cada comisión dice su alcance; si una decisión bloquea una
parte, deja esa parte pendiente y sigue con el resto independiente. Reporta
siempre hecho, placeholder y falta, con tests y capturas en móvil apaisado
y vertical cuando toque pantalla. El veredicto de Javi jugando manda sobre
tests verdes y números de bot.

## Registro de revisiones

- **001 · 2026-12-31**: primera compilación privada para Claude fuera del
  repo: premisa, Brumalta, tren y Archivo, equipo y encuentros,
  Clasificadora en propuesta.
- **002 · 2027-01-01**: este archivo pasa al repo por decisión de Javi, con
  todo el lore, para que Claude lo lea siempre sin que haya que pasárselo.
  Demo de Brumalta cerrada y fusionada a main, arte PixelLab y entornos
  integrados, seis tumores jugables. Solo Muse actualiza este archivo con
  las premisas de Javi.
- **003 · 2027-01-01**: La Clasificadora aprobada como segunda zona, ciudad
  limítrofe de Brumalta en Europa, con conversación en el tren y megafonía
  de Javi literales, puesto industrial con tiendas de campaña, sala de
  maletas que respiran, jefe e hija de las tazas, laberinto de enigmas con
  castigo aleatorio y enemigos definidos por Javi: Maleta mímico, Enjambre
  de tickets, Burocrático fentanilo y jefe Burocrático máximo.
- **004 · 2027-01-01**: jefe único Burocrático máximo poseído o controlado
  por la Clasificadora, puede ser un modelo de la IA sin confirmarse;
  invocación «Devolver al remitente» aprobada; voces del jefe y la hija y
  enigmas del laberinto propuestos por Muse en tono gamberro, oscuro,
  irónico y adulto; coste de declarar maleta persona explicado y propuesto.
  Arte PixelLab de la zona en generación.
- **005 · 2027-01-01**: coste de declarar maleta persona cerrado por Javi:
  quien declara queda registrado como responsable y la megafonía lo nombra
  primero en el siguiente combate. Zona lista para producir.
- **006 · 2027-01-01**: informe de Luci sobre la revisión 005 incorporado,
  salvo dificultad y frustración del laberinto, que prueba Javi. Siglas
  corregidas a Puesto Electrónico de Clasificación (PEC), error de Javi
  reconocido por él. Precio premium como chiste animado de Luci aprobado por
  Javi, con «IVA no incluido». Primera entrega acotada, guardado por casos,
  marca por agente, responsable guardado y franja de combate de dos líneas.
