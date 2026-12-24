import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  Injectable,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { ThemeService } from '@guildofgleks/ui';

type Tokens = Readonly<Record<string, string>>;

/** One theme of a design: the shipped theme it stands on, and what is changed on top. */
export interface ThemeSide {
  readonly base: string;
  readonly tokens: Tokens;
}

/** Everything the generator holds: what a step back returns to, and what a link carries. */
export interface ThemeDesign extends ThemeSide {
  /** The dark theme of a light one, or the reverse, once it has colours of its own. */
  readonly other: ThemeSide | null;
  /** Set while the theme on show was computed from `other`: its tokens as they came out. */
  readonly follows: Tokens | null;
}

interface Step extends ThemeDesign {
  readonly origin: Tokens;
}

const HISTORY_LIMIT = 50;
/** Changes of one control closer together than this are one step, so a dragged slider is not fifty. */
const SAME_STEP_MS = 800;

/**
 * Backs the theme generator's live editing: every `--gog-*` override, applied straight onto `<html>`, so the
 * whole site shows it and not just the generator's own preview. Root-provided, so the theme and its history
 * outlive a visit to another page. Nothing goes to storage: the generator's address carries the theme, and a
 * reload anywhere else clears it.
 */
@Injectable({ providedIn: 'root' })
export class ThemeGeneratorState {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly root = this.document.documentElement;
  private readonly themeService = inject(ThemeService);
  private readonly theme = this.themeService.theme;

  private appliedNames = new Set<string>();

  readonly overrides = signal<Tokens>({});
  readonly other = signal<ThemeSide | null>(null);
  readonly follows = signal<Tokens | null>(null);
  readonly design = computed<ThemeDesign>(() => ({
    base: this.theme(),
    tokens: this.overrides(),
    other: this.other(),
    follows: this.follows(),
  }));

  private readonly defaults = signal<Tokens>({});
  private readonly shipped = new Map<string, Record<string, string>>();
  private origin: Tokens = {};

  private readonly past = signal<readonly Step[]>([]);
  private readonly future = signal<readonly Step[]>([]);
  private lastChange = { control: '', at: 0 };
  readonly canGoBack = computed(() => this.past().length > 0);
  readonly canGoForward = computed(() => this.future().length > 0);

  constructor() {
    // A default is the value under the overrides, so it belongs to one theme: another one is read again.
    effect(() => {
      this.theme();
      untracked(() => this.defaults.set(this.read(Object.keys(this.defaults()))));
    });

    effect(() => {
      const overrides = this.overrides();
      const nextNames = new Set(Object.keys(overrides));

      for (const name of this.appliedNames) {
        if (!nextNames.has(name)) this.root.style.removeProperty(name);
      }
      for (const [name, value] of Object.entries(overrides)) {
        this.root.style.setProperty(name, value);
      }
      this.appliedNames = nextNames;
    });
  }

  /** Reads and caches each name's value in the current theme, whatever is overridden at the moment. */
  captureDefaults(names: readonly string[]): void {
    const existing = untracked(this.defaults);
    const missing = names.filter((name) => !(name in existing));
    if (missing.length === 0) return;
    this.defaults.update((current) => ({ ...current, ...this.read(missing) }));
  }

  /** What a shipped theme gives a token, without switching the site to it. */
  shippedValue(theme: string, name: string): string {
    const known = this.shipped.get(theme) ?? {};
    if (!(name in known)) {
      const names = [...new Set([...Object.keys(untracked(this.defaults)), name])];
      Object.assign(known, this.read(names, theme));
      this.shipped.set(theme, known);
    }
    return known[name] ?? '';
  }

  /**
   * A theme's own values. The overrides come off `<html>` for the reading and go back before anything is
   * painted; transitions are held meanwhile, or the page would fade to the other theme and back.
   */
  private read(names: readonly string[], theme?: string): Record<string, string> {
    if (!this.isBrowser) return {};
    const hold = this.document.createElement('style');
    hold.textContent = '*, *::before, *::after { transition: none !important; }';
    this.document.head.append(hold);
    const shown = this.root.getAttribute('data-theme');
    for (const name of this.appliedNames) this.root.style.removeProperty(name);
    if (theme) this.root.setAttribute('data-theme', theme);

    const style = getComputedStyle(this.root);
    const values: Record<string, string> = {};
    for (const name of names)
      values[name] = style.getPropertyValue(name).trim().replace(/\s+/g, ' ');

    if (theme && shown !== null) this.root.setAttribute('data-theme', shown);
    const overrides = untracked(this.overrides);
    for (const name of this.appliedNames) {
      if (name in overrides) this.root.style.setProperty(name, overrides[name]);
    }
    // Settles the restored styles while transitions are still held.
    void style.color;
    hold.remove();
    return values;
  }

  defaultOf(name: string): string {
    return this.defaults()[name] ?? '';
  }

  /** What a colour was before any control touched it: the drawn theme's value, or the theme's own. */
  originOf(name: string): string {
    return this.origin[name] ?? this.defaultOf(name);
  }

  currentValue(name: string): string {
    return this.overrides()[name] ?? this.defaultOf(name);
  }

  /** Call before a change: keeps the design as it is now for a step back. */
  remember(control: string): void {
    const now = Date.now();
    const same = control === this.lastChange.control && now - this.lastChange.at < SAME_STEP_MS;
    this.lastChange = { control, at: now };
    if (same) return;
    this.past.update((steps) => [...steps, this.step()].slice(-HISTORY_LIMIT));
    this.future.set([]);
  }

  back(): void {
    const step = this.past().at(-1);
    if (!step) return;
    this.past.update((steps) => steps.slice(0, -1));
    this.future.update((steps) => [...steps, this.step()]);
    this.restore(step);
  }

  forward(): void {
    const step = this.future().at(-1);
    if (!step) return;
    this.future.update((steps) => steps.slice(0, -1));
    this.past.update((steps) => [...steps, this.step()]);
    this.restore(step);
  }

  private step(): Step {
    return { ...untracked(this.design), origin: this.origin };
  }

  private restore(step: Step): void {
    this.lastChange = { control: '', at: 0 };
    this.load(step, step.origin);
  }

  /** Puts a whole design on the site. Its own tokens are what its colours are computed from afterwards. */
  load(design: ThemeDesign, origin: Tokens = design.tokens): void {
    if (design.base !== untracked(this.theme)) this.themeService.setTheme(design.base);
    this.origin = origin;
    this.overrides.set({ ...design.tokens });
    this.other.set(design.other);
    this.follows.set(design.follows);
  }

  /** Stands the same changes on another shipped theme; the untouched colours still count from the old one. */
  moveTo(base: string, colors: readonly string[]): void {
    this.origin = {
      ...this.origin,
      ...Object.fromEntries(colors.map((name) => [name, this.originOf(name)])),
    };
    this.themeService.setTheme(base);
  }

  set(name: string, value: string): void {
    this.overrides.update((current) => ({ ...current, [name]: value }));
  }

  setMany(tokens: Tokens): void {
    this.overrides.update((current) => ({ ...current, ...tokens }));
  }

  reset(name: string): void {
    this.overrides.update((current) => {
      const { [name]: _removed, ...rest } = current;
      return rest;
    });
  }
}
