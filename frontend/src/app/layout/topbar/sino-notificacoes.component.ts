import { Component, ElementRef, HostListener, computed, inject, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { timer } from 'rxjs';
import { NotificacaoService } from '../../notificacoes/notificacao.service';
import { IconeComponent } from '../../shared/icone/icone.component';
import { ItemNotificacaoComponent } from '../../shared/item-notificacao/item-notificacao.component';
import { Notificacao, descreverNotificacoes } from '../../shared/notificacoes.utils';

// Só atualiza os "há 5 min" do popover (a consulta ao backend é do NotificacaoService.monitorar)
const INTERVALO_RELOGIO_MS = 30_000;
// Quantas notificações aparecem na pré-visualização (o resto fica em "Ver todas as notificações"): o popover nunca precisa rolar
export const ITENS_NA_PREVIA = 3;
const ATRASO_ABRIR_MS = 120;
const ATRASO_FECHAR_MS = 250;
// Se o popover abriu só porque o mouse passou por cima, as notificações não contam como lidas
const LEITURA_MINIMA_MS = 1500;

// Sino da navbar: mostra a bolinha de aviso e, ao passar o mouse ou clicar, uma pré-visualização das notificações
// (quem mandou, resumo e quando chegou). No celular (sem hover) abre só no toque.
@Component({
  selector: 'app-sino-notificacoes',
  standalone: true,
  imports: [RouterLink, IconeComponent, ItemNotificacaoComponent],
  host: {
    // Abaixo de "sm" o popover se ancora na barra inteira (largura total); de "sm" para cima, no próprio sino
    class: 'ml-auto block shrink-0 sm:relative md:ml-0',
    '(mouseenter)': 'aoEntrar()',
    '(mouseleave)': 'aoSair()',
    '(focusout)': 'aoPerderFoco($event)',
  },
  template: `
    <button
      #botao
      type="button"
      (click)="alternar()"
      aria-haspopup="dialog"
      aria-controls="popover-notificacoes"
      [attr.aria-expanded]="aberto()"
      [attr.aria-label]="rotulo()"
      class="relative cursor-pointer rounded-full p-2.5 text-ponti-marinho md:p-2 transition-colors hover:bg-ponti-lilas/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-roxo"
      [class]="aberto() ? 'bg-ponti-lilas/30' : ''"
    >
      <app-icone nome="sino" [tamanho]="26" />
      <!-- Só existe quando há algo não lido: sem notificações novas, o sino fica limpo -->
      @if (temAviso()) {
        <span class="absolute right-2.5 top-2.5 size-2.5 md:right-2 md:top-2 rounded-full bg-ponti-amarelo ring-2 ring-white" aria-hidden="true"></span>
      }
    </button>

    <!-- O "pt-2" (e não uma margem) deixa a ponte entre o sino e o cartão: o mouse não perde o hover no caminho -->
    <div
      id="popover-notificacoes"
      role="dialog"
      aria-label="Notificações"
      class="absolute left-4 right-4 top-full z-50 origin-top pt-2 transition-[opacity,transform,visibility] duration-200 ease-out sm:left-auto sm:right-0 sm:w-[24rem]"
      [class]="aberto() ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0'"
    >
      <div class="max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain rounded-2xl border border-gray-200 bg-white shadow-xl">
        <div class="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <h2 class="text-lg font-semibold text-ponti-marinho">Notificações</h2>
          @if (naoLidas() > 0) {
            <span class="rounded-full bg-ponti-amarelo px-2.5 py-0.5 text-xs font-bold text-ponti-marinho">
              {{ naoLidas() }} {{ naoLidas() === 1 ? 'nova' : 'novas' }}
            </span>
          }
        </div>

        @if (recentes().length === 0) {
          <p class="px-5 py-8 text-center text-gray-500">Tudo em dia. Quando chegar algo novo, aparece aqui.</p>
        } @else {
          <ul class="divide-y divide-gray-100">
            @for (n of recentes(); track n.id) {
              <li>
                <app-item-notificacao [notificacao]="n" [lida]="lida(n)" [agora]="agora()" (abriu)="abrirNotificacao(n)" />
              </li>
            }
          </ul>
        }

        <div class="flex flex-col gap-3 border-t border-gray-100 bg-gray-50 px-5 py-3 text-sm">
          <!-- O convite some assim que a permissão é dada (ou já estava dada): não há mais nada a ativar -->
          @switch (permissao()) {
            @case ('default') {
              <div class="flex items-center justify-between gap-3">
                <span class="text-gray-600">Receba avisos mesmo com a Ponti em segundo plano.</span>
                <button
                  type="button"
                  (click)="ativarAvisos()"
                  class="shrink-0 cursor-pointer rounded-full bg-ponti-roxo px-4 py-1.5 font-medium text-white transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-marinho"
                >
                  Ativar avisos
                </button>
              </div>
            }
            @case ('denied') {
              <p class="text-gray-500">Os avisos do navegador estão bloqueados. Libere nas permissões do site para recebê-los.</p>
            }
          }
          <a
            routerLink="/notificacoes"
            (click)="fechar()"
            class="flex items-center justify-center gap-2 text-center font-semibold text-ponti-roxo hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-roxo"
          >
            Ver todas as notificações
            @if (naoLidasForaDaPrevia() > 0) {
              <span class="rounded-full bg-ponti-amarelo px-2 py-0.5 text-xs font-bold text-ponti-marinho no-underline">
                +{{ naoLidasForaDaPrevia() }} {{ naoLidasForaDaPrevia() === 1 ? 'nova' : 'novas' }}
              </span>
            }
          </a>
        </div>
      </div>
    </div>
  `,
})
export class SinoNotificacoesComponent {
  private elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private notificacoes = inject(NotificacaoService);
  private botao = viewChild.required<ElementRef<HTMLButtonElement>>('botao');

  // A navbar usa para recolher a busca e o menu da conta enquanto o popover está aberto
  abriu = output<void>();

  aberto = signal(false);
  protected agora = signal(Date.now());
  // Aberto por clique: não fecha quando o mouse sai
  private fixado = false;
  private abertoEm = 0;
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  readonly permissao = this.notificacoes.permissao;
  readonly naoLidas = this.notificacoes.naoLidas;
  readonly recentes = computed(() => this.notificacoes.itens().slice(0, ITENS_NA_PREVIA));
  // Não lidas que ficaram de fora da prévia (só aparecem na página "Notificações")
  readonly naoLidasForaDaPrevia = computed(
    () => this.notificacoes.itens().slice(ITENS_NA_PREVIA).filter((n) => !this.notificacoes.ehLida(n.id)).length,
  );
  // A bolinha só existe com notificação não lida; com zero, some por completo
  readonly temAviso = computed(() => this.notificacoes.naoLidas() > 0);
  readonly rotulo = computed(() => descreverNotificacoes(this.notificacoes.naoLidas(), this.notificacoes.pendencias()));

  constructor() {
    // A consulta ao backend é feita pelo NotificacaoService (shell); aqui só o relógio do popover
    timer(INTERVALO_RELOGIO_MS, INTERVALO_RELOGIO_MS)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.agora.set(Date.now()));
  }

  lida(n: Notificacao): boolean {
    return this.notificacoes.ehLida(n.id);
  }

  // ---- abrir e fechar ----

  alternar() {
    clearTimeout(this.temporizador);
    if (this.aberto() && this.fixado) {
      this.fechar();
      return;
    }
    // Se o hover já tinha aberto, o clique "prende" o popover aberto
    this.fixado = true;
    this.abrir();
  }

  abrir() {
    if (this.aberto()) return;
    this.agora.set(Date.now());
    this.abertoEm = Date.now();
    this.aberto.set(true);
    this.abriu.emit();
    this.notificacoes.atualizarSeAntigo();
  }

  fechar() {
    clearTimeout(this.temporizador);
    this.fixado = false;
    if (!this.aberto()) return;
    this.aberto.set(false);
    // Só conta como lido o que estava na prévia: o resto a pessoa ainda não viu
    if (Date.now() - this.abertoEm >= LEITURA_MINIMA_MS) {
      this.notificacoes.marcarVariasComoLidas(this.recentes().map((n) => n.id));
    }
  }

  abrirNotificacao(n: Notificacao) {
    this.notificacoes.marcarComoLida(n.id);
    this.fechar();
  }

  // O pedido de permissão do navegador tira o mouse da página: prende o popover aberto para a pessoa ver o resultado
  ativarAvisos() {
    this.fixado = true;
    void this.notificacoes.solicitarPermissao();
  }

  // ---- mouse, foco e teclado ----

  aoEntrar() {
    if (!this.temHover()) return;
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.abrir(), ATRASO_ABRIR_MS);
  }

  aoSair() {
    if (!this.temHover()) return;
    clearTimeout(this.temporizador);
    if (this.fixado) return;
    this.temporizador = setTimeout(() => this.fechar(), ATRASO_FECHAR_MS);
  }

  // Tab para fora do sino (e do popover) fecha
  aoPerderFoco(evento: FocusEvent) {
    const proximo = evento.relatedTarget as Node | null;
    if (proximo && !this.elemento.nativeElement.contains(proximo)) this.fechar();
  }

  @HostListener('document:click', ['$event'])
  aoClicarFora(evento: MouseEvent) {
    if (this.aberto() && !this.elemento.nativeElement.contains(evento.target as Node)) this.fechar();
  }

  @HostListener('document:keydown.escape')
  aoApertarEsc() {
    if (!this.aberto()) return;
    this.fechar();
    this.botao().nativeElement.focus();
  }

  // Celular e tablet não têm "passar o mouse": lá só o toque abre
  private temHover(): boolean {
    return typeof matchMedia === 'function' && matchMedia('(hover: hover)').matches;
  }
}
