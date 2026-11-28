import { nomeArquivoMeusDados } from './download.utils';

describe('nomeArquivoMeusDados', () => {
  it('usa a data no formato ano-mês-dia', () => {
    expect(nomeArquivoMeusDados(new Date(2026, 10, 28))).toBe('ponti-meus-dados-2026-11-28.json');
  });

  it('completa mês e dia com zero à esquerda', () => {
    expect(nomeArquivoMeusDados(new Date(2026, 0, 5))).toBe('ponti-meus-dados-2026-01-05.json');
  });
});
