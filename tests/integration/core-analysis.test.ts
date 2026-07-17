/// <reference types="node" />
// @vitest-environment node

import { describe, expect, it } from 'vitest';

import { analyzeProject } from '../../src/core';

describe('core project analysis integration', () => {
  it('orders ignore sources by directory depth rather than caller order', () => {
    const report = analyzeProject({
      sources: [
        { path: 'packages/app/.gitignore', content: '!keep.log' },
        { path: '.gitignore', content: '*.log' },
        { path: 'packages/.gitignore', content: '*.tmp' },
      ],
      paths: ['packages/app/keep.log', 'packages/app/cache.tmp'],
      now: 0,
    });

    expect(report.sources.map((source) => source.path)).toEqual([
      '.gitignore',
      'packages/.gitignore',
      'packages/app/.gitignore',
    ]);
    expect(report.paths.find((path) => path.path === 'packages/app/keep.log')).toMatchObject({
      ignored: false,
      ruleSource: 'packages/app/.gitignore',
      ruleLine: 1,
    });
    expect(report.paths.find((path) => path.path === 'packages/app/cache.tmp')).toMatchObject({
      ignored: true,
      ruleSource: 'packages/.gitignore',
      ruleLine: 1,
    });
  });

  it('does not read an ignore source whose own directory is excluded', () => {
    const report = analyzeProject({
      sources: [
        { path: '.gitignore', content: 'vendor/' },
        { path: 'vendor/.gitignore', content: '!keep.js' },
      ],
      paths: ['vendor/keep.js'],
      now: 0,
    });
    const file = report.paths.find((path) => path.path === 'vendor/keep.js');

    expect(file?.ignored).toBe(true);
    expect(file?.decisiveRule).toMatchObject({ source: '.gitignore', raw: 'vendor/' });
    expect(file?.matchedRules.map((match) => match.source)).toEqual(['.gitignore']);
  });

  it('normalizes Windows paths, de-duplicates them, and analyzes inferred parents', () => {
    const report = analyzeProject({
      sources: [{ path: '.gitignore', content: 'dist/' }],
      paths: ['packages\\app\\dist\\index.js', 'packages/app/dist/index.js'],
      now: 0,
    });

    expect(report.paths.map((path) => path.path)).toEqual([
      'packages/',
      'packages/app/',
      'packages/app/dist/',
      'packages/app/dist/index.js',
    ]);
    expect(report.paths.filter((path) => path.ignored).map((path) => path.path)).toEqual([
      'packages/app/dist/',
      'packages/app/dist/index.js',
    ]);
    expect(report.inputIssues).toContainEqual(
      expect.objectContaining({ code: 'duplicate-path', input: 'packages/app/dist/index.js' }),
    );
  });

  it('keeps valid paths when unsafe inputs are rejected', () => {
    const report = analyzeProject({
      sources: [{ path: '.gitignore', content: '*.tmp' }],
      paths: ['safe.txt', '../outside.txt', 'C:\\private.txt', '/absolute.txt'],
      now: 0,
    });

    expect(report.paths.map((path) => path.path)).toEqual(['safe.txt']);
    expect(report.inputIssues.map((issue) => issue.code)).toEqual([
      'path-traversal',
      'absolute-path',
      'absolute-path',
    ]);
  });

  it('records invalid and duplicate ignore sources without discarding valid sources', () => {
    const report = analyzeProject({
      sources: [
        { path: '.gitignore', content: '*.log' },
        { path: './.gitignore', content: '*.tmp' },
        { path: 'rules.txt', content: '*.tmp' },
      ],
      paths: ['debug.log'],
      now: 0,
    });

    expect(report.sources).toHaveLength(1);
    expect(report.paths.find((path) => path.path === 'debug.log')?.ignored).toBe(true);
    expect(report.inputIssues.map((issue) => issue.code)).toEqual([
      'duplicate-source',
      'invalid-source-path',
    ]);
  });

  it('serializes to an absolute-path-free stable JSON value', () => {
    const report = analyzeProject({
      sources: [{ path: 'src/.gitignore', content: 'generated/' }],
      paths: ['src/generated/client.ts'],
      now: '2026-06-01T12:00:00Z',
    });
    const serialized = JSON.stringify(report);

    expect(serialized).toContain('"schemaVersion":"1.0.0"');
    expect(serialized).toContain('"generatedAt":"2026-06-01T12:00:00.000Z"');
    expect(serialized).not.toContain(process.cwd().replaceAll('\\', '/'));
    expect(JSON.parse(serialized)).toEqual(report);
  });
});
