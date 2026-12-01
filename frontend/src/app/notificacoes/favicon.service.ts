import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject } from '@angular/core';
import { PrioridadeAviso } from '../shared/notificacoes.utils';
import { NotificacaoService } from './notificacao.service';

const TAMANHO = 64;
const ARQUIVO_LOGO = 'logo-mini.svg';
// Amarelo da paleta (não urgente) e vermelho-coral (urgente): ambos se destacam sobre o roxo da logo
const COR_BOLINHA: Record<Exclude<PrioridadeAviso, 'nenhuma'>, string> = { normal: '#f4b731', urgente: '#e11d48' };
const MARINHO = '#1f1aa3';
const ROXO = '#a46ff5';

type EstadoLogo = 'parada' | 'carregando' | 'pronta' | 'falhou';

// Ícone da aba do navegador: a logo minimizada da Ponti e, com notificações não lidas, uma bolinha no canto
// (amarela = não urgente, vermelha = urgente; urgente vence). Sem não lidas, volta o ícone padrão do index.html.
// Reage ao signal do NotificacaoService; cada versão é desenhada uma vez (cache) e a logo é baixada uma vez só.
// Sem listeners permanentes: o único é o do carregamento da logo, descartado ao terminar.
@Injectable({ providedIn: 'root' })
export class FaviconService {
  private doc = inject(DOCUMENT);
  private notificacoes = inject(NotificacaoService);

  private original: { href: string; type: string } | null = null;
  private logo: HTMLImageElement | null = null;
  private estadoLogo: EstadoLogo = 'parada';
  private cache = new Map<Exclude<PrioridadeAviso, 'nenhuma'>, string>();
  private atual: PrioridadeAviso = 'nenhuma';

  constructor() {
    // O computed só muda de valor quando a prioridade muda: o effect não roda a cada consulta ao backend
    effect(() => this.aplicar(this.notificacoes.prioridade()));
  }

  private aplicar(prioridade: PrioridadeAviso) {
    this.atual = prioridade;
    const link = this.linkDoIcone();
    if (!link) return;
    this.original ??= { href: link.getAttribute('href') ?? ARQUIVO_LOGO, type: link.type || 'image/svg+xml' };

    if (prioridade === 'nenhuma') {
      this.trocar(this.original.href, this.original.type);
      return;
    }
    const pronto = this.cache.get(prioridade);
    if (pronto) {
      this.trocar(pronto, 'image/png');
      return;
    }
    this.comLogo(() => {
      // A prioridade pode ter mudado enquanto a logo carregava: vale a mais recente
      const alvo = this.atual;
      if (alvo === 'nenhuma') return;
      const imagem = this.cache.get(alvo) ?? this.desenhar(alvo);
      if (!imagem) {
        this.trocar(this.original!.href, this.original!.type);
        return;
      }
      this.cache.set(alvo, imagem);
      this.trocar(imagem, 'image/png');
    });
  }

  private comLogo(depois: () => void) {
    if (this.estadoLogo === 'pronta' || this.estadoLogo === 'falhou') return depois();
    if (this.estadoLogo === 'carregando') return; // o onload em andamento aplica a prioridade mais recente
    this.estadoLogo = 'carregando';
    const img = new Image();
    const terminar = (estado: EstadoLogo) => {
      img.onload = null;
      img.onerror = null;
      this.estadoLogo = estado;
      this.logo = estado === 'pronta' ? img : null;
      this.aplicar(this.atual);
    };
    img.onload = () => terminar('pronta');
    img.onerror = () => terminar('falhou');
    img.src = new URL(ARQUIVO_LOGO, this.doc.baseURI).href;
  }

  // Logo + bolinha com contorno duplo (marinho por fora, branco por dentro): lê bem em aba clara e escura
  private desenhar(prioridade: Exclude<PrioridadeAviso, 'nenhuma'>): string | null {
    try {
      const canvas = this.doc.createElement('canvas');
      canvas.width = TAMANHO;
      canvas.height = TAMANHO;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      if (!this.desenharLogo(ctx)) this.desenharMarcaReserva(ctx);

      const raio = 15;
      const cx = TAMANHO - (raio + 6);
      const cy = raio + 6;
      const circulo = (r: number, cor: string) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = cor;
        ctx.fill();
      };
      circulo(raio + 5, MARINHO);
      circulo(raio + 2.5, '#ffffff');
      circulo(raio, COR_BOLINHA[prioridade]);
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  // Logo centralizada, sem distorcer, ocupando o quadrado
  private desenharLogo(ctx: CanvasRenderingContext2D): boolean {
    const img = this.logo;
    if (!img) return false;
    try {
      const largura = img.naturalWidth || TAMANHO;
      const altura = img.naturalHeight || TAMANHO;
      const escala = Math.min(TAMANHO / largura, TAMANHO / altura);
      const w = largura * escala;
      const h = altura * escala;
      ctx.drawImage(img, (TAMANHO - w) / 2, (TAMANHO - h) / 2, w, h);
      return true;
    } catch {
      return false;
    }
  }

  // Se a logo não puder ser desenhada: quadrado arredondado roxo com a inicial, para a bolinha nunca flutuar sozinha
  private desenharMarcaReserva(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = ROXO;
    ctx.beginPath();
    ctx.roundRect(4, 4, TAMANHO - 8, TAMANHO - 8, 14);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 38px Poppins, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', TAMANHO / 2, TAMANHO / 2 + 2);
  }

  private linkDoIcone(): HTMLLinkElement | null {
    return this.doc.head.querySelector<HTMLLinkElement>('link[rel~="icon"]');
  }

  // Troca o <link> por um novo (alguns navegadores ignoram a mudança de href num link já existente)
  private trocar(href: string, type: string) {
    const antigo = this.linkDoIcone();
    if (antigo && antigo.getAttribute('href') === href) return;
    const novo = this.doc.createElement('link');
    novo.rel = 'icon';
    novo.type = type;
    novo.href = href;
    antigo?.remove();
    this.doc.head.appendChild(novo);
  }
}
