import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { timer } from 'rxjs';
import { SessaoService } from '../../auth/sessao.service';
import { NotificacaoService } from '../../notificacoes/notificacao.service';
import { IconeComponent } from '../../shared/icone/icone.component';
import { ItemNotificacaoComponent } from '../../shared/item-notificacao/item-notificacao.component';
import { Notificacao } from '../../shared/notificacoes.utils';

type Filtro = 'todas' | 'nao-lidas';

const INTERVALO_RELOGIO_MS = 30_000;

// "Notificações": a lista completa do sino, numa coluna centralizada (o popover mostra só as 3 mais recentes).
// As não lidas ficam destacadas enquanto a pessoa está aqui; ao sair da página, tudo vira lido.
@Component({
  selector: 'app-notificacoes',
  standalone: true,
  imports: [RouterLink, IconeComponent, ItemNotificacaoComponent],
  template: `
    <section class="mx-auto max-w-3xl pb-12 pt-4 md:pt-6" aria-labelledby="titulo-notificacoes">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="titulo-notificacoes" class="text-balance text-3xl font-medium max-md:hidden sm:text-4xl">Notificações</h1>
          <p class="mt-2 text-gray-500 max-md:hidden">
            {{
              ehMentor()
                ? 'Pedidos das startups, sessões começando e cancelamentos, tudo em um só lugar.'
                : 'Sugestões dos mentores, confirmações, sessões começando e cancelamentos, tudo em um só lugar.'
            }}
          </p>
        </div>
        <button
          type="button"
          (click)="marcarTodas()"
          [disabled]="naoLidas() === 0"
          class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-ponti-roxo px-4 py-2 text-sm font-medium text-ponti-roxo transition-colors hover:bg-ponti-lilas/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-marinho disabled:cursor-not-allowed disabled:border-gray-300 disabled:text-gray-400 disabled:hover:bg-transparent"
        >
          <app-icone nome="check" [tamanho]="16" />
          Marcar todas como lidas
        </button>
      </div>

      <div class="mt-6 flex gap-2" role="group" aria-label="Filtrar notificações">
        @for (f of filtros(); track f.chave) {
          <button
            type="button"
            (click)="filtro.set(f.chave)"
            [attr.aria-pressed]="filtro() === f.chave"
            class="cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-marinho"
            [class]="
              filtro() === f.chave
                ? 'border-ponti-roxo bg-ponti-roxo text-white'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
            "
          >
            {{ f.rotulo }} ({{ f.quantidade }})
          </button>
        }
      </div>

      @if (visiveis().length === 0) {
        <div class="mt-6 rounded-2xl border border-gray-200 bg-white px-6 py-14 text-center">
          <span class="mx-auto flex size-14 items-center justify-center rounded-full bg-ponti-lilas/30 text-ponti-marinho" aria-hidden="true">
            <app-icone nome="sino" [tamanho]="28" />
          </span>
          <p class="mt-4 text-lg font-semibold text-ponti-marinho">
            {{ filtro() === 'nao-lidas' && total() > 0 ? 'Nenhuma notificação não lida' : 'Tudo em dia' }}
          </p>
          <p class="mt-1 text-gray-500">Quando chegar algo novo sobre as suas mentorias, aparece aqui.</p>
          <a
            routerLink="/mentorias"
            class="mt-6 inline-block rounded-lg bg-ponti-roxo px-6 py-2 font-medium text-white transition hover:bg-ponti-roxo/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-marinho"
          >
            Ir para Mentorias
          </a>
        </div>
      } @else {
        <ul class="mt-6 divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          @for (n of visiveis(); track n.id) {
            <li>
              <app-item-notificacao
                [notificacao]="n"
                [lida]="lida(n)"
                [agora]="agora()"
                [completo]="true"
                (abriu)="abrir(n)"
              />
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class NotificacoesComponent implements OnInit, OnDestroy {
  private notificacoes = inject(NotificacaoService);
  private sessao = inject(SessaoService);

  readonly filtro = signal<Filtro>('todas');
  readonly agora = signal(Date.now());

  readonly ehMentor = computed(() => this.sessao.tipo() === 'MENTOR');
  readonly itens = this.notificacoes.itens;
  readonly naoLidas = this.notificacoes.naoLidas;
  readonly total = computed(() => this.itens().length);
  readonly visiveis = computed(() =>
    this.filtro() === 'nao-lidas' ? this.itens().filter((n) => !this.notificacoes.ehLida(n.id)) : this.itens(),
  );
  readonly filtros = computed(() => [
    { chave: 'todas' as const, rotulo: 'Todas', quantidade: this.total() },
    { chave: 'nao-lidas' as const, rotulo: 'Não lidas', quantidade: this.naoLidas() },
  ]);

  constructor() {
    timer(INTERVALO_RELOGIO_MS, INTERVALO_RELOGIO_MS)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.agora.set(Date.now()));
  }

  ngOnInit() {
    this.notificacoes.atualizarSeAntigo(5_000);
  }

  // Quem passou por aqui viu tudo: ao sair, nada fica como "novo"
  ngOnDestroy() {
    this.notificacoes.marcarTodasComoLidas();
  }

  lida(n: Notificacao): boolean {
    return this.notificacoes.ehLida(n.id);
  }

  abrir(n: Notificacao) {
    this.notificacoes.marcarComoLida(n.id);
  }

  marcarTodas() {
    this.notificacoes.marcarTodasComoLidas();
  }
}
