import { describe, expect, it } from 'vitest';

import { parseGitignoreSource } from '../../src/core';

describe('parseGitignoreSource', () => {
  it('retains display text and classifies comments, escapes, and blank lines', () => {
    const parsed = parseGitignoreSource({
      path: '.gitignore',
      content: '# comment\n\\#literal\n!keep.txt\n\\!literal\n\n',
    });

    expect(parsed.rules.map((rule) => [rule.line, rule.raw, rule.kind, rule.negated])).toEqual([
      [1, '# comment', 'comment', false],
      [2, '\\#literal', 'pattern', false],
      [3, '!keep.txt', 'pattern', true],
      [4, '\\!literal', 'pattern', false],
      [5, '', 'blank', false],
      [6, '', 'blank', false],
    ]);
  });

  it('records source-relative and glob metadata', () => {
    const parsed = parseGitignoreSource({
      path: 'packages/app/.gitignore',
      content: '/dist/\n*.log\nsrc/generated/*',
    });

    expect(parsed.directory).toBe('packages/app');
    expect(parsed.rules[0]).toMatchObject({
      anchored: true,
      directoryOnly: true,
      containsSlash: false,
    });
    expect(parsed.rules[1]).toMatchObject({
      anchored: false,
      directoryOnly: false,
      containsSlash: false,
    });
    expect(parsed.rules[2]).toMatchObject({
      anchored: false,
      directoryOnly: false,
      containsSlash: true,
    });
  });

  it('distinguishes discarded and escaped trailing spaces', () => {
    const parsed = parseGitignoreSource({
      path: '.gitignore',
      content: 'plain  \nescaped\\ ',
    });

    expect(parsed.rules[0]).toMatchObject({ trailingSpaceCount: 2, escapedTrailingSpace: false });
    expect(parsed.rules[1]).toMatchObject({ trailingSpaceCount: 1, escapedTrailingSpace: true });
  });

  it('treats whitespace-only lines as blank after Git trailing-space processing', () => {
    const parsed = parseGitignoreSource({ path: '.gitignore', content: '   ' });
    expect(parsed.rules[0]?.kind).toBe('blank');
  });

  it('rejects sources that are not named .gitignore', () => {
    expect(() => parseGitignoreSource({ path: 'ignore.txt', content: '*.log' })).toThrow(
      'must be named .gitignore',
    );
  });
});
