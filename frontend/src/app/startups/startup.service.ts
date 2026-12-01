import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { CrudService } from '../crud.service';
import { Certificacao, ContatoParcial, ContatoPrivado, RespostasMaturidade, ResultadoMaturidade, Startup } from '../models';

@Injectable({ providedIn: 'root' })
export class StartupService extends CrudService<Startup> {
  constructor(http: HttpClient) {
    super(http, 'startups');
  }

  // GET /startups/recomendadas -> startups da mais à menos compatível com o mentor logado.
  recomendadas(): Observable<Startup[]> {
    return this.http
      .get<{ startup: Startup; compatibilidade: number; motivos: string[] }[]>(`${this.url}/recomendadas`)
      .pipe(map((lista) => lista.map((r) => ({ ...r.startup, compatibilidade: r.compatibilidade, motivos: r.motivos }))));
  }

  // GET /startups/{id}/certificacoes -> conquistas e programas da startup
  certificacoes(startupId: number): Observable<Certificacao[]> {
    return this.http.get<Certificacao[]>(`${this.url}/${startupId}/certificacoes`);
  }

  // GET /startups/{id}/contato -> WhatsApp e autorização (só o próprio dono pode ver)
  contato(id: number): Observable<ContatoPrivado> {
    return this.http.get<ContatoPrivado>(`${this.url}/${id}/contato`);
  }

  // PATCH: muda só os campos enviados (tela "Meu perfil"). O WhatsApp vai junto, mas nunca volta na resposta.
  // removerOrcamento: true apaga a faixa de orçamento (o backend não diferencia "ausente" de null)
  atualizarParcial(id: number, campos: Partial<Startup> & ContatoParcial & { removerOrcamento?: boolean }): Observable<Startup> {
    return this.http.patch<Startup>(`${this.url}/${id}`, campos);
  }

  // PUT /startups/{id}/maturidade: envia as respostas e as provas; o servidor calcula e grava o nível
  responderMaturidade(id: number, respostas: RespostasMaturidade): Observable<ResultadoMaturidade> {
    return this.http.put<ResultadoMaturidade>(`${this.url}/${id}/maturidade`, respostas);
  }

  // POST /{tipo}/{id}/foto -> envia a foto como arquivo (PNG, JPG ou WEBP, até 2 MB). Devolve o novo fotoUrl.
  enviarFoto(id: number, arquivo: File): Observable<{ fotoUrl: string }> {
    const dados = new FormData();
    dados.append('arquivo', arquivo);
    return this.http.post<{ fotoUrl: string }>(`${this.url}/${id}/foto`, dados);
  }
}
