import { Component, ElementRef, computed, inject, input, model, signal } from '@angular/core';
import { IconeComponent } from '../icone/icone.component';

let proximoId = 0;

export interface OpcaoFiltro {
  valor: string;
  rotulo: string;
}

// Filtro de lista única. No lugar do <select> nativo (que abre uma lista solta, fora do lugar, principalmente no celular),
// a lista abre colada logo abaixo do próprio campo:
//  - celular: a lista "desce" no fluxo da tela, empurrando o que vem depois (cabe dentro do bottom sheet sem cortar);
//  - computador: vira um popover sobre a página, com a largura do campo (use [emLinha]="true" onde o pai corta o conteúdo).
// Teclado: setas, Home/End, Enter/Espaço escolhem, Esc fecha. Tocar fora fecha.
@Component({
  selector: 'app-filtro-select',
  standalone: true,
  imports: [IconeComponent],
  host: {
    class: 'relative block w-full sm:w-64',
    '(document:pointerdown)': 'aoTocarFora($event)',
    '(keydown.escape)': 'aoEsc($event)',
  },
  template: `
    <div
      class="relative rounded-lg border bg-white transition focus-within:border-ponti-roxo focus-within:ring-2 focus-within:ring-ponti-roxo/30"
      [class]="aberto() ? 'border-ponti-roxo ring-2 ring-ponti-roxo/30' : 'border-ponti-lilas'"
    >
      <button
        type="button"
        role="combobox"
        [id]="id"
        aria-haspopup="listbox"
        [attr.aria-expanded]="aberto()"
        [attr.aria-controls]="idLista"
        [attr.aria-label]="rotulo() + ': ' + textoAtual()"
        (click)="alternar()"
        (keydown)="teclar($event)"
        class="flex min-h-13 w-full cursor-pointer flex-col items-start justify-center rounded-lg py-2 pl-4 pr-12 text-left focus:outline-none"
      >
        <span class="block max-w-full truncate text-xs font-normal text-gray-500">{{ rotulo() }}</span>
        <span class="block max-w-full truncate text-base font-medium text-gray-800">{{ textoAtual() }}</span>
      </button>

      @if (limpavel() && valor()) {
        <button
          type="button"
          (click)="limpar()"
          class="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 active:bg-gray-200"
          [attr.aria-label]="'Limpar ' + rotulo()"
        >
          <app-icone nome="fechar" [tamanho]="20" />
        </button>
      } @else {
        <app-icone
          nome="seta-baixo"
          [tamanho]="22"
          class="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-700 transition-transform duration-200 motion-reduce:transition-none"
          [class.rotate-180]="aberto()"
        />
      }
    </div>

    @if (aberto()) {
      <ul
        [id]="idLista"
        role="listbox"
        [attr.aria-label]="rotulo()"
        class="lista-entra mt-1.5 max-h-60 overflow-y-auto overscroll-contain rounded-lg border border-ponti-lilas bg-white py-1 shadow-lg"
        [class]="emLinha() ? '' : 'md:absolute md:inset-x-0 md:top-full md:z-30'"
      >
        @for (o of itens(); track o.valor; let i = $index) {
          <li
            role="option"
            [id]="idLista + '-' + i"
            [attr.aria-selected]="o.valor === valor()"
            (click)="escolher(o.valor)"
            (pointerenter)="ativo.set(i)"
            class="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 py-2 text-base"
            [class]="
              o.valor === valor()
                ? 'bg-ponti-lilas/30 font-semibold text-ponti-marinho'
                : i === ativo()
                  ? 'bg-gray-100 text-gray-900'
                  : 'text-gray-800'
            "
          >
            <span class="min-w-0 break-words">{{ o.rotulo }}</span>
            @if (o.valor === valor()) {
              <app-icone nome="check" [tamanho]="18" class="shrink-0 text-ponti-roxo" />
            }
          </li>
        }
      </ul>
    }
  `,
})
export class FiltroSelectComponent {
  private el = inject<ElementRef<HTMLElement>>(ElementRef);

  rotulo = input.required<string>();
  opcoes = input<OpcaoFiltro[]>([]);
  placeholder = input('Selecionar');
  limpavel = input(false);
  // true = a lista fica sempre no fluxo da página, também no computador (para pais com overflow, como o painel da busca)
  emLinha = input(false);
  valor = model('');

  readonly id = `filtro-${proximoId}`;
  readonly idLista = `filtro-lista-${proximoId++}`;

  aberto = signal(false);
  ativo = signal(0);

  // A primeira linha é "sem filtro" (valor vazio), com o texto do placeholder
  itens = computed<OpcaoFiltro[]>(() => [{ valor: '', rotulo: this.placeholder() }, ...this.opcoes()]);
  textoAtual = computed(() => this.itens().find((o) => o.valor === this.valor())?.rotulo ?? this.placeholder());

  alternar() {
    this.aberto() ? this.fechar() : this.abrir();
  }

  abrir() {
    const i = this.itens().findIndex((o) => o.valor === this.valor());
    this.ativo.set(Math.max(i, 0));
    this.aberto.set(true);
    // Depois de desenhar: leva a opção marcada para a vista e garante que o campo + lista caibam na tela
    requestAnimationFrame(() => {
      this.rolarAtivo();
      this.el.nativeElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }

  fechar() {
    this.aberto.set(false);
  }

  escolher(valor: string) {
    this.valor.set(valor);
    this.fechar();
  }

  limpar() {
    this.valor.set('');
    this.fechar();
  }

  aoTocarFora(e: Event) {
    if (this.aberto() && !this.el.nativeElement.contains(e.target as Node)) this.fechar();
  }

  aoEsc(e: Event) {
    if (!this.aberto()) return;
    // Fecha só a lista (o bottom sheet continua aberto) e devolve o foco ao campo
    e.stopPropagation();
    this.fechar();
    this.el.nativeElement.querySelector<HTMLElement>('button[role=combobox]')?.focus();
  }

  teclar(e: KeyboardEvent) {
    const ultimo = this.itens().length - 1;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        e.preventDefault();
        if (!this.aberto()) return this.abrir();
        this.ativo.update((i) => Math.min(Math.max(i + (e.key === 'ArrowDown' ? 1 : -1), 0), ultimo));
        requestAnimationFrame(() => this.rolarAtivo());
        break;
      }
      case 'Home':
      case 'End':
        if (!this.aberto()) return;
        e.preventDefault();
        this.ativo.set(e.key === 'Home' ? 0 : ultimo);
        requestAnimationFrame(() => this.rolarAtivo());
        break;
      case 'Enter':
      case ' ':
        if (!this.aberto()) return; // o clique nativo do botão abre
        e.preventDefault();
        this.escolher(this.itens()[this.ativo()].valor);
        break;
      case 'Tab':
        this.fechar();
        break;
    }
  }

  private rolarAtivo() {
    this.el.nativeElement.querySelector<HTMLElement>(`#${this.idLista}-${this.ativo()}`)?.scrollIntoView({ block: 'nearest' });
  }
}
