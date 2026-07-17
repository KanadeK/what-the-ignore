import { describe, expect, it } from 'vitest';

import { analyzeProject } from '../../src/core';
import { matcherCases, sourcesForCase } from '../fixtures/matcher-cases';

describe('gitignore matcher table', () => {
  it('contains at least sixty representative cases', () => {
    expect(matcherCases.length).toBeGreaterThanOrEqual(60);
  });

  it.each(matcherCases)('$name', (testCase) => {
    const report = analyzeProject({
      sources: sourcesForCase(testCase),
      paths: [testCase.path],
      now: '2026-01-01T00:00:00.000Z',
    });
    const result = report.paths.find((path) => path.path === testCase.path.replaceAll('\\', '/'));

    expect(result, `missing normalized result for ${testCase.path}`).toBeDefined();
    expect(result?.ignored).toBe(testCase.ignored);
  });
});

describe('match timeline', () => {
  it('retains every matching rule and marks only the final decision', () => {
    const report = analyzeProject({
      sources: [
        {
          path: '.gitignore',
          content: '*.log\n!important.log\nimportant.log\n!important.log',
        },
      ],
      paths: ['important.log'],
      now: 0,
    });
    const result = report.paths.find((path) => path.path === 'important.log');

    expect(result?.matchedRules.map((rule) => rule.raw)).toEqual([
      '*.log',
      '!important.log',
      'important.log',
      '!important.log',
    ]);
    expect(result?.matchedRules.map((rule) => rule.stateAfter)).toEqual([
      'ignored',
      'tracked',
      'ignored',
      'tracked',
    ]);
    expect(result?.matchedRules.map((rule) => rule.decisive)).toEqual([false, false, false, true]);
    expect(result?.ignored).toBe(false);
    expect(result?.ruleLine).toBe(4);
  });

  it('keeps the parent decision when a matching negation is blocked', () => {
    const report = analyzeProject({
      sources: [{ path: '.gitignore', content: 'generated/\n!generated/keep.ts' }],
      paths: ['generated/keep.ts'],
      now: 0,
    });
    const result = report.paths.find((path) => path.path === 'generated/keep.ts');

    expect(result?.ignored).toBe(true);
    expect(result?.decisiveRule?.raw).toBe('generated/');
    expect(result?.matchedRules.at(-1)).toMatchObject({
      raw: '!generated/keep.ts',
      blocked: true,
      stateAfter: 'ignored',
    });
    expect(result?.warnings.some((warning) => warning.code === 'blocked-negation')).toBe(true);
  });

  it('attributes ignored files to the last matching positive rule', () => {
    const report = analyzeProject({
      sources: [{ path: '.gitignore', content: '*\n.env*' }],
      paths: ['.env.local'],
      now: 0,
    });
    const result = report.paths.find((path) => path.path === '.env.local');

    expect(result).toMatchObject({
      ignored: true,
      ruleSource: '.gitignore',
      ruleLine: 2,
      decisiveRule: { raw: '.env*' },
    });
  });

  it('attributes a later positive rule after a negation', () => {
    const report = analyzeProject({
      sources: [{ path: '.gitignore', content: '*.log\n!important.log\nimportant.log' }],
      paths: ['important.log'],
      now: 0,
    });
    const result = report.paths.find((path) => path.path === 'important.log');

    expect(result).toMatchObject({
      ignored: true,
      ruleSource: '.gitignore',
      ruleLine: 3,
      decisiveRule: { raw: 'important.log', negated: false },
    });
  });

  it('attributes the deepest applicable source after root matches', () => {
    const report = analyzeProject({
      sources: [
        { path: '.gitignore', content: '*.log' },
        { path: 'packages/.gitignore', content: '!keep.log' },
      ],
      paths: ['packages/keep.log'],
      now: 0,
    });
    const result = report.paths.find((path) => path.path === 'packages/keep.log');

    expect(result).toMatchObject({
      ignored: false,
      ruleSource: 'packages/.gitignore',
      ruleLine: 1,
      decisiveRule: { raw: '!keep.log', negated: true },
    });
  });
});
