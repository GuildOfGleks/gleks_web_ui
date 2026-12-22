import type { Ts } from './parsers.cjs';
import { PRIME_TAGS } from './members.cjs';
import type { Files } from './source.cjs';
import type { Report } from './report.cjs';

/** PrimeNG's own class names in a selector. `.p-2` is a utility of something else. */
const CLASS = /\.p-[a-z][\w-]*/g;
const ELEMENT = /(^|[\s,>+~(])(p-[a-z][a-z-]*)(?![\w-])/g;

const NOW = new Map(Object.values(PRIME_TAGS));

/**
 * What names PrimeNG's markup from outside a template and goes quiet when the markup goes: the
 * selector of a directive, a `querySelector`, a stylesheet. Nothing of it fails in a build.
 */
export function leftovers(
  paths: readonly string[],
  { ts, files, report }: { ts: Ts; files: Files; report: Report },
): void {
  for (const path of paths) {
    const text = files.read(path) ?? '';
    if (/\.(css|scss|sass|less)$/.test(path)) {
      const names = text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '').match(CLASS);
      if (names) report.styles.set(path, new Set(names));
    } else if (path.endsWith('.ts') && !path.endsWith('.spec.ts') && /\bp-[a-z]/.test(text)) {
      source(path, text, ts, files, report);
    }
  }
}

function source(path: string, text: string, ts: Ts, files: Files, report: Report): void {
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const prime = /['"]primeng\//.test(text);
  const edits: { start: number; end: number; text: string }[] = [];
  const visit = (node: import('typescript').Node): void => {
    ts.forEachChild(node, visit);
    if (!ts.isStringLiteralLike(node)) return;
    const say = (subject: string, message: string): void => {
      const line = file.getLineAndCharacterOfPosition(node.getStart()).line + 1;
      report.add({ kind: 'todo', file: path, line, subject, message });
    };
    const { parent } = node;
    const key = ts.isPropertyAssignment(parent) ? parent.name.getText() : '';
    const call = ts.isPropertyAssignment(parent) ? parent.parent.parent : null;
    if (key === 'template' || key === 'styles') return;
    if (key === 'selector' && call && ts.isCallExpression(call)) {
      if (call.expression.getText() !== 'Directive') return;
      const tags = [...node.text.matchAll(ELEMENT)].map((match) => match[2]);
      if (!tags.some((tag) => report.converted.has(tag))) return;
      const stays = (tag: string): boolean =>
        !NOW.has(tag) || report.of('left').some((entry) => entry.subject.includes(tag));
      if (prime || tags.some(stays)) {
        say(node.text, 'the directive looks for an element that is converted, and finds none now');
        return;
      }
      const raw = node.getText();
      edits.push({
        start: node.getStart(),
        end: node.end,
        text: raw.replace(
          new RegExp(ELEMENT.source.replace('(^|[', '(^|[\'"`'), 'g'),
          (_, before: string, tag: string) => before + (NOW.get(tag) ?? tag),
        ),
      });
      return;
    }
    const names = node.text.length < 400 ? node.text.match(CLASS) : null;
    if (names) {
      say(
        [...new Set(names)].join(', '),
        "a class of PrimeNG's markup: a converted component has none of them",
      );
    }
  };
  visit(file);
  if (!edits.length) return;
  let out = text;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
  }
  files.write(path, out);
  report.files.add(path);
}
