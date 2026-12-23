import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogTimelineComponent } from '@guildofgleks/ui';

interface AuditRecord {
  readonly author: string;
  readonly modifiedAt: string;
  readonly field: string;
  readonly was: string;
  readonly became: string;
}

@Component({
  selector: 'app-example',
  imports: [GogTimelineComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelineAccessorsExample {
  protected readonly audit: readonly AuditRecord[] = [
    {
      author: 'Mila Horvat',
      modifiedAt: '2026-12-23T09:20:00Z',
      field: 'Status',
      was: 'On leave',
      became: 'Active',
    },
    {
      author: 'Jonas Weber',
      modifiedAt: '2026-12-22T23:30:00Z',
      field: 'Department',
      was: 'Sales',
      became: 'Finance',
    },
    {
      author: 'Mila Horvat',
      modifiedAt: '2026-12-22T10:05:00Z',
      field: 'Email',
      was: 'none',
      became: 'j.weber@gleks.example',
    },
  ];
  protected readonly title = (record: AuditRecord): string =>
    `${record.author} changed ${record.field.toLowerCase()}`;
  protected readonly change = (record: AuditRecord): string => `${record.was} → ${record.became}`;
}
