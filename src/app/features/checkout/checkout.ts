import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CineDataService } from '../../core/data.service';
import { Compra, ItemCandy } from '../../core/models';
import { NotificationService } from '../../core/notification.service';
import { PdfService } from '../../core/pdf.service';
import { calcularDesglose, puedeComprarPorEdad } from '../../core/utils/pricing';

interface LineaCandy {
  id: string;
  nombre: string;
  precio: number;
  cantidad: number;
  categoria: string;
  costoPuntos: number | null;
  combo: boolean;
  canjeado: boolean;
}

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="page">
      <a routerLink="/" class="volver">← Volver</a>
      <h1>Finalizar compra</h1>

      @if (pelicula; as p) {
        <div class="card">
          <strong>{{ p.titulo }}</strong> · {{ funcionInicio() }} · Sala {{ salaNombre() }}
          <p class="muted">Butacas: {{ butacas().join(', ') }}</p>
          @if (!puedeComprar()) { <p class="alerta">No cumplís la edad requerida para esta película.</p> }
          @if (p.clasificacion_edad !== 'ATP' && !auth.autenticado()) {
            <p class="alerta">Requiere acompañamiento de un adulto responsable. Se imprimirá en la entrada.</p>
          }
        </div>

        @if (combos().length) {
          <h2>Combos destacados</h2>
          <div class="grid combos">
            @for (c of combos(); track c.id) {
              <div class="card">
                <h3>{{ c.nombre }}</h3>
                <p class="muted">{{ c.descripcion }}</p>
                <strong>\${{ c.precio_fijo }}</strong>
                <button class="btn ghost" (click)="agregarCombo(c)">Agregar</button>
              </div>
            }
          </div>
        }

        <h2>Candy Bar</h2>
        <div class="card">
          @for (categoria of categorias(); track categoria) {
            <h3>{{ categoria }}</h3>
            <div class="grid productos">
              @for (p of candyDe(categoria); track p.id) {
                <div class="producto">
                  <span>{{ p.nombre }}</span>
                  <span class="muted">\${{ p.precio }}</span>
                  <button class="btn ghost" (click)="agregarProducto(p.id)">+</button>
                  @if (p.costo_puntos !== null && auth.autenticado()) {
                    <button class="btn gold" (click)="canjear(p.id)">Canjear {{ p.costo_puntos }} pts</button>
                  }
                </div>
              }
            </div>
          }
        </div>

        @if (carrito().length) {
          <h2>Tu candy</h2>
          <div class="card">
            @for (linea of carrito(); track linea.id) {
              <div class="row">
                <span>{{ linea.cantidad }} x {{ linea.nombre }}</span>
                <span>\${{ linea.canjeado ? 0 : linea.precio * linea.cantidad }}</span>
                <button class="btn ghost" (click)="quitar(linea.id)">-</button>
              </div>
            }
          </div>
        }

        <h2>Descuentos y pago</h2>
        <div class="card pago">
          <div class="row">
            <input class="input cupon" placeholder="Código de cupón" [value]="cupon()" (input)="cupon.set($any($event.target).value)" />
            <button class="btn ghost" (click)="aplicarCupon()">Aplicar</button>
          </div>
          @if (descuentoPorcentaje() > 0) { <span class="badge ok">{{ descuentoPorcentaje() }}% de descuento</span> }

          @if (auth.autenticado()) {
            <label class="row">Crédito a favor (disponible \${{ auth.usuario()?.credito ?? 0 }})
              <input class="input credito" type="number" min="0" [value]="credito()" (input)="credito.set(+$any($event.target).value)" />
            </label>
          }

          <form [formGroup]="pago" (ngSubmit)="confirmar()">
            <select class="input" formControlName="metodo">
              <option>Tarjeta de credito</option>
              <option>Tarjeta de debito</option>
              <option>Mercado Pago</option>
              <option>Transferencia</option>
            </select>
            @if (esTarjeta()) {
              <input class="input" formControlName="numero" placeholder="Número de tarjeta (16 dígitos)" />
              <div class="row">
                <input class="input" formControlName="vencimiento" placeholder="MM/AA" />
                <input class="input" formControlName="cvv" placeholder="CVV" />
                <select class="input" formControlName="cuotas">
                  <option value="1">1 cuota</option><option value="3">3 cuotas</option><option value="6">6 cuotas</option>
                </select>
              </div>
            }
            <div class="desglose">
              <div><span>Entradas</span><strong>\${{ desglose().subtotalEntradas }}</strong></div>
              @if (desglose().recargoVip) { <div><span>Recargo VIP</span><strong>\${{ desglose().recargoVip }}</strong></div> }
              <div><span>Candy Bar</span><strong>\${{ desglose().subtotalCandy }}</strong></div>
              <div><span>Descuento</span><strong>-\${{ desglose().descuento }}</strong></div>
              <div><span>Crédito aplicado</span><strong>-\${{ desglose().credito }}</strong></div>
              <div class="total"><span>Total final</span><strong>\${{ desglose().total }}</strong></div>
            </div>
            <button class="btn" type="submit" [disabled]="!formularioValido() || !puedeComprar() || !butacas().length">Pagar y generar entrada</button>
          </form>
        </div>

        @if (entrada(); as e) {
          <div class="card entrada">
            <h2>Compra confirmada</h2>
            <p>Código QR: {{ e.codigo_qr }}</p>
            <p class="muted">También podés escanearlo desde tu celular para validar la entrada.</p>
            <button class="btn" (click)="descargar()">Descargar PDF</button>
            <a class="btn ghost" [href]="urlQR(e)" target="_blank">Abrir validación</a>
          </div>
        }
      }
    </section>
  `,
  styles: `
    .volver { display: inline-block; margin-bottom: 12px; }
    .grid.combos { grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
    .grid.productos { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
    .producto { display: grid; gap: 4px; padding: 8px; border-bottom: 1px solid #2a3150; }
    .pago form { display: grid; gap: 10px; margin-top: 14px; }
    .cupon { max-width: 260px; }
    .credito { max-width: 160px; }
    .desglose { display: grid; gap: 6px; background: #0e1220; padding: 14px; border-radius: 10px; }
    .desglose div { display: flex; justify-content: space-between; }
    .desglose .total { border-top: 1px solid #333b5c; padding-top: 8px; font-size: 18px; color: var(--gold); }
    .alerta { color: var(--warn); }
    .badge.ok { background: var(--ok); color: #06281a; }
    @media (max-width: 700px) { .fila { grid-template-columns: 1fr; } }
  `,
})
export class Checkout {
  private readonly ruta = inject(ActivatedRoute);
  readonly data = inject(CineDataService);
  readonly auth = inject(AuthService);
  private readonly avisos = inject(NotificationService);
  private readonly pdf = inject(PdfService);

  readonly funcionId = this.ruta.snapshot.paramMap.get('funcionId') ?? '';
  readonly butacas = signal<string[]>((this.ruta.snapshot.queryParamMap.get('butacas') ?? '').split(',').filter(Boolean));
  readonly carrito = signal<LineaCandy[]>([]);
  readonly cupon = signal('');
  readonly descuentoPorcentaje = signal(0);
  readonly credito = signal(0);
  readonly entrada = signal<Compra | null>(null);

  readonly pago = new FormGroup({
    metodo: new FormControl('Tarjeta de credito', { nonNullable: true }),
    numero: new FormControl('', { nonNullable: true }),
    vencimiento: new FormControl('', { nonNullable: true }),
    cvv: new FormControl('', { nonNullable: true }),
    cuotas: new FormControl('1', { nonNullable: true }),
  });

  readonly pelicula = this.data.pelicula(this.data.funcion(this.funcionId)?.pelicula_id ?? '');

  readonly desglose = computed(() => {
    const p = this.pelicula;
    const vip = this.butacas().filter((b) => ['R', 'S', 'T'].includes(b.charAt(0))).length;
    return calcularDesglose({
      pelicula: p ?? { ...this.data.peliculas()[0], precio_regular: 0 },
      cantidadButacas: this.butacas().length,
      cantidadVip: vip,
      recargoVip: Number(this.data.config('recargo_vip', '1500')),
      items: this.carrito().map((l) => ({ nombre: l.nombre, cantidad: l.cantidad, precio_unitario: l.precio, subtotal: l.canjeado ? 0 : l.precio * l.cantidad })),
      porcentajeDescuento: this.descuentoPorcentaje(),
      credito: this.credito(),
      esAnonimo: !this.auth.autenticado(),
    });
  });

  combos() { return this.data.combos().filter((c) => c.activo && c.destacado); }
  categorias() { return [...new Set(this.data.candy().filter((c) => c.activo).map((c) => c.categoria))]; }
  candyDe(categoria: string) { return this.data.candy().filter((c) => c.activo && c.categoria === categoria); }
  esTarjeta() { const m = this.pago.controls.metodo.value; return m.startsWith('Tarjeta'); }

  formularioValido(): boolean {
    if (!this.esTarjeta()) return true;
    const { numero, vencimiento, cvv } = this.pago.getRawValue();
    return /^\d{16}$/.test(numero) && /^\d{2}\/\d{2}$/.test(vencimiento) && /^\d{3,4}$/.test(cvv);
  }

  funcionInicio(): string {
    const f = this.data.funcion(this.funcionId);
    return f ? new Date(f.fecha_hora_inicio).toLocaleString('es-AR') : '-';
  }

  salaNombre(): string {
    return this.data.salas().find((s) => s.id === this.data.funcion(this.funcionId)?.sala_id)?.nombre ?? '-';
  }

  puedeComprar(): boolean {
    const usuario = this.auth.usuario();
    if (!this.pelicula) return false;
    if (!usuario) return true;
    return puedeComprarPorEdad(usuario.fecha_nacimiento, this.pelicula.clasificacion_edad);
  }

  agregarProducto(id: string): void {
    const producto = this.data.candy().find((c) => c.id === id);
    if (!producto) return;
    this.carrito.update((actual) => {
      const existente = actual.find((l) => l.id === id);
      if (existente) return actual.map((l) => l.id === id ? { ...l, cantidad: l.cantidad + 1 } : l);
      return [...actual, { id, nombre: producto.nombre, precio: producto.precio, cantidad: 1, categoria: producto.categoria, costoPuntos: producto.costo_puntos, combo: false, canjeado: false }];
    });
  }

  agregarCombo(combo: import('../../core/models').Combo): void {
    this.carrito.update((actual) => {
      const existente = actual.find((l) => l.id === combo.id);
      if (existente) return actual.map((l) => l.id === combo.id ? { ...l, cantidad: l.cantidad + 1 } : l);
      return [...actual, { id: combo.id, nombre: combo.nombre, precio: combo.precio_fijo, cantidad: 1, categoria: 'Combos', costoPuntos: null, combo: true, canjeado: false }];
    });
  }

  canjear(id: string): void {
    const usuario = this.auth.usuario();
    const linea = this.carrito().find((l) => l.id === id);
    if (!usuario || !linea?.costoPuntos) return;
    if (usuario.puntos < linea.costoPuntos) {
      this.avisos.error('No tenés puntos suficientes');
      return;
    }
    this.carrito.update((actual) => actual.map((l) => l.id === id ? { ...l, canjeado: true } : l));
    this.auth.actualizarSesion({ puntos: usuario.puntos - linea.costoPuntos });
    this.avisos.ok(`Canjeaste ${linea.costoPuntos} puntos`);
  }

  quitar(id: string): void {
    this.carrito.update((actual) => actual
      .map((l) => l.id === id ? { ...l, cantidad: l.cantidad - 1 } : l)
      .filter((l) => l.cantidad > 0));
  }

  aplicarCupon(): void {
    const codigo = this.cupon().trim().toUpperCase();
    const cupon = this.data.cupones().find((c) => c.codigo === codigo && c.activo);
    if (!cupon) { this.avisos.error('Cupón inválido'); return; }
    const usuario = this.auth.usuario();
    if (codigo === 'BIENVENIDA20' && (!usuario || usuario.bienvenidaUsado)) {
      this.avisos.error('El cupón de bienvenida solo se usa una vez');
      return;
    }
    if (cupon.solo_mayores_50 && (!usuario || new Date().getFullYear() - new Date(usuario.fecha_nacimiento).getFullYear() < 50)) {
      this.avisos.error('Este cupón es solo para mayores de 50 años');
      return;
    }
    this.descuentoPorcentaje.set(cupon.porcentaje_descuento);
    this.avisos.ok(`Cupón ${codigo} aplicado`);
  }

  async confirmar(): Promise<void> {
    if (!this.formularioValido() || !this.butacas().length || !this.pelicula) return;
    const usuario = this.auth.usuario();
    const desglose = this.desglose();
    const items: ItemCandy[] = this.carrito().map((l) => ({
      producto_id: l.combo ? undefined : l.id,
      combo_id: l.combo ? l.id : undefined,
      nombre: l.nombre,
      cantidad: l.cantidad,
      precio_unitario: l.precio,
      subtotal: l.canjeado ? 0 : l.precio * l.cantidad,
    }));

    const compra = await this.data.crearCompra({
      usuarioId: usuario?.id ?? null,
      funcionId: this.funcionId,
      butacas: this.butacas().map((b) => {
        const [fila, numero] = b.split('-');
        return { fila, numero: Number(numero) };
      }),
      candy: items,
      subtotal: desglose.subtotalEntradas + desglose.recargoVip + desglose.subtotalCandy,
      descuento: desglose.descuento,
      credito: desglose.credito,
      total: desglose.total,
      metodo: this.pago.controls.metodo.value,
      puntos: desglose.puntosGanados,
    });

    if (usuario) {
      this.auth.actualizarSesion({
        puntos: usuario.puntos - this.carrito().filter((l) => l.canjeado).reduce((a, l) => a + (l.costoPuntos ?? 0), 0) + desglose.puntosGanados,
        credito: Math.max(0, usuario.credito - desglose.credito),
        bienvenidaUsado: this.cupon() === 'BIENVENIDA20' ? true : usuario.bienvenidaUsado,
      });
    }

    this.entrada.set(compra);
    this.avisos.ok('Compra confirmada. Descargá tu entrada.');
  }

  async descargar(): Promise<void> {
    const compra = this.entrada();
    if (!compra) return;
    await this.pdf.entrada(
      compra,
      this.data.funcion(this.funcionId),
      this.pelicula,
      this.salaNombre(),
    );
  }

  urlQR(compra: Compra): string {
    return `/validar-qr?codigo=${compra.codigo_qr}`;
  }
}
