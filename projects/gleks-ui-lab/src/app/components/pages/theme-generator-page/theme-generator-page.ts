import {
  ChangeDetectionStrategy,
  DestroyRef,
  afterNextRender,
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
  GogIconComponent,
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
import { ThemeGeneratorState, type ThemeSide } from '../../shared/theme-generator-state';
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
  isDark,
  readable,
  repairedTokens,
  toHex,
} from './theme-palette';
import { LINK_PARAM, decodeDesign, encodeDesign } from './theme-link';
import {
  EXTRA_TOKENS,
  HUED,
  otherBase,
  otherSide,
  sharedShape,
  siblingOf,
  withoutShape,
  type PairSource,
} from './theme-pair';
import { ThemePreview } from './theme-preview';
import { randomTheme } from './theme-random';
import { casingTokens, radiusTokens } from './theme-shape';
import { TokenRowEditor } from './token-row-editor';

const SURFACE = '--gog-surface-color';
const PRESETS_WITHOUT_A_FILE = ['light', 'dark'];

const TOKEN_ORDER = new Map(
  [...FOUNDATION_TOKEN_NAMES, ...EXTRA_TOKENS].map((name, i) => [name, i]),
);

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
    GogIconComponent,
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

  // ── Light and dark ──
  protected readonly dark = computed(() => isDark(this.background()));
  protected readonly otherName = computed(() => (this.dark() ? 'light' : 'dark'));
  /** The theme on show was computed from the other one, and no colour of it has been changed since. */
  private readonly following = computed(() => {
    const follows = this.state.follows();
    if (!follows) return false;
    const colors = (tokens: Readonly<Record<string, string>>): string =>
      JSON.stringify(Object.entries(withoutShape(tokens)).sort());
    return colors(follows) === colors(this.state.overrides());
  });

  /** The other side, if it is a theme of its own and really is on the other side. */
  private readonly kept = computed(() => {
    const other = this.state.other();
    if (!other) return null;
    const name = '--gog-background-color';
    const page = toHex(other.tokens[name] ?? this.state.shippedValue(other.base, name));
    return page && isDark(page) !== this.dark() ? other : null;
  });
  protected readonly hasOwnOther = computed(() => this.kept() !== null && !this.following());

  protected readonly other = computed<ThemeSide>(() => {
    const kept = this.kept();
    const base = kept?.base ?? otherBase(this.base(), this.dark());
    const source: PairSource = {
      base: this.base(),
      overrides: this.state.overrides(),
      value: this.read,
      own: (name) => this.state.defaultOf(name),
      twin: (name) => this.state.shippedValue(base, name),
    };
    const tokens = kept
      ? { ...withoutShape(kept.tokens), ...sharedShape(source) }
      : otherSide(source);
    return { base, tokens };
  });

  // ── The result ──
  protected readonly changedNames = computed(() =>
    this.ordered(this.state.overrides(), (name) => this.state.defaultOf(name)),
  );

  protected readonly exportOptions = [
    { id: 'one', name: 'This theme' },
    { id: 'both', name: 'Light and dark' },
  ];
  protected readonly exported = signal<string | null>('one');

  protected readonly exportMarkdown = computed(() => {
    const sides: ThemeSide[] = [{ base: this.base(), tokens: this.state.overrides() }];
    if (this.exported() === 'both') {
      if (this.dark()) sides.unshift(this.other());
      else sides.push(this.other());
    }
    const imports = sides
      .filter(({ base }) => !PRESETS_WITHOUT_A_FILE.includes(base))
      .map(({ base }) => `@import '@guildofgleks/ui/styles/presets/${base}.css';`);
    const blocks = sides.flatMap(({ base, tokens }) => {
      const names = this.ordered(tokens, (name) => this.state.shippedValue(base, name));
      if (names.length === 0) return [];
      return [
        '',
        `:root[data-theme='${base}'],`,
        `[data-theme='${base}'] {`,
        ...names.map((name) => `  ${name}: ${tokens[name]};`),
        '}',
      ];
    });
    return [
      '```css',
      "@import '@guildofgleks/ui/styles/index.css';",
      ...imports,
      ...blocks,
      '```',
    ].join('\n');
  });

  // ── The address ──
  protected readonly canGoBack = this.state.canGoBack;
  protected readonly canGoForward = this.state.canGoForward;
  protected readonly brokenLink = signal(false);
  protected readonly linkNote = signal('Copy a link to it');
  private readonly addressReady = signal(false);
  private addressTimer: ReturnType<typeof setTimeout> | undefined;
  private noteTimer: ReturnType<typeof setTimeout> | undefined;
  private left = false;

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

    afterNextRender(() => void this.openLink());
    effect(() => {
      this.state.design();
      if (!this.addressReady()) return;
      clearTimeout(this.addressTimer);
      this.addressTimer = setTimeout(() => void this.writeAddress(), 300);
    });
    inject(DestroyRef).onDestroy(() => {
      this.left = true;
      clearTimeout(this.addressTimer);
      clearTimeout(this.noteTimer);
    });
  }

  private async openLink(): Promise<void> {
    const text = new URLSearchParams(window.location.search).get(LINK_PARAM);
    if (text !== null) {
      const design = await decodeDesign(text);
      if (this.left) return;
      if (design) {
        // Coming back to the page brings the address of the theme that is already on it.
        if (text !== (await encodeDesign(this.state.design()))) {
          if (Object.keys(this.state.overrides()).length > 0) this.state.remember('link');
          this.state.load(design);
        }
      } else {
        this.brokenLink.set(true);
      }
    }
    this.addressReady.set(true);
  }

  /** Keeps the address in step with the theme, without a navigation: the page and its scroll stay put. */
  private async writeAddress(): Promise<void> {
    const plain = this.changedNames().length === 0 && !this.state.other();
    const text = plain ? null : await encodeDesign(this.state.design());
    if (this.left) return;
    const url = new URL(window.location.href);
    if (text === null) url.searchParams.delete(LINK_PARAM);
    else url.searchParams.set(LINK_PARAM, text);
    if (url.href !== window.location.href)
      window.history.replaceState(window.history.state, '', url);
  }

  protected async copyLink(): Promise<void> {
    try {
      await this.writeAddress();
      await navigator.clipboard.writeText(window.location.href);
      this.linkNote.set('Link copied');
    } catch {
      this.linkNote.set('Copy it from the address bar');
    }
    clearTimeout(this.noteTimer);
    this.noteTimer = setTimeout(() => this.linkNote.set('Copy a link to it'), 2500);
  }

  protected goBack(): void {
    this.state.back();
  }

  protected goForward(): void {
    this.state.forward();
  }

  /** Puts the other side on the site. A side whose colours were changed is kept; one that only followed is not. */
  protected showOther(): void {
    const next = this.other();
    const here: ThemeSide = { base: this.base(), tokens: this.state.overrides() };
    const wasKept = this.kept() !== null;
    const following = this.following();
    this.state.remember('other side');
    this.state.load({
      ...next,
      other: following ? null : here,
      follows: wasKept ? null : next.tokens,
    });
  }

  /** Forgets the colours the other side was given, so it follows this one again. */
  protected matchOther(): void {
    this.state.remember('match');
    this.state.other.set(null);
    this.state.follows.set(null);
  }

  protected chooseBase(theme: unknown): void {
    if (typeof theme !== 'string' || theme === this.base()) return;
    this.state.remember('base');
    this.state.load({ base: theme, tokens: {}, other: null, follows: null });
  }

  protected randomize(): void {
    // Two rolls in a row are two steps, however quick: the one before may have been the good one.
    this.state.remember(`roll ${++this.rolls}`);
    this.state.load({ ...randomTheme(), other: null, follows: null });
  }
  private rolls = 0;

  protected startOver(): void {
    this.state.remember('start over');
    this.state.load({ base: this.base(), tokens: {}, other: null, follows: null });
  }

  protected setAccent(value: string): void {
    const hex = toHex(value);
    if (!hex || hex === this.accent()) return;
    this.state.remember('accent');
    this.state.setMany(accentTokens(hex, this.read));
  }

  protected setBackground(value: string): void {
    const hex = toHex(value);
    if (!hex || hex === this.background()) return;
    this.state.remember('background');
    const ground = groundTokens(hex, this.origin);
    const read = (name: string): string => ground[name] ?? this.read(name);
    // An accent the reader picked stays as it is, and the contrast note speaks up. One they never touched follows.
    const own = this.origin('--gog-accent-color');
    const untouched = [toHex(own), readable(own, [this.background(), this.read(SURFACE)])];
    const accent = untouched.includes(this.accent())
      ? readable(own, [hex, ground[SURFACE]])
      : this.accent();
    // A dark page belongs on the dark theme of the two, or the export would call it `light`.
    const sibling = siblingOf(this.base());
    if (sibling && isDark(hex) !== this.dark()) this.state.moveTo(sibling, HUED);
    this.state.setMany({ ...ground, ...accentTokens(accent, read) });
  }

  protected setRadius(value: number): void {
    this.state.remember('radius');
    this.state.setMany(radiusTokens(value));
  }

  protected setDensity(value: number): void {
    this.state.remember('density');
    this.state.set('--gog-density', String(Number(value.toFixed(2))));
  }

  protected setBorder(value: number): void {
    this.state.remember('border');
    this.state.set('--gog-control-border-width', `${value}px`);
  }

  protected setCasing(value: unknown): void {
    this.state.remember('casing');
    this.state.setMany(casingTokens(value === 'uppercase'));
  }

  protected setFont(token: FontToken, id: unknown): void {
    const font = FONT_CHOICES.find((choice) => choice.id === id);
    this.state.remember(token);
    if (font) this.state.set(token, font.stack);
    else this.state.reset(token);
  }

  protected repair(): void {
    this.state.remember('repair');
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
    this.state.remember(name);
    this.state.set(name, value);
  }

  protected resetToken(name: string): void {
    this.state.remember(`reset ${name}`);
    this.state.reset(name);
  }

  /** The names that differ from the theme's own, the foundation first and in its own order. */
  private ordered(
    tokens: Readonly<Record<string, string>>,
    own: (name: string) => string,
  ): string[] {
    const rank = (name: string): number => TOKEN_ORDER.get(name) ?? Number.MAX_SAFE_INTEGER;
    return Object.keys(tokens)
      .filter((name) => tokens[name] !== own(name))
      .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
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
