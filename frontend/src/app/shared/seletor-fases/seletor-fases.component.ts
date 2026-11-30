import { Component, input, model } from '@angular/core';

// Fases de startup (mesmos códigos do enum FaseStartup do backend). Cada uma junta níveis do
// questionário de maturidade: Ideação 1 a 3, Validação 4 a 6, Operação 7 a 9.
export const FASES_STARTUP = [
  { codigo: 'IDEACAO', nome: 'Ideação', descricao: 'Ideia e primeiros testes' },
  { codigo: 'VALIDACAO', nome: 'Validação', descricao: 'Protótipo e validação com usuários' },
  { codigo: 'OPERACAO', nome: 'Operação', descricao: 'Produto rodando e clientes' },
] as const;

// Escolha das fases de startup que o mentor gosta de acompanhar, no mesmo estilo de chips dos temas.
// Entra no match: startups na fase escolhida ganham pontos de compatibilidade.
// Uso: <app-seletor-fases [(selecionados)]="fases" />
@Component({
  selector: 'app-seletor-fases',
  standalone: true,
  template: `
    <fieldset class="w-full">
      <legend class="text-base font-semibold text-gray-800">{{ rotulo() }}</legend>
      <p class="mt-1 text-sm text-gray-600">Opcional. Ajuda a recomendar startups na fase certa para você.</p>
      <div class="mt-3 flex flex-wrap gap-2">
        @for (f of fases; track f.codigo) {
          <button
            type="button"
            [attr.aria-pressed]="marcado(f.codigo)"
            (click)="alternar(f.codigo)"
            class="flex cursor-pointer flex-col items-start rounded-2xl border px-4 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-marinho"
            [class]="marcado(f.codigo) ? 'border-ponti-roxo bg-ponti-roxo text-white' : 'border-gray-300 bg-white text-gray-800 hover:border-ponti-roxo'"
          >
            <span class="text-sm font-medium">{{ f.nome }}</span>
            <span class="text-xs" [class]="marcado(f.codigo) ? 'text-white/80' : 'text-gray-500'">{{ f.descricao }}</span>
          </button>
        }
      </div>
    </fieldset>
  `,
})
export class SeletorFasesComponent {
  readonly fases = FASES_STARTUP;

  rotulo = input('Em que fases de startup você gosta de atuar?');
  selecionados = model<string[]>([]);

  marcado(codigo: string): boolean {
    return this.selecionados().includes(codigo);
  }

  alternar(codigo: string) {
    this.selecionados.update((lista) =>
      lista.includes(codigo) ? lista.filter((c) => c !== codigo) : [...lista, codigo],
    );
  }
}
