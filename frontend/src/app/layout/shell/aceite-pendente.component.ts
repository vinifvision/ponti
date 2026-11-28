import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { mensagemDeErro } from '../../auth/mensagem-erro';
import { SessaoService } from '../../auth/sessao.service';

// Janela de aceite pendente (LGPD): aparece para quem ainda não aceitou a versão atual dos termos
// (conta criada antes dos termos ou termos que mudaram). Não fecha com Esc nem com clique fora:
// para continuar, a pessoa aceita ou sai da conta.
@Component({
  selector: 'app-aceite-pendente',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (pendente()) {
      <div class="fundo fixed inset-0 z-50 flex items-center justify-center bg-ponti-marinho/25 p-4 backdrop-blur-sm"
           role="dialog" aria-modal="true" aria-labelledby="titulo-aceite">
        <div class="janela w-[min(94vw,32rem)] rounded-3xl bg-white p-8 shadow-xl">
          <img src="logo-lilas.svg" alt="" class="w-24" />
          <h2 id="titulo-aceite" class="mt-6 text-2xl font-semibold text-ponti-marinho">Antes de continuar</h2>
          <p class="mt-3 leading-relaxed text-gray-600">
            Para seguir usando a Ponti, leia e aceite os
            <a routerLink="/termos" target="_blank" rel="noopener" class="font-medium text-ponti-marinho underline decoration-ponti-lilas underline-offset-4">Termos de Uso</a>
            e a
            <a routerLink="/privacidade" target="_blank" rel="noopener" class="font-medium text-ponti-marinho underline decoration-ponti-lilas underline-offset-4">Política de Privacidade</a>.
            Eles explicam, em linguagem simples, como a Ponti funciona e como cuidamos dos seus dados.
          </p>

          <label class="mt-6 flex cursor-pointer items-start gap-3 text-gray-700">
            <input type="checkbox" [checked]="marcado()" (change)="marcado.set($any($event.target).checked)"
                   class="mt-1 size-5 shrink-0 accent-ponti-roxo" />
            <span>Li e aceito os Termos de Uso e a Política de Privacidade</span>
          </label>

          @if (erro()) {
            <p class="mt-4 text-sm text-red-600" role="alert">{{ erro() }}</p>
          }

          <div class="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" (click)="sair()"
                    class="cursor-pointer rounded-full border border-gray-300 px-6 py-2.5 font-medium text-gray-700 transition hover:bg-gray-50">
              Sair da conta
            </button>
            <button type="button" (click)="aceitar()" [disabled]="!marcado() || salvando()"
                    class="cursor-pointer rounded-full bg-ponti-roxo px-6 py-2.5 font-medium text-white transition hover:brightness-95 disabled:cursor-default disabled:opacity-40">
              {{ salvando() ? 'Salvando...' : 'Continuar' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    @keyframes aparecer { from { opacity: 0; } to { opacity: 1; } }
    @keyframes subir {
      from { opacity: 0; transform: translateY(16px) scale(0.98); }
      to { opacity: 1; transform: none; }
    }
    .fundo { animation: aparecer 0.25s ease-out both; }
    .janela { animation: subir 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) 0.05s both; }
    @media (prefers-reduced-motion: reduce) {
      .fundo, .janela { animation: none; }
    }
  `,
})
export class AceitePendenteComponent {
  private sessao = inject(SessaoService);
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly pendente = computed(() => this.sessao.usuario()?.termosPendentes === true);
  readonly marcado = signal(false);
  readonly salvando = signal(false);
  readonly erro = signal('');

  aceitar() {
    if (!this.marcado() || this.salvando()) return;
    this.salvando.set(true);
    this.erro.set('');
    this.auth.aceitarTermosPendentes().subscribe({
      next: () => this.salvando.set(false),
      error: (e: HttpErrorResponse) => {
        this.salvando.set(false);
        this.erro.set(mensagemDeErro(e, 'Não foi possível salvar o aceite. Tente de novo.'));
      },
    });
  }

  sair() {
    this.sessao.sair();
    this.router.navigateByUrl('/bem-vindo');
  }
}
