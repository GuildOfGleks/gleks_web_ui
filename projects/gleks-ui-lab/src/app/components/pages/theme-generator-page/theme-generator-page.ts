import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  GogAlertComponent,
  GogAutocompleteComponent,
  GogButtonComponent,
  GogButtonToggleGroupComponent,
  GogInputfieldComponent,
  GogPanelComponent,
  GogPanelHeaderDirective,
  GogScrollComponent,
  GogSelectComponent,
  GogSliderComponent,
  ThemeService,
  type GogDropdownOption,
} from '@guildofgleks/ui';

import { injectFullLibraryCss } from '../../shared/full-library-css';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { ThemeGeneratorState } from '../../shared/theme-generator-state';
import { THEME_OPTIONS } from '../../shared/theme-options';
import { classifyToken, type TokenControl } from '../../shared/token-value';
import { FOUNDATION_GROUPS, FOUNDATION_TOKEN_NAMES } from './foundation-tokens';
import { GENERATOR_COMPONENTS, extractTokenNames } from './generator-catalog';
import { FONT_CHOICES } from './theme-fonts';
import {
  CHECKED_PAIRS,
  accentTokens,
  contrastProblems,
  groundTokens,
  readable,
  repairedTokens,
  toHex,
} from './theme-palette';
import { ThemePreview } from './theme-preview';
import { randomTheme } from './theme-random';
import { casingTokens, radiusTokens } from './theme-shape';
import { TokenRowEditor } from './token-row-editor';

/** Tokens a control writes that are not in the foundation list. */
const EXTRA_TOKENS = [
  'color-scheme',
  '--gog-spinner-overlay-bg',
  '--gog-accordion-radius',
  '--gog-accordion-body-radius',
  '--gog-toast-radius',
  '--gog-slider-track-radius',
] as const;

const PRESETS_WITHOUT_A_FILE = ['light', 'dark'];

type FontToken = '--gog-font-heading' | '--gog-font-body';

interface TokenRowView {
  readonly name: string;
  readonly control: TokenControl;
}

@Component({
  selector: 'app-theme-generator-page',
  imports: [
    RouterLink,
    MarkdownComponent,
    ThemePreview,
    TokenRowEditor,
    GogAlertComponent,
    GogAutocompleteComponent,
    GogButtonComponent,
    GogButtonToggleGroupComponent,
    GogInputfieldComponent,
    GogPanelComponent,
    GogPanelHeaderDirective,
    GogScrollComponent,
    GogSelectComponent,
    GogSliderComponent,
  ],
  templateUrl: './theme-generator-page.html',
  styleUrl: './theme-generator-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeGeneratorPage {
  private readonly fullLibraryCss = injectFullLibraryCss();
  private readonly themeService = inject(ThemeService);
  private readonly state = inject(ThemeGeneratorState);

  private readonly read = (name: string): string => this.state.currentValue(name);
  private readonly origin = (name: string): string => this.state.originOf(name);

  // ── The controls ──
  protected readonly baseOptions: GogDropdownOption[] = THEME_OPTIONS.map((theme) => ({
    id: theme.value,
    name: theme.label,
  }));
  protected readonly base = this.themeService.theme;

  protected readonly accent = computed(() => toHex(this.read('--gog-accent-color')) ?? '#000000');
  protected readonly background = computed(
    () => toHex(this.read('--gog-background-color')) ?? '#ffffff',
  );
  protected readonly radius = computed(() => this.numberOf('--gog-radius', 8));
  protected readonly density = computed(() => this.numberOf('--gog-density', 1));
  protected readonly border = computed(() => this.numberOf('--gog-control-border-width', 1));
  protected readonly casing = computed(() =>
    this.read('--gog-text-transform') === 'uppercase' ? 'uppercase' : 'none',
  );

  protected readonly pixels = (value: number): string => `${value}px`;
  protected readonly times = (value: number): string => `×${value}`;

  protected readonly casingOptions = [
    { id: 'none', name: 'As written' },
    { id: 'uppercase', name: 'Capitals' },
  ];

  protected readonly fontOptions: GogDropdownOption[] = [
    { id: '', name: "The theme's own" },
    ...FONT_CHOICES.map(({ id, name }) => ({ id, name })),
  ];
  protected readonly headingFont = computed(() => this.fontIdOf('--gog-font-heading'));
  protected readonly bodyFont = computed(() => this.fontIdOf('--gog-font-body'));

  protected readonly checkedPairs = CHECKED_PAIRS;
  protected readonly problems = computed(() => contrastProblems(this.read));

  // ── The result ──
  protected readonly changedNames = computed(() => {
    const order = new Map([...FOUNDATION_TOKEN_NAMES, ...EXTRA_TOKENS].map((name, i) => [name, i]));
    const rank = (name: string): number => order.get(name) ?? Number.MAX_SAFE_INTEGER;
    return Object.entries(this.state.overrides())
      .filter(([name, value]) => value !== this.state.defaultOf(name))
      .map(([name]) => name)
      .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  });

  protected readonly exportMarkdown = computed(() => {
    const base = this.base();
    const imports = ["@import '@guildofgleks/ui/styles/index.css';"];
    if (!PRESETS_WITHOUT_A_FILE.includes(base)) {
      imports.push(`@import '@guildofgleks/ui/styles/presets/${base}.css';`);
    }
    const names = this.changedNames();
    const block =
      names.length === 0
        ? []
        : [
            '',
            `:root[data-theme='${base}'],`,
            `[data-theme='${base}'] {`,
            ...names.map((name) => `  ${name}: ${this.read(name)};`),
            '}',
          ];
    return ['```css', ...imports, ...block, '```'].join('\n');
  });

  // ── One component, or one group of foundation tokens, token by token ──
  protected readonly detailOptions: GogDropdownOption[] = [
    ...FOUNDATION_GROUPS.map(({ title }) => ({ id: title, name: `Foundation: ${title}` })),
    ...GENERATOR_COMPONENTS.map(({ id, label }) => ({ id, name: label })),
  ];
  protected readonly detailId = signal('button');

  private readonly detailNames = computed(() => {
    const id = this.detailId();
    const group = FOUNDATION_GROUPS.find(({ title }) => title === id);
    if (group) return group.tokens;
    const css = this.fullLibraryCss();
    const component = GENERATOR_COMPONENTS.find((c) => c.id === id);
    return css && component ? extractTokenNames(css, component.prefixes) : [];
  });

  // The kind of control comes from the theme's own value, so a row does not turn into another one mid-edit.
  protected readonly detailRows = computed<TokenRowView[]>(() =>
    this.detailNames().map((name) => ({
      name,
      control: classifyToken(this.state.defaultOf(name)),
    })),
  );

  constructor() {
    this.state.captureDefaults([...FOUNDATION_TOKEN_NAMES, ...EXTRA_TOKENS]);
    effect(() => this.state.captureDefaults(this.detailNames()));
  }

  protected chooseBase(theme: unknown): void {
    if (typeof theme !== 'string') return;
    this.state.resetAll();
    this.themeService.setTheme(theme);
  }

  protected randomize(): void {
    const { base, tokens } = randomTheme();
    this.themeService.setTheme(base);
    this.state.replaceAll(tokens);
  }

  protected startOver(): void {
    this.state.resetAll();
  }

  protected setAccent(value: string): void {
    const hex = toHex(value);
    if (hex) this.state.setMany(accentTokens(hex, this.read));
  }

  protected setBackground(value: string): void {
    const hex = toHex(value);
    if (!hex) return;
    const ground = groundTokens(hex, this.origin);
    const read = (name: string): string => ground[name] ?? this.read(name);
    // An accent the reader picked stays as it is, and the contrast note speaks up. One they never touched follows.
    const picked = this.accent() !== toHex(this.origin('--gog-accent-color'));
    const accent = picked
      ? this.accent()
      : readable(this.origin('--gog-accent-color'), [hex, ground['--gog-surface-color']]);
    this.state.setMany({ ...ground, ...accentTokens(accent, read) });
  }

  protected setRadius(value: number): void {
    this.state.setMany(radiusTokens(value));
  }

  protected setDensity(value: number): void {
    this.state.set('--gog-density', String(Number(value.toFixed(2))));
  }

  protected setBorder(value: number): void {
    this.state.set('--gog-control-border-width', `${value}px`);
  }

  protected setCasing(value: unknown): void {
    this.state.setMany(casingTokens(value === 'uppercase'));
  }

  protected setFont(token: FontToken, id: unknown): void {
    const font = FONT_CHOICES.find((choice) => choice.id === id);
    if (font) this.state.set(token, font.stack);
    else this.state.reset(token);
  }

  protected repair(): void {
    this.state.setMany(repairedTokens(this.read));
  }

  protected chooseDetail(id: unknown): void {
    if (typeof id === 'string') this.detailId.set(id);
  }

  protected valueOf(name: string): string {
    return this.read(name);
  }

  protected isChanged(name: string): boolean {
    return name in this.state.overrides();
  }

  protected setToken(name: string, value: string): void {
    this.state.set(name, value);
  }

  protected resetToken(name: string): void {
    this.state.reset(name);
  }

  private numberOf(name: string, fallback: number): number {
    const value = Number.parseFloat(this.read(name));
    return Number.isFinite(value) ? value : fallback;
  }

  private fontIdOf(token: FontToken): string {
    const stack = this.state.overrides()[token];
    return FONT_CHOICES.find((choice) => choice.stack === stack)?.id ?? '';
  }
}
