# Documento de diseño — EXPEDIENTE 0

## 1. Concepto

RPG por turnos estilo FF6/Wild Arms: vista cenital, pixel art, pueblos, mazmorras, grupo de tres y combate por turnos con menú clásico. El tono es terror burocrático tipo SCP trasladado a fantasía oscura: cada monstruo tiene número, clase y un procedimiento oficial que hay que cumplir.

## 2. El mundo

**Vesperia**: reino de farolas de gas, trenes, niebla y oficinas que nunca duermen. La **Fundación del Archivo** cataloga todo lo que no debería existir. Cada anomalía recibe número, clase (Segura / Inestable / Keter, por guiño al género) y protocolo de contención. El lema grabado en la puerta del Archivo Central: «Lo que está archivado, no puede tocarte». Es mentira, y todo el mundo dentro lo sabe.

Tono: horror con formularios. El miedo no viene solo de la anomalía, sino de que el procedimiento oficial a veces es absurdo, insuficiente o directamente falso.

## 3. El grupo

- **Vera** — inspectora veterana. Pistola, sello oficial y cero paciencia. En combate impone el protocolo: marca enemigos y les aplica reglas (debilita, retrasa, sella habilidades).
- **Tomás** — archivero de campo. Lleva el expediente encima y lee lo que otros no ven: revela debilidades y la regla oculta de cada anomalía.
- **Nico** — técnico novato. Cables, baterías y miedo. Repara, electrifica, cura con aparatos y a veces arregla lo que no debía tocar.

## 4. Mecánica central: el Protocolo

Cada anomalía tiene una **regla obligatoria**, absurda y concreta. Ejemplos:

- «No mires directamente»: atacar dos turnos seguidos al mismo objetivo lo enfurece; hay que alternar.
- «Responde solo con números»: las habilidades con nombre propio fallan; solo valen ataques básicos y objetos.
- «Nunca repitas»: la misma persona no puede usar la misma acción dos turnos seguidos.
- «Silencio en la sala»: el primer personaje que actúe cada ronda recibe daño si usa una habilidad ruidosa.
- «Papel antes que plomo»: antes de poder dañarla, Vera debe sellarla con su habilidad de protocolo.

Reglas del sistema:

- Cumplir el protocolo debilita a la anomalía (pierde defensa/ataque) y carga la barra de **Contención**.
- Romperlo la enfurece: gana ataque y puede usar su habilidad especial.
- Con la Contención llena, Vera puede ejecutar **Contención total**: fin del combate sin matar a la anomalía, con mejor recompensa (expediente completo).
- Matarla también es válido, pero da menos recompensa y a veces consecuencias narrativas.
- Tomás puede gastar su turno en **Leer expediente** para revelar la regla si aún es oculta.

## 5. Capítulo 1 — Brumalta (vertical slice, 30-45 min)

El pueblo de **Brumalta** repite el mismo día desde hace un mes y nadie dentro lo recuerda.

1. **Llegada en tren.** Tutorial de movimiento y diálogo. El revisor dice la misma frase dos veces, palabra por palabra.
2. **Investigación en el pueblo.** NPCs con rutinas idénticas; tres pistas: el reloj de la plaza marca siempre las 6:66, la panadera hornea para un funeral que nunca llega, un niño dibuja al grupo antes de conocerlos.
3. **El archivo municipal inundado.** Primera mazmorra: salas con agua, documentos flotando, enemigos menores (archiveros ahogados, sellos vivientes). Primeros combates con protocolo sencillo.
4. **Jefe: Anomalía 001, el Relojero.** Cose los días para que nadie envejezca… ni salga. Protocolo: «Nunca repitas» + cada tres turnos rebobina un turno del grupo. Contención o muerte, dos finales de capítulo.
5. **Gancho final.** De vuelta en el tren, Tomás encuentra en el archivo del pueblo un expediente ya redactado: el del propio grupo, fechado dentro de diez años, con la clase tachada.

## 6. Sistemas

- **Exploración**: vista cenital, tilemaps, colisiones, interacción con NPCs y objetos, encuentros visibles en mazmorra (sin aleatorios en el capítulo 1).
- **Diálogo**: caja clásica inferior, nombre del hablante, retratos placeholder generados por código hasta tener arte propio.
- **Combate por turnos**: orden por velocidad, menú Atacar / Habilidad / Objeto / Huir, barra de Contención, registro de texto del combate.
- **Inventario**: objetos consumibles (tinta, vendas, baterías), equipamiento simple por personaje.
- **Guardado**: puntos de guardado (máquinas de escribir del Archivo) + guardado en localStorage.
- **Progresión**: niveles, estadísticas (PV, ataque, defensa, velocidad, cordura), habilidades desbloqueadas por capítulo.

## 7. Alcance de la vertical slice

Dentro: capítulo 1 completo, un pueblo, una mazmorra, un jefe, tres personajes, combate con protocolo, guardado.

Fuera (a propósito): mapa del mundo, más capítulos, tiendas completas, minijuegos, voces, arte final, música original. Todo eso se decide después de jugar la slice.

## 8. Referencias

Final Fantasy VI y Wild Arms (estructura y aspecto), SCP (tono y protocolos), The Devil's Plan (reglas claras con consecuencias), Survival Zombie (dinámicas con reglas que el jugador debe interiorizar).
