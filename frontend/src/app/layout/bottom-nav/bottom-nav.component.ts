import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { SessaoService } from '../../auth/sessao.service';
import { IconeComponent } from '../../shared/icone/icone.component';
import { itemAtivo, itensDeNavegacao, ItemNavegacao } from '../navegacao';

// Barra de navegação inferior do celular (abaixo de "md"): flutuante, arredondada e fixa embaixo,
// com as mesmas telas da navbar do topo. Respeita a área segura (barra de gestos do iPhone/Android).
// z-20: o fundo escurecido da busca e do menu da conta (z-30) fica por cima dela.
@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [RouterLink, IconeComponent],
  host: { class: 'md:hidden' },
  template: `
    <nav
      aria-label="Menu principal"
      class="fixed inset-x-3 z-20 mx-auto max-w-md rounded-3xl border border-ponti-lilas/40 bg-white/95 px-1.5 py-1.5 shadow-[0_10px_30px_-8px_rgba(31,26,163,0.35)] backdrop-blur"
      style="bottom: calc(0.75rem + env(safe-area-inset-bottom, 0px))"
    >
      <ul class="grid auto-cols-fr grid-flow-col">
        @for (item of itens(); track item.rota) {
          <li class="min-w-0">
            <a
              [routerLink]="item.rota"
              [attr.aria-current]="ativo(item) ? 'page' : null"
              [attr.aria-label]="item.rotulo"
              class="group flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ponti-roxo"
              [class]="ativo(item) ? 'text-ponti-roxo' : 'text-ponti-marinho'"
            >
              <span
                class="flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200"
                [class]="ativo(item) ? 'bg-ponti-lilas/30' : 'group-active:bg-ponti-lilas/20'"
              >
                <app-icone [nome]="item.icone" [tamanho]="22" />
              </span>
              <span class="w-full truncate text-center text-[10px] leading-tight" [class]="ativo(item) ? 'font-semibold' : 'font-medium'">
                {{ item.rotuloCurto }}
              </span>
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
})
export class BottomNavComponent {
  private router = inject(Router);
  private sessao = inject(SessaoService);

  private urlAtual = signal(this.caminhoDe(this.router.url));
  readonly itens = computed(() => itensDeNavegacao(this.sessao.tipo()));

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => this.urlAtual.set(this.caminhoDe((e as NavigationEnd).urlAfterRedirects)));
  }

  ativo(item: ItemNavegacao): boolean {
    return itemAtivo(item, this.urlAtual());
  }

  private caminhoDe(url: string): string {
    return url.split(/[?#]/)[0];
  }
}
