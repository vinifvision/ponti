import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthCabecalhoComponent } from '../../layout/auth-layout/auth-cabecalho.component';

// Recuperação de senha por atendimento: a pessoa fala com a equipe pelo e-mail da Ponti.
// Melhoria futura: envio automático de link por e-mail (precisa de um serviço via API HTTP,
// porque o plano gratuito do Render bloqueia SMTP).
@Component({
  selector: 'app-recuperar-senha',
  standalone: true,
  imports: [RouterLink, AuthCabecalhoComponent],
  templateUrl: './recuperar-senha.component.html',
  styles: `
    @keyframes surgir {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: none; }
    }
    .surgir { animation: surgir 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
    @media (prefers-reduced-motion: reduce) { .surgir { animation: none; } }
  `,
})
export class RecuperarSenhaComponent {
  readonly emailPonti = 'ponti.mentorias@gmail.com';

  // Link que abre o app de e-mail da pessoa com assunto e mensagem já preenchidos.
  readonly linkEmail =
    `mailto:${this.emailPonti}` +
    `?subject=${encodeURIComponent('Recuperar senha')}` +
    `&body=${encodeURIComponent('Olá! Quero recuperar a senha da minha conta na Ponti.')}`;

  // Alternativa ao mailto: nem todo computador tem um app de e-mail configurado.
  copiado = signal(false);
  private timer?: ReturnType<typeof setTimeout>;

  copiarEmail() {
    navigator.clipboard?.writeText(this.emailPonti).then(() => {
      this.copiado.set(true);
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.copiado.set(false), 2000);
    });
  }
}
