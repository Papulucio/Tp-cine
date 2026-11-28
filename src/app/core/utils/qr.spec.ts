import { mensajeValidacion, puedeValidar, urlValidacionQR } from './qr';
import { Compra } from '../models';

function compra(cambios: Partial<Compra> = {}): Compra {
  return {
    id: 'c1', usuario_id: null, funcion_id: 'f1', codigo_qr: 'abc-123',
    qr_cine_usado: false, qr_candy_usado: false, subtotal: 100, descuento_aplicado: 0,
    credito_usado: 0, total_pagado: 100, metodo_pago: 'Tarjeta', puntos_ganados: 100,
    estado: 'completada', created_at: '2026-01-01',
    ...cambios,
  };
}

describe('QR de uso único', () => {
  it('construye la URL profunda con el código', () => {
    expect(urlValidacionQR('abc-123', 'https://cine.vercel.app/')).toBe('https://cine.vercel.app/validar-qr?codigo=abc-123');
  });

  it('permite validar cada flag una sola vez', () => {
    const c = compra();
    expect(puedeValidar(c, 'cine')).toBe(true);
    expect(puedeValidar(c, 'candy')).toBe(true);
    c.qr_cine_usado = true;
    expect(puedeValidar(c, 'cine')).toBe(false);
    expect(puedeValidar(c, 'candy')).toBe(true);
    expect(mensajeValidacion(c, 'cine')).toBe('La entrada ya fue escaneada');
  });

  it('rechaza compras canceladas y códigos inexistentes', () => {
    expect(puedeValidar(compra({ estado: 'cancelada_cine' }), 'cine')).toBe(false);
    expect(mensajeValidacion(undefined, 'cine')).toBe('Codigo QR no encontrado');
  });
});
