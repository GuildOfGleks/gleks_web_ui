import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  LOCALE_ID,
  NgZone,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  isDevMode,
  output,
  signal,
  viewChild,
} from '@angular/core';

import {
  GOG_CONFIG,
  type GogOptionAccessor,
  gogWarnIfUnnamed,
  readOption,
} from '@guildofgleks/ui/shared';
import { GogSkeletonComponent } from '@guildofgleks/ui/skeleton';

import { type ChartBand, GogChartBarsComponent } from './chart-bars.component';
import { type ChartLine, GogChartLinesComponent } from './chart-lines.component';
import { type ChartPlace, areaPath, linePath } from './chart-path';
import { barsOf, chartScale, extentsOf, placeOf, spansOf } from './chart-scale';
import { cornerOf, nameAt, ringOf, shapeOf, sidesOf } from './chart-radar';
import {
  type ChartRadarDot,
  type ChartRadarSeries,
  GogChartRadarComponent,
} from './chart-radar.component';
import { RADIUS, middleOf, sliceColor, slicePath, slicesOf, turnAt, wedgesOf } from './chart-round';
import { GogChartSeriesComponent } from './chart-series.component';
import { type ChartSlicePath, GogChartSlicesComponent } from './chart-slices.component';
import {
  type ChartInk,
  type GogChartColor,
  type GogChartPoint,
  type GogChartSeriesType,
  type GogChartType,
  PALETTE_SIZE,
  inkOf,
} from './chart-types';

interface ChartRow<T> {
  readonly item: T;
  readonly category: string;
  /** One for each series. */
  readonly values: readonly (number | null)[];
}

/** From here the values on the scale are written short: 20K. */
const LONG_VALUE = 10_000;
/** Until there is a width to go by, and on a server. */
const ASSUMED_WIDTH = 640;
/** The room a category asks for, in characters: a short name or a date whole, and a longer one on two lines. */
const MIN_CHARACTERS = 4;
const MAX_CHARACTERS = 10;
/** How far from a line, in px, a press is still on it. */
const REACH = 24;

const percent = (fraction: number): string => `${+(fraction * 100).toFixed(3)}%`;

/**
 * Bars, lines and areas from your own objects: `data` is an array of them, `category` says what a row is, and each `gog-chart-series`
 * names one of its values. `docs/chart.md` has the argument.
 *
 * **It never sums, sorts or groups**: the rows are drawn in the order given. **There is one scale**, and it
 * holds zero wherever there are bars or areas, because their length is what is read.
 *
 * What the eye gets from the picture a screen reader gets from a table with the same values. The arrow keys move over
 * the rows, and the tooltip follows them as it follows the pointer.
 */
@Component({
  selector: 'gog-chart',
  imports: [
    GogChartBarsComponent,
    GogChartLinesComponent,
    GogChartRadarComponent,
    GogChartSlicesComponent,
    GogSkeletonComponent,
  ],
  templateUrl: './chart.component.html',
  styleUrl: './chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClasses()',
    '[attr.aria-busy]': 'loading() ? "true" : null',
    '[attr.inert]': 'loading() ? "" : null',
  },
})
export class GogChartComponent<T = unknown> {
  /** For every series that has no `type` of its own. */
  readonly type = input<GogChartType>('bar');
  /** Your own objects, drawn in the order given. */
  readonly data = input<readonly T[]>([]);
  /** What a row is: a name, or a day already written as you want it. */
  readonly category = input<GogOptionAccessor<T, string | number | null | undefined>>('name');
  /** Bars lying down, for long names. The chart is then as tall as its rows need. Not with lines or areas. */
  readonly horizontal = input(false, { transform: booleanAttribute });
  /** The bars, and the areas, of a row on top of each other, where their sum means something. */
  readonly stacked = input(false, { transform: booleanAttribute });
  /** Lines and areas drawn as curves, which never go past the values they join. */
  readonly smooth = input(false, { transform: booleanAttribute });
  /**
   * A colour per row: a slice, or a bar in a chart with one series. With statuses give every row one, or a
   * grey: a row without a colour gets the theme's next one, which may look like a status.
   */
  readonly categoryColor = input<GogOptionAccessor<T, GogChartColor | null | undefined> | null>(
    null,
  );
  /** On the scale, in the tooltip and in the table. Unset, a number in the app's locale. */
  readonly valueFormat = input<((value: number) => string) | undefined>(undefined);
  /** Never drawn for a single series. Beside a round chart it is a list of its rows, with values and shares. */
  readonly legend = input(true, { transform: booleanAttribute });
  /** What is shown stays, dimmed; with nothing shown yet, a placeholder of the same height. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Unset, `GOG_CONFIG.labels.chartEmpty`. */
  readonly emptyText = input('');
  /** A BCP 47 tag. Unset, `GOG_CONFIG.number.locale`, then Angular's `LOCALE_ID`. */
  readonly locale = input<string | undefined>(undefined);
  /** Names the chart. */
  readonly ariaLabel = input('');

  /** A bar pressed, or Enter on the row and the series the arrow keys are at. */
  readonly gogPointClick = output<GogChartPoint<T>>();

  protected readonly series = contentChildren<GogChartSeriesComponent<T>>(GogChartSeriesComponent);

  private readonly config = inject(GOG_CONFIG);
  private readonly appLocale = inject(LOCALE_ID);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly plot = viewChild<ElementRef<HTMLElement>>('plot');

  private readonly rows = computed<readonly ChartRow<T>[]>(() => {
    const accessors = this.series().map((one) => one.value());
    return this.data().map((item) => ({
      item,
      category: String(readOption(item, this.category()) ?? ''),
      values: accessors.map((accessor) => {
        const value = readOption(item, accessor);
        return typeof value === 'number' && Number.isFinite(value) ? value : null;
      }),
    }));
  });
  /**
   * The rows in sight. All of them, today: everything below is drawn from this and nothing from `rows`, so a zoom would
   * be another range here (docs/chart.md, Decisions).
   */
  private readonly range = computed(() => ({ start: 0, end: this.rows().length }));
  protected readonly shown = computed(() => {
    const { start, end } = this.range();
    return this.rows().slice(start, end);
  });

  /** The rows are slices, and there is no scale. */
  protected readonly round = computed(() => ['doughnut', 'pie', 'polar'].includes(this.type()));
  protected readonly polar = computed(() => this.type() === 'polar');
  protected readonly radar = computed(() => this.type() === 'radar');
  protected readonly hollow = computed(() => this.type() === 'doughnut');

  protected readonly hasValues = computed(() =>
    this.round()
      ? this.whole().slices.length > 0
      : this.rows().some(({ values }) => values.some((value) => value !== null)),
  );
  protected readonly showsPlaceholder = computed(() => this.loading() && !this.hasValues());
  protected readonly emptyMessage = computed(
    () => this.emptyText() || (this.config.labels?.chartEmpty ?? 'No data'),
  );

  protected readonly keys = computed(() =>
    this.series().map((one, index) => ({
      label: one.label(),
      ink: inkOf(one.color() ?? String((index % PALETTE_SIZE) + 1)),
      line: this.kinds()[index] !== 'bar',
      dashed: one.dashed(),
    })),
  );
  private readonly kinds = computed(() =>
    this.series().map((one): GogChartSeriesType => {
      const type = this.type();
      if (type === 'radar') return 'line';
      if (type === 'bar' || type === 'line' || type === 'area') return one.type() ?? type;
      return 'bar';
    }),
  );
  protected readonly hasBars = computed(() => this.kinds().includes('bar'));
  protected readonly hasLines = computed(() => this.kinds().some((kind) => kind !== 'bar'));
  /** A line goes along the rows as time does, and not down them. */
  protected readonly lying = computed(() => this.horizontal() && !this.hasLines());
  protected readonly slots = computed(() =>
    this.stacked() ? 1 : Math.max(1, this.kinds().filter((kind) => kind === 'bar').length),
  );

  private readonly spans = computed(() => spansOf(this.shown(), this.kinds(), this.stacked()));
  private readonly scale = computed(() =>
    chartScale(
      extentsOf(this.spans()),
      // The middle of a radar is where its shapes are read from, as the foot of a bar is.
      this.radar() || this.kinds().some((kind) => kind !== 'line'),
    ),
  );
  protected readonly bands = computed<ChartBand[]>(() => {
    if (!this.hasBars()) return [];
    const [scale, stacked, keys, kinds, spans] = [
      this.scale(),
      this.stacked(),
      this.keys(),
      this.kinds(),
      this.spans(),
    ];
    return this.shown().map(({ item }, row) => {
      const ink = this.ownInk(item);
      return {
        bars: barsOf(spans[row], kinds, scale, stacked).map((bar) => ({
          ...bar,
          ink: ink ?? keys[bar.series].ink,
        })),
      };
    });
  });

  protected readonly lines = computed<ChartLine[]>(() => {
    if (!this.hasLines()) return [];
    const [scale, spans, kinds, smooth] = [this.scale(), this.spans(), this.kinds(), this.smooth()];
    return this.keys().flatMap(({ ink, dashed }, series) => {
      if (kinds[series] === 'bar') return [];
      let [line, area] = ['', ''];
      const alone: { row: number; at: string }[] = [];
      // From one gap to the next.
      for (let row = 0; row < spans.length; row++) {
        const places: ChartPlace[] = [];
        const floor: ChartPlace[] = [];
        for (let span = spans[row]?.[series]; span; span = spans[++row]?.[series]) {
          const x = (row + 0.5) / spans.length;
          places.push({ x, y: placeOf(span.to, scale) });
          floor.push({ x, y: placeOf(span.from, scale) });
        }
        if (places.length === 1) alone.push({ row: row - 1, at: percent(places[0].y) });
        if (places.length < 2) continue;
        line += linePath(places, smooth);
        if (kinds[series] === 'area') area += areaPath(places, floor, smooth);
      }
      return [{ ink, dashed, line, area, alone }];
    });
  });
  /** On the lines, at the row under the pointer. */
  protected readonly dots = computed(() => {
    const row = this.active();
    if (row === null || !this.hasLines()) return [];
    const [scale, kinds, keys] = [this.scale(), this.kinds(), this.keys()];
    return this.spans()[row].flatMap((span, series) =>
      span && kinds[series] !== 'bar'
        ? [{ series, ink: keys[series].ink, at: percent(placeOf(span.to, scale)) }]
        : [],
    );
  });

  // ── Round ─────────────────────────────────────────────────────────────────────

  private readonly whole = computed(() => {
    const values = this.round() ? this.shown().map((row) => row.values[0] ?? null) : [];
    return this.polar() ? { total: 0, slices: wedgesOf(values) } : slicesOf(values);
  });
  protected readonly slices = computed(() => {
    const { slices } = this.whole();
    const [hollow, color] = [this.hollow(), this.categoryColor()];
    return slices.map((slice, index) => {
      const { item, category, values } = this.shown()[slice.row];
      const own = color && readOption(item, color);
      return {
        row: slice.row,
        category,
        ink: inkOf(own || String(sliceColor(index, slices.length, PALETTE_SIZE))),
        path: slicePath(slice, hollow),
        middle: middleOf(slice, hollow),
        value: this.textOf(values[0]),
        // There is no whole for these to be parts of.
        share: this.polar() ? '' : this.formats().share(slice.share),
      } satisfies ChartSlicePath & Record<string, unknown>;
    });
  });
  protected readonly activeSlice = computed(() =>
    this.round() ? (this.slices().find(({ row }) => row === this.active()) ?? null) : null,
  );
  protected readonly total = computed(() => this.textOf(this.whole().total));

  // ── Radar ─────────────────────────────────────────────────────────────────────

  protected readonly grid = computed(() => {
    const [rows, scale] = [this.shown().length, this.scale()];
    const rings = scale.ticks.slice(1).map((value) => ringOf(rows, placeOf(value, scale)));
    return rings.join('') + sidesOf(rows);
  });
  /** The scale, up the first side. Its foot is the middle, where the shapes are. */
  protected readonly rings = computed(() =>
    this.ticks()
      .slice(1)
      .map(({ value, text }) => ({ text, y: 50 - cornerOf(0, 1, placeOf(value, this.scale())).y })),
  );
  protected readonly names = computed(() =>
    this.shown().map(({ category }, row, { length }) => nameAt(row, length, category)),
  );
  protected readonly shapes = computed(() => {
    const [scale, spans] = [this.scale(), this.spans()];
    return this.keys().map(({ ink, dashed }, series): ChartRadarSeries => {
      const places = spans.map((row) => row[series] && placeOf(row[series].to, scale));
      return { ...shapeOf(places), ink, dashed, filled: this.series()[series].type() !== 'line' };
    });
  });
  protected readonly side = computed(() => {
    const [row, rows] = [this.active(), this.shown().length];
    if (row === null) return '';
    const { x, y } = cornerOf(row, rows, 1);
    return `M50 50L${x} ${y}`;
  });
  protected readonly corners = computed(() => {
    const [row, rows, scale] = [this.active(), this.shown().length, this.scale()];
    if (row === null) return [];
    return this.keys().flatMap(({ ink }, series): ChartRadarDot[] => {
      const span = this.spans()[row][series];
      if (!span) return [];
      const { x, y } = cornerOf(row, rows, placeOf(span.to, scale));
      return [{ series, ink, path: `M${x} ${y}h0` }];
    });
  });
  /** Across the middle from the side that is pointed at, whose values it would cover. */
  protected readonly across = computed(() => {
    const { x, y } = cornerOf(this.active() ?? 0, this.shown().length, 1);
    return { x: 100 - x, y: 100 - y };
  });

  /** A row's colour, where the chart has one series and the row says one. */
  private ownInk(item: T): ChartInk | null {
    const color = this.categoryColor();
    const own =
      color && this.series().length === 1 && this.hasBars() ? readOption(item, color) : null;
    return own ? inkOf(own) : null;
  }

  private readonly formats = computed(() => {
    const locale = this.locale() ?? this.config.number?.locale ?? this.appLocale;
    const { min, max } = this.scale();
    const own = this.valueFormat();
    const whole = new Intl.NumberFormat(locale);
    const short = new Intl.NumberFormat(locale, { notation: 'compact' });
    const share = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
    const long = Math.max(-min, max) >= LONG_VALUE;
    return {
      value: own ?? ((value: number) => whole.format(value)),
      share: (part: number) => share.format(part),
      tick: own ?? ((value: number) => (long ? short : whole).format(value)),
    };
  });
  protected readonly ticks = computed(() => {
    const scale = this.scale();
    const { tick } = this.formats();
    return scale.ticks.map((value) => ({
      value,
      text: tick(value),
      at: percent(placeOf(value, scale)),
    }));
  });
  protected textOf(value: number | null): string {
    return value === null
      ? (this.config.labels?.notSpecified ?? 'Not specified')
      : this.formats().value(value);
  }

  // ── The names under the bars ──────────────────────────────────────────────────

  /** The plot's width in characters. */
  private readonly characters = signal(ASSUMED_WIDTH / 7);
  /** Every how many rows a name is written: the names keep the room they need, and there are fewer of them. */
  protected readonly every = computed(() => {
    const rows = this.shown();
    if (this.lying()) return 1;
    let longest = 0;
    for (const { category } of rows) longest = Math.max(longest, category.length);
    const needed = Math.min(MAX_CHARACTERS, Math.max(MIN_CHARACTERS, longest)) + 1;
    return Math.max(1, Math.ceil((needed * rows.length) / this.characters()));
  });
  protected readonly categoryLabels = computed(() => {
    const every = this.every();
    const rows = this.shown();
    return rows
      .map(({ category }, row) => ({
        row,
        text: category,
        // Centred on its row, it would reach past the end of the plot.
        last: row + (1 + every) / 2 > rows.length,
      }))
      .filter(({ row }) => row % every === 0);
  });

  // ── The row under the pointer or the keyboard ─────────────────────────────────

  private readonly activeIndex = signal<number | null>(null);
  protected readonly active = computed(() => {
    const index = this.activeIndex();
    return index !== null && index < this.shown().length ? index : null;
  });
  protected readonly activeRow = computed(() => {
    const index = this.active();
    return index === null ? null : this.shown()[index];
  });
  protected readonly rowInk = computed(() => {
    const row = this.activeRow();
    return row && this.ownInk(row.item);
  });
  private readonly activeSeries = signal<number | null>(null);
  /** The series the keyboard is at, where there are several to be at. */
  protected readonly currentSeries = computed(() => {
    const series = this.activeSeries();
    return series === null || this.series().length < 2 ? null : series;
  });
  /** On the side of the row where there is more room. */
  protected readonly tooltipBefore = computed(
    () => (this.active() ?? 0) >= this.shown().length / 2,
  );
  protected readonly activeText = computed(() => {
    const row = this.activeRow() ?? this.shown()[0];
    if (!row) return null;
    if (this.round()) {
      const slice = this.slices().find((one) => this.shown()[one.row] === row);
      return `${row.category}: ${this.textOf(row.values[0] ?? null)}${slice?.share ? `, ${slice.share}` : ''}`;
    }
    const keys = this.keys();
    const current = this.currentSeries();
    const said = row.values
      .map((value, index) => ({ index, text: `${keys[index].label} ${this.textOf(value)}` }))
      .filter(({ index }) => current === null || index === current);
    return `${row.category}: ${said.map(({ text }) => text).join(', ')}`;
  });

  protected readonly hostClasses = computed(() => {
    const classes = ['gog-chart'];
    if (this.round()) classes.push('gog-chart--round');
    if (this.radar()) classes.push('gog-chart--radar');
    if (this.lying()) classes.push('gog-chart--horizontal');
    if (this.loading()) classes.push('gog-chart--loading');
    return classes.join(' ');
  });

  constructor() {
    const zone = inject(NgZone);
    let release: (() => void) | null = null;
    // The plot comes and goes with the data, and its listeners with it.
    afterRenderEffect(() => {
      const plot = this.plot()?.nativeElement;
      release?.();
      release = plot ? zone.runOutsideAngular(() => this.follow(plot)) : null;
      if (plot) gogWarnIfUnnamed(plot, 'gog-chart', 'Give it an `ariaLabel`.');
    });
    inject(DestroyRef).onDestroy(() => release?.());

    if (isDevMode()) {
      afterRenderEffect(() => {
        const [round, series] = [this.round(), this.series().length];
        if (round && series > 1) {
          console.warn(
            `[gog-chart] A round chart has a slice for each row, so of its ${series} series only the first is drawn.`,
          );
        }
        if ((round ? this.whole().slices.length : series) > PALETTE_SIZE) {
          console.warn(
            `[gog-chart] ${round ? `${this.whole().slices.length} slices` : `${series} series`}, and a theme has ${PALETTE_SIZE} colours that can be told apart, so some are now the same. Put the smallest together as "Other", or draw two charts.`,
          );
        }
      });
    }
  }

  /** Outside the zone: a pointer passing over costs nothing until it is over another row. */
  private follow(plot: HTMLElement): () => void {
    const onMove = (event: PointerEvent): void => {
      this.activeSeries.set(null);
      this.activeIndex.set(this.rowAt(plot, event));
    };
    const onLeave = (event: PointerEvent): void => {
      // A finger is lifted at the end of a tap, and what it asked for stays until the next one.
      if (event.pointerType !== 'touch') this.leave();
    };
    plot.addEventListener('pointermove', onMove, { passive: true });
    plot.addEventListener('pointerdown', onMove, { passive: true });
    plot.addEventListener('pointerleave', onLeave, { passive: true });
    const measure = (): void => {
      const size = parseFloat(getComputedStyle(plot).fontSize) || 12;
      // A character of running text is a little over half as wide as it is tall.
      if (plot.clientWidth > 0) this.characters.set(plot.clientWidth / (size * 0.56));
    };
    const resized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    resized?.observe(plot);
    return () => {
      resized?.disconnect();
      plot.removeEventListener('pointermove', onMove);
      plot.removeEventListener('pointerdown', onMove);
      plot.removeEventListener('pointerleave', onLeave);
    };
  }

  private rowAt(plot: HTMLElement, event: MouseEvent): number | null {
    if (this.polar() || this.radar()) {
      // By the turn, however small the slice or far the line.
      const rows = this.shown().length;
      const { turn, away } = turnAt(plot.getBoundingClientRect(), event.clientX, event.clientY);
      if (this.radar()) return Math.round(turn * rows) % rows;
      return away <= RADIUS ? Math.min(rows - 1, Math.floor(turn * rows)) : null;
    }
    if (this.round()) {
      const slice = (event.target as Element).closest<SVGElement>('[data-row]');
      return slice ? Number(slice.dataset['row']) : null;
    }
    const box = plot.getBoundingClientRect();
    const count = this.shown().length;
    let along = this.lying()
      ? (event.clientY - box.top) / box.height
      : (event.clientX - box.left) / box.width;
    if (!this.lying() && this.isRtl()) along = 1 - along;
    return along >= 0 && along <= 1 ? Math.min(count - 1, Math.floor(along * count)) : null;
  }

  private isRtl(): boolean {
    return getComputedStyle(this.host).direction === 'rtl';
  }

  protected leave(): void {
    this.activeIndex.set(null);
    this.activeSeries.set(null);
  }

  protected onFocus(): void {
    // Pressed with a pointer, it is already at a row.
    if (this.active() === null) this.activeIndex.set(0);
  }

  protected onClick(event: MouseEvent): void {
    const plot = this.plot()!.nativeElement;
    // Enter on a focused element with this role makes no click, so this is a pointer.
    const bar = (event.target as Element).closest<HTMLElement>('[data-series]');
    const index = this.rowAt(plot, event);
    if (index === null) return;
    // One series: anywhere over the row will do, a bar can be a sliver.
    const only = this.round() || this.series().length === 1 ? 0 : null;
    const series = bar ? Number(bar.dataset['series']) : (only ?? this.lineAt(plot, event, index));
    if (series !== null) this.press(index, series);
  }

  /** The nearest line to a press, over one row. */
  private lineAt(plot: HTMLElement, event: MouseEvent, row: number): number | null {
    // A radar is smaller than its plot, by the names around it.
    const drawing = plot.querySelector('gog-chart-radar') ?? plot;
    const box = drawing.getBoundingClientRect();
    const rows = this.shown().length;
    const awayFrom = (place: number): number => {
      if (!this.radar()) return Math.abs(place * box.height - (box.bottom - event.clientY));
      const { x, y } = cornerOf(row, rows, place);
      const unit = Math.min(box.width, box.height) / 100;
      return Math.hypot(
        event.clientX - box.left - box.width / 2 - (x - 50) * unit,
        event.clientY - box.top - box.height / 2 - (y - 50) * unit,
      );
    };
    let [nearest, reach]: [number | null, number] = [null, REACH];
    this.spans()[row].forEach((span, series) => {
      if (!span || this.kinds()[series] === 'bar') return;
      const away = awayFrom(placeOf(span.to, this.scale()));
      if (away <= reach) [nearest, reach] = [series, away];
    });
    return nearest;
  }

  private press(index: number, series: number): void {
    const { item, values } = this.shown()[index];
    const value = values[series];
    if (value === null) return;
    this.gogPointClick.emit({
      item,
      series: this.keys()[series].label,
      value,
      index: this.range().start + index,
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const rows = this.shown().length;
    const at = this.active() ?? 0;
    const mirrored = !this.round() && !this.radar() && this.isRtl();
    const forward = mirrored ? 'ArrowLeft' : 'ArrowRight';
    const back = mirrored ? 'ArrowRight' : 'ArrowLeft';
    const [next, previous, nextSeries, previousSeries] = this.lying()
      ? ['ArrowDown', 'ArrowUp', forward, back]
      : [forward, back, 'ArrowDown', 'ArrowUp'];
    const go = (index: number): void =>
      this.activeIndex.set(Math.min(rows - 1, Math.max(0, index)));
    const turn = (step: number): void => {
      // The rows are all there is to go over.
      if (this.round()) return go(at + step);
      const last = this.series().length - 1;
      const from = this.activeSeries();
      this.activeSeries.set(
        from === null ? (step > 0 ? 0 : last) : Math.min(last, Math.max(0, from + step)),
      );
    };
    switch (event.key) {
      case next:
        go(at + 1);
        break;
      case previous:
        go(at - 1);
        break;
      case nextSeries:
        turn(1);
        break;
      case previousSeries:
        turn(-1);
        break;
      case 'Home':
        go(0);
        break;
      case 'End':
        go(rows - 1);
        break;
      case 'Enter':
        this.press(at, this.activeSeries() ?? 0);
        break;
      case 'Escape':
        // Only when there is something to put away: a dialog around it has a use for this key.
        if (this.active() === null) return;
        this.leave();
        event.stopPropagation();
        break;
      default:
        return;
    }
    event.preventDefault();
  }
}
