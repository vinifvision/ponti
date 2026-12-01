import { Component, ElementRef, effect, input, model, output, signal, viewChild } from '@angular/core';
import { IconeComponent } from '../icone/icone.component';

let proximoId = 0;

// Bottom sheet do celular (some a partir de "md"): sobe de baixo para cima, escurece o fundo,
// fecha no toque no fundo, no "X", no Esc ou arrastando para baixo. O conteúdo vem por <ng-content>.
@Component({
  selector: 'app-folha-inferior',
  standalone: true,
  imports: [IconeComponent],
  host: { class: 'md:hidden', '(document:keydown.escape)': 'fechar()' },
  template: `
    <div
      class="fixed inset-0 z-50 transition-[visibility] duration-300"
      [class]="aberta() ? 'visible' : 'invisible'"
      [attr.inert]="aberta() ? null : ''"
    >
      <div
        class="absolute inset-0 bg-black/45 transition-opacity duration-300 motion-reduce:transition-none"
        [class]="aberta() ? 'opacity-100' : 'opacity-0'"
        (click)="fechar()"
        aria-hidden="true"
      ></div>

      <section
        #painel
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="idTitulo"
        tabindex="-1"
        class="absolute inset-x-0 bottom-0 mx-auto flex max-h-[88dvh] max-w-md flex-col rounded-t-3xl bg-white shadow-[0_-12px_40px_-12px_rgba(31,26,163,0.35)] outline-none transition-transform duration-300 ease-out motion-reduce:transition-none"
        [class]="aberta() ? 'translate-y-0' : 'translate-y-full'"
        [class.transition-none]="arrasto() > 0"
        [style.transform]="arrasto() > 0 ? 'translateY(' + arrasto() + 'px)' : null"
      >
        <!-- Alça + título: arraste para baixo para fechar -->
        <div
          class="touch-none select-none"
          (pointerdown)="comecarArrasto($event)"
          (pointermove)="mover($event)"
          (pointerup)="soltar()"
          (pointercancel)="soltar()"
        >
          <div class="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-gray-300" aria-hidden="true"></div>
          <div class="flex items-center justify-between gap-3 px-5 pb-2 pt-3">
            <h2 [id]="idTitulo" class="text-lg font-semibold text-ponti-marinho">{{ titulo() }}</h2>
            <button
              type="button"
              (click)="fechar()"
              (pointerdown)="$event.stopPropagation()"
              aria-label="Fechar"
              class="-mr-2 flex size-13 items-center justify-center rounded-full text-gray-700 transition-colors hover:bg-gray-100 active:bg-gray-200 focus-visible:outline-2 focus-visible:outline-ponti-roxo"
            >
              <app-icone nome="fechar" [tamanho]="22" />
            </button>
          </div>
        </div>

        <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
          <ng-content />
        </div>

        <div class="flex gap-3 border-t border-gray-100 bg-white px-5 pt-3" style="padding-bottom: calc(0.75rem + env(safe-area-inset-bottom, 0px))">
          <button
            type="button"
            (click)="limpar.emit()"
            [disabled]="!podeLimpar()"
            class="flex min-h-13 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-300 bg-white px-5 font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-default disabled:text-gray-400"
          >
            Limpar
          </button>
          <button
            type="button"
            (click)="fechar()"
            class="flex min-h-13 flex-1 cursor-pointer items-center justify-center rounded-xl bg-ponti-roxo px-4 font-medium text-white transition-colors hover:bg-ponti-roxo/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-marinho"
          >
            {{ rotuloAplicar() }}
          </button>
        </div>
      </section>
    </div>
  `,
})
export class FolhaInferiorComponent {
  aberta = model(false);
  titulo = input('Filtros');
  rotuloAplicar = input('Ver resultados');
  podeLimpar = input(true);
  limpar = output<void>();

  readonly idTitulo = `folha-${proximoId++}`;
  arrasto = signal(0);
  private inicioY: number | null = null;
  private painel = viewChild<ElementRef<HTMLElement>>('painel');

  constructor() {
    // Ao abrir, o foco vai para a janela (leitores de tela e teclado)
    effect(() => {
      if (this.aberta()) setTimeout(() => this.painel()?.nativeElement.focus({ preventScroll: true }), 50);
    });
  }

  fechar() {
    this.aberta.set(false);
  }

  comecarArrasto(e: PointerEvent) {
    this.inicioY = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  mover(e: PointerEvent) {
    if (this.inicioY === null) return;
    this.arrasto.set(Math.max(0, e.clientY - this.inicioY));
  }

  soltar() {
    if (this.inicioY === null) return;
    const passou = this.arrasto() > 110;
    this.inicioY = null;
    this.arrasto.set(0);
    if (passou) this.fechar();
  }
}
