import type { Agendamento, ConviteDetalhe } from '../models';
import type { Notificacao } from './notificacoes.utils';
import {
  TOLERANCIA_INICIO_MS,
  descreverNotificacoes,
  emAndamento,
  inicioRecente,
  notificacoesDaStartup,
  notificacoesDoMentor,
  novasParaAvisar,
  prioridadeDosNaoLidos,
  quandoCurto,
  resumirTexto,
  tempoRelativo,
  textoNativo,
  textoNativoAgrupado,
  toastAgrupado,
  toastDaNotificacao,
} from './notificacoes.utils';

const FUTURO = '2099-11-03T09:00:00';
const FUTURO_FIM = '2099-11-03T10:00:00';
const PASSADO = '2000-11-03T09:00:00';
const PASSADO_FIM = '2000-11-03T10:00:00';

function agendamento(parcial: Partial<Agendamento>): Agendamento {
  return {
    id: 1,
    inicio: FUTURO,
    fim: FUTURO_FIM,
    valor: 0,
    status: 'PENDENTE',
    statusPagamento: 'GRATUITA',
    startup: { id: 7, nome: 'Ponti Labs', fotoUrl: null },
    mentor: { id: 3, nome: 'Ana Souza', fotoUrl: 'ana.png' },
    ...parcial,
  };
}

function convite(parcial: Partial<ConviteDetalhe>): ConviteDetalhe {
  return {
    id: 10,
    status: 'PENDENTE',
    enviadoPor: 'MENTOR',
    startup: null,
    mentor: { id: 3, nome: 'Ana Souza', valorSessao: 80, duracaoSessaoMinutos: 60 },
    ...parcial,
  };
}

describe('notificações do mentor', () => {
  it('lista só pedidos pendentes que ainda não passaram', () => {
    const lista = notificacoesDoMentor([
      agendamento({ id: 1 }),
      agendamento({ id: 2, status: 'CONFIRMADO' }),
      agendamento({ id: 3, status: 'RECUSADO' }),
      agendamento({ id: 4, inicio: PASSADO, fim: PASSADO_FIM }), // expirou sem resposta
    ]);
    expect(lista.map((n) => n.id)).toEqual(['pedido-1']);
  });

  it('mostra a startup como remetente e resume o pedido', () => {
    const [n] = notificacoesDoMentor([agendamento({})]);
    expect(n.remetente).toBe('Ponti Labs');
    expect(n.tipo).toBe('PEDIDO_MENTORIA');
    expect(n.aba).toBe('pendentes');
    expect(n.resumo).toBe('Pediu uma mentoria para 03/11 às 09:00.');
  });

  it('inclui um trecho da mensagem da startup quando existe', () => {
    const [n] = notificacoesDoMentor([agendamento({ mensagem: 'Queremos   validar\nnosso MVP' })]);
    expect(n.resumo).toBe('Pediu uma mentoria para 03/11 às 09:00: “Queremos validar nosso MVP”');
  });

  it('usa um nome genérico quando a startup não veio', () => {
    const [n] = notificacoesDoMentor([agendamento({ startup: null })]);
    expect(n.remetente).toBe('Uma startup');
    expect(n.fotoUrl).toBeNull();
  });
});

describe('notificações da startup', () => {
  it('lista sugestões de mentor ainda pendentes', () => {
    const lista = notificacoesDaStartup(
      [
        convite({ id: 1 }),
        convite({ id: 2, status: 'ACEITO' }),
        convite({ id: 3, enviadoPor: 'STARTUP' }), // a própria startup enviou
      ],
      [],
    );
    expect(lista.map((n) => n.id)).toEqual(['sugestao-1']);
    expect(lista[0].remetente).toBe('Ana Souza');
    expect(lista[0].resumo).toContain('Sugeriu uma mentoria');
    expect(lista[0].resumo).toContain('1 hora');
  });

  it('avisa quando o mentor confirma, com o link do Meet', () => {
    const lista = notificacoesDaStartup(
      [],
      [
        agendamento({ id: 5, status: 'CONFIRMADO', linkReuniao: 'https://meet.google.com/abc-defg-hij' }),
        agendamento({ id: 6, status: 'CONFIRMADO', inicio: PASSADO, fim: PASSADO_FIM }), // já aconteceu
        agendamento({ id: 7, status: 'PENDENTE' }), // ainda não foi confirmada
      ],
    );
    expect(lista.map((n) => n.id)).toEqual(['confirmada-5']);
    expect(lista[0].tipo).toBe('MENTORIA_CONFIRMADA');
    expect(lista[0].aba).toBe('ativos');
    expect(lista[0].fotoUrl).toBe('ana.png');
    expect(lista[0].resumo).toBe('Confirmou a mentoria de 03/11 às 09:00. O link do Google Meet já está disponível.');
  });
});

describe('textos', () => {
  it('quandoCurto formata dia/mês e hora', () => {
    expect(quandoCurto('2026-01-05T14:30:00')).toBe('05/01 às 14:30');
  });

  it('resumirTexto junta espaços, corta com reticências e trata vazio', () => {
    expect(resumirTexto('  a   b \n c ', 50)).toBe('a b c');
    expect(resumirTexto('abcdefghij', 5)).toBe('abcd…');
    expect(resumirTexto(null, 5)).toBe('');
    expect(resumirTexto(undefined, 5)).toBe('');
  });

  it('tempoRelativo cobre agora, minutos, horas, ontem e dias', () => {
    const agora = new Date(2026, 10, 30, 12, 0, 0).getTime();
    const antes = (ms: number) => agora - ms;
    const MIN = 60_000;
    const H = 60 * MIN;
    expect(tempoRelativo(antes(20_000), agora)).toBe('agora');
    expect(tempoRelativo(antes(5 * MIN), agora)).toBe('há 5 min');
    expect(tempoRelativo(antes(3 * H), agora)).toBe('há 3 h');
    expect(tempoRelativo(antes(30 * H), agora)).toBe('ontem');
    expect(tempoRelativo(antes(4 * 24 * H), agora)).toBe('há 4 dias');
    expect(tempoRelativo(antes(60 * 24 * H), agora)).toMatch(/\d{2}\/\d{2}\/\d{4}/);
  });

  it('tempoRelativo não passa de "agora" se o relógio estiver atrasado', () => {
    expect(tempoRelativo(2_000, 1_000)).toBe('agora');
  });

  it('descreve o sino para leitores de tela', () => {
    expect(descreverNotificacoes(0, 0)).toBe('Notificações: nada pendente');
    expect(descreverNotificacoes(2, 0)).toBe('Notificações: 2 novas');
    expect(descreverNotificacoes(1, 0)).toBe('Notificações: 1 nova');
    expect(descreverNotificacoes(3, 2)).toBe('Notificações: 2 pendências');
  });
});

describe('avisos do navegador', () => {
  it('só avisa o que ainda não foi avisado', () => {
    const itens = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(novasParaAvisar(itens, new Set(['b']))).toEqual([{ id: 'a' }, { id: 'c' }]);
    expect(novasParaAvisar(itens, new Set(['a', 'b', 'c']))).toEqual([]);
  });

  it('monta título e corpo da notificação nativa', () => {
    const texto = textoNativo({
      tipo: 'PEDIDO_MENTORIA',
      remetente: 'Ponti Labs',
      resumo: 'Pediu uma mentoria para 03/11 às 09:00.',
    });
    expect(texto.titulo).toBe('Novo pedido de mentoria');
    expect(texto.corpo).toBe('Ponti Labs pediu uma mentoria para 03/11 às 09:00.');
  });

  it('agrupa quando chega muita coisa', () => {
    expect(textoNativoAgrupado(5)).toEqual({ titulo: 'Ponti', corpo: 'Você tem 5 novas notificações.' });
  });
});

// 03/11/2026 às 09:00 e 10:00 (horário local, como o resto do app)
const INICIO = '2026-11-03T09:00:00';
const FIM = '2026-11-03T10:00:00';
const T = (h: number, m = 0) => new Date(2026, 10, 3, h, m, 0).getTime();
const LINK = 'https://meet.google.com/abc-defg-hij';

describe('mentoria começando agora', () => {
  it('emAndamento vale do início até o fim (fim exclusivo)', () => {
    const a = { inicio: INICIO, fim: FIM };
    expect(emAndamento(a, T(8, 59))).toBe(false);
    expect(emAndamento(a, T(9, 0))).toBe(true);
    expect(emAndamento(a, T(9, 59))).toBe(true);
    expect(emAndamento(a, T(10, 0))).toBe(false);
  });

  it('inicioRecente só vale na janela de tolerância depois do horário', () => {
    expect(inicioRecente(INICIO, T(8, 59))).toBe(false);
    expect(inicioRecente(INICIO, T(9, 0))).toBe(true);
    expect(inicioRecente(INICIO, T(9, 0) + TOLERANCIA_INICIO_MS)).toBe(true);
    expect(inicioRecente(INICIO, T(9, 0) + TOLERANCIA_INICIO_MS + 1)).toBe(false);
  });

  it('startup: confirmada em andamento vira "começando agora" e troca o aviso de confirmação', () => {
    const ag = agendamento({ id: 5, status: 'CONFIRMADO', inicio: INICIO, fim: FIM, linkReuniao: LINK });
    const antes = notificacoesDaStartup([], [ag], T(8, 30));
    expect(antes.map((n) => n.id)).toEqual(['confirmada-5']);

    const durante = notificacoesDaStartup([], [ag], T(9, 1));
    expect(durante.map((n) => n.id)).toEqual(['iniciando-5']);
    expect(durante[0].tipo).toBe('MENTORIA_INICIANDO');
    expect(durante[0].remetente).toBe('Ana Souza');
    expect(durante[0].linkReuniao).toBe(LINK);
    expect(durante[0].resumo).toBe('Sua mentoria está começando agora! Entre pelo Google Meet.');

    expect(notificacoesDaStartup([], [ag], T(10, 1))).toEqual([]);
  });

  it('mentor: sessão confirmada em andamento também gera "começando agora", com a startup como remetente', () => {
    const ag = agendamento({ id: 9, status: 'CONFIRMADO', inicio: INICIO, fim: FIM, linkReuniao: LINK });
    expect(notificacoesDoMentor([ag], T(8, 30))).toEqual([]);
    const [n] = notificacoesDoMentor([ag], T(9, 0));
    expect(n.id).toBe('iniciando-9');
    expect(n.remetente).toBe('Ponti Labs');
  });
});

describe('cancelamentos', () => {
  it('startup é avisada quando a mentoria é cancelada (não conta Pix vencido nem sessão que já passou)', () => {
    const lista = notificacoesDaStartup(
      [],
      [
        agendamento({ id: 1, status: 'CANCELADO' }),
        agendamento({ id: 2, status: 'CANCELADO', statusPagamento: 'EXPIRADO' }), // o sistema cancelou sozinho
        agendamento({ id: 3, status: 'CANCELADO', inicio: PASSADO, fim: PASSADO_FIM }), // já passou
      ],
      T(8, 0),
    );
    expect(lista.map((n) => n.id)).toEqual(['cancelada-1']);
    expect(lista[0].tipo).toBe('MENTORIA_CANCELADA');
    expect(lista[0].aba).toBe('encerrados');
    expect(lista[0].remetente).toBe('Ana Souza');
    // o backend não diz quem cancelou: a frase não acusa ninguém
    expect(lista[0].resumo).toBe('A mentoria de 03/11 às 09:00 foi cancelada.');
  });

  it('quem cancelou (quando o backend informa) nunca é avisado do próprio cancelamento', () => {
    const porStartup = agendamento({ id: 4, status: 'CANCELADO', inicio: INICIO, fim: FIM, canceladoPor: 'STARTUP' });
    const porMentor = agendamento({ id: 5, status: 'CANCELADO', inicio: INICIO, fim: FIM, canceladoPor: 'MENTOR' });
    expect(notificacoesDoMentor([porMentor], T(8, 0))).toEqual([]);
    expect(notificacoesDaStartup([], [porStartup], T(8, 0))).toEqual([]);
    expect(notificacoesDoMentor([porStartup], T(8, 0))[0].resumo).toBe('Cancelou a mentoria de 03/11 às 09:00.');
    expect(notificacoesDaStartup([], [porMentor], T(8, 0))[0].resumo).toBe('Cancelou a mentoria de 03/11 às 09:00.');
  });

  it('mentor é avisado quando a startup cancela', () => {
    const [n] = notificacoesDoMentor([agendamento({ id: 4, status: 'CANCELADO', inicio: INICIO, fim: FIM })], T(8, 0));
    expect(n.id).toBe('cancelada-4');
    expect(n.remetente).toBe('Ponti Labs');
  });
});

describe('cards flutuantes', () => {
  const base: Notificacao = {
    id: 'x',
    tipo: 'MENTORIA_CONFIRMADA',
    remetente: 'Ana Souza',
    fotoUrl: 'ana.png',
    resumo: 'Confirmou a mentoria de 03/11 às 09:00. O link do Google Meet já está disponível.',
    aba: 'ativos',
    instante: 0,
    inicio: INICIO,
    linkReuniao: LINK,
  };

  it('confirmada: card de sucesso avisando que o link está disponível', () => {
    const t = toastDaNotificacao(base, 'STARTUP', T(8, 0));
    expect(t?.variacao).toBe('sucesso');
    expect(t?.titulo).toBe('Mentoria confirmada!');
    expect(t?.mensagem).toContain('link do Google Meet já está disponível');
    expect(t?.acao).toEqual({ tipo: 'ROTA', rotulo: 'Ver link da reunião', caminho: '/mentorias', aba: 'ativos' });
    expect(t?.notificacaoId).toBe('x');
  });

  it('começando agora: card de destaque com botão Entrar que abre o fluxo do Meet', () => {
    const n: Notificacao = { ...base, id: 'iniciando-1', tipo: 'MENTORIA_INICIANDO' };
    const t = toastDaNotificacao(n, 'STARTUP', T(9, 0));
    expect(t?.variacao).toBe('destaque');
    expect(t?.titulo).toBe('Sua mentoria está começando agora!');
    expect(t?.mensagem).toBe('Mentoria com Ana Souza. Entre pelo Google Meet.');
    expect(t?.fotoUrl).toBe('ana.png');
    expect(t?.avatarNome).toBe('Ana Souza');
    expect(t?.horario).toBe('09:00');
    expect(t?.acao).toEqual({ tipo: 'ENTRAR_REUNIAO', rotulo: 'Entrar', link: LINK, papel: 'STARTUP' });
    // some quando a janela de tolerância acaba
    expect(t?.duracaoMs).toBe(TOLERANCIA_INICIO_MS);
  });

  it('começando agora, para o mentor: título com o nome da startup e horário', () => {
    const n: Notificacao = { ...base, tipo: 'MENTORIA_INICIANDO', remetente: 'Ponti Labs', fotoUrl: null };
    const t = toastDaNotificacao(n, 'MENTOR', T(9, 0));
    expect(t?.titulo).toBe('Sua mentoria com Ponti Labs começa agora!');
    expect(t?.mensagem).toBe('Entre pelo Google Meet.');
    expect(t?.horario).toBe('09:00');
    expect(t?.fotoUrl).toBeNull();
    expect(t?.avatarNome).toBe('Ponti Labs');
    expect(t?.acao).toEqual({ tipo: 'ENTRAR_REUNIAO', rotulo: 'Entrar', link: LINK, papel: 'MENTOR' });
  });

  it('começando agora, para o mentor, sem nome da startup: título genérico', () => {
    const n: Notificacao = { ...base, tipo: 'MENTORIA_INICIANDO', remetente: 'A startup' };
    expect(toastDaNotificacao(n, 'MENTOR', T(9, 0))?.titulo).toBe('Sua mentoria está começando agora!');
  });

  it('começando agora sem link seguro cai para "Ver mentoria"', () => {
    const n: Notificacao = { ...base, tipo: 'MENTORIA_INICIANDO', linkReuniao: null };
    expect(toastDaNotificacao(n, 'STARTUP', T(9, 0))?.acao?.tipo).toBe('ROTA');
  });

  it('cancelada: card de erro', () => {
    const n: Notificacao = { ...base, tipo: 'MENTORIA_CANCELADA', aba: 'encerrados', resumo: 'Cancelou a mentoria de 03/11 às 09:00.' };
    const t = toastDaNotificacao(n, 'STARTUP');
    expect(t?.variacao).toBe('erro');
    expect(t?.titulo).toBe('Mentoria cancelada');
    expect(t?.mensagem).toBe('Ana Souza cancelou a mentoria de 03/11 às 09:00.');
  });

  it('cancelada sem autor conhecido: mensagem neutra, no card e no aviso do navegador', () => {
    const n: Notificacao = { ...base, tipo: 'MENTORIA_CANCELADA', aba: 'encerrados', resumo: 'A mentoria de 03/11 às 09:00 foi cancelada.' };
    expect(toastDaNotificacao(n, 'MENTOR')?.mensagem).toBe('A mentoria com Ana Souza de 03/11 às 09:00 foi cancelada.');
    expect(textoNativo(n).corpo).toBe('A mentoria de 03/11 às 09:00 foi cancelada.');
  });

  it('pedidos e sugestões não viram card (só o sino)', () => {
    expect(toastDaNotificacao({ ...base, tipo: 'PEDIDO_MENTORIA' }, 'MENTOR')).toBeNull();
    expect(toastDaNotificacao({ ...base, tipo: 'SUGESTAO_MENTORIA' }, 'STARTUP')).toBeNull();
  });

  it('agrupa vários avisos num card só', () => {
    const t = toastAgrupado(4);
    expect(t.mensagem).toBe('Você tem 4 novas notificações.');
    expect(t.acao).toEqual({ tipo: 'ROTA', rotulo: 'Ver todas', caminho: '/notificacoes' });
  });

  it('notificação nativa de "começando agora" tem título próprio', () => {
    const texto = textoNativo({ tipo: 'MENTORIA_INICIANDO', remetente: 'Ana Souza', resumo: '' });
    expect(texto.titulo).toBe('Sua mentoria está começando agora!');
    expect(texto.corpo).toBe('Mentoria com Ana Souza. Entre pelo Google Meet.');
  });
});

describe('bolinha do favicon', () => {
  const item = (id: string, tipo: Notificacao['tipo']) => ({ id, tipo });
  const nenhuma = new Set<string>();

  it('sem notificações não lidas: nenhuma bolinha', () => {
    expect(prioridadeDosNaoLidos([], nenhuma)).toBe('nenhuma');
    expect(prioridadeDosNaoLidos([item('a', 'MENTORIA_CANCELADA')], new Set(['a']))).toBe('nenhuma');
  });

  it('só pedidos e sugestões: bolinha normal (amarela)', () => {
    const itens = [item('a', 'PEDIDO_MENTORIA'), item('b', 'SUGESTAO_MENTORIA')];
    expect(prioridadeDosNaoLidos(itens, nenhuma)).toBe('normal');
  });

  it('confirmação, começando agora e cancelamento são urgentes', () => {
    for (const tipo of ['MENTORIA_CONFIRMADA', 'MENTORIA_INICIANDO', 'MENTORIA_CANCELADA'] as const) {
      expect(prioridadeDosNaoLidos([item('a', tipo)], nenhuma)).toBe('urgente');
    }
  });

  it('urgente vence quando há os dois; urgente já lida não conta', () => {
    const itens = [item('a', 'SUGESTAO_MENTORIA'), item('b', 'MENTORIA_CONFIRMADA')];
    expect(prioridadeDosNaoLidos(itens, nenhuma)).toBe('urgente');
    expect(prioridadeDosNaoLidos(itens, new Set(['b']))).toBe('normal');
  });
});
