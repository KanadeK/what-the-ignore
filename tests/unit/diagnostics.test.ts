import { describe, expect, it } from 'vitest';

import { analyzeProject } from '../../src/core';

describe('rule diagnostics', () => {
  const report = analyzeProject({
    sources: [
      {
        path: '.gitignore',
        content:
          '# heading\n\n*.log\n!important.log\nmissing.tmp\ngenerated/\n!generated/keep.ts\n*',
      },
    ],
    paths: ['debug.log', 'important.log', 'generated/keep.ts', 'README.md'],
    now: '2026-02-03T04:05:06Z',
  });

  it('assigns deterministic statuses', () => {
    const byRaw = new Map(report.rules.map((rule) => [rule.raw, rule]));

    expect(byRaw.get('# heading')?.status).toBe('Comment');
    expect(byRaw.get('')?.status).toBe('Blank');
    expect(byRaw.get('missing.tmp')?.status).toBe('Unmatched');
    expect(byRaw.get('!generated/keep.ts')?.status).toBe('Blocked negation');
    expect(byRaw.get('*')?.status).toBe('Broad rule');
    expect(byRaw.get('*')?.statuses).toContain('Active');
    expect(byRaw.get('*.log')?.statuses).toContain('Matched');
  });

  it('reports blocked negations with copyable parent rules', () => {
    const warning = report.warnings.find((item) => item.code === 'blocked-negation');

    expect(warning).toMatchObject({
      source: '.gitignore',
      line: 7,
      suggestedRule: '!generated/',
      suggestedSource: '.gitignore',
    });
    expect(warning?.paths).toContain('generated/keep.ts');
  });

  it('reports broad patterns as informational', () => {
    expect(report.warnings.find((item) => item.code === 'broad-rule')).toMatchObject({
      severity: 'info',
      source: '.gitignore',
      line: 8,
    });
  });
});

describe('sensitive path diagnostics', () => {
  it('warns for unignored secret-looking filenames without reading contents', () => {
    const report = analyzeProject({
      sources: [{ path: '.gitignore', content: 'dist/' }],
      paths: ['.env.local', 'keys/private.pem', '.env.example'],
      now: 0,
    });

    expect(report.warnings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'sensitive-path-unignored',
          paths: ['.env.local'],
          suggestedRule: '.env*',
        }),
        expect.objectContaining({
          code: 'sensitive-path-unignored',
          paths: ['keys/private.pem'],
          suggestedRule: '*.pem',
        }),
      ]),
    );
    expect(report.warnings.some((warning) => warning.paths.includes('.env.example'))).toBe(false);
  });

  it('distinguishes a sensitive path restored by negation', () => {
    const report = analyzeProject({
      sources: [{ path: '.gitignore', content: '.env*\n!.env.local' }],
      paths: ['.env.local'],
      now: 0,
    });

    expect(report.warnings).toContainEqual(
      expect.objectContaining({ code: 'sensitive-path-reincluded', source: '.gitignore', line: 2 }),
    );
  });
});

describe('stable report contract', () => {
  it('uses the injected timestamp and stable top-level schema', () => {
    const report = analyzeProject({
      sources: [{ path: '.gitignore', content: '*.log' }],
      paths: ['debug.log'],
      now: '2026-01-02T03:04:05.000Z',
    });

    expect(report.schemaVersion).toBe('1.0.0');
    expect(report.generatedAt).toBe('2026-01-02T03:04:05.000Z');
    expect(Object.keys(report)).toEqual([
      'schemaVersion',
      'generatedAt',
      'summary',
      'sources',
      'rules',
      'paths',
      'warnings',
      'inputIssues',
    ]);
  });
});
