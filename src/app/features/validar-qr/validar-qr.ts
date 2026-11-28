import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CineDataService } from '../../core/data.service';
import { Compra } from '../../core/models';
import { PdfService } from '../../core/pdf.service';

@Component({
  selector: 'app-validar-qr',
  imports: [RouterLink],
  template: `
    <section class="page">
      <div class="cardValidar">
        <h1>Validación de entrada</h1>
        @if (!codigo) {
          <p class="muted">No se recibió ningún código. Escaneá el QR de tu entrada.</p>
        } @else {
          <p class="muted">Código: {{ codigo }}</p>
          @if (compra(); as c) {
            <div class="card">
              <p><strong>Película:</strong> {{ titulo(c) }}</p>
              <p><strong>Función:</strong> {{ inicio(c) }}</p>
              <p><strong>Butacas:</strong> {{ (c.butacas ?? []).join(', ') }}</p>
              <p><strong>Estado:</strong> {{ c.estado }}</p>
              <p>Ingreso: {{ c.qr_cine_usado ? 'USADO' : 'DISPONIBLE' }} · Candy: {{ c.qr_candy_usado ? 'USADO' : 'DISPONIBLE' }}</p>
              <button class="btn" (click)="validar('cine')">Validar ingreso</button>
              <button class="btn gold" (click)="validar('candy')">Validar candy bar</button>
              <button class="btn ghost" (click)="descargar(c)">Descargar PDF</button>
            </div>
          } @else {
            <p class="error">No encontramos una compra con ese código.</p>
          }
          @if (resultado(); as r) { <p [class]="r.ok ? 'ok' : 'error'">{{ r.mensaje }}</p> }
        }
        <a routerLink="/">Volver a cartelera</a>
      </div>
    </section>
  `,
  styles: `
    .cardValidar { max-width: 560px; margin: 24px auto; }
    .ok { color: var(--ok); } .error { color: var(--danger); }
    .card { display: grid; gap: 6px; margin: 12px 0; }
    button { margin: 4px 4px 4px 0; }
  `,
})
export class ValidarQr {
  private readonly ruta = inject(ActivatedRoute);
  private readonly data = inject(CineDataService);
  private readonly pdf = inject(PdfService);

  readonly codigo = this.ruta.snapshot.queryParamMap.get('codigo') ?? '';
  readonly compra = signal<Compra | undefined>(this.data.compras().find((c) => c.codigo_qr === this.codigo));
  readonly resultado = signal<{ ok: boolean; mensaje: string } | null>(null);

  titulo(c: Compra): string {
    const f = this.data.funcion(c.funcion_id);
    return this.data.pelicula(f?.pelicula_id ?? '')?.titulo ?? '-';
  }

  inicio(c: Compra): string {
    const f = this.data.funcion(c.funcion_id);
    return f ? new Date(f.fecha_hora_inicio).toLocaleString('es-AR') : '-';
  }

  validar(tipo: 'cine' | 'candy'): void {
    const resultado = this.data.validarQR(this.codigo, tipo);
    this.resultado.set({ ok: resultado.ok, mensaje: resultado.mensaje });
  }

  async descargar(c: Compra): Promise<void> {
    const f = this.data.funcion(c.funcion_id);
    await this.pdf.entrada(c, f, this.data.pelicula(f?.pelicula_id ?? ''), this.data.salas().find((s) => s.id === f?.sala_id)?.nombre ?? '-');
  }
}
