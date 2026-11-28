import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChartData } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { AuthService } from '../../core/auth.service';
import { CineDataService } from '../../core/data.service';
import { NotificationService } from '../../core/notification.service';
import { PdfService } from '../../core/pdf.service';
import { Permiso } from '../../core/models';

type Tab = 'funciones' | 'peliculas' | 'candy' | 'cupones' | 'roles' | 'propuestas' | 'reportes' | 'logs' | 'config';

@Component({
  selector: 'app-admin',
  imports: [DatePipe, FormsModule, BaseChartDirective],
  template: `
    <section class="page">
      <h1>Panel de administración</h1>
      <p class="muted">{{ auth.usuario()?.email }} · {{ auth.usuario()?.rol }}</p>

      <nav class="tabs">
        @for (t of tabsVisibles(); track t.clave) {
          <button class="btn ghost" [class.activo]="tab() === t.clave" (click)="tab.set(t.clave)">{{ t.etiqueta }}</button>
        }
      </nav>

      @switch (tab()) {
        @case ('funciones') {
          <div class="card">
            <h2>Programar función</h2>
            <div class="row">
              <select class="input" [(ngModel)]="peliculaId">
                @for (p of data.peliculas(); track p.id) { <option [value]="p.id">{{ p.titulo }}</option> }
              </select>
              <input class="input" type="datetime-local" [(ngModel)]="inicio" />
              <select class="input" [(ngModel)]="formato">
                <option>2D</option><option>3D</option><option>4D</option><option>5D</option>
              </select>
              <select class="input" [(ngModel)]="idioma">
                <option>Castellano</option><option>Subtitulada</option>
              </select>
              <button class="btn" (click)="programar()">Programar (asignación automática)</button>
            </div>
            <p class="muted">Se aplica el buffer de 30 minutos entre funciones de una misma sala.</p>
          </div>

          <h2>Funciones programadas</h2>
          <div class="card">
            <table>
              <thead><tr><th>Película</th><th>Inicio</th><th>Sala</th><th>Formato</th><th>Estado</th><th></th></tr></thead>
              <tbody>
                @for (f of data.funciones(); track f.id) {
                  <tr>
                    <td>{{ titulo(f.pelicula_id) }}</td>
                    <td>{{ f.fecha_hora_inicio | date:'dd/MM HH:mm' }}</td>
                    <td>{{ f.sala_id }}</td>
                    <td>{{ f.formato }}</td>
                    <td><span class="badge" [class.danger]="f.estado === 'cancelada'">{{ f.estado }}</span></td>
                    <td>
                      @if (f.estado !== 'cancelada') {
                        <button class="btn ghost" (click)="cancelarFuncion(f.id)">Cancelar atómicamente</button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

        @case ('peliculas') {
          <div class="card">
            <h2>Películas</h2>
            <div class="row">
              <input class="input" [(ngModel)]="nuevaPelicula.titulo" placeholder="Título" />
              <input class="input" [(ngModel)]="nuevaPelicula.sinopsis" placeholder="Sinopsis" />
              <input class="input" type="number" [(ngModel)]="nuevaPelicula.duracion" placeholder="Duración" />
              <input class="input" type="number" [(ngModel)]="nuevaPelicula.precio" placeholder="Precio" />
              <select class="input" [(ngModel)]="nuevaPelicula.clasificacion">
                <option>ATP</option><option>+13</option><option>+18</option>
              </select>
              <button class="btn" (click)="crearPelicula()">Crear</button>
            </div>
          </div>
          <div class="card">
            @for (p of data.peliculas(); track p.id) {
              <div class="row fila">
                <strong>{{ p.titulo }}</strong>
                <span class="badge">{{ p.clasificacion_edad }}</span>
                <span>\${{ p.precio_regular }}</span>
                @if (p.tiene_preventa) { <span class="badge blue">Preventa \${{ p.precio_preventa }}</span> }
                <button class="btn ghost" (click)="togglePelicula(p.id)">{{ p.activa ? 'Desactivar' : 'Activar' }}</button>
              </div>
            }
          </div>
        }

        @case ('candy') {
          <div class="card">
            <h2>Producto Candy</h2>
            <div class="row">
              <input class="input" [(ngModel)]="candyForm.nombre" placeholder="Nombre" />
              <input class="input" [(ngModel)]="candyForm.categoria" placeholder="Categoría" />
              <input class="input" type="number" [(ngModel)]="candyForm.precio" placeholder="Precio" />
              <input class="input" type="number" [(ngModel)]="candyForm.puntos" placeholder="Costo en puntos" />
              <button class="btn" (click)="crearCandy()">Agregar</button>
            </div>
            <h3>Combos</h3>
            <div class="row">
              <input class="input" [(ngModel)]="comboForm.nombre" placeholder="Nombre combo" />
              <input class="input" [(ngModel)]="comboForm.descripcion" placeholder="Descripción" />
              <input class="input" type="number" [(ngModel)]="comboForm.precio" placeholder="Precio fijo" />
              <button class="btn" (click)="crearCombo()">Agregar combo</button>
            </div>
          </div>
        }

        @case ('cupones') {
          <div class="card">
            <h2>Cupones</h2>
            <div class="row">
              <input class="input" [(ngModel)]="cuponForm.codigo" placeholder="Código" />
              <input class="input" type="number" [(ngModel)]="cuponForm.porcentaje" placeholder="%" />
              <label><input type="checkbox" [(ngModel)]="cuponForm.mayores50" /> Solo mayores de 50</label>
              <button class="btn" (click)="crearCupon()">Crear</button>
            </div>
            @for (c of data.cupones(); track c.id) {
              <div class="row fila"><strong>{{ c.codigo }}</strong><span>{{ c.porcentaje_descuento }}%</span></div>
            }
            <h3>Configuración</h3>
            @for (entrada of configuracion(); track entrada.clave) {
              <label class="row">{{ entrada.clave }}
                <input class="input corto" [value]="entrada.valor" (change)="cambiarConfig(entrada.clave, $any($event.target).value)" />
              </label>
            }
          </div>
        }

        @case ('roles') {
          <div class="card">
            <h2>Roles granulares</h2>
            <div class="row">
              <input class="input" [(ngModel)]="nombreRol" placeholder="Nombre del rol" />
              <button class="btn" (click)="crearRol()">Crear rol</button>
            </div>
            <div class="permisos">
              @for (p of permisosDisponibles; track p) {
                <label><input type="checkbox" [(ngModel)]="permisosNuevos[p]" /> {{ p }}</label>
              }
            </div>
            @for (r of data.roles(); track r.id) {
              <div class="fila">
                <strong>{{ r.nombre }}</strong>
                <span class="muted">{{ llavesPermisos(r.permisos) }}</span>
              </div>
            }
          </div>
        }

        @case ('propuestas') {
          <div class="card">
            <h2>Propuestas de clientes</h2>
            @for (p of pendientes(); track p.id) {
              <div class="fila">
                <strong>{{ p.titulo }}</strong>
                <p>{{ p.descripcion }} — {{ p.motivo }}</p>
                <div class="row">
                  <button class="btn ok" (click)="aceptar(p.id, p.titulo, p.descripcion)">Aceptar y crear película</button>
                  <button class="btn ghost" (click)="rechazar(p.id)">Rechazar</button>
                </div>
              </div>
            } @empty { <p class="muted">No hay propuestas pendientes.</p> }
          </div>
        }

        @case ('reportes') {
          <div class="card">
            <h2>Facturación por película</h2>
            <canvas baseChart [data]="chartData()" type="bar"></canvas>
            <div class="row">
              <button class="btn" (click)="exportar('pdf')">Exportar PDF</button>
              <button class="btn ghost" (click)="exportar('xlsx')">Exportar Excel</button>
            </div>
            <p class="muted">Total facturado: \${{ totalFacturado() }} · Entradas: {{ totalEntradas() }}</p>
          </div>
        }

        @case ('logs') {
          <div class="card">
            <h2>Log de actividad</h2>
            <table>
              <thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr></thead>
              <tbody>
                @for (l of data.logs(); track l.id) {
                  <tr><td>{{ l.created_at | date:'dd/MM HH:mm' }}</td><td>{{ l.usuario_email }}</td><td>{{ l.accion }}</td><td>{{ l.detalle }}</td></tr>
                }
              </tbody>
            </table>
          </div>
        }

        @case ('config') {
          <div class="card">
            <h2>Configuración general</h2>
            @for (entrada of configuracion(); track entrada.clave) {
              <label class="row">{{ entrada.clave }}
                <input class="input corto" [value]="entrada.valor" (change)="cambiarConfig(entrada.clave, $any($event.target).value)" />
              </label>
            }
          </div>
        }
      }
    </section>
  `,
  styles: `
    .tabs { display: flex; flex-wrap: wrap; gap: 6px; margin: 16px 0; }
    .btn.activo { outline: 2px solid #fff; }
    .fila { justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #2a3150; }
    .permisos { display: flex; flex-wrap: wrap; gap: 12px; margin: 12px 0; }
    .corto { max-width: 130px; }
    canvas { max-height: 320px; }
  `,
})
export class Admin {
  readonly auth = inject(AuthService);
  readonly data = inject(CineDataService);
  private readonly avisos = inject(NotificationService);
  private readonly pdf = inject(PdfService);

  readonly tab = signal<Tab>('funciones');
  readonly permisosDisponibles: Permiso[] = ['reportes', 'peliculas', 'funciones', 'candy', 'roles', 'validar_qr', 'compras', 'resenas', 'propuestas', 'perfil'];
  readonly permisosNuevos: Record<string, boolean> = {};
  nombreRol = '';

  peliculaId = '';
  inicio = '';
  formato = '2D';
  idioma = 'Castellano';
  nuevaPelicula = { titulo: '', sinopsis: '', duracion: 120, precio: 6000, clasificacion: 'ATP' };
  candyForm = { nombre: '', categoria: 'Pochoclos', precio: 3000, puntos: 200 };
  comboForm = { nombre: '', descripcion: '', precio: 9900 };
  cuponForm = { codigo: '', porcentaje: 10, mayores50: false };

  readonly tabsVisibles = computed(() => {
    const opciones: Array<{ clave: Tab; etiqueta: string; permiso: Permiso }> = [
      { clave: 'funciones', etiqueta: 'Funciones', permiso: 'funciones' },
      { clave: 'peliculas', etiqueta: 'Películas', permiso: 'peliculas' },
      { clave: 'candy', etiqueta: 'Candy y combos', permiso: 'candy' },
      { clave: 'cupones', etiqueta: 'Cupones', permiso: 'candy' },
      { clave: 'roles', etiqueta: 'Roles', permiso: 'roles' },
      { clave: 'propuestas', etiqueta: 'Propuestas', permiso: 'propuestas' },
      { clave: 'reportes', etiqueta: 'Reportes', permiso: 'reportes' },
      { clave: 'logs', etiqueta: 'Auditoría', permiso: 'reportes' },
      { clave: 'config', etiqueta: 'Configuración', permiso: 'funciones' },
    ];
    return opciones.filter((o) => this.auth.tienePermiso(o.permiso)).map(({ clave, etiqueta }) => ({ clave, etiqueta }));
  });

  constructor() {
    if (!this.auth.tienePermiso('funciones') && this.auth.tienePermiso('reportes')) this.tab.set('reportes');
  }

  readonly chartData = computed<ChartData<'bar'>>(() => {
    const etiquetas: string[] = [];
    const valores: number[] = [];
    for (const p of this.data.peliculas().filter((x) => !x.es_estreno_proximo)) {
      const total = this.data.compras()
        .filter((c) => c.estado === 'completada' && this.data.funcion(c.funcion_id)?.pelicula_id === p.id)
        .reduce((a, c) => a + c.total_pagado, 0);
      etiquetas.push(p.titulo);
      valores.push(total);
    }
    return { labels: etiquetas, datasets: [{ label: 'Facturación ($)', data: valores }] };
  });

  configuracion() {
    return Object.entries(this.data.configuracion()).map(([clave, valor]) => ({ clave, valor }));
  }

  titulo(id: string): string {
    return this.data.pelicula(id)?.titulo ?? '-';
  }

  pendientes() {
    return this.data.propuestas().filter((p) => p.estado === 'pendiente');
  }

  programar(): void {
    if (!this.peliculaId || !this.inicio) { this.avisos.error('Completá película e inicio'); return; }
    const resultado = this.data.programarFuncion({
      peliculaId: this.peliculaId,
      inicio: new Date(this.inicio).toISOString(),
      formato: this.formato,
      idioma: this.idioma,
    });
    if (resultado.ok) this.avisos.ok(resultado.mensaje);
    else this.avisos.error(resultado.mensaje);
  }

  cancelarFuncion(id: string): void {
    const resultado = this.data.cancelarFuncion(id, this.auth.usuario()?.email ?? 'admin@cine.com');
    if (resultado.ok) this.avisos.ok(resultado.mensaje);
    else this.avisos.error(resultado.mensaje);
  }

  togglePelicula(id: string): void {
    const p = this.data.pelicula(id);
    if (!p) return;
    p.activa = !p.activa;
    this.data.peliculas.update((a) => [...a]);
    this.avisos.ok('Estado actualizado');
  }

  crearPelicula(titulo?: string, sinopsis?: string): void {
    const datos = titulo ? { titulo, sinopsis: sinopsis ?? '' } : this.nuevaPelicula;
    if (!datos.titulo) { this.avisos.error('Ingresá un título'); return; }
    this.data.agregarPelicula({
      id: crypto.randomUUID(),
      titulo: datos.titulo,
      sinopsis: 'sinopsis' in datos ? datos.sinopsis : '',
      duracion_minutos: 'duracion' in datos ? datos.duracion : 120,
      imagen_url: '',
      clasificacion_edad: 'ATP',
      es_estreno_proximo: false,
      fecha_estreno: new Date().toISOString(),
      tiene_preventa: false,
      precio_preventa: null,
      precio_regular: 'precio' in datos ? datos.precio : 6000,
      activa: true,
      generos: [],
      vendidas: 0,
      promedio: 0,
    });
    this.avisos.ok('Película creada');
    this.nuevaPelicula = { titulo: '', sinopsis: '', duracion: 120, precio: 6000, clasificacion: 'ATP' };
  }

  crearCandy(): void {
    if (!this.candyForm.nombre) return;
    this.data.agregarProducto({
      id: crypto.randomUUID(), nombre: this.candyForm.nombre, categoria: this.candyForm.categoria,
      precio: this.candyForm.precio, costo_puntos: this.candyForm.puntos, activo: true,
    });
    this.candyForm = { nombre: '', categoria: 'Pochoclos', precio: 3000, puntos: 200 };
  }

  crearCombo(): void {
    if (!this.comboForm.nombre) return;
    this.data.agregarCombo({
      id: crypto.randomUUID(), nombre: this.comboForm.nombre, descripcion: this.comboForm.descripcion,
      precio_fijo: this.comboForm.precio, destacado: true, activo: true,
    });
    this.comboForm = { nombre: '', descripcion: '', precio: 9900 };
  }

  crearCupon(): void {
    if (!this.cuponForm.codigo) return;
    this.data.agregarCupon({
      id: crypto.randomUUID(), codigo: this.cuponForm.codigo.toUpperCase(),
      porcentaje_descuento: this.cuponForm.porcentaje, solo_mayores_50: this.cuponForm.mayores50, activo: true,
    });
    this.cuponForm = { codigo: '', porcentaje: 10, mayores50: false };
  }

  crearRol(): void {
    if (!this.nombreRol) return;
    this.data.crearRol(this.nombreRol, { ...this.permisosNuevos });
    this.nombreRol = '';
  }

  llavesPermisos(permisos: Record<string, boolean>): string {
    return Object.entries(permisos).filter(([, v]) => v).map(([k]) => k).join(', ');
  }

  aceptar(id: string | undefined, titulo: string, sinopsis: string): void {
    if (!id) return;
    this.data.resolverPropuesta(id, true);
    this.crearPelicula(titulo, sinopsis);
    this.avisos.ok('Propuesta aceptada y película creada');
  }

  rechazar(id: string | undefined): void {
    if (id) this.data.resolverPropuesta(id, false);
  }

  cambiarConfig(clave: string, valor: string): void {
    this.data.actualizarConfig(clave, valor);
    this.avisos.ok('Configuración guardada');
  }

  totalFacturado(): number {
    return this.data.compras().filter((c) => c.estado === 'completada').reduce((a, c) => a + c.total_pagado, 0);
  }

  totalEntradas(): number {
    return this.data.compras().filter((c) => c.estado === 'completada').reduce((a, c) => a + (c.butacas?.length ?? 0), 0);
  }

  async exportar(formato: 'pdf' | 'xlsx'): Promise<void> {
    const filas = this.data.compras().map((c) => [
      c.id.slice(0, 8), this.titulo(this.data.funcion(c.funcion_id)?.pelicula_id ?? ''),
      this.data.funcion(c.funcion_id)?.fecha_hora_inicio?.slice(0, 10) ?? '', c.total_pagado, c.estado,
    ]);
    await this.pdf.reporte('Facturación', ['Compra', 'Película', 'Fecha', 'Total', 'Estado'], filas, formato);
  }
}
