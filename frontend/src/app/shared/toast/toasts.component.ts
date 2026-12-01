import { Component, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { NotificacaoService } from '../../notificacoes/notificacao.service';
import { AvisoMeetComponent } from '../aviso-meet/aviso-meet.component';
import { ToastCardComponent } from './toast-card.component';
import { Toast } from './toast.model';
import { ToastService } from './toast.service';

// Pilha de cards flutuantes no canto superior direito da tela (de cima para baixo; no celular ocupa a largura toda), em todas as telas logadas (fica no shell).
// Também hospeda o aviso do Google Meet: assim o botão "Entrar" de "Sua mentoria está começando agora!"
// funciona de qualquer página, com o mesmo modal informativo da tela de Mentorias.
@Component({
  selector: 'app-toasts',
  standalone: true,
  imports: [ToastCardComponent, AvisoMeetComponent],
  template: `
    <!-- "pointer-events-none": o espaço vazio ao redor dos cards não bloqueia cliques na página -->
    <section
      aria-label="Avisos da Ponti"
      class="pointer-events-none fixed left-4 right-4 top-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:w-[26rem]"
    >
      @for (t of toasts(); track t.id) {
        <app-toast-card
          [toast]="t"
          (expirou)="toastService.fechar(t.id)"
          (dispensou)="dispensar(t)"
          (acionou)="acionar(t)"
        />
      }
    </section>
    <app-aviso-meet />
  `,
})
export class ToastsComponent {
  readonly toastService = inject(ToastService);
  private notificacoes = inject(NotificacaoService);
  private router = inject(Router);
  private avisoMeet = viewChild.required(AvisoMeetComponent);

  readonly toasts = this.toastService.toasts;

  // X ou Esc: a pessoa viu o aviso, então a notificação correspondente deixa de contar como nova
  dispensar(t: Toast) {
    this.toastService.fechar(t.id);
    if (t.notificacaoId) this.notificacoes.marcarComoLida(t.notificacaoId);
  }

  acionar(t: Toast) {
    const acao = t.acao;
    this.dispensar(t);
    if (!acao) return;
    if (acao.tipo === 'ENTRAR_REUNIAO') {
      this.avisoMeet().entrar(acao.link, acao.papel);
      return;
    }
    this.router.navigate([acao.caminho], { queryParams: acao.aba ? { aba: acao.aba } : undefined });
  }
}
