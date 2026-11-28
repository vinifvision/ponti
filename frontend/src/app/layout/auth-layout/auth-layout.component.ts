import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

// Layout das telas públicas (boas-vindas, login e cadastro):
// painel lilás com a marca à esquerda e o conteúdo da tela à direita.
@Component({
  selector: 'app-auth-layout',
  standalone: true,
  imports: [RouterLink, RouterOutlet],
  template: `
    <div class="flex min-h-screen bg-white font-sans text-gray-900">
      <aside
        class="sticky top-0 hidden h-screen w-1/2 shrink-0 flex-col items-center justify-center self-start rounded-r-[3rem] bg-auth-lilas text-auth-marinho lg:flex"
        aria-hidden="true"
      >
        <img src="logo.svg" alt="" class="w-3/5" />
        <p class="mt-3 whitespace-nowrap text-[2.3vw] font-light">Conectando a Inovação</p>
      </aside>

      <main class="relative flex min-w-0 flex-1 flex-col items-center px-6 pb-12 pt-[18vh] sm:px-12">
        <router-outlet />

        <!-- LGPD: links discretos para os termos em todas as telas públicas -->
        <footer class="mt-auto flex gap-6 pt-12 text-sm text-gray-400">
          <a routerLink="/termos" class="transition-colors hover:text-auth-marinho">Termos de Uso</a>
          <a routerLink="/privacidade" class="transition-colors hover:text-auth-marinho">Privacidade</a>
        </footer>
      </main>
    </div>
  `,
})
export class AuthLayoutComponent {}
