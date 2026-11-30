import { Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Mentor } from '../../models';
import { IconeComponent } from '../../shared/icone/icone.component';
import { CompatibilidadeComponent } from '../../shared/compatibilidade/compatibilidade.component';
import { TemasChipsComponent } from '../../shared/temas-chips/temas-chips.component';
import { EstrelasComponent } from '../../shared/estrelas/estrelas.component';
import { formatarDuracao, formatarValorSessao } from '../../shared/mentoria.utils';
import { textoLocal } from '../../shared/ufs';
import { iniciais } from '../../shared/texto.utils';

@Component({
  selector: 'app-mentor-card',
  standalone: true,
  imports: [IconeComponent, RouterLink, EstrelasComponent, TemasChipsComponent, CompatibilidadeComponent],
  templateUrl: './mentor-card.component.html',
})
export class MentorCardComponent {
  mentor = input.required<Mentor>();
  selecionado = input(false);

  selecionar = output<Mentor>();

  iniciais = computed(() => iniciais(this.mentor().nome));
  valor = computed(() => formatarValorSessao(this.mentor().valorSessao));
  duracao = computed(() => formatarDuracao(this.mentor().duracaoSessaoMinutos));
  local = computed(() => textoLocal(this.mentor().cidade, this.mentor().estado));
  // Fica true se o link da foto não abrir: aí aparecem as iniciais no lugar da imagem quebrada
  fotoQuebrou = signal(false);
}