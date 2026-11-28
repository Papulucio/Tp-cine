import { Desglose, ItemCandy, Pelicula } from '../models';

export interface ParametrosDesglose {
  pelicula: Pelicula;
  cantidadButacas: number;
  cantidadVip: number;
  recargoVip: number;
  items: ItemCandy[];
  porcentajeDescuento: number;
  credito: number;
  esAnonimo: boolean;
}

export function calcularDesglose(p: ParametrosDesglose): Desglose {
  const precio = p.pelicula.tiene_preventa && p.pelicula.precio_preventa !== null
    ? p.pelicula.precio_preventa
    : p.pelicula.precio_regular;
  const subtotalEntradas = round(precio * p.cantidadButacas);
  const recargoVip = round(p.recargoVip * p.cantidadVip);
  const subtotalCandy = round(p.items.reduce((acc, item) => acc + item.subtotal, 0));
  const base = subtotalEntradas + recargoVip + subtotalCandy;
  const descuento = round((base * p.porcentajeDescuento) / 100);
  const credito = round(Math.min(p.credito, Math.max(0, base - descuento)));
  const total = round(Math.max(0, base - descuento - credito));

  return {
    subtotalEntradas,
    recargoVip,
    subtotalCandy,
    descuento,
    credito,
    total,
    puntosGanados: Math.floor(total),
    advertenciaEdad: p.pelicula.clasificacion_edad !== 'ATP' && p.esAnonimo,
    advertenciaVip: p.cantidadVip > 0,
  };
}

export function round(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function edadEn(fechaNacimiento: string, fechaReferencia: string | Date = new Date()): number {
  const nacimiento = new Date(fechaNacimiento);
  const referencia = new Date(fechaReferencia);
  let edad = referencia.getFullYear() - nacimiento.getFullYear();
  const mes = referencia.getMonth() - nacimiento.getMonth();
  if (mes < 0 || (mes === 0 && referencia.getDate() < nacimiento.getDate())) edad--;
  return edad;
}

export function puedeComprarPorEdad(fechaNacimiento: string, clasificacion: Pelicula['clasificacion_edad']): boolean {
  if (clasificacion === 'ATP') return true;
  const requerida = clasificacion === '+18' ? 18 : 13;
  return edadEn(fechaNacimiento) >= requerida;
}
