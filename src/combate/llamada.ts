/**
 * La megafonía. En los Protocolos que anuncian, antes de cada ronda nombra a
 * alguien del grupo y le pide algo concreto: esa acción contra ese objetivo.
 * Hacerlo tal cual es contestar. Aquí se decide a quién y qué; lo que pasa al
 * contestar o callar está en motor.ts.
 */
import { ACCIONES } from '../datos/acciones';
import { invocacionPorId } from '../datos/invocaciones';
import { objetoPorId } from '../datos/objetos';
import { nombreDe } from '../datos/personajes';
import { buscar, enPie, puedeContestar, vivos } from './motor';
import { ordenesLegales } from './ordenes';
import type { Combatiente, EstadoMotor, Llamada, Orden } from './tipos';

/** Por debajo de esta parte de lo suyo, alguien está para que lo curen. */
const FLOJO = 0.85;
/** Papeletas de quien ya lleva etiqueta: a la megafonía le gusta terminar lo que empieza. */
const PESO_ETIQUETADO = 3;
/** Cuántas veces pide lo de siempre, atacar: a lo que se contesta sin pensar. */
const PIDE_ATACAR = 0.5;

const sortear = <T>(lista: T[], peso: (x: T) => number, rng: () => number): T => {
  let r = rng() * lista.reduce((s, x) => s + peso(x), 0);
  return lista.find((x) => (r -= peso(x)) < 0) ?? lista[lista.length - 1];
};

/** ¿Es algo que a alguien le apetecería hacer? Pedir que se cure a quien está entero no tienta a nadie. */
function tienta(estado: EstadoMotor, { tipo, clave, objetivoId }: Orden): boolean {
  const o = buscar(estado, objetivoId);
  if (!o || !enPie(o) || !['atacar', 'habilidad', 'magia', 'objeto'].includes(tipo)) return false;
  if (o.esAnomalia) return true;
  return (ACCIONES[clave] ?? objetoPorId(clave))!.efectos.some((e) => (e.tipo === 'curar-pv' ? o.pv < o.pvMax * FLOJO
    : e.tipo === 'curar-cordura' ? o.cordura < o.corduraMax * FLOJO
      : e.tipo === 'quitar-estados' && Object.keys(o.estados).length > 0));
}

/** ¿Sigue teniendo sentido lo que se pidió? */
const vale = (estado: EstadoMotor, { agente, objetivoId }: Llamada): boolean => {
  const [a, o] = [buscar(estado, agente), buscar(estado, objetivoId)];
  return Boolean(a && puedeContestar(a) && o && enPie(o));
};

/**
 * La llamada de esta ronda. Se puede pedir las veces que haga falta: solo la
 * decide una. La que quedó congelada sigue siendo la misma mientras valga.
 *
 * El responsable de una maleta va el primero en cuanto pueda contestar; si
 * está en el suelo, le espera. Nombrado una vez, ya está cobrado.
 */
export function anunciar(previo: EstadoMotor, rng: () => number = Math.random): EstadoMotor {
  if (!previo.protocolo.anuncia || previo.resultado !== 'en-curso') return previo;
  if (previo.llamada?.ronda === previo.ronda && vale(previo, previo.llamada)) return previo;
  const disponibles = vivos(previo.grupo).filter(puedeContestar);
  if (!disponibles.length) return { ...previo, llamada: null };
  const responsable = disponibles.find((c) => c.id === previo.responsable);
  const agente = responsable ?? sortear<Combatiente>(disponibles, (c) => (previo.etiquetados.includes(c.id) ? PESO_ETIQUETADO : 1), rng);
  const ordenes = ordenesLegales(previo, [], agente.id).filter((o) => tienta(previo, o));
  const [ataques, otras] = [ordenes.filter((o) => o.clave === 'atacar'), ordenes.filter((o) => o.clave !== 'atacar')];
  const orden = sortear(otras.length && rng() >= PIDE_ATACAR ? otras : ataques, () => 1, rng);
  return {
    ...previo,
    responsable: responsable ? null : previo.responsable,
    llamada: { agente: agente.id, tipo: orden.tipo, clave: orden.clave, objetivoId: orden.objetivoId!, ronda: previo.ronda },
  };
}

/**
 * El estado tal como estará cuando se cumplan esas órdenes: con un jefe que
 * para el tiempo ya pedido, la llamada se congela antes de que nadie actúe.
 */
export const conPrevias = (estado: EstadoMotor, previas: Orden[]): EstadoMotor =>
  (!estado.congelada && previas.some((o) => o.tipo === 'invocar' && invocacionPorId(o.clave)?.congela)
    ? { ...estado, congelada: true } : estado);

/** Las dos líneas que se leen mientras se eligen órdenes: a quién nombran, y qué le piden y contra quién. */
export function textoLlamada(estado: EstadoMotor): { quien: string; que: string } | null {
  const { llamada, etiquetados, congelada } = estado;
  if (!llamada || estado.resultado !== 'en-curso') return null;
  const etiqueta = etiquetados.includes(llamada.agente);
  const nombre = nombreDe(llamada.agente);
  const accion = ACCIONES[llamada.clave]?.nombre ?? objetoPorId(llamada.clave)!.nombre;
  return {
    quien: congelada ? `Megafonía congelada · ${nombre}` : `Megafonía: ${nombre}${etiqueta ? ' · ETIQUETA PUESTA' : ''}`,
    que: `${accion} → ${buscar(estado, llamada.objetivoId)!.nombre}`,
  };
}
