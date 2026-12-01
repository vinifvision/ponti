import { FAIXAS_PRECO } from './preco.utils';
import type { OpcaoFiltro } from './filtro-select/filtro-select.component';
import type { Mentor, Startup } from '../models';
import { separarLista } from './texto.utils';

// Opções dos filtros de busca. Ficam aqui porque a navbar (painel de filtros da busca)
// e as telas "Encontrar mentores" / "Encontrar startups" mostram as mesmas listas.

export const OPCOES_EXPERIENCIA: OpcaoFiltro[] = [
  { valor: 'iniciante', rotulo: 'Até 2 anos' },
  { valor: 'intermediario', rotulo: '3 a 5 anos' },
  { valor: 'senior', rotulo: 'Mais de 5 anos' },
];

export const OPCOES_PRECO: OpcaoFiltro[] = FAIXAS_PRECO;

// A primeira opção da lista é o placeholder do filtro (valor vazio), por isso ela não se repete aqui:
// mentores: vazio = "Recomendados" (ranking do backend: compatibilidade com o maior peso + agenda,
// avaliações e atividade); "Mais compatíveis" ordena só pela porcentagem de compatibilidade.
export const OPCOES_ORDENACAO_MENTORES: OpcaoFiltro[] = [
  { valor: 'compatibilidade', rotulo: 'Mais compatíveis' },
  { valor: 'nome', rotulo: 'Nome (A-Z)' },
  { valor: 'menor-valor', rotulo: 'Menor valor por sessão' },
  { valor: 'maior-valor', rotulo: 'Maior valor por sessão' },
];

export const OPCOES_MATURIDADE: OpcaoFiltro[] = [
  { valor: 'ideacao', rotulo: 'Ideação (níveis 1 a 3)' },
  { valor: 'validacao', rotulo: 'Validação (níveis 4 a 6)' },
  { valor: 'operacao', rotulo: 'Operação (níveis 7 a 9)' },
];

// startups: vazio = "Mais compatíveis" (o backend já manda da mais para a menos compatível)
export const OPCOES_ORDENACAO_STARTUPS: OpcaoFiltro[] = [
  { valor: 'nome', rotulo: 'Nome (A-Z)' },
  { valor: 'mais-madura', rotulo: 'Mais madura primeiro' },
  { valor: 'menos-madura', rotulo: 'Menos madura primeiro' },
];

// Áreas que aparecem no filtro "Área de atuação" (vêm do campo ecossistemas dos mentores)
export function opcoesDeArea(mentores: Pick<Mentor, 'ecossistemas'>[]): OpcaoFiltro[] {
  const areas = new Set(mentores.flatMap((m) => separarLista(m.ecossistemas)));
  return [...areas].sort().map((area) => ({ valor: area, rotulo: area }));
}

// Estados (UF) que aparecem no filtro "Estado": só os que alguém da lista informou
export function opcoesDeUf(lista: { estado?: string | null }[]): OpcaoFiltro[] {
  const ufs = new Set(lista.map((x) => x.estado?.trim().toUpperCase()).filter((u): u is string => !!u));
  return [...ufs].sort().map((u) => ({ valor: u, rotulo: u }));
}

// Segmentos que aparecem no filtro "Segmento" das startups
export function opcoesDeSegmento(startups: Pick<Startup, 'segmento'>[]): OpcaoFiltro[] {
  const segmentos = new Set(startups.map((s) => s.segmento?.trim()).filter((s): s is string => !!s));
  return [...segmentos].sort().map((s) => ({ valor: s, rotulo: s }));
}
