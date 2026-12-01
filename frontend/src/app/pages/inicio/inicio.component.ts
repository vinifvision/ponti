import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { dataHoraCompleta } from '../../shared/data.utils';
import { InicioService, PainelPerfil } from './inicio.service';
import { avisoEsperando, barrasDoGrafico, cartoesDe, funilDe, textoConexoes } from './inicio.utils';

// Tela Início de startups e mentores: os números de quem está logado (GET /conta/painel).
@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './inicio.component.html',
  styles: `
    @keyframes surgir {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: none; }
    }
    @keyframes crescer {
      from { transform: scaleY(0); }
      to { transform: scaleY(1); }
    }
    @keyframes esticar {
      from { transform: scaleX(0); }
      to { transform: scaleX(1); }
    }
    .surgir { animation: surgir 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
    .crescer { transform-origin: bottom; animation: crescer 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
    .esticar { transform-origin: left; animation: esticar 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
    @media (prefers-reduced-motion: reduce) {
      .surgir, .crescer, .esticar { animation: none; }
    }
  `,
})
export class InicioComponent {
  private service = inject(InicioService);

  readonly dados = signal<PainelPerfil | null>(null);
  readonly carregando = signal(true);
  readonly erro = signal(false);

  readonly mentor = computed(() => this.dados()?.perfil === 'MENTOR');
  readonly cartoes = computed(() => (this.dados() ? cartoesDe(this.dados()!) : []));
  readonly barras = computed(() => (this.dados() ? barrasDoGrafico(this.dados()!.mentoriasPorMes) : []));
  readonly totalNoGrafico = computed(() => this.barras().reduce((soma, b) => soma + b.quantidade, 0));
  // Texto do gráfico para leitores de tela: "Mentorias por mês: Jul 0, Ago 1, ..."
  readonly descricaoGrafico = computed(
    () => 'Mentorias por mês: ' + this.barras().map((b) => `${b.rotulo} ${b.quantidade}`).join(', '),
  );
  readonly funil = computed(() => (this.dados() ? funilDe(this.dados()!) : []));
  readonly conexoes = computed(() => (this.dados() ? textoConexoes(this.dados()!) : ''));
  readonly aviso = computed(() => (this.dados() ? avisoEsperando(this.dados()!) : null));
  readonly quandoProxima = computed(() => {
    const proxima = this.dados()?.proximaMentoria;
    return proxima ? dataHoraCompleta(proxima.inicio) : '';
  });

  constructor() {
    this.carregar();
  }

  carregar() {
    this.carregando.set(true);
    this.erro.set(false);
    this.service.painel().subscribe({
      next: (painel) => {
        this.dados.set(painel);
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set(true);
        this.carregando.set(false);
      },
    });
  }
}
