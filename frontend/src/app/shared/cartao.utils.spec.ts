import { bandeiraDoCartao, formatarNumeroCartao, formatarValidade, numeroCartaoValido, validadeCartaoValida } from './cartao.utils';

describe('cartao.utils', () => {
  it('formata número e validade enquanto a pessoa digita', () => {
    expect(formatarNumeroCartao('4242424242424242')).toBe('4242 4242 4242 4242');
    expect(formatarValidade('1235')).toBe('12/35');
    expect(formatarValidade('1')).toBe('1');
  });

  it('valida pelo algoritmo de Luhn e reconhece a bandeira', () => {
    expect(numeroCartaoValido('4242 4242 4242 4242')).toBeTrue();
    expect(numeroCartaoValido('4242 4242 4242 4241')).toBeFalse();
    expect(bandeiraDoCartao('4242')).toBe('Visa');
    expect(bandeiraDoCartao('5555 5555')).toBe('Mastercard');
  });

  it('corta o que passa do limite de cada campo', () => {
    expect(formatarNumeroCartao('4242 4242 4242 4242 4242 99')).toBe('4242 4242 4242 4242 424');
    expect(formatarValidade('12345')).toBe('12/34');
  });

  it('aceita só validade com mês de 01 a 12 e que ainda não venceu', () => {
    const hoje = new Date(2026, 11, 1); // 1º de dezembro de 2026
    expect(validadeCartaoValida('12/26', hoje)).toBeTrue();
    expect(validadeCartaoValida('01/30', hoje)).toBeTrue();
    expect(validadeCartaoValida('11/26', hoje)).toBeFalse();
    expect(validadeCartaoValida('13/30', hoje)).toBeFalse();
    expect(validadeCartaoValida('00/30', hoje)).toBeFalse();
    expect(validadeCartaoValida('1/30', hoje)).toBeFalse();
  });
});
