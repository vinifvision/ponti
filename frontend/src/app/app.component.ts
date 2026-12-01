import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FaviconService } from './notificacoes/favicon.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class AppComponent {
  constructor() {
    // Liga o ícone da aba (logo da Ponti + bolinha de notificações) em todas as telas
    inject(FaviconService);
  }
}
