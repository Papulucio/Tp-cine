import { armarMapa, bloqueDe, cantidadDeButacas, FILAS, generarButacas, tipoDeFila } from './seat-map';

describe('mapa exacto de sala', () => {
  it('tiene 20 filas de la A a la T y 532 butacas', () => {
    expect(FILAS).toHaveLength(20);
    expect(FILAS[0]).toBe('A');
    expect(FILAS[19]).toBe('T');
    const butacas = generarButacas('f1');
    expect(butacas).toHaveLength(532);
  });

  it('reduce las filas J y K y marca R, S y T como VIP', () => {
    expect(cantidadDeButacas('J')).toBe(14);
    expect(cantidadDeButacas('K')).toBe(14);
    expect(cantidadDeButacas('A')).toBe(28);
    expect(tipoDeFila('J')).toBe('discapacidad');
    expect(tipoDeFila('R')).toBe('vip');
    expect(tipoDeFila('A')).toBe('estandar');
  });

  it('separa los tres bloques con pasillos', () => {
    expect(bloqueDe('A', 4)).toBe(0);
    expect(bloqueDe('A', 5)).toBe(1);
    expect(bloqueDe('A', 25)).toBe(2);
    expect(bloqueDe('J', 2)).toBe(0);
    expect(bloqueDe('J', 13)).toBe(2);
  });

  it('marca como seleccionadas solo las butacas elegidas', () => {
    const mapa = armarMapa(generarButacas('f1'), new Set(['A-5']));
    expect(mapa.get('A')?.find((b) => b.numero === 5)?.estado).toBe('seleccionada');
    expect(mapa.get('A')?.find((b) => b.numero === 6)?.estado).toBe('disponible');
  });
});
