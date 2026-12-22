import type { El } from './element.cjs';

/**
 * PrimeNG's severities under this library's names. `secondary`, `contrast`, `help` and `primary`
 * are not statuses here, so each component says what it draws for them.
 */
const SHARED: Readonly<Record<string, string>> = {
  success: 'success',
  info: 'info',
  warn: 'warning',
  warning: 'warning',
  danger: 'danger',
  error: 'danger',
};

/** Moves `severity` to the input that carries the colour here. */
export function severity(
  el: El,
  to: string,
  neutral: string,
  options: { absent?: string; from?: string } = {},
): void {
  const { attrs } = el;
  const attr = attrs.take(options.from ?? 'severity');
  if (!attr) {
    if (options.absent) attrs.set(to, options.absent);
    return;
  }
  const map = (value: string): string => SHARED[value] ?? neutral;
  const value = el.is.literal(attr);
  if (value !== undefined) {
    attrs.set(to, map(String(value)));
    return;
  }
  const whole = el.is.expression(attr);
  const { text, complete } = el.is.mapStrings(whole, map, (leaf) => {
    const found = el.template.restate(el, options.from ?? 'severity', leaf, map);
    if (!found) return null;
    // Nothing at all was the default colour, and an input here takes `undefined` at its word.
    const safe = found.mayBeEmpty ? `${leaf} ?? '${options.absent ?? neutral}'` : leaf;
    return safe === leaf || leaf === whole ? safe : `(${safe})`;
  });
  attrs.bind(to, text);
  if (!complete) {
    el.todo(
      `[${to}] takes success, info, warning or danger here: "warn" is "warning" and "secondary" is "${neutral}"`,
    );
  }
}
