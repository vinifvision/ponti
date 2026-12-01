import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, concat, map, of, tap, toArray } from 'rxjs';
import { mensagemDeErro } from '../../auth/mensagem-erro';
import { CertificacaoService, DonoCertificacao } from '../../certificacoes/certificacao.service';
import { Certificacao } from '../../models';
import { formatarPeriodo } from '../mentoria.utils';

const ANO_MAXIMO = new Date().getFullYear() + 10;
const LIMITE = 20;

// Lista, adiciona e remove as certificações do perfil (usado no "Editar perfil" da startup e do mentor).
// Adicionar e remover ficam pendentes na tela: só vão para a API quando o "Editar perfil" chama
// salvarPendencias() no botão "Salvar alterações". Cancelar ou sair sem salvar descarta tudo.
@Component({
  selector: 'app-editor-certificacoes',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './editor-certificacoes.component.html',
})
export class EditorCertificacoesComponent implements OnInit {
  dono = input.required<DonoCertificacao>();
  donoId = input.required<number>();
  titulo = input('Premiações e certificações');
  ajuda = input('Programas de aceleração, prêmios, cursos e certificados importantes (opcional).');

  private servico = inject(CertificacaoService);

  readonly formatarPeriodo = formatarPeriodo;
  // Certificações já salvas no servidor
  lista = signal<Certificacao[]>([]);
  // Adicionadas nesta edição, ainda não enviadas (a chave serve só para a tela)
  novas = signal<{ chave: number; c: Certificacao }[]>([]);
  // Ids das salvas que a pessoa marcou para remover
  removidas = signal<number[]>([]);
  temPendencias = computed(() => this.novas().length > 0 || this.removidas().length > 0);
  carregando = signal(true);
  erro = signal('');
  nova: Certificacao = this.vazia();
  private proximaChave = 1;

  ngOnInit() {
    this.servico.listar(this.dono(), this.donoId()).subscribe({
      next: (lista) => {
        this.lista.set(lista);
        this.carregando.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.erro.set(mensagemDeErro(e, 'Não foi possível carregar as certificações.'));
        this.carregando.set(false);
      },
    });
  }

  adicionar() {
    const c = this.nova;
    const titulo = (c.titulo ?? '').trim();
    if (!titulo) {
      this.erro.set('Informe o título (ex.: 1º Lugar Demoday).');
      return;
    }
    if (!this.anoValido(c.anoInicio) || !this.anoValido(c.anoFim)) {
      this.erro.set(`Use anos entre 1950 e ${ANO_MAXIMO}.`);
      return;
    }
    if (c.anoInicio && c.anoFim && c.anoFim < c.anoInicio) {
      this.erro.set('O ano de término não pode ser antes do ano de início.');
      return;
    }
    if (this.lista().length - this.removidas().length + this.novas().length >= LIMITE) {
      this.erro.set(`Você pode adicionar até ${LIMITE} itens.`);
      return;
    }

    this.erro.set('');
    const item: Certificacao = {
      titulo,
      instituicao: this.opcional(c.instituicao),
      anoInicio: c.anoInicio || null,
      anoFim: c.anoFim || null,
      descricao: this.opcional(c.descricao),
    };
    // Mais recentes primeiro, como a API lista
    this.novas.update((atual) => [{ chave: this.proximaChave++, c: item }, ...atual]);
    this.nova = this.vazia();
  }

  // Tira da lista um item que ainda não foi salvo
  desfazerNova(chave: number) {
    this.novas.update((atual) => atual.filter((n) => n.chave !== chave));
  }

  // Marca (ou desmarca) uma certificação salva para ser removida no "Salvar alterações"
  alternarRemocao(c: Certificacao) {
    if (c.id == null) return;
    const id = c.id;
    this.erro.set('');
    this.removidas.update((atual) => (atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]));
  }

  marcadaParaRemover(c: Certificacao): boolean {
    return c.id != null && this.removidas().includes(c.id);
  }

  // Período e instituição na mesma linha, separados por vírgula
  detalhes(c: Certificacao): string {
    return [formatarPeriodo(c.anoInicio, c.anoFim), c.instituicao].filter(Boolean).join(', ');
  }

  // Chamado pelo "Salvar alterações" do Editar perfil. Envia um pedido de cada vez e tira cada item
  // das pendências assim que dá certo: se algo falhar no meio, só o que faltou continua pendente.
  salvarPendencias(): Observable<void> {
    if (!this.temPendencias()) return of(undefined);
    const dono = this.dono();
    const donoId = this.donoId();
    const passos: Observable<unknown>[] = [
      ...this.removidas().map((id) =>
        this.servico.remover(dono, donoId, id).pipe(
          tap(() => {
            this.removidas.update((atual) => atual.filter((x) => x !== id));
            this.lista.update((atual) => atual.filter((c) => c.id !== id));
          }),
        ),
      ),
      // As mais antigas primeiro, para a lista ficar na mesma ordem depois de salvar
      ...[...this.novas()].reverse().map((n) =>
        this.servico.criar(dono, donoId, n.c).pipe(
          tap((salva) => {
            this.novas.update((atual) => atual.filter((x) => x.chave !== n.chave));
            this.lista.update((atual) => [salva, ...atual]);
          }),
        ),
      ),
    ];
    return concat(...passos).pipe(
      toArray(),
      map(() => undefined),
    );
  }

  private anoValido(ano: number | null | undefined): boolean {
    return ano == null || (Number.isInteger(ano) && ano >= 1950 && ano <= ANO_MAXIMO);
  }

  private opcional(texto: string | null | undefined): string | null {
    const limpo = (texto ?? '').trim();
    return limpo ? limpo : null;
  }

  private vazia(): Certificacao {
    return { titulo: '', instituicao: '', anoInicio: null, anoFim: null, descricao: '' };
  }
}
