import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessaoService } from '../../auth/sessao.service';
import { mensagemDeErro } from '../../auth/mensagem-erro';
import { RespostasMaturidade, ResultadoMaturidade } from '../../models';
import { NIVEL_MAXIMO, NOMES_NIVEIS } from '../../shared/maturidade';
import { QuestionarioMaturidadeComponent } from '../../shared/questionario-maturidade/questionario-maturidade.component';
import { StartupService } from '../../startups/startup.service';

// "Refazer questionário" (rota /perfil/maturidade, só startup): o mesmo questionário do cadastro.
// Ao terminar, envia as respostas e as provas para o servidor, que calcula e grava o nível.
// Se o nível gravado ficar abaixo do que as respostas dariam, mostra qual prova faltou.
@Component({
  selector: 'app-refazer-maturidade',
  standalone: true,
  imports: [QuestionarioMaturidadeComponent, RouterLink],
  templateUrl: './refazer-maturidade.component.html',
})
export class RefazerMaturidadeComponent {
  private sessao = inject(SessaoService);
  private startupService = inject(StartupService);

  readonly niveis = Array.from({ length: NIVEL_MAXIMO }, (_, i) => i + 1);

  resultado = signal<ResultadoMaturidade | null>(null);
  enviando = signal(false);
  erro = signal('');
  // Guardado para "Tentar de novo" sem refazer tudo, se a rede cair
  private ultimasRespostas: RespostasMaturidade | null = null;

  nomeNivel = computed(() => NOMES_NIVEIS[this.resultado()?.nivel ?? 1]);

  concluir(respostas: RespostasMaturidade) {
    this.ultimasRespostas = respostas;
    this.enviar();
  }

  enviar() {
    const startupId = this.sessao.startupId();
    if (!this.ultimasRespostas || startupId === null || this.enviando()) return;

    this.enviando.set(true);
    this.erro.set('');
    this.startupService.responderMaturidade(startupId, this.ultimasRespostas).subscribe({
      next: (r) => {
        this.resultado.set(r);
        this.enviando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.erro.set(mensagemDeErro(e, 'Não foi possível salvar o seu nível. Tente de novo.'));
        this.enviando.set(false);
      },
    });
  }

  refazer() {
    this.resultado.set(null);
    this.ultimasRespostas = null;
    this.erro.set('');
  }
}
