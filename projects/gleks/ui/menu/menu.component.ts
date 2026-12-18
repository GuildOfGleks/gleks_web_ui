import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterRenderEffect,
  afterNextRender,
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  PLATFORM_ID,
  TemplateRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import {
  bindRipple,
  configurableBooleanAttribute,
  DEFAULT_MENU_PANEL_GAP,
  GOG_CONFIG,
  gogAriaTarget,
  gogTriggerOf,
  type GogDropdownDirection,
  GogDropdownOverlay,
  gogMenuHostOf,
  type GogMenuPlacement,
  gogScrolledOutOfView,
  isRovingFocusKey,
  nextGogControlId,
  nextRovingFocusIndex,
  resolveLengthToken,
  resolveMenuPlacement,
  resolveNumberToken,
  resolveRipple,
  resolveSubmenuPlacement,
  scopedOverlayDirection,
} from '@guildofgleks/ui/shared';
import { GogScrollComponent } from '@guildofgleks/ui/scroll';

/** The menu each rendered panel belongs to: how a trigger inside one finds its parent menu. */
const MENU_OF_PANEL = new WeakMap<Element, GogMenuComponent>();

/** The trigger on each item that opens a submenu: how a panel finds the menu behind an item. */
const SUBMENU_TRIGGERS = new WeakMap<Element, GogMenuTriggerDirective>();

/** How long a pointer rests on an item before its submenu opens, in ms. */
const SUBMENU_OPEN_MS = 120;
/** How long it may cross other items on its way to an open submenu, in ms. */
const SUBMENU_CLOSE_MS = 300;

/**
 * One command in a `gog-menu`. Put it on the consumer's own `<button>`:
 *
 * ```html
 * <gog-menu #rowMenu>
 *   <button gogMenuItem (click)="edit(row)">Edit</button>
 *   <button gogMenuItem disabled (click)="archive(row)">Archive</button>
 * </gog-menu>
 * ```
 *
 * A directive rather than a component, for the same reason `[gogButton]` is one: a menu item is
 * markup the consumer owns — an icon, a label, a shortcut hint — and wrapping it in a component
 * would mean an input per piece. What the directive contributes is the part the menu pattern
 * requires and nobody should have to remember: `role="menuitem"` and a tabindex the menu drives.
 */
@Directive({
  selector: '[gogMenuItem]',
  host: {
    class: 'gog-menu__item',
    role: 'menuitem',
    tabindex: '-1',
    type: 'button',
  },
})
export class GogMenuItemDirective {
  /**
   * Press ripple. Unset, falls back to `GOG_CONFIG.ripple.enabled`, then to `false` — so
   * `[ripple]="false"` opts one item out of an app that turned it on everywhere.
   */
  readonly ripple = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });

  readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly rippleEnabled = resolveRipple(this.ripple, inject(GOG_CONFIG));
  private readonly rippleControl = bindRipple(this.rippleEnabled);

  /** Native `disabled` on the host button — read so navigation can step over it. */
  get isDisabled(): boolean {
    const el = this.elementRef.nativeElement as HTMLElement & { disabled?: boolean };
    return el.disabled === true || el.getAttribute('aria-disabled') === 'true';
  }
}

/**
 * A command menu: a panel of `gogMenuItem` buttons, opened from a trigger the consumer owns.
 *
 * ```html
 * <button gogButton variant="ghost" [gogMenuTrigger]="rowMenu" ariaLabel="Row actions">
 *   <gog-icon name="more-vertical" />
 * </button>
 *
 * <gog-menu #rowMenu>
 *   <button gogMenuItem (click)="edit(row)">Edit</button>
 * </gog-menu>
 * ```
 *
 * The trigger is a directive on an existing button rather than a component of its own, matching
 * the `[gogButton]` decision: a menu button is usually an icon button the consumer has already
 * styled, and a wrapper would fight that.
 *
 * Keyboard, per the WAI-ARIA menu button pattern: Enter/Space/ArrowDown open with the first item
 * focused, ArrowUp opens with the last, arrows and Home/End move between items (skipping disabled
 * ones, via `roving-focus.ts`), Escape closes and returns focus to the trigger, Tab closes and
 * lets focus continue past it.
 *
 * **An item opens a submenu** by carrying a `gogMenuTrigger` of its own. It opens beside the panel on
 * hover, on a click and with the arrow pointing at it; the opposite arrow and Escape go back a level,
 * and choosing a command closes every level.
 */
@Component({
  selector: 'gog-menu',
  imports: [GogScrollComponent],
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogMenuComponent {
  /*
   * There is no `appendToBody` input: the panel is *always* rendered into `<body>`.
   *
   * A dropdown has that input because its panel is a child of its own component and inherits
   * the size tokens from that wrapper, so rendering in place is genuinely useful. A menu's
   * panel has neither property, and an in-place one cannot even be positioned: this component's
   * host is `display: contents` (so declaring a menu adds no box to the consumer's layout),
   * which leaves nothing for `position: absolute` to resolve against — and `position: fixed`
   * resolves against the nearest ancestor with `contain`/`transform`, which `gog-scroll` is.
   * A menu inside a scroller therefore landed nowhere at all. One mode, always correct.
   */

  /** `'auto'` flips the panel above the trigger when there is no room below. */
  readonly direction = input<GogDropdownDirection>('auto');
  /** Accessible name for the panel itself, announced when the menu opens. */
  readonly ariaLabel = input('');
  /** Fires after the menu closes, whether by item, Escape, Tab or an outside click. */
  readonly gogClosed = output<void>();

  readonly menuId = nextGogControlId('gog-menu');

  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly document = inject(DOCUMENT);
  private readonly appRef = inject(ApplicationRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly overlay = new GogDropdownOverlay(
    this.appRef,
    this.document,
    inject(GOG_CONFIG).theme?.attribute,
  );

  private readonly panelTemplate = viewChild.required<TemplateRef<unknown>>('panelTpl');

  private readonly openState = signal(false);
  private triggerEl: HTMLElement | null = null;
  /**
   * Where `openAt()` placed the menu, in viewport pixels; `null` when it hangs from `triggerEl`.
   * A point has nothing to travel with on scroll, so a menu opened at one closes instead.
   */
  private anchorPoint: { x: number; y: number } | null = null;
  private pendingFocus: 'first' | 'last' | null = null;
  /** The menu whose item opened this one, and the submenu open from this one. */
  private parentMenu: GogMenuComponent | null = null;
  private childMenu: GogMenuComponent | null = null;
  private destroyed = false;
  /** The item a resting pointer is about to act on: open its submenu, or close another's. */
  private hoveredItem: Element | null = null;
  private hoverTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly placement = signal<GogMenuPlacement | null>(null);
  /** Lined up with its trigger's inline end: see `GogMenuHost.align`. */
  protected readonly fromEnd = signal(false);

  /**
   * The room measured between the trigger and the viewport edge, handed to CSS as a length so
   * `menu.css` can take the smaller of it and `--gog-menu-max-height`. Written as a custom
   * property rather than as the panel's `max-height`, because an inline `max-height` would beat
   * the token's own rule and make it inert — which is exactly what it did until 21.5.1.
   *
   * The unit is appended here rather than through a `[style....px]` binding: the `.px` suffix
   * is not applied to a custom-property binding, so the value would arrive unitless and be
   * dropped by `min()`.
   */
  protected readonly availableHeight = computed(() => {
    const placement = this.placement();
    return placement ? `${placement.availableHeight}px` : null;
  });

  /**
   * The stacking order the panel would have had where it was declared. `gog-dialog` sets
   * `--gog-dropdown-z` on its own panel for exactly this, so a menu opened inside a dialog
   * stacks above it rather than behind — the same mechanism the dropdowns use.
   */
  protected readonly panelZIndex = signal<number | null>(null);

  readonly isOpen = this.openState.asReadonly();

  constructor() {
    effect(() => {
      if (!this.isBrowser) return;
      const isOpen = this.openState();

      /*
       * Everything below is deliberately untracked. `attach()` re-creates the panel's view,
       * which changes signals this effect would otherwise depend on (it once read a content
       * query of the items) — read one as a dependency and the effect re-runs, re-attaches, and
       * re-triggers itself. That loop
       * crashed the test worker rather than failing an assertion, which is the kind of bug an
       * `untracked` boundary exists to make impossible.
       */
      untracked(() => {
        if (!isOpen) {
          this.overlay.detach();
          return;
        }
        if (this.overlay.isAttached) return;

        this.overlay.attach(this.panelTemplate(), this.triggerEl);
        const panel = this.panelElement();
        if (panel) MENU_OF_PANEL.set(panel, this);
        // The panel is in the document as of this line — the earliest its placement can be
        // measured and the earliest an item can take focus. `afterNextRender` runs, in this
        // mode, while the panel is still detached, and `focus()` on a detached button is a
        // silent no-op: that is why a portaled menu opened with nothing focused.
        if (this.triggerEl) this.measure(this.triggerEl, panel);
        this.applyPendingFocus();
      });
    });

    // A pointer landing anywhere else closes the menu — but without pulling focus back to the
    // trigger, since the user has already chosen where to go. Bound only while open, and on
    // `pointerdown` rather than `click` so a press that starts outside closes before whatever
    // it lands on reacts.
    effect((onCleanup) => {
      if (!this.isBrowser || !this.openState()) return;

      const onPointerDown = (event: Event) => {
        const target = event.target as Node | null;
        if (!target) return;
        if (this.owns(target)) return;
        // A press on the trigger toggles through its own click handler. A menu opened at a point
        // has a whole region as its "trigger", and a press anywhere in it closes the menu.
        if (!this.anchorPoint && this.triggerEl?.contains(target)) return;
        this.close(false);
      };

      this.document.addEventListener('pointerdown', onPointerDown, true);
      onCleanup(() => this.document.removeEventListener('pointerdown', onPointerDown, true));
    });

    // A fixed panel does not travel with its trigger: scroll the page and it would hang in
    // mid-air. Re-measuring keeps the menu attached to the button it belongs to, once per frame
    // however many scroll events arrive. Once that button has scrolled out of sight the menu
    // closes instead, without taking focus back: it was attached to nothing the reader could see.
    effect((onCleanup) => {
      if (!this.isBrowser || !this.openState()) return;

      let frame: number | null = null;
      const reposition = (event: Event) => {
        // A submenu is placed after the menu it hangs from has been.
        if (this.parentMenu) return;
        if (this.anchorPoint) {
          // Scrolling the menu's own list is not the page moving under it.
          const target = event.target as Node | null;
          if (target && this.owns(target)) {
            this.childMenu?.follow();
            return;
          }
          this.close(false);
          return;
        }
        if (frame !== null) return;
        frame = requestAnimationFrame(() => {
          frame = null;
          const trigger = this.triggerEl;
          if (!trigger) return;
          if (gogScrolledOutOfView(trigger)) {
            this.close(false);
            return;
          }
          this.measure(trigger, this.panelElement());
          this.childMenu?.follow();
        });
      };

      this.document.addEventListener('scroll', reposition, { passive: true, capture: true });
      window.addEventListener('resize', reposition, { passive: true });
      onCleanup(() => {
        this.document.removeEventListener('scroll', reposition, { capture: true });
        window.removeEventListener('resize', reposition);
        if (frame !== null) cancelAnimationFrame(frame);
      });
    });

    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.clearHover();
      this.overlay.detach();
      if (this.parentMenu?.childMenu === this) this.parentMenu.childMenu = null;
      const child = this.childMenu;
      this.childMenu = null;
      if (child && !child.destroyed) child.close(false);
    });
  }

  /** The rendered panel, wherever it currently lives. */
  private panelElement(): HTMLElement | null {
    return this.document.getElementById(this.menuId);
  }

  /** Whether `target` is in this menu's panel or in one opened from it. */
  private owns(target: Node): boolean {
    return (
      (this.panelElement()?.contains(target) ?? false) || (this.childMenu?.owns(target) ?? false)
    );
  }

  /** Re-places a submenu once the panel it hangs from has been rendered where it now belongs. */
  private follow(): void {
    afterNextRender(
      () => {
        const trigger = this.triggerEl;
        if (!trigger) return;
        if (gogScrolledOutOfView(trigger)) {
          this.parentMenu?.closeChild();
          return;
        }
        this.measure(trigger, this.panelElement());
        this.childMenu?.follow();
      },
      { injector: this.injector },
    );
  }

  /** Closes the submenu, bringing the focus back to the item it hangs from if it was in there. */
  private closeChild(): void {
    const child = this.childMenu;
    const active = this.document.activeElement;
    child?.close(active !== null && child.owns(active));
  }

  /**
   * Opens anchored to `trigger`, focusing the first item — or the last, for ArrowUp; `'none'`
   * leaves the focus where it is. From an item of another `gog-menu` it opens as a submenu, beside it.
   * An event stands for the element it was handled on.
   */
  open(from: HTMLElement | Event, focus: 'first' | 'last' | 'none' = 'first'): void {
    if (!this.isBrowser) return;
    const trigger = gogTriggerOf(from);

    const parentPanel = trigger.closest('.gog-menu');
    const parent = (parentPanel && MENU_OF_PANEL.get(parentPanel)) ?? null;
    if (parent !== this.parentMenu || this.triggerEl !== trigger) this.childMenu?.close(false);
    this.parentMenu = parent;
    if (parent && parent.childMenu !== this) {
      parent.childMenu?.close(false);
      parent.childMenu = this;
    }

    this.anchorPoint = null;
    this.triggerEl = trigger;
    this.pendingFocus = focus === 'none' ? null : focus;
    this.measure(trigger, null);
    this.openState.set(true);

    /*
     * Both of these need the panel in the DOM, which happens when the effect above runs — after
     * this call, during change detection. `afterNextRender` is the hook that waits for exactly
     * that; a microtask fires too early and silently does nothing, which is how the first
     * version opened the menu without moving focus into it.
     *
     * Re-placing with the rendered panel is what makes the clamp real: until it exists its width
     * is a guess, and a menu is sized by its longest label, not by the icon button it hangs from.
     * Guessed, a menu opened from a table's last column ran off the right edge.
     */
    afterNextRender(
      () => {
        this.measure(trigger, this.panelElement());
        this.applyPendingFocus();
      },
      { injector: this.injector },
    );
  }

  /**
   * Opens at a point in the viewport — where a pointer right-clicked — rather than under a trigger,
   * the way a context menu opens. `returnFocusTo` is where focus goes back when it closes, and what
   * its writing direction and stacking are read from. Opening again while open moves the menu.
   */
  openAt(
    point: { x: number; y: number },
    returnFocusTo: HTMLElement,
    focus: 'first' | 'last' = 'first',
  ): void {
    if (!this.isBrowser) return;

    this.childMenu?.close(false);
    this.parentMenu = null;
    this.anchorPoint = { x: point.x, y: point.y };
    this.triggerEl = returnFocusTo;
    this.pendingFocus = focus;
    const wasOpen = this.openState();
    this.measure(returnFocusTo, wasOpen ? this.panelElement() : null);
    this.openState.set(true);
    if (wasOpen) this.applyPendingFocus();

    afterNextRender(
      () => {
        if (!this.openState()) return;
        this.measure(returnFocusTo, this.panelElement());
        this.applyPendingFocus();
      },
      { injector: this.injector },
    );
  }

  /** Closes and, unless told otherwise, returns focus to the trigger it was opened from. */
  close(restoreFocus = true): void {
    if (!this.openState()) return;

    this.clearHover();
    this.childMenu?.close(false);
    if (this.parentMenu?.childMenu === this) this.parentMenu.childMenu = null;
    this.parentMenu = null;
    this.openState.set(false);
    this.pendingFocus = null;
    this.anchorPoint = null;
    const trigger = this.triggerEl;
    this.triggerEl = null;
    // The element that took focus, not the host: a `gog-button` host cannot hold it.
    if (restoreFocus && trigger) gogAriaTarget(trigger).focus({ preventScroll: true });
    this.gogClosed.emit();
  }

  toggle(from: HTMLElement | Event): void {
    if (this.openState()) {
      this.close();
      return;
    }
    this.open(from);
  }

  /** True while `trigger` is the element this menu is currently open from. */
  isOpenFrom(trigger: HTMLElement): boolean {
    return this.openState() && this.triggerEl === trigger;
  }

  /** The menu at the top of the chain this one is in: itself, unless it is a submenu. */
  private rootMenu(): GogMenuComponent {
    return this.parentMenu?.rootMenu() ?? this;
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.close();
      return;
    }

    if (event.key === 'Tab') {
      // A menu is a single tab stop: Tab leaves it entirely rather than walking the commands.
      // Focus is *not* restored — the user asked to move on, not to come back.
      this.rootMenu().close(false);
      return;
    }

    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      this.onSidewaysArrow(event);
      return;
    }

    const focused = this.document.activeElement;
    if (event.key === ' ' && focused instanceof HTMLAnchorElement) {
      // A link answers Enter alone, and an item answers both.
      event.preventDefault();
      focused.click();
      return;
    }

    /*
     * `handleRovingFocusKeydown` reads `event.currentTarget` to know where it is moving from,
     * which needs the handler bound per item. The panel binds it once instead — a menu's items
     * are the consumer's own buttons, and asking them to wire a handler each would defeat the
     * point of the directive — so the index comes from the focused element and the lower-level
     * helpers do the rest.
     */
    if (!isRovingFocusKey(event.key, 'vertical')) return;

    const elements = this.itemElements();
    const currentIndex = elements.indexOf(this.document.activeElement as HTMLElement);
    if (currentIndex === -1) return;

    event.preventDefault();
    const nextIndex = nextRovingFocusIndex(
      event.key,
      currentIndex,
      elements.length,
      (index) => !isDisabledItem(elements[index]),
    );
    const next = elements[nextIndex];
    if (!next) return;
    if (this.childMenu && this.childMenu.triggerEl !== next) this.childMenu.close(false);
    this.focusElement(next);
  }

  /** Into the focused item's submenu, back out of this one, or on to whatever the trigger is part of. */
  private onSidewaysArrow(event: KeyboardEvent): void {
    const panel = this.panelElement();
    if (!panel) return;
    const rtl = getComputedStyle(panel).direction === 'rtl';
    const inwards = (event.key === 'ArrowRight') !== rtl;
    const item = (event.target as Element | null)?.closest('.gog-menu__item');

    if (inwards && item && SUBMENU_TRIGGERS.has(item)) {
      event.preventDefault();
      SUBMENU_TRIGGERS.get(item)?.openSubmenu('first');
      return;
    }
    if (!inwards && this.parentMenu) {
      event.preventDefault();
      this.close();
      return;
    }

    const trigger = this.rootMenu().triggerEl;
    const host = gogMenuHostOf(trigger);
    if (!trigger || !host?.step) return;
    event.preventDefault();
    host.step(trigger, inwards ? 1 : -1);
  }

  /**
   * A mouse resting on an item opens its submenu, or closes the one open from another item. The
   * wait is what lets the pointer cross other items on the diagonal to the submenu it is after.
   */
  protected onPanelPointerOver(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return;
    // The pointer has arrived, so nothing a level up is waiting for it any more.
    this.parentMenu?.clearHover();

    const item = (event.target as Element | null)?.closest('.gog-menu__item') ?? null;
    if (item === this.hoveredItem) return;
    this.clearHover();
    if (!item || item === this.childMenu?.triggerEl) return;

    const submenu = isDisabledItem(item as HTMLElement) ? undefined : SUBMENU_TRIGGERS.get(item);
    if (!submenu && !this.childMenu) return;

    this.hoveredItem = item;
    this.hoverTimer = setTimeout(
      () => {
        this.clearHover();
        this.closeChild();
        if (!submenu) return;
        this.focusElement(item as HTMLElement);
        submenu.openSubmenu('none');
      },
      this.childMenu ? SUBMENU_CLOSE_MS : SUBMENU_OPEN_MS,
    );
  }

  protected clearHover(): void {
    if (this.hoverTimer !== null) clearTimeout(this.hoverTimer);
    this.hoverTimer = null;
    this.hoveredItem = null;
  }

  /**
   * `preventScroll` keeps the *page* still — a portaled panel must not make the document jump —
   * and `scrollIntoView({ block: 'nearest' })` then scrolls the panel's own viewport by the
   * minimum needed. Without the second half, arrowing down a menu long enough to scroll moves
   * focus to an item nobody can see.
   */
  private focusElement(element: HTMLElement): void {
    element.focus({ preventScroll: true });
    // Optional call: jsdom does not implement `scrollIntoView`, and it is an affordance rather
    // than part of the contract — the item is focused either way.
    element.scrollIntoView?.({ block: 'nearest' });
  }

  /** An item was chosen: close first so focus lands back on the trigger, then let it run. */
  protected onPanelClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    const item = target?.closest('.gog-menu__item');
    // An item with a submenu is a way further in, not a command.
    if (!item || SUBMENU_TRIGGERS.has(item)) return;

    const root = this.rootMenu();
    const host = gogMenuHostOf(root.triggerEl);
    root.close();
    host?.chosen?.();
  }

  /**
   * The items, read from the rendered panel rather than through a content query. A query sees only
   * items written directly between `<gog-menu>` tags; items stamped from a template — which is how
   * `gog-context-menu` hands its content in — are in the panel but not in the query.
   */
  private itemElements(): HTMLElement[] {
    const panel = this.panelElement();
    return panel ? Array.from(panel.querySelectorAll<HTMLElement>('.gog-menu__item')) : [];
  }

  /**
   * Moves focus into the panel, once. Whichever of the two hooks gets there first wins: the
   * overlay attach for a portaled panel, `afterNextRender` for an inline one.
   */
  private applyPendingFocus(): void {
    if (!this.pendingFocus) return;

    const enabled = this.itemElements().filter((item) => !isDisabledItem(item));
    const item = this.pendingFocus === 'first' ? enabled.at(0) : enabled.at(-1);
    if (!item) return;

    this.focusElement(item);
    this.pendingFocus = null;
  }

  /**
   * Places the panel against the trigger's measured rect, in **both** modes.
   *
   * An inline panel cannot be positioned by CSS alone: the host is `display: contents`, so it
   * has no box to be `position: absolute` against, and the panel fell back to the nearest
   * positioned ancestor — in practice a corner of the page. Measuring makes the two modes differ
   * only in *where the DOM node lives*, which is all `appendToBody` was ever about: stacking and
   * clipping, not placement.
   *
   * `panel` is null on the first pass — before it exists — and the rendered element on the
   * second, which is the pass whose numbers are real.
   */
  private measure(trigger: HTMLElement, panel: HTMLElement | null): void {
    if (!this.isBrowser) return;

    const point = this.anchorPoint;
    const fromEnd = gogMenuHostOf(trigger)?.align === 'end' && !point;
    this.fromEnd.set(fromEnd);
    const rect = point
      ? { top: point.y, bottom: point.y, left: point.x, right: point.x, width: 0 }
      : trigger.getBoundingClientRect();
    const styles = getComputedStyle(trigger);
    const written = scopedOverlayDirection(trigger, this.document.documentElement);
    const direction = written ?? (styles.direction === 'rtl' ? 'rtl' : 'ltr');

    const inheritedZ = styles.getPropertyValue('--gog-dropdown-z').trim();
    this.panelZIndex.set(inheritedZ ? resolveNumberToken(trigger, '--gog-dropdown-z', 0) : null);

    const parentPanel = this.parentMenu?.panelElement();
    if (parentPanel) {
      // The overlay a submenu's trigger is in does not inherit the stacking its menu was given.
      this.panelZIndex.set(this.parentMenu?.panelZIndex() ?? null);
      const parentStyles = getComputedStyle(parentPanel);
      this.placement.set(
        resolveSubmenuPlacement(
          rect,
          parentPanel.getBoundingClientRect(),
          panel
            ? { width: panel.offsetWidth, height: panel.offsetHeight }
            : { width: ESTIMATED_PANEL_WIDTH, height: 0 },
          { width: window.innerWidth, height: window.innerHeight },
          direction,
          resolveLengthToken(trigger, '--gog-menu-panel-gap', DEFAULT_MENU_PANEL_GAP),
          parentPanel.clientTop + (parseFloat(parentStyles.paddingTop) || 0),
        ),
      );
      return;
    }

    const size = panel
      ? { width: panel.offsetWidth, height: panel.scrollHeight }
      : {
          width: ESTIMATED_PANEL_WIDTH,
          height: ESTIMATED_ITEM_COUNT * ESTIMATED_ITEM_HEIGHT + PANEL_PADDING,
        };

    this.placement.set(
      resolveMenuPlacement(
        {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          right: rect.right,
          width: rect.width,
        },
        size,
        { width: window.innerWidth, height: window.innerHeight },
        // The other edge of the trigger is where a menu of the other direction starts.
        fromEnd ? (direction === 'rtl' ? 'ltr' : 'rtl') : direction,
        this.direction(),
        /*
         * Read rather than left to `resolveMenuPlacement`'s own default, which is what it was
         * until 2026-09-12 -- and which made `--gog-menu-offset` a token a consumer could set
         * with nothing at all on the other end. The four other components that place a panel
         * this way take their gap from CSS, so a theme moving `--gog-density` moved four of the
         * five and left the menu on a hard-coded 4.
         *
         * `resolveLengthToken` rather than `parseFloat`, for the reason that file records: the
         * density scale makes this `calc(4px * var(--gog-density))`, and a specified value is not
         * a used one.
         */
        resolveLengthToken(trigger, '--gog-menu-panel-gap', DEFAULT_MENU_PANEL_GAP),
      ),
    );
  }
}

/**
 * First-pass estimates, replaced by the panel's own measurements a microtask later. The width
 * matches `--gog-menu-min-width`, which is the narrowest a panel can be.
 */
const ESTIMATED_ITEM_HEIGHT = 36;
/** The items are not in the DOM yet on the first pass, so their number is a guess too. */
const ESTIMATED_ITEM_COUNT = 4;
const ESTIMATED_PANEL_WIDTH = 180;
const PANEL_PADDING = 8;

/** A disabled item, by the same two signals `GogMenuItemDirective.isDisabled` reads. */
function isDisabledItem(element: HTMLElement | undefined): boolean {
  if (!element) return true;
  return (
    (element as HTMLElement & { disabled?: boolean }).disabled === true ||
    element.getAttribute('aria-disabled') === 'true'
  );
}

/**
 * Opens a `gog-menu` from the consumer's own button, or a submenu from an item of one.
 *
 * ```html
 * <button gogButton [gogMenuTrigger]="rowMenu">Actions</button>
 *
 * <gog-menu #rowMenu>
 *   <button gogMenuItem [gogMenuTrigger]="exportMenu">Export</button>
 * </gog-menu>
 * <gog-menu #exportMenu>…</gog-menu>
 * ```
 */
@Directive({
  selector: '[gogMenuTrigger]',
  host: {
    '(click)': 'onClick($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class GogMenuTriggerDirective {
  /** The menu this button opens — `<gog-menu #rowMenu>` plus `[gogMenuTrigger]="rowMenu"`. */
  readonly menu = input.required<GogMenuComponent>({ alias: 'gogMenuTrigger' });

  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  /** On a menu item this opens a submenu, and the arrows up and down stay the menu's. */
  private readonly isSubmenu =
    inject(GogMenuItemDirective, { self: true, optional: true }) !== null;

  protected readonly isOpen = computed(() => this.menu().isOpenFrom(this.elementRef.nativeElement));

  constructor() {
    if (this.isSubmenu) SUBMENU_TRIGGERS.set(this.elementRef.nativeElement, this);

    /*
     * The trigger's state goes on the element that takes focus — the host itself for
     * `<button gogButton>`, the `<button>` inside for a `gog-button` host, which has no role and
     * whose attributes reached no one. After render, because that inner button does not exist
     * until the component's view does; so on the server these are absent until hydration.
     */
    let written: HTMLElement | null = null;
    afterRenderEffect(() => {
      const open = this.isOpen();
      const menuId = this.menu().menuId;
      const target = gogAriaTarget(this.elementRef.nativeElement);
      if (written && written !== target) {
        for (const name of ['aria-haspopup', 'aria-expanded', 'aria-controls']) {
          written.removeAttribute(name);
        }
      }
      written = target;
      target.setAttribute('aria-haspopup', 'menu');
      target.setAttribute('aria-expanded', String(open));
      if (open) target.setAttribute('aria-controls', menuId);
      else target.removeAttribute('aria-controls');
    });
  }

  protected onClick(event: MouseEvent): void {
    event.preventDefault();
    // A hover has usually opened it by now, and a click on top of that must not close it.
    if (this.isSubmenu) this.openSubmenu('first');
    else this.menu().toggle(this.elementRef.nativeElement);
  }

  /** @internal For the menu this item is in. */
  openSubmenu(focus: 'first' | 'none'): void {
    this.menu().open(this.elementRef.nativeElement, focus);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.isSubmenu) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.menu().open(this.elementRef.nativeElement, event.key === 'ArrowUp' ? 'last' : 'first');
    }
  }
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogMenuComponent`. Removed in 22.0.0. */
export const MenuComponent = GogMenuComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogMenuComponent`. Removed in 22.0.0. */
export type MenuComponent = GogMenuComponent;
