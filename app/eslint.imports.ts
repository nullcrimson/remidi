import type { Linter } from 'eslint';

/** The folders of `src` each folder may import, besides itself and `generated`. */
const ALLOWED_IMPORTS: Record<string, readonly string[]> = {
  core: [],
  locale: ['core'],
  ui: ['core', 'locale'],
  site: ['core', 'locale', 'ui'],
  tip: ['core', 'locale', 'ui'],
  'engine-picker': ['core', 'locale', 'ui'],
  presets: ['core', 'locale', 'ui'],
  report: ['core', 'locale', 'ui'],
  editor: ['core', 'locale', 'presets', 'ui'],
  'static-pages': ['core', 'locale', 'tip', 'ui'],
  convert: ['core', 'editor', 'engine-picker', 'locale', 'presets', 'report', 'tip', 'ui'],
};

/** The files that send events: the app's one sender and the scripts of the static pages. */
const EVENT_SENDERS = ['src/core/stats.ts', 'src/static-pages/**/*.ts'];

interface Pattern {
  regex: string;
  message: string;
  allowTypeImports?: boolean;
}

const WASM: Pattern = { regex: '^@wasm$|/wasm/', message: 'Only src/core loads the wasm module.' };
const EVENTS: Pattern = { regex: '/umami$', allowTypeImports: true, message: 'Send events through src/core/stats.ts.' };
const SIDE_EFFECTS: Pattern = { regex: '/core/(stats|umami|storage)$', message: 'src/ui sends no events and stores nothing.' };

/** Refuses every folder but `allowed`; what lies outside `src` is only the repo's texts. */
const foldersOtherThan = (allowed: readonly string[]): Pattern => ({
  regex: `^\\.\\./(?!(${[...allowed, '\\.\\./\\.\\./(locales|content)'].join('|')})/)`,
  message: 'The table in eslint.imports.ts does not let this folder import that one.',
});

const block = (files: string[], patterns: Pattern[]): Linter.Config => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns }] },
});

const folderPatterns = (folder: string): Pattern[] => [
  foldersOtherThan([...ALLOWED_IMPORTS[folder], 'generated', ...(folder === 'core' ? ['wasm'] : [])]),
  ...(folder === 'core' ? [] : [WASM]),
  ...(folder === 'ui' ? [SIDE_EFFECTS] : []),
];

/**
 * Which folder of `src` may import which. A later block replaces the rule of an earlier one, so
 * each carries its whole list. A folder missing from the table may import no other.
 */
export const importRules: Linter.Config[] = [
  block(['src/*.{ts,tsx}'], [WASM, EVENTS]),
  block(['src/*/**/*.{ts,tsx}'], [foldersOtherThan([]), WASM, EVENTS]),
  ...Object.keys(ALLOWED_IMPORTS).map((folder) => block([`src/${folder}/**/*.{ts,tsx}`], [...folderPatterns(folder), EVENTS])),
  ...EVENT_SENDERS.map((file) => block([file], folderPatterns(file.split('/')[1]))),
];

const STORAGE = {
  selector: 'MemberExpression[property.name=/^(localStorage|sessionStorage|indexedDB)$/]',
  message: 'Browser storage is reached only through src/core/storage.ts.',
};
const LOADS = ['ImportExpression', 'TSImportType'].map((selector) => ({
  selector,
  message: 'Only src/core/midiremap.ts loads a module while the app runs.',
}));

/** What only one file may do: reach the browser's storage, and load a module with `import()`. */
export const oneHomeRules: Linter.Config[] = [
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/core/storage.ts'],
    rules: {
      'no-restricted-globals': ['error', ...['localStorage', 'sessionStorage', 'indexedDB'].map((name) => ({ name, message: STORAGE.message }))],
    },
  },
  { files: ['src/**/*.{ts,tsx}'], rules: { 'no-restricted-syntax': ['error', STORAGE, ...LOADS] } },
  { files: ['src/core/storage.ts'], rules: { 'no-restricted-syntax': ['error', ...LOADS] } },
  { files: ['src/core/midiremap.ts'], rules: { 'no-restricted-syntax': ['error', STORAGE] } },
];
