/**
 * What owns a menu's trigger and has a say in how the menu behaves: `gog-menubar` for its items,
 * `gog-split-button` for its toggle. Registered per element, so `gog-menu` asks without importing
 * either of them.
 */
export interface GogMenuHost {
  /**
   * `'end'` lines the menu up with the trigger's inline end, so that it grows towards the start, and
   * sizes it by its text alone.
   */
  readonly align?: 'start' | 'end';
  /** A sideways arrow the menu has no use for: `1` towards the inline end, `-1` towards the start. */
  step?(trigger: HTMLElement, by: 1 | -1): void;
  /** A command was chosen, and the menu has closed. */
  chosen?(): void;
}

const MENU_HOSTS = new WeakMap<HTMLElement, GogMenuHost>();

export function registerGogMenuHost(trigger: HTMLElement, host: GogMenuHost): void {
  MENU_HOSTS.set(trigger, host);
}

export function gogMenuHostOf(trigger: HTMLElement | null): GogMenuHost | null {
  return (trigger && MENU_HOSTS.get(trigger)) ?? null;
}
