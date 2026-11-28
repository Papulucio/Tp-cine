export type Permiso =
  | 'reportes'
  | 'peliculas'
  | 'funciones'
  | 'candy'
  | 'roles'
  | 'validar_qr'
  | 'compras'
  | 'resenas'
  | 'propuestas'
  | 'perfil';

export type Permisos = Record<Permiso, boolean>;

export interface Perfil {
  id: string;
  auth_user_id?: string | null;
  email: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string;
  tipo_sangre: string;
  color_ojos: string;
  dias_vacaciones: number;
  rol_id?: string | null;
  puntos_acumulados: number;
  credito_disponible: number;
  cupon_bienvenida_usado: boolean;
}

export interface SessionUser {
  id: string;
  email: string;
  nombre: string;
  apellido: string;
  rol: string;
  permisos: Permisos;
  esDemo: boolean;
  fecha_nacimiento: string;
  puntos: number;
  credito: number;
  bienvenidaUsado: boolean;
}

export interface Genero {
  id: number;
  nombre: string;
}

export interface Pelicula {
  id: string;
  titulo: string;
  sinopsis: string;
  duracion_minutos: number;
  imagen_url: string;
  clasificacion_edad: 'ATP' | '+13' | '+18';
  es_estreno_proximo: boolean;
  fecha_estreno: string;
  tiene_preventa: boolean;
  precio_preventa: number | null;
  precio_regular: number;
  activa: boolean;
  generos?: number[];
  vendidas?: number;
  promedio?: number;
}

export interface Funcion {
  id: string;
  pelicula_id: string;
  sala_id: number;
  fecha_hora_inicio: string;
  fecha_hora_fin: string;
  formato: string;
  idioma: string;
  estado: string;
}

export interface Sala {
  id: number;
  nombre: string;
  capacidad_total: number;
}

export type TipoButaca = 'estandar' | 'discapacidad' | 'vip';
export type EstadoButaca = 'disponible' | 'seleccionada' | 'ocupada';

export interface ReservaButaca {
  id?: string;
  funcion_id: string;
  fila: string;
  numero: number;
  tipo_butaca: TipoButaca;
  estado: EstadoButaca;
  usuario_id?: string | null;
  bloqueada_hasta?: string | null;
  compra_id?: string | null;
}

export interface Butaca extends ReservaButaca {
  clave: string;
  bloque: number;
}

export interface ProductoCandy {
  id: string;
  nombre: string;
  categoria: string;
  precio: number;
  costo_puntos: number | null;
  imagen_url?: string | null;
  activo: boolean;
}

export interface Combo {
  id: string;
  nombre: string;
  descripcion: string;
  precio_fijo: number;
  destacado: boolean;
  activo: boolean;
}

export interface Cupon {
  id: string;
  codigo: string;
  porcentaje_descuento: number;
  solo_mayores_50: boolean;
  activo: boolean;
}

export interface ItemCandy {
  producto_id?: string;
  combo_id?: string;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

export interface Compra {
  id: string;
  usuario_id: string | null;
  funcion_id: string;
  codigo_qr: string;
  qr_cine_usado: boolean;
  qr_candy_usado: boolean;
  subtotal: number;
  descuento_aplicado: number;
  credito_usado: number;
  total_pagado: number;
  metodo_pago: string;
  puntos_ganados: number;
  estado: string;
  created_at: string;
  butacas?: string[];
  candy?: ItemCandy[];
}

export interface Resena {
  id?: string;
  pelicula_id: string;
  usuario_id: string;
  puntuacion: number;
  comentario: string;
  created_at?: string;
}

export interface ListaEspera {
  id?: string;
  funcion_id: string;
  usuario_id: string;
  posicion: number;
  notificado: boolean;
  expira_turno?: string | null;
}

export interface Notificacion {
  id?: string;
  usuario_id: string;
  titulo: string;
  mensaje: string;
  tipo: string;
  pelicula_relacionada_id?: string | null;
  leida: boolean;
  created_at?: string;
}

export interface Propuesta {
  id?: string;
  usuario_id: string;
  titulo: string;
  descripcion: string;
  motivo: string;
  estado: string;
  created_at?: string;
}

export interface LogActividad {
  id?: string;
  usuario_email: string;
  accion: string;
  detalle: string;
  created_at?: string;
}

export interface Desglose {
  subtotalEntradas: number;
  recargoVip: number;
  subtotalCandy: number;
  descuento: number;
  credito: number;
  total: number;
  puntosGanados: number;
  advertenciaEdad: boolean;
  advertenciaVip: boolean;
}
