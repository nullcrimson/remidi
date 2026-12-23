import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { LINT_TIMEOUT_MS } from './lintRule';

const project = new ESLint({ cwd: process.cwd() });

/** The import and one-home rules the project's whole lint config breaks on `code` written in the app file `filePath`. */
async function refused(filePath: string, code: string): Promise<(string | null)[]> {
  const [result] = await project.lintText(`${code}\n`, { filePath });
  return result.messages.map((m) => m.ruleId).filter((id) => id?.startsWith('no-restricted-'));
}

describe('the layers of the app', { timeout: LINT_TIMEOUT_MS }, () => {
  it.each([
    ['a folder the table does not give it', 'src/engine/notes.ts', "import '../setup/files';"],
    ['the wasm module outside engine', 'src/convert/rack.ts', "import '@wasm';"],
    ['React in the application', 'src/setup/files.ts', "import 'react';"],
    ['a part of convert that uses it', 'src/convert/run/batch.ts', "import '../done/zip';"],
    ['the sender of events beside the one door', 'src/convert/rack.ts', "import '../stats/umami';"],
  ])('an import of %s is refused', async (_what, file, code) => {
    expect(await refused(file, code)).toEqual(['no-restricted-imports']);
  });

  it('an import the table gives passes', async () => {
    expect(await refused('src/setup/files.ts', "import '../engine/midiremap';")).toEqual([]);
  });

  it.each([
    ['browser storage outside its file', 'src/convert/rack.ts', 'localStorage.clear();', 'no-restricted-globals'],
    ['the browser in the application', 'src/setup/files.ts', 'document.title;', 'no-restricted-globals'],
    ['a module loaded while the app runs', 'src/convert/rack.ts', "void import('./packing');", 'no-restricted-syntax'],
  ])('%s is refused', async (_what, file, code, rule) => {
    expect(await refused(file, code)).toEqual([rule]);
  });
});
