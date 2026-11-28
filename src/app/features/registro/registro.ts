import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { NotificationService } from '../../core/notification.service';

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="page">
      <div class="card">
        <h1>Crear cuenta</h1>
        <form [formGroup]="form" (ngSubmit)="registrar()">
          <label>Email<input class="input" type="email" formControlName="email" /></label>
          <label>Contraseña<input class="input" type="password" formControlName="password" /></label>
          <div class="row">
            <label>Nombre<input class="input" formControlName="nombre" /></label>
            <label>Apellido<input class="input" formControlName="apellido" /></label>
          </div>
          <label>Fecha de nacimiento
            <div class="row">
              <input class="input corto" type="number" min="1" max="31" placeholder="Día" formControlName="dia" />
              <input class="input corto" type="number" min="1" max="12" placeholder="Mes" formControlName="mes" />
              <input class="input corto" type="number" min="1900" max="2026" placeholder="Año" formControlName="anio" />
            </div>
          </label>
          <div class="row">
            <label>Tipo de sangre<input class="input" formControlName="tipoSangre" /></label>
            <label>Color de ojos<input class="input" formControlName="colorOjos" /></label>
            <label>Días de vacaciones por año<input class="input" type="number" formControlName="diasVacaciones" /></label>
          </div>
          <button class="btn" [disabled]="form.invalid">Registrarme</button>
        </form>
        @if (error()) { <p class="error">{{ error() }}</p> }
        <p><a routerLink="/login">Ya tengo cuenta</a></p>
      </div>
    </section>
  `,
  styles: `
    .card { max-width: 620px; margin: 24px auto; }
    form { display: grid; gap: 12px; }
    label { display: grid; gap: 5px; font-size: 14px; flex: 1; }
    .corto { max-width: 110px; }
    .error { color: var(--danger); }
  `,
})
export class Registro {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly avisos = inject(NotificationService);
  readonly error = signal('');

  readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(6)] }),
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    apellido: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    dia: new FormControl(1, { nonNullable: true, validators: [Validators.required, Validators.min(1), Validators.max(31)] }),
    mes: new FormControl(1, { nonNullable: true, validators: [Validators.required, Validators.min(1), Validators.max(12)] }),
    anio: new FormControl(1990, { nonNullable: true, validators: [Validators.required, Validators.min(1900), Validators.max(2026)] }),
    tipoSangre: new FormControl('O+', { nonNullable: true, validators: [Validators.required] }),
    colorOjos: new FormControl('Marron', { nonNullable: true, validators: [Validators.required] }),
    diasVacaciones: new FormControl(14, { nonNullable: true, validators: [Validators.required, Validators.min(0)] }),
  });

  async registrar(): Promise<void> {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const fecha = `${v.anio}-${String(v.mes).padStart(2, '0')}-${String(v.dia).padStart(2, '0')}`;
    const resultado = await this.auth.registrar({
      email: v.email, password: v.password, nombre: v.nombre, apellido: v.apellido,
      fechaNacimiento: fecha, tipoSangre: v.tipoSangre, colorOjos: v.colorOjos, diasVacaciones: v.diasVacaciones,
    });
    if (!resultado.ok) { this.error.set(resultado.mensaje); return; }
    this.avisos.ok('Cuenta creada');
    await this.router.navigate(['/']);
  }
}
