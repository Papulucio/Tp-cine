import { Injectable, signal } from '@angular/core';

export interface Aviso {
  id: number;
  tipo: 'ok' | 'error' | 'info';
  mensaje: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private contador = 0;
  readonly avisos = signal<Aviso[]>([]);

  ok(mensaje: string): void {
    this.mostrar('ok', mensaje);
  }

  error(mensaje: string): void {
    this.mostrar('error', mensaje);
  }

  info(mensaje: string): void {
    this.mostrar('info', mensaje);
  }

  cerrar(id: number): void {
    this.avisos.update((a) => a.filter((n) => n.id !== id));
  }

  private mostrar(tipo: Aviso['tipo'], mensaje: string): void {
    const id = ++this.contador;
    this.avisos.update((a) => [...a, { id, tipo, mensaje }]);
    setTimeout(() => this.cerrar(id), 4500);
  }
}
