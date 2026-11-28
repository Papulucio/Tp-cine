import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { NotificationService } from '../../core/notification.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="page">
      <div class="card login">
        <h1>Ingresar</h1>
        <p class="muted">Usá tus credenciales o una cuenta demo para probar el sistema.</p>

        <form [formGroup]="form" (ngSubmit)="ingresar()">
          <label>Email
            <input class="input" type="email" formControlName="email" autocomplete="username" />
          </label>
          <label>Contraseña
            <input class="input" type="password" formControlName="password" autocomplete="current-password" />
          </label>
          <button class="btn" type="submit" [disabled]="form.invalid || cargando()">
            {{ cargando() ? 'Ingresando...' : 'Ingresar' }}
          </button>
        </form>

        <h2>Credenciales demo</h2>
        <div class="demo">
          @for (c of cuentas; track c.email) {
            <button class="btn ghost" (click)="llenar(c.email, c.password)">
              <strong>{{ c.rol }}</strong><br /><small>{{ c.email }} / {{ c.password }}</small>
            </button>
          }
        </div>
        <p class="muted">¿No tenés cuenta? <a routerLink="/registro">Registrate</a></p>
      </div>
    </section>
  `,
  styles: `
    .login { max-width: 520px; margin: 30px auto; }
    form { display: grid; gap: 12px; margin: 20px 0; }
    label { display: grid; gap: 6px; font-size: 14px; }
    .demo { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .demo button { text-align: left; }
    small { opacity: 0.75; }
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  private readonly avisos = inject(NotificationService);

  readonly cargando = signal(false);
  readonly cuentas = [
    { rol: 'Administrador', email: 'admin@cine.com', password: 'admin1234' },
    { rol: 'Empleado', email: 'empleado@cine.com', password: 'empleado1234' },
    { rol: 'Cliente', email: 'cliente@cine.com', password: 'cliente1234' },
    { rol: 'Admin reportes', email: 'reportes@cine.com', password: 'reportes1234' },
  ];

  readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  llenar(email: string, password: string): void {
    this.form.setValue({ email, password });
  }

  async ingresar(): Promise<void> {
    if (this.form.invalid) return;
    this.cargando.set(true);
    const resultado = await this.auth.login(this.form.controls.email.value, this.form.controls.password.value);
    this.cargando.set(false);
    if (!resultado.ok) {
      this.avisos.error(resultado.mensaje);
      return;
    }
    this.avisos.ok(resultado.mensaje);
    const destino = this.ruta.snapshot.queryParamMap.get('redirigir') ?? this.destinoPorRol();
    await this.router.navigateByUrl(destino);
  }

  private destinoPorRol(): string {
    if (this.auth.tienePermiso('validar_qr') && !this.auth.tienePermiso('peliculas')) return '/empleado';
    if (this.auth.tienePermiso('reportes') || this.auth.tienePermiso('peliculas')) return '/admin';
    return '/';
  }
}
