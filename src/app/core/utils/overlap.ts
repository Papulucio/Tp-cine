import { Funcion, Pelicula, Sala } from '../models';

export function finFuncion(inicio: string | Date, duracionMinutos: number): Date {
  return new Date(new Date(inicio).getTime() + duracionMinutos * 60_000);
}

export function hayConflicto(
  inicioExistente: string | Date,
  finExistente: string | Date,
  inicioNuevo: string | Date,
  finNuevo: string | Date,
  minutosLimpieza = 30,
): boolean {
  const buffer = minutosLimpieza * 60_000;
  const ie = new Date(inicioExistente).getTime();
  const fe = new Date(finExistente).getTime();
  const inicioN = new Date(inicioNuevo).getTime();
  const finN = new Date(finNuevo).getTime();
  return inicioN < fe + buffer && finN + buffer > ie;
}

export function asignarSala(
  salas: Sala[],
  funciones: Funcion[],
  peliculas: Pelicula[],
  peliculaId: string,
  inicio: string | Date,
  duracionMinutos: number,
  salaPreferida?: number,
  minutosLimpieza = 30,
): number | null {
  const fin = finFuncion(inicio, duracionMinutos);
  const ordenadas = [...salas].sort((a, b) => {
    if (salaPreferida !== undefined) {
      if (a.id === salaPreferida) return -1;
      if (b.id === salaPreferida) return 1;
    }
    return a.id - b.id;
  });

  for (const sala of ordenadas) {
    const ocupada = funciones.some((funcion) => {
      if (funcion.sala_id !== sala.id || funcion.estado === 'cancelada') return false;
      const pelicula = peliculas.find((p) => p.id === funcion.pelicula_id);
      const duracion = pelicula?.duracion_minutos ?? 120;
      const finExistente = finFuncion(funcion.fecha_hora_inicio, duracion);
      return hayConflicto(
        funcion.fecha_hora_inicio,
        finExistente,
        inicio,
        fin,
        minutosLimpieza,
      );
    });
    if (!ocupada) return sala.id;
  }
  return null;
}

export function esHorarioValido(inicio: string | Date, ahora = new Date()): boolean {
  return new Date(inicio).getTime() > ahora.getTime();
}
