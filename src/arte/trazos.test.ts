import { describe, expect, it } from 'vitest';
import { tiempoRutina } from '../combate/interfaz';
import { ACCIONES } from '../datos/acciones';
import { OBJETOS } from '../datos/objetos';
import { DURA_TRAZO, gestoDe } from './trazos';

describe('lo que se ve al actuar', () => {
  it('toda acción y todo objeto tienen gesto', () => {
    for (const { tipo, clave } of Object.values(ACCIONES)) expect(gestoDe({ tipo, clave }), clave).not.toBeNull();
    for (const { id } of OBJETOS) expect(gestoDe({ tipo: 'objeto', clave: id })?.trazo, id).toBe('ayuda');
    expect(gestoDe({ tipo: 'huir', clave: 'huir' })).toBeNull();
  });

  it('golpe, magia y Contención no se parecen', () => {
    const trazo = (tipo: Parameters<typeof gestoDe>[0]['tipo'], clave: string) => gestoDe({ tipo, clave })?.trazo;
    expect([trazo('atacar', 'atacar'), trazo('magia', 'umbra'), trazo('contener', 'contener')])
      .toEqual(['golpe', 'magia', 'contencion']);
    // El color dice de qué es la magia.
    expect(gestoDe({ tipo: 'magia', clave: 'umbra' })!.color).not.toBe(gestoDe({ tipo: 'magia', clave: 'sello' })!.color);
  });

  it('acaba antes que el mensaje más corto', () => {
    expect(DURA_TRAZO).toBeLessThan(tiempoRutina(''));
  });
});
