import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import globals from 'globals';
import betterTailwind from 'eslint-plugin-better-tailwindcss';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import { importRules, oneHomeRules } from './eslint.imports.ts';
import { literalStringRule } from './eslint.literals.ts';
import { translateSafeText } from './eslint.translate.ts';

export default tseslint.config(
  { ignores: ['dist', 'src/wasm', 'src/generated', 'playwright-report', 'test-results'] },
  stylistic.configs.customize({
    indent: 2,
    quotes: 'single',
    semi: true,
    jsx: true,
    commaDangle: 'always-multiline',
    arrowParens: true,
    braceStyle: '1tbs',
    blockSpacing: true,
    quoteProps: 'as-needed',
  }),
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
      betterTailwind.configs.recommended,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    settings: {
      'better-tailwindcss': { entryPoint: 'src/index.css' },
    },
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'error',
      'better-tailwindcss/no-unknown-classes': ['error', { ignore: ['mr-scroll'] }],
      // Sizes, radii, shadows and colours come from the theme in src/index.css.
      'better-tailwindcss/no-restricted-classes': ['error', { restrict: ['^(.*:)?text-\\[\\d', '^(.*:)?rounded(-[a-z]+)?-\\[', '^(.*:)?shadow-\\[', 'rgba\\('] }],
      'better-tailwindcss/enforce-canonical-classes': 'warn',
      'no-restricted-properties': ['error', { object: 'location', property: 'pathname', message: 'Read the locale from src/locale/locale.ts.' }],
    },
  },
  literalStringRule,
  translateSafeText,
  ...importRules,
  ...oneHomeRules,
  {
    files: ['public/*.js'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: { sourceType: 'script', globals: globals.browser },
  },
  {
    files: ['src/locale/locale.ts'],
    rules: { 'no-restricted-properties': 'off' },
  },
  {
    files: ['test/**/*.{ts,tsx}', 'e2e/**/*.ts'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2020,
      globals: { ...globals.browser, ...globals.node },
    },
  },
  {
    files: ['*.{js,mjs,ts}', 'scripts/**/*.{js,mjs,ts}'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    plugins: { '@stylistic': stylistic },
    rules: {
      '@stylistic/quotes': [
        'error',
        'single',
        { avoidEscape: true, allowTemplateLiterals: 'always' },
      ],
      '@stylistic/jsx-one-expression-per-line': 'off',
      '@stylistic/list-style': ['error', { overrides: { '()': 'off', '[]': 'off' } }],
    },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
    },
  },
);
