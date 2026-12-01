import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AgendaService } from '../agenda/agenda.service';
import { SessaoService } from '../auth/sessao.service';
import { ConviteService } from '../convites/convite.service';
import { Agendamento, ConviteDetalhe } from '../models';
import { lerDataHora } from '../shared/data.utils';
import {
  Notificacao,
  TIPOS_INFORMATIVOS,
  VALIDADE_CONFIRMACAO_MS,
  inicioRecente,
  notificacoesDaStartup,
  notificacoesDoMentor,
  novasParaAvisar,
  prioridadeDosNaoLidos,
  textoNativo,
  textoNativoAgrupado,
  toastAgrupado,
  toastDaNotificacao,
} from '../shared/notificacoes.utils';
import { PapelNaReuniao } from '../shared/toast/toast.model';
import { ToastService } from '../shared/toast/toast.service';

// 'indisponivel': navegador sem Web Notifications API ou página fora de https (localhost conta como seguro)
export type PermissaoNavegador = NotificationPermission | 'indisponivel';

// Só avisa pelo navegador quando a aba não está à vista: com a Ponti aberta e em foco, o sino já basta.
// Mude para false para avisar sempre (útil para testar).
const SO_COM_ABA_EM_SEGUNDO_PLANO = true;
// Acima disso, em vez de várias notificações soltas, aparece uma só ("Você tem N novas notificações")
const MAXIMO_NATIVAS_SEPARADAS = 3;
const MAXIMO_TOASTS_SEPARADOS = 3;
const PREFIXO_CHAVE = 'ponti.notificacoes.';

// O backend não avisa ninguém (não há push): a Ponti pergunta de novo de tempos em tempos.
// Com a aba à vista, a cada ~15 s; escondida, a cada 60 s (e na hora em que a pessoa volta para ela).
const IDADE_MAXIMA_VISIVEL_MS = 15_000;
const IDADE_MAXIMA_ESCONDIDA_MS = 60_000;
const BATIDA_DA_CONSULTA_MS = 5_000;
// Reavalia o que já está na memória (sem chamar o backend): é isto que tira o "começando agora" quando a sessão acaba
const BATIDA_LOCAL_MS = 30_000;
const MAXIMO_SETTIMEOUT_MS = 6 * 60 * 60 * 1000;

// O que fica salvo no navegador, separado por pessoa (várias contas podem usar o mesmo computador)
interface EstadoSalvo {
  // id -> quando este navegador viu a notificação pela primeira vez (ms)
  vistas: Record<string, number>;
  lidas: string[];
  // null = ainda nunca consultou: a primeira consulta só "faz o marco zero", sem disparar avisos do que já existia
  avisadas: string[] | null;
  // Notificações geradas por uma ação da própria pessoa (ex.: ela mesma cancelou): id -> quando foi registrada (ms).
  // Não avisam nem aparecem. Só saem daqui depois de PROPRIAS_VALIDADE_MS: se saíssem junto com o item (que ainda
  // nem existe como "cancelado" no backend), a próxima consulta trataria o próprio cancelamento como ação externa.
  proprias: Record<string, number>;
}

const PROPRIAS_VALIDADE_MS = 30 * 24 * 60 * 60 * 1000;

const estadoVazio = (): EstadoSalvo => ({ vistas: {}, lidas: [], avisadas: null, proprias: {} });

type Fonte = 'agendamentos' | 'convites';

// Notificações do sino: busca o que a pessoa recebeu, lembra o que já foi lido e,
// com a permissão dada, mostra as novidades como notificação nativa do navegador.
@Injectable({ providedIn: 'root' })
export class NotificacaoService {
  private agendaService = inject(AgendaService);
  private conviteService = inject(ConviteService);
  private sessao = inject(SessaoService);
  private router = inject(Router);
  private toasts = inject(ToastService);

  private fontes = signal<{ agendamentos: Agendamento[]; convites: ConviteDetalhe[] }>({ agendamentos: [], convites: [] });
  private lidas = signal<ReadonlySet<string>>(new Set());
  private recebidas = new Set<Fonte>();
  private usuarioId: number | null = null;
  private estado: EstadoSalvo = estadoVazio();
  private ultimaConsulta = 0;
  // "Começando agora" já mostrado nesta aba (evita repetir o card a cada reavaliação)
  private iniciosMostrados = new Set<string>();
  private relogioDoInicio: ReturnType<typeof setTimeout> | undefined;

  // Do mais recente para o mais antigo
  readonly itens = signal<Notificacao[]>([]);
  readonly permissao = signal<PermissaoNavegador>(lerPermissao());

  // Quão urgente é o que está não lido (alimenta a bolinha do favicon)
  readonly prioridade = computed(() => prioridadeDosNaoLidos(this.itens(), this.lidas()));
  readonly naoLidas = computed(() => this.itens().filter((n) => !this.lidas().has(n.id)).length);
  // O que espera uma ação (pedido para confirmar, sugestão para responder); confirmada e cancelada são só avisos
  readonly pendencias = computed(() => this.itens().filter((n) => !TIPOS_INFORMATIVOS.has(n.tipo)).length);

  constructor() {
    this.observarPermissao();
  }

  ehLida(id: string): boolean {
    return this.lidas().has(id);
  }

  // Igual a atualizar(), mas ignora o pedido se a última consulta é recente (evita uma chamada a cada passada do mouse no sino)
  atualizarSeAntigo(idadeMaximaMs = 15_000) {
    if (Date.now() - this.ultimaConsulta < idadeMaximaMs) return;
    this.atualizar();
  }

  // Consulta o backend de novo. Se a API falhar, a lista fica como estava.
  atualizar() {
    this.ultimaConsulta = Date.now();
    this.permissao.set(lerPermissao());
    this.sincronizarUsuario();

    const mentorId = this.sessao.mentorId();
    const startupId = this.sessao.startupId();

    if (mentorId !== null) {
      this.agendaService.doMentor(mentorId).subscribe({
        next: (agendamentos) => this.receber('agendamentos', { agendamentos }),
        error: () => {},
      });
    } else if (startupId !== null) {
      this.agendaService.daStartup(startupId).subscribe({
        next: (agendamentos) => this.receber('agendamentos', { agendamentos }),
        error: () => {},
      });
      this.conviteService.detalhadosDaStartup(startupId).subscribe({
        next: (convites) => this.receber('convites', { convites }),
        error: () => {},
      });
    }
  }

  // Fica de olho enquanto a área logada está aberta: consulta o backend de tempos em tempos, confere de novo ao
  // voltar para a aba e reavalia o horário das mentorias (é assim que "começando agora" aparece na hora marcada).
  // Chamado uma vez pelo shell; o DestroyRef desliga tudo quando a área logada fecha.
  monitorar(destroyRef: DestroyRef) {
    const consulta = setInterval(
      () => this.atualizarSeAntigo(document.hidden ? IDADE_MAXIMA_ESCONDIDA_MS : IDADE_MAXIMA_VISIVEL_MS),
      BATIDA_DA_CONSULTA_MS,
    );
    const local = setInterval(() => this.reavaliar(), BATIDA_LOCAL_MS);
    const aoVoltar = () => {
      if (document.hidden) return;
      this.reavaliar();
      this.atualizarSeAntigo(5_000);
    };
    document.addEventListener('visibilitychange', aoVoltar);
    window.addEventListener('focus', aoVoltar);

    destroyRef.onDestroy(() => {
      clearInterval(consulta);
      clearInterval(local);
      clearTimeout(this.relogioDoInicio);
      document.removeEventListener('visibilitychange', aoVoltar);
      window.removeEventListener('focus', aoVoltar);
    });
  }

  // Ao sair da conta: a próxima pessoa que entrar não herda nada
  limpar() {
    clearTimeout(this.relogioDoInicio);
    this.iniciosMostrados.clear();
    this.toasts.limpar();
    this.fontes.set({ agendamentos: [], convites: [] });
    this.itens.set([]);
    this.lidas.set(new Set());
    this.recebidas.clear();
    this.usuarioId = null;
    this.estado = estadoVazio();
  }

  marcarComoLida(id: string) {
    this.marcarLidas([id]);
  }

  marcarTodasComoLidas() {
    this.marcarLidas(this.itens().map((n) => n.id));
  }

  // O popover só mostra as mais recentes: fechar não pode dar como lido o que a pessoa não viu
  marcarVariasComoLidas(ids: string[]) {
    this.marcarLidas(ids);
  }

  // A própria pessoa cancelou esta mentoria: ela não precisa ser avisada do que acabou de fazer.
  // Chamar ANTES de enviar o cancelamento ao backend, para a próxima consulta já encontrar o registro.
  registrarCancelamentoProprio(agendamentoId: number) {
    this.sincronizarUsuario();
    const id = `cancelada-${agendamentoId}`;
    this.estado.proprias[id] = Date.now();
    // Já entra como lida e avisada: nenhum caminho (sino, card, aviso do navegador) a trata como novidade
    if (!this.estado.lidas.includes(id)) this.estado.lidas.push(id);
    if (this.estado.avisadas && !this.estado.avisadas.includes(id)) this.estado.avisadas.push(id);
    this.salvar();
    // Atualiza o retrato local de mentorias na hora, sem esperar a resposta do backend
    this.fontes.update((f) => ({
      ...f,
      agendamentos: f.agendamentos.map((a) => (a.id === agendamentoId ? { ...a, status: 'CANCELADO' as const } : a)),
    }));
    this.itens.update((lista) => lista.filter((n) => n.id !== id));
    this.reavaliar();
  }

  // O cancelamento falhou no backend: a mentoria continua de pé, então volta a valer como qualquer outra
  desfazerCancelamentoProprio(agendamentoId: number) {
    const id = `cancelada-${agendamentoId}`;
    delete this.estado.proprias[id];
    this.estado.lidas = this.estado.lidas.filter((x) => x !== id);
    if (this.estado.avisadas) this.estado.avisadas = this.estado.avisadas.filter((x) => x !== id);
    this.salvar();
    this.atualizar();
  }

  // Precisa vir de um clique (os navegadores ignoram o pedido fora de um gesto da pessoa)
  async solicitarPermissao() {
    if (this.permissao() === 'indisponivel') return;
    try {
      const resposta = await Notification.requestPermission();
      this.permissao.set(resposta);
      if (resposta === 'granted') {
        this.exibir('Avisos ativados', 'A Ponti vai avisar você aqui quando chegar algo novo sobre as suas mentorias.', {
          tag: 'ponti-avisos-ativados',
        });
      }
    } catch {
      this.permissao.set(lerPermissao());
    }
  }

  // ---------- internos ----------

  private receber(fonte: Fonte, parte: Partial<{ agendamentos: Agendamento[]; convites: ConviteDetalhe[] }>) {
    this.fontes.update((f) => ({ ...f, ...parte }));
    this.recebidas.add(fonte);
    this.reconstruir();
  }

  // Refaz a lista com o que já está na memória (o horário mudou, mas o backend não precisa ser consultado)
  private reavaliar() {
    if (this.recebidas.size > 0) this.reconstruir();
  }

  private sincronizarUsuario() {
    const usuarioId = this.sessao.usuario()?.id ?? null;
    if (usuarioId === this.usuarioId) return;
    this.limpar();
    this.usuarioId = usuarioId;
    this.estado = this.lerEstado();
    this.lidas.set(new Set(this.estado.lidas));
  }

  private papel(): PapelNaReuniao {
    return this.sessao.mentorId() !== null ? 'MENTOR' : 'STARTUP';
  }

  private reconstruir() {
    const agora = Date.now();
    const ehMentor = this.sessao.mentorId() !== null;
    const fontes = this.fontes();
    const base = ehMentor
      ? notificacoesDoMentor(fontes.agendamentos, agora)
      : notificacoesDaStartup(fontes.convites, fontes.agendamentos, agora);
    const necessarias: Fonte[] = ehMentor ? ['agendamentos'] : ['agendamentos', 'convites'];
    const completo = necessarias.every((f) => this.recebidas.has(f));
    const proprias = new Set(Object.keys(this.estado.proprias));

    // Quando o navegador viu cada item pela primeira vez vira o horário mostrado no popover
    const todas: Notificacao[] = base
      .filter((n) => !proprias.has(n.id))
      .map((n) => {
        const instante = this.estado.vistas[n.id] ?? agora;
        this.estado.vistas[n.id] = instante;
        return { ...n, instante };
      });
    const itens = todas
      .filter((n) => !TIPOS_INFORMATIVOS.has(n.tipo) || agora - n.instante < VALIDADE_CONFIRMACAO_MS)
      .sort((a, b) => b.instante - a.instante);

    // Só esquece o que não existe mais quando todas as fontes responderam (consulta pela metade apagaria dados)
    if (completo) {
      const existentes = new Set(base.map((n) => n.id));
      this.estado.vistas = Object.fromEntries(Object.entries(this.estado.vistas).filter(([id]) => existentes.has(id)));
      this.estado.lidas = this.estado.lidas.filter((id) => existentes.has(id));
      if (this.estado.avisadas) this.estado.avisadas = this.estado.avisadas.filter((id) => existentes.has(id));
    }
    this.estado.proprias = Object.fromEntries(
      Object.entries(this.estado.proprias).filter(([, quando]) => agora - quando < PROPRIAS_VALIDADE_MS),
    );

    this.itens.set(itens);
    this.lidas.set(new Set(this.estado.lidas));
    this.avisarNovas(itens, completo, agora);
    this.avisarInicios(itens, agora);
    this.agendarProximoInicio(agora);
    this.salvar();
  }

  // No horário marcado, sem esperar a próxima consulta: reavalia no instante em que a próxima mentoria confirmada começa
  private agendarProximoInicio(agora: number) {
    clearTimeout(this.relogioDoInicio);
    const proximo = this.fontes()
      .agendamentos.filter((a) => a.status === 'CONFIRMADO')
      .map((a) => lerDataHora(a.inicio).getTime())
      .filter((t) => t > agora)
      .sort((a, b) => a - b)[0];
    if (proximo === undefined) return;
    const espera = Math.min(proximo - agora + 300, MAXIMO_SETTIMEOUT_MS);
    this.relogioDoInicio = setTimeout(() => this.reavaliar(), espera);
  }

  // "Sua mentoria está começando agora!": card com o botão Entrar, uma vez por mentoria. Não depende do "marco zero":
  // quem abre a Ponti na hora marcada também precisa ver. Se recarregar a página sem agir, o card volta (até a pessoa
  // fechar, entrar ou a janela de tolerância acabar).
  private avisarInicios(itens: Notificacao[], agora: number) {
    for (const n of itens) {
      if (n.tipo !== 'MENTORIA_INICIANDO' || !n.inicio) continue;
      if (this.iniciosMostrados.has(n.id) || this.lidas().has(n.id) || !inicioRecente(n.inicio, agora)) continue;
      this.iniciosMostrados.add(n.id);
      const toast = toastDaNotificacao(n, this.papel(), agora);
      if (toast) this.toasts.mostrar(toast);
    }
  }

  // Cada notificação é avisada uma única vez, mesmo que a pessoa não tenha dado a permissão ainda:
  // assim, ao ativar os avisos, o que já estava lá não vira uma enxurrada.
  private avisarNovas(itens: Notificacao[], completo: boolean, agora: number) {
    if (this.estado.avisadas === null) {
      // "Começando agora" dentro da janela fica de fora do marco zero: quem abre a Ponti na hora marcada ainda deve ser avisado
      if (completo) {
        this.estado.avisadas = itens
          .filter((n) => !(n.tipo === 'MENTORIA_INICIANDO' && n.inicio && inicioRecente(n.inicio, agora)))
          .map((n) => n.id);
      }
      return;
    }
    const novas = novasParaAvisar(itens, new Set(this.estado.avisadas));
    if (novas.length === 0) return;
    this.estado.avisadas.push(...novas.map((n) => n.id));

    this.mostrarToasts(novas, agora);

    if (this.permissao() !== 'granted' || !this.deveAvisarAgora()) return;

    if (novas.length > MAXIMO_NATIVAS_SEPARADAS) {
      const { titulo, corpo } = textoNativoAgrupado(novas.length);
      this.exibir(titulo, corpo, { tag: 'ponti-varias', aba: novas[0].aba });
      return;
    }
    for (const n of novas) {
      const { titulo, corpo } = textoNativo(n);
      this.exibir(titulo, corpo, { tag: n.id, icone: n.fotoUrl ?? undefined, aba: n.aba });
    }
  }

  // Cards no topo da tela (confirmou, cancelou): aparecem na hora, com a aba à vista ou não.
  // "Começando agora" tem caminho próprio (avisarInicios).
  private mostrarToasts(novas: Notificacao[], agora: number) {
    const papel = this.papel();
    const cards = novas
      .filter((n) => n.tipo !== 'MENTORIA_INICIANDO')
      .map((n) => toastDaNotificacao(n, papel, agora))
      .filter((t): t is NonNullable<typeof t> => t !== null);
    if (cards.length > MAXIMO_TOASTS_SEPARADOS) {
      this.toasts.mostrar(toastAgrupado(cards.length));
      return;
    }
    cards.forEach((t) => this.toasts.mostrar(t));
  }

  private deveAvisarAgora(): boolean {
    return !SO_COM_ABA_EM_SEGUNDO_PLANO || document.hidden || !document.hasFocus();
  }

  private exibir(
    titulo: string,
    corpo: string,
    opcoes: { tag: string; icone?: string; aba?: 'pendentes' | 'ativos' | 'encerrados' },
  ) {
    try {
      const aviso = new Notification(titulo, {
        body: corpo,
        icon: opcoes.icone ?? 'logo-mini.svg',
        tag: opcoes.tag, // a mesma tag nunca aparece duas vezes
        lang: 'pt-BR',
      });
      aviso.onclick = () => {
        window.focus();
        aviso.close();
        if (opcoes.aba) this.router.navigate(['/mentorias'], { queryParams: { aba: opcoes.aba } });
      };
    } catch {
      // Alguns navegadores de celular só aceitam notificação via service worker: o sino continua funcionando.
    }
  }

  // Se a pessoa liberar (ou bloquear) os avisos pelas configurações do navegador, o sino acompanha sem recarregar
  private observarPermissao() {
    try {
      void navigator.permissions
        ?.query({ name: 'notifications' as PermissionName })
        .then((estado) => {
          estado.onchange = () => this.permissao.set(lerPermissao());
        })
        .catch(() => {});
    } catch {
      // Navegador sem a API de permissões: a permissão é relida a cada consulta.
    }
  }

  private marcarLidas(ids: string[]) {
    const lidas = new Set(this.estado.lidas);
    const antes = lidas.size;
    ids.forEach((id) => lidas.add(id));
    if (lidas.size === antes) return;
    this.estado.lidas = [...lidas];
    this.lidas.set(lidas);
    this.salvar();
  }

  private chave(): string | null {
    return this.usuarioId === null ? null : `${PREFIXO_CHAVE}${this.usuarioId}`;
  }

  private lerEstado(): EstadoSalvo {
    const chave = this.chave();
    if (!chave) return estadoVazio();
    try {
      const salvo = JSON.parse(localStorage.getItem(chave) ?? 'null') as Partial<EstadoSalvo> | null;
      return {
        vistas: salvo?.vistas && typeof salvo.vistas === 'object' ? salvo.vistas : {},
        lidas: Array.isArray(salvo?.lidas) ? salvo.lidas : [],
        avisadas: Array.isArray(salvo?.avisadas) ? salvo.avisadas : null,
        // Aceita o formato antigo (lista de ids) e o atual (id -> instante)
        proprias: Array.isArray(salvo?.proprias)
          ? Object.fromEntries(salvo.proprias.map((id) => [id, Date.now()]))
          : salvo?.proprias && typeof salvo.proprias === 'object'
            ? (salvo.proprias as Record<string, number>)
            : {},
      };
    } catch {
      return estadoVazio();
    }
  }

  private salvar() {
    const chave = this.chave();
    if (!chave) return;
    try {
      localStorage.setItem(chave, JSON.stringify(this.estado));
    } catch {
      // Sem localStorage (ex.: modo privado): vale só até recarregar a página.
    }
  }
}

function lerPermissao(): PermissaoNavegador {
  if (typeof Notification === 'undefined' || typeof window === 'undefined' || !window.isSecureContext) {
    return 'indisponivel';
  }
  return Notification.permission;
}
