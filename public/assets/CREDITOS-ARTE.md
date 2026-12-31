# Créditos de arte

## Protagonistas y Relojero (PixelLab) — `public/assets/personajes/`

Fluxor, Pristel, Crawly y el Relojero están generados por Javi (DamonCaos) con
**PixelLab** (https://www.pixellab.ai).

- **Uso comercial permitido.** Según sus condiciones, los derechos de lo
  generado son de quien lo crea, para uso comercial y no comercial
  (https://www.pixellab.ai/termsofservice, https://www.pixellab.ai/docs/faq;
  consultado el 2026-12-31).
- PixelLab pide **no entrenar modelos de IA** con estas imágenes.
- Son arte propio de este juego: no van con la licencia del código.

No están los ZIP exportados, solo las tiras que usa el juego, preparadas con
`tools/sprites.py`:

- `frente-<gesto>.png`: 9 fotogramas de PixelLab, mirando al sur. Los cuatro
  gestos del Relojero y el reposo del trío, que se enmarca en su ficha.
- `espaldas-<gesto>.png` y `perfil-<gesto>.png`: el trío en combate, con la
  pantalla de pie y apaisada. **Provisional, hecho aquí**: PixelLab no ha dado
  animaciones hacia ahí, y `tools/gestos.py` las saca de sus poses fijas
  moviendo tronco, brazos y lo que llevan en la mano. La caída sí es la suya,
  desde que se vuelven hacia la cámara.
- `mapa-andar.png`: 8 direcciones y 4 fotogramas por paso. Provisional, igual:
  piernas, brazos y faldones de las mismas poses.

El trío va a vez y media en combate y a tres cuartos en el mapa; el Relojero,
al doble. Se conservan las proporciones y los colores originales. Cuando haya
animaciones de verdad, se cambian las tiras y `tools/gestos.py` sobra.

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

Reparto actual de los vecinos, provisional (`src/arte/reparto.ts`): panadera ←
aldeana, revisor ← mercader con tinte azul, niño ← niño, tienda ← mercader,
posada ← posadero. Cazador, sacerdotisa y anciano hicieron del grupo hasta que
llegaron sus sprites, y ya no se usan.
La capilla hace de torre del reloj y el mausoleo, de Archivo municipal.

## Fuera del repo por licencia

Los packs de mazmorra/enemigos y Tiny RPG que Javi tiene en local **no** se
han subido: sus ZIP no traen licencia y no se publican hasta confirmarla en
la página de origen.
