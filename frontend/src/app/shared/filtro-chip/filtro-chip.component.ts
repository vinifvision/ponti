import { Component, computed, input, model } from '@angular/core';
import { IconeComponent } from '../icone/icone.component';
import type { OpcaoFiltro } from '../filtro-select/filtro-select.component';

let proximoId = 0;

// Filtro compacto do celular: uma "pílula" em fileira rolável (estilo app), com o <select> nativo por cima.
// O toque abre o seletor do próprio aparelho; a pílula fica roxa quando há um valor escolhido.
// Usa os mesmos dados do FiltroSelectComponent (opcoes + valor), então pode trocar um pelo outro.
@Component({
  selector: 'app-filtro-chip',
  standalone: true,
  imports: [IconeComponent],
  host: { class: 'relative block shrink-0' },
  template: `
    <span
      class="inline-flex min-h-11 max-w-[15rem] items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors duration-200 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ponti-roxo"
      [class]="destacado() ? 'border-ponti-roxo bg-ponti-lilas/30 text-ponti-marinho' : 'border-gray-300 bg-white text-gray-800'"
    >
      <span class="truncate">{{ texto() }}</span>
      <app-icone nome="seta-baixo" [tamanho]="16" class="shrink-0" />
    </span>
    <label [for]="id" class="sr-only">{{ rotulo() }}</label>
    <select
      [id]="id"
      (change)="valor.set($any($event.target).value)"
      class="absolute inset-0 size-full cursor-pointer appearance-none opacity-0 text-[16px]"
    >
      <option value="" [selected]="!valor()">{{ placeholder() }}</option>
      @for (opcao of opcoes(); track opcao.valor) {
        <option [value]="opcao.valor" [selected]="opcao.valor === valor()">{{ opcao.rotulo }}</option>
      }
    </select>
  `,
})
export class FiltroChipComponent {
  rotulo = input.required<string>();
  opcoes = input<OpcaoFiltro[]>([]);
  placeholder = input('Todos');
  // "ordem": é uma ordenação (sempre mostra "Rótulo: valor"); "filtro": mostra só o rótulo até escolher
  tipo = input<'filtro' | 'ordem'>('filtro');
  valor = model('');

  readonly id = `chip-${proximoId++}`;

  private escolhida = computed(() => this.opcoes().find((o) => o.valor === this.valor())?.rotulo);

  destacado = computed(() => this.tipo() === 'filtro' && !!this.valor());

  texto = computed(() => {
    const escolhida = this.escolhida();
    if (this.tipo() === 'ordem') return `${this.rotulo()}: ${escolhida ?? this.placeholder()}`;
    return escolhida ?? this.rotulo();
  });
}
