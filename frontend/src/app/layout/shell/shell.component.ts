import { Component, DestroyRef, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NotificacaoService } from '../../notificacoes/notificacao.service';
import { ToastsComponent } from '../../shared/toast/toasts.component';
import { AceitePendenteComponent } from './aceite-pendente.component';
import { TopbarComponent } from '../topbar/topbar.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [AceitePendenteComponent, RouterOutlet, TopbarComponent, ToastsComponent],
  templateUrl: './shell.component.html',
})
export class ShellComponent {
  constructor() {
    // Enquanto a área logada está aberta, a Ponti confere as notificações e o horário das mentorias
    inject(NotificacaoService).monitorar(inject(DestroyRef));
  }
}
