import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, switchMap, tap } from 'rxjs';
import { API_URL } from '../api.config';
import { Certificacao, OrcamentoSessao } from '../models';
import { VERSAO_TERMOS } from '../pages/termos/termos';
import { DadosSessao, SessaoService } from './sessao.service';

// Campos do cadastro (iguais aos do backend). O nível de maturidade não entra aqui:
// a startup responde o questionário depois de criar a conta.
export interface CadastroStartup {
  nome: string;
  areaAtuacao: string;
  sobre: string;
  email: string;
  senha: string;
  // Opcional para a startup
  whatsapp?: string;
  // Mostrar o WhatsApp ao mentor quando a mentoria for confirmada
  compartilharWhatsapp?: boolean;
  // Temas em que a startup precisa de ajuda (1 a 3)
  necessidades?: string[];
  // Quanto pretende investir por sessão (opcional)
  orcamentoSessao?: OrcamentoSessao;
  // Perfil público (opcionais)
  cidade?: string;
  estado?: string;
  site?: string;
  videoPitchUrl?: string;
  // LGPD: aceite obrigatório dos termos, com a versão que a pessoa leu
  aceitouTermos: boolean;
  versaoTermos: string;
}

export interface CadastroMentor {
  // Etapa 1: conta
  nome: string;
  email: string;
  senha: string;
  // Obrigatório para o mentor
  whatsapp: string;
  // Mostrar o WhatsApp à startup quando a mentoria for confirmada
  compartilharWhatsapp?: boolean;
  // Etapa 2: perfil profissional
  areaAtuacao: string;
  ecossistemas?: string;
  // Temas em que o mentor ajuda (1 a 5)
  temas?: string[];
  // Fases de startup que o mentor acompanha (opcional)
  fases?: string[];
  anosExperiencia: number;
  sobre: string;
  fotoUrl?: string;
  videoUrl?: string;
  linkedinUrl?: string;
  // Localização e cargo atual (opcionais)
  cidade?: string;
  estado?: string;
  cargoAtual?: string;
  certificacoes?: Certificacao[];
  // Etapa 3: como é a mentoria (0 = gratuita)
  valorSessao: number;
  duracaoSessaoMinutos: number;
  // LGPD: aceite obrigatório dos termos, com a versão que a pessoa leu
  aceitouTermos: boolean;
  versaoTermos: string;
}

// Fala com /auth/* do backend e, se deu certo, guarda a sessão.
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private sessao = inject(SessaoService);

  login(email: string, senha: string): Observable<DadosSessao> {
    return this.http
      .post<DadosSessao>(`${API_URL}/auth/login`, { email, senha })
      .pipe(tap((dados) => this.sessao.entrar(dados)));
  }

  // O cadastro não devolve token, então logo em seguida faz o login com o mesmo e-mail e senha.
  cadastrarStartup(dados: CadastroStartup): Observable<DadosSessao> {
    return this.http
      .post(`${API_URL}/auth/cadastro/startup`, dados)
      .pipe(switchMap(() => this.login(dados.email, dados.senha)));
  }

  cadastrarMentor(dados: CadastroMentor): Observable<DadosSessao> {
    return this.http
      .post(`${API_URL}/auth/cadastro/mentor`, dados)
      .pipe(switchMap(() => this.login(dados.email, dados.senha)));
  }

  // Aceite pendente (conta antiga ou termos que mudaram): grava no backend e tira a pendência da sessão
  aceitarTermosPendentes(): Observable<void> {
    return this.http
      .post<void>(`${API_URL}/conta/aceite-termos`, { versaoTermos: VERSAO_TERMOS })
      .pipe(tap(() => this.sessao.marcarTermosAceitos()));
  }
}
