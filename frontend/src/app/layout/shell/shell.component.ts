import { Component, DestroyRef, ElementRef, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta } from '@angular/platform-browser';
import { NavigationEnd, NavigationStart, Router, RouterOutlet } from '@angular/router';
import { NotificacaoService } from '../../notificacoes/notificacao.service';
import { ToastsComponent } from '../../shared/toast/toasts.component';
import { AceitePendenteComponent } from './aceite-pendente.component';
import { BarraInferiorService } from '../bottom-nav/barra-inferior.service';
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
  private rolagem = viewChild<ElementRef<HTMLElement>>('rolagem');
  protected barra = inject(BarraInferiorService);

  aoRolar(el: HTMLElement) {
    this.barra.aoRolar(el);
  }

  constructor() {
    // Cada tela aberta começa no topo (como num app); voltar pelo histórico não mexe
    let avancou = true;
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((e) => {
        if (e instanceof NavigationStart) avancou = e.navigationTrigger !== 'popstate';
        else if (e instanceof NavigationEnd && avancou) this.rolagem()?.nativeElement.scrollTo({ top: 0 });
      });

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
