import { Butaca, EstadoButaca, ReservaButaca, TipoButaca } from '../models';

export const FILAS = Array.from({ length: 20 }, (_, i) => String.fromCharCode(65 + i));

export function tipoDeFila(fila: string): TipoButaca {
  if (fila === 'J' || fila === 'K') return 'discapacidad';
  if (fila === 'R' || fila === 'S' || fila === 'T') return 'vip';
  return 'estandar';
}

export function cantidadDeButacas(fila: string): number {
  return fila === 'J' || fila === 'K' ? 14 : 28;
}

export function bloqueDe(fila: string, numero: number): number {
  if (fila === 'J' || fila === 'K') return numero <= 2 ? 0 : numero <= 12 ? 1 : 2;
  return numero <= 4 ? 0 : numero <= 24 ? 1 : 2;
}

export function claveButaca(fila: string, numero: number): string {
  return `${fila}-${numero}`;
}

export function generarButacas(funcionId: string): ReservaButaca[] {
  const resultado: ReservaButaca[] = [];
  for (const fila of FILAS) {
    for (let numero = 1; numero <= cantidadDeButacas(fila); numero++) {
      resultado.push({
        funcion_id: funcionId,
        fila,
        numero,
        tipo_butaca: tipoDeFila(fila),
        estado: 'disponible',
      });
    }
  }
  return resultado;
}

export function armarMapa(
  reservas: ReservaButaca[],
  seleccionadas: ReadonlySet<string> = new Set<string>(),
): Map<string, Butaca[]> {
  const mapa = new Map<string, Butaca[]>();
  for (const fila of FILAS) mapa.set(fila, []);
  for (const reserva of reservas) {
    const estado: EstadoButaca = seleccionadas.has(claveButaca(reserva.fila, reserva.numero))
      ? 'seleccionada'
      : reserva.estado;
    mapa.get(reserva.fila)?.push({
      ...reserva,
      estado,
      clave: claveButaca(reserva.fila, reserva.numero),
      bloque: bloqueDe(reserva.fila, reserva.numero),
    });
  }
  for (const butacas of mapa.values()) butacas.sort((a, b) => a.numero - b.numero);
  return mapa;
}

export function sesionVigente(butaca: ReservaButaca, ahora = Date.now()): boolean {
  if (butaca.estado !== 'seleccionada' || !butaca.bloqueada_hasta) return false;
  return new Date(butaca.bloqueada_hasta).getTime() > ahora;
}
