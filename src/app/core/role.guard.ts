import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Permiso } from './models';

export function permisoGuard(permiso: Permiso): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (auth.autenticado()) return true;
    void router.navigate(['/login'], { queryParams: { redirigir: location.pathname } });
    return false;
  };
}

export function cualquierPermisoGuard(permisos: Permiso[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (permisos.some((permiso) => auth.tienePermiso(permiso))) return true;
    void router.navigate(['/']);
    return false;
  };
}

export function rolGuard(permiso: Permiso): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (auth.tienePermiso(permiso)) return true;
    void router.navigate(['/']);
    return false;
  };
}
