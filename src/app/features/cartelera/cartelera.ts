import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CineDataService } from '../../core/data.service';
import { Pelicula } from '../../core/models';

@Component({
  selector: 'app-cartelera',
  imports: [RouterLink],
  template: `
    <section class="page">
      <div class="hero">
        <div>
          <span class="badge">CINE</span>
          <h1>Tu próxima película empieza acá</h1>
          <p class="muted">Cartelera, butacas en tiempo real, candy bar y entradas con QR.</p>
        </div>
        <a class="btn ghost" routerLink="/proximamente">Ver próximamente</a>
      </div>

      @if (top3().length) {
        <h2>Top 3 más vendidas</h2>
        <div class="grid tres">
          @for (p of top3(); track p.id; let i = $index) {
            <button class="card destaque" (click)="abrir(p.id)">
              <span class="puesto">#{{ i + 1 }}</span>
              <img [src]="p.imagen_url" [alt]="p.titulo" />
              <div>
                <h3>{{ p.titulo }}</h3>
                <p class="muted">{{ p.vendidas }} entradas vendidas</p>
                <span class="badge gold">★ {{ promedio(p) || 'Nueva' }}</span>
              </div>
            </button>
          }
        </div>
      }

      <h2>En cartelera</h2>
      <div class="card filtros">
        <input class="input" placeholder="Buscar por título..." [value]="busqueda()" (input)="busqueda.set($any($event.target).value)" />
        <div class="chips">
          @for (g of data.generos(); track g.id) {
            <button class="chip" [class.activo]="seleccionados().has(g.id)" (click)="toggleGenero(g.id)">{{ g.nombre }}</button>
          }
        </div>
      </div>

      <p class="muted">{{ filtradas().length }} películas</p>
      <div class="grid cartelera">
        @for (p of filtradas(); track p.id) {
          <article class="card pelicula">
            <img [src]="p.imagen_url" [alt]="p.titulo" />
            <div class="cuerpo">
              <div class="row">
                <h3>{{ p.titulo }}</h3>
                @if (p.tiene_preventa) { <span class="badge blue">Preventa</span> }
              </div>
              <p class="muted">{{ p.duracion_minutos }} min · {{ p.clasificacion_edad }}</p>
              <p class="sinopsis">{{ p.sinopsis }}</p>
              <div class="row">
                @for (g of generosDe(p); track g) {
                  <span class="badge">{{ g }}</span>
                }
                <span class="badge gold">★ {{ promedio(p) || 'Sin reseñas' }}</span>
              </div>
              <button class="btn" (click)="abrir(p.id)">Ver funciones</button>
            </div>
          </article>
        } @empty {
          <p class="muted">No hay películas con esos filtros.</p>
        }
      </div>
    </section>
  `,
  styles: `
    .hero { display: flex; justify-content: space-between; align-items: center; gap: 20px; margin-bottom: 28px; }
    .hero h1 { font-size: clamp(28px, 5vw, 46px); margin: 10px 0; }
    .grid.tres { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
    .grid.cartelera { grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
    .destaque { position: relative; display: grid; grid-template-columns: 80px 1fr; gap: 12px; text-align: left; color: inherit; cursor: pointer; }
    .destaque img, .pelicula img { width: 100%; border-radius: 8px; }
    .destaque img { height: 110px; object-fit: cover; }
    .puesto { position: absolute; right: 10px; top: 10px; font-weight: 800; color: var(--gold); }
    .filtros { display: grid; gap: 12px; margin-bottom: 12px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip { border: 1px solid #333b5c; background: transparent; color: var(--muted); border-radius: 999px; padding: 5px 10px; cursor: pointer; }
    .chip.activo { background: var(--accent); border-color: var(--accent); color: #fff; }
    .pelicula img { height: 320px; object-fit: cover; }
    .cuerpo { display: grid; gap: 8px; padding-top: 12px; }
    .sinopsis { font-size: 13px; color: var(--muted); min-height: 52px; }
  `,
})
export class Cartelera {
  readonly data = inject(CineDataService);
  private readonly router = inject(Router);

  readonly busqueda = signal('');
  readonly seleccionados = signal<Set<number>>(new Set<number>());

  readonly filtradas = computed(() => {
    const texto = this.busqueda().trim().toLowerCase();
    const generos = this.seleccionados();
    return this.data.peliculas().filter((p) =>
      p.activa && !p.es_estreno_proximo &&
      (!texto || p.titulo.toLowerCase().includes(texto)) &&
      (generos.size === 0 || (p.generos ?? []).some((g) => generos.has(g))),
    );
  });

  readonly top3 = computed(() =>
    [...this.data.peliculas()]
      .filter((p) => !p.es_estreno_proximo)
      .sort((a, b) => (b.vendidas ?? 0) - (a.vendidas ?? 0))
      .slice(0, 3),
  );

  toggleGenero(id: number): void {
    const nuevo = new Set(this.seleccionados());
    if (nuevo.has(id)) nuevo.delete(id);
    else nuevo.add(id);
    this.seleccionados.set(nuevo);
  }

  generosDe(p: Pelicula): string[] {
    return (p.generos ?? []).map((id) => this.data.generos().find((g) => g.id === id)?.nombre ?? '');
  }

  promedio(p: Pelicula): number {
    return p.promedio ?? this.data.promedio(p.id);
  }

  abrir(id: string): void {
    void this.router.navigate(['/pelicula', id]);
  }
}
