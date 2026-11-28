import { calcularDesglose, edadEn, puedeComprarPorEdad } from './pricing';
import { ItemCandy, Pelicula } from '../models';

const base: Pelicula = {
  id: 'p1', titulo: 'P', sinopsis: '', duracion_minutos: 100, imagen_url: '',
  clasificacion_edad: 'ATP', es_estreno_proximo: false, fecha_estreno: '2026-01-01',
  tiene_preventa: false, precio_preventa: null, precio_regular: 100, activa: true,
};

describe('desglose de pago', () => {
  it('suma entradas, recargo VIP y candy', () => {
    const items: ItemCandy[] = [{ nombre: 'Pochoclos', cantidad: 2, precio_unitario: 20, subtotal: 40 }];
    const d = calcularDesglose({
      pelicula: base, cantidadButacas: 2, cantidadVip: 1, recargoVip: 15, items,
      porcentajeDescuento: 0, credito: 0, esAnonimo: false,
    });
    expect(d.subtotalEntradas).toBe(200);
    expect(d.recargoVip).toBe(15);
    expect(d.subtotalCandy).toBe(40);
    expect(d.total).toBe(255);
    expect(d.puntosGanados).toBe(255);
  });

  it('aplica descuento y crédito sin bajar de cero', () => {
    const d = calcularDesglose({
      pelicula: base, cantidadButacas: 1, cantidadVip: 0, recargoVip: 15, items: [],
      porcentajeDescuento: 20, credito: 500, esAnonimo: true,
    });
    expect(d.descuento).toBe(20);
    expect(d.credito).toBe(80);
    expect(d.total).toBe(0);
    expect(d.advertenciaEdad).toBe(false);
  });

  it('usa precio de preventa y marca advertencia de edad para comprador anónimo', () => {
    const preventa: Pelicula = { ...base, tiene_preventa: true, precio_preventa: 70, clasificacion_edad: '+18' };
    const d = calcularDesglose({
      pelicula: preventa, cantidadButacas: 1, cantidadVip: 0, recargoVip: 15, items: [],
      porcentajeDescuento: 0, credito: 0, esAnonimo: true,
    });
    expect(d.subtotalEntradas).toBe(70);
    expect(d.advertenciaEdad).toBe(true);
  });
});

describe('restricción de edad', () => {
  it('calcula la edad cumplida y bloquea +18 y +13', () => {
    expect(edadEn('2010-06-01', '2026-06-02')).toBe(16);
    expect(puedeComprarPorEdad('2010-06-01', '+18')).toBe(false);
    expect(puedeComprarPorEdad('2010-06-01', '+13')).toBe(true);
    expect(puedeComprarPorEdad('2020-01-01', 'ATP')).toBe(true);
  });
});
