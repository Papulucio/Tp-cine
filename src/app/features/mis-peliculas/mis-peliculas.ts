import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CineDataService } from '../../core/data.service';
import { Pelicula } from '../../core/models';
import { NotificationService } from '../../core/notification.service';

@Component({
  selector: 'app-mis-peliculas',
  imports: [DatePipe, RouterLink],
  template: `
    <section class="page">
      <h1>Mis películas</h1>
      <p class="muted">Historial de funciones y reseñas.</p>
      <div class="grid">
        @for (item of ofItems(); track item.compra.id) {
          <article class="card pelicula">
            <img [src]="item.pelicula?.imagen_url" [alt]="item.pelicula?.titulo" />
            <h3>{{ item.pelicula?.titulo }}</h3>
            <p class="muted">{{ item.inicio | date:'dd/MM/yyyy HH:mm' }}</p>
            @if (item.resena()?.puntuacion) {
              <p class="gold">★ {{ item.resena()?.puntuacion }}/5</p>
              <p class="muted">{{ item.resena()?.comentario }}</p>
            }
            <button class="btn ghost" (click)="abrir(item.pelicula)">Calificar</button>
          </article>
        } @empty {
          <p class="muted">Todavía no tenés películas en tu historial. <a routerLink="/">Ver cartelera</a></p>
        }
      </div>

      @if (seleccionada(); as p) {
        <div class="card modal">
          <h2>Reseñá {{ p.titulo }}</h2>
          <div class="estrellas">
            @for (n of estrellas; track n) {
              <button class="btn" [class.ghost]="n > puntuacion()" (click)="puntuacion.set(n)">★</button>
            }
          </div>
          <textarea class="input" placeholder="Comentario corto" [value]="comentario()" (input)="comentario.set($any($event.target).value)"></textarea>
          <div class="row">
            <button class="btn" (click)="guardar(p)">Guardar reseña</button>
            <button class="btn ghost" (click)="seleccionada.set(null)">Cerrar</button>
          </div>
        </div>
      }
    </section>
  `,
  styles: `
    .grid { grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }
    .pelicula img { width: 100%; height: 300px; object-fit: cover; border-radius: 8px; }
    .gold { color: var(--gold); }
    .modal { max-width: 520px; margin-top: 22px; }
    .estrellas { display: flex; gap: 4px; margin-bottom: 10px; }
  `,
})
export class MisPeliculas {
  readonly auth = inject(AuthService);
  private readonly data = inject(CineDataService);
  private readonly avisos = inject(NotificationService);

  readonly seleccionada = signal<Pelicula | null>(null);
  readonly puntuacion = signal(5);
  readonly comentario = signal('');
  readonly estrellas = [1, 2, 3, 4, 5];

  ofItems() {
    const id = this.auth.usuario()?.id;
    return this.data.compras()
      .filter((c) => c.usuario_id === id && c.estado === 'completada')
      .map((compra) => {
        const funcion = this.data.funcion(compra.funcion_id);
        const pelicula = this.data.pelicula(funcion?.pelicula_id ?? '');
        return {
          compra,
          pelicula,
          inicio: funcion?.fecha_hora_inicio ?? new Date().toISOString(),
          resena: () => this.data.resenas().find((r) => r.pelicula_id === pelicula?.id && r.usuario_id === id),
        };
      });
  }

  abrir(p?: Pelicula): void {
    if (!p) return;
    this.seleccionada.set(p);
    const actual = this.data.resenas().find((r) => r.pelicula_id === p.id && r.usuario_id === this.auth.usuario()?.id);
    this.puntuacion.set(actual?.puntuacion ?? 5);
    this.comentario.set(actual?.comentario ?? '');
  }

  guardar(p: Pelicula): void {
    const usuario = this.auth.usuario();
    if (!usuario) return;
    this.data.guardarResena(p.id, usuario.id, this.puntuacion(), this.comentario().slice(0, 300));
    this.avisos.ok('Reseña guardada');
    this.seleccionada.set(null);
  }
}
