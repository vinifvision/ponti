import { decidirAcesso, rotaDeBuscaDe, rotaInicialDe } from './acesso';

describe('rotaInicialDe', () => {
  it('mentor começa na tela Início', () => {
    expect(rotaInicialDe('MENTOR')).toBe('/inicio');
  });

  it('startup começa na tela Início', () => {
    expect(rotaInicialDe('STARTUP')).toBe('/inicio');
  });

  it('admin começa no painel', () => {
    expect(rotaInicialDe('ADMIN')).toBe('/admin/painel');
  });

  it('sem tipo definido, usa a tela Início', () => {
    expect(rotaInicialDe(null)).toBe('/inicio');
  });
});

describe('rotaDeBuscaDe', () => {
  it('mentor busca startups e startup busca mentores', () => {
    expect(rotaDeBuscaDe('MENTOR')).toBe('/encontrar-startups');
    expect(rotaDeBuscaDe('STARTUP')).toBe('/encontrar-mentores');
  });

  it('sem tipo definido, usa a busca da startup', () => {
    expect(rotaDeBuscaDe(null)).toBe('/encontrar-mentores');
  });
});

describe('decidirAcesso', () => {
  it('sem login, manda para o login (qualquer que seja a regra da tela)', () => {
    expect(decidirAcesso(false, null)).toBe('ir-para-login');
    expect(decidirAcesso(false, 'MENTOR', ['MENTOR'])).toBe('ir-para-login');
  });

  it('tela aberta a quem está logado: os dois tipos entram', () => {
    expect(decidirAcesso(true, 'STARTUP')).toBe('permitir');
    expect(decidirAcesso(true, 'MENTOR', [])).toBe('permitir');
  });

  it('tela só de mentor: mentor entra, startup volta para o início dela', () => {
    expect(decidirAcesso(true, 'MENTOR', ['MENTOR'])).toBe('permitir');
    expect(decidirAcesso(true, 'STARTUP', ['MENTOR'])).toBe('ir-para-inicio');
  });

  it('tela só de startup: startup entra, mentor volta para o início dele', () => {
    expect(decidirAcesso(true, 'STARTUP', ['STARTUP'])).toBe('permitir');
    expect(decidirAcesso(true, 'MENTOR', ['STARTUP'])).toBe('ir-para-inicio');
  });

  it('área do admin: só o admin entra; startup e mentor voltam para o início deles', () => {
    expect(decidirAcesso(true, 'ADMIN', ['ADMIN'])).toBe('permitir');
    expect(decidirAcesso(true, 'STARTUP', ['ADMIN'])).toBe('ir-para-inicio');
    expect(decidirAcesso(true, 'MENTOR', ['ADMIN'])).toBe('ir-para-inicio');
  });

  it('telas de startup e mentor: o admin volta para o painel dele', () => {
    expect(decidirAcesso(true, 'ADMIN', ['STARTUP', 'MENTOR'])).toBe('ir-para-inicio');
  });

  it('logado sem tipo conhecido não passa de uma tela restrita', () => {
    expect(decidirAcesso(true, null, ['MENTOR'])).toBe('ir-para-inicio');
  });
});
