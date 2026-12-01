import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessaoService } from '../../auth/sessao.service';
import { IconeComponent } from '../../shared/icone/icone.component';
import { itemAtivo, itensDeNavegacao, ItemNavegacao } from '../navegacao';
import { BarraInferiorService } from './barra-inferior.service';

// Barra de navegação inferior do celular (abaixo de "md"): flutuante, arredondada e fixa embaixo (recolhe ao rolar para baixo; some no agendamento/pagamento),
// com as mesmas telas da navbar do topo. Só o item ativo mostra o título. Respeita a área segura (barra de gestos do iPhone/Android).
// z-20: o fundo escurecido da busca e do menu da conta (z-30) fica por cima dela.
@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [RouterLink, IconeComponent],
  host: { class: 'md:hidden' },
  template: `
    @if (!barra.oculta()) {
    <nav
      aria-label="Menu principal"
      class="fixed inset-x-3 z-20 mx-auto max-w-md rounded-full border border-ponti-lilas/40 bg-white/95 p-1.5 shadow-[0_10px_30px_-8px_rgba(31,26,163,0.35)] backdrop-blur transition-transform duration-300 ease-out motion-reduce:transition-none"
      [class]="barra.recolhida() ? 'translate-y-[calc(100%+1.5rem+env(safe-area-inset-bottom,0px))] focus-within:translate-y-0' : 'translate-y-0'"
      style="bottom: calc(0.75rem + env(safe-area-inset-bottom, 0px))"
    >
      <!-- Só o item ativo mostra o título: a "pílula" ganha largura e o texto aparece (grid 0fr -> 1fr, sem medir nada em JS) -->
      <ul class="flex items-center justify-between gap-1">
        @for (item of itens(); track item.rota) {
          <li class="flex min-w-0" [class]="ativo(item) ? 'flex-1' : ''">
            <a
              [routerLink]="item.rota"
              [attr.aria-current]="ativo(item) ? 'page' : null"
              [attr.aria-label]="item.rotulo"
              class="group flex h-13 min-w-13 flex-1 items-center justify-center rounded-full px-3 transition-[background-color,color] duration-300 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-roxo motion-reduce:transition-none"
              [class]="ativo(item) ? 'bg-ponti-lilas/30 text-ponti-roxo' : 'text-ponti-marinho active:bg-ponti-lilas/20'"
            >
              <app-icone class="shrink-0" [nome]="item.icone" [tamanho]="24" />
              <span
                class="grid min-w-0 transition-[grid-template-columns,opacity] duration-300 ease-out motion-reduce:transition-none"
                [class]="ativo(item) ? 'grid-cols-[1fr] opacity-100' : 'grid-cols-[0fr] opacity-0'"
                aria-hidden="true"
              >
                <span class="block min-w-0 overflow-hidden whitespace-nowrap">
                  <span class="block truncate pl-2 text-sm font-semibold leading-none">{{ item.rotuloCurto }}</span>
                </span>
              </span>
            </a>
          </li>
        }
      </ul>
    </nav>
    }
  `,
})
export class BottomNavComponent {
  protected barra = inject(BarraInferiorService);
  private sessao = inject(SessaoService);

  readonly itens = computed(() => itensDeNavegacao(this.sessao.tipo()));

  ativo(item: ItemNavegacao): boolean {
    return itemAtivo(item, this.barra.url());
  }
}
