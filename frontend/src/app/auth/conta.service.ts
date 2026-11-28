import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api.config';

// Dados da própria conta (LGPD). O backend descobre quem é pelo token: não vai id na URL.
@Injectable({ providedIn: 'root' })
export class ContaService {
  private http = inject(HttpClient);

  // "Baixar meus dados": vem como arquivo (Blob), não como objeto, para salvar do jeito que o backend mandou
  baixarMeusDados(): Observable<Blob> {
    return this.http.get(`${API_URL}/conta/meus-dados`, { responseType: 'blob' });
  }
}
