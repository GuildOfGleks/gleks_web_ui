import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface BundleBar {
  readonly label: string;
  readonly detail: string;
  readonly value: string;
  readonly percent: number;
  readonly emphasis: boolean;
}

// Measured 2026-12-23, all three for Angular 21: @guildofgleks/ui@21.23.0, @angular/material@21.2.14 and primeng@21.1.10.
// JavaScript and stylesheet together, in a CLI build. `percent` is each bar's share of the largest one (PrimeNG). Keep the
// figures equal to those in `public/docs/compare-full.md`, which has the commands that produced them.
const BUNDLE_BARS: readonly BundleBar[] = [
  {
    label: 'Angular Material',
    detail: '96.8 KB of JavaScript, 1.2 KB of CSS',
    value: '98.0 KB',
    percent: 54,
    emphasis: false,
  },
  {
    label: 'Guild of Gleks UI',
    detail: '88.9 KB of JavaScript, 19.8 KB of CSS',
    value: '108.7 KB',
    percent: 59,
    emphasis: true,
  },
  {
    label: 'PrimeNG',
    detail: 'its CSS is in the JavaScript',
    value: '183.1 KB',
    percent: 100,
    emphasis: false,
  },
];

interface SpecRow {
  readonly label: string;
  readonly gleks: string;
  readonly material: string;
  readonly primeng: string;
}

const SPEC_ROWS: readonly SpecRow[] = [
  {
    label: 'Template of the page above',
    gleks: '8 lines',
    material: '25 lines',
    primeng: '18 lines',
  },
  { label: 'Components', gleks: '60', material: '~35', primeng: '90+' },
  { label: 'Packages it adds', gleks: 'none', material: '3', primeng: '8' },
  {
    label: 'Theming',
    gleks: 'CSS variables',
    material: 'Sass, or a ready CSS file',
    primeng: 'A preset in JavaScript',
  },
  {
    label: 'Table',
    gleks: 'Sorting, filters, pages, resizing, frozen columns, nested rows',
    material: 'Sorting and pages as separate directives, frozen columns',
    primeng: 'All of these, editing and export',
  },
  { label: 'Test harnesses', gleks: 'No', material: 'Yes', primeng: 'No' },
];

interface GuidanceCard {
  readonly library: string;
  readonly text: string;
}

const GUIDANCE: readonly GuidanceCard[] = [
  {
    library: 'Guild of Gleks UI',
    text: 'You want to write little, restyle with CSS variables, and have more ready than Material does: a scheduler, a Gantt, charts, a file upload, a table with filters.',
  },
  {
    library: 'Angular Material',
    text: "You want Google's design, the smallest bundle, test harnesses, and a library with ten years of production behind it.",
  },
  {
    library: 'PrimeNG',
    text: 'You need what the other two do not have: a text editor, an org chart, a table that is edited in place or exported.',
  },
];

@Component({
  selector: 'app-compare-page',
  imports: [RouterLink],
  templateUrl: './compare-page.html',
  styleUrl: './compare-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComparePage {
  protected readonly bundleBars = BUNDLE_BARS;
  protected readonly specRows = SPEC_ROWS;
  protected readonly guidance = GUIDANCE;
}
