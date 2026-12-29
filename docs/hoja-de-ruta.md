# Hoja de ruta — EXPEDIENTE 0

Cada hito termina con algo que Javi puede probar y juzgar. Sin prueba jugable, no hay «hecho».

## Hito 1 — Diseño y base ✅ (este commit)

Diseño, arquitectura, base Phaser con escena de arranque y lógica de combate con tests.
**Hecho cuando:** el repo existe, `npm test` pasa y la escena de arranque muestra el título.

## Hito 2 — Brumalta caminable

Tilemap del pueblo (placeholder propio), Vera caminando en 4 direcciones, colisiones con edificios y límites, cámara que sigue.
**Hecho cuando:** Javi camina por el pueblo sin atravesar paredes y sin salirse del mapa.

## Hito 3 — Diálogo y NPCs

Caja de diálogo clásica, tres NPCs con rutinas y frases del capítulo 1, interacción con tecla/botón.
**Hecho cuando:** Javi habla con la panadera, el revisor y el niño, y las tres pistas quedan claras jugando.

## Hito 4 — Combate clásico por turnos con Protocolo encima

Escena de combate: grupo de tres contra una anomalía, menú clásico completo (Atacar / Habilidades / Magias / Objetos / Huir), estadísticas clásicas (PV, PM o equivalente, fuerza, defensa, agilidad, inteligencia, carisma, cordura), orden por agilidad, experiencia y subida de nivel, equipo básico, una regla de protocolo funcionando («Nunca repitas») como capa especial sobre el núcleo clásico, barra de Contención, elección contener/eliminar en enemigos comunes. Las claves del protocolo se encuentran explorando; primera ruptura avisa, segunda castiga.
**Hecho cuando:** Javi gana un combate cumpliendo el protocolo y pierde o sufre rompiéndolo a propósito.

## Hito 5 — Archivo inundado y el Relojero

Mazmorra corta con las claves del protocolo repartidas, enemigos menores, jefe Anomalía 001 el Relojero (Sin expediente) con la elección contener/eliminar que pida la historia y gancho del expediente futuro.
**Hecho cuando:** Javi termina el capítulo 1 entero, de tren a tren, en 30-45 minutos.

## Hito 6 — Demo pública

GitHub Pages con build automática, enlace jugable en móvil y PC.
**Hecho cuando:** el enlace abre y se juega sin instalar nada.

## Después de la slice

El juego crece por capítulos, sin rehacer la arquitectura: cada capítulo nuevo añade pueblo/mazmorra, anomalías con su clase (Archivable / Sellada / Sin expediente) y reglas de protocolo nuevas. Los personajes definitivos los escribe Javi con la plantilla de cinco líneas del diseño.
