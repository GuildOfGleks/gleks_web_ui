export interface FontChoice {
  readonly id: string;
  readonly name: string;
  /** Faces the reader's system already has, so a theme made here downloads nothing. */
  readonly stack: string;
  /** Good for running text, not only for titles. */
  readonly body: boolean;
}

export const FONT_CHOICES: readonly FontChoice[] = [
  {
    id: 'system',
    name: 'System',
    stack: "system-ui, -apple-system, 'Segoe UI', sans-serif",
    body: true,
  },
  {
    id: 'humanist',
    name: 'Avenir / Trebuchet',
    stack: "'Avenir Next', Avenir, 'Trebuchet MS', Ubuntu, sans-serif",
    body: true,
  },
  { id: 'verdana', name: 'Verdana', stack: 'Verdana, Geneva, sans-serif', body: true },
  { id: 'tahoma', name: 'Tahoma', stack: 'Tahoma, Geneva, sans-serif', body: true },
  {
    id: 'grotesque',
    name: 'Arial / Helvetica',
    stack: "Arial, Helvetica, 'Liberation Sans', sans-serif",
    body: true,
  },
  {
    id: 'din',
    name: 'DIN',
    stack: "Bahnschrift, 'DIN Alternate', 'Franklin Gothic Medium', Arial, sans-serif",
    body: false,
  },
  {
    id: 'geometric',
    name: 'Century Gothic / Futura',
    stack: "'Century Gothic', Futura, 'URW Gothic', sans-serif",
    body: false,
  },
  { id: 'georgia', name: 'Georgia', stack: "Georgia, 'Times New Roman', serif", body: true },
  {
    id: 'palatino',
    name: 'Palatino',
    stack: "'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', serif",
    body: true,
  },
  {
    id: 'mono',
    name: 'Monospace',
    stack: "ui-monospace, 'Cascadia Code', SFMono-Regular, Menlo, Consolas, monospace",
    body: false,
  },
];
