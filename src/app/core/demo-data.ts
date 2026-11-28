import { generarButacas } from './utils/seat-map';
import {
  Combo, Compra, Cupon, Funcion, Genero, ListaEspera, LogActividad, Notificacion,
  Pelicula, Perfil, Permisos, ProductoCandy, Propuesta, ReservaButaca, Resena, Sala,
} from './models';

export const PERMISOS_ADMIN: Permisos = {
  reportes: true, peliculas: true, funciones: true, candy: true, roles: true,
  validar_qr: true, compras: true, resenas: true, propuestas: true, perfil: true,
};
export const PERMISOS_EMPLEADO: Permisos = {
  reportes: false, peliculas: false, funciones: false, candy: false, roles: false,
  validar_qr: true, compras: false, resenas: false, propuestas: false, perfil: true,
};
export const PERMISOS_CLIENTE: Permisos = {
  reportes: false, peliculas: false, funciones: false, candy: false, roles: false,
  validar_qr: false, compras: true, resenas: true, propuestas: true, perfil: true,
};
export const PERMISOS_REPORTES: Permisos = {
  reportes: true, peliculas: false, funciones: false, candy: false, roles: false,
  validar_qr: false, compras: false, resenas: false, propuestas: false, perfil: true,
};

function poster(titulo: string, a: string, b: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="600" fill="url(#g)"/><circle cx="330" cy="110" r="70" fill="#ffffff" opacity="0.12"/><circle cx="70" cy="500" r="110" fill="#000000" opacity="0.12"/><text x="30" y="470" fill="#ffffff" font-family="Arial" font-size="38" font-weight="bold">${titulo}</text><text x="30" y="510" fill="#ffffff" opacity="0.75" font-family="Arial" font-size="18">CINE - ESTRENO</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function fecha(dias: number, hora: string): string {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  const [h, m] = hora.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

function fin(inicio: string, minutos: number): string {
  return new Date(new Date(inicio).getTime() + minutos * 60_000).toISOString();
}

export const DEMO_GENEROS: Genero[] = [
  { id: 1, nombre: 'Accion' }, { id: 2, nombre: 'Aventura' }, { id: 3, nombre: 'Ciencia ficcion' },
  { id: 4, nombre: 'Drama' }, { id: 5, nombre: 'Comedia' }, { id: 6, nombre: 'Terror' },
  { id: 7, nombre: 'Animacion' }, { id: 8, nombre: 'Romance' },
];

export const DEMO_PELICULAS: Pelicula[] = [
  {
    id: 'c1111111-1111-4111-8111-111111111111', titulo: 'Neon Horizon',
    sinopsis: 'Un piloto de drones descubre que la ciudad que protege es una simulacion. Debera elegir entre la verdad y la supervivencia.',
    duracion_minutos: 118, imagen_url: poster('Neon Horizon', '#7b2ff7', '#f107a3'),
    clasificacion_edad: 'ATP', es_estreno_proximo: false, fecha_estreno: fecha(-10, '00:00'),
    tiene_preventa: false, precio_preventa: null, precio_regular: 6500, activa: true,
    generos: [1, 3], vendidas: 842, promedio: 4.5,
  },
  {
    id: 'c2222222-2222-4222-8222-222222222222', titulo: 'La Ultima Estacion',
    sinopsis: 'Tres desconocidos comparten un tren nocturno que nunca llega a destino. Cada uno guarda una parte de la misma historia.',
    duracion_minutos: 105, imagen_url: poster('La Ultima Estacion', '#0f2027', '#2c5364'),
    clasificacion_edad: '+13', es_estreno_proximo: false, fecha_estreno: fecha(-5, '00:00'),
    tiene_preventa: false, precio_preventa: null, precio_regular: 5800, activa: true,
    generos: [4, 8], vendidas: 715, promedio: 4.2,
  },
  {
    id: 'c3333333-3333-4333-8333-333333333333', titulo: 'Reino de Ceniza',
    sinopsis: 'Una guerrera exiliada regresa al reino que la expulso para impedir que un antiguo fuego vuelva a consumirlo todo.',
    duracion_minutos: 130, imagen_url: poster('Reino de Ceniza', '#b21f1f', '#fdbb2d'),
    clasificacion_edad: '+13', es_estreno_proximo: false, fecha_estreno: fecha(-20, '00:00'),
    tiene_preventa: false, precio_preventa: null, precio_regular: 7200, activa: true,
    generos: [1, 2], vendidas: 698, promedio: 4.7,
  },
  {
    id: 'c4444444-4444-4444-8444-444444444444', titulo: 'Micro Mundo',
    sinopsis: 'Una familia de insectos descubre que su jardin sera demolido y emprende un viaje epico hacia un nuevo hogar.',
    duracion_minutos: 96, imagen_url: poster('Micro Mundo', '#11998e', '#38ef7d'),
    clasificacion_edad: 'ATP', es_estreno_proximo: false, fecha_estreno: fecha(-30, '00:00'),
    tiene_preventa: false, precio_preventa: null, precio_regular: 5200, activa: true,
    generos: [7, 5], vendidas: 634, promedio: 4.4,
  },
  {
    id: 'c5555555-5555-4555-8555-555555555555', titulo: 'El Visitante',
    sinopsis: 'Una casa aislada recibe la visita de alguien que conoce cada secreto de sus habitantes.',
    duracion_minutos: 102, imagen_url: poster('El Visitante', '#2b1b3d', '#8e2de2'),
    clasificacion_edad: '+18', es_estreno_proximo: false, fecha_estreno: fecha(-2, '00:00'),
    tiene_preventa: false, precio_preventa: null, precio_regular: 6000, activa: true,
    generos: [6, 4], vendidas: 520, promedio: 3.9,
  },
  {
    id: 'c6666666-6666-4666-8666-666666666666', titulo: 'Galaxia Perdida',
    sinopsis: 'Una expedicion hacia el borde de la galaxia encuentra una senal que podria cambiar todo lo que sabemos del universo.',
    duracion_minutos: 124, imagen_url: poster('Galaxia Perdida', '#000428', '#004e92'),
    clasificacion_edad: 'ATP', es_estreno_proximo: true, fecha_estreno: fecha(12, '00:00'),
    tiene_preventa: true, precio_preventa: 5500, precio_regular: 7500, activa: true,
    generos: [3, 2], vendidas: 0, promedio: 0,
  },
  {
    id: 'c7777777-7777-4777-8777-777777777777', titulo: 'El Ultimo Verano',
    sinopsis: 'Dos amigas se reencuentran despues de veinte anos en el pueblo donde crecieron.',
    duracion_minutos: 110, imagen_url: poster('El Ultimo Verano', '#ff7e5f', '#feb47b'),
    clasificacion_edad: '+13', es_estreno_proximo: true, fecha_estreno: fecha(25, '00:00'),
    tiene_preventa: true, precio_preventa: 4900, precio_regular: 6800, activa: true,
    generos: [4, 8], vendidas: 0, promedio: 0,
  },
];

export const DEMO_SALAS: Sala[] = [
  { id: 1, nombre: 'Sala 1', capacidad_total: 532 },
  { id: 2, nombre: 'Sala 2', capacidad_total: 532 },
  { id: 3, nombre: 'Sala 3', capacidad_total: 532 },
];

const inicio1 = fecha(1, '14:00');
const inicio2 = fecha(1, '16:30');
const inicio3 = fecha(1, '19:00');
const inicio4 = fecha(1, '18:00');
const inicio5 = fecha(1, '20:00');
const inicio6 = fecha(2, '15:00');
const inicio7 = fecha(2, '18:00');
const inicio8 = fecha(3, '20:00');

export const DEMO_FUNCIONES: Funcion[] = [
  { id: 'b1111111-1111-4111-8111-111111111111', pelicula_id: DEMO_PELICULAS[0].id, sala_id: 1, fecha_hora_inicio: inicio1, fecha_hora_fin: fin(inicio1, 118), formato: '2D', idioma: 'Castellano', estado: 'programada' },
  { id: 'b2222222-2222-4222-8222-222222222222', pelicula_id: DEMO_PELICULAS[1].id, sala_id: 2, fecha_hora_inicio: inicio2, fecha_hora_fin: fin(inicio2, 105), formato: '3D', idioma: 'Subtitulada', estado: 'programada' },
  { id: 'b3333333-3333-4333-8333-333333333333', pelicula_id: DEMO_PELICULAS[2].id, sala_id: 3, fecha_hora_inicio: inicio3, fecha_hora_fin: fin(inicio3, 130), formato: '2D', idioma: 'Castellano', estado: 'programada' },
  { id: 'b4444444-4444-4444-8444-444444444444', pelicula_id: DEMO_PELICULAS[0].id, sala_id: 1, fecha_hora_inicio: inicio4, fecha_hora_fin: fin(inicio4, 118), formato: '4D', idioma: 'Castellano', estado: 'programada' },
  { id: 'b5555555-5555-4555-8555-555555555555', pelicula_id: DEMO_PELICULAS[4].id, sala_id: 2, fecha_hora_inicio: inicio5, fecha_hora_fin: fin(inicio5, 102), formato: '2D', idioma: 'Subtitulada', estado: 'programada' },
  { id: 'b6666666-6666-4666-8666-666666666666', pelicula_id: DEMO_PELICULAS[3].id, sala_id: 1, fecha_hora_inicio: inicio6, fecha_hora_fin: fin(inicio6, 96), formato: '2D', idioma: 'Castellano', estado: 'programada' },
  { id: 'b7777777-7777-4777-8777-777777777777', pelicula_id: DEMO_PELICULAS[2].id, sala_id: 3, fecha_hora_inicio: inicio7, fecha_hora_fin: fin(inicio7, 130), formato: '5D', idioma: 'Castellano', estado: 'programada' },
  { id: 'b8888888-8888-4888-8888-888888888888', pelicula_id: DEMO_PELICULAS[1].id, sala_id: 1, fecha_hora_inicio: inicio8, fecha_hora_fin: fin(inicio8, 105), formato: '2D', idioma: 'Subtitulada', estado: 'programada' },
];

export const DEMO_RESERVAS: ReservaButaca[] = DEMO_FUNCIONES.flatMap((f) => generarButacas(f.id));
for (const r of DEMO_RESERVAS) {
  if (r.funcion_id === DEMO_FUNCIONES[0].id && ['F', 'G', 'R'].includes(r.fila) && [5, 6, 7, 12].includes(r.numero)) {
    r.estado = 'ocupada';
    r.compra_id = '99999999-9999-4999-8999-999999999999';
    r.usuario_id = '33333333-3333-4333-8333-333333333333';
  }
}

export const DEMO_PERFILES: Perfil[] = [
  { id: '11111111-1111-4111-8111-111111111111', email: 'admin@cine.com', nombre: 'Ana', apellido: 'Administradora', fecha_nacimiento: '1980-05-12', tipo_sangre: 'O+', color_ojos: 'Marron', dias_vacaciones: 25, puntos_acumulados: 0, credito_disponible: 0, cupon_bienvenida_usado: true },
  { id: '22222222-2222-4222-8222-222222222222', email: 'empleado@cine.com', nombre: 'Ezequiel', apellido: 'Boleteria', fecha_nacimiento: '1994-09-03', tipo_sangre: 'A+', color_ojos: 'Negro', dias_vacaciones: 14, puntos_acumulados: 0, credito_disponible: 0, cupon_bienvenida_usado: true },
  { id: '33333333-3333-4333-8333-333333333333', email: 'cliente@cine.com', nombre: 'Camila', apellido: 'Cliente', fecha_nacimiento: '1996-02-20', tipo_sangre: 'B+', color_ojos: 'Verde', dias_vacaciones: 18, puntos_acumulados: 1250, credito_disponible: 2500, cupon_bienvenida_usado: false },
  { id: '44444444-4444-4444-8444-444444444444', email: 'reportes@cine.com', nombre: 'Ramiro', apellido: 'Reportes', fecha_nacimiento: '1988-11-30', tipo_sangre: 'AB+', color_ojos: 'Azul', dias_vacaciones: 20, puntos_acumulados: 0, credito_disponible: 0, cupon_bienvenida_usado: true },
];

export const DEMO_CANDY: ProductoCandy[] = [
  { id: 'd1111111-1111-4111-8111-111111111111', nombre: 'Pochoclos grandes', categoria: 'Pochoclos', precio: 4500, costo_puntos: 300, activo: true },
  { id: 'd2222222-2222-4222-8222-222222222222', nombre: 'Pochoclos medianos', categoria: 'Pochoclos', precio: 3200, costo_puntos: 220, activo: true },
  { id: 'd3333333-3333-4333-8333-333333333333', nombre: 'Gaseosa 500ml', categoria: 'Bebidas', precio: 2500, costo_puntos: 180, activo: true },
  { id: 'd4444444-4444-4444-8444-444444444444', nombre: 'Agua mineral', categoria: 'Bebidas', precio: 1500, costo_puntos: 100, activo: true },
  { id: 'd5555555-5555-4555-8555-555555555555', nombre: 'Cerveza artesanal', categoria: 'Bebidas', precio: 3800, costo_puntos: 260, activo: true },
  { id: 'd6666666-6666-4666-8666-666666666666', nombre: 'Mani tostado', categoria: 'Golosinas', precio: 1900, costo_puntos: 130, activo: true },
  { id: 'd7777777-7777-4777-8777-777777777777', nombre: 'Chocolate', categoria: 'Golosinas', precio: 2200, costo_puntos: 150, activo: true },
  { id: 'd8888888-8888-4888-8888-888888888888', nombre: 'Alfajores', categoria: 'Golosinas', precio: 2800, costo_puntos: 190, activo: true },
];

export const DEMO_COMBOS: Combo[] = [
  { id: 'e1111111-1111-4111-8111-111111111111', nombre: 'Combo Pareja', descripcion: '2 entradas + pochoclos grandes + 2 gaseosas', precio_fijo: 12900, destacado: true, activo: true },
  { id: 'e2222222-2222-4222-8222-222222222222', nombre: 'Combo Familia', descripcion: '4 entradas + pochoclos + gaseosas + golosinas', precio_fijo: 24900, destacado: true, activo: true },
  { id: 'e3333333-3333-4333-8333-333333333333', nombre: 'Combo Solitario', descripcion: '1 entrada + pochoclos medianos + gaseosa', precio_fijo: 8900, destacado: true, activo: true },
];

export const DEMO_CUPONES: Cupon[] = [
  { id: 'f1111111-1111-4111-8111-111111111111', codigo: 'BIENVENIDA20', porcentaje_descuento: 20, solo_mayores_50: false, activo: true },
  { id: 'f2222222-2222-4222-8222-222222222222', codigo: 'MAYORES50', porcentaje_descuento: 25, solo_mayores_50: true, activo: true },
  { id: 'f3333333-3333-4333-8333-333333333333', codigo: 'CINE10', porcentaje_descuento: 10, solo_mayores_50: false, activo: true },
];

export const DEMO_COMPRAS: Compra[] = [
  {
    id: '99999999-9999-4999-8999-999999999999', usuario_id: DEMO_PERFILES[2].id,
    funcion_id: DEMO_FUNCIONES[0].id, codigo_qr: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    qr_cine_usado: false, qr_candy_usado: false, subtotal: 13000, descuento_aplicado: 0,
    credito_usado: 0, total_pagado: 13000, metodo_pago: 'Tarjeta de credito', puntos_ganados: 13,
    estado: 'completada', created_at: new Date().toISOString(),
    butacas: ['F-5', 'F-6', 'G-5', 'G-6'],
    candy: [{ producto_id: DEMO_CANDY[0].id, nombre: 'Pochoclos grandes', cantidad: 1, precio_unitario: 4500, subtotal: 4500 }],
  },
];

export const DEMO_RESENAS: Resena[] = [
  { pelicula_id: DEMO_PELICULAS[0].id, usuario_id: DEMO_PERFILES[2].id, puntuacion: 5, comentario: 'Increible experiencia visual, la 4D vale cada peso.' },
  { pelicula_id: DEMO_PELICULAS[1].id, usuario_id: DEMO_PERFILES[2].id, puntuacion: 4, comentario: 'Un final inesperado, muy recomendable.' },
  { pelicula_id: DEMO_PELICULAS[0].id, usuario_id: DEMO_PERFILES[3].id, puntuacion: 4, comentario: 'Muy buena, aunque un poco larga.' },
];

export const DEMO_LISTA_ESPERA: ListaEspera[] = [];
export const DEMO_NOTIFICACIONES: Notificacion[] = [
  { usuario_id: DEMO_PERFILES[2].id, titulo: 'Bienvenida', mensaje: 'Tenés 20% de descuento en tu primera compra.', tipo: 'preventa', leida: false },
];
export const DEMO_PROPUESTAS: Propuesta[] = [];
export const DEMO_LOGS: LogActividad[] = [
  { usuario_email: 'admin@cine.com', accion: 'CREACION_FUNCION', detalle: 'Funciones iniciales creadas', created_at: new Date().toISOString() },
];

export const DEMO_CONFIG: Record<string, string> = {
  porcentaje_bienvenida: '20', puntos_entrada_gratis: '500', recargo_vip: '1500',
  minutos_limpieza: '30', minutos_bloqueo: '8', minutos_turno_espera: '15',
};
