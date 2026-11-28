import { inject, Injectable, signal } from '@angular/core';
import {
  Combo, Compra, Cupon, Funcion, Genero, ItemCandy, ListaEspera, LogActividad,
  Notificacion, Pelicula, Perfil, Propuesta, ReservaButaca, Resena, Sala,
} from './models';
import {
  DEMO_CANDY, DEMO_COMBOS, DEMO_COMPRAS, DEMO_CONFIG, DEMO_CUPONES, DEMO_FUNCIONES,
  DEMO_GENEROS, DEMO_LISTA_ESPERA, DEMO_LOGS, DEMO_NOTIFICACIONES, DEMO_PELICULAS,
  DEMO_PERFILES, DEMO_PROPUESTAS, PERMISOS_ADMIN, PERMISOS_CLIENTE,
  PERMISOS_EMPLEADO, PERMISOS_REPORTES, DEMO_RESENAS, DEMO_RESERVAS, DEMO_SALAS,
} from './demo-data';
import { SupabaseService } from './supabase.service';
import { asignarSala, finFuncion } from './utils/overlap';
import { generarButacas } from './utils/seat-map';
import { puedeValidar } from './utils/qr';

@Injectable({ providedIn: 'root' })
export class CineDataService {
  private readonly supabase = inject(SupabaseService);

  readonly peliculas = signal<Pelicula[]>(clon(DEMO_PELICULAS));
  readonly generos = signal<Genero[]>(clon(DEMO_GENEROS));
  readonly salas = signal<Sala[]>(clon(DEMO_SALAS));
  readonly funciones = signal<Funcion[]>(clon(DEMO_FUNCIONES));
  readonly reservas = signal<ReservaButaca[]>(clon(DEMO_RESERVAS));
  readonly perfiles = signal<Perfil[]>(clon(DEMO_PERFILES));
  readonly candy = signal<import('./models').ProductoCandy[]>(clon(DEMO_CANDY));
  readonly combos = signal<Combo[]>(clon(DEMO_COMBOS));
  readonly cupones = signal<Cupon[]>(clon(DEMO_CUPONES));
  readonly compras = signal<Compra[]>(clon(DEMO_COMPRAS));
  readonly resenas = signal<Resena[]>(clon(DEMO_RESENAS));
  readonly listaEspera = signal<ListaEspera[]>(clon(DEMO_LISTA_ESPERA));
  readonly notificaciones = signal<Notificacion[]>(clon(DEMO_NOTIFICACIONES));
  readonly propuestas = signal<Propuesta[]>(clon(DEMO_PROPUESTAS));
  readonly logs = signal<LogActividad[]>(clon(DEMO_LOGS));
  readonly configuracion = signal<Record<string, string>>({ ...DEMO_CONFIG });
  readonly roles = signal<{ id: string; nombre: string; permisos: Record<string, boolean> }[]>([
    { id: 'a1111111-1111-4111-8111-111111111111', nombre: 'administrador', permisos: { ...PERMISOS_ADMIN } },
    { id: 'a2222222-2222-4222-8222-222222222222', nombre: 'empleado', permisos: { ...PERMISOS_EMPLEADO } },
    { id: 'a3333333-3333-4333-8333-333333333333', nombre: 'cliente', permisos: { ...PERMISOS_CLIENTE } },
    { id: 'a4444444-4444-4444-8444-444444444444', nombre: 'reportes', permisos: { ...PERMISOS_REPORTES } },
  ]);

  constructor() {
    void this.sincronizar();
  }

  pelicula(id: string): Pelicula | undefined {
    return this.peliculas().find((p) => p.id === id);
  }

  funcion(id: string): Funcion | undefined {
    return this.funciones().find((f) => f.id === id);
  }

  perfil(id: string): Perfil | undefined {
    return this.perfiles().find((p) => p.id === id);
  }

  config(clave: string, porDefecto = ''): string {
    return this.configuracion()[clave] ?? porDefecto;
  }

  sincronizarButacas(funcionId: string): void {
    if (!this.reservas().some((r) => r.funcion_id === funcionId)) {
      this.reservas.update((actual) => [...actual, ...generarButacas(funcionId)]);
    }
    const canal = this.supabase.client
      .channel(`funcion-${funcionId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reservas_butacas', filter: `funcion_id=eq.${funcionId}` },
        (payload) => {
          const fila = payload.new as Partial<ReservaButaca>;
          if (!fila.fila || !fila.numero) return;
          this.reservas.update((actual) => actual.map((r) =>
            r.funcion_id === funcionId && r.fila === fila.fila && r.numero === fila.numero
              ? { ...r, estado: fila.estado ?? r.estado, bloqueada_hasta: fila.bloqueada_hasta ?? null }
              : r,
          ));
        },
      );
    void canal.subscribe();
  }

  seleccionarButacas(funcionId: string, claves: string[], usuarioId: string | null, minutos = 8): void {
    const hasta = new Date(Date.now() + minutos * 60_000).toISOString();
    this.reservas.update((actual) => actual.map((r) =>
      r.funcion_id === funcionId && claves.includes(`${r.fila}-${r.numero}`) && r.estado === 'disponible'
        ? { ...r, estado: 'seleccionada' as const, usuario_id: usuarioId, bloqueada_hasta: hasta }
        : r,
    ));
    for (const clave of claves) {
      const [fila, numero] = clave.split('-');
      void this.supabase.client.from('reservas_butacas').update({
        estado: 'seleccionada', usuario_id: usuarioId, bloqueada_hasta: hasta,
      }).eq('funcion_id', funcionId).eq('fila', fila).eq('numero', Number(numero)).eq('estado', 'disponible');
    }
  }

  liberarButacas(funcionId: string, claves: string[]): void {
    this.reservas.update((actual) => actual.map((r) =>
      r.funcion_id === funcionId && claves.includes(`${r.fila}-${r.numero}`) && r.estado === 'seleccionada'
        ? { ...r, estado: 'disponible' as const, usuario_id: null, bloqueada_hasta: null }
        : r,
    ));
    void this.supabase.client.rpc('liberar_butacas_expiradas');
  }

  async crearCompra(datos: {
    usuarioId: string | null;
    funcionId: string;
    butacas: Array<{ fila: string; numero: number }>;
    candy: ItemCandy[];
    subtotal: number;
    descuento: number;
    credito: number;
    total: number;
    metodo: string;
    puntos: number;
  }): Promise<Compra> {
    const id = crypto.randomUUID();
    const compra: Compra = {
      id,
      usuario_id: datos.usuarioId,
      funcion_id: datos.funcionId,
      codigo_qr: crypto.randomUUID(),
      qr_cine_usado: false,
      qr_candy_usado: false,
      subtotal: datos.subtotal,
      descuento_aplicado: datos.descuento,
      credito_usado: datos.credito,
      total_pagado: datos.total,
      metodo_pago: datos.metodo,
      puntos_ganados: datos.puntos,
      estado: 'completada',
      created_at: new Date().toISOString(),
      butacas: datos.butacas.map((b) => `${b.fila}-${b.numero}`),
      candy: datos.candy,
    };

    this.compras.update((actual) => [compra, ...actual]);
    this.reservas.update((actual) => actual.map((r) =>
      r.funcion_id === datos.funcionId &&
      datos.butacas.some((b) => b.fila === r.fila && b.numero === r.numero)
        ? { ...r, estado: 'ocupada' as const, compra_id: id, usuario_id: datos.usuarioId, bloqueada_hasta: null }
        : r,
    ));
    if (datos.usuarioId) {
      this.perfiles.update((actual) => actual.map((p) => p.id === datos.usuarioId
        ? { ...p, puntos_acumulados: p.puntos_acumulados + datos.puntos,
            credito_disponible: Math.max(0, p.credito_disponible - datos.credito) }
        : p));
    }
    this.agregarLog('sistema', `COMPRA ${id}`, `${datos.butacas.length} butacas - $${datos.total}`);

    const { data, error } = await this.supabase.client.rpc('crear_compra_atomica', {
      p_usuario_id: datos.usuarioId,
      p_funcion_id: datos.funcionId,
      p_butacas: datos.butacas,
      p_candy: datos.candy.map((c) => ({
        producto_id: c.producto_id ?? '',
        combo_id: c.combo_id ?? '',
        cantidad: c.cantidad,
        precio_unitario: c.precio_unitario,
      })),
      p_subtotal: datos.subtotal,
      p_descuento: datos.descuento,
      p_credito: datos.credito,
      p_total: datos.total,
      p_metodo: datos.metodo,
      p_puntos: datos.puntos,
    });
    if (!error && typeof data === 'string') compra.id = data;
    return compra;
  }

  validarQR(codigo: string, tipo: 'cine' | 'candy'): { ok: boolean; mensaje: string; compra?: Compra } {
    const compra = this.compras().find((c) => c.codigo_qr === codigo);
    if (!puedeValidar(compra, tipo)) {
      return { ok: false, mensaje: !compra ? 'Código QR no encontrado' : compra.estado !== 'completada' ? 'La compra fue cancelada' : tipo === 'candy' ? 'El candy bar ya fue retirado' : 'La entrada ya fue escaneada' };
    }
    const destino = compra as Compra;
    if (tipo === 'cine') destino.qr_cine_usado = true;
    else destino.qr_candy_usado = true;
    this.compras.update((actual) => [...actual]);
    this.agregarLog('sistema', 'VALIDACION_QR', `${tipo} - ${codigo}`);
    void this.supabase.client.rpc('validar_qr_code', { p_codigo: codigo, p_tipo: tipo });
    return { ok: true, mensaje: tipo === 'candy' ? 'Candy bar entregado' : 'Ingreso permitido', compra: destino };
  }

  cancelarCompra(compraId: string): { ok: boolean; mensaje: string } {
    const compra = this.compras().find((c) => c.id === compraId);
    if (!compra || compra.estado !== 'completada') return { ok: false, mensaje: 'Compra no cancelable' };
    const funcion = this.funcion(compra.funcion_id);
    if (!funcion || new Date(funcion.fecha_hora_inicio).getTime() - Date.now() < 2 * 3_600_000) {
      return { ok: false, mensaje: 'Solo se puede cancelar hasta 2 horas antes' };
    }

    compra.estado = 'cancelada_usuario';
    this.compras.update((actual) => [...actual]);
    this.reservas.update((actual) => actual.map((r) => r.compra_id === compraId
      ? { ...r, estado: 'disponible' as const, compra_id: null, usuario_id: null, bloqueada_hasta: null }
      : r));
    if (compra.usuario_id) {
      this.perfiles.update((actual) => actual.map((p) => p.id === compra.usuario_id
        ? { ...p, credito_disponible: p.credito_disponible + compra.total_pagado + compra.credito_usado }
        : p));
    }
    this.rotarListaEspera(compra.funcion_id);
    this.agregarLog('sistema', 'CANCELACION_USUARIO', compraId);
    void this.supabase.client.rpc('cancelar_compra_usuario', { p_compra_id: compraId });
    return { ok: true, mensaje: 'Compra cancelada. El importe quedó como saldo a favor.' };
  }

  programarFuncion(datos: {
    peliculaId: string; inicio: string; formato: string; idioma: string; salaPreferida?: number;
  }): { ok: boolean; mensaje: string; salaId?: number } {
    const pelicula = this.pelicula(datos.peliculaId);
    if (!pelicula) return { ok: false, mensaje: 'Película no encontrada' };
    const salaId = asignarSala(
      this.salas(), this.funciones(), this.peliculas(), datos.peliculaId,
      datos.inicio, pelicula.duracion_minutos, datos.salaPreferida,
      Number(this.config('minutos_limpieza', '30')),
    );
    if (salaId === null) return { ok: false, mensaje: 'No hay salas libres con 30 minutos de limpieza' };

    const funcion: Funcion = {
      id: crypto.randomUUID(),
      pelicula_id: datos.peliculaId,
      sala_id: salaId,
      fecha_hora_inicio: datos.inicio,
      fecha_hora_fin: finFuncion(datos.inicio, pelicula.duracion_minutos).toISOString(),
      formato: datos.formato,
      idioma: datos.idioma,
      estado: 'programada',
    };
    this.funciones.update((actual) => [...actual, funcion]);
    this.reservas.update((actual) => [...actual, ...generarButacas(funcion.id)]);
    this.agregarLog('sistema', 'CREACION_FUNCION', `${pelicula.titulo} - Sala ${salaId}`);
    void this.supabase.client.from('funciones').insert(funcion);
    return { ok: true, mensaje: `Función programada en Sala ${salaId}`, salaId };
  }

  cancelarFuncion(funcionId: string, email: string): { ok: boolean; mensaje: string } {
    const funcion = this.funcion(funcionId);
    if (!funcion) return { ok: false, mensaje: 'Función no encontrada' };
    const pelicula = this.pelicula(funcion.pelicula_id);
    funcion.estado = 'cancelada';
    this.funciones.update((actual) => [...actual]);
    const afectadas = this.compras().filter((c) => c.funcion_id === funcionId && c.estado === 'completada');
    for (const compra of afectadas) {
      compra.estado = 'cancelada_cine';
      if (compra.usuario_id) {
        this.perfiles.update((actual) => actual.map((p) => p.id === compra.usuario_id
          ? { ...p, credito_disponible: p.credito_disponible + compra.total_pagado + compra.credito_usado }
          : p));
        this.notificaciones.update((actual) => [{
          id: crypto.randomUUID(), usuario_id: compra.usuario_id ?? '',
          titulo: 'Función cancelada - crédito acreditado',
          mensaje: `Se canceló ${pelicula?.titulo ?? 'la función'}. Podés reubicarte con tu crédito.`,
          tipo: 'cancelacion_funcion', pelicula_relacionada_id: funcion.pelicula_id, leida: false,
        }, ...actual]);
      }
    }
    this.reservas.update((actual) => actual.filter((r) => r.funcion_id !== funcionId));
    this.compras.update((actual) => [...actual]);
    this.agregarLog(email, 'CANCELACION_FUNCION', funcionId);
    void this.supabase.client.rpc('cancelar_funcion_atomica', { p_funcion_id: funcionId, p_admin_email: email });
    return { ok: true, mensaje: `Función cancelada. ${afectadas.length} compras reembolsadas como crédito.` };
  }

  guardarResena(peliculaId: string, usuarioId: string, puntuacion: number, comentario: string): void {
    const actuales = this.resenas();
    const existente = actuales.find((r) => r.pelicula_id === peliculaId && r.usuario_id === usuarioId);
    if (existente) {
      existente.puntuacion = puntuacion;
      existente.comentario = comentario;
      this.resenas.update((a) => [...a]);
      void this.supabase.client.from('resenas').update({ puntuacion, comentario }).eq('id', existente.id ?? '');
    } else {
      const resena: Resena = { id: crypto.randomUUID(), pelicula_id: peliculaId, usuario_id: usuarioId, puntuacion, comentario, created_at: new Date().toISOString() };
      this.resenas.update((a) => [...a, resena]);
      void this.supabase.client.from('resenas').insert(resena);
    }
    this.actualizarPromedios();
  }

  promedio(peliculaId: string): number {
    const notas = this.resenas().filter((r) => r.pelicula_id === peliculaId).map((r) => r.puntuacion);
    if (!notas.length) return 0;
    return Math.round((notas.reduce((a, b) => a + b, 0) / notas.length) * 10) / 10;
  }

  crearPropuesta(usuarioId: string, titulo: string, descripcion: string, motivo: string): { ok: boolean; mensaje: string } {
    if (this.propuestas().some((p) => p.usuario_id === usuarioId && p.estado === 'pendiente')) {
      return { ok: false, mensaje: 'Ya tenés una propuesta pendiente' };
    }
    const propuesta: Propuesta = { id: crypto.randomUUID(), usuario_id: usuarioId, titulo, descripcion, motivo, estado: 'pendiente' };
    this.propuestas.update((a) => [...a, propuesta]);
    void this.supabase.client.from('propuestas_peliculas').insert(propuesta);
    return { ok: true, mensaje: 'Propuesta enviada' };
  }

  resolverPropuesta(id: string, aceptar: boolean): void {
    this.propuestas.update((actual) => actual.map((p) => p.id === id ? { ...p, estado: aceptar ? 'aceptada' : 'rechazada' } : p));
    void this.supabase.client.from('propuestas_peliculas').update({ estado: aceptar ? 'aceptada' : 'rechazada' }).eq('id', id);
  }

  activarAlerta(peliculaId: string, usuarioId: string): void {
    void this.supabase.client.from('alertas_preventa').insert({ pelicula_id: peliculaId, usuario_id: usuarioId });
    this.notificaciones.update((a) => [{
      id: crypto.randomUUID(), usuario_id: usuarioId, titulo: 'Alerta activada',
      mensaje: 'Te avisaremos cuando se habilite la venta.', tipo: 'preventa',
      pelicula_relacionada_id: peliculaId, leida: false,
    }, ...a]);
  }

  entrarListaEspera(funcionId: string, usuarioId: string): { ok: boolean; mensaje: string } {
    if (this.listaEspera().some((l) => l.funcion_id === funcionId && l.usuario_id === usuarioId)) {
      return { ok: false, mensaje: 'Ya estás en la lista de espera' };
    }
    const posicion = this.listaEspera().filter((l) => l.funcion_id === funcionId).length + 1;
    this.listaEspera.update((a) => [...a, { id: crypto.randomUUID(), funcion_id: funcionId, usuario_id: usuarioId, posicion, notificado: false }]);
    void this.supabase.client.from('lista_espera').insert({ funcion_id: funcionId, usuario_id: usuarioId, posicion });
    return { ok: true, mensaje: `Estás en la posición ${posicion}` };
  }

  private rotarListaEspera(funcionId: string): void {
    const Primero = this.listaEspera().find((l) => l.funcion_id === funcionId && !l.notificado);
    if (!Primero) return;
    Primero.notificado = true;
    Primero.expira_turno = new Date(Date.now() + 15 * 60_000).toISOString();
    this.listaEspera.update((a) => [...a]);
    this.notificaciones.update((a) => [{
      id: crypto.randomUUID(), usuario_id: Primero.usuario_id, titulo: 'Hay lugar en tu función',
      mensaje: 'Tenés 15 minutos para concretar la compra.', tipo: 'lista_espera', leida: false,
    }, ...a]);
  }

  agregarProducto(producto: import('./models').ProductoCandy): void {
    this.candy.update((a) => [...a, producto]);
    void this.supabase.client.from('productos_candy').insert(producto);
    this.agregarLog('sistema', 'CANDY', `Alta ${producto.nombre}`);
  }

  agregarCombo(combo: Combo): void {
    this.combos.update((a) => [...a, combo]);
    void this.supabase.client.from('combos').insert(combo);
  }

  agregarCupon(cupon: Cupon): void {
    this.cupones.update((a) => [...a, cupon]);
    void this.supabase.client.from('cupones').insert(cupon);
  }

  agregarPelicula(pelicula: Pelicula): void {
    this.peliculas.update((a) => [...a, pelicula]);
    void this.supabase.client.from('peliculas').insert(pelicula);
    this.agregarLog('sistema', 'PELICULA', `Alta ${pelicula.titulo}`);
  }

  actualizarConfig(clave: string, valor: string): void {
    this.configuracion.update((a) => ({ ...a, [clave]: valor }));
    void this.supabase.client.from('configuracion_cine').upsert({ clave, valor });
  }

  crearRol(nombre: string, permisos: Record<string, boolean>): void {
    const rol = { id: crypto.randomUUID(), nombre, permisos };
    this.roles.update((a) => [...a, rol]);
    void this.supabase.client.from('roles').insert(rol);
    this.agregarLog('admin', 'CREACION_ROL', nombre);
  }

  marcarNotificacionesLeidas(usuarioId: string): void {
    this.notificaciones.update((a) => a.map((n) => n.usuario_id === usuarioId ? { ...n, leida: true } : n));
  }

  agregarLog(usuario: string, accion: string, detalle: string): void {
    this.logs.update((a) => [{ id: crypto.randomUUID(), usuario_email: usuario, accion, detalle, created_at: new Date().toISOString() }, ...a]);
    void this.supabase.client.from('logs_actividad').insert({ usuario_email: usuario, accion, detalle });
  }

  private actualizarPromedios(): void {
    this.peliculas.update((actual) => actual.map((p) => ({ ...p, promedio: this.promedio(p.id) })));
  }

  private async sincronizar(): Promise<void> {
    await Promise.allSettled([
      this.cargar<Pelicula>('peliculas', (d) => {
        this.peliculas.update((actual) => d.map((nueva) => {
          const vieja = actual.find((p) => p.id === nueva.id);
          return { ...nueva, generos: vieja?.generos ?? [], vendidas: vieja?.vendidas ?? 0, imagen_url: nueva.imagen_url || (vieja?.imagen_url ?? '') };
        }));
      }),
      this.cargar<Funcion>('funciones', (d) => this.funciones.set(d)),
      this.cargar<ReservaButaca>('reservas_butacas', (d) => this.reservas.set(d)),
      this.cargar<Perfil>('perfiles', (d) => this.perfiles.set(d)),
      this.cargar<import('./models').ProductoCandy>('productos_candy', (d) => this.candy.set(d)),
      this.cargar<Combo>('combos', (d) => this.combos.set(d)),
      this.cargar<Cupon>('cupones', (d) => this.cupones.set(d)),
      this.cargar<Compra>('compras', (d) => this.compras.set(d)),
      this.cargar<Resena>('resenas', (d) => { this.resenas.set(d); this.actualizarPromedios(); }),
      this.cargar<Propuesta>('propuestas_peliculas', (d) => this.propuestas.set(d)),
      this.cargar<Notificacion>('notificaciones', (d) => this.notificaciones.set(d)),
      this.cargar<ListaEspera>('lista_espera', (d) => this.listaEspera.set(d)),
      this.cargar<LogActividad>('logs_actividad', (d) => this.logs.set(d.slice(0, 100))),
      this.cargar<Genero>('generos', (d) => this.generos.set(d)),
      this.cargar<Sala>('salas', (d) => this.salas.set(d)),
      this.cargar<{ clave: string; valor: string }>('configuracion_cine', (d) => {
        this.configuracion.set(Object.fromEntries(d.map((f) => [f.clave, f.valor])));
      }),
    ]);
  }

  private async cargar<T>(tabla: string, setter: (datos: T[]) => void): Promise<void> {
    const { data, error } = await this.supabase.client.from(tabla).select('*').limit(2000);
    if (!error && data && data.length) setter(data as T[]);
  }
}

function clon<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor)) as T;
}
