import { ChangeDetectionStrategy, Component, Injectable, inject } from '@angular/core';

/** Provided by the page that opens the dialog, as a lazy route would. */
@Injectable()
export class ProjectStore {
  readonly name = 'Atlas';
}

@Component({
  selector: 'app-project-dialog',
  templateUrl: './project-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectDialog {
  protected readonly store = inject(ProjectStore, { optional: true });
}
