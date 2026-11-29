import { Component, computed, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FaixaFaturamento, RespostasMaturidade } from '../../models';
import { NIVEL_MAXIMO, OPCOES_FATURAMENTO, PERGUNTAS_MATURIDADE, PROVAS_MATURIDADE, calcularNivel } from '../maturidade';

const LINK_VALIDO = /^https?:\/\/\S+$/;

// Questionário de maturidade (uma pergunta por vez), usado no cadastro e no "Refazer questionário".
// Dos níveis 6 a 9, o "Sim" abre o campo da prova no próprio cartão:
// com a prova, segue para a próxima pergunta; sem ela, conta como "Não" e o questionário termina.
// Ao terminar, emite as respostas e as provas. Quem envia ao servidor (e recebe o nível) é a página.
@Component({
  selector: 'app-questionario-maturidade',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './questionario-maturidade.component.html',
})
export class QuestionarioMaturidadeComponent {
  concluido = output<RespostasMaturidade>();

  readonly perguntas = PERGUNTAS_MATURIDADE;
  // O topo mostra só "Nível X de 9" (o número da pergunta confundia, porque começa no nível 2)
  readonly nivelMaximo = NIVEL_MAXIMO;
  readonly opcoesFaturamento = OPCOES_FATURAMENTO;

  // Respostas dadas até agora, na ordem das perguntas
  respostas = signal<boolean[]>([]);
  // true quando a startup respondeu "Sim" e falta a prova desse nível
  pedindoProva = signal(false);
  erroProva = signal('');

  linkPrototipo = '';
  ondeTestou = '';
  usuariosAtivos: number | null = null;
  faixaFaturamento: FaixaFaturamento | '' = '';

  indice = computed(() => this.respostas().length);
  perguntaAtual = computed(() => this.perguntas[this.indice()]);
  provaAtual = computed(() => PROVAS_MATURIDADE[this.perguntaAtual().nivel] ?? null);
  progresso = computed(() => (this.indice() / this.perguntas.length) * 100);

  responder(sim: boolean) {
    if (sim && this.provaAtual()) {
      this.erroProva.set('');
      this.pedindoProva.set(true);
      return;
    }
    this.registrar(sim);
  }

  confirmarProva() {
    const erro = this.erroDaProva(this.perguntaAtual().nivel);
    if (erro) {
      this.erroProva.set(erro);
      return;
    }
    this.pedindoProva.set(false);
    this.registrar(true);
  }

  // "Ainda não tenho como mostrar": vale como "Não"
  semProva() {
    this.pedindoProva.set(false);
    this.registrar(false);
  }

  voltar() {
    if (this.pedindoProva()) {
      this.pedindoProva.set(false);
      this.erroProva.set('');
      return;
    }
    this.respostas.update((r) => r.slice(0, -1));
  }

  private registrar(sim: boolean) {
    const respostas = [...this.respostas(), sim];
    // Terminou se respondeu "Não" ou se respondeu a última pergunta
    if (!sim || respostas.length === this.perguntas.length) {
      this.concluido.emit(this.montar(respostas));
      return;
    }
    this.respostas.set(respostas);
  }

  // Manda só as provas dos níveis alcançados
  private montar(respostas: boolean[]): RespostasMaturidade {
    const nivel = calcularNivel(respostas);
    return {
      respostas,
      linkPrototipo: nivel >= 6 ? this.linkPrototipo.trim() : undefined,
      ondeTestou: nivel >= 7 ? this.ondeTestou.trim() : undefined,
      usuariosAtivos: nivel >= 8 ? this.usuariosAtivos ?? undefined : undefined,
      faixaFaturamento: nivel >= 9 && this.faixaFaturamento ? this.faixaFaturamento : undefined,
    };
  }

  private erroDaProva(nivel: number): string {
    switch (nivel) {
      case 6:
        return LINK_VALIDO.test(this.linkPrototipo.trim())
          ? ''
          : 'Cole um link que comece com http:// ou https://.';
      case 7:
        return this.ondeTestou.trim() ? '' : 'Conte em poucas palavras onde e com quem a solução foi testada.';
      case 8:
        return Number.isInteger(this.usuariosAtivos) && (this.usuariosAtivos ?? 0) >= 1
          ? ''
          : 'Informe quantos usuários usam a solução hoje (pelo menos 1).';
      case 9:
        return this.faixaFaturamento ? '' : 'Escolha a faixa de faturamento.';
      default:
        return '';
    }
  }
}
