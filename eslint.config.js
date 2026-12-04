import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import { localPlugin } from './tools/eslint/noCommentsRule.js';

const browserApiGlobals = [
  'window',
  'document',
  'navigator',
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'AudioContext',
  'requestAnimationFrame',
];

const outerLayerImportPatterns = (layers) =>
  layers.map((layer) => ({
    group: [`**/${layer}`, `**/${layer}/**`],
    message: `Inner layers must not depend on the ${layer} layer.`,
  }));

const frameworkImportPaths = [
  { name: 'phaser', message: 'Inner layers must stay framework free.' },
  { name: 'react', message: 'Inner layers must stay framework free.' },
  { name: 'react-dom', message: 'Inner layers must stay framework free.' },
];

export default tseslint.config(
  {
    ignores: [
      'dist',
      'coverage',
      'node_modules',
      'playwright-report',
      'test-results',
      'Assets',
      'public/assets/generated',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      ecmaVersion: 2023,
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: {
      reportUnusedDisableDirectives: 'error',
    },
    plugins: { local: localPlugin },
    rules: {
      'local/no-comments': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-console': 'error',
    },
  },
  {
    files: ['**/*.js'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    files: ['**/*.js'],
    rules: { '@typescript-eslint/explicit-module-boundary-types': 'off' },
  },
  {
    files: ['**/*.tsx'],
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: frameworkImportPaths,
          patterns: outerLayerImportPatterns(['application', 'infrastructure', 'presentation']),
        },
      ],
      'no-restricted-globals': ['error', ...browserApiGlobals],
    },
  },
  {
    files: ['src/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: frameworkImportPaths,
          patterns: outerLayerImportPatterns(['infrastructure', 'presentation']),
        },
      ],
      'no-restricted-globals': ['error', ...browserApiGlobals],
    },
  },
  {
    files: ['src/infrastructure/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: outerLayerImportPatterns(['presentation']) }],
    },
  },
  {
    files: ['src/presentation/phaser/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'Phaser code must never import React.' },
            { name: 'react-dom', message: 'Phaser code must never import React.' },
          ],
          patterns: [
            { group: ['**/react', '**/react/**'], message: 'Phaser code must never import React.' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/presentation/react/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'phaser', message: 'React code must never touch Phaser objects.' }],
          patterns: [
            {
              group: ['**/phaser/scenes', '**/phaser/scenes/**'],
              message: 'React code must only use the game factory and the event bridge.',
            },
          ],
        },
      ],
    },
  },
);
