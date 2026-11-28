import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CineDataService } from '../../core/data.service';
import { NotificationService } from '../../core/notification.service';
import { FILAS, armarMapa, claveButaca } from '../../core/utils/seat-map';

@Component({
  selector: 'app-butacas',
  imports: [DatePipe],
  template: `
    <section class="page">
      <a routerLink="/" class="volver">← Volver</a>
      @if (funcion; as f) {
        <h1>Elegí tus butacas</h1>
        <p class="muted">{{ pelicula()?.titulo }} · {{ f.fecha_hora_inicio | date:'EEE dd/MM - HH:mm' }} · Sala {{ salaNombre() }}</p>

        <div class="card escena">PANTALLA</div>

        <div class="mapa">
          @for (fila of filas; track fila) {
            <div class="fila">
              <span class="letra">{{ fila }}</span>
              @for (bloque of bloques; track bloque) {
                <div class="bloque">
                  @for (butaca of mapa().get(fila)?.filter(b => b.bloque === bloque) ?? []; track butaca.clave) {
                    <button
                      class="butaca"
                      [class.vip]="butaca.tipo_butaca === 'vip'"
                      [class.disc]="butaca.tipo_butaca === 'discapacidad'"
                      [class.ocupada]="butaca.estado === 'ocupada'"
                      [class.mia]="mias().has(butaca.clave)"
                      [disabled]="butaca.estado === 'ocupada' || (butaca.estado === 'seleccionada' && !mias().has(butaca.clave))"
                      [title]="butaca.clave + ' - ' + butaca.tipo_butaca"
                      (click)="toggle(butaca.clave)"
                    >{{ butaca.numero }}</button>
                  }
                </div>
              }
              <span class="letra">{{ fila }}</span>
            </div>
          }
        </div>

        <div class="card leyenda">
          <span><i class="muestra libre"></i> Libre</span>
          <span><i class="muestra mia"></i> Tu selección</span>
          <span><i class="muestra ocupada"></i> Ocupada</span>
          <span><i class="muestra disc"></i> Accesible</span>
          <span><i class="muestra vip"></i> VIP (+\${{ data.config('recargo_vip', '1500') }})</span>
        </div>

        @if (hayVip()) {
          <p class="alerta">Advertencia: seleccionaste butacas VIP con recargo diferencial.</p>
        }

        <div class="card resumen">
          <div>
            <strong>{{ mias().size }} butaca(s) seleccionada(s)</strong>
            <p class="muted">Total estimado: \${{ totalEstimado() }}</p>
          </div>
          <div class="row">
            @if (agotada()) {
              <button class="btn gold" [disabled]="!auth.autenticado()" (click)="listaEspera()">Anotarme en lista de espera</button>
            }
            <button class="btn" [disabled]="!mias().size" (click)="continuar()">Continuar al pago</button>
          </div>
        </div>
      } @else {
        <p>Función no encontrada.</p>
      }
    </section>
  `,
  styles: `
    .volver { display: inline-block; margin-bottom: 12px; }
    .escena { text-align: center; letter-spacing: 8px; color: var(--muted); background: linear-gradient(#e8ecff, #8892c7); color: #1b1f35; margin: 16px 0 22px; }
    .mapa { display: grid; gap: 4px; overflow-x: auto; padding-bottom: 10px; }
    .fila { display: flex; align-items: center; justify-content: center; gap: 12px; min-width: 720px; }
    .letra { width: 18px; color: var(--muted); font-size: 12px; text-align: center; }
    .bloque { display: flex; gap: 4px; }
    .bloque:nth-child(2) { margin-right: 48px; }
    .butaca { width: 22px; height: 20px; border: 0; border-radius: 5px 5px 2px 2px; background: #46527d; color: #fff; font-size: 9px; cursor: pointer; }
    .butaca.vip { background: #9a6bd8; }
    .butaca.disc { background: var(--blue); color: #06263a; }
    .butaca.ocupada { background: #23283c; color: #5c637c; cursor: not-allowed; }
    .butaca.mia { background: var(--ok); color: #06281a; transform: scale(1.12); }
    .leyenda { display: flex; flex-wrap: wrap; gap: 16px; margin: 18px 0; font-size: 13px; }
    .muestra { display: inline-block; width: 12px; height: 12px; border-radius: 3px; margin-right: 5px; vertical-align: middle; }
    .muestra.libre { background: #46527d; } .muestra.mia { background: var(--ok); }
    .muestra.ocupada { background: #23283c; } .muestra.disc { background: var(--blue); }
    .muestra.vip { background: #9a6bd8; }
    .resumen { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
    .alerta { color: var(--warn); }
  `,
})
export class Butacas {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly data = inject(CineDataService);
  readonly auth = inject(AuthService);
  private readonly avisos = inject(NotificationService);

  readonly filas = FILAS;
  readonly bloques = [0, 1, 2];
  readonly funcionId = this.ruta.snapshot.paramMap.get('funcionId') ?? '';
  readonly funcion = this.data.funcion(this.funcionId);
  readonly mias = signal<Set<string>>(new Set<string>());

  readonly mapa = computed(() => armarMapa(
    this.data.reservas().filter((r) => r.funcion_id === this.funcionId),
    this.mias(),
  ));

  constructor() {
    this.data.sincronizarButacas(this.funcionId);
  }

  pelicula() {
    return this.funcion ? this.data.pelicula(this.funcion.pelicula_id) : undefined;
  }

  salaNombre(): string {
    return this.data.salas().find((s) => s.id === this.funcion?.sala_id)?.nombre ?? '-';
  }

  totalEstimado(): number {
    const p = this.pelicula();
    if (!p) return 0;
    const precio = p.tiene_preventa && p.precio_preventa !== null ? p.precio_preventa : p.precio_regular;
    const vip = this.data.reservas().filter((r) => r.funcion_id === this.funcionId && this.mias().has(claveButaca(r.fila, r.numero)) && r.tipo_butaca === 'vip').length;
    return precio * this.mias().size + vip * Number(this.data.config('recargo_vip', '1500'));
  }

  hayVip(): boolean {
    return this.data.reservas().some((r) => r.funcion_id === this.funcionId && this.mias().has(claveButaca(r.fila, r.numero)) && r.tipo_butaca === 'vip');
  }

  agotada(): boolean {
    const reservas = this.data.reservas().filter((r) => r.funcion_id === this.funcionId);
    return reservas.length > 0 && reservas.every((r) => r.estado === 'ocupada');
  }

  toggle(clave: string): void {
    const nuevo = new Set(this.mias());
    if (nuevo.has(clave)) {
      nuevo.delete(clave);
      this.data.liberarButacas(this.funcionId, [clave]);
    } else {
      const [fila, numero] = clave.split('-');
      this.data.seleccionarButacas(this.funcionId, [clave], this.auth.usuario()?.id ?? null, Number(this.data.config('minutos_bloqueo', '8')));
      nuevo.add(clave);
    }
    this.mias.set(nuevo);
  }

  continuar(): void {
    void this.router.navigate(['/checkout', this.funcionId], {
      queryParams: { butacas: [...this.mias()].join(','), anonimo: this.auth.autenticado() ? null : '1' },
    });
  }

  listaEspera(): void {
    const usuario = this.auth.usuario();
    if (!usuario) return;
    const resultado = this.data.entrarListaEspera(this.funcionId, usuario.id);
    if (resultado.ok) this.avisos.ok(resultado.mensaje);
    else this.avisos.error(resultado.mensaje);
  }
}
