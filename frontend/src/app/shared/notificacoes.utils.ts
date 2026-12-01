import type { Agendamento, ConviteDetalhe } from '../models';
import { hora, lerDataHora } from './data.utils';
import { formatarDuracao, formatarValorSessao, linkSeguro } from './mentoria.utils';
import { descreverPendencias } from './pendencias';
import type { NovoToast, PapelNaReuniao } from './toast/toast.model';

// Notificações do sino. O backend não tem uma "caixa de entrada": elas são montadas a partir do que a pessoa
// já recebe (pedidos de mentoria, sugestões de mentores e mentorias confirmadas).

export type TipoNotificacao =
  | 'PEDIDO_MENTORIA'
  | 'SUGESTAO_MENTORIA'
  | 'MENTORIA_CONFIRMADA'
  | 'MENTORIA_CANCELADA'
  | 'MENTORIA_INICIANDO';

// Aba de "Mentorias" para onde a notificação leva
export type AbaDaNotificacao = 'pendentes' | 'ativos' | 'encerrados';

export interface NotificacaoBase {
  // Estável entre uma consulta e outra ("pedido-12"): serve para lembrar o que já foi lido ou avisado
  id: string;
  tipo: TipoNotificacao;
  // Quem mandou (o nome vira o título do item no popover)
  remetente: string;
  fotoUrl: string | null;
  // Frase curta começando por verbo ("Pediu uma mentoria para 03/11 às 09:00.")
  resumo: string;
  aba: AbaDaNotificacao;
  // Só nas notificações de uma mentoria agendada: qual é, quando começa ("2026-11-03T09:00:00") e o link do Meet
  agendamentoId?: number;
  inicio?: string;
  linkReuniao?: string | null;
}

export interface Notificacao extends NotificacaoBase {
  // Quando a notificação apareceu para esta pessoa (ms). O backend não manda a data de criação,
  // então vale a primeira vez que este navegador viu o item.
  instante: number;
}

// "Mentoria confirmada" e "mentoria cancelada" são só avisos (não há nada a fazer): somem da lista depois de uma semana
export const VALIDADE_CONFIRMACAO_MS = 7 * 24 * 60 * 60 * 1000;
export const TIPOS_INFORMATIVOS: ReadonlySet<TipoNotificacao> = new Set<TipoNotificacao>([
  'MENTORIA_CONFIRMADA',
  'MENTORIA_CANCELADA',
]);

// "Sua mentoria está começando agora!" só vale como aviso instantâneo nesta janela depois do horário marcado
// (quem abre a Ponti 40 minutos depois não deve ler "começando agora"). A notificação continua no sino até a sessão acabar.
export const TOLERANCIA_INICIO_MS = 10 * 60 * 1000;

// Urgentes: pedem atenção agora (confirmação, sessão começando, cancelamento). O resto (pedidos, sugestões) pode esperar.
export const TIPOS_URGENTES: ReadonlySet<TipoNotificacao> = new Set<TipoNotificacao>([
  'MENTORIA_CONFIRMADA',
  'MENTORIA_INICIANDO',
  'MENTORIA_CANCELADA',
]);

// Bolinha da aba do navegador: sem não lidas, nenhuma; só não urgentes, "normal" (amarela); com qualquer urgente, "urgente"
export type PrioridadeAviso = 'nenhuma' | 'normal' | 'urgente';

export function prioridadeDosNaoLidos(
  itens: readonly Pick<Notificacao, 'id' | 'tipo'>[],
  lidas: ReadonlySet<string>,
): PrioridadeAviso {
  let prioridade: PrioridadeAviso = 'nenhuma';
  for (const n of itens) {
    if (lidas.has(n.id)) continue;
    if (TIPOS_URGENTES.has(n.tipo)) return 'urgente';
    prioridade = 'normal';
  }
  return prioridade;
}

export const ROTULOS_TIPO: Record<TipoNotificacao, string> = {
  PEDIDO_MENTORIA: 'Novo pedido',
  SUGESTAO_MENTORIA: 'Mentoria sugerida',
  MENTORIA_CONFIRMADA: 'Mentoria confirmada',
  MENTORIA_CANCELADA: 'Mentoria cancelada',
  MENTORIA_INICIANDO: 'Começando agora',
};

const NOME_STARTUP_DESCONHECIDA = 'A startup';
const ms = (texto: string): number => lerDataHora(texto).getTime();

// Confirmada e acontecendo neste instante (já passou do início e ainda não acabou)
export function emAndamento(a: Pick<Agendamento, 'inicio' | 'fim'>, agora: number = Date.now()): boolean {
  return ms(a.inicio) <= agora && agora < ms(a.fim);
}

// Ainda dentro da janela em que vale dizer "começando agora"
export function inicioRecente(inicio: string, agora: number = Date.now()): boolean {
  const passou = agora - ms(inicio);
  return passou >= 0 && passou <= TOLERANCIA_INICIO_MS;
}

// Cancelada de verdade (não é Pix vencido, que o sistema cancela sozinho), que ainda ia acontecer e que não foi
// cancelada por quem está olhando (se o backend informar o autor, quem cancelou nunca é avisado do próprio ato)
function canceladaPorAlguem(a: Agendamento, agora: number, quemOlha: PapelNaReuniao): boolean {
  return (
    a.status === 'CANCELADO' && a.statusPagamento !== 'EXPIRADO' && ms(a.inicio) > agora && a.canceladoPor !== quemOlha
  );
}

// Sem saber quem cancelou, a frase é neutra: nunca afirma que foi a outra parte
function resumoDoCancelamento(a: Agendamento): string {
  const quando = quandoCurto(a.inicio);
  return a.canceladoPor ? `Cancelou a mentoria de ${quando}.` : `A mentoria de ${quando} foi cancelada.`;
}

function iniciando(a: Agendamento, remetente: string, fotoUrl: string | null): NotificacaoBase {
  return {
    id: `iniciando-${a.id}`,
    tipo: 'MENTORIA_INICIANDO',
    remetente,
    fotoUrl,
    resumo: `Sua mentoria está começando agora!${a.linkReuniao ? ' Entre pelo Google Meet.' : ''}`,
    aba: 'ativos',
    agendamentoId: a.id,
    inicio: a.inicio,
    linkReuniao: a.linkReuniao ?? null,
  };
}

// Mentor: pedidos de mentoria que as startups fizeram e ele ainda não confirmou nem recusou,
// sessões começando agora e cancelamentos feitos pela startup
export function notificacoesDoMentor(agendamentos: Agendamento[], agora: number = Date.now()): NotificacaoBase[] {
  const pedidos = agendamentos
    .filter((a) => a.status === 'PENDENTE' && ms(a.inicio) > agora)
    .map((a) => {
      const mensagem = resumirTexto(a.mensagem, 80);
      return {
        id: `pedido-${a.id}`,
        tipo: 'PEDIDO_MENTORIA' as const,
        remetente: a.startup?.nome ?? 'Uma startup',
        fotoUrl: a.startup?.fotoUrl ?? null,
        resumo: `Pediu uma mentoria para ${quandoCurto(a.inicio)}${mensagem ? `: “${mensagem}”` : '.'}`,
        aba: 'pendentes' as const,
        agendamentoId: a.id,
      };
    });

  const comecando = agendamentos
    .filter((a) => a.status === 'CONFIRMADO' && emAndamento(a, agora))
    .map((a) => iniciando(a, a.startup?.nome ?? NOME_STARTUP_DESCONHECIDA, a.startup?.fotoUrl ?? null));

  const canceladas = agendamentos
    .filter((a) => canceladaPorAlguem(a, agora, 'MENTOR'))
    .map((a) => ({
      id: `cancelada-${a.id}`,
      tipo: 'MENTORIA_CANCELADA' as const,
      remetente: a.startup?.nome ?? 'A startup',
      fotoUrl: a.startup?.fotoUrl ?? null,
      resumo: resumoDoCancelamento(a),
      aba: 'encerrados' as const,
      agendamentoId: a.id,
      inicio: a.inicio,
    }));

  return [...comecando, ...pedidos, ...canceladas];
}

// Startup: mentorias sugeridas por mentores (ainda sem resposta), mentorias que o mentor confirmou,
// sessões começando agora e cancelamentos feitos pelo mentor
export function notificacoesDaStartup(
  convites: ConviteDetalhe[],
  agendamentos: Agendamento[],
  agora: number = Date.now(),
): NotificacaoBase[] {
  const comecando = agendamentos
    .filter((a) => a.status === 'CONFIRMADO' && emAndamento(a, agora))
    .map((a) => iniciando(a, a.mentor?.nome ?? 'O mentor', a.mentor?.fotoUrl ?? null));
  // Enquanto a sessão acontece, "começando agora" substitui o aviso de confirmação da mesma mentoria
  const emCurso = new Set(comecando.map((n) => n.agendamentoId));

  const confirmadas = agendamentos
    .filter((a) => a.status === 'CONFIRMADO' && ms(a.fim) > agora && !emCurso.has(a.id))
    .map((a) => ({
      id: `confirmada-${a.id}`,
      tipo: 'MENTORIA_CONFIRMADA' as const,
      remetente: a.mentor?.nome ?? 'O mentor',
      fotoUrl: a.mentor?.fotoUrl ?? null,
      resumo: `Confirmou a mentoria de ${quandoCurto(a.inicio)}.${a.linkReuniao ? ' O link do Google Meet já está disponível.' : ''}`,
      aba: 'ativos' as const,
      agendamentoId: a.id,
      inicio: a.inicio,
      linkReuniao: a.linkReuniao ?? null,
    }));

  const canceladas = agendamentos
    .filter((a) => canceladaPorAlguem(a, agora, 'STARTUP'))
    .map((a) => ({
      id: `cancelada-${a.id}`,
      tipo: 'MENTORIA_CANCELADA' as const,
      remetente: a.mentor?.nome ?? 'O mentor',
      fotoUrl: a.mentor?.fotoUrl ?? null,
      resumo: resumoDoCancelamento(a),
      aba: 'encerrados' as const,
      agendamentoId: a.id,
      inicio: a.inicio,
    }));

  const sugestoes = convites
    .filter((c) => c.enviadoPor === 'MENTOR' && c.status === 'PENDENTE')
    .map((c) => ({
      id: `sugestao-${c.id}`,
      tipo: 'SUGESTAO_MENTORIA' as const,
      remetente: c.mentor?.nome ?? 'Um mentor',
      fotoUrl: c.mentor?.fotoUrl ?? null,
      resumo: `Sugeriu uma mentoria para a sua startup (${formatarValorSessao(c.mentor?.valorSessao)}, ${formatarDuracao(c.mentor?.duracaoSessaoMinutos ?? 60)}).`,
      aba: 'pendentes' as const,
    }));

  return [...comecando, ...confirmadas, ...canceladas, ...sugestoes];
}

// "2026-11-03T09:00:00" -> "03/11 às 09:00"
export function quandoCurto(texto: string): string {
  const d = lerDataHora(texto);
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)} às ${hora(texto)}`;
}

// Junta espaços e corta no limite com reticências; vazio/nulo vira ''
export function resumirTexto(texto: string | null | undefined, limite: number): string {
  const limpo = (texto ?? '').replace(/\s+/g, ' ').trim();
  return limpo.length > limite ? `${limpo.slice(0, limite - 1).trimEnd()}…` : limpo;
}

// "agora", "há 5 min", "há 3 h", "ontem", "há 4 dias" ou a data
export function tempoRelativo(instante: number, agora: number = Date.now()): string {
  const segundos = Math.max(0, Math.floor((agora - instante) / 1000));
  if (segundos < 60) return 'agora';
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias === 1) return 'ontem';
  if (dias < 7) return `há ${dias} dias`;
  return new Date(instante).toLocaleDateString('pt-BR');
}

// Texto do sino para leitores de tela: o que espera uma ação vem primeiro, depois o que é só novidade
export function descreverNotificacoes(naoLidas: number, pendencias: number): string {
  if (pendencias > 0) return descreverPendencias(pendencias);
  if (naoLidas > 0) return naoLidas === 1 ? 'Notificações: 1 nova' : `Notificações: ${naoLidas} novas`;
  return descreverPendencias(0);
}

// Itens que ainda não foram mostrados como notificação do navegador
export function novasParaAvisar<T extends { id: string }>(itens: T[], avisadas: ReadonlySet<string>): T[] {
  return itens.filter((n) => !avisadas.has(n.id));
}

const TITULOS_NATIVOS: Record<TipoNotificacao, string> = {
  PEDIDO_MENTORIA: 'Novo pedido de mentoria',
  SUGESTAO_MENTORIA: 'Mentoria sugerida',
  MENTORIA_CONFIRMADA: 'Mentoria confirmada',
  MENTORIA_CANCELADA: 'Mentoria cancelada',
  MENTORIA_INICIANDO: 'Sua mentoria está começando agora!',
};

export interface TextoNativo {
  titulo: string;
  corpo: string;
}

// "Ponti Labs pediu uma mentoria para 03/11 às 09:00."
export function textoNativo(n: Pick<NotificacaoBase, 'tipo' | 'remetente' | 'resumo'>): TextoNativo {
  if (n.tipo === 'MENTORIA_INICIANDO') {
    return { titulo: TITULOS_NATIVOS[n.tipo], corpo: `Mentoria com ${n.remetente}. Entre pelo Google Meet.` };
  }
  // Cancelamento sem autor conhecido ("A mentoria de ... foi cancelada."): a frase já está completa e não pode virar "Fulano a mentoria..."
  if (n.tipo === 'MENTORIA_CANCELADA' && !n.resumo.startsWith('Cancelou')) {
    return { titulo: TITULOS_NATIVOS[n.tipo], corpo: n.resumo };
  }
  const resumo = n.resumo.charAt(0).toLowerCase() + n.resumo.slice(1);
  return { titulo: TITULOS_NATIVOS[n.tipo], corpo: `${n.remetente} ${resumo}` };
}

// Quando chega muita coisa de uma vez, um aviso só (para não encher a tela)
export function textoNativoAgrupado(quantidade: number): TextoNativo {
  return { titulo: 'Ponti', corpo: `Você tem ${quantidade} novas notificações.` };
}

// Card flutuante de cada notificação que merece aparecer na hora (null = só o sino e o histórico mostram).
// "duracaoMs" do "começando agora" vai até o fim da janela de tolerância: depois disso o convite perde o sentido.
export function toastDaNotificacao(
  n: Notificacao,
  papel: PapelNaReuniao,
  agora: number = Date.now(),
): NovoToast | null {
  const base = { id: `toast-${n.id}`, fotoUrl: n.fotoUrl, notificacaoId: n.id };
  const { corpo } = textoNativo(n);

  switch (n.tipo) {
    case 'MENTORIA_CONFIRMADA':
      return {
        ...base,
        variacao: 'sucesso',
        titulo: 'Mentoria confirmada!',
        mensagem: corpo,
        acao: { tipo: 'ROTA', rotulo: n.linkReuniao ? 'Ver link da reunião' : 'Ver mentoria', caminho: '/mentorias', aba: n.aba },
        duracaoMs: 10_000,
      };
    case 'MENTORIA_CANCELADA':
      return {
        ...base,
        variacao: 'erro',
        titulo: 'Mentoria cancelada',
        // Sem autor informado, a frase é neutra; o nome da outra parte entra só como contexto
        mensagem:
          n.resumo.startsWith('Cancelou') || !n.inicio
            ? corpo
            : `A mentoria com ${n.remetente} de ${quandoCurto(n.inicio)} foi cancelada.`,
        acao: { tipo: 'ROTA', rotulo: 'Ver detalhes', caminho: '/mentorias', aba: n.aba },
        duracaoMs: 12_000,
      };
    case 'MENTORIA_INICIANDO': {
      const restante = n.inicio ? ms(n.inicio) + TOLERANCIA_INICIO_MS - agora : TOLERANCIA_INICIO_MS;
      const link = linkSeguro(n.linkReuniao);
      const entrada = link ? ' Entre pelo Google Meet.' : '';
      // Mentor: o título diz com qual startup é a sessão. Sem nome conhecido, cai no título genérico.
      const nomeDaStartup = papel === 'MENTOR' && n.remetente !== NOME_STARTUP_DESCONHECIDA ? n.remetente : null;
      return {
        ...base,
        variacao: 'destaque',
        avatarNome: n.remetente,
        horario: n.inicio ? hora(n.inicio) : null,
        titulo: nomeDaStartup ? `Sua mentoria com ${nomeDaStartup} começa agora!` : 'Sua mentoria está começando agora!',
        mensagem: nomeDaStartup ? entrada.trim() || 'Veja os detalhes em Mentorias.' : `Mentoria com ${n.remetente}.${entrada}`,
        acao: link
          ? { tipo: 'ENTRAR_REUNIAO', rotulo: 'Entrar', link, papel }
          : { tipo: 'ROTA', rotulo: 'Ver mentoria', caminho: '/mentorias', aba: n.aba },
        duracaoMs: Math.max(30_000, restante),
      };
    }
    default:
      return null;
  }
}

// Vários avisos de uma vez viram um card só ("Você tem 4 novas notificações")
export function toastAgrupado(quantidade: number): NovoToast {
  return {
    id: 'toast-varias',
    variacao: 'info',
    titulo: 'Novidades na Ponti',
    mensagem: textoNativoAgrupado(quantidade).corpo,
    acao: { tipo: 'ROTA', rotulo: 'Ver todas', caminho: '/notificacoes' },
    duracaoMs: 10_000,
  };
}

function dois(n: number): string {
  return String(n).padStart(2, '0');
}
