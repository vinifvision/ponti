// Quanto a startup pretende investir por sessão de mentoria (investimento pretendido)
export type OrcamentoSessao = 'ATE_100' | 'DE_100_A_250' | 'ACIMA_DE_250';

export const OPCOES_ORCAMENTO: { valor: OrcamentoSessao; rotulo: string }[] = [
  { valor: 'ATE_100', rotulo: 'Até R$ 100 por sessão' },
  { valor: 'DE_100_A_250', rotulo: 'De R$ 100 a R$ 250 por sessão' },
  { valor: 'ACIMA_DE_250', rotulo: 'Acima de R$ 250 por sessão' },
];

// Faixa de faturamento mensal: prova do nível 9 do questionário de maturidade (nunca um valor exato)
export type FaixaFaturamento = 'SEM_FATURAMENTO' | 'ATE_10_MIL' | 'ACIMA_DE_10_MIL';

// Corpo de PUT /startups/{id}/maturidade: respostas Sim/Não na ordem das perguntas e as provas.
// A startup não manda o nível: quem calcula é o servidor.
export interface RespostasMaturidade {
  respostas: boolean[];
  linkPrototipo?: string;
  ondeTestou?: string;
  usuariosAtivos?: number;
  faixaFaturamento?: FaixaFaturamento;
}

// Resposta de PUT /startups/{id}/maturidade.
// nivelDasRespostas: o que as respostas dariam; provaFaltando: o que faltou para subir mais (ou null).
export interface ResultadoMaturidade {
  nivel: number;
  nivelDasRespostas: number;
  provaFaltando: string | null;
}

export interface Startup {
  id?: number;
  nome: string;
  descricao?: string;
  videoPitchUrl?: string;
  fotoUrl?: string | null;
  atuacoes?: string;
  segmento?: string;
  cidade?: string;
  estado?: string | null;
  site?: string;
  // Ainda não existe no backend: o perfil só mostra a seção "Redes de contato" quando a API passar a mandar este campo
  linkedinUrl?: string | null;
  // Calculado pelo servidor (só leitura): muda só pelo questionário (PUT /startups/{id}/maturidade)
  estagioMaturidade?: number | null;
  // Provas dos níveis 6 a 9 (só leitura). Vazias se a startup não alcançou o nível.
  linkPrototipo?: string | null;
  ondeTestou?: string | null;
  usuariosAtivos?: number | null;
  faixaFaturamento?: FaixaFaturamento | null;
  // Temas em que a startup precisa de ajuda (códigos de GET /temas)
  necessidades?: string[];
  orcamentoSessao?: OrcamentoSessao | null;
  // Só nas listas "recomendadas" do mentor: compatibilidade (0 a 100) e o porquê
  compatibilidade?: number;
  motivos?: string[];
}

export type StatusConvite = 'PENDENTE' | 'ACEITO' | 'RECUSADO';

// Quem tomou a iniciativa do convite. Quem responde é sempre o outro lado.
export type LadoConvite = 'STARTUP' | 'MENTOR';

export interface Convite {
  id?: number;
  startupId: number;
  mentorId: number;
  status?: StatusConvite;
  enviadoPor?: LadoConvite;
}

export interface ConviteDetalhe {
  id: number;
  status: StatusConvite;
  enviadoPor: LadoConvite;
  startup: {
    id: number;
    nome: string;
    descricao?: string;
    segmento?: string;
    cidade?: string;
    estado?: string;
    estagioMaturidade?: number | null;
    videoPitchUrl?: string;
    fotoUrl?: string | null;
    site?: string | null;
  } | null;
  mentor: {
    id: number;
    nome: string;
    areasAtuacao?: string;
    ecossistemas?: string;
    valorSessao?: number | null;
    duracaoSessaoMinutos?: number | null;
    fotoUrl?: string | null;
    linkedinUrl?: string | null;
  } | null;
}

export interface Mentor {
  id?: number;
  nome: string;
  bio?: string;
  areasAtuacao?: string;
  ecossistemas?: string;
  // Temas em que o mentor ajuda (códigos de GET /temas)
  temas?: string[];
  // Fases de startup que o mentor acompanha (IDEACAO, VALIDACAO, OPERACAO); entram no match
  fases?: string[];
  // Só na lista "recomendados" da startup: compatibilidade (0 a 100) e o porquê
  compatibilidade?: number;
  motivos?: string[];
  // Só na lista "recomendados": o valor da sessão cabe no orçamento da startup (null = ela não informou)
  cabeNoOrcamento?: boolean | null;
  anosExperiencia?: number | null;
  valorSessao?: number | null;
  duracaoSessaoMinutos?: number | null;
  fotoUrl?: string | null;
  videoUrl?: string | null;
  linkedinUrl?: string | null;
  // Localização e cargo atual (opcionais)
  cidade?: string | null;
  estado?: string | null;
  cargoAtual?: string | null;
  // Reputação calculada pelo backend
  notaMedia?: number | null;
  totalAvaliacoes?: number;
  totalMentorias?: number;
}

// Avaliação que aparece no perfil do mentor
export interface AvaliacaoPublica {
  id: number;
  nota: number;
  comentario?: string | null;
  startupNome: string;
  startupFotoUrl?: string | null;
  criadoEm: string;
}

// Certificação ou experiência que aparece no perfil
export interface Certificacao {
  id?: number;
  titulo: string;
  instituicao?: string | null;
  anoInicio?: number | null;
  anoFim?: number | null;
  descricao?: string | null;
}

// ---------- Agenda (fluxo estilo Preply) ----------

export type DiaSemana = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

// Faixa semanal em que o mentor atende. Horas no formato "09:00" (o backend devolve "09:00:00").
export interface FaixaDisponibilidade {
  diaSemana: DiaSemana;
  horaInicio: string;
  horaFim: string;
}

// Faixa de horas dentro de uma data específica ("14:00" a "16:00")
export interface FaixaHorario {
  horaInicio: string;
  horaFim: string;
}

// Ajuste de UMA data: vale no lugar do horário semanal daquele dia (não atende, ou atende só nessas faixas).
// sessoesMarcadas = mentorias pendentes ou confirmadas já marcadas nessa data.
export interface ExcecaoDia {
  data: string; // "2026-10-29"
  indisponivel: boolean;
  faixas: FaixaHorario[];
  sessoesMarcadas: number;
}

export interface DefinicaoExcecao {
  indisponivel: boolean;
  faixas: FaixaHorario[];
}

export type StatusAgendamento = 'PENDENTE' | 'CONFIRMADO' | 'RECUSADO' | 'CANCELADO';
export type StatusPagamento = 'GRATUITA' | 'AGUARDANDO' | 'PAGO' | 'REEMBOLSADO' | 'EXPIRADO';
export type MetodoPagamento = 'PIX' | 'CARTAO';

export interface NovoAgendamento {
  startupId: number;
  mentorId: number;
  inicio: string; // "2026-11-03T09:00:00", horário de Recife
  metodoPagamento?: MetodoPagamento;
  cartao?: DadosCartao;
  mensagem?: string;
}

// Vai só para o gateway simulado; o backend guarda apenas a bandeira e os 4 últimos dígitos
export interface DadosCartao {
  numero: string;
  nomeImpresso: string;
  validade: string; // "MM/AA"
  cvv: string;
}

export interface PagamentoAgendamento {
  codigoTransacao: string;
  pixCopiaECola?: string | null; // só enquanto o Pix está AGUARDANDO
  expiraEm?: string | null;
  pagoEm?: string | null;
  cartaoFinal?: string | null;
  cartaoBandeira?: string | null;
}

export interface ParteAgendamento {
  id: number;
  nome: string;
  fotoUrl?: string | null;
  descricao?: string | null; // segmento da startup ou área do mentor
  // Só vem com a mentoria CONFIRMADA e se esta parte autorizou compartilhar (ex.: "5581999998888")
  whatsapp?: string | null;
}

// Campos de contato aceitos no PATCH de mentor e startup
export interface ContatoParcial {
  whatsapp?: string;
  compartilharWhatsapp?: boolean;
}

// GET /mentores/{id}/contato e /startups/{id}/contato: só o próprio dono recebe
export interface ContatoPrivado {
  whatsapp: string | null;
  compartilharWhatsapp: boolean;
}

export interface Agendamento {
  id: number;
  inicio: string;
  fim: string;
  valor: number;
  status: StatusAgendamento;
  statusPagamento: StatusPagamento;
  metodoPagamento?: MetodoPagamento | null;
  linkReuniao?: string | null; // só quando CONFIRMADO
  mensagem?: string | null;
  startup: ParteAgendamento | null;
  mentor: ParteAgendamento | null;
  realizada?: boolean; // confirmada e já aconteceu
  // Quem cancelou. O backend ainda não manda: sem este campo, o aviso de cancelamento é neutro ("foi cancelada")
  canceladoPor?: 'MENTOR' | 'STARTUP' | null;
  pagamento?: PagamentoAgendamento | null;
  avaliacao?: { nota: number; comentario?: string | null } | null;
}
