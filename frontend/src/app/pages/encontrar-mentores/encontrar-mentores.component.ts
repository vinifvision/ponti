import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessaoService } from '../../auth/sessao.service';
import { StartupService } from '../../startups/startup.service';
import { BuscaService } from '../../layout/busca.service';
import { MentorCardComponent } from '../../mentores/mentor-card/mentor-card.component';
import { MentorDestaqueComponent } from '../../mentores/mentor-destaque/mentor-destaque.component';
import { MentorService } from '../../mentores/mentor.service';
import { atendeFaixaExperiencia } from '../../shared/experiencia.utils';
import { atendeFaixaPreco } from '../../shared/preco.utils';
import { Mentor } from '../../models';
import { FolhaInferiorComponent } from '../../shared/folha-inferior/folha-inferior.component';
import { IconeComponent } from '../../shared/icone/icone.component';
import { FiltroSelectComponent, OpcaoFiltro } from '../../shared/filtro-select/filtro-select.component';
import {
  OPCOES_EXPERIENCIA,
  OPCOES_ORDENACAO_MENTORES,
  OPCOES_PRECO,
  opcoesDeArea,
  opcoesDeUf,
} from '../../shared/busca-opcoes';
import { separarLista } from '../../shared/texto.utils';

@Component({
  selector: 'app-encontrar-mentores',
  standalone: true,
  imports: [FolhaInferiorComponent, IconeComponent, FiltroSelectComponent, MentorCardComponent, MentorDestaqueComponent, RouterLink],
  templateUrl: './encontrar-mentores.component.html',
})
export class EncontrarMentoresComponent implements OnInit {
  private mentorService = inject(MentorService);
  readonly busca = inject(BuscaService);
  private sessao = inject(SessaoService);
  private startupService = inject(StartupService);

  mentores = signal<Mentor[]>([]);
  carregando = signal(true);
  erro = signal('');
  // true quando a startup ainda não escolheu os temas (sem eles não há como calcular o match)
  semTemas = signal(false);

  // Os filtros ficam no BuscaService: a navbar (Enter na busca) e esta tela mexem nos mesmos valores
  area = this.busca.area;
  experiencia = this.busca.experiencia;
  faixaPreco = this.busca.faixaPreco;
  uf = this.busca.uf;
  ordenacao = this.busca.ordenacaoMentores;
  // Filtro "Só os que cabem no meu orçamento" (aparece só se a startup informou o orçamento)
  soNoOrcamento = signal(false);
  temOrcamento = computed(() => this.mentores().some((m) => m.cabeNoOrcamento != null));
  // Bottom sheet de filtros (celular) e quantos filtros estão valendo
  folhaAberta = signal(false);
  filtrosAtivos = computed(
    () => [this.area(), this.experiencia(), this.uf(), this.faixaPreco()].filter((v) => v !== '').length + (this.soNoOrcamento() ? 1 : 0),
  );
  limparFiltros() {
    this.area.set('');
    this.experiencia.set('');
    this.uf.set('');
    this.faixaPreco.set('');
    this.soNoOrcamento.set(false);
  }
  selecionadoId = signal<number | undefined>(undefined);
  focoId = signal<number | undefined>(undefined);

  readonly opcoesExperiencia: OpcaoFiltro[] = OPCOES_EXPERIENCIA;
  readonly opcoesPreco: OpcaoFiltro[] = OPCOES_PRECO;
  readonly opcoesOrdenacao: OpcaoFiltro[] = OPCOES_ORDENACAO_MENTORES;

  opcoesArea = computed<OpcaoFiltro[]>(() => opcoesDeArea(this.mentores()));
  opcoesUf = computed<OpcaoFiltro[]>(() => opcoesDeUf(this.mentores()));

  mentoresFiltrados = computed(() => {
    const termo = this.busca.termo().trim().toLowerCase();
    const area = this.area().toLowerCase();

    const filtrados = this.mentores().filter((m) => {
      const texto = [m.nome, m.bio, m.areasAtuacao, m.ecossistemas, m.cargoAtual, m.cidade, m.estado].join(' ').toLowerCase();
      const passaBusca = !termo || texto.includes(termo);
      const passaArea = !area || separarLista(m.ecossistemas).some((e) => e.toLowerCase() === area);
      const passaExperiencia = atendeFaixaExperiencia(m.anosExperiencia, this.experiencia());
      const passaPreco = atendeFaixaPreco(m.valorSessao, this.faixaPreco());
      const passaOrcamento = !this.soNoOrcamento() || m.cabeNoOrcamento === true;
      const passaUf = !this.uf() || (m.estado ?? '').toUpperCase() === this.uf();
      return passaBusca && passaArea && passaExperiencia && passaPreco && passaOrcamento && passaUf;
    });

    switch (this.ordenacao()) {
      case 'nome':
        return [...filtrados].sort((a, b) => a.nome.localeCompare(b.nome));
      case 'menor-valor':
        return [...filtrados].sort((a, b) => (a.valorSessao ?? 0) - (b.valorSessao ?? 0));
      case 'maior-valor':
        return [...filtrados].sort((a, b) => (b.valorSessao ?? 0) - (a.valorSessao ?? 0));
      case 'compatibilidade':
        // Só pela porcentagem, da maior para a menor. No empate, fica a ordem do ranking (o sort é estável)
        return [...filtrados].sort((a, b) => (b.compatibilidade ?? 0) - (a.compatibilidade ?? 0));
      default: // 'recomendados' ou vazio: a ordem do ranking que o backend mandou
        return filtrados;
    }
  });

  ngOnInit() {
    const startupId = this.sessao.startupId();
    if (startupId !== null) {
      this.startupService.buscar(startupId).subscribe({
        next: (s) => this.semTemas.set(!s.necessidades?.length),
        error: () => {}, // sem o aviso a lista continua funcionando
      });
    }
    this.mentorService.recomendados().subscribe({
      next: (dados) => {
        this.mentores.set(dados);
        // A navbar mostra o mesmo filtro de área no painel da busca
        this.busca.opcoesArea.set(this.opcoesArea());
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set('Não foi possível carregar os mentores. Verifique se a API está rodando.');
        this.carregando.set(false);
      },
    });
  }

  alternarOrcamento() {
    this.soNoOrcamento.update((v) => !v);
  }

  selecionar(mentor: Mentor) {
    this.selecionadoId.set(mentor.id);
  }  

  focar(mentor: Mentor) {
    this.focoId.set(mentor.id);
  }

  desfocarSe(mentor: Mentor) {
    if (this.focoId() === mentor.id) {
      this.focoId.set(undefined);
    }
  }

}
