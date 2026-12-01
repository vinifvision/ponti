import type { PainelPerfil } from './inicio.service';
import { avisoEsperando, barrasDoGrafico, cartoesDe, formatarNota, funilDe, rotuloDoMes, textoConexoes } from './inicio.utils';

function painel(extra: Partial<PainelPerfil> = {}): PainelPerfil {
  return {
    perfil: 'STARTUP',
    nome: 'AgroLink',
    interessesEnviados: 4,
    interessesRecebidos: 1,
    esperandoSuaResposta: 0,
    esperandoOutroLado: 1,
    matches: 2,
    conexoes: 1,
    mentoriasRealizadas: 1,
    proximaMentoria: null,
    acompanhamentosAtivos: 1,
    notaMedia: null,
    avaliacoes: 0,
    mentoriasPorMes: [],
    ...extra,
  };
}

describe('cartoesDe', () => {
  it('startup vê interesses enviados, matches, mentorias e acompanhamentos', () => {
    const cartoes = cartoesDe(painel());
    expect(cartoes.map((c) => c.rotulo)).toEqual(['Interesses enviados', 'Matches', 'Mentorias realizadas', 'Acompanhamentos ativos']);
    expect(cartoes[0].valor).toBe('4');
    expect(cartoes[1].detalhe).toBe('Com 1 mentor');
  });

  it('mentor vê pedidos recebidos e nota média com vírgula', () => {
    const cartoes = cartoesDe(painel({ perfil: 'MENTOR', interessesRecebidos: 7, conexoes: 3, notaMedia: 4.5, avaliacoes: 2 }));
    expect(cartoes.map((c) => c.rotulo)).toEqual(['Pedidos recebidos', 'Matches', 'Mentorias realizadas', 'Nota média']);
    expect(cartoes[0].valor).toBe('7');
    expect(cartoes[1].detalhe).toBe('Com 3 startups');
    expect(cartoes[3].valor).toBe('4,5');
    expect(cartoes[3].detalhe).toBe('2 avaliações');
  });

  it('mentor sem avaliação mostra "Sem nota"', () => {
    const nota = cartoesDe(painel({ perfil: 'MENTOR' }))[3];
    expect(nota.valor).toBe('Sem nota');
    expect(nota.detalhe).toBe('Nenhuma avaliação ainda');
  });

  it('sem match ainda', () => {
    expect(cartoesDe(painel({ matches: 0, conexoes: 0 }))[1].detalhe).toBe('Nenhum ainda');
  });
});

describe('formatarNota', () => {
  it('usa uma casa decimal e vírgula', () => {
    expect(formatarNota(4)).toBe('4,0');
    expect(formatarNota(3.75)).toBe('3,8');
  });
});

describe('barrasDoGrafico', () => {
  it('a maior barra tem 100% e as outras ficam proporcionais', () => {
    const barras = barrasDoGrafico([
      { mes: '2026-11', quantidade: 2 },
      { mes: '2026-12', quantidade: 4 },
    ]);
    expect(barras.map((b) => b.altura)).toEqual([50, 100]);
    expect(barras.map((b) => b.rotulo)).toEqual(['Nov', 'Dez']);
  });

  it('mês com mentoria nunca some (mínimo 6%) e mês vazio fica em 0', () => {
    const barras = barrasDoGrafico([
      { mes: '2026-10', quantidade: 0 },
      { mes: '2026-11', quantidade: 1 },
      { mes: '2026-12', quantidade: 50 },
    ]);
    expect(barras.map((b) => b.altura)).toEqual([0, 6, 100]);
  });

  it('tudo zero não quebra', () => {
    expect(barrasDoGrafico([{ mes: '2026-12', quantidade: 0 }])[0].altura).toBe(0);
  });
});

describe('rotuloDoMes', () => {
  it('janeiro e março', () => {
    expect(rotuloDoMes('2026-01')).toBe('Jan');
    expect(rotuloDoMes('2026-03')).toBe('Mar');
  });
});

describe('funilDe', () => {
  it('interesses somam enviados e recebidos; larguras proporcionais', () => {
    const funil = funilDe(painel());
    expect(funil.map((e) => e.quantidade)).toEqual([5, 2, 1]);
    expect(funil.map((e) => e.largura)).toEqual([100, 40, 20]);
  });

  it('conta nova fica toda em zero', () => {
    const vazio = painel({ interessesEnviados: 0, interessesRecebidos: 0, matches: 0, mentoriasRealizadas: 0 });
    expect(funilDe(vazio).map((e) => e.largura)).toEqual([0, 0, 0]);
  });
});

describe('textoConexoes', () => {
  it('singular, plural e nenhuma conexão', () => {
    expect(textoConexoes(painel())).toBe('Você já se conectou com 1 mentor pela Ponti.');
    expect(textoConexoes(painel({ perfil: 'MENTOR', conexoes: 2 }))).toBe('Você já se conectou com 2 startups pela Ponti.');
    expect(textoConexoes(painel({ conexoes: 0 }))).toBe('Você ainda não teve nenhum match. Que tal começar hoje?');
  });
});

describe('avisoEsperando', () => {
  it('nada esperando: sem aviso', () => {
    expect(avisoEsperando(painel())).toBeNull();
  });

  it('startup recebe convites; mentor recebe pedidos', () => {
    expect(avisoEsperando(painel({ esperandoSuaResposta: 1 }))).toBe('1 convite esperando sua resposta');
    expect(avisoEsperando(painel({ perfil: 'MENTOR', esperandoSuaResposta: 3 }))).toBe('3 pedidos esperando sua resposta');
  });
});
