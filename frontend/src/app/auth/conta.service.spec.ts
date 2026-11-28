import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../api.config';
import { ContaService } from './conta.service';

describe('ContaService', () => {
  let service: ContaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ContaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('baixa os dados da conta logada como arquivo, sem id na URL', () => {
    let recebido: Blob | undefined;
    service.baixarMeusDados().subscribe((b) => (recebido = b));

    const pedido = http.expectOne(`${API_URL}/conta/meus-dados`);
    expect(pedido.request.method).toBe('GET');
    expect(pedido.request.responseType).toBe('blob');

    pedido.flush(new Blob(['{"conta":{}}'], { type: 'application/json' }));
    expect(recebido).toBeInstanceOf(Blob);
  });
});
