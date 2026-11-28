import { computed, inject, Injectable, signal } from '@angular/core';
import { Perfil, Permiso, Permisos, SessionUser } from './models';
import { DEMO_PERFILES, PERMISOS_ADMIN, PERMISOS_CLIENTE, PERMISOS_EMPLEADO, PERMISOS_REPORTES } from './demo-data';
import { SupabaseService } from './supabase.service';

interface DemoCredencial {
  password: string;
  perfilId: string;
  rol: string;
  permisos: Permisos;
}

const DEMO_CREDENCIALES: Record<string, DemoCredencial> = {
  'admin@cine.com': { password: 'admin1234', perfilId: DEMO_PERFILES[0].id, rol: 'administrador', permisos: PERMISOS_ADMIN },
  'empleado@cine.com': { password: 'empleado1234', perfilId: DEMO_PERFILES[1].id, rol: 'empleado', permisos: PERMISOS_EMPLEADO },
  'cliente@cine.com': { password: 'cliente1234', perfilId: DEMO_PERFILES[2].id, rol: 'cliente', permisos: PERMISOS_CLIENTE },
  'reportes@cine.com': { password: 'reportes1234', perfilId: DEMO_PERFILES[3].id, rol: 'reportes', permisos: PERMISOS_REPORTES },
};

const CLAVE_SESION = 'cine_sesion_demo';
const CLAVE_EXTRA = 'cine_usuarios_demo';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SupabaseService);
  private readonly sesionSignal = signal<SessionUser | null>(this.restaurarSesion());

  readonly sesion = this.sesionSignal.asReadonly();
  readonly usuario = computed(() => this.sesionSignal());
  readonly autenticado = computed(() => this.sesionSignal() !== null);

  async login(email: string, password: string): Promise<{ ok: boolean; mensaje: string }> {
    const correo = email.trim().toLowerCase();
    const demo = DEMO_CREDENCIALES[correo] ?? this.usuariosExtra()[correo];

    if (demo) {
      if (demo.password !== password) return { ok: false, mensaje: 'Contraseña incorrecta' };
      const perfil = DEMO_PERFILES.find((p) => p.id === demo.perfilId) ?? this.perfilExtra(correo, demo.perfilId);
      this.establecerSesion({
        id: demo.perfilId,
        email: correo,
        nombre: perfil.nombre,
        apellido: perfil.apellido,
        rol: demo.rol,
        permisos: demo.permisos,
        esDemo: true,
        fecha_nacimiento: perfil.fecha_nacimiento,
        puntos: perfil.puntos_acumulados,
        credito: perfil.credito_disponible,
        bienvenidaUsado: perfil.cupon_bienvenida_usado,
      });
      return { ok: true, mensaje: 'Sesión demo iniciada' };
    }

    const { error, data } = await this.supabase.client.auth.signInWithPassword({ email: correo, password });
    if (error) return { ok: false, mensaje: error.message };

    const authId = data.user?.id ?? '';
    const { data: perfil } = await this.supabase.client
      .from('perfiles')
      .select('*')
      .eq('auth_user_id', authId)
      .maybeSingle();

    const fila = (perfil ?? {}) as Partial<Perfil>;
    let permisos: Permisos = PERMISOS_CLIENTE;
    if (fila.rol_id) {
      const { data: rol } = await this.supabase.client.from('roles').select('permisos, nombre').eq('id', fila.rol_id).maybeSingle();
      if (rol) {
        permisos = { ...PERMISOS_CLIENTE, ...(rol['permisos'] as Partial<Permisos>) };
      }
    }

    this.establecerSesion({
      id: fila.id ?? authId,
      email: correo,
      nombre: fila.nombre ?? data.user?.user_metadata?.['nombre'] ?? 'Usuario',
      apellido: fila.apellido ?? data.user?.user_metadata?.['apellido'] ?? '',
      rol: (rolNombre(fila.rol_id)) ?? 'cliente',
      permisos,
      esDemo: false,
      fecha_nacimiento: fila.fecha_nacimiento ?? '1990-01-01',
      puntos: fila.puntos_acumulados ?? 0,
      credito: fila.credito_disponible ?? 0,
      bienvenidaUsado: fila.cupon_bienvenida_usado ?? false,
    });
    return { ok: true, mensaje: 'Sesión iniciada' };
  }

  async registrar(datos: {
    email: string; password: string; nombre: string; apellido: string;
    fechaNacimiento: string; tipoSangre: string; colorOjos: string; diasVacaciones: number;
  }): Promise<{ ok: boolean; mensaje: string }> {
    const correo = datos.email.trim().toLowerCase();
    const { error } = await this.supabase.client.auth.signUp({
      email: correo,
      password: datos.password,
      options: { data: { nombre: datos.nombre, apellido: datos.apellido } },
    });
    if (error) return { ok: false, mensaje: error.message };

    const id = crypto.randomUUID();
    const extra = this.usuariosExtra();
    extra[correo] = { password: datos.password, perfilId: id, rol: 'cliente', permisos: PERMISOS_CLIENTE };
    localStorage.setItem(CLAVE_EXTRA, JSON.stringify(extra));
    this.establecerSesion({
      id, email: correo, nombre: datos.nombre, apellido: datos.apellido,
      rol: 'cliente', permisos: PERMISOS_CLIENTE, esDemo: true,
      fecha_nacimiento: datos.fechaNacimiento, puntos: 0, credito: 0, bienvenidaUsado: false,
    });
    return { ok: true, mensaje: 'Registro completado' };
  }

  logout(): void {
    localStorage.removeItem(CLAVE_SESION);
    this.sesionSignal.set(null);
    void this.supabase.client.auth.signOut();
  }

  tienePermiso(permiso: Permiso): boolean {
    return this.sesionSignal()?.permisos[permiso] === true;
  }

  actualizarSesion(cambios: Partial<SessionUser>): void {
    const actual = this.sesionSignal();
    if (!actual) return;
    this.establecerSesion({ ...actual, ...cambios });
  }

  private establecerSesion(usuario: SessionUser): void {
    this.sesionSignal.set(usuario);
    localStorage.setItem(CLAVE_SESION, JSON.stringify(usuario));
  }

  private restaurarSesion(): SessionUser | null {
    try {
      const guardado = localStorage.getItem(CLAVE_SESION);
      return guardado ? (JSON.parse(guardado) as SessionUser) : null;
    } catch {
      return null;
    }
  }

  private usuariosExtra(): Record<string, DemoCredencial> {
    try {
      return JSON.parse(localStorage.getItem(CLAVE_EXTRA) ?? '{}') as Record<string, DemoCredencial>;
    } catch {
      return {};
    }
  }

  private perfilExtra(email: string, id: string): Perfil {
    const base = DEMO_PERFILES[2];
    return { ...base, id, email, nombre: email.split('@')[0], puntos_acumulados: 0, credito_disponible: 0, cupon_bienvenida_usado: false };
  }
}

function rolNombre(rolId?: string | null): string | null {
  if (rolId === 'a1111111-1111-4111-8111-111111111111') return 'administrador';
  if (rolId === 'a2222222-2222-4222-8222-222222222222') return 'empleado';
  if (rolId === 'a4444444-4444-4444-8444-444444444444') return 'reportes';
  return rolId ? 'cliente' : null;
}
