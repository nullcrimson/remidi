import type { Linter } from 'eslint';
import globals from 'globals';

/**
 * The folders of `src` each folder may import, besides itself and `generated`. ESLint's own rule
 * holds them; `eslint-plugin-boundaries` would bring six packages for what these tables say.
 */
const ALLOWED_IMPORTS: Record<string, readonly string[]> = {
  engine: ['wasm'],
  setup: ['engine'],
  browser: [],
  stats: [],
  locale: ['browser'],
  ui: ['engine', 'locale'],
  site: ['browser', 'engine', 'locale', 'stats', 'ui'],
  tip: ['browser', 'locale', 'stats', 'ui'],
  'static-pages': ['browser', 'locale', 'stats', 'tip', 'ui'],
  'engine-picker': ['browser', 'engine', 'locale', 'stats', 'ui'],
  presets: ['browser', 'engine', 'locale', 'setup', 'stats', 'ui'],
  report: ['engine', 'locale', 'setup', 'site', 'stats', 'ui'],
  editor: ['engine', 'locale', 'presets', 'setup', 'stats', 'ui'],
  convert: ['browser', 'editor', 'engine', 'engine-picker', 'locale', 'presets', 'report', 'setup', 'stats', 'ui'],
};

/** The parts of `convert` each part may import; none imports the files beside the parts, which put them together. */
const CONVERT_PARTS: Record<string, readonly string[]> = {
  selection: [],
  settings: [],
  run: ['selection'],
  files: ['run'],
  parts: ['run'],
  source: ['run'],
  done: ['parts', 'run', 'source'],
};

/** The application: values and pure functions, which no screen and no browser is part of. */
const APPLICATION = ['engine', 'setup'];

/** The files that send events: the app's one sender and the scripts of the static pages. */
const EVENT_SENDERS = ['src/stats/stats.ts', 'src/static-pages/*.ts'];

interface Pattern {
  regex: string;
  message: string;
  allowTypeImports?: boolean;
}

const WASM: Pattern = { regex: '^@wasm$|/wasm/', message: 'Only src/engine loads the wasm module.' };
const EVENTS: Pattern = { regex: '/umami$', allowTypeImports: true, message: 'Send events through src/stats/stats.ts.' };
const REACT: Pattern = { regex: '^react(-dom)?(/|$)', message: 'src/engine and src/setup are the application, which no screen is part of.' };

const NOT_IN_TABLE = 'The tables in eslint.imports.ts do not let this folder import that one.';

/** Refuses every folder but `allowed` to a file `depth` folders inside `src`; what lies outside `src` is only the repo's texts. */
const foldersOtherThan = (allowed: readonly string[], depth = 1): Pattern => ({
  regex: `^(\\.\\./){${depth}}(?!(${[...allowed, '\\.\\./\\.\\./(locales|content)'].join('|')})/)`,
  message: NOT_IN_TABLE,
});

/** Refuses a part of `convert` every other part but `allowed`. */
const partsOtherThan = (allowed: readonly string[]): Pattern => ({
  regex: `^\\.\\./(?!(${['\\.\\.', ...allowed].join('|')})/)`,
  message: NOT_IN_TABLE,
});

const block = (files: string[], patterns: Pattern[]): Linter.Config => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns }] },
});

const folderPatterns = (folder: string, depth?: number): Pattern[] => [
  foldersOtherThan([...ALLOWED_IMPORTS[folder], 'generated'], depth),
  ...(folder === 'engine' ? [] : [WASM]),
  ...(APPLICATION.includes(folder) ? [REACT] : []),
];

/**
 * Which folder of `src` may import which. A later block replaces the rule of an earlier one, so
 * each carries its whole list. A folder missing from the tables may import no other.
 */
export const importRules: Linter.Config[] = [
  block(['src/*.{ts,tsx}'], [WASM, EVENTS]),
  block(['src/*/**/*.{ts,tsx}'], [foldersOtherThan([]), WASM, EVENTS]),
  ...Object.keys(ALLOWED_IMPORTS).map((folder) => block([`src/${folder}/*.{ts,tsx}`], [...folderPatterns(folder), EVENTS])),
  ...Object.entries(CONVERT_PARTS).map(([part, others]) =>
    block([`src/convert/${part}/*.{ts,tsx}`], [...folderPatterns('convert', 2), partsOtherThan(others), EVENTS]),
  ),
  ...EVENT_SENDERS.map((file) => block([file], folderPatterns(file.split('/')[1]))),
];

const STORAGE = {
  selector: 'MemberExpression[property.name=/^(localStorage|sessionStorage|indexedDB)$/]',
  message: 'Browser storage is reached only through src/browser/storage.ts.',
};
const LOADS = ['ImportExpression', 'TSImportType'].map((selector) => ({
  selector,
  message: 'Only src/engine/midiremap.ts loads a module while the app runs.',
}));

const RAW_COLOUR = ['Literal[value=/rgba?\\(/]', 'TemplateElement[value.raw=/rgba?\\(/]'].map((selector) => ({
  selector,
  message: 'Colours come from the theme in src/index.css.',
}));

const STORAGE_NAMES = ['localStorage', 'sessionStorage', 'indexedDB'].map((name) => ({ name, message: STORAGE.message }));
const BROWSER_NAMES = Object.keys(globals.browser).map((name) => ({ name, message: 'src/engine and src/setup are the application, which names nothing of the browser.' }));

/** What has one home: the browser's storage, loading a module with `import()`, and colours. The application names nothing of the browser at all. */
export const oneHomeRules: Linter.Config[] = [
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/browser/storage.ts'],
    rules: {
      'no-restricted-globals': ['error', ...STORAGE_NAMES],
    },
  },
  { files: APPLICATION.map((folder) => `src/${folder}/**/*.{ts,tsx}`), rules: { 'no-restricted-globals': ['error', ...BROWSER_NAMES] } },
  { files: ['src/**/*.{ts,tsx}'], rules: { 'no-restricted-syntax': ['error', STORAGE, ...LOADS, ...RAW_COLOUR] } },
  { files: ['src/browser/storage.ts'], rules: { 'no-restricted-syntax': ['error', ...LOADS, ...RAW_COLOUR] } },
  { files: ['src/engine/midiremap.ts'], rules: { 'no-restricted-syntax': ['error', STORAGE, ...RAW_COLOUR] } },
];
