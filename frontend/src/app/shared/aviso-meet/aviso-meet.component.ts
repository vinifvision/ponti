import { Component, computed, signal, viewChild } from '@angular/core';
import { JanelaModalComponent } from '../janela-modal/janela-modal.component';
import { linkSeguro } from '../mentoria.utils';
import type { PapelNaReuniao } from '../toast/toast.model';

type ContextoAviso = 'CONFIRMACAO' | 'ENTRADA';

const CHAVE_OCULTAR = 'ponti.aviso-meet.oculto';

function avisoOculto(): boolean {
  try {
    return localStorage.getItem(CHAVE_OCULTAR) === '1';
  } catch {
    return false;
  }
}

function ocultarAviso() {
  try {
    localStorage.setItem(CHAVE_OCULTAR, '1');
  } catch {
    // Sem localStorage (ex.: modo privado): o aviso volta a aparecer nas próximas vezes.
  }
}

// Aviso informativo sobre o tempo das reuniões do Google Meet, em dois momentos:
//  - CONFIRMACAO: o mentor acabou de confirmar a mentoria com o link do Meet (só informa);
//  - ENTRADA: a pessoa clicou em "Entrar na reunião" (explica e, ao continuar, abre o Meet em outra aba).
//    Vale para a startup e para o mentor (o texto muda: quem criou a reunião é o mentor).
// Regra do Google: em contas gratuitas, reuniões com 3 ou mais pessoas duram até 60 minutos;
// reuniões só entre duas pessoas (1:1) duram até 24 horas. O limite segue a conta de quem criou a reunião.
// Uso: <app-aviso-meet #avisoMeet /> e avisoMeet.avisarConfirmacao(nome) ou avisoMeet.entrar(link).
@Component({
  selector: 'app-aviso-meet',
  standalone: true,
  imports: [JanelaModalComponent],
  template: `
    <app-janela-modal [titulo]="titulo()" [descricao]="descricao()">
      <div class="grid gap-3 sm:grid-cols-2">
        <div class="rounded-2xl border border-ponti-lilas bg-ponti-lilas/15 p-4">
          <p class="text-sm font-medium text-ponti-marinho">Só duas pessoas (1:1)</p>
          <p class="mt-1 text-3xl font-semibold text-ponti-marinho">até 24 h</p>
          <p class="mt-1 text-sm text-gray-600">Mentor e startup na chamada: sem corte de 60 minutos.</p>
        </div>
        <div class="rounded-2xl border border-ponti-amarelo bg-ponti-amarelo/10 p-4">
          <p class="text-sm font-medium text-ponti-marinho">3 ou mais pessoas</p>
          <p class="mt-1 text-3xl font-semibold text-ponti-marinho">até 60 min</p>
          <p class="mt-1 text-sm text-gray-600">Vale em conta Google gratuita. A chamada termina para todos.</p>
        </div>
      </div>

      <p class="mt-4 text-sm text-gray-600">{{ dica() }}</p>

      @if (contexto() === 'ENTRADA') {
        <label class="mt-4 flex cursor-pointer items-center gap-3 text-sm text-gray-700">
          <input
            type="checkbox"
            [checked]="naoMostrarMais()"
            (change)="naoMostrarMais.set($any($event.target).checked)"
            class="size-5 shrink-0 accent-ponti-roxo"
          />
          Não mostrar este aviso de novo
        </label>
      }

      <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        @if (contexto() === 'ENTRADA') {
          <button
            type="button"
            (click)="janela().fechar()"
            class="cursor-pointer rounded-lg border border-gray-300 bg-white px-6 py-2.5 font-medium text-gray-800 transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-marinho"
          >
            Agora não
          </button>
          <button
            type="button"
            autofocus
            (click)="continuar()"
            class="cursor-pointer rounded-lg bg-ponti-roxo px-6 py-2.5 font-medium text-white transition-colors hover:bg-ponti-roxo/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-marinho"
          >
            Entrar no Google Meet
          </button>
        } @else {
          <button
            type="button"
            autofocus
            (click)="janela().fechar()"
            class="cursor-pointer rounded-lg bg-ponti-roxo px-8 py-2.5 font-medium text-white transition-colors hover:bg-ponti-roxo/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-marinho"
          >
            Entendi
          </button>
        }
      </div>
    </app-janela-modal>
  `,
})
export class AvisoMeetComponent {
  readonly janela = viewChild.required(JanelaModalComponent);

  contexto = signal<ContextoAviso>('ENTRADA');
  nome = signal('');
  papel = signal<PapelNaReuniao>('STARTUP');
  naoMostrarMais = signal(false);
  private link = signal<string | null>(null);

  titulo = computed(() => (this.contexto() === 'CONFIRMACAO' ? 'Mentoria confirmada' : 'Antes de entrar na reunião'));
  descricao = computed(() => {
    if (this.contexto() === 'ENTRADA') return 'A reunião acontece no Google Meet. Veja como funciona o tempo da chamada.';
    const quem = this.nome() ? this.nome() : 'A startup';
    return `${quem} já pode ver o link do Google Meet em Mentorias. Veja como funciona o tempo da reunião.`;
  });
  dica = computed(() => {
    if (this.contexto() === 'CONFIRMACAO' || this.papel() === 'MENTOR') {
      return 'O limite segue a conta Google de quem criou a reunião (a sua). Se mais gente entrar além de vocês dois, combinem o tempo antes.';
    }
    return 'O mentor criou a reunião, então vale a conta Google dele. Se mais gente da sua equipe entrar, combinem o tempo antes.';
  });

  // Mentor: logo depois de confirmar a mentoria com o link
  avisarConfirmacao(nomeDaStartup?: string | null) {
    this.contexto.set('CONFIRMACAO');
    this.papel.set('MENTOR');
    this.nome.set(nomeDaStartup ?? '');
    this.link.set(null);
    this.janela().abrir();
  }

  // Ao clicar em "Entrar na reunião" (na tela de Mentorias ou no card "começando agora").
  // Quem marcou "não mostrar de novo" entra direto.
  entrar(linkDaReuniao: string | null | undefined, papel: PapelNaReuniao = 'STARTUP') {
    const url = linkSeguro(linkDaReuniao);
    if (!url) return;
    this.papel.set(papel);
    if (avisoOculto()) {
      this.abrirReuniao(url);
      return;
    }
    this.contexto.set('ENTRADA');
    this.link.set(url);
    this.naoMostrarMais.set(false);
    this.janela().abrir();
  }

  continuar() {
    const url = this.link();
    if (this.naoMostrarMais()) ocultarAviso();
    this.janela().fechar();
    if (url) this.abrirReuniao(url);
  }

  private abrirReuniao(url: string) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
