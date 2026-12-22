import { ChangeDetectionStrategy, Component, Injector, inject } from '@angular/core';
import { GogButtonComponent } from '@guildofgleks/ui';
import { DialogService } from '@guildofgleks/ui/dialog';
import { ProjectDialog, ProjectStore } from './project-dialog';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent],
  templateUrl: './example.html',
  providers: [ProjectStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogInjectorExample {
  private readonly dialogs = inject(DialogService);
  private readonly injector = inject(Injector);

  protected open(withInjector: boolean): void {
    this.dialogs.open({
      title: withInjector ? 'With the injector' : 'Without it',
      component: ProjectDialog,
      injector: withInjector ? this.injector : undefined,
    });
  }
}
