# Movimiento de la intro (v03)

Poses de PixelLab para que los personajes de la apertura hagan algo con la cámara quieta. Es lo que
hay que tener para volver a preparar los dibujos; nada de esto llega a la compilación.

- `seleccion/<toma>/frame_NNN.png`: las 67 poses elegidas. Las que faltan en la numeración se
  descartaron y no se han traído.
- `montaje.csv`: cuándo sale cada pose, en milisegundos desde el principio de la apertura, con su ancla.
  El inicio cuenta y el final no. Es el montaje de partida; el que se ve es el de `src/interfaz/intro.ts`.
- `origen.csv`: de qué generación viene cada una y su huella.
- `apoyo/04D`: dos bocetos de cómo se sujeta una correa. Solo para estudiar el gesto: ni la preparación
  ni el juego los usan.

El paquete traía además un vídeo de montaje y sus instrucciones, que se quedan fuera del repositorio.

Para rehacer `public/assets/intro/`, desde la raíz: `python3 tools/intro.py`. Con `--comprobar` no
escribe nada y avisa si lo que hay no es lo que sale.
