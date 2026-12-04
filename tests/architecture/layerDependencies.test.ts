import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const sourceRoot = resolve(import.meta.dirname, '..', '..', 'src');

const listSourceFiles = (directory: string): string[] =>
  readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) return listSourceFiles(path);
    return /\.(ts|tsx)$/.test(entry) ? [path] : [];
  });

const IMPORT_PATTERN =
  /(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g;

const importsOf = (file: string): string[] =>
  [...readFileSync(file, 'utf8').matchAll(IMPORT_PATTERN)].map(
    (match) => match[1] ?? match[2] ?? match[3] ?? '',
  );

const layerOf = (file: string): string => relative(sourceRoot, file).split(sep)[0] ?? '';

const resolvedLayerOf = (file: string, specifier: string): string | null => {
  if (!specifier.startsWith('.')) return null;
  const target = resolve(file, '..', specifier);
  return target.startsWith(sourceRoot) ? layerOf(target) : null;
};

const FORBIDDEN_LAYERS: Readonly<Record<string, readonly string[]>> = {
  domain: ['application', 'infrastructure', 'presentation'],
  application: ['infrastructure', 'presentation'],
  infrastructure: ['presentation'],
};

const FRAMEWORK_PACKAGES = ['phaser', 'react', 'react-dom'];

const BROWSER_GLOBALS = /\b(window|document|localStorage|sessionStorage|navigator|fetch)\b\s*[.(]/;

const innerLayerFiles = listSourceFiles(sourceRoot).filter((file) =>
  ['domain', 'application'].includes(layerOf(file)),
);

describe('clean architecture dependency rule', () => {
  it('finds source files to check', () => {
    expect(innerLayerFiles.length).toBeGreaterThan(0);
  });

  it.each(listSourceFiles(sourceRoot).map((file) => [relative(sourceRoot, file), file]))(
    '%s only depends inwards',
    (_name, file) => {
      const forbidden = FORBIDDEN_LAYERS[layerOf(file)] ?? [];
      const violations = importsOf(file).filter((specifier) => {
        const targetLayer = resolvedLayerOf(file, specifier);
        return targetLayer !== null && forbidden.includes(targetLayer);
      });
      expect(violations).toEqual([]);
    },
  );

  it.each(innerLayerFiles.map((file) => [relative(sourceRoot, file), file]))(
    '%s stays free of frameworks and browser APIs',
    (_name, file) => {
      const frameworkImports = importsOf(file).filter((specifier) =>
        FRAMEWORK_PACKAGES.some((pkg) => specifier === pkg || specifier.startsWith(`${pkg}/`)),
      );
      expect(frameworkImports).toEqual([]);
      expect(readFileSync(file, 'utf8')).not.toMatch(BROWSER_GLOBALS);
    },
  );
});
