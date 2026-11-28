import { Component, input, model } from '@angular/core';
import { RouterLink } from '@angular/router';

// Caixa "Li e aceito" dos cadastros (LGPD). Os links abrem em outra aba para não perder o formulário.
// Uso: <app-aceite-termos [(aceito)]="aceitouTermos" />
@Component({
  selector: 'app-aceite-termos',
  standalone: true,
  imports: [RouterLink],
  template: `
    <label class="flex cursor-pointer items-start gap-3 px-4 text-base text-gray-700">
      <input
        type="checkbox"
        [checked]="aceito()"
        (change)="aceito.set($any($event.target).checked)"
        [disabled]="desabilitado()"
        class="mt-1 size-5 shrink-0 accent-auth-lilas"
      />
      <span>
        Li e aceito os
        <a routerLink="/termos" target="_blank" rel="noopener" class="font-medium text-auth-marinho underline decoration-auth-lilas underline-offset-4">Termos de Uso</a>
        e a
        <a routerLink="/privacidade" target="_blank" rel="noopener" class="font-medium text-auth-marinho underline decoration-auth-lilas underline-offset-4">Política de Privacidade</a>
        da Ponti. *
      </span>
    </label>
  `,
})
export class AceiteTermosComponent {
  aceito = model(false);
  desabilitado = input(false);
}
