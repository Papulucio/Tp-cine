import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CineDataService } from '../../core/data.service';
import { NotificationService } from '../../core/notification.service';

@Component({
  selector: 'app-proximamente',
  imports: [DatePipe, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page">
      <h1>Próximamente</h1>
      <p class="muted">Activá una alerta y te avisamos cuando se habilite la preventa.</p>

      <div class="grid">
        @for (p of proximas(); track p.id) {
          <article class="card fila">
            <img [src]="p.imagen_url" [alt]="p.titulo" />
            <div>
              <h2>{{ p.titulo }}</h2>
              <p>{{ p.sinopsis }}</p>
              <p class="muted">Estreno: {{ p.fecha_estreno | date:'dd/MM/yyyy' }}</p>
              @if (p.tiene_preventa) {
                <span class="badge blue">Preventa \${{ p.precio_preventa }}</span>
              }
              <div>
                <button class="btn" [disabled]="!auth.autenticado()" (click)="alertar(p.id)">Activar alerta</button>
              </div>
            </div>
          </article>
        } @empty {
          <p class="muted">No hay estrenos programados.</p>
        }
      </div>

      <div class="card propuesta">
        <h2>Proponé una película</h2>
        @if (!auth.autenticado()) {
          <p>Ingresá para enviar propuestas. <a routerLink="/login">Ir al login</a></p>
        } @else {
          <form [formGroup]="form" (ngSubmit)="enviar()">
            <input class="input" formControlName="titulo" placeholder="Título" />
            <textarea class="input" formControlName="descripcion" placeholder="Descripción"></textarea>
            <textarea class="input" formControlName="motivo" placeholder="¿Por qué querés verla?"></textarea>
            <button class="btn" [disabled]="form.invalid">Enviar propuesta</button>
          </form>
          <p class="muted">Podés tener una sola propuesta pendiente a la vez.</p>
        }
      </div>
    </section>
  `,
  styles: `
    .fila { display: grid; grid-template-columns: 140px 1fr; gap: 18px; }
    .fila img { width: 100%; border-radius: 8px; }
    .propuesta { margin-top: 26px; max-width: 700px; }
    form { display: grid; gap: 10px; }
    textarea { min-height: 70px; }
    @media (max-width: 700px) { .fila { grid-template-columns: 1fr; } }
  `,
})
export class Proximamente {
  readonly auth = inject(AuthService);
  private readonly data = inject(CineDataService);
  private readonly avisos = inject(NotificationService);

  readonly form = new FormGroup({
    titulo: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    descripcion: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    motivo: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  proximas() {
    return this.data.peliculas().filter((p) => p.es_estreno_proximo);
  }

  alertar(id: string): void {
    const usuario = this.auth.usuario();
    if (!usuario) return;
    this.data.activarAlerta(id, usuario.id);
    this.avisos.ok('Alerta activada. Te avisaremos cuando se habilite la venta.');
  }

  enviar(): void {
    const usuario = this.auth.usuario();
    if (!usuario || this.form.invalid) return;
    const { titulo, descripcion, motivo } = this.form.getRawValue();
    const resultado = this.data.crearPropuesta(usuario.id, titulo, descripcion, motivo);
    if (resultado.ok) {
      this.avisos.ok(resultado.mensaje);
      this.form.reset();
    } else {
      this.avisos.error(resultado.mensaje);
    }
  }
}
