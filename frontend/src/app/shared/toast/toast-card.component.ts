import { Component, OnDestroy, OnInit, computed, input, output, signal } from '@angular/core';
import { IconeComponent, NomeIcone } from '../icone/icone.component';
import { iniciais } from '../texto.utils';
import { Toast, VariacaoToast } from './toast.model';

interface Visual {
  cartao: string;
  barra: string;
  circulo: string;
  titulo: string;
  texto: string;
  botao: string;
  fechar: string;
  contagem: string;
  icone: NomeIcone;
}

const VISUAIS: Record<VariacaoToast, Visual> = {
  sucesso: {
    cartao: 'border-gray-200 bg-white',
    barra: 'bg-green-500',
    circulo: 'bg-green-100 text-green-700',
    titulo: 'text-ponti-marinho',
    texto: 'text-gray-600',
    botao: 'bg-ponti-roxo text-white hover:bg-ponti-roxo/90 focus-visible:outline-ponti-marinho',
    fechar: 'text-gray-500 hover:bg-gray-100 hover:text-gray-800 focus-visible:outline-ponti-marinho',
    contagem: 'bg-green-500/60',
    icone: 'check',
  },
  erro: {
    cartao: 'border-gray-200 bg-white',
    barra: 'bg-red-500',
    circulo: 'bg-red-100 text-red-700',
    titulo: 'text-ponti-marinho',
    texto: 'text-gray-600',
    botao: 'bg-ponti-roxo text-white hover:bg-ponti-roxo/90 focus-visible:outline-ponti-marinho',
    fechar: 'text-gray-500 hover:bg-gray-100 hover:text-gray-800 focus-visible:outline-ponti-marinho',
    contagem: 'bg-red-500/60',
    icone: 'fechar',
  },
  info: {
    cartao: 'border-ponti-lilas bg-white',
    barra: 'bg-ponti-roxo',
    circulo: 'bg-ponti-lilas/40 text-ponti-marinho',
    titulo: 'text-ponti-marinho',
    texto: 'text-gray-600',
    botao: 'bg-ponti-roxo text-white hover:bg-ponti-roxo/90 focus-visible:outline-ponti-marinho',
    fechar: 'text-gray-500 hover:bg-gray-100 hover:text-gray-800 focus-visible:outline-ponti-marinho',
    contagem: 'bg-ponti-roxo/60',
    icone: 'sino',
  },
  // "Sua mentoria está começando agora!": roxo e azul da Ponti. Fundo branco (contraste alto para o texto), borda e
  // detalhes em roxo, botão marinho (branco sobre ponti-marinho passa folgado no contraste; sobre o roxo, não).
  destaque: {
    cartao: 'border-ponti-roxo bg-white ring-4 ring-ponti-lilas/40',
    barra: 'bg-gradient-to-b from-ponti-roxo to-ponti-marinho',
    circulo: 'bg-gradient-to-br from-ponti-roxo to-ponti-marinho text-white',
    titulo: 'text-ponti-marinho',
    texto: 'text-gray-600',
    botao: 'bg-ponti-marinho text-white hover:bg-ponti-marinho/90 focus-visible:outline-ponti-roxo',
    fechar: 'text-gray-500 hover:bg-ponti-lilas/30 hover:text-ponti-marinho focus-visible:outline-ponti-marinho',
    contagem: 'bg-ponti-roxo/70',
    icone: 'agenda-relogio',
  },
};

// Um card flutuante. Some sozinho depois de "duracaoMs"; com o mouse ou o foco em cima, a contagem pausa
// (quem lê devagar ou usa teclado não perde o aviso).
@Component({
  selector: 'app-toast-card',
  standalone: true,
  imports: [IconeComponent],
  host: {
    '[attr.role]': 'toast().variacao === "erro" || toast().variacao === "destaque" ? "alert" : "status"',
    class: 'pointer-events-auto block w-full',
    '(mouseenter)': 'aoMouse(true)',
    '(mouseleave)': 'aoMouse(false)',
    '(focusin)': 'aoFoco(true)',
    '(focusout)': 'aoFoco(false)',
    '(keydown.escape)': 'dispensou.emit()',
  },
  template: `
    <div class="toast-entrada relative overflow-hidden rounded-2xl border shadow-xl" [class]="visual().cartao">
      <span class="absolute inset-y-0 left-0 w-1.5" [class]="visual().barra" aria-hidden="true"></span>

      <div class="flex items-start gap-3 py-4 pl-5 pr-3">
        <!-- Avatar: foto da outra parte; sem foto (ou se não carregar), as iniciais; sem nome, o ícone do tipo -->
        @if (toast().fotoUrl && !fotoFalhou()) {
          <img
            [src]="toast().fotoUrl"
            alt=""
            (error)="fotoFalhou.set(true)"
            class="size-12 shrink-0 rounded-full border-2 bg-white object-cover"
            [class]="toast().variacao === 'destaque' ? 'border-ponti-roxo' : 'border-white'"
          />
        } @else {
          <span
            class="flex size-12 shrink-0 items-center justify-center rounded-full text-base font-semibold"
            [class]="visual().circulo"
            aria-hidden="true"
          >
            @if (iniciaisDoAvatar(); as ini) {
              {{ ini }}
            } @else {
              <app-icone [nome]="visual().icone" [tamanho]="22" />
            }
          </span>
        }

        <div class="min-w-0 flex-1">
          <p class="font-semibold leading-snug" [class]="visual().titulo">{{ toast().titulo }}</p>
          @if (toast().horario; as horario) {
            <p class="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-ponti-lilas/40 px-3 py-0.5 text-sm font-semibold text-ponti-marinho">
              <app-icone nome="agenda-relogio" [tamanho]="15" />
              às {{ horario }}
            </p>
          }
          <p class="mt-1 text-sm" [class]="visual().texto">{{ toast().mensagem }}</p>
          @if (toast().acao; as acao) {
            <button
              type="button"
              (click)="acionou.emit()"
              class="mt-3 cursor-pointer rounded-lg px-5 py-1.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2"
              [class]="visual().botao"
            >
              {{ acao.rotulo }}
            </button>
          }
        </div>

        <button
          type="button"
          (click)="dispensou.emit()"
          aria-label="Fechar aviso"
          class="-mr-1 -mt-1 shrink-0 cursor-pointer rounded-lg p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          [class]="visual().fechar"
        >
          <app-icone nome="fechar" [tamanho]="18" />
        </button>
      </div>

      @if (toast().duracaoMs) {
        <span
          class="toast-contagem absolute inset-x-0 bottom-0 h-1 origin-left"
          [class]="visual().contagem"
          [style.animation-duration.ms]="toast().duracaoMs"
          [style.animation-play-state]="pausado() ? 'paused' : 'running'"
          aria-hidden="true"
        ></span>
      }
    </div>
  `,
})
export class ToastCardComponent implements OnInit, OnDestroy {
  toast = input.required<Toast>();

  // Acabou o tempo
  expirou = output<void>();
  // A pessoa fechou no X (ou Esc)
  dispensou = output<void>();
  // A pessoa clicou no botão de ação
  acionou = output<void>();

  readonly pausado = signal(false);
  readonly fotoFalhou = signal(false);
  readonly iniciaisDoAvatar = computed(() => (this.toast().avatarNome ? iniciais(this.toast().avatarNome ?? '') : ''));
  readonly visual = computed(() => VISUAIS[this.toast().variacao]);

  private mouse = false;
  private foco = false;
  private restanteMs = 0;
  private iniciouEm = 0;
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  ngOnInit() {
    this.restanteMs = this.toast().duracaoMs ?? 0;
    this.retomar();
  }

  ngOnDestroy() {
    clearTimeout(this.temporizador);
  }

  aoMouse(dentro: boolean) {
    this.mouse = dentro;
    this.atualizarPausa();
  }

  aoFoco(dentro: boolean) {
    this.foco = dentro;
    this.atualizarPausa();
  }

  private atualizarPausa() {
    if (this.mouse || this.foco) this.pausar();
    else this.retomar();
  }

  private pausar() {
    if (this.pausado() || this.restanteMs <= 0) return;
    clearTimeout(this.temporizador);
    this.restanteMs = Math.max(0, this.restanteMs - (Date.now() - this.iniciouEm));
    this.pausado.set(true);
  }

  private retomar() {
    if (this.restanteMs <= 0) return;
    clearTimeout(this.temporizador);
    this.pausado.set(false);
    this.iniciouEm = Date.now();
    this.temporizador = setTimeout(() => this.expirou.emit(), this.restanteMs);
  }
}
