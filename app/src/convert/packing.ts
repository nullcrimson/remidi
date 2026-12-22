import { gzipSync, strToU8 } from 'fflate';
import type { Packing } from '../engine/midiremap';

/** The file `text` is saved as, packed the way `packing` says. The zip needs `fflate` anyway, so the module packs nothing. */
export function packed(packing: Packing, text: string): Blob {
  switch (packing) {
    case 'text': return new Blob([text]);
    case 'gzip': return new Blob([gzipSync(strToU8(text))]);
  }
}
