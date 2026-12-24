import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, effect, inject, signal, untracked } from '@angular/core';
import { ThemeService } from '@guildofgleks/ui';

/**
 * Backs the theme generator's live editing: every `--gog-*` override the user has ever set this
 * session, applied straight onto `<html>` — which makes it visible everywhere on the site
 * (header, sidebar, every other doc page), not just inside the generator's own preview box, and
 * for as long as the tab stays open. Root-provided (not scoped to the generator page component)
 * so both halves of that are true: the override keeps painting the whole site after navigating
 * away from the generator, and coming back to the generator still shows what was set. Nothing is
 * persisted to storage — a real reload clears it, which is the point.
 */
@Injectable({ providedIn: 'root' })
export class ThemeGeneratorState {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly root = this.document.documentElement;
  private readonly theme = inject(ThemeService).theme;

  private appliedNames = new Set<string>();

  readonly overrides = signal<Record<string, string>>({});
  private readonly defaults = signal<Record<string, string>>({});
  private origin: Readonly<Record<string, string>> = {};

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

  /** The theme's own values: the overrides come off `<html>` for the reading, before anything is painted. */
  private read(names: readonly string[]): Record<string, string> {
    if (!this.isBrowser) return {};
    for (const name of this.appliedNames) this.root.style.removeProperty(name);
    const style = getComputedStyle(this.root);
    const values: Record<string, string> = {};
    for (const name of names) values[name] = style.getPropertyValue(name).trim();
    const overrides = untracked(this.overrides);
    for (const name of this.appliedNames) {
      if (name in overrides) this.root.style.setProperty(name, overrides[name]);
    }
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

  set(name: string, value: string): void {
    this.overrides.update((current) => ({ ...current, [name]: value }));
  }

  setMany(tokens: Readonly<Record<string, string>>): void {
    this.overrides.update((current) => ({ ...current, ...tokens }));
  }

  /** Drops every override and sets these instead. */
  replaceAll(tokens: Readonly<Record<string, string>>): void {
    this.origin = tokens;
    this.overrides.set({ ...tokens });
  }

  reset(name: string): void {
    this.overrides.update((current) => {
      const { [name]: _removed, ...rest } = current;
      return rest;
    });
  }

  resetAll(): void {
    this.origin = {};
    this.overrides.set({});
  }
}
