/**
 * Motor de combate por turnos clásico (FF6/Wild Arms) con la capa del
 * Protocolo encima. Lógica pura: no importa Phaser, testeable con Vitest.
 * La escena solo pinta el estado y recoge órdenes.
 */

export interface Combatiente {
  id: string;
  nombre: string;
  esAnomalia: boolean;
  pv: number;
  pvMax: number;
  pm: number;
  pmMax: number;
  cordura: number;
  corduraMax: number;
  fuerza: number;
  defensa: number;
  agilidad: number;
  inteligencia: number;
  carisma: number;
  /** Estado locura: puede perder el turno; se cura restaurando cordura. */
  locura: boolean;
  /** Experiencia que otorga al ser eliminado/contenido (solo enemigos). */
  experiencia: number;
}

export type TipoOrden = 'atacar' | 'habilidad' | 'magia' | 'objeto' | 'huir' | 'contener';

export interface Orden {
  actorId: string;
  tipo: TipoOrden;
  /** Clave de la acción concreta: 'atacar', 'umbra', 'pocion'… Para el Protocolo. */
  clave: string;
  objetivoId?: string;
}

export interface ObjetoInventario {
  id: string;
  nombre: string;
  cantidad: number;
}

export type ResultadoCombate = 'en-curso' | 'eliminado' | 'contenido' | 'huida' | 'derrota';

export interface EstadoMotor {
  grupo: Combatiente[];
  enemigos: Combatiente[];
  objetos: ObjetoInventario[];
  /** 0-100. Al llegar a 100 se puede elegir Contener. */
  contencion: number;
  rupturas: number;
  /** Última clave usada por cada personaje, para «Nunca repitas». */
  ultimaClave: Record<string, string>;
  ronda: number;
  resultado: ResultadoCombate;
  experienciaGanada: number;
}

export interface DefinicionAccion {
  clave: string;
  nombre: string;
  tipo: 'habilidad' | 'magia';
  costePm: number;
  objetivo: 'enemigo' | 'aliado' | 'propio';
  descripcion: string;
}

/** Catálogo de habilidades y magias por personaje (datos, no código duro). */
export const ACCIONES_POR_PERSONAJE: Record<string, DefinicionAccion[]> = {
  fluxor: [
    { clave: 'golpe-certero', nombre: 'Golpe certero', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', descripcion: 'Ataque físico fuerte de investigador de batalla.' },
    { clave: 'inspeccionar', nombre: 'Inspeccionar', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', descripcion: 'Lee a la anomalía: revela datos y carga Contención.' },
    { clave: 'sello', nombre: 'Sello del Archivo', tipo: 'magia', costePm: 4, objetivo: 'enemigo', descripcion: 'Daño de sello oficial y carga Contención.' },
  ],
  pristel: [
    { clave: 'primeros-auxilios', nombre: 'Primeros auxilios', tipo: 'habilidad', costePm: 0, objetivo: 'aliado', descripcion: 'Cura PV sin gastar PM.' },
    { clave: 'terapia', nombre: 'Terapia de campo', tipo: 'habilidad', costePm: 0, objetivo: 'aliado', descripcion: 'Restaura cordura y cura la locura.' },
    { clave: 'curar', nombre: 'Curar', tipo: 'magia', costePm: 5, objetivo: 'aliado', descripcion: 'Curación mayor de PV.' },
    { clave: 'calma', nombre: 'Calma', tipo: 'magia', costePm: 4, objetivo: 'aliado', descripcion: 'Restaura mucha cordura y cura la locura.' },
  ],
  crawly: [
    { clave: 'alquimia', nombre: 'Frasco alquímico', tipo: 'habilidad', costePm: 0, objetivo: 'enemigo', descripcion: 'Daño alquímico sin gastar PM.' },
    { clave: 'umbra', nombre: 'Umbra', tipo: 'magia', costePm: 6, objetivo: 'enemigo', descripcion: 'Magia oscura de daño alto.' },
    { clave: 'pudrir', nombre: 'Pudrir', tipo: 'magia', costePm: 4, objetivo: 'enemigo', descripcion: 'Daño y baja la defensa enemiga.' },
  ],
};

export const OBJETOS_BASE: ObjetoInventario[] = [
  { id: 'pocion', nombre: 'Poción', cantidad: 3 },
  { id: 'tonico-cordura', nombre: 'Tónico de cordura', cantidad: 2 },
];

function combatiente(parcial: Partial<Combatiente> & Pick<Combatiente, 'id' | 'nombre'>): Combatiente {
  const pvMax = parcial.pvMax ?? 50;
  const pmMax = parcial.pmMax ?? 20;
  const corduraMax = parcial.corduraMax ?? 50;
  return {
    esAnomalia: false,
    pv: pvMax, pvMax, pm: pmMax, pmMax, cordura: corduraMax, corduraMax,
    fuerza: 10, defensa: 5, agilidad: 10, inteligencia: 10, carisma: 10,
    locura: false, experiencia: 0,
    ...parcial,
  };
}

/** Grupo de prueba con las estadísticas clásicas de cada personaje. */
export function grupoInicial(): Combatiente[] {
  return [
    combatiente({ id: 'fluxor', nombre: 'Fluxor', pvMax: 86, pmMax: 18, corduraMax: 40, fuerza: 14, defensa: 8, agilidad: 12, inteligencia: 11, carisma: 12 }),
    combatiente({ id: 'pristel', nombre: 'Pristel', pvMax: 64, pmMax: 30, corduraMax: 60, fuerza: 8, defensa: 6, agilidad: 11, inteligencia: 15, carisma: 14 }),
    combatiente({ id: 'crawly', nombre: 'Crawly', pvMax: 58, pmMax: 36, corduraMax: 55, fuerza: 7, defensa: 5, agilidad: 9, inteligencia: 17, carisma: 8 }),
  ];
}

/** Anomalías menores de prueba junto al archivo municipal. */
export function enemigosPrueba(): Combatiente[] {
  return [
    combatiente({ id: 'archivero', nombre: 'Archivero ahogado', esAnomalia: true, pvMax: 70, pmMax: 10, corduraMax: 30, fuerza: 11, defensa: 5, agilidad: 8, inteligencia: 9, carisma: 3, experiencia: 30 }),
    combatiente({ id: 'sello-viviente', nombre: 'Sello viviente', esAnomalia: true, pvMax: 48, pmMax: 10, corduraMax: 30, fuerza: 9, defensa: 8, agilidad: 13, inteligencia: 12, carisma: 3, experiencia: 24 }),
  ];
}

export function crearCombate(
  grupo: Combatiente[] = grupoInicial(),
  enemigos: Combatiente[] = enemigosPrueba(),
  objetos: ObjetoInventario[] = OBJETOS_BASE.map((o) => ({ ...o })),
): EstadoMotor {
  return {
    grupo: grupo.map((c) => ({ ...c })),
    enemigos: enemigos.map((c) => ({ ...c })),
    objetos: objetos.map((o) => ({ ...o })),
    contencion: 0, rupturas: 0, ultimaClave: {}, ronda: 1,
    resultado: 'en-curso', experienciaGanada: 0,
  };
}

export const vivos = (lista: Combatiente[]): Combatiente[] => lista.filter((c) => c.pv > 0);

/** Orden de actuación de la ronda: agilidad descendente, solo vivos. */
export function ordenDeRonda(estado: EstadoMotor): string[] {
  return [...vivos(estado.grupo), ...vivos(estado.enemigos)]
    .sort((a, b) => b.agilidad - a.agilidad || a.id.localeCompare(b.id))
    .map((c) => c.id);
}

export function buscar(estado: EstadoMotor, id?: string): Combatiente | undefined {
  return [...estado.grupo, ...estado.enemigos].find((c) => c.id === id);
}

const clonar = (e: EstadoMotor): EstadoMotor => ({
  ...e,
  grupo: e.grupo.map((c) => ({ ...c })),
  enemigos: e.enemigos.map((c) => ({ ...c })),
  objetos: e.objetos.map((o) => ({ ...o })),
  ultimaClave: { ...e.ultimaClave },
});

function danoFisico(actor: Combatiente, objetivo: Combatiente, multiplicador: number, rng: () => number): number {
  const base = actor.fuerza * multiplicador - objetivo.defensa;
  return Math.max(1, Math.round(base + rng() * 4));
}
function danoMagico(actor: Combatiente, objetivo: Combatiente, multiplicador: number, rng: () => number): number {
  const base = actor.inteligencia * multiplicador - objetivo.defensa * 0.5;
  return Math.max(1, Math.round(base + rng() * 4));
}

function comprobarFin(estado: EstadoMotor, mensajes: string[]): void {
  if (estado.resultado !== 'en-curso') return;
  if (vivos(estado.enemigos).length === 0) {
    estado.resultado = 'eliminado';
    estado.experienciaGanada = estado.enemigos.reduce((s, e) => s + e.experiencia, 0);
    mensajes.push('Anomalías eliminadas. El Archivo pondrá una sanción en el expediente…');
  } else if (vivos(estado.grupo).length === 0) {
    estado.resultado = 'derrota';
    mensajes.push('El grupo cae. Despertáis en Brumalta: el día se repite y nadie recuerda la derrota.');
  }
}

/**
 * Ejecuta una orden y devuelve estado nuevo + mensajes para la caja de
 * combate. No muta el estado anterior. `rng` inyectable para tests.
 */
export function ejecutarOrden(
  estadoPrevio: EstadoMotor,
  orden: Orden,
  rng: () => number = Math.random,
): { estado: EstadoMotor; mensajes: string[] } {
  const estado = clonar(estadoPrevio);
  const mensajes: string[] = [];
  if (estado.resultado !== 'en-curso') return { estado, mensajes };
  const actor = buscar(estado, orden.actorId);
  if (!actor || actor.pv <= 0) return { estado, mensajes };

  // Locura: a veces el personaje pierde el turno oyendo voces.
  if (actor.locura && rng() < 0.4) {
    mensajes.push(`${actor.nombre} se queda mirando algo que no está. ¡La locura le roba el turno!`);
    if (!actor.esAnomalia) estado.ultimaClave[actor.id] = orden.clave;
    return { estado, mensajes };
  }

  // El objetivo pudo caer antes en la misma ronda: contra un caído se
  // golpea a otro del mismo bando; a un aliado caído no se le gasta nada.
  let objetivo = buscar(estado, orden.objetivoId);
  if (objetivo && objetivo.pv <= 0) {
    if (objetivo.esAnomalia !== actor.esAnomalia) {
      objetivo = vivos(objetivo.esAnomalia ? estado.enemigos : estado.grupo)[0];
    } else {
      mensajes.push(`${objetivo.nombre} ya ha caído: ${actor.nombre} se guarda la ayuda.`);
      return { estado, mensajes };
    }
  }

  // Capa Protocolo «Nunca repitas» (solo grupo, huir/contener exentos).
  if (!actor.esAnomalia && orden.tipo !== 'huir' && orden.tipo !== 'contener') {
    if (estado.ultimaClave[actor.id] === orden.clave) {
      estado.rupturas += 1;
      if (estado.rupturas === 1) {
        mensajes.push(`¡${actor.nombre} repite! La anomalía lo cuenta… Primera ruptura: solo avisa. «Nunca repitas.»`);
      } else {
        for (const e of vivos(estado.enemigos)) e.fuerza += 2;
        actor.cordura = Math.max(0, actor.cordura - 10);
        if (actor.cordura === 0) actor.locura = true;
        mensajes.push(`¡${actor.nombre} repite otra vez! Las anomalías se enfurecen (+2 fuerza) y su cordura tiembla.`);
      }
    } else {
      const carga = orden.clave === 'inspeccionar' || orden.clave === 'sello' ? 30 : 20;
      estado.contencion = Math.min(100, estado.contencion + carga);
      mensajes.push(`Protocolo cumplido. Contención: ${estado.contencion}%.`);
    }
    estado.ultimaClave[actor.id] = orden.clave;
  }

  const golpear = (dano: number) => {
    if (!objetivo || objetivo.pv <= 0) return;
    objetivo.pv = Math.max(0, objetivo.pv - dano);
    mensajes.push(`${objetivo.nombre} recibe ${dano} de daño.`);
    if (objetivo.pv === 0) mensajes.push(`${objetivo.nombre} queda fuera de combate.`);
  };
  const curarPv = (cantidad: number) => {
    if (!objetivo || objetivo.pv <= 0) return;
    const real = Math.min(cantidad, objetivo.pvMax - objetivo.pv);
    objetivo.pv += real;
    mensajes.push(`${objetivo.nombre} recupera ${real} PV.`);
  };
  const curarCordura = (cantidad: number) => {
    if (!objetivo || objetivo.pv <= 0) return;
    const real = Math.min(cantidad, objetivo.corduraMax - objetivo.cordura);
    objetivo.cordura += real;
    if (objetivo.cordura > 0) objetivo.locura = false;
    mensajes.push(`${objetivo.nombre} recupera ${real} de cordura${real > 0 ? ' y se despeja' : ''}.`);
  };

  switch (orden.tipo) {
    case 'atacar':
      mensajes.push(`${actor.nombre} ataca a ${objetivo?.nombre ?? '…'}.`);
      if (objetivo) golpear(danoFisico(actor, objetivo, 1.6, rng));
      break;
    case 'habilidad':
    case 'magia': {
      const def = (ACCIONES_POR_PERSONAJE[actor.id] ?? []).find((a) => a.clave === orden.clave)
        ?? (actor.esAnomalia ? { clave: orden.clave, nombre: orden.clave, costePm: 0 } as DefinicionAccion : undefined);
      if (!def) { mensajes.push(`${actor.nombre} duda. Nada ocurre.`); break; }
      if (actor.pm < def.costePm) { mensajes.push(`${actor.nombre} no tiene PM para ${def.nombre}.`); break; }
      actor.pm -= def.costePm;
      mensajes.push(`${actor.nombre} usa ${def.nombre}${objetivo ? ` sobre ${objetivo.nombre}` : ''}.`);
      switch (orden.clave) {
        case 'golpe-certero': if (objetivo) golpear(danoFisico(actor, objetivo, 2.2, rng)); break;
        case 'inspeccionar':
          if (objetivo) mensajes.push(`Expediente: ${objetivo.nombre}, PV ${objetivo.pv}/${objetivo.pvMax}, defensa ${objetivo.defensa}, agilidad ${objetivo.agilidad}. Protocolo: «Nunca repitas».`);
          break;
        case 'sello': if (objetivo) golpear(danoMagico(actor, objetivo, 1.3, rng)); break;
        case 'primeros-auxilios': curarPv(22 + Math.round(actor.inteligencia * 0.5)); break;
        case 'curar': curarPv(45 + Math.round(actor.inteligencia * 0.8)); break;
        case 'terapia': curarCordura(25); break;
        case 'calma': curarCordura(45); break;
        case 'alquimia': if (objetivo) golpear(danoMagico(actor, objetivo, 1.2, rng)); break;
        case 'umbra': if (objetivo) golpear(danoMagico(actor, objetivo, 2.0, rng)); break;
        case 'pudrir':
          if (objetivo) { golpear(danoMagico(actor, objetivo, 1.1, rng)); objetivo.defensa = Math.max(0, objetivo.defensa - 3); mensajes.push(`La defensa de ${objetivo.nombre} se pudre (-3).`); }
          break;
        // Acciones enemigas
        case 'susurro':
          if (objetivo) {
            const perdida = 14 + Math.round(rng() * 6);
            objetivo.cordura = Math.max(0, objetivo.cordura - perdida);
            mensajes.push(`${objetivo.nombre} oye su nombre en un expediente que no existe. Pierde ${perdida} de cordura.`);
            if (objetivo.cordura === 0 && !objetivo.locura) { objetivo.locura = true; mensajes.push(`¡${objetivo.nombre} cae en locura!`); }
          }
          break;
        case 'golpe-humedo': if (objetivo) golpear(danoFisico(actor, objetivo, 1.5, rng)); break;
        case 'estampado': if (objetivo) golpear(danoMagico(actor, objetivo, 1.4, rng)); break;
        default: break;
      }
      break;
    }
    case 'objeto': {
      const objeto = estado.objetos.find((o) => o.id === orden.clave);
      if (!objeto || objeto.cantidad <= 0) { mensajes.push(`No quedan ${objeto?.nombre ?? 'objetos'}.`); break; }
      objeto.cantidad -= 1;
      mensajes.push(`${actor.nombre} usa ${objeto.nombre} sobre ${objetivo?.nombre ?? '…'}.`);
      if (orden.clave === 'pocion') curarPv(40);
      if (orden.clave === 'tonico-cordura') curarCordura(35);
      break;
    }
    case 'huir': {
      const agilidadEnemiga = Math.max(...vivos(estado.enemigos).map((e) => e.agilidad), 0);
      const probabilidad = Math.min(0.9, Math.max(0.25, 0.55 + (actor.agilidad - agilidadEnemiga) * 0.04));
      if (rng() < probabilidad) {
        estado.resultado = 'huida';
        mensajes.push('El grupo se retira entre la niebla. La anomalía sigue archivada… de momento.');
      } else {
        mensajes.push(`${actor.nombre} intenta huir, pero el expediente ya estaba firmado. ¡No hay salida este turno!`);
      }
      break;
    }
    case 'contener': {
      if (estado.contencion >= 100) {
        estado.resultado = 'contenido';
        estado.experienciaGanada = estado.enemigos.reduce((s, e) => s + e.experiencia, 0);
        mensajes.push('Contención total: sello, firma y procedimiento cumplido. El Archivo aprueba.');
      } else {
        mensajes.push(`Contención al ${estado.contencion}%: aún no se puede sellar.`);
      }
      break;
    }
  }

  comprobarFin(estado, mensajes);
  return { estado, mensajes };
}

/** IA enemiga sencilla: golpe físico o susurro de cordura. */
export function ordenEnemiga(estado: EstadoMotor, enemigoId: string, rng: () => number = Math.random): Orden {
  const objetivos = vivos(estado.grupo);
  const objetivo = objetivos[Math.floor(rng() * objetivos.length)] ?? objetivos[0];
  const r = rng();
  if (enemigoId === 'archivero' && r < 0.35) {
    return { actorId: enemigoId, tipo: 'habilidad', clave: 'susurro', objetivoId: objetivo?.id };
  }
  if (enemigoId === 'sello-viviente' && r < 0.4) {
    return { actorId: enemigoId, tipo: 'habilidad', clave: 'estampado', objetivoId: objetivo?.id };
  }
  return { actorId: enemigoId, tipo: 'atacar', clave: 'atacar', objetivoId: objetivo?.id };
}
