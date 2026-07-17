import { describe, expect, it } from 'vitest';

import {
  normalizeProjectPath,
  normalizeProjectPaths,
  PathNormalizationError,
} from '../../src/core';

describe('normalizeProjectPath', () => {
  it.each([
    ['src\\app.ts', 'src/app.ts'],
    ['./src//app.ts', 'src/app.ts'],
    ['src/./app.ts', 'src/app.ts'],
    ['目录\\文件.ts', '目录/文件.ts'],
    ['build\\', 'build/'],
  ])('normalizes %s', (input, expected) => {
    expect(normalizeProjectPath(input)).toBe(expected);
  });

  it.each(['../secret', 'src/../../secret', 'src/../secret'])('rejects traversal %s', (input) => {
    expect(() => normalizeProjectPath(input)).toThrow(PathNormalizationError);
  });

  it.each(['/etc/passwd', 'C:\\Users\\name\\file', 'D:relative', '\\\\server\\share'])(
    'rejects absolute path %s',
    (input) => {
      expect(() => normalizeProjectPath(input)).toThrow(PathNormalizationError);
    },
  );

  it('does not trim legitimate filename spaces', () => {
    expect(normalizeProjectPath('docs/my file.txt')).toBe('docs/my file.txt');
    expect(normalizeProjectPath('docs/file ')).toBe('docs/file ');
  });
});

describe('normalizeProjectPaths', () => {
  it('de-duplicates slash variants and reports the duplicate', () => {
    const result = normalizeProjectPaths(['src\\app.ts', 'src/app.ts']);

    expect(result.paths.map((path) => path.path)).toEqual(['src/', 'src/app.ts']);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]?.code).toBe('duplicate-path');
  });

  it('infers every missing parent in deterministic order', () => {
    const result = normalizeProjectPaths(['packages/app/src/index.ts']);

    expect(result.paths).toEqual([
      { path: 'packages/', kind: 'directory', inferred: true },
      { path: 'packages/app/', kind: 'directory', inferred: true },
      { path: 'packages/app/src/', kind: 'directory', inferred: true },
      { path: 'packages/app/src/index.ts', kind: 'file', inferred: false },
    ]);
  });

  it('promotes an ambiguous extensionless ancestor to a directory', () => {
    const result = normalizeProjectPaths(['tools', 'tools/build.ts']);

    expect(result.paths).toContainEqual({ path: 'tools/', kind: 'directory', inferred: false });
    expect(result.paths.some((path) => path.path === 'tools')).toBe(false);
  });

  it('preserves valid inputs while reporting invalid ones', () => {
    const result = normalizeProjectPaths(['ok.txt', '../outside', '']);

    expect(result.paths).toEqual([{ path: 'ok.txt', kind: 'file', inferred: false }]);
    expect(result.issues.map((issue) => issue.code)).toEqual(['path-traversal', 'empty-path']);
  });
});
