/** A PDF written here, so that the showcase needs no file: pages of text, page 7 on its side, two links on the first. */
export function demoPdf(pages: number): Uint8Array {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '', FONT];
  const add = (body: string): number => objects.push(body);
  const page = (index: number): number => 4 + index * 2 + 1;

  for (let index = 0; index < pages; index++) {
    const [width, height] = index === 6 ? [842, 595] : [595, 842];
    const lines = Array.from(
      { length: Math.floor((height - 140) / 18) },
      (_, line) =>
        `(${index + 1}.${line + 1}  The tenant pays the rent on the first day of every month.) Tj T*`,
    );
    const text = [
      `BT /F1 22 Tf 60 ${height - 70} Td (Contract, page ${index + 1}) Tj ET`,
      `BT /F1 11 Tf 18 TL 60 ${height - 105} Td ${lines.join('\n')} ET`,
    ].join('\n');
    add(`<< /Length ${text.length} >>\nstream\n${text}\nendstream`);
    const links = [
      link([60, 725, 340, 742], '/A << /S /URI /URI (https://example.com/) >>'),
      link([60, 707, 340, 724], `/Dest [${page(29)} 0 R /Fit]`),
      link([60, 689, 340, 706], '/A << /S /URI /URI (javascript:alert\\(1\\)) >>'),
    ];
    add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Contents ${objects.length} 0 R ` +
        `/Resources << /Font << /F1 3 0 R >> >> ${index === 0 ? `/Annots [${links.join(' ')}]` : ''} >>`,
    );
  }
  const kids = Array.from({ length: pages }, (_, index) => `${page(index)} 0 R`);
  objects[1] = `<< /Type /Pages /Count ${pages} /Kids [${kids.join(' ')}] >>`;

  let file = '%PDF-1.7\n';
  const starts = objects.map((body, index) => {
    const start = file.length;
    file += `${index + 1} 0 obj\n${body}\nendobj\n`;
    return start;
  });
  const table = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  file += starts.map((start) => `${String(start).padStart(10, '0')} 00000 n \n`).join('');
  file += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF`;
  return new TextEncoder().encode(file);
}

const FONT = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';

const link = (rect: readonly number[], action: string): string =>
  `<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${rect.join(' ')}] ${action} >>`;
