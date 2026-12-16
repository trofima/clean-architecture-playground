import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { OrderListPage } from './order-list/order-list-page';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  imports: [OrderListPage, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app.css',
})
export class App {
  protected readonly isCovered = signal(false);
}
