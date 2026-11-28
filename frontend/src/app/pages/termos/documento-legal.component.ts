import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthCabecalhoComponent } from '../../layout/auth-layout/auth-cabecalho.component';
import { SessaoService } from '../../auth/sessao.service';
import { ATUALIZADO_EM, EMAIL_CONTATO, POLITICA_DE_PRIVACIDADE, TERMOS_DE_USO, VERSAO_TERMOS } from './termos';

// Páginas /termos e /privacidade (abertas a qualquer pessoa). O texto fica em termos.ts;
// a rota diz qual dos dois documentos mostrar (data: { documento: 'termos' | 'privacidade' }).
@Component({
  selector: 'app-documento-legal',
  standalone: true,
  imports: [AuthCabecalhoComponent, RouterLink],
  template: `
    <article class="w-full max-w-2xl text-gray-800">
      <app-auth-cabecalho />

      <header class="surgir mt-10 text-center">
        <h1 class="text-3xl font-semibold text-auth-marinho sm:text-4xl">{{ doc().titulo }}</h1>
        <p class="mt-2 text-sm text-gray-500">Versão {{ versao }}, atualizada em {{ atualizadoEm }}</p>
      </header>

      <section class="surgir mt-8 rounded-3xl bg-auth-lilas/15 p-6 sm:p-8" style="animation-delay: 60ms">
        <h2 class="text-lg font-semibold text-auth-marinho">Em resumo</h2>
        <ul class="mt-3 space-y-2">
          @for (item of doc().resumo; track item) {
            <li class="flex gap-3"><span class="mt-2 size-2 shrink-0 rounded-full bg-auth-lilas" aria-hidden="true"></span>{{ item }}</li>
          }
        </ul>
      </section>

      @for (secao of doc().secoes; track secao.titulo; let i = $index) {
        <section class="surgir mt-8" [style.animation-delay.ms]="100 + 30 * i">
          <h2 class="text-xl font-semibold text-auth-marinho">{{ i + 1 }}. {{ secao.titulo }}</h2>
          @for (p of secao.paragrafos ?? []; track p) {
            <p class="mt-3 leading-relaxed">{{ p }}</p>
          }
          @if (secao.itens) {
            <ul class="mt-3 list-disc space-y-2 pl-6 leading-relaxed marker:text-auth-lilas">
              @for (item of secao.itens; track item) {
                <li>{{ item }}</li>
              }
            </ul>
          }
        </section>
      }

      <section class="surgir mt-10 rounded-3xl border border-auth-lilas/60 p-6 text-center sm:p-8">
        <h2 class="text-lg font-semibold text-auth-marinho">Fale com a gente</h2>
        <p class="mt-2">Dúvidas ou pedidos sobre seus dados? Escreva para</p>
        <a [href]="'mailto:' + email" class="mt-1 inline-block font-medium text-auth-marinho underline decoration-auth-lilas underline-offset-4 hover:decoration-2">{{ email }}</a>
        <p class="mt-2 text-sm text-gray-500">Respondemos em até 15 dias.</p>
      </section>

      <nav class="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
        <a [routerLink]="outro().rota" class="text-auth-marinho underline decoration-auth-lilas underline-offset-4">Ler a {{ outro().nome }}</a>
        <a [routerLink]="voltar().rota" class="text-auth-marinho underline decoration-auth-lilas underline-offset-4">{{ voltar().texto }}</a>
      </nav>
    </article>
  `,
  styles: `
    @keyframes surgir {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: none; }
    }
    .surgir { animation: surgir 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
    @media (prefers-reduced-motion: reduce) {
      .surgir { animation: none; }
    }
  `,
})
export class DocumentoLegalComponent {
  private rota = inject(ActivatedRoute);
  private sessao = inject(SessaoService);

  private ehPrivacidade = this.rota.snapshot.data['documento'] === 'privacidade';
  readonly doc = computed(() => (this.ehPrivacidade ? POLITICA_DE_PRIVACIDADE : TERMOS_DE_USO));
  readonly outro = computed(() =>
    this.ehPrivacidade ? { rota: '/termos', nome: 'Termos de Uso' } : { rota: '/privacidade', nome: 'Política de Privacidade' },
  );
  // Para onde o link de voltar leva: o admin volta ao painel dele, startup e mentor às Configurações
  readonly voltar = computed(() => {
    if (!this.sessao.logado()) return { rota: '/bem-vindo', texto: 'Voltar ao início' };
    if (this.sessao.tipo() === 'ADMIN') return { rota: '/admin/painel', texto: 'Voltar ao painel' };
    return { rota: '/configuracoes', texto: 'Voltar para Configurações' };
  });
  readonly versao = VERSAO_TERMOS;
  readonly atualizadoEm = ATUALIZADO_EM;
  readonly email = EMAIL_CONTATO;
}
