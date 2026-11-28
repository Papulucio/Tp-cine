import { hayConflicto, asignarSala, finFuncion } from './overlap';
import { Funcion, Pelicula, Sala } from '../models';

const inicio = '2026-12-01T14:00:00Z';

function pelicula(id: string, duracion: number): Pelicula {
  return {
    id, titulo: id, sinopsis: '', duracion_minutos: duracion, imagen_url: '',
    clasificacion_edad: 'ATP', es_estreno_proximo: false, fecha_estreno: '2026-01-01',
    tiene_preventa: false, precio_preventa: null, precio_regular: 100, activa: true,
  };
}

describe('regla de superposición con 30 minutos de limpieza', () => {
  it('detecta conflicto cuando el inicio llega antes del fin + buffer', () => {
    expect(hayConflicto('2026-12-01T12:00:00Z', '2026-12-01T14:00:00Z', '2026-12-01T14:20:00Z', '2026-12-01T16:00:00Z')).toBe(true);
  });

  it('permite una función tras los 30 minutos', () => {
    expect(hayConflicto('2026-12-01T12:00:00Z', '2026-12-01T14:00:00Z', '2026-12-01T14:30:00Z', '2026-12-01T16:00:00Z')).toBe(false);
  });

  it('calcula el fin sumando la duración', () => {
    expect(finFuncion(inicio, 118).toISOString()).toBe('2026-12-01T15:58:00.000Z');
  });

  it('asigna la primera sala libre y bloquea si todas están ocupadas', () => {
    const salas: Sala[] = [{ id: 1, nombre: 'Sala 1', capacidad_total: 532 }, { id: 2, nombre: 'Sala 2', capacidad_total: 532 }];
    const peliculas = [pelicula('p1', 120), pelicula('p2', 120)];
    const funciones: Funcion[] = [
      { id: 'f1', pelicula_id: 'p1', sala_id: 1, fecha_hora_inicio: '2026-12-01T12:00:00Z', fecha_hora_fin: '2026-12-01T14:00:00Z', formato: '2D', idioma: 'Castellano', estado: 'programada' },
      { id: 'f2', pelicula_id: 'p2', sala_id: 2, fecha_hora_inicio: '2026-12-01T13:00:00Z', fecha_hora_fin: '2026-12-01T15:00:00Z', formato: '2D', idioma: 'Castellano', estado: 'programada' },
    ];
    expect(asignarSala(salas, funciones, peliculas, 'p1', '2026-12-01T14:20:00Z', 90)).toBeNull();
    expect(asignarSala(salas, funciones, peliculas, 'p1', '2026-12-01T15:30:00Z', 90)).toBe(1);
  });
});
