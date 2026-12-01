import { Component, DestroyRef, inject } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterOutlet } from '@angular/router';
import { NotificacaoService } from '../../notificacoes/notificacao.service';
import { ToastsComponent } from '../../shared/toast/toasts.component';
import { AceitePendenteComponent } from './aceite-pendente.component';
import { BottomNavComponent } from '../bottom-nav/bottom-nav.component';
import { TopbarComponent } from '../topbar/topbar.component';

const VIEWPORT_PADRAO = 'width=device-width, initial-scale=1';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [AceitePendenteComponent, BottomNavComponent, RouterOutlet, TopbarComponent, ToastsComponent],
  templateUrl: './shell.component.html',
})
export class ShellComponent {
  constructor() {
    const destroyRef = inject(DestroyRef);
    // Enquanto a área logada está aberta, a Ponti confere as notificações e o horário das mentorias
    inject(NotificacaoService).monitorar(destroyRef);

    // A barra inferior do celular usa a área segura (env(safe-area-inset-*)), que só existe com "viewport-fit=cover".
    // Ligamos só aqui, na área logada, e desfazemos ao sair: a landing e o login continuam exatamente como estavam.
    const meta = inject(Meta);
    meta.updateTag({ name: 'viewport', content: `${VIEWPORT_PADRAO}, viewport-fit=cover` });
    destroyRef.onDestroy(() => meta.updateTag({ name: 'viewport', content: VIEWPORT_PADRAO }));
  }
}
