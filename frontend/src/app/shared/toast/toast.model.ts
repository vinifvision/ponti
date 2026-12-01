// Cards flutuantes no topo da tela (toasts). Só dados: quem desenha é o ToastsComponent.

// sucesso: verde (mentoria confirmada) | erro: vermelho (cancelamento) | destaque: roxo e azul (começando agora) | info: lilás
export type VariacaoToast = 'sucesso' | 'erro' | 'destaque' | 'info';

export type PapelNaReuniao = 'MENTOR' | 'STARTUP';

// O que o botão do card faz. Fica como dado (e não função) para o card continuar simples e testável.
export type AcaoToast =
  | { tipo: 'ROTA'; rotulo: string; caminho: string; aba?: string }
  | { tipo: 'ENTRAR_REUNIAO'; rotulo: string; link: string; papel: PapelNaReuniao };

export interface NovoToast {
  // Estável: o mesmo id nunca aparece duas vezes ao mesmo tempo
  id: string;
  variacao: VariacaoToast;
  titulo: string;
  mensagem: string;
  fotoUrl?: string | null;
  // Nome de quem aparece no avatar: sem foto (ou se ela não carregar), o círculo mostra as iniciais em vez de um ícone
  avatarNome?: string | null;
  // Horário da mentoria já formatado ("09:00"): vira o selo "às 09:00" no card
  horario?: string | null;
  acao?: AcaoToast | null;
  // Some sozinho depois desse tempo (pausa com mouse ou foco em cima); null = só fecha pelo X
  duracaoMs: number | null;
  // Notificação do sino que originou o card: fechar ou agir no card marca essa notificação como lida
  notificacaoId?: string;
}

export type Toast = NovoToast;
