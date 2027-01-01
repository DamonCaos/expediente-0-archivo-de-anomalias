# Expediente 0 · Archivo de anomalías — Lore y reglas de trabajo

**Revisión 002 · 2027-01-01 · Demo de Brumalta cerrada**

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
PNG necesarios en el repo, nunca los ZIP. Starter Village de TheTogi en
selección curada como parte del juego jugable, no redistribuir suelto.
Packs sin licencia confirmada no entran en el repo público.

## Siguiente zona — propuesta pendiente de Javi, no implementar sin autorización

**A1-Z02 · La Clasificadora v0.3**: estación de clasificación de PEC donde
las maletas perdidas llevan el nombre del dueño y la fecha en que lo
olvidará; una lleva el nombre de Fluxor y fecha de mañana, y dentro alguien
practica decir su nombre. Regla única: la estación archiva a quien obedece
una orden de megafonía dirigida a su nombre, porque obedecer prueba la
identidad. Protocolo: «No contestes cuando te nombren». Solo hay infracción
si el agente nombrado ejecuta la acción anunciada contra el objetivo
anunciado; primera obediencia marca, reincidir en la siguiente llamada
válida archiva un turno completo, desobedecer limpia la marca, «Parar el
reloj» congela llamada y marcas esa ronda. El jefe de estación lleva 40
años sin salir; su hija investiga y localiza archivados con dos tazas que
se responden, con objetivo y decisión propios. Contener: padre e hija se
van juntos y los demás quedan atrapados, localizables con las tazas.
Eliminar: los desaparecidos vuelven y la hija presta voluntariamente su
voz a la megafonía para guiarlos fuera; su «papá» solo se oye por los
altavoces. Invocación propuesta: «Devolver al remitente». Decisiones de
Javi pendientes: coste de la hija como voz, coste de declarar una maleta
persona, invocación. Llegada distinta según Brumalta: si contuvo, la
estación cuenta cuatro viajeros al detectar la carpeta del vagón; si
eliminó, registra cero viajeros y tres bultos sin reclamar.

**Bestiario y fotografía — propuesta pendiente**: tumores como tejido del
lugar obedeciendo la regla del jefe sin entenderla, con resto reconocible
de persona, animal u objeto. Encuentro excepcional «El combate que ya
ocurrió»: transición normal, enemigos ya muertos, trío herido sin haber
dado órdenes, victoria con 0 experiencia y 0 monedas, objeto Una fotografía
del trío celebrando fechada mañana, al volver al mapa un agente tiene un
nivel más y nadie explica nada. Revisión de Luci: 3 % por encuentro
elegible, una vez por partida, heridas solo visuales sin tocar PV, nivel
conservando la fracción de progreso, fechas de billete y foto coherentes.
Pendiente de aprobación de Javi.

## Decisiones abiertas de Javi

- Qué designa el cero de Expediente 0 y quién redactó el expediente del tren.
- Cuánto sabe Crawly y qué le impide hablar. No bloquea el avance.
- Secretos de Fluxor y Pristel, relaciones del grupo, voces restantes.
- Clasificadora: coste de la hija como voz, declarar maleta persona,
  invocación «Devolver al remitente», y autorización para producir la zona.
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
