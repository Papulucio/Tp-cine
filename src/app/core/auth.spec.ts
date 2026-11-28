import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('credenciales demo', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('permite ingresar como administrador sin usuarios en Supabase Auth', async () => {
    const auth = TestBed.inject(AuthService);
    const resultado = await auth.login('admin@cine.com', 'admin1234');
    expect(resultado.ok).toBe(true);
    expect(auth.sesion()?.esDemo).toBe(true);
    expect(auth.tienePermiso('peliculas')).toBe(true);
    expect(auth.tienePermiso('reportes')).toBe(true);
  });

  it('otorga permisos granulares por rol', async () => {
    const auth = TestBed.inject(AuthService);
    await auth.login('empleado@cine.com', 'empleado1234');
    expect(auth.tienePermiso('validar_qr')).toBe(true);
    expect(auth.tienePermiso('peliculas')).toBe(false);
    await auth.login('reportes@cine.com', 'reportes1234');
    expect(auth.tienePermiso('reportes')).toBe(true);
    expect(auth.tienePermiso('validar_qr')).toBe(false);
  });

  it('rechaza contraseñas incorrectas y persiste la sesión', async () => {
    const auth = TestBed.inject(AuthService);
    expect((await auth.login('cliente@cine.com', 'mala')).ok).toBe(false);
    expect((await auth.login('cliente@cine.com', 'cliente1234')).ok).toBe(true);
    expect(localStorage.getItem('cine_sesion_demo')).toContain('cliente@cine.com');
    auth.logout();
    expect(auth.sesion()).toBeNull();
  });
});
