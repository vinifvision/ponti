import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../api.config';

// Resposta de GET /conta/painel (formato no openapi.yaml, schema PainelPerfil)
export interface PainelPerfil {
  perfil: 'STARTUP' | 'MENTOR';
  nome: string;
  interessesEnviados: number;
  interessesRecebidos: number;
  esperandoSuaResposta: number;
  esperandoOutroLado: number;
  matches: number;
  conexoes: number;
  mentoriasRealizadas: number;
  proximaMentoria: { agendamentoId: number; inicio: string; comQuem: string } | null;
  acompanhamentosAtivos: number;
  notaMedia: number | null;
  avaliacoes: number;
  mentoriasPorMes: { mes: string; quantidade: number }[];
}

@Injectable({ providedIn: 'root' })
export class InicioService {
  private http = inject(HttpClient);

  // GET /conta/painel -> números de quem está logado (a API usa o token, não recebe id)
  painel(): Observable<PainelPerfil> {
    return this.http.get<PainelPerfil>(`${API_URL}/conta/painel`);
  }
}
