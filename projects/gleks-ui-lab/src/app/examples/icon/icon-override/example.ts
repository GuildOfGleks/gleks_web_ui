import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { GogIconComponent, provideGogIcons } from '@guildofgleks/ui';

/** A second registration below the component's: its copy shares a name with a built-in. */
@Directive({
  selector: '[appNestedIcons]',
  providers: [
    provideGogIcons({
      copy: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16V6a2 2 0 0 1 2-2h10"/><rect width="14" height="14" x="6" y="6" rx="2"/></svg>',
    }),
  ],
})
export class NestedIconsDirective {}

@Component({
  selector: 'app-example',
  imports: [GogIconComponent, NestedIconsDirective],
  providers: [
    provideGogIcons({
      cart: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>',
    }),
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconOverrideExample {}
