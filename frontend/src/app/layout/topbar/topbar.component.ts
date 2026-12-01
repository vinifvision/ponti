import { PerfilLogadoService } from '../../auth/perfil-logado.service';
import {
  Component,
  ElementRef,
  HostListener,
  WritableSignal,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Location } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { rotaDeBuscaDe, rotaInicialDe } from '../../auth/acesso';
import { MentorService } from '../../mentores/mentor.service';
import { NotificacaoService } from '../../notificacoes/notificacao.service';
import { StartupService } from '../../startups/startup.service';
import {
  OPCOES_EXPERIENCIA,
  OPCOES_MATURIDADE,
  OPCOES_ORDENACAO_MENTORES,
  OPCOES_ORDENACAO_STARTUPS,
  OPCOES_PRECO,
  opcoesDeArea,
  opcoesDeSegmento,
} from '../../shared/busca-opcoes';
import { OpcaoFiltro, FiltroSelectComponent } from '../../shared/filtro-select/filtro-select.component';
import { SessaoService } from '../../auth/sessao.service';
import { IconeComponent } from '../../shared/icone/icone.component';
import { BuscaService } from '../busca.service';
import { ItemNavegacao, ROTA_PERFIL, itemAtivo, itensDeNavegacao } from '../navegacao';
import { SinoNotificacoesComponent } from './sino-notificacoes.component';

// Títulos longos de rota que ficam mais curtos na barra do celular
const TITULOS_CURTOS: Record<string, string> = {
  'Encontrar Mentores': 'Mentores',
  'Encontrar Startups': 'Startups',
  'Questionário de maturidade': 'Maturidade',
};

// Um filtro do painel que abre junto com a busca
interface FiltroDaBusca {
  rotulo: string;
  placeholder: string;
  limpavel: boolean;
  opcoes: OpcaoFiltro[];
  aplicado: WritableSignal<string>;
}

// Navbar do topo: links das telas, busca com filtros, sino e menu da conta.
@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [RouterLink, IconeComponent, FiltroSelectComponent, SinoNotificacoesComponent],
  // "contents": o cabeçalho fica fixo no topo da página inteira (sticky em relação ao shell)
  host: { class: 'contents' },
  templateUrl: './topbar.component.html',
})
export class TopbarComponent {
  private elemento = inject(ElementRef<HTMLElement>);
  private router = inject(Router);
  private location = inject(Location);
  private sessao = inject(SessaoService);
  private perfilLogado = inject(PerfilLogadoService);
  private notificacoes = inject(NotificacaoService);
  private mentorService = inject(MentorService);
  private startupService = inject(StartupService);
  readonly busca = inject(BuscaService);

  private campoBusca = viewChild<ElementRef<HTMLInputElement>>('campoBusca');
  private sino = viewChild(SinoNotificacoesComponent);

  menuAberto = signal(false);
  // Link da foto que não abriu (aí aparece o círculo padrão). Guarda o link para voltar a tentar quando a foto mudar.
  fotoQuebrada = signal<string | null | undefined>(null);
  // Busca "esticada": esconde os rótulos dos links, escurece a tela e mostra os filtros
  buscaAberta = signal(false);
  // O que está digitado e selecionado no painel; só vale para a lista depois do Enter
  termoDigitado = signal(this.busca.termo());
  rascunho = signal<string[]>([]);
  private carregandoOpcoes = false;
  // Tela aberta agora (sem parâmetros), para destacar o link correspondente
  private urlAtual = signal(this.caminhoDe(this.router.url));
  // Título da tela, centralizado na barra do celular (vem do "title" da rota, sem o " | Ponti")
  tituloTela = signal(this.tituloDaRota());

  constructor() {
    this.perfilLogado.carregar();
    // A cada tela aberta, confere de novo: assim o sino acompanha o que a pessoa acabou de fazer
    // (o NotificacaoService também confere de tempos em tempos, via shell).
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        this.urlAtual.set(this.caminhoDe((e as NavigationEnd).urlAfterRedirects));
        this.tituloTela.set(this.tituloDaRota());
        this.menuAberto.set(false);
        this.notificacoes.atualizar();
      });
  }

  readonly inicio = computed(() => rotaInicialDe(this.sessao.tipo()));

  // O mentor busca startups; a startup busca mentores
  textoBusca = computed(() => (this.sessao.tipo() === 'MENTOR' ? 'Buscar startups...' : 'Buscar mentores...'));

  // Mesma lista da barra inferior do celular (ver navegacao.ts)
  readonly itens = computed<ItemNavegacao[]>(() => itensDeNavegacao(this.sessao.tipo()));

  // Filtros do painel: os mesmos das telas de busca de cada tipo de conta
  readonly filtros = computed<FiltroDaBusca[]>(() =>
    this.sessao.tipo() === 'MENTOR'
      ? [
          { rotulo: 'Segmento', placeholder: 'Todos', limpavel: true, opcoes: this.busca.opcoesSegmento(), aplicado: this.busca.segmento },
          { rotulo: 'Maturidade', placeholder: 'Todas', limpavel: true, opcoes: OPCOES_MATURIDADE, aplicado: this.busca.maturidade },
          { rotulo: 'Ordenar', placeholder: 'Mais compatíveis', limpavel: false, opcoes: OPCOES_ORDENACAO_STARTUPS, aplicado: this.busca.ordenacaoStartups },
        ]
      : [
          { rotulo: 'Área de atuação', placeholder: 'Todas', limpavel: true, opcoes: this.busca.opcoesArea(), aplicado: this.busca.area },
          { rotulo: 'Experiência', placeholder: 'Todas', limpavel: true, opcoes: OPCOES_EXPERIENCIA, aplicado: this.busca.experiencia },
          { rotulo: 'Faixa de preço', placeholder: 'Qualquer valor', limpavel: true, opcoes: OPCOES_PRECO, aplicado: this.busca.faixaPreco },
          { rotulo: 'Ordenar', placeholder: 'Mais compatíveis', limpavel: false, opcoes: OPCOES_ORDENACAO_MENTORES, aplicado: this.busca.ordenacaoMentores },
        ],
  );

  // Nome e tipo de quem está logado
  usuario = computed(() => ({
    nome: this.perfilLogado.nome() ?? this.sessao.nome() ?? 'Visitante',
    foto: this.perfilLogado.foto(),
    papel: this.sessao.tipo() === 'MENTOR' ? 'Mentor' : 'Startup',
  }));

  // Link da tela aberta: fica roxo (e leva aria-current para leitores de tela)
  ativo(item: ItemNavegacao): boolean {
    return itemAtivo(item, this.urlAtual());
  }

  // Telas "raiz" (as da barra inferior) mostram o logo; as demais mostram o botão voltar
  readonly ehRaiz = computed(() => this.itens().some((i) => i.rota === this.urlAtual()));

  voltar() {
    // Sem histórico dentro do app (abriu direto nesta tela): volta ao início em vez de sair do site
    const id = (window.history.state as { navigationId?: number } | null)?.navigationId ?? 0;
    if (id > 1) this.location.back();
    else this.router.navigateByUrl(this.inicio());
  }

  private tituloDaRota(): string {
    let r = this.router.routerState.snapshot.root;
    while (r.firstChild) r = r.firstChild;
    const t = r.routeConfig?.title;
    const base = typeof t === 'string' ? t.split(' | ')[0] : '';
    return TITULOS_CURTOS[base] ?? base;
  }

  // No celular a barra de pesquisa só existe na tela de busca (no computador ela fica em todas as telas)
  readonly naTelaDeBusca = computed(() => this.urlAtual() === rotaDeBuscaDe(this.sessao.tipo()));

  // Meu perfil fica dentro do menu da conta (inclui /perfil/editar e /perfil/maturidade)
  emPerfil(): boolean {
    const url = this.urlAtual();
    return url === ROTA_PERFIL || url.startsWith(ROTA_PERFIL + '/');
  }

  // Configurações fica dentro do menu da conta; quando a tela está aberta, o item aparece em destaque lá
  emConfiguracoes(): boolean {
    return this.urlAtual() === '/configuracoes';
  }

  private caminhoDe(url: string): string {
    return url.split(/[?#]/)[0];
  }

  // ---- Busca ----

  abrirBusca() {
    if (this.buscaAberta()) return;
    this.menuAberto.set(false);
    this.sino()?.fechar();
    // O painel começa mostrando o que já está aplicado na lista
    this.termoDigitado.set(this.busca.termo());
    this.rascunho.set(this.filtros().map((f) => f.aplicado()));
    this.buscaAberta.set(true);
    this.carregarOpcoesSeFaltar();
  }

  fecharBusca() {
    this.buscaAberta.set(false);
  }

  // "X" no lugar da lupa (aparece depois do Enter): cancela a busca e limpa o texto e os filtros
  limparBusca() {
    this.busca.limparBusca();
    this.termoDigitado.set('');
    this.rascunho.set(this.filtros().map((f) => f.aplicado()));
    this.buscaAberta.set(false);
    this.campoBusca()?.nativeElement.blur();
  }

  valorDoRascunho(indice: number): string {
    return this.rascunho()[indice] ?? '';
  }

  definirRascunho(indice: number, valor: string) {
    this.rascunho.update((lista) => lista.map((v, i) => (i === indice ? valor : v)));
  }

  // Enter: aplica o termo e os filtros escolhidos, vai para a tela de busca (se estiver em outra) e fecha o painel.
  aplicarBusca() {
    this.busca.termo.set(this.termoDigitado().trim());
    this.filtros().forEach((f, i) => f.aplicado.set(this.rascunho()[i] ?? ''));

    const destino = rotaDeBuscaDe(this.sessao.tipo());
    if (this.urlAtual() !== destino) {
      this.router.navigateByUrl(destino);
    }
    this.buscaAberta.set(false);
    this.campoBusca()?.nativeElement.blur();
  }

  // Fora da tela de busca ainda não há lista carregada: busca só para montar as opções de área/segmento
  private carregarOpcoesSeFaltar() {
    if (this.carregandoOpcoes) return;

    if (this.sessao.tipo() === 'MENTOR') {
      if (this.busca.opcoesSegmento().length > 0) return;
      this.carregandoOpcoes = true;
      this.startupService.recomendadas().subscribe({
        next: (lista) => this.busca.opcoesSegmento.set(opcoesDeSegmento(lista)),
        error: () => {},
        complete: () => (this.carregandoOpcoes = false),
      });
    } else {
      if (this.busca.opcoesArea().length > 0) return;
      this.carregandoOpcoes = true;
      this.mentorService.recomendados().subscribe({
        next: (lista) => this.busca.opcoesArea.set(opcoesDeArea(lista)),
        error: () => {},
        complete: () => (this.carregandoOpcoes = false),
      });
    }
  }

  // ---- Conta ----

  // O popover do sino abriu: recolhe a busca e o menu da conta para não ficarem um sobre o outro
  aoAbrirSino() {
    this.fecharBusca();
    this.menuAberto.set(false);
  }

  alternarMenu() {
    this.fecharBusca();
    this.sino()?.fechar();
    this.menuAberto.update((aberto) => !aberto);
  }

  sair() {
    this.menuAberto.set(false);
    this.buscaAberta.set(false);
    // Primeiro navega: se a tela atual pedir confirmação (ex.: edição de perfil com alterações não salvas)
    // e a pessoa escolher continuar, a sessão não pode ter sido encerrada.
    this.router.navigateByUrl('/bem-vindo').then((saiu) => {
      if (!saiu) return;
      this.notificacoes.limpar();
      this.busca.limpar();
      this.sessao.sair();
    });
  }

  @HostListener('document:click', ['$event'])
  fecharAoClicarFora(evento: MouseEvent) {
    const dentro = this.elemento.nativeElement.contains(evento.target as Node);
    if (!dentro) {
      this.menuAberto.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  fecharComEsc() {
    this.menuAberto.set(false);
    this.fecharBusca();
  }

  // Tab para fora da busca (para um link, por exemplo) também recolhe o painel
  fecharSeFocoSaiu(evento: FocusEvent, caixa: HTMLElement) {
    const proximo = evento.relatedTarget as Node | null;
    if (proximo && !caixa.contains(proximo)) {
      this.fecharBusca();
    }
  }
}
