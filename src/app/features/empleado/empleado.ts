import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BarcodeFormat } from '@zxing/library';
import { ZXingScannerModule } from '@zxing/ngx-scanner';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CineDataService } from '../../core/data.service';
import { Compra, Funcion } from '../../core/models';
import { NotificationService } from '../../core/notification.service';

@Component({
  selector: 'app-empleado',
  imports: [ZXingScannerModule, FormsModule, RouterLink],
  template: `
    <section class="page">
      <h1>Validación de entradas</h1>
      <p class="muted">Escaneá el QR con la cámara o ingresá el código manualmente.</p>

      <div class="tabs">
        <button class="btn" [class.ghost]="tipo() !== 'cine'" (click)="tipo.set('cine')">Ingreso a sala</button>
        <button class="btn gold" [class.ghost]="tipo() !== 'candy'" (click)="tipo.set('candy')">Entrega Candy Bar</button>
      </div>

      <div class="grid">
        <div class="card">
          <h2>Cámara</h2>
          <zxing-scanner [formats]="formatos" (scanComplete)="alEscanear($event)"></zxing-scanner>
        </div>
        <div class="card">
          <h2>Código manual</h2>
          <input class="input" [(ngModel)]="codigo" placeholder="UUID del QR" />
          <button class="btn" (click)="validarCodigo()">Validar {{ tipo() === 'cine' ? 'ingreso' : 'candy' }}</button>
          @if (resultado(); as r) {
            <p [class]="r.ok ? 'ok' : 'error'">{{ r.mensaje }}</p>
          }
          @if (compra(); as c) {
            <div class="detalle">
              <p><strong>Función:</strong> {{ datosFuncion(c) }}</p>
              <p><strong>Butacas:</strong> {{ (c.butacas ?? []).join(', ') }}</p>
              <p>Ingreso: {{ c.qr_cine_usado ? 'USADO' : 'DISPONIBLE' }} · Candy: {{ c.qr_candy_usado ? 'USADO' : 'DISPONIBLE' }}</p>
            </div>
          }
          <p class="muted">Últimos códigos: {{ historial().join(', ') || '-' }}</p>
          <a routerLink="/validar-qr">Abrir vista pública de validación</a>
        </div>
      </div>
    </section>
  `,
  styles: `
    .tabs { display: flex; gap: 8px; margin-bottom: 16px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    zxing-scanner { width: 100%; max-height: 340px; }
    .detalle { background: #0e1220; padding: 10px; border-radius: 8px; }
    .ok { color: var(--ok); } .error { color: var(--danger); }
    @media (max-width: 800px) { .grid { grid-template-columns: 1fr; } }
  `,
})
export class Empleado {
  private readonly data = inject(CineDataService);
  private readonly avisos = inject(NotificationService);
  private readonly ruta = inject(ActivatedRoute);

  readonly formatos = [BarcodeFormat.QR_CODE];
  readonly tipo = signal<'cine' | 'candy'>('cine');
  readonly resultado = signal<{ ok: boolean; mensaje: string } | null>(null);
  readonly compra = signal<Compra | null>(null);
  readonly historial = signal<string[]>([]);
  codigo = '';

  constructor() {
    const codigoInicial = this.ruta.snapshot.queryParamMap.get('codigo');
    if (codigoInicial) this.codigo = codigoInicial;
  }

  alEscanear(resultado: { getText: () => string }): void {
    const texto = resultado.getText();
    const extraido = texto.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0] ?? texto;
    this.codigo = extraido;
    this.validarCodigo();
  }

  validarCodigo(): void {
    const codigo = this.codigo.trim();
    if (!codigo) return;
    const resultado = this.data.validarQR(codigo, this.tipo());
    this.resultado.set({ ok: resultado.ok, mensaje: resultado.mensaje });
    this.compra.set(resultado.compra ?? this.data.compras().find((c) => c.codigo_qr === codigo) ?? null);
    this.historial.update((a) => [codigo, ...a].slice(0, 5));
    if (resultado.ok) this.avisos.ok(resultado.mensaje);
    else this.avisos.error(resultado.mensaje);
  }

  datosFuncion(c: Compra): string {
    const f: Funcion | undefined = this.data.funcion(c.funcion_id);
    return f ? `${new Date(f.fecha_hora_inicio).toLocaleString('es-AR')} - Sala ${f.sala_id}` : '-';
  }
}
