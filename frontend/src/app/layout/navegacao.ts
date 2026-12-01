import type { TipoUsuario } from '../auth/sessao.service';
import type { NomeIcone } from '../shared/icone/icone.component';

export interface ItemNavegacao {
  rotulo: string;
  // Rótulo curto para a barra inferior do celular (cabe sem cortar em telas de 360px)
  rotuloCurto: string;
  rota: string;
  icone: NomeIcone;
  // Telas "filhas" que também deixam este item em destaque (ex.: perfil do mentor -> Encontrar Mentores)
  relacionadas?: string[];
}

// Startup procura mentores e acompanha as sessões; mentor define a agenda, confirma pedidos e procura startups.
// Fonte única dos itens: a navbar do topo (telas médias e grandes) e a barra inferior (celular) usam esta lista.
export function itensDeNavegacao(tipo: TipoUsuario | null): ItemNavegacao[] {
  return tipo === 'MENTOR'
    ? [
        { rotulo: 'Início', rotuloCurto: 'Início', rota: '/inicio', icone: 'grafico' },
        { rotulo: 'Encontrar Startups', rotuloCurto: 'Buscar', rota: '/encontrar-startups', icone: 'busca', relacionadas: ['/startups'] },
        { rotulo: 'Acompanhamentos', rotuloCurto: 'Progresso', rota: '/acompanhamentos', icone: 'lista-checagem' },
        { rotulo: 'Mentorias', rotuloCurto: 'Mentorias', rota: '/mentorias', icone: 'agenda' },
        { rotulo: 'Minha agenda', rotuloCurto: 'Agenda', rota: '/agenda', icone: 'agenda-relogio' },
        { rotulo: 'Meu perfil', rotuloCurto: 'Perfil', rota: '/perfil', icone: 'usuario' },
      ]
    : [
        { rotulo: 'Início', rotuloCurto: 'Início', rota: '/inicio', icone: 'grafico' },
        { rotulo: 'Encontrar Mentores', rotuloCurto: 'Buscar', rota: '/encontrar-mentores', icone: 'busca', relacionadas: ['/mentores'] },
        { rotulo: 'Acompanhamentos', rotuloCurto: 'Progresso', rota: '/acompanhamentos', icone: 'lista-checagem' },
        { rotulo: 'Mentorias', rotuloCurto: 'Mentorias', rota: '/mentorias', icone: 'agenda' },
        { rotulo: 'Meu perfil', rotuloCurto: 'Perfil', rota: '/perfil', icone: 'usuario' },
      ];
}

// A tela aberta (sem parâmetros) corresponde a este item?
export function itemAtivo(item: ItemNavegacao, url: string): boolean {
  return [item.rota, ...(item.relacionadas ?? [])].some((rota) => url === rota || url.startsWith(rota + '/'));
}
