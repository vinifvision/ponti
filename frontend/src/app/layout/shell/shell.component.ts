import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AceitePendenteComponent } from './aceite-pendente.component';
import { TopbarComponent } from '../topbar/topbar.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [AceitePendenteComponent, RouterOutlet, TopbarComponent],
  templateUrl: './shell.component.html',
})
export class ShellComponent {}
