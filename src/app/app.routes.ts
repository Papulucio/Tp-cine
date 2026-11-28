import { Routes } from '@angular/router';
import { cualquierPermisoGuard, permisoGuard, rolGuard } from './core/role.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/cartelera/cartelera').then((m) => m.Cartelera), title: 'Cartelera' },
  { path: 'login', loadComponent: () => import('./features/login/login').then((m) => m.Login), title: 'Ingresar' },
  { path: 'registro', loadComponent: () => import('./features/registro/registro').then((m) => m.Registro), title: 'Registro' },
  { path: 'pelicula/:id', loadComponent: () => import('./features/pelicula/pelicula').then((m) => m.PeliculaDetalle), title: 'Película' },
  { path: 'proximamente', loadComponent: () => import('./features/proximamente/proximamente').then((m) => m.Proximamente), title: 'Próximamente' },
  { path: 'butacas/:funcionId', loadComponent: () => import('./features/butacas/butacas').then((m) => m.Butacas), canActivate: [permisoGuard('compras')], title: 'Elegir butacas' },
  { path: 'checkout/:funcionId', loadComponent: () => import('./features/checkout/checkout').then((m) => m.Checkout), canActivate: [permisoGuard('compras')], title: 'Checkout' },
  { path: 'validar-qr', loadComponent: () => import('./features/validar-qr/validar-qr').then((m) => m.ValidarQr), title: 'Validar entrada' },
  { path: 'empleado', loadComponent: () => import('./features/empleado/empleado').then((m) => m.Empleado), canActivate: [permisoGuard('perfil'), rolGuard('validar_qr')], title: 'Escáner' },
  { path: 'perfil', loadComponent: () => import('./features/perfil/perfil').then((m) => m.Perfil), canActivate: [permisoGuard('perfil')], title: 'Mi perfil' },
  { path: 'mis-peliculas', loadComponent: () => import('./features/mis-peliculas/mis-peliculas').then((m) => m.MisPeliculas), canActivate: [permisoGuard('perfil')], title: 'Mis películas' },
  { path: 'admin', loadComponent: () => import('./features/admin/admin').then((m) => m.Admin), canActivate: [permisoGuard('perfil'), cualquierPermisoGuard(['reportes', 'peliculas', 'funciones', 'candy', 'roles', 'propuestas'])], title: 'Administración' },
  { path: '**', redirectTo: '' },
];
