import { Injectable, signal } from '@angular/core';
import { Toast, NovoToast } from './toast.model';

// Quantos cards cabem empilhados no topo; o mais antigo sai quando chega um novo além disso
export const MAXIMO_TOASTS = 3;
export const DURACAO_PADRAO_MS = 9_000;

// Fila de cards flutuantes. Qualquer parte do app pode chamar mostrar(); o ToastsComponent (no shell) desenha.
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);

  mostrar(toast: NovoToast) {
    this.toasts.update((lista) => {
      // Mesmo id: troca o card em vez de duplicar
      const semIgual = lista.filter((t) => t.id !== toast.id);
      return [...semIgual, toast].slice(-MAXIMO_TOASTS);
    });
  }

  fechar(id: string) {
    this.toasts.update((lista) => lista.filter((t) => t.id !== id));
  }

  limpar() {
    this.toasts.set([]);
  }
}
