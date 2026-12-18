import { isDevMode } from '@angular/core';

const warned = new Set<string>();

/** Says once, in dev mode, that an option which did something in PrimeNG does nothing here. */
export function warnIgnored(service: string, options: object, names: readonly string[]): void {
  if (!isDevMode()) return;
  for (const name of names) {
    const value = (options as Record<string, unknown>)[name];
    if (value === undefined || value === null || value === false) continue;
    warn(service, name, 'has no counterpart here and is ignored');
  }
}

export function warn(service: string, name: string, message: string): void {
  const key = `${service}.${name}`;
  if (!isDevMode() || warned.has(key)) return;
  warned.add(key);
  console.warn(`[primeng-compat] ${service}: \`${name}\` ${message}.`);
}
