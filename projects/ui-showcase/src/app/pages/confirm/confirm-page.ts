import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { GogButtonDirective, GogIconComponent } from '@guildofgleks/ui';
import { type ConfirmOptions, ConfirmService } from '@guildofgleks/ui/dialog';

import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

type Question = 'title' | 'danger' | 'action' | 'failing';

const wait = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 1500));

@Component({
  selector: 'app-confirm-page',
  imports: [GogButtonDirective, GogIconComponent, DocPage, DocSection],
  templateUrl: './confirm-page.html',
  styleUrl: './confirm-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmPage {
  private readonly confirm = inject(ConfirmService);
  protected readonly lastAnswer = signal('none yet');
  protected readonly files = signal(['budget.xlsx', 'contract.pdf', 'notes.md']);
  private failures = 0;

  private readonly questions: Record<Question, ConfirmOptions> = {
    title: { title: 'Archive this project?' },
    danger: {
      title: 'Delete this project?',
      description: 'Its reports go with it. This cannot be undone.',
      confirmText: 'Delete',
      icon: 'trash',
      severity: 'danger',
    },
    action: {
      title: 'Publish the report?',
      description: 'It waits for the request and closes by itself.',
      confirmText: 'Publish',
      icon: 'upload',
      action: wait,
    },
    failing: {
      title: 'Publish the report?',
      description: 'The first try fails, and the question stays for another.',
      confirmText: 'Publish',
      action: async () => {
        await wait();
        if (this.failures++ % 2 === 0) throw new Error('Demo: the request failed');
      },
    },
  };

  protected async ask(kind: Question, anchor?: Event): Promise<void> {
    const answer = await this.confirm.ask({ ...this.questions[kind], anchor });
    this.lastAnswer.set(`${kind} → ${answer}`);
  }

  protected async remove(file: string, anchor: Event): Promise<void> {
    const sure = await this.confirm.ask({
      title: 'Delete the file?',
      confirmText: 'Delete',
      severity: 'danger',
      anchor,
    });
    this.lastAnswer.set(`delete ${file} → ${sure}`);
    if (sure) this.files.update((files) => files.filter((other) => other !== file));
  }
}
