# Hoja de ruta — EXPEDIENTE 0

Cada hito termina con algo que Javi puede probar y juzgar. Sin prueba jugable, no hay «hecho».

## Hito 1 — Diseño y base ✅ (este commit)

Diseño, arquitectura, base Phaser con escena de arranque y lógica de combate con tests.
**Hecho cuando:** el repo existe, `npm test` pasa y la escena de arranque muestra el título.

## Hito 2 — Brumalta caminable ✅

Tilemap del pueblo generado por código (plaza con reloj 6:66, calles, casas, farolas de gas, estación, archivo municipal cerrado), grupo en fila con Fluxor de líder y Pristel y Crawly siguiéndole, movimiento en 8 direcciones con balanceo, colisiones Arcade con edificios y límites, cámara que sigue, teclado (flechas/WASD) y joystick táctil con botón de acción. Incluye adelanto del hito 3: 3 NPCs con diálogo en caja clásica y la primera clave del Protocolo junto al archivo. Sin combate ni mazmorra aún; arte placeholder por código.
**Hecho cuando:** Javi camina por el pueblo sin atravesar paredes y sin salirse del mapa. *(Pendiente de su prueba jugable.)*

## Hito 3 — Diálogo y NPCs

Caja de diálogo clásica y tres NPCs con frases del capítulo 1 ya incluidos como adelanto en el hito 2; quedan las rutinas de los NPCs y cerrar las tres pistas jugando.
**Hecho cuando:** Javi habla con la panadera, el revisor y el niño, y las tres pistas quedan claras jugando.

## Hito 4 — Combate clásico por turnos con Protocolo encima (adelanto jugable)

**Adelanto entregado a petición de Javi («un combate cualquiera» antes de arreglar el arte):** anomalía visible junto al archivo municipal en Brumalta que abre un combate de prueba contra Archivero ahogado y Sello viviente. Grupo Fluxor/Pristel/Crawly con PV/PM/cordura, menú clásico completo, habilidades y magias por personaje, objetos (poción y tónico de cordura), orden por agilidad, estado locura, Protocolo «Nunca repitas» con primera ruptura que avisa y segunda que castiga, Contención con opción Contener, experiencia al ganar, huida y derrota con vuelta al pueblo. Motor puro testeado en `src/combate/motor.ts`. Pendiente para cerrar el hito: balance final, equipo, subida de nivel persistente y encuentros de mazmorra.

Escena de combate: grupo de tres contra una anomalía, menú clásico completo (Atacar / Habilidades / Magias / Objetos / Huir), estadísticas clásicas (PV, PM o equivalente, fuerza, defensa, agilidad, inteligencia, carisma, cordura), orden por agilidad, experiencia y subida de nivel, equipo básico, una regla de protocolo funcionando («Nunca repitas») como capa especial sobre el núcleo clásico, barra de Contención, elección contener/eliminar en enemigos comunes. Las claves del protocolo se encuentran explorando; primera ruptura avisa, segunda castiga.
**Hecho cuando:** Javi gana un combate cumpliendo el protocolo y pierde o sufre rompiéndolo a propósito.

## Hito 5 — Archivo inundado y el Relojero

Mazmorra corta con las claves del protocolo repartidas, enemigos menores, jefe Anomalía 001 el Relojero (Sin expediente) con la elección contener/eliminar que pida la historia y gancho del expediente futuro.
**Hecho cuando:** Javi termina el capítulo 1 entero, de tren a tren, en 30-45 minutos.

## Hito 6 — Demo pública (adelantado en el hito 2)

GitHub Pages con build automática (workflow `.github/workflows/pages.yml`), enlace jugable en móvil y PC desde el hito 2 para que Javi pruebe cada entrega.
**Hecho cuando:** el enlace abre y se juega sin instalar nada.

## Después de la slice

El juego crece por capítulos, sin rehacer la arquitectura: cada capítulo nuevo añade pueblo/mazmorra, anomalías con su clase (Archivable / Sellada / Sin expediente) y reglas de protocolo nuevas. Los personajes definitivos los escribe Javi con la plantilla de cinco líneas del diseño.
