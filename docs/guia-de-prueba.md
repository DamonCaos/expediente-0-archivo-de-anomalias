# Guía de prueba

Brumalta en los apartados 1 y 2; La Clasificadora, en el 3.

Para jugar en local: `npm install`, `npm run dev` y abrir la dirección que
salga. Con la compilación de verdad: `npm run build` y `npx vite preview`.

## 1. Sin ayuda (la que más vale)

Alguien que no conozca el juego, sin indicaciones y sin leer lo de abajo.
Apuntar solo la hora de empezar, la de acabar y dónde se atasca. Al terminar,
una pregunta:

> ¿Qué descubriste en el pueblo, qué se rebobinó y por qué decidiste contener
> o eliminar al Relojero?

Si sabe contestar, Brumalta se entiende. Si no, lo que falte es lo primero
que hay que arreglar. Ningún bot puede responder a esto, ni medir si dura lo
que debe (el objetivo son 30-45 minutos).

## 2. Los dos desenlaces, con destripes

Andar: flechas o WASD, o el pulgar por la izquierda. Actuar: E o el botón.
Escape vuelve atrás. En combate, R abre el Parte.

**La apertura.** Sale al empezar una partida, sea la primera o tras borrar la que
hubiera; dura un minuto y medio. «Saltar» está siempre arriba a la derecha y valen
también E, Intro, espacio y Escape. Verla una vez sin sonido y preguntar qué es
PEC, qué les pasa a los vecinos del portal y quiénes son los tres del tren. Al
volver a entrar con «Continuar» no sale. En qué fijarse: la mano ficha con su
tarjeta, el vigilante saluda con el brazo del reloj, la otra mano tira de la
correa, la niña sigue agarrada a la cinta hasta que su madre la suelta, el dedo
toca el botón cuando se apaga la tele y el billete sale de debajo del clip.

**Hasta la puerta del Relojero, igual en las dos vías**

1. Tren: leer la conversación; el revisor la corta y pica el billete. Tras el
   túnel, andar hasta él para el segundo. Salir por la puerta.
2. Pueblo: dos testimonios de tres (reloj de la plaza, panadera, niño) y entrar
   en el Archivo. Andando por la plaza puede salir alguna criatura; delante del
   Archivo y en la estación, no. La nota de la calle de la derecha dice la regla.
3. Recepción: abrir el armario, ganar el combate, pasar al depósito.
4. Depósito: cerrar poniente (izquierda) y abrir levante (derecha), en el orden
   que sea. Con el agua baja, ganar el combate y cruzar.
5. Antesala: en el reloj de pie, adelante, adelante, atrás. En la puerta se
   puede entrar o volver a dormir a la posada; el desagüe queda abierto.

**Contener.** Que nadie repita lo que acaba de hacer: la barra sube. Dejar al
Relojero por debajo de la marca de su vida y usar «Contener» con la barra llena.
La torre marca las 7:07. En los resultados sale su invocación, y en Grupo ›
Archivo, lo que hace.

**Eliminar.** Lo mismo, sin contener y pegando hasta el final. Cada tercera ronda
se deshace para el grupo, no para él: es la buena para gastar lo caro y la mala
para curarse. Paga las 120 monedas enteras y deja un arma. La torre se queda sin
agujas.

**Levantar a alguien.** Dejar que caiga uno de los tres. En combate, Objetos › Sales de
amoníaco: solo ofrece a quien está en el suelo, y con todos en pie sale apagado. Andando,
en Grupo › Objetos. Dárselas en la ronda que se rebobina es tirarlas: vuelve a caer.

**Invocarlo (solo si se contuvo).** Antes de subir al tren, dar una vuelta por la plaza o por la
calle sur (abajo a la derecha): sale algo cada pocos pasos, y a esas alturas ya
vienen acompañados. Quien no quiera pelear vuelve del Archivo a la estación sin
que salga nada. En combate hay una barra azul y un botón «Invocar»:
sube al cumplir el Protocolo y al recibir golpes, no al darlos. Llena, El Relojero
acude y ninguna anomalía actúa en esa ronda. No vuelve hasta el combate siguiente,
donde la barra empieza a cero. Recargar no la quita.

Después: hablar con el pueblo, subir al tren con el revisor y leer el
expediente del asiento.

**Para probar los dos sin repetir el pueblo:** en la antesala, copiar en la
consola del navegador `copy(localStorage.getItem('expediente-0-partida'))`; al
acabar, volver a ponerlo con `localStorage.setItem('expediente-0-partida', '…')`
y recargar.

## 3. La Clasificadora, con destripes

Hace falta una partida con Brumalta cerrada, también de las de antes: en el título,
«Continuar». Lo conseguido se conserva y el final de Brumalta se puede releer en su
cajón del vagón Archivo.

1. Vagón: leer la conversación, que cambia con el final de Brumalta. En la megafonía,
   tocar mientras sube el precio lo completa y no lo pasa: hace falta otro toque. Recargar
   después no la repite. En el cajón del Relojero se relee el expediente;
   la maleta de la puerta es un combate.
2. Puesto: cruzar el control, hablar con el jefe de estación y con su hija (en el café),
   golpear las tazas y mirar las tarjetas y los carteles. La sala de maletas se visita.
3. Consigna: la maleta buena es la que no lleva nombre, y es una persona. Probar antes a
   fallar: se paga con cordura o peleando. Quien firme será el primer nombrado en la cinta.
4. Al firmar se llevan a Varela. Por el oeste, el campamento: el de la maleta vacía da los
   albaranes, y conviene hablar con todos, también con la familia de la casa a medio montar
   (el padre está antes ante el torno, con dos sillas). Con los dos hijos oídos y la
   solicitud leída, hablar con la madre: ¿se entiende lo que cuesta cada salida antes de
   firmar? ¿Y lo que cuesta no firmar? Volver a verlos después del jefe. Por el nordeste, los muelles: los
   letreros de las tres bocas, la puerta oscura y el charco grande del final: ¿se deduce qué enseña el agua?
   En el campamento, coger la cuerda de la cola y soltarla: se tiene que ver latir más deprisa.
5. Cinta: primer combate con megafonía. Arriba sale a quién nombra y qué le pide; ⚠ marca
   lo que sería contestar. Contestar una vez a propósito (sale la etiqueta), callar a la siguiente (se cae)
   y contestar dos seguidas (falta una ronda entera). Con El Relojero contenido y la barra llena,
   pedir «Parar el reloj»: pone «Megafonía congelada» solo si quien llama va a actuar. Si
   está archivado no puede pedirlo; si oye voces, la franja sale con interrogación. Huir aquí una vez: quien
   guarda la palanca sigue delante y se le puede volver a tocar.
   Después, la palanca: probar antes una maleta o una boca que no sean. ¿Se entiende por qué no?
   ¿Se ve el asa sin que nadie lo diga? Por la cocina se vuelve al café.
6. Laberinto: las respuestas no van aquí, a propósito. Lo que interesa es cuánto cuesta, cuándo
   deja de tener gracia y qué puerta pareció injusta. En cada sala, probar antes lo que no es: no
   cuesta nada y tiene que entenderse por qué no. En las cintas, ¿se ve adónde ha ido la maleta?
   ¿Se descubre el montacargas? Si todos oyen voces: té en el tercer sector, café o tónico. Subir
   al café y volver a bajar por el montacargas. Los castigos no siguen
   ningún patrón: cualquiera, en cualquier puerta. Cuando toque volver a la entrada, decidir si
   molesta lo justo: la alternativa es volver solo a la sala del sector.
7. Jefe: contenerlo y eliminarlo dan puestos distintos. Después, volver al andén por el
   torno, leer la etiqueta de la maleta de las tres iniciales y subir al tren.
   En el vagón, su cajón: si se la eliminó hay un hueco con un informe histórico, y mirarlo
   no cierra nada.

Para probar los dos finales sin repetir la zona, copiar la partida en el último pasillo, como en el
apartado 2. Las cuatro combinaciones con los finales de Brumalta cambian la charla, el torno y el parte de salida.

## 4. Lo que solo se puede comprobar con aparatos y personas

- En un móvil de verdad: joystick y botón a la vez, girar en mitad de un
  combate y que no vaya a tirones. Aquí solo se ha emulado.
- Andar, mejor en uno de 90 o 120 Hz: piernas parejas y el grupo sin vibrar.
- Recargar o cerrar en cualquier momento: se sigue donde se estaba. En mitad
  de un combate se vuelve al mapa, al sitio donde empezó.
- Caer sin dinero: junto al fuego de la posada hay una silla gratis; en el puesto, un rincón en la cola.
