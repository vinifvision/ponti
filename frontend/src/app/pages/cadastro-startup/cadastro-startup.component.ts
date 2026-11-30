import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AceiteTermosComponent } from '../../shared/aceite-termos/aceite-termos.component';
import { VERSAO_TERMOS } from '../termos/termos';
import { AuthService } from '../../auth/auth.service';
import { mensagemDeErro } from '../../auth/mensagem-erro';
import { SessaoService } from '../../auth/sessao.service';
import { SENHA_MINIMA, validarConta, validarWhatsapp } from '../../auth/validacao-cadastro';
import { AuthCabecalhoComponent } from '../../layout/auth-layout/auth-cabecalho.component';
import { StartupService } from '../../startups/startup.service';
import { SETORES } from '../../shared/areas-atuacao';
import { OPCOES_ORCAMENTO, OrcamentoSessao, RespostasMaturidade } from '../../models';
import { SeletorBuscaComponent } from '../../shared/seletor-busca/seletor-busca.component';
import { SeletorTemasComponent } from '../../shared/seletor-temas/seletor-temas.component';
import { QuestionarioMaturidadeComponent } from '../../shared/questionario-maturidade/questionario-maturidade.component';
import { NIVEL_MAXIMO, NOMES_NIVEIS, calcularNivel } from '../../shared/maturidade';
import { idVideoYoutube, linkSeguro } from '../../shared/mentoria.utils';
import { UFS } from '../../shared/ufs';

// Cadastro da startup em três etapas:
// 1. questionário de maturidade (componente app-questionario-maturidade, com prova nos níveis 6 a 9);
// 2. resultado com o nível (prévia calculada aqui, com a mesma regra do servidor);
// 3. criação da conta (nome, área de atuação, sobre, e-mail e senha).
// O cadastro na API não recebe o nível: logo depois de criar a conta (e entrar),
// as respostas e as provas vão para PUT /startups/{id}/maturidade, e o servidor calcula e grava o nível.
@Component({
  selector: 'app-cadastro-startup',
  standalone: true,
  imports: [
    AceiteTermosComponent,
    AuthCabecalhoComponent,
    FormsModule,
    QuestionarioMaturidadeComponent,
    SeletorBuscaComponent,
    SeletorTemasComponent,
  ],
  templateUrl: './cadastro-startup.component.html',
})
export class CadastroStartupComponent {
  private router = inject(Router);
  private auth = inject(AuthService);
  private sessao = inject(SessaoService);
  private startupService = inject(StartupService);

  readonly niveis = Array.from({ length: NIVEL_MAXIMO }, (_, i) => i + 1);
  readonly senhaMinima = SENHA_MINIMA;

  // Respostas e provas do questionário. Só tem valor quando ele terminou.
  maturidade = signal<RespostasMaturidade | null>(null);
  // Prévia do nível (o servidor recalcula com a mesma regra ao gravar)
  nivel = computed(() => {
    const m = this.maturidade();
    return m ? calcularNivel(m.respostas) : null;
  });

  // Depois do resultado do questionário vem a etapa de criar a conta.
  etapaConta = signal(false);
  nome = '';
  readonly setores = SETORES;
  areaAtuacao = '';

  get areaSelecionada(): string[] {
    return this.areaAtuacao ? [this.areaAtuacao] : [];
  }
  set areaSelecionada(v: string[]) {
    this.areaAtuacao = v[0] ?? '';
  }
  sobre = '';
  email = '';
  // Opcional para a startup
  whatsapp = '';
  // A startup decide se o WhatsApp aparece para o mentor nas mentorias confirmadas (começa desmarcado)
  compartilharWhatsapp = false;
  aceitouTermos = false;
  senha = '';
  necessidades = signal<string[]>([]);
  // Investimento pretendido por sessão (opcional): '' = não informou
  orcamentoSessao: OrcamentoSessao | '' = '';
  readonly opcoesOrcamento = OPCOES_ORCAMENTO;
  // Perfil público (opcionais)
  readonly ufs = UFS;
  cidade = '';
  estado = '';
  site = '';
  videoPitchUrl = '';

  // Fica true quando a conta já foi criada mas o nível ainda não foi gravado (ex.: a rede caiu).
  // Assim, tentar de novo só regrava o nível, em vez de tentar criar a conta outra vez.
  contaCriada = signal(false);
  salvando = signal(false);
  erro = signal('');

  nomeNivel = computed(() => NOMES_NIVEIS[this.nivel() ?? 1]);

  concluir(respostas: RespostasMaturidade) {
    this.maturidade.set(respostas);
  }

  refazer() {
    this.maturidade.set(null);
    this.erro.set('');
  }

  continuar() {
    if (this.nivel() === null) return;
    this.erro.set('');
    this.etapaConta.set(true);
  }

  voltarParaResultado() {
    this.erro.set('');
    this.etapaConta.set(false);
  }

  criarConta() {
    if (this.nivel() === null || this.salvando()) return;

    if (this.contaCriada()) {
      this.salvarNivel();
      return;
    }

    const campos = { nome: this.nome, areaAtuacao: this.areaAtuacao, sobre: this.sobre, email: this.email, senha: this.senha };
    const erro = validarConta(campos) || validarWhatsapp(this.whatsapp, false);
    if (erro) {
      this.erro.set(erro);
      return;
    }
    if (this.necessidades().length === 0) {
      this.erro.set('Escolha pelo menos um tema em que a sua startup precisa de ajuda.');
      return;
    }
    if (this.site.trim() && !linkSeguro(this.site)) {
      this.erro.set('O link do site não parece válido.');
      return;
    }
    if (this.videoPitchUrl.trim() && !idVideoYoutube(this.videoPitchUrl)) {
      this.erro.set('Use um link de vídeo do YouTube no pitch.');
      return;
    }
    if (!this.aceitouTermos) {
      this.erro.set('Para criar a conta, aceite os Termos de Uso e a Política de Privacidade.');
      return;
    }

    this.salvando.set(true);
    this.erro.set('');

    const whatsapp = this.whatsapp.trim() || undefined;
    const compartilharWhatsapp = !!whatsapp && this.compartilharWhatsapp;
    this.auth.cadastrarStartup({ ...campos, whatsapp, compartilharWhatsapp, necessidades: this.necessidades(), orcamentoSessao: this.orcamentoSessao || undefined, cidade: this.cidade.trim() || undefined, estado: this.estado || undefined, site: linkSeguro(this.site) ?? undefined, videoPitchUrl: this.videoPitchUrl.trim() || undefined, aceitouTermos: true, versaoTermos: VERSAO_TERMOS }).subscribe({
      // Conta criada e login feito: agora grava o nível do questionário
      next: () => {
        this.contaCriada.set(true);
        this.salvarNivel();
      },
      error: (e: HttpErrorResponse) => {
        this.erro.set(mensagemDeErro(e, 'Não foi possível criar a conta. Confira os dados e tente de novo.'));
        this.salvando.set(false);
      },
    });
  }

  // Envia o questionário da startup recém-criada (o servidor calcula e grava o nível) e entra no sistema
  private salvarNivel() {
    const maturidade = this.maturidade();
    const startupId = this.sessao.startupId();
    if (maturidade === null || startupId === null) return;

    this.salvando.set(true);
    this.erro.set('');

    this.startupService.responderMaturidade(startupId, maturidade).subscribe({
      next: () => this.router.navigateByUrl('/encontrar-mentores'),
      error: (e: HttpErrorResponse) => {
        this.erro.set(mensagemDeErro(e, 'Sua conta foi criada, mas não foi possível salvar o nível. Tente de novo.'));
        this.salvando.set(false);
      },
    });
  }
}
