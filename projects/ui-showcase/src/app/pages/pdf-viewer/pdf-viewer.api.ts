import { GogPdfViewerComponent } from '@guildofgleks/ui/pdf-viewer';

import type { DocApi } from '../../doc/doc-api';

export const PDF_VIEWER_API: readonly DocApi[] = [
  {
    type: GogPdfViewerComponent,
    inputs: [
      { name: 'src', type: 'string | Blob | Uint8Array | null', default: 'null' },
      { name: 'page', type: 'number (model)', default: '1' },
      { name: 'zoom', type: "number | 'width' | 'page' (model)", default: "'width'" },
      { name: 'rotation', type: 'number (model)', default: '0' },
      { name: 'fileName', type: 'string', default: "''" },
      { name: 'hideTools', type: 'boolean', default: 'false' },
      {
        name: 'ariaLabel',
        type: 'string',
        default: "'PDF document'",
        config: 'GOG_CONFIG.labels.pdfViewer',
      },
    ],
    outputs: [
      { name: 'pageChange', payload: 'number' },
      { name: 'zoomChange', payload: "number | 'width' | 'page'" },
      { name: 'rotationChange', payload: 'number' },
      { name: 'gogLoad', payload: 'number' },
      { name: 'gogError', payload: "'network' | 'broken' | 'engine'" },
    ],
  },
];
