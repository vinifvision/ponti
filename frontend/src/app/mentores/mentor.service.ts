import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { CrudService } from '../crud.service';
import { AvaliacaoPublica, Certificacao, ContatoParcial, ContatoPrivado, Mentor } from '../models';

@Injectable({ providedIn: 'root' })
export class MentorService extends CrudService<Mentor> {
  constructor(http: HttpClient) {
    super(http, 'mentores');
  }

  // GET /mentores/recomendados -> mentores do mais ao menos compatível com a startup logada.
  // O backend devolve { mentor, compatibilidade, motivos }; aqui vira um Mentor com esses dois campos a mais.
  recomendados(): Observable<Mentor[]> {
    return this.http
      .get<{ mentor: Mentor; compatibilidade: number; motivos: string[]; cabeNoOrcamento?: boolean | null }[]>(`${this.url}/recomendados`)
      .pipe(
        map((lista) =>
          lista.map((r) => ({
            ...r.mentor,
            compatibilidade: r.compatibilidade,
            motivos: r.motivos,
            cabeNoOrcamento: r.cabeNoOrcamento ?? null,
          })),
        ),
      );
  }

  // GET /mentores/{id}/certificacoes -> seção "Experiência" do perfil
  certificacoes(mentorId: number): Observable<Certificacao[]> {
    return this.http.get<Certificacao[]>(`${this.url}/${mentorId}/certificacoes`);
  }

  // GET /mentores/{id}/avaliacoes -> o que as startups disseram, mais recentes primeiro
  avaliacoes(mentorId: number): Observable<AvaliacaoPublica[]> {
    return this.http.get<AvaliacaoPublica[]>(`${this.url}/${mentorId}/avaliacoes`);
  }

  // GET /mentores/{id}/contato -> WhatsApp e autorização (só o próprio dono pode ver)
  contato(id: number): Observable<ContatoPrivado> {
    return this.http.get<ContatoPrivado>(`${this.url}/${id}/contato`);
  }

  // PATCH: muda só os campos enviados (tela "Meu perfil"). O WhatsApp vai junto, mas nunca volta na resposta.
  atualizarParcial(id: number, campos: Partial<Mentor> & ContatoParcial): Observable<Mentor> {
    return this.http.patch<Mentor>(`${this.url}/${id}`, campos);
  }

  // POST /{tipo}/{id}/foto -> envia a foto como arquivo (PNG, JPG ou WEBP, até 2 MB). Devolve o novo fotoUrl.
  enviarFoto(id: number, arquivo: File): Observable<{ fotoUrl: string }> {
    const dados = new FormData();
    dados.append('arquivo', arquivo);
    return this.http.post<{ fotoUrl: string }>(`${this.url}/${id}/foto`, dados);
  }
}
