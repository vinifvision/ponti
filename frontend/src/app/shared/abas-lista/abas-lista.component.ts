import { Component, ElementRef, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BolinhaNotificacaoComponent } from '../bolinha-notificacao/bolinha-notificacao.component';
import { AbaLista } from './abas-lista.utils';

// Abas das telas de lista (Acompanhamentos e Mentorias), com o mesmo visual das abas da tela de atividades.
// A aba escolhida vai para a URL (?aba=ativos): assim o botão voltar, ao sair de um item, devolve a pessoa à mesma aba.
// Quem usa lê o parâmetro "aba" (withComponentInputBinding) e passa a aba ativa para cá.
@Component({
  selector: 'app-abas-lista',
  standalone: true,
  imports: [RouterLink, BolinhaNotificacaoComponent],
  template: `
    <!-- Sempre numa linha só (igual para mentor e startup): se não couber, desliza para o lado, sem barra visível.
         A linha cinza é uma sombra interna da lista; a borda da aba ativa fica por cima dela. -->
    <nav class="mt-6 sm:mt-8" [attr.aria-label]="rotulo()">
      <ul class="flex flex-nowrap gap-x-6 overflow-x-auto overscroll-x-contain shadow-[inset_0_-1px_0_var(--color-gray-200)] sm:gap-x-8">
        @for (aba of abas(); track aba.chave) {
          <li class="shrink-0">
            <a
              [routerLink]="[]"
              [queryParams]="{ aba: aba.chave }"
              queryParamsHandling="merge"
              [replaceUrl]="true"
              [attr.aria-current]="aba.chave === ativa() ? 'page' : null"
              [class]="aba.chave === ativa() ? CLASSE_ATIVA : CLASSE_INATIVA"
              class="inline-flex min-h-11 items-center gap-2 whitespace-nowrap border-b-2 py-2.5 text-base font-medium sm:text-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-marinho"
            >
              {{ aba.rotulo }}
              @if (aba.notificacao) {
                <app-bolinha-notificacao [quantidade]="aba.notificacao" [rotulo]="'pendências em ' + aba.rotulo" />
              }
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
})
export class AbasListaComponent {
  abas = input.required<AbaLista[]>();
  ativa = input.required<string>();
  // Nome da navegação para leitores de tela
  rotulo = input('Seções da página');

  private el = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    // A aba escolhida sempre aparece inteira, mesmo se estiver escondida na ponta da fileira
    effect(() => {
      this.ativa();
      setTimeout(() =>
        this.el.nativeElement.querySelector('[aria-current=page]')?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }),
      );
    });
  }

  protected readonly CLASSE_ATIVA = 'border-ponti-roxo text-ponti-roxo';
  protected readonly CLASSE_INATIVA = 'border-transparent text-gray-600 hover:text-ponti-marinho';
}
