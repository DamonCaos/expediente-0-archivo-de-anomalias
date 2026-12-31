# Guía de prueba — Brumalta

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

## 3. Lo que solo se puede comprobar con aparatos y personas

- En un móvil de verdad: joystick y botón a la vez, girar en mitad de un
  combate y que no vaya a tirones. Aquí solo se ha emulado.
- Andar, mejor en uno de 90 o 120 Hz: piernas parejas y el grupo sin vibrar.
- Recargar o cerrar en cualquier momento: se sigue donde se estaba. En mitad
  de un combate se vuelve al mapa, al sitio donde empezó.
- Caer sin dinero: junto al fuego de la posada hay una silla gratis.
