import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogAvatarComponent,
  GogTimelineComponent,
  GogTimelineEventDirective,
  GogTimelineMarkerDirective,
  type GogIconName,
  type GogSeverity,
  type GogSize,
  type GogTimelineTimePosition,
} from '@guildofgleks/ui';

import { DocAttrs } from '../../doc/doc-attrs';
import { DocCell, DocMatrix } from '../../doc/doc-matrix';
import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

interface OrderEvent {
  readonly title: string;
  readonly date?: string;
  readonly description?: string;
  readonly variant?: GogSeverity;
  readonly icon?: GogIconName;
}

/** The app's own field names, read through the accessors. */
interface AuditRecord {
  readonly author: string;
  readonly modifiedAt: string;
  readonly field: string;
  readonly was: string;
  readonly became: string;
}

@Component({
  selector: 'app-timeline-page',
  imports: [
    DocAttrs,
    DocCell,
    DocMatrix,
    DocPage,
    DocSection,
    GogAvatarComponent,
    GogTimelineComponent,
    GogTimelineEventDirective,
    GogTimelineMarkerDirective,
  ],
  templateUrl: './timeline-page.html',
  styleUrl: './timeline-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelinePage {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg'];
  protected readonly positions: readonly GogTimelineTimePosition[] = ['above', 'beside'];

  protected readonly order: readonly OrderEvent[] = [
    { title: 'Order placed', date: '2026-12-21T08:12:00Z', description: 'Three items, €148.00' },
    { title: 'Payment received', date: '2026-12-21T08:13:00Z', variant: 'success', icon: 'check' },
    {
      title: 'Label rejected by the carrier',
      date: '2026-12-22T13:40:00Z',
      description:
        'The address has no postcode. The customer was asked for it by email, and the parcel waits at the warehouse until there is an answer.',
      variant: 'danger',
      icon: 'close',
    },
    { title: 'Address corrected', date: '2026-12-22T16:05:00Z', variant: 'info', icon: 'info' },
    { title: 'Sent', date: '2026-12-23T07:30:00Z' },
  ];

  protected readonly variants: readonly OrderEvent[] = (
    [
      ['accent', 'calendar'],
      ['success', 'check'],
      ['danger', 'close'],
      ['warning', 'warning'],
      ['info', 'info'],
    ] as const
  ).flatMap(([variant, icon]) => [
    { title: `${variant}, a dot`, variant },
    { title: `${variant}, ${icon}`, variant, icon },
  ]);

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
  protected readonly auditTitle = (record: AuditRecord): string =>
    `${record.author} changed ${record.field.toLowerCase()}`;
  protected readonly auditChange = (record: AuditRecord): string =>
    `${record.was} → ${record.became}`;

  protected readonly loading = signal(true);
}
