import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { CrudService } from '../crud.service';
import { Certificacao, ContatoParcial, ContatoPrivado, Startup } from '../models';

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

  // Troca só o nível de maturidade (1 a 9)
  atualizarMaturidade(id: number, nivel: number): Observable<Startup> {
    return this.atualizarParcial(id, { estagioMaturidade: nivel });
  }
}
