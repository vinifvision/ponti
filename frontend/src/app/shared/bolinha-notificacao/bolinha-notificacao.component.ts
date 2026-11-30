import { Component, computed, input } from '@angular/core';

// Aviso ao lado do rótulo de uma aba: diz que ali dentro há algo esperando a pessoa.
// Sem quantidade, é só a bolinha amarela (mesmo visual da bolinha do sino no topo).
// Com quantidade, vira um selo numérico com o número exato de pendências (99+ a partir de 100).
// Uso: <app-bolinha-notificacao [quantidade]="3" rotulo="atividades atrasadas" />
@Component({
  selector: 'app-bolinha-notificacao',
  standalone: true,
  host: { '[class]': 'classes()' },
  template: `
    @if (quantidade() > 0) {
      <span aria-hidden="true">{{ numero() }}</span>
    }
    <span class="sr-only">{{ descricao() }}</span>
  `,
})
export class BolinhaNotificacaoComponent {
  // Texto para leitores de tela (a bolinha sozinha não diz nada para quem não enxerga)
  rotulo = input('Tem novidades');
  // Quantas pendências existem; 0 (padrão) mostra só a bolinha
  quantidade = input(0);

  numero = computed(() => (this.quantidade() > 99 ? '99+' : String(this.quantidade())));
  descricao = computed(() => (this.quantidade() > 0 ? `${this.quantidade()}: ${this.rotulo()}` : this.rotulo()));
  classes = computed(() =>
    this.quantidade() > 0
      ? 'inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-ponti-amarelo px-1.5 text-xs font-bold leading-none text-ponti-marinho ring-2 ring-white'
      : 'inline-block size-2.5 shrink-0 rounded-full bg-ponti-amarelo ring-2 ring-white',
  );
}
