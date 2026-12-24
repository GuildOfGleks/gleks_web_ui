import type { ThemeDesign, ThemeSide } from '../../shared/theme-generator-state';
import { THEME_OPTIONS } from '../../shared/theme-options';

/*
 * A design as one query parameter, so that a reload keeps it and a link shows it to somebody else.
 *
 * What comes back is from whoever wrote the link. It is painted on the site and printed as CSS to copy, so
 * only names and values of the kind the generator itself writes get through.
 */

export const LINK_PARAM = 'theme';

const MAX_LENGTH = 20_000;
const MAX_TEXT = 200_000;
const MAX_TOKENS = 600;
const NAME = /^(--gog-[a-z0-9-]{1,80}|color-scheme)$/;
const VALUE = /^[\w\s#%.,()'"+*/-]{1,300}$/;
/** Whatever fetches something, reads something, or opens a comment in the copied CSS. */
const UNSAFE = /(url|src|image|image-set|cross-fade|element|attr|env)\s*\(|\/\*|\*\//i;

type Packed = [base: string, tokens: Record<string, string>];

const toText = (bytes: Uint8Array): string =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const toBytes = (text: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));

const streamOf = (data: BodyInit): ReadableStream<Uint8Array<ArrayBuffer>> =>
  new Response(data).body ?? new ReadableStream();

export async function encodeDesign(design: ThemeDesign): Promise<string> {
  const pack = ({ base, tokens }: ThemeSide): Packed => [base, { ...tokens }];
  const json = JSON.stringify([
    pack(design),
    design.other && pack(design.other),
    design.follows ? 1 : 0,
  ]);
  const packed = streamOf(json).pipeThrough(new CompressionStream('deflate-raw'));
  return toText(new Uint8Array(await new Response(packed).arrayBuffer()));
}

/** The design in a link, or `null` for anything that is not one. */
export async function decodeDesign(text: string): Promise<ThemeDesign | null> {
  if (text.length > MAX_LENGTH) return null;
  try {
    return parseDesign(JSON.parse(await unpack(toBytes(text))));
  } catch {
    return null;
  }
}

/** A short text can unpack into a very long one, so it is counted as it comes. */
async function unpack(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const reader = streamOf(bytes).pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const decoder = new TextDecoder();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    text += decoder.decode(value, { stream: true });
    if (text.length > MAX_TEXT) {
      await reader.cancel();
      throw new Error('too long');
    }
  }
}

export function parseDesign(data: unknown): ThemeDesign | null {
  if (!Array.isArray(data)) return null;
  const side = parseSide(data[0]);
  const other = data[1] === null ? null : parseSide(data[1]);
  if (!side || (data[1] !== null && !other)) return null;
  return { ...side, other, follows: other && data[2] === 1 ? side.tokens : null };
}

function parseSide(data: unknown): ThemeSide | null {
  if (!Array.isArray(data)) return null;
  const [base, tokens] = data as unknown[];
  if (!THEME_OPTIONS.some(({ value }) => value === base)) return null;
  if (typeof tokens !== 'object' || tokens === null) return null;
  const entries = Object.entries(tokens);
  const fine = entries.every(
    ([name, value]) =>
      NAME.test(name) && typeof value === 'string' && VALUE.test(value) && !UNSAFE.test(value),
  );
  if (!fine || entries.length > MAX_TOKENS) return null;
  return { base: base as string, tokens: Object.fromEntries(entries) as Record<string, string> };
}
