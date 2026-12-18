import { Injectable, TemplateRef, inject, signal } from '@angular/core';

import { GOG_CONFIG, resolveConfigured, type ToastPosition } from '@guildofgleks/ui/shared';
import { GogIconName } from '@guildofgleks/ui/icon';

export type ToastType = 'success' | 'error' | 'warning' | 'info';
// Re-exported, not declared: the type lives in `shared/types.ts` with the rest of the public
// types. Kept exported from here so `@guildofgleks/ui`'s surface is unchanged.
export type { ToastPosition };

export interface Toast {
  id: string;
  title?: string;
  message: string;
  type: ToastType;
  iconName: GogIconName;
  iconTemplate?: TemplateRef<unknown> | null;
  actions: ToastAction[];
  isSticky: boolean;
  duration: number;
  position: ToastPosition;
  dedupeKey: string;
  revision: number;
  /** The group the toast was shown in, if any — see `ToastConfig.group`. */
  group?: string;
}

export interface ToastAction {
  label: string;
  onClick: (toast: Toast) => void;
  iconName?: GogIconName;
  iconTemplate?: TemplateRef<unknown> | null;
}

export interface ToastConfig {
  message: string;
  /** A short heading above the message. Read out together with it. */
  title?: string;
  type?: ToastType;
  iconName?: GogIconName;
  iconTemplate?: TemplateRef<unknown> | null;
  actions?: ToastAction[];
  dedupeKey?: string;
  isSticky?: boolean;
  duration?: number;
  position?: ToastPosition;
  /**
   * A label shared by toasts that belong together — an upload's progress and result, one form's
   * errors — so `dismissAll(group)` can clear them without touching the rest. Part of the inferred
   * `dedupeKey`, so the same message in two groups is two toasts.
   */
  group?: string;
}

const DEFAULT_DURATION = 4000;
const DEFAULT_POSITION: ToastPosition = 'bottom-right';

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);

  /**
   * Read once at construction rather than per `show()` call: this is a root-provided singleton,
   * so the config it resolves against cannot change over its lifetime anyway.
   */
  private readonly globalConfig = inject(GOG_CONFIG);

  private generateId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  show(config: ToastConfig): string {
    const type = config.type ?? 'info';
    const position = resolveConfigured(
      config.position,
      this.globalConfig.toast?.position,
      DEFAULT_POSITION,
    );
    const duration = resolveConfigured(
      config.duration,
      this.globalConfig.toast?.duration,
      DEFAULT_DURATION,
    );
    const iconName = config.iconName ?? this.defaultIconName(type);
    const actions = config.actions ?? [];
    const dedupeKey =
      config.dedupeKey ??
      this.buildDedupeKey(
        config.message,
        type,
        iconName,
        position,
        actions,
        config.iconTemplate ?? null,
        config.group,
        config.title,
      );

    let createdId = this.generateId();

    this.toasts.update((list) => {
      let existingIndex = -1;
      if (dedupeKey) {
        for (let index = list.length - 1; index >= 0; index -= 1) {
          if (list[index].dedupeKey === dedupeKey) {
            existingIndex = index;
            break;
          }
        }
      }
      const nextToast: Toast = {
        id: existingIndex >= 0 ? list[existingIndex].id : createdId,
        ...(config.title === undefined ? {} : { title: config.title }),
        message: config.message,
        type,
        iconName,
        iconTemplate: config.iconTemplate ?? null,
        actions,
        isSticky: config.isSticky ?? false,
        duration,
        position,
        dedupeKey,
        revision: existingIndex >= 0 ? list[existingIndex].revision + 1 : 0,
        ...(config.group === undefined ? {} : { group: config.group }),
      };

      if (existingIndex >= 0) {
        const next = [...list];
        next[existingIndex] = nextToast;
        createdId = nextToast.id;
        return next;
      }

      createdId = nextToast.id;
      return [...list, nextToast];
    });

    return createdId;
  }

  dismiss(id: string): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  /**
   * Removes every toast, or with `group` only the toasts shown in that group (`ToastConfig.group`).
   * A toast shown without a group is never matched by a group.
   */
  dismissAll(group?: string): void {
    if (group === undefined) {
      this.toasts.set([]);
      return;
    }
    this.toasts.update((list) => list.filter((toast) => toast.group !== group));
  }

  success(message: string, config?: Partial<ToastConfig>): string {
    return this.show({ ...config, message, type: 'success' });
  }

  error(message: string, config?: Partial<ToastConfig>): string {
    return this.show({ ...config, message, type: 'error' });
  }

  warning(message: string, config?: Partial<ToastConfig>): string {
    return this.show({ ...config, message, type: 'warning' });
  }

  info(message: string, config?: Partial<ToastConfig>): string {
    return this.show({ ...config, message, type: 'info' });
  }

  private defaultIconName(type: ToastType): GogIconName {
    switch (type) {
      case 'success':
        return 'success';
      case 'error':
        return 'error';
      case 'warning':
        return 'warning';
      default:
        return 'info';
    }
  }

  private buildDedupeKey(
    message: string,
    type: ToastType,
    iconName: GogIconName,
    position: ToastPosition,
    actions: ToastAction[],
    iconTemplate: TemplateRef<unknown> | null,
    group: string | undefined,
    title: string | undefined,
  ): string {
    // Actions carry closures that can't be compared by value, so only their
    // label/icon "shape" is used — this lets repeated calls with equivalent
    // actions (e.g. a fresh "Undo" callback each time) still dedupe correctly.
    const actionsSignature = actions
      .map((action) => `${action.label}:${action.iconName ?? ''}`)
      .join(',');
    const parts = [
      message,
      type,
      iconName,
      position,
      iconTemplate ? 'template' : 'default',
      actionsSignature,
    ];
    // Appended only when set, so every key inferred without them is what it always was.
    if (group !== undefined) parts.push(`group:${group}`);
    if (title !== undefined) parts.push(`title:${title}`);
    return parts.join('|');
  }
}
