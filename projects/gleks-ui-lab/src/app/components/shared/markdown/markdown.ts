import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  ElementRef,
  EnvironmentInjector,
  ViewContainerRef,
  ViewEncapsulation,
  afterRenderEffect,
  computed,
  inject,
  input,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { GogScrollAxis, GogScrollComponent } from '@guildofgleks/ui';
import { renderMarkdown } from './markdown-renderer';

const COPIED_LABEL_DURATION_MS = 1500;

@Component({
  selector: 'app-markdown',
  templateUrl: './markdown.html',
  styleUrl: './markdown.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Markdown is rendered to raw HTML via [innerHTML], which Angular's emulated
  // encapsulation attribute selectors don't reach — this content needs global rules.
  encapsulation: ViewEncapsulation.None,
})
export class MarkdownComponent {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly environmentInjector = inject(EnvironmentInjector);

  readonly markdown = input.required<string>();

  // Markdown source is authored by us (static .md docs, not user input), so the
  // rendered HTML is trusted — bypass sanitization to keep elements like the
  // <button> in the code-block toolbar, which Angular's sanitizer strips by default.
  protected readonly html = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(renderMarkdown(this.markdown())),
  );

  // A fenced code block's `<pre>` and a `<table>` are part of the raw [innerHTML] string (see
  // markdown-renderer.ts), so they are never compiled by Angular — a literal `<gog-scroll>` tag
  // inside that string would just sit there as an unknown, inert element. Getting the real
  // component means mounting it by hand after each render: every such element is wrapped in a
  // dynamically created GogScrollComponent, as its projected content.
  private scrollRefs: ComponentRef<GogScrollComponent>[] = [];

  constructor() {
    afterRenderEffect(() => {
      this.html(); // track: re-run whenever the rendered HTML changes
      for (const ref of this.scrollRefs) ref.destroy();
      this.scrollRefs = [];
      this.mountScrolls('.code-block > pre', 'both', 'Code sample', 'code-block__scroll');
      this.mountScrolls('table', 'horizontal', 'Table', 'table__scroll');
    });
  }

  private mountScrolls(
    selector: string,
    axis: GogScrollAxis,
    ariaLabel: string,
    className: string,
  ): void {
    const contents = this.elementRef.nativeElement.querySelectorAll<HTMLElement>(selector);
    for (const content of Array.from(contents)) {
      const parent = content.parentElement;
      if (!parent) continue;

      // Captured *before* createComponent, which immediately detaches `content` from here to
      // re-parent it into the new component's projected content.
      const nextSibling = content.nextSibling;

      const ref = this.viewContainerRef.createComponent(GogScrollComponent, {
        environmentInjector: this.environmentInjector,
        projectableNodes: [[content]],
      });
      ref.setInput('size', 'thin');
      ref.setInput('axis', axis);
      ref.setInput('ariaLabel', ariaLabel);

      const hostEl = ref.location.nativeElement as HTMLElement;
      hostEl.classList.add(className);
      parent.insertBefore(hostEl, nextSibling);

      this.scrollRefs.push(ref);
    }
  }

  protected onClick(event: MouseEvent): void {
    const button = (event.target as HTMLElement).closest('.code-block__copy');
    if (!(button instanceof HTMLButtonElement)) return;

    const code = button.closest('.code-block')?.querySelector('code');
    if (!code?.textContent) return;

    navigator.clipboard.writeText(code.textContent).then(() => {
      const originalLabel = button.textContent;
      button.textContent = 'Copied!';
      setTimeout(() => (button.textContent = originalLabel), COPIED_LABEL_DURATION_MS);
    });
  }
}
