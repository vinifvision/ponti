import { Component, OnInit, computed, input, output, signal } from '@angular/core';

interface InfoTRL {
  nivel: number;
  atual: string;
  meta: string;
}

interface FaseTRL {
  rotulo: string;
  de: number;
  ate: number;
}

// Card interativo da escala TRL (NASA): clicar num nível mostra o estágio atual e a próxima meta.
// Usado na landing; pode ser reaproveitado em outras telas passando "nivelInicial".
@Component({
  selector: 'app-trl-diagnostico-card',
  standalone: true,
  host: { class: 'block w-full max-w-5xl' },
  template: `
    <div class="rounded-[1.25rem] border border-[#e6e8f0] bg-white p-7 md:p-10 shadow-[0_16px_40px_rgba(0,20,90,0.06)]">
      <div class="mb-6 flex items-start justify-between gap-4 md:mb-8">
        <div>
          <p class="mb-1 text-[1.0rem] font-semibold uppercase tracking-wider text-gray-600">Diagnóstico de maturidade</p>
          <h3 class="text-xl font-bold md:text-2xl text-auth-marinho">Escala Tecnológica (NASA)</h3>
        </div>

        <div class="shrink-0 text-right">
          <span class="inline-block rounded-full bg-violet-100 px-5.5 py-1 text-lg font-bold text-violet-700">TRL {{ nivelAtivo() }}</span>
          <span class="mt-1 block text-[1.0rem] font-medium text-gray-600">Em evolução</span>
        </div>
      </div>

      <div class="mb-2.5 flex gap-1.5 md:gap-2.5" role="group" aria-label="Níveis TRL de 1 a 9">
        @for (item of niveis; track item.nivel) {
          <button
            type="button"
            class="h-10 flex-1 cursor-pointer rounded-lg text-sm md:h-14 md:text-base transition-[background-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-auth-marinho motion-reduce:transition-none"
            [class]="classeBotao(item.nivel)"
            [attr.aria-pressed]="item.nivel === nivelAtivo()"
            [attr.aria-label]="'TRL ' + item.nivel"
            (click)="selecionarNivel(item.nivel)"
          >
            {{ '0' + item.nivel }}
          </button>
        }
      </div>

      <div class="mb-5 flex flex-wrap justify-between gap-x-3 gap-y-1 px-0.5 text-[0.8rem] md:mb-7 md:text-sm" aria-hidden="true">
        @for (fase of fases; track fase.rotulo) {
          <span class="whitespace-nowrap" [class]="faseAtiva(fase) ? 'font-semibold text-violet-700' : 'font-medium text-gray-600'">
            {{ fase.rotulo }} ({{ fase.de }}–{{ fase.ate }})
          </span>
        }
      </div>

      <div class="mb-4 h-px bg-[#f1f3f8]"></div>

      <div class="flex flex-col gap-2.5 text-lg md:gap-3.5 md:text-base" aria-live="polite">
        <div class="flex items-center gap-2.5">
          <span class="size-2 shrink-0 rounded-full bg-violet-500" aria-hidden="true"></span>
          <p class="leading-snug text-gray-700"><strong class="font-semibold text-lg-marinho">Estágio atual:</strong> {{ infoAtual().atual }}</p>
        </div>
        <div class="flex items-center gap-2.5">
          <svg class="shrink-0 text-violet-500" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m4 12 5 5L20 6" />
          </svg>
          <p class="leading-snug text-gray-700"><strong class="font-semibold text-auth-marinho">Próxima meta:</strong> {{ infoAtual().meta }}</p>
        </div>
      </div>
    </div>
  `,
})
export class TrlDiagnosticoCardComponent implements OnInit {
  nivelInicial = input(6);
  nivelSelecionado = output<number>();

  readonly nivelAtivo = signal(6);

  readonly niveis: InfoTRL[] = [
    { nivel: 1, atual: 'Princípios básicos observados e reportados', meta: 'Formulação do conceito tecnológico (TRL 2)' },
    { nivel: 2, atual: 'Conceito e aplicação tecnológica formulados', meta: 'Prova de conceito experimental (TRL 3)' },
    { nivel: 3, atual: 'Função crítica validada em laboratório/estudo', meta: 'Validação de componentes em laboratório (TRL 4)' },
    { nivel: 4, atual: 'Componentes validados em ambiente de laboratório', meta: 'Validação em ambiente relevante (TRL 5)' },
    { nivel: 5, atual: 'Componentes validados em ambiente relevante', meta: 'Demonstração de protótipo em ambiente relevante (TRL 6)' },
    { nivel: 6, atual: 'Protótipo validado em ambiente relevante', meta: 'Teste piloto com usuários reais (TRL 7)' },
    { nivel: 7, atual: 'Protótipo demonstrado em ambiente operacional', meta: 'Sistema completo concluído e qualificado (TRL 8)' },
    { nivel: 8, atual: 'Sistema real concluído e qualificado', meta: 'Sistema comprovado em operação real em escala (TRL 9)' },
    { nivel: 9, atual: 'Sistema real comprovado em operação contínua', meta: 'Escala comercial e evolução contínua do produto' },
  ];

  readonly fases: FaseTRL[] = [
    { rotulo: 'Ideação', de: 1, ate: 2 },
    { rotulo: 'Validação', de: 3, ate: 4 },
    { rotulo: 'Protótipo', de: 5, ate: 6 },
    { rotulo: 'Mercado', de: 7, ate: 9 },
  ];

  readonly infoAtual = computed(() => this.niveis.find((n) => n.nivel === this.nivelAtivo()) ?? this.niveis[5]);

  ngOnInit(): void {
    const inicial = this.nivelInicial();
    if (inicial >= 1 && inicial <= 9) this.nivelAtivo.set(inicial);
  }

  selecionarNivel(nivel: number): void {
    if (nivel < 1 || nivel > 9) return;
    this.nivelAtivo.set(nivel);
    this.nivelSelecionado.emit(nivel);
  }

  // Níveis já vencidos ficam em lilás claro, o atual em destaque e os próximos em cinza
  classeBotao(nivel: number): string {
    const ativo = this.nivelAtivo();
    if (nivel === ativo) return 'bg-violet-500 font-bold text-white ring-[3px] ring-violet-200';
    if (nivel < ativo) return 'bg-violet-100 font-semibold text-violet-700 hover:bg-violet-200';
    return 'bg-gray-100 font-semibold text-gray-500 hover:bg-gray-200';
  }

  faseAtiva(fase: FaseTRL): boolean {
    const n = this.nivelAtivo();
    return n >= fase.de && n <= fase.ate;
  }
}
