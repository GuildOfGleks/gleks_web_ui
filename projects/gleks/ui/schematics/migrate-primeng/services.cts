import { normalizeTag, type El } from './element.cjs';

/** PrimeNG's services, each with the tags that draw for it. */
export type ServiceName = 'MessageService' | 'ConfirmationService' | 'DialogService';

const DRAWN_BY: Readonly<Record<string, ServiceName>> = {
  'p-toast': 'MessageService',
  'p-confirmdialog': 'ConfirmationService',
  'p-confirmpopup': 'ConfirmationService',
  'p-dynamicdialog': 'DialogService',
};

/** What moves to `primeng-compat` with each service, by the entry point of PrimeNG it comes from. */
const SYMBOLS: Readonly<Record<string, Readonly<Record<string, ServiceName>>>> = {
  'primeng/api': {
    MessageService: 'MessageService',
    ToastMessageOptions: 'MessageService',
    Message: 'MessageService',
    ConfirmationService: 'ConfirmationService',
    Confirmation: 'ConfirmationService',
    ConfirmEventType: 'ConfirmationService',
  },
  'primeng/dynamicdialog': {
    DialogService: 'DialogService',
    DynamicDialogRef: 'DialogService',
    DynamicDialogConfig: 'DialogService',
  },
};

/** The service a symbol of PrimeNG belongs to, if it is one that `primeng-compat` has. */
export const serviceOf = (from: string, symbol: string): ServiceName | undefined =>
  SYMBOLS[from]?.[symbol];

const CUSTOM =
  'it has content of its own, which nothing here would draw: write it as a gog-dialog, take the tag out and run again';
const HELD = 'its service stays, as another tag of it has content of its own';
const PARTIAL =
  'it moves together with its service, in the whole app at once: run without --path and --components';

/**
 * Which services this run moves. One moves everywhere or nowhere: the app's providers, the classes
 * that inject it and the tag that draws for it are all in different files, and a half of them on
 * another token is an app that compiles and fails when it runs.
 */
export class ServicePlan {
  readonly moving = new Set<ServiceName>();
  private readonly blocked = new Set<ServiceName>();
  /** The classes the app is bootstrapped with: the outlets go in their templates. */
  readonly roots = new Set<string>();
  /** The app has a `p-confirmPopup`, so a `target` may mean one. */
  popup = false;
  placed = false;

  /** Reads one file before anything is converted. */
  scan(text: string): void {
    for (const [, name] of text.matchAll(
      /\b(?:bootstrapApplication\(|bootstrap\s*:\s*\[)\s*(\w+)/g,
    )) {
      this.roots.add(name);
    }

    for (const [, names, from] of text.matchAll(
      /import\s+(?:type\s+)?{([^}]*)}\s*from\s*['"](primeng\/(?:api|dynamicdialog))['"]/g,
    )) {
      for (const name of names.split(',')) {
        const service = serviceOf(
          from,
          name
            .trim()
            .replace(/^type\s+/, '')
            .split(/\s/)[0],
        );
        if (service) this.moving.add(service);
      }
    }

    const markup = text.replace(/<!--[\s\S]*?-->/g, '');
    for (const match of markup.matchAll(/<(p-[\w-]+)((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi)) {
      const tag = normalizeTag(match[1]);
      const service = DRAWN_BY[tag];
      if (!service) continue;
      this.moving.add(service);
      if (tag === 'p-confirmpopup') this.popup = true;
      const empty =
        match[2].trimEnd().endsWith('/') ||
        markup
          .slice(match.index + match[0].length)
          .trimStart()
          .toLowerCase()
          .startsWith(`</${match[1].toLowerCase()}`);
      if (!empty) this.blocked.add(service);
    }
  }

  /** Call once every file was read. */
  settle(): void {
    for (const service of this.blocked) this.moving.delete(service);
  }

  moves(service: ServiceName | undefined): boolean {
    return service !== undefined && this.moving.has(service);
  }

  /** Takes out a tag whose service moves. The outlet that draws instead is in the root component. */
  prepare(el: El): void {
    const service = DRAWN_BY[el.tag];
    if (!this.moves(service)) return;
    const { attrs, is } = el;
    if (service === 'MessageService') {
      const position = attrs.get('position');
      const at = position ? String(is.literal(position) ?? position.value) : 'top-right';
      if (at !== 'bottom-right') {
        el.check(
          `it was at ${at}: every toast is in one corner now, bottom-right unless GOG_CONFIG.toast.position says top-left, top-right or bottom-left`,
        );
      }
      if (attrs.has('life')) el.check('its [life] is GOG_CONFIG.toast.duration now');
    }
    if (service === 'ConfirmationService') {
      const given = ['header', 'icon', 'acceptLabel', 'rejectLabel'].filter((name) =>
        attrs.has(name),
      );
      if (given.length) {
        el.template.note(
          'todo',
          el,
          `its ${given.join(', ')} stood for every confirm(): pass it there`,
        );
      }
    }
    for (const { kind, name, value } of attrs.list) {
      if (kind === 'output')
        el.template.note('todo', el, `(${name})="${value}" has no counterpart`);
    }
    el.template.report.count(el.tag);
    el.omit();
  }

  /** Why a tag of a service stays. */
  reason(el: El): string {
    if (!this.blocked.has(DRAWN_BY[el.tag])) return PARTIAL;
    return el.template.significant(el.node.children).length ? CUSTOM : HELD;
  }

  static readonly tags: readonly string[] = Object.keys(DRAWN_BY);
}
