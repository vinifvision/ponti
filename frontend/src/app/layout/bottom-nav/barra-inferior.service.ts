import { Injectable, computed, inject, signal } from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { ocultaBarraInferior } from '../navegacao';

// Estado da barra de navegação inferior (celular), compartilhado entre o shell (que reserva o espaço embaixo)
// e a própria barra. "oculta" = a tela atual não usa a barra (ex.: agendamento/pagamento);
// "recolhida" = a pessoa está rolando para baixo, então a barra sai da frente e volta ao rolar para cima (padrão de apps).
@Injectable({ providedIn: 'root' })
export class BarraInferiorService {
  private router = inject(Router);

  private urlAtual = signal(this.caminhoDe(this.router.url));
  readonly oculta = computed(() => ocultaBarraInferior(this.urlAtual()));
  readonly recolhida = signal(false);
  readonly url = this.urlAtual.asReadonly();

  private ultimoY = 0;

  constructor() {
    this.router.events.subscribe((e) => {
      if (e instanceof NavigationStart) {
        this.recolhida.set(false);
        this.ultimoY = 0;
      } else if (e instanceof NavigationEnd) {
        this.urlAtual.set(this.caminhoDe(e.urlAfterRedirects));
      }
    });
  }

  // Chamado pelo shell a cada rolagem da área de conteúdo
  aoRolar(el: HTMLElement) {
    const y = el.scrollTop;
    const delta = y - this.ultimoY;
    const noFim = el.scrollHeight - y - el.clientHeight < 48;
    if (y < 32 || noFim || delta < -6) this.recolhida.set(false);
    else if (delta > 10) this.recolhida.set(true);
    if (Math.abs(delta) > 6 || y < 32) this.ultimoY = y;
  }

  private caminhoDe(url: string): string {
    return url.split(/[?#]/)[0];
  }
}
