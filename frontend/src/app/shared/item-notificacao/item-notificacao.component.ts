import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconeComponent, NomeIcone } from '../icone/icone.component';
import { Notificacao, ROTULOS_TIPO, TipoNotificacao, tempoRelativo } from '../notificacoes.utils';
import { iniciais } from '../texto.utils';

interface Selo {
  icone: NomeIcone;
  fundo: string;
  texto: string;
}

const SELOS: Record<TipoNotificacao, Selo> = {
  PEDIDO_MENTORIA: { icone: 'mensagem', fundo: 'bg-ponti-lilas', texto: 'text-ponti-marinho' },
  SUGESTAO_MENTORIA: { icone: 'brilho', fundo: 'bg-ponti-lilas', texto: 'text-ponti-marinho' },
  MENTORIA_CONFIRMADA: { icone: 'check', fundo: 'bg-green-500', texto: 'text-white' },
  MENTORIA_CANCELADA: { icone: 'fechar', fundo: 'bg-red-500', texto: 'text-white' },
  MENTORIA_INICIANDO: { icone: 'agenda-relogio', fundo: 'bg-ponti-marinho', texto: 'text-white' },
};

// Uma notificação em forma de linha clicável (quem mandou, o que aconteceu e quando).
// Usada no popover do sino (compacta) e na página "Notificações" (completa, com o tipo escrito).
@Component({
  selector: 'app-item-notificacao',
  standalone: true,
  imports: [RouterLink, IconeComponent],
  host: { class: 'block' },
  template: `
    <a
      routerLink="/mentorias"
      [queryParams]="{ aba: notificacao().aba }"
      (click)="abriu.emit()"
      class="flex items-start gap-3 transition-colors hover:bg-ponti-lilas/15 focus-visible:bg-ponti-lilas/15 focus-visible:outline-none"
      [class]="completo() ? 'px-5 py-4 sm:px-6' : 'px-5 py-3.5'"
    >
      <span class="relative shrink-0">
        @if (notificacao().fotoUrl) {
          <img [src]="notificacao().fotoUrl" alt="" class="size-11 rounded-full border border-gray-200 object-cover" />
        } @else {
          <span class="flex size-11 items-center justify-center rounded-full bg-ponti-lilas/40 font-semibold text-ponti-marinho" aria-hidden="true">{{
            iniciaisDe()
          }}</span>
        }
        <span
          class="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full ring-2 ring-white"
          [class]="selo().fundo + ' ' + selo().texto"
          aria-hidden="true"
        >
          <app-icone [nome]="selo().icone" [tamanho]="12" />
        </span>
      </span>

      <span class="min-w-0 flex-1">
        <span class="flex items-baseline justify-between gap-2">
          <span class="truncate font-semibold text-ponti-marinho">{{ notificacao().remetente }}</span>
          <span class="shrink-0 text-xs text-gray-500">{{ tempo() }}</span>
        </span>
        @if (completo()) {
          <span class="mt-0.5 block text-xs font-semibold uppercase tracking-wide text-ponti-roxo">{{ rotuloTipo() }}</span>
        }
        <span class="mt-0.5 block text-sm text-gray-600" [class.line-clamp-2]="!completo()">{{ notificacao().resumo }}</span>
      </span>

      @if (!lida()) {
        <span class="mt-2 size-2.5 shrink-0 rounded-full bg-ponti-amarelo" aria-hidden="true"></span>
        <span class="sr-only">Nova</span>
      }
    </a>
  `,
})
export class ItemNotificacaoComponent {
  notificacao = input.required<Notificacao>();
  lida = input(false);
  // Hora de referência para "há 5 min" (quem usa atualiza de tempos em tempos)
  agora = input(Date.now());
  // Na página inteira: mais respiro, tipo escrito e texto sem corte
  completo = input(false);
  // Clicou na linha (o roteamento já é feito pelo link)
  abriu = output<void>();

  readonly selo = computed(() => SELOS[this.notificacao().tipo]);
  readonly rotuloTipo = computed(() => ROTULOS_TIPO[this.notificacao().tipo]);
  readonly tempo = computed(() => tempoRelativo(this.notificacao().instante, this.agora()));
  readonly iniciaisDe = computed(() => iniciais(this.notificacao().remetente));
}
