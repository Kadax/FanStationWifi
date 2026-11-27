import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppLayout } from './app-layout.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, AppLayout],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = 'FanStationWifi';
}