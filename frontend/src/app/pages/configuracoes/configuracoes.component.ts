import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ContaService } from '../../auth/conta.service';
import { nomeArquivoMeusDados, salvarArquivo } from '../../shared/download.utils';
import { EMAIL_CONTATO } from '../termos/termos';
import { Observable } from 'rxjs';
import { SessaoService } from '../../auth/sessao.service';
import { mensagemDeErro } from '../../auth/mensagem-erro';
import { MentorService } from '../../mentores/mentor.service';
import { StartupService } from '../../startups/startup.service';

// Configurações da conta: dados de acesso, sair e excluir a conta (com confirmação digitada).
@Component({
  selector: 'app-configuracoes',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="mx-auto max-w-3xl pb-12 pt-4 md:pt-6">
      <h1 class="text-3xl font-medium max-md:hidden sm:text-4xl">Configurações</h1>

      <div class="mt-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-6 md:mt-8">
        <h2 class="text-lg font-semibold">Conta</h2>
        <dl class="mt-4 grid gap-4 sm:grid-cols-2">
          <div><dt class="text-sm text-gray-500">E-mail de acesso</dt><dd class="font-medium">{{ email() }}</dd></div>
          <div><dt class="text-sm text-gray-500">Tipo de conta</dt><dd class="font-medium">{{ tipo() }}</dd></div>
        </dl>
        <button type="button" (click)="sair()" class="mt-6 cursor-pointer rounded-lg border border-gray-300 px-5 py-2 font-medium text-gray-700 transition hover:bg-gray-50">
          Sair da conta
        </button>
      </div>

      <div class="mt-6 rounded-xl border border-gray-200 bg-white p-6">
        <h2 class="text-lg font-semibold">Privacidade (LGPD)</h2>
        <p class="mt-2 text-gray-600">
          Seus dados de contato não aparecem no seu perfil. O WhatsApp só é mostrado à outra parte de uma mentoria
          confirmada, e apenas se você autorizar em "Editar perfil". As sessões acontecem pelo link do Google Meet
          enviado pelo mentor, e do cartão guardamos só a bandeira e os 4 últimos dígitos.
        </p>
        <p class="mt-3 text-gray-600">
          Leia os <a routerLink="/termos" class="font-medium text-ponti-marinho underline decoration-ponti-lilas underline-offset-4">Termos de Uso</a>
          e a <a routerLink="/privacidade" class="font-medium text-ponti-marinho underline decoration-ponti-lilas underline-offset-4">Política de Privacidade</a>.
          Dúvidas ou pedidos sobre seus dados: <a [href]="'mailto:' + emailContato" class="font-medium text-ponti-marinho underline decoration-ponti-lilas underline-offset-4">{{ emailContato }}</a>
        </p>

        <div class="mt-5 rounded-lg bg-ponti-lilas/10 p-4">
          <h3 class="font-medium text-ponti-marinho">Seus dados</h3>
          <p class="mt-1 text-sm text-gray-600">Baixe um arquivo com tudo que a Ponti guarda sobre você: conta, perfil, mentorias, avaliações e acompanhamentos.</p>
          @if (erroDownload()) {
            <p class="mt-2 text-sm text-red-700" role="alert">{{ erroDownload() }}</p>
          }
          @if (baixou()) {
            <p class="mt-2 text-sm text-green-700" role="status">Pronto! O arquivo foi salvo na sua pasta de downloads.</p>
          }
          <button type="button" (click)="baixarDados()" [disabled]="baixando()"
                  class="mt-3 cursor-pointer rounded-lg bg-ponti-roxo px-5 py-2 font-medium text-white transition hover:brightness-95 disabled:cursor-default disabled:opacity-60">
            {{ baixando() ? 'Preparando...' : 'Baixar meus dados' }}
          </button>
        </div>
      </div>

      <div class="mt-6 rounded-xl border border-red-200 bg-red-50/50 p-6">
        <h2 class="text-lg font-semibold text-red-800">Excluir conta</h2>
        <p class="mt-2 text-gray-700">
          Apaga seu perfil, seu login e todas as mentorias, avaliações e sugestões ligadas a ele. Não dá para desfazer.
        </p>
        <label class="mt-4 grid max-w-sm gap-1">
          <span class="text-sm text-gray-700">Para confirmar, digite <strong>EXCLUIR</strong></span>
          <input name="confirmacao" [(ngModel)]="confirmacao" class="campo" autocomplete="off" />
        </label>
        @if (erro()) {
          <p class="mt-3 text-red-700" role="alert">{{ erro() }}</p>
        }
        <button
          type="button"
          (click)="excluir()"
          [disabled]="confirmacao !== 'EXCLUIR' || excluindo()"
          class="mt-4 cursor-pointer rounded-lg bg-red-600 px-5 py-2 font-medium text-white transition hover:bg-red-700 disabled:cursor-default disabled:opacity-40"
        >
          {{ excluindo() ? 'Excluindo...' : 'Excluir minha conta' }}
        </button>
      </div>
    </section>
  `,
})
export class ConfiguracoesComponent {
  private sessao = inject(SessaoService);
  private mentorService = inject(MentorService);
  private startupService = inject(StartupService);
  private router = inject(Router);
  private contaService = inject(ContaService);

  readonly emailContato = EMAIL_CONTATO;
  baixando = signal(false);
  baixou = signal(false);
  erroDownload = signal('');

  email = computed(() => this.sessao.usuario()?.email ?? '');
  tipo = computed(() => (this.sessao.tipo() === 'MENTOR' ? 'Mentor' : 'Startup'));
  confirmacao = '';
  excluindo = signal(false);
  erro = signal('');

  // LGPD: baixa o arquivo com todos os dados da conta (o download fica no registro de auditoria)
  baixarDados() {
    if (this.baixando()) return;
    this.baixando.set(true);
    this.baixou.set(false);
    this.erroDownload.set('');
    this.contaService.baixarMeusDados().subscribe({
      next: (arquivo) => {
        salvarArquivo(arquivo, nomeArquivoMeusDados());
        this.baixando.set(false);
        this.baixou.set(true);
      },
      error: () => {
        this.baixando.set(false);
        this.erroDownload.set('Não foi possível baixar seus dados agora. Tente de novo em instantes.');
      },
    });
  }

  sair() {
    this.sessao.sair();
    this.router.navigateByUrl('/bem-vindo');
  }

  excluir() {
    const mentorId = this.sessao.mentorId();
    const startupId = this.sessao.startupId();
    const pedido: Observable<void> | null = mentorId !== null ? this.mentorService.excluir(mentorId) : startupId !== null ? this.startupService.excluir(startupId) : null;
    if (!pedido || this.confirmacao !== 'EXCLUIR') return;
    this.excluindo.set(true);
    pedido.subscribe({
      next: () => this.sair(),
      error: (e: HttpErrorResponse) => {
        this.excluindo.set(false);
        this.erro.set(mensagemDeErro(e, 'Não foi possível excluir a conta.'));
      },
    });
  }
}
