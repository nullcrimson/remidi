import { createConverter, type Converter } from './converter';
import { pageBuild } from '../../browser/build';
import { moduleLoader, type LoadMidiremap } from '../../engine/midiremap';
import { browserTab, updateCheck, type UpdateCheck } from '../../browser/update';

/** What the app is handed from outside React: the converter module, the batch converter and the watch for a newer build. */
export interface Runtime {
  load: LoadMidiremap;
  converter: Converter;
  updates: UpdateCheck;
}

/**
 * The runtime of a browser page: the WASM module, loaded once, a converter on a Web Worker,
 * and the watch for a newer build than the page's, which takes the note the last page left.
 */
export function browserRuntime(): Runtime {
  const updates = updateCheck(pageBuild(document), browserTab());
  const load = moduleLoader(updates.loadFailed);
  return { load, converter: createConverter(load), updates };
}
