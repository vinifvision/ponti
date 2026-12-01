import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { Observable, forkJoin } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PerfilLogadoService } from '../../auth/perfil-logado.service';
import { SessaoService } from '../../auth/sessao.service';
import { mensagemDeErro } from '../../auth/mensagem-erro';
import { validarWhatsapp } from '../../auth/validacao-cadastro';
import { MentorService } from '../../mentores/mentor.service';
import { ContatoPrivado, Mentor, Startup, OPCOES_ORCAMENTO } from '../../models';
import { NIVEL_MAXIMO, nomeDoNivel } from '../../shared/maturidade.utils';
import { StartupService } from '../../startups/startup.service';
import { iniciais } from '../../shared/texto.utils';
import { formatarWhatsapp } from '../../shared/whatsapp.utils';
import { linkSeguro } from '../../shared/mentoria.utils';
import { UFS } from '../../shared/ufs';
import { EditorCertificacoesComponent } from '../../shared/editor-certificacoes/editor-certificacoes.component';
import { SeletorFasesComponent } from '../../shared/seletor-fases/seletor-fases.component';
import { SeletorTemasComponent } from '../../shared/seletor-temas/seletor-temas.component';
import { DialogoConfirmacaoComponent } from '../../shared/dialogo-confirmacao/dialogo-confirmacao.component';
import { fotografar } from '../../shared/mudancas';
import { ProtegeSaida } from '../../shared/sair-sem-salvar.guard';

// "Editar perfil" (rota /perfil/editar): a startup ou o mentor edita os próprios dados.
// Quem chega aqui vem do botão "Editar perfil" da página do próprio perfil (/perfil).
// Salva com PATCH, mandando só os campos do formulário (o resto do perfil não é tocado).
// Se houver alterações não salvas, pede confirmação antes de sair da tela (troca de página no app,
// botão voltar) e o navegador avisa ao fechar ou recarregar a aba.
@Component({
  selector: 'app-editar-perfil',
  standalone: true,
  imports: [FormsModule, RouterLink, EditorCertificacoesComponent, SeletorFasesComponent, SeletorTemasComponent, DialogoConfirmacaoComponent],
  templateUrl: './editar-perfil.component.html',
  host: { '(window:beforeunload)': 'avisarAoFecharAba($event)' },
})
export class EditarPerfilComponent implements OnInit, ProtegeSaida {
  private sessao = inject(SessaoService);
  private mentorService = inject(MentorService);
  private startupService = inject(StartupService);
  private perfilLogado = inject(PerfilLogadoService);
  private saida = viewChild.required(DialogoConfirmacaoComponent);

  // O nível de maturidade é só leitura aqui: muda pelo questionário (/perfil/maturidade)
  readonly nivelMaximo = NIVEL_MAXIMO;
  readonly nomeDoNivel = nomeDoNivel;
  readonly duracoes = [30, 45, 60, 90, 120];
  readonly ufs = UFS;
  // Fica true se o link da foto não abrir: a prévia mostra as iniciais e um aviso
  fotoQuebrou = signal(false);
  // Envio da foto como arquivo
  enviandoFoto = signal(false);
  erroFoto = signal('');

  ehMentor = computed(() => this.sessao.mentorId() !== null);
  carregando = signal(true);
  salvando = signal(false);
  erro = signal('');
  sucesso = signal(false);

  mentor: Partial<Mentor> = {};
  startup: Partial<Startup> = {};
  gratuita = false;
  // Temas escolhidos (mentor: em que ajuda; startup: do que precisa)
  temasMentor = signal<string[]>([]);
  // Fases de startup que o mentor acompanha
  fasesMentor = signal<string[]>([]);
  necessidadesStartup = signal<string[]>([]);
  readonly opcoesOrcamento = OPCOES_ORCAMENTO;
  // Contato privado: vem de GET .../contato (o perfil público não traz o WhatsApp)
  whatsapp = '';
  compartilharWhatsapp = false;

  // Para o editor de certificações
  mentorId = this.sessao.mentorId();
  startupId = this.sessao.startupId();

  // O LinkedIn da startup só aparece quando a API já devolve esse campo (o backend ainda precisa criá-lo).
  // Antes disso, o campo salvaria "no vazio", então é melhor não mostrar.
  suportaLinkedin = signal(false);

  // Como o formulário estava quando foi carregado ou salvo pela última vez (para detectar alterações)
  private situacaoSalva = '';

  ngOnInit() {
    const mentorId = this.sessao.mentorId();
    const startupId = this.sessao.startupId();
    if (mentorId !== null) {
      forkJoin([this.mentorService.buscar(mentorId), this.mentorService.contato(mentorId)]).subscribe({
        next: ([m, contato]) => {
          // null (e não undefined) para o select de UF mostrar "Não informado"
          this.mentor = { ...m, estado: m.estado ?? null };
          this.preencherContato(contato);
          this.temasMentor.set([...(m.temas ?? [])]);
          this.fasesMentor.set([...(m.fases ?? [])]);
          this.gratuita = Number(m.valorSessao ?? 0) === 0;
          this.situacaoSalva = this.situacaoAtual();
          this.carregando.set(false);
        },
        error: (e: HttpErrorResponse) => this.falhou(e),
      });
    } else if (startupId !== null) {
      forkJoin([this.startupService.buscar(startupId), this.startupService.contato(startupId)]).subscribe({
        next: ([s, contato]) => {
          // null (e não undefined) para o select mostrar "Não informado" nas contas sem orçamento
          this.startup = { ...s, orcamentoSessao: s.orcamentoSessao ?? null, estado: s.estado ?? null };
          this.preencherContato(contato);
          this.suportaLinkedin.set('linkedinUrl' in s);
          this.necessidadesStartup.set([...(s.necessidades ?? [])]);
          this.situacaoSalva = this.situacaoAtual();
          this.carregando.set(false);
        },
        error: (e: HttpErrorResponse) => this.falhou(e),
      });
    }
  }

  foto(): string | null | undefined {
    return this.ehMentor() ? this.mentor.fotoUrl : this.startup.fotoUrl;
  }

  nome(): string {
    return (this.ehMentor() ? this.mentor.nome : this.startup.nome) ?? '';
  }

  iniciais(): string {
    return iniciais(this.nome());
  }

  salvar() {
    if (this.salvando()) return;
    if (this.nome().trim().length < 2) {
      this.erro.set('Informe o nome.');
      return;
    }
    // Foto ou logo: só link de site (http/https), igual ao cadastro
    const fotoDigitada = this.foto()?.trim();
    if (fotoDigitada && !linkSeguro(fotoDigitada)) {
      this.erro.set('O link da foto não parece válido. Cole o link direto da imagem.');
      return;
    }
    // WhatsApp: obrigatório para o mentor, opcional para a startup
    const erroWhatsapp = validarWhatsapp(this.whatsapp, this.ehMentor());
    if (erroWhatsapp) {
      this.erro.set(erroWhatsapp);
      return;
    }
    this.erro.set('');
    this.sucesso.set(false);
    this.salvando.set(true);

    const mentorId = this.sessao.mentorId();
    const startupId = this.sessao.startupId();
    const contato = {
      whatsapp: this.whatsapp.trim(),
      // Sem número não há o que compartilhar
      compartilharWhatsapp: !!this.whatsapp.trim() && this.compartilharWhatsapp,
    };
    const pedido: Observable<{ nome: string; fotoUrl?: string | null }> =
      mentorId !== null
        ? this.mentorService.atualizarParcial(mentorId, {
            nome: this.mentor.nome,
            fotoUrl: this.mentor.fotoUrl ?? '',
            bio: this.mentor.bio ?? '',
            areasAtuacao: this.mentor.areasAtuacao ?? '',
            ecossistemas: this.mentor.ecossistemas ?? '',
            anosExperiencia: this.mentor.anosExperiencia ?? undefined,
            valorSessao: this.gratuita ? 0 : (this.mentor.valorSessao ?? 0),
            duracaoSessaoMinutos: this.mentor.duracaoSessaoMinutos ?? undefined,
            linkedinUrl: this.mentor.linkedinUrl ?? '',
            videoUrl: this.mentor.videoUrl ?? '',
            cidade: this.mentor.cidade ?? '',
            estado: this.mentor.estado ?? '',
            cargoAtual: this.mentor.cargoAtual ?? '',
            temas: this.temasMentor(),
            fases: this.fasesMentor(),
            ...contato,
          })
        : this.startupService.atualizarParcial(startupId!, {
            nome: this.startup.nome,
            fotoUrl: this.startup.fotoUrl ?? '',
            descricao: this.startup.descricao ?? '',
            segmento: this.startup.segmento ?? '',
            cidade: this.startup.cidade ?? '',
            estado: this.startup.estado ?? '',
            site: this.startup.site ?? '',
            videoPitchUrl: this.startup.videoPitchUrl ?? '',
            ...(this.suportaLinkedin() ? { linkedinUrl: this.startup.linkedinUrl ?? '' } : {}),
            necessidades: this.necessidadesStartup(),
            // Sem faixa escolhida, pede para apagar (o PATCH não diferencia "ausente" de null)
            ...(this.startup.orcamentoSessao ? { orcamentoSessao: this.startup.orcamentoSessao } : { removerOrcamento: true }),
            ...contato,
          });

    pedido.subscribe({
      next: (perfil) => {
        this.salvando.set(false);
        this.sucesso.set(true);
        this.situacaoSalva = this.situacaoAtual();
        this.perfilLogado.atualizar(perfil.nome, perfil.fotoUrl ?? null);
        setTimeout(() => this.sucesso.set(false), 4000);
      },
      error: (e: HttpErrorResponse) => {
        this.salvando.set(false);
        this.erro.set(mensagemDeErro(e, 'Não foi possível salvar. Confira os campos.'));
      },
    });
  }

  // "Enviar foto do computador": manda o arquivo na hora e já troca a foto do perfil
  enviarFoto(campo: HTMLInputElement) {
    const arquivo = campo.files?.[0];
    campo.value = ''; // permite escolher o mesmo arquivo de novo
    if (!arquivo || this.enviandoFoto()) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(arquivo.type)) {
      this.erroFoto.set('Use uma imagem PNG, JPG ou WEBP.');
      return;
    }
    if (arquivo.size > 2 * 1024 * 1024) {
      this.erroFoto.set('A imagem passa de 2 MB. Escolha uma menor.');
      return;
    }
    this.erroFoto.set('');
    this.enviandoFoto.set(true);

    const mentorId = this.sessao.mentorId();
    const startupId = this.sessao.startupId();
    const pedido =
      mentorId !== null ? this.mentorService.enviarFoto(mentorId, arquivo) : this.startupService.enviarFoto(startupId!, arquivo);

    pedido.subscribe({
      next: ({ fotoUrl }) => {
        // A foto já ficou salva no servidor: se não havia outra alteração pendente, a tela continua "salva"
        const semAlteracoes = !this.temAlteracoes();
        if (this.ehMentor()) this.mentor.fotoUrl = fotoUrl;
        else this.startup.fotoUrl = fotoUrl;
        if (semAlteracoes) this.situacaoSalva = this.situacaoAtual();
        this.fotoQuebrou.set(false);
        this.enviandoFoto.set(false);
        this.perfilLogado.atualizar(this.nome(), fotoUrl);
      },
      error: (e: HttpErrorResponse) => {
        this.enviandoFoto.set(false);
        this.erroFoto.set(mensagemDeErro(e, 'Não foi possível enviar a imagem. Tente de novo.'));
      },
    });
  }

  private situacaoAtual(): string {
    return fotografar(
      this.ehMentor()
        ? { mentor: this.mentor, gratuita: this.gratuita, temas: this.temasMentor(), fases: this.fasesMentor(), whatsapp: this.whatsapp, compartilhar: this.compartilharWhatsapp }
        : { startup: this.startup, necessidades: this.necessidadesStartup(), whatsapp: this.whatsapp, compartilhar: this.compartilharWhatsapp },
    );
  }

  temAlteracoes(): boolean {
    return !this.carregando() && this.situacaoSalva !== '' && this.situacaoAtual() !== this.situacaoSalva;
  }

  // Chamado pelo guard antes de trocar de página (links da navbar, "Voltar", botão voltar do navegador)
  podeSair(): boolean | Promise<boolean> {
    // Sem login (sessão vencida) não dá mais para salvar, então não adianta segurar a pessoa aqui
    if (!this.sessao.logado() || !this.temAlteracoes()) return true;
    return this.saida().perguntar();
  }

  // Fechar ou recarregar a aba, ou digitar outro endereço: o navegador mostra o aviso padrão dele
  avisarAoFecharAba(evento: BeforeUnloadEvent) {
    if (!this.temAlteracoes()) return;
    evento.preventDefault();
    evento.returnValue = '';
  }

  private preencherContato(contato: ContatoPrivado) {
    this.whatsapp = formatarWhatsapp(contato.whatsapp);
    this.compartilharWhatsapp = contato.compartilharWhatsapp;
  }

  private falhou(e: HttpErrorResponse) {
    this.erro.set(mensagemDeErro(e, 'Não foi possível carregar seu perfil.'));
    this.carregando.set(false);
  }
}
