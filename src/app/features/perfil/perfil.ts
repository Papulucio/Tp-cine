import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CineDataService } from '../../core/data.service';
import { Compra } from '../../core/models';
import { NotificationService } from '../../core/notification.service';

@Component({
  selector: 'app-perfil',
  imports: [DatePipe, RouterLink],
  template: `
    <section class="page">
      <h1>Mi perfil</h1>
      @if (auth.usuario(); as u) {
        <div class="grid datos">
          <div class="card">
            <h2>{{ u.nombre }} {{ u.apellido }}</h2>
            <p class="muted">{{ u.email }} · Rol: {{ u.rol }}</p>
            <p>Fecha de nacimiento: {{ u.fecha_nacimiento }}</p>
            <p class="muted">Sesión {{ u.esDemo ? 'demo' : 'real' }}</p>
          </div>
          <div class="card">
            <h2>Puntos y crédito</h2>
            <p>Puntos: <strong>{{ u.puntos }}</strong></p>
            <p>Saldo a favor: <strong>\${{ u.credito }}</strong></p>
            <p class="muted">1 punto por cada $1 gastado.</p>
          </div>
        </div>

        <h2>Mis compras</h2>
        <div class="card">
          @for (c of misCompras(); track c.id) {
            <div class="compra">
              <div>
                <strong>{{ titulo(c) }}</strong>
                <p class="muted">{{ inicio(c) | date:'dd/MM/yyyy HH:mm' }} · {{ c.butacas?.join(', ') }}</p>
                <span class="badge">{{ c.estado }}</span>
              </div>
              <div class="row">
                <strong>\${{ c.total_pagado }}</strong>
                @if (puedeCancelar(c)) {
                  <button class="btn ghost" (click)="cancelar(c)">Cancelar</button>
                }
                <a class="btn ghost" [href]="'/validar-qr?codigo=' + c.codigo_qr">Ver QR</a>
              </div>
            </div>
          } @empty { <p class="muted">Todavía no hiciste compras.</p> }
        </div>

        <h2>Listas de espera</h2>
        <div class="card">
          @for (l of misEsperas(); track l.id) {
            <p>Posición {{ l.posicion }} · {{ tituloFuncion(l.funcion_id) }}
              @if (l.expira_turno) { <span class="badge gold">Turno hasta {{ l.expira_turno | date:'HH:mm' }}</span> }
            </p>
          } @empty { <p class="muted">No estás en ninguna lista de espera.</p> }
        </div>

        <h2>Notificaciones</h2>
        <div class="card">
          @for (n of misNotificaciones(); track n.id) {
            <div class="noti">
              <strong>{{ n.titulo }}</strong>
              <p>{{ n.mensaje }}</p>
            </div>
          } @empty { <p class="muted">Sin notificaciones.</p> }
        </div>

        <h2>Mis propuestas</h2>
        <div class="card">
          @for (p of misPropuestas(); track p.id) {
            <p>{{ p.titulo }} · <span class="badge">{{ p.estado }}</span></p>
          } @empty { <p class="muted">No enviaste propuestas. <a routerLink="/proximamente">Enviar una</a></p> }
        </div>

        <p><a routerLink="/mis-peliculas">Ir a Mis películas y reseñas</a></p>
      } @else {
        <p>Ingresá para ver tu perfil. <a routerLink="/login">Ir al login</a></p>
      }
    </section>
  `,
  styles: `
    .datos { grid-template-columns: 1fr 1fr; }
    .compra { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 10px 0; border-bottom: 1px solid #2a3150; }
    .noti { border-left: 3px solid var(--accent); padding-left: 10px; margin-bottom: 10px; }
    @media (max-width: 700px) { .datos { grid-template-columns: 1fr; } }
  `,
})
export class Perfil {
  readonly auth = inject(AuthService);
  readonly data = inject(CineDataService);
  private readonly avisos = inject(NotificationService);
  readonly actualizado = signal(0);

  misCompras(): Compra[] {
    const id = this.auth.usuario()?.id;
    return this.data.compras().filter((c) => c.usuario_id === id);
  }

  titulo(c: Compra): string {
    const f = this.data.funcion(c.funcion_id);
    return this.data.pelicula(f?.pelicula_id ?? '')?.titulo ?? 'Película';
  }

  inicio(c: Compra): string {
    return this.data.funcion(c.funcion_id)?.fecha_hora_inicio ?? new Date().toISOString();
  }

  tituloFuncion(funcionId: string): string {
    const f = this.data.funcion(funcionId);
    return this.data.pelicula(f?.pelicula_id ?? '')?.titulo ?? 'Función';
  }

  puedeCancelar(c: Compra): boolean {
    if (c.estado !== 'completada') return false;
    const f = this.data.funcion(c.funcion_id);
    return !!f && new Date(f.fecha_hora_inicio).getTime() - Date.now() > 2 * 3_600_000;
  }

  cancelar(c: Compra): void {
    const resultado = this.data.cancelarCompra(c.id);
    if (!resultado.ok) { this.avisos.error(resultado.mensaje); return; }
    this.avisos.ok(resultado.mensaje);
    const usuario = this.auth.usuario();
    if (usuario) this.auth.actualizarSesion({ credito: usuario.credito + c.total_pagado + c.credito_usado });
    this.actualizado.update((n) => n + 1);
  }

  misEsperas() {
    const id = this.auth.usuario()?.id;
    return this.data.listaEspera().filter((l) => l.usuario_id === id);
  }

  misNotificaciones() {
    const id = this.auth.usuario()?.id;
    return this.data.notificaciones().filter((n) => n.usuario_id === id);
  }

  misPropuestas() {
    const id = this.auth.usuario()?.id;
    return this.data.propuestas().filter((p) => p.usuario_id === id);
  }
}
