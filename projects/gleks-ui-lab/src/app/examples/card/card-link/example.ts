import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  GogButtonComponent,
  GogCardComponent,
  GogCardFooterDirective,
  GogCardHeaderDirective,
  GogCardLinkDirective,
  GogTagComponent,
} from '@guildofgleks/ui';

interface Person {
  readonly id: string;
  readonly name: string;
  readonly role: string;
}

@Component({
  selector: 'app-example',
  imports: [
    GogButtonComponent,
    GogCardComponent,
    GogCardFooterDirective,
    GogCardHeaderDirective,
    GogCardLinkDirective,
    RouterLink,
    GogTagComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardLinkExample {
  protected readonly people: readonly Person[] = [
    { id: 'ada', name: 'Ada Lovelace', role: 'Mathematician' },
    { id: 'alan', name: 'Alan Turing', role: 'Logician' },
  ];

  /** Proof the footer button is not swallowed by the card's stretched link. */
  protected readonly footerClicks = signal(0);

  protected shortlist(): void {
    this.footerClicks.update((n) => n + 1);
  }
}
