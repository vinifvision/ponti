import { nomeDoMes } from '../../shared/data.utils';
import type { PainelPerfil } from './inicio.service';

// Contas e textos da tela Início, sem depender do Angular (ficam fáceis de testar)

export interface CartaoInicio {
  rotulo: string;
  valor: string;
  detalhe: string;
}

export interface BarraMes {
  rotulo: string;
  quantidade: number;
  altura: number; // em %, da maior barra (100) para baixo
}

export interface EtapaFunil {
  rotulo: string;
  quantidade: number;
  largura: number; // em %
}

export function plural(n: number, singular: string, varios: string): string {
  return `${n} ${n === 1 ? singular : varios}`;
}

// "4,5": nota com vírgula, como se escreve em português
export function formatarNota(nota: number): string {
  return nota.toFixed(1).replace('.', ',');
}

export function cartoesDe(p: PainelPerfil): CartaoInicio[] {
  const mentor = p.perfil === 'MENTOR';
  const outroLado = mentor ? ['startup', 'startups'] : ['mentor', 'mentores'];
  const matches: CartaoInicio = {
    rotulo: 'Matches',
    valor: `${p.matches}`,
    detalhe: p.conexoes === 0 ? 'Nenhum ainda' : `Com ${plural(p.conexoes, outroLado[0], outroLado[1])}`,
  };
  const mentorias: CartaoInicio = {
    rotulo: 'Mentorias realizadas',
    valor: `${p.mentoriasRealizadas}`,
    detalhe: 'Desde que você entrou',
  };

  if (mentor) {
    return [
      { rotulo: 'Pedidos recebidos', valor: `${p.interessesRecebidos}`, detalhe: 'Convites e pedidos de mentoria' },
      matches,
      mentorias,
      {
        rotulo: 'Nota média',
        valor: p.notaMedia === null ? 'Sem nota' : formatarNota(p.notaMedia),
        detalhe: p.avaliacoes === 0 ? 'Nenhuma avaliação ainda' : plural(p.avaliacoes, 'avaliação', 'avaliações'),
      },
    ];
  }
  return [
    { rotulo: 'Interesses enviados', valor: `${p.interessesEnviados}`, detalhe: 'Convites e pedidos de mentoria' },
    matches,
    mentorias,
    { rotulo: 'Acompanhamentos ativos', valor: `${p.acompanhamentosAtivos}`, detalhe: 'Com metas e atividades' },
  ];
}

// "2026-12" -> "Dez"
export function rotuloDoMes(mes: string): string {
  const numero = Number(mes.split('-')[1]);
  return nomeDoMes(numero - 1).slice(0, 3);
}

// Altura proporcional à maior barra. Mês com mentoria nunca fica invisível (mínimo de 6%); mês vazio fica em 0.
export function barrasDoGrafico(meses: PainelPerfil['mentoriasPorMes']): BarraMes[] {
  const maior = Math.max(0, ...meses.map((m) => m.quantidade));
  return meses.map((m) => ({
    rotulo: rotuloDoMes(m.mes),
    quantidade: m.quantidade,
    altura: m.quantidade === 0 || maior === 0 ? 0 : Math.max(6, Math.round((m.quantidade / maior) * 100)),
  }));
}

// Do interesse à mentoria. Interesses = enviados + recebidos.
export function funilDe(p: PainelPerfil): EtapaFunil[] {
  const etapas = [
    { rotulo: 'Interesses', quantidade: p.interessesEnviados + p.interessesRecebidos },
    { rotulo: 'Matches', quantidade: p.matches },
    { rotulo: 'Mentorias realizadas', quantidade: p.mentoriasRealizadas },
  ];
  const maior = Math.max(0, ...etapas.map((e) => e.quantidade));
  return etapas.map((e) => ({
    ...e,
    largura: e.quantidade === 0 || maior === 0 ? 0 : Math.max(4, Math.round((e.quantidade / maior) * 100)),
  }));
}

export function textoConexoes(p: PainelPerfil): string {
  if (p.conexoes === 0) return 'Você ainda não teve nenhum match. Que tal começar hoje?';
  const quem = p.perfil === 'MENTOR' ? ['startup', 'startups'] : ['mentor', 'mentores'];
  return `Você já se conectou com ${plural(p.conexoes, quem[0], quem[1])} pela Ponti.`;
}

// Aviso do topo. Nulo quando não há nada esperando a pessoa.
export function avisoEsperando(p: PainelPerfil): string | null {
  const n = p.esperandoSuaResposta;
  if (n === 0) return null;
  const item = p.perfil === 'MENTOR' ? ['pedido', 'pedidos'] : ['convite', 'convites'];
  return n === 1 ? `1 ${item[0]} esperando sua resposta` : `${n} ${item[1]} esperando sua resposta`;
}
