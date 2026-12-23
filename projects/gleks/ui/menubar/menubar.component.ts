import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import {
  bindRipple,
  configurableBooleanAttribute,
  GOG_CONFIG,
  isRovingFocusKey,
  nextGogControlId,
  nextRovingFocusIndex,
  registerGogMenuHost,
  resolveRipple,
} from '@guildofgleks/ui/shared';
import { GogButtonDirective } from '@guildofgleks/ui/button';
import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GogMenuTriggerDirective } from '@guildofgleks/ui/menu';
import { GogScrollComponent } from '@guildofgleks/ui/scroll';

/**
 * One entry of a `gog-menubar`, on the consumer's own `<button>` or `<a>`. With `gogMenuTrigger` on
 * the same element it opens a `gog-menu`; without one it is a command or a link.
 */
@Directive({
  selector: '[gogMenubarItem]',
  host: {
    class: 'gog-menu__item gog-menubar__item',
    role: 'menuitem',
    '[attr.tabindex]': 'bar.tabStop() === this ? 0 : -1',
    '(focus)': 'bar.current.set(this)',
    '(click)': 'bar.onItemClick(this)',
    '(pointerenter)': 'bar.onItemHover(this, $event)',
  },
})
export class GogMenubarItemDirective {
  /** Press ripple. Unset, falls back to `GOG_CONFIG.ripple.enabled`, then to `false`. */
  readonly ripple = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });

  /** @internal */
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly bar = inject(GogMenubarComponent);
  private readonly trigger = inject(GogMenuTriggerDirective, { self: true, optional: true });
  private readonly rippleEnabled = resolveRipple(this.ripple, inject(GOG_CONFIG));
  private readonly rippleControl = bindRipple(this.rippleEnabled);

  constructor() {
    registerGogMenuHost(this.element, this.bar.menuHost);
  }

  /** @internal */
  get hasMenu(): boolean {
    return this.trigger !== null;
  }

  /** @internal */
  get isDisabled(): boolean {
    const element = this.element as HTMLElement & { disabled?: boolean };
    return element.disabled === true || element.getAttribute('aria-disabled') === 'true';
  }

  /** @internal */
  isOpen(): boolean {
    return this.trigger?.menu().isOpenFrom(this.element) ?? false;
  }

  /** @internal */
  open(focus: 'first' | 'none'): void {
    this.trigger?.menu().open(this.element, focus);
  }

  /** @internal */
  close(): void {
    if (this.isOpen()) this.trigger?.menu().close(false);
  }
}

/**
 * An application's main menu: a row of `gogMenubarItem`s, each a command, a link, or the trigger of a
 * `gog-menu`.
 *
 * ```html
 * <gog-menubar ariaLabel="Main menu">
 *   <button gogMenubarItem [gogMenuTrigger]="file">File</button>
 *   <a gogMenubarItem routerLink="/help">Help</a>
 * </gog-menubar>
 *
 * <gog-menu #file><button gogMenuItem (click)="save()">Save</button></gog-menu>
 * ```
 *
 * One tab stop, and arrows between the items; while a menu is open, moving to another item — by
 * arrow or by mouse — opens that one's instead. When the items stop fitting in the row, they fold
 * into a single button that opens them as a list.
 */
@Component({
  selector: 'gog-menubar',
  imports: [GogButtonDirective, GogIconComponent, GogScrollComponent],
  templateUrl: './menubar.component.html',
  styleUrl: './menubar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(focusout)': 'onFocusOut($event)' },
})
export class GogMenubarComponent {
  /** Names the menu bar for assistive tech. */
  readonly ariaLabel = input('');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly globalConfig = inject(GOG_CONFIG);

  protected readonly listId = nextGogControlId('gog-menubar');
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly toggle = viewChild<string, ElementRef<HTMLElement>>('toggle', {
    read: ElementRef,
  });
  private readonly items = contentChildren(GogMenubarItemDirective, { descendants: true });

  protected readonly toggleLabel = computed(
    () => this.globalConfig.labels?.menubarToggle ?? 'Menu',
  );

  private readonly collapsedState = signal(false);
  private readonly expandedState = signal(false);
  /** Whether the items did not fit, and are behind the button. */
  readonly collapsed = this.collapsedState.asReadonly();
  protected readonly expanded = computed(() => this.collapsedState() && this.expandedState());
  /** How wide the row is when nothing is folded; measured while it is a row. */
  private needed = 0;

  /** @internal The item the focus was on last. */
  readonly current = signal<GogMenubarItemDirective | null>(null);
  /** @internal The one item Tab stops at. */
  readonly tabStop = computed(() => {
    const items = this.items();
    const current = this.current();
    return current && items.includes(current)
      ? current
      : (items.find((item) => !item.isDisabled) ?? null);
  });

  /** @internal What the menus opened from the items are told. */
  readonly menuHost = {
    step: (trigger: HTMLElement, by: 1 | -1): void => this.step(trigger, by),
    chosen: (): void => {
      if (!this.expanded()) return;
      this.closeList();
    },
  };

  constructor() {
    // In the capture phase: a trigger opens its menu on ArrowDown, which in the list is the next item.
    const onKeydown = (event: KeyboardEvent) => this.onKeydown(event);
    this.host.addEventListener('keydown', onKeydown, true);
    inject(DestroyRef).onDestroy(() => this.host.removeEventListener('keydown', onKeydown, true));

    // Measured as a row again whenever the items change, as a folded list says nothing of its width.
    afterRenderEffect(() => {
      this.items();
      untracked(() => {
        this.needed = 0;
        this.collapsedState.set(false);
        afterNextRender(() => this.fit(), { injector: this.injector });
      });
    });

    afterRenderEffect((onCleanup) => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.fit());
      observer.observe(this.host);
      for (const item of this.items()) observer.observe(item.element);
      onCleanup(() => observer.disconnect());
    });

    effect((onCleanup) => {
      if (!this.expanded()) return;
      const onPointerDown = (event: Event) => {
        const target = event.target as Element | null;
        // A menu opened from an item is in `<body>`, and is still part of this one.
        if (!target || this.host.contains(target) || target.closest?.('.gog-menu')) return;
        this.expandedState.set(false);
      };
      this.document.addEventListener('pointerdown', onPointerDown, true);
      onCleanup(() => this.document.removeEventListener('pointerdown', onPointerDown, true));
    });
  }

  private fit(): void {
    const available = this.host.clientWidth;
    if (available === 0) return;
    if (!this.collapsedState()) this.needed = this.list().nativeElement.scrollWidth;
    const collapse = this.needed > available;
    if (collapse === this.collapsedState()) return;
    this.closeMenus();
    this.expandedState.set(false);
    this.collapsedState.set(collapse);
  }

  private closeMenus(): void {
    for (const item of this.items()) item.close();
  }

  protected toggleList(): void {
    if (this.expanded()) {
      this.closeList();
      return;
    }
    this.expandedState.set(true);
    afterNextRender(() => this.tabStop()?.element.focus(), { injector: this.injector });
  }

  /** Folds the list away and puts the focus on the button that opened it. */
  private closeList(): void {
    this.closeMenus();
    this.expandedState.set(false);
    this.toggle()?.nativeElement.focus({ preventScroll: true });
  }

  /** @internal */
  onItemClick(item: GogMenubarItemDirective): void {
    if (!item.hasMenu && this.expanded()) this.closeList();
  }

  /** @internal With one menu open, a mouse over another item opens that one's instead. */
  onItemHover(item: GogMenubarItemDirective, event: PointerEvent): void {
    if (event.pointerType !== 'mouse' || this.collapsed() || item.isDisabled || item.isOpen()) {
      return;
    }
    const open = this.items().find((candidate) => candidate.isOpen());
    if (!open) return;
    open.close();
    item.element.focus({ preventScroll: true });
    item.open('none');
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!this.expanded()) return;
    const next = event.relatedTarget as Element | null;
    if (!next || this.host.contains(next) || next.closest('.gog-menu')) return;
    this.expandedState.set(false);
  }

  /** From inside an open menu: on to the next item's menu, or back to the item in a folded list. */
  private step(trigger: HTMLElement, by: 1 | -1): void {
    const item = this.items().find((candidate) => candidate.element === trigger);
    if (!item) return;
    if (this.collapsed()) {
      if (by === 1) return;
      item.close();
      item.element.focus({ preventScroll: true });
      return;
    }
    this.move(item, by === 1 ? 'ArrowRight' : 'ArrowLeft', 'first');
  }

  private onKeydown(event: KeyboardEvent): void {
    const item = this.items().find((candidate) => candidate.element === event.target);
    if (!item) {
      if (event.key === 'Escape' && this.expanded()) this.leaveList(event);
      return;
    }

    if (event.key === 'Escape') {
      if (item.isOpen()) {
        this.take(event);
        item.close();
      } else if (this.expanded()) {
        this.leaveList(event);
      }
      return;
    }

    if (event.key === ' ' && item.element instanceof HTMLAnchorElement) {
      this.take(event);
      item.element.click();
      return;
    }

    const rtl = getComputedStyle(this.host).direction === 'rtl';
    const key =
      rtl && event.key === 'ArrowLeft'
        ? 'ArrowRight'
        : rtl && event.key === 'ArrowRight'
          ? 'ArrowLeft'
          : event.key;

    if (this.collapsed()) {
      if (key === 'ArrowRight' && item.hasMenu) {
        this.take(event);
        item.open('first');
      } else if (isRovingFocusKey(key, 'vertical')) {
        this.take(event);
        item.close();
        this.move(item, key, 'none');
      }
      return;
    }

    if (!isRovingFocusKey(key, 'horizontal')) return;
    this.take(event);
    this.move(item, key, 'none');
  }

  /** Moves the focus along the items; if a menu was open, the item it lands on opens its own. */
  private move(
    from: GogMenubarItemDirective,
    key: Parameters<typeof nextRovingFocusIndex>[0],
    focus: 'first' | 'none',
  ): void {
    const items = this.items();
    const next =
      items[
        nextRovingFocusIndex(
          key,
          items.indexOf(from),
          items.length,
          (index) => !items[index].isDisabled,
        )
      ];
    if (!next || next === from) return;
    const wasOpen = from.isOpen();
    from.close();
    next.element.focus({ preventScroll: true });
    if (wasOpen && next.hasMenu) next.open(focus);
  }

  private leaveList(event: KeyboardEvent): void {
    this.take(event);
    this.closeList();
  }

  private take(event: KeyboardEvent): void {
    event.preventDefault();
    event.stopPropagation();
  }
}
