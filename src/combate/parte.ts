/**
 * El parte del combate: qué merece pararse a leer y qué puede pasar de
 * largo, y todo ello apuntado para releerlo. Puro, con tests.
 */
import { caracteresQueCaben, partirEnLineas } from '../interfaz/paneles';
import { enPie } from './motor';
import type { EstadoMotor } from './tipos';

export interface Apunte { ronda: number; texto: string }

/**
 * ¿Ha pasado algo que cambia lo que uno haría después? Una caída, un
 * sello, la regla que se rompe o se descubre, un estado nuevo, algo que se
 * aprende de la anomalía o la barra que se llena. Lo demás es rutina.
 */
export function esNoticia(antes: EstadoMotor, despues: EstadoMotor): boolean {
  if (despues.resultado !== antes.resultado || despues.rupturas !== antes.rupturas) return true;
  if (despues.protocoloConocido !== antes.protocoloConocido) return true;
  if (despues.contencion >= 100 && antes.contencion < 100) return true;
  if (despues.invocada !== antes.invocada || (despues.invocacion >= 100 && antes.invocacion < 100)) return true;
  if (JSON.stringify(despues.probados) !== JSON.stringify(antes.probados)) return true;
  const previos = [...antes.grupo, ...antes.enemigos];
  return [...despues.grupo, ...despues.enemigos].some((c, i) => {
    const p = previos[i];
    return enPie(c) !== enPie(p) || c.locura !== p.locura || c.tramitado !== p.tramitado
      || Object.keys(c.estados).some((e) => !(e in p.estados));
  });
}

/** Lo último de una racha de rutina que cabe en la caja, sin partir ninguna frase por arriba. */
export function ultimasLineas(textos: string[], ancho: number, fuente: number, maximo: number): string {
  const lineas: string[] = [];
  for (const texto of [...textos].reverse()) {
    const suyas = partirEnLineas(texto, caracteresQueCaben(ancho, fuente));
    if (lineas.length && lineas.length + suyas.length > maximo) break;
    lineas.unshift(...suyas.slice(0, maximo));
  }
  return lineas.join('\n');
}

/** El parte entero en páginas de `lineas` líneas, con su ronda por título. */
export function paginasParte(apuntes: Apunte[], ancho: number, fuente: number, lineas: number): string[] {
  const paginas: string[][] = [[]];
  let ronda = 0;
  for (const apunte of apuntes) {
    const bloque = partirEnLineas(`· ${apunte.texto}`, caracteresQueCaben(ancho, fuente));
    if (apunte.ronda !== ronda) bloque.unshift(`— Ronda ${apunte.ronda} —`);
    ronda = apunte.ronda;
    if (paginas[paginas.length - 1].length + bloque.length > lineas) paginas.push([]);
    paginas[paginas.length - 1].push(...bloque);
  }
  return paginas.map((p) => p.join('\n'));
}
