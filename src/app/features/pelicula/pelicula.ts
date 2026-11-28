import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CineDataService } from '../../core/data.service';
import { Funcion, Pelicula, Resena } from '../../core/models';
import { NotificationService } from '../../core/notification.service';
import { puedeComprarPorEdad } from '../../core/utils/pricing';

@Component({
  selector: 'app-pelicula-detalle',
  imports: [RouterLink, DatePipe],
  template: `
    <section class="page">
      <a routerLink="/" class="volver">← Volver a cartelera</a>
      @if (pelicula; as p) {
        <div class="detalle">
          <img [src]="p.imagen_url" [alt]="p.titulo" />
          <div>
            <h1>{{ p.titulo }}</h1>
            <div class="row">
              @for (g of generosDe(p); track g) { <span class="badge">{{ g }}</span> }
              <span class="badge gold">★ {{ promedio() || 'Sin reseñas' }}</span>
              <span class="badge">{{ p.clasificacion_edad }}</span>
            </div>
            <p>{{ p.sinopsis }}</p>
            <p class="muted">Duración: {{ p.duracion_minutos }} min · Estreno: {{ p.fecha_estreno | date:'dd/MM/yyyy' }}</p>
            <p class="muted">Precio: \${{ p.tiene_preventa ? p.precio_preventa : p.precio_regular }}
              @if (p.tiene_preventa) { <span class="badge blue">Preventa</span> }
            </p>

            @if (!puedeComprar()) {
              <p class="alerta">Esta película tiene restricción de edad. Ingresá con una cuenta que cumpla la edad requerida.</p>
            }

            <h2>Funciones disponibles</h2>
            <div class="funciones">
              @for (f of funciones(); track f.id) {
                <div class="card funcion">
                  <strong>{{ f.fecha_hora_inicio | date:'EEE dd/MM - HH:mm' }}</strong>
                  <span class="muted">Sala {{ sala(f) }} · {{ f.formato }} · {{ f.idioma }}</span>
                  <button class="btn" [disabled]="!puedeComprar() || f.estado === 'cancelada'" (click)="comprar(f)">
                    {{ f.estado === 'cancelada' ? 'Cancelada' : 'Comprar entradas' }}
                  </button>
                </div>
              } @empty {
                <p class="muted">No hay funciones programadas.</p>
              }
            </div>

            <h2>Reseñas</h2>
            @for (r of resenas(); track r.id ?? r.usuario_id) {
              <div class="card resena">
                <strong>{{ nombreDe(r) }}</strong>
                <span class="gold">★ {{ r.puntuacion }}/5</span>
                <p>{{ r.comentario }}</p>
              </div>
            } @empty {
              <p class="muted">Todavía no hay reseñas.</p>
            }
          </div>
        </div>
      } @else {
        <p>Película no encontrada.</p>
      }
    </section>
  `,
  styles: `
    .volver { display: inline-block; margin-bottom: 16px; }
    .detalle { display: grid; grid-template-columns: minmax(200px, 320px) 1fr; gap: 26px; }
    .detalle img { width: 100%; border-radius: 14px; }
    .funciones { display: grid; gap: 8px; margin-bottom: 24px; }
    .funcion { display: flex; align-items: center; gap: 14px; justify-content: space-between; }
    .resena { margin-bottom: 8px; }
    .gold { color: var(--gold); }
    .alerta { color: var(--warn); }
    @media (max-width: 760px) { .detalle { grid-template-columns: 1fr; } }
  `,
})
export class PeliculaDetalle {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly data = inject(CineDataService);
  readonly auth = inject(AuthService);
  private readonly avisos = inject(NotificationService);

  readonly pelicula: Pelicula | undefined = this.data.pelicula(this.ruta.snapshot.paramMap.get('id') ?? '');

  funciones(): Funcion[] {
    return this.data.funciones()
      .filter((f) => f.pelicula_id === this.pelicula?.id && new Date(f.fecha_hora_inicio) > new Date())
      .sort((a, b) => a.fecha_hora_inicio.localeCompare(b.fecha_hora_inicio));
  }

  resenas(): Resena[] {
    return this.data.resenas().filter((r) => r.pelicula_id === this.pelicula?.id);
  }

  promedio(): number {
    return this.pelicula ? this.data.promedio(this.pelicula.id) : 0;
  }

  generosDe(p: Pelicula): string[] {
    return (p.generos ?? []).map((id) => this.data.generos().find((g) => g.id === id)?.nombre ?? '');
  }

  nombreDe(r: Resena): string {
    const p = this.data.perfil(r.usuario_id);
    return p ? `${p.nombre} ${p.apellido}` : 'Usuario';
  }

  sala(f: Funcion): string {
    return this.data.salas().find((s) => s.id === f.sala_id)?.nombre ?? String(f.sala_id);
  }

  puedeComprar(): boolean {
    if (!this.pelicula) return false;
    const usuario = this.auth.usuario();
    if (!usuario) return true;
    return puedeComprarPorEdad(usuario.fecha_nacimiento, this.pelicula.clasificacion_edad);
  }

  comprar(f: Funcion): void {
    if (!this.auth.autenticado()) {
      this.avisos.info('Podés comprar como invitado o ingresar para acumular puntos.');
    }
    void this.router.navigate(['/butacas', f.id], { queryParams: { anonimo: this.auth.autenticado() ? null : '1' } });
  }
}
