import { Compra } from '../models';

export function urlValidacionQR(codigo: string, base = ''): string {
  const raiz = base.replace(/\/$/, '');
  return `${raiz}/validar-qr?codigo=${encodeURIComponent(codigo)}`;
}

export function puedeValidar(compra: Compra | undefined | null, tipo: 'cine' | 'candy'): boolean {
  if (!compra) return false;
  if (compra.estado !== 'completada') return false;
  return tipo === 'candy' ? !compra.qr_candy_usado : !compra.qr_cine_usado;
}

export function mensajeValidacion(compra: Compra | undefined | null, tipo: 'cine' | 'candy'): string {
  if (!compra) return 'Codigo QR no encontrado';
  if (compra.estado !== 'completada') return 'La compra fue cancelada';
  if (tipo === 'candy' && compra.qr_candy_usado) return 'El candy bar ya fue retirado';
  if (tipo === 'cine' && compra.qr_cine_usado) return 'La entrada ya fue escaneada';
  return tipo === 'candy' ? 'Candy bar entregado' : 'Ingreso permitido';
}
