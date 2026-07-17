import { describe, expect, it, vi } from 'vitest';

import { analyzeProject } from '../../src/core';
import {
  copyText,
  exportJson,
  exportMarkdown,
  REDACTED_ABSOLUTE_INPUT,
  sanitizeDownloadName,
} from '../../src/core/export';

function report() {
  return analyzeProject({
    sources: [{ path: '.gitignore', content: '*\n!important.log\nold-cache/\n' }],
    paths: ['important.log', 'debug.log', 'C:\\Users\\alice\\private.key'],
    now: '2026-07-15T00:00:00.000Z',
  });
}

describe('report exports', () => {
  it('uses schema v1, is deterministic, and omits the project by default', () => {
    const first = exportJson(report());
    const second = exportJson(report());

    expect(first).toBe(second);
    expect(JSON.parse(first) as unknown).toMatchObject({
      schemaVersion: '1.0.0',
      generatedAt: '2026-07-15T00:00:00.000Z',
    });
    expect(JSON.parse(first) as unknown).not.toHaveProperty('project');
  });

  it('includes only a sanitized project basename when explicitly requested', () => {
    const json = exportJson(report(), {
      includeProjectName: true,
      projectName: 'C:\\Users\\alice\\what-the-ignore',
    });

    expect(JSON.parse(json) as unknown).toMatchObject({ project: 'what-the-ignore' });
    expect(json).not.toContain('Users');
    expect(json).not.toContain('alice');
  });

  it('redacts rejected absolute inputs in JSON and Markdown', () => {
    const json = exportJson(report());
    const markdown = exportMarkdown(report());

    expect(json).toContain(REDACTED_ABSOLUTE_INPUT);
    expect(markdown).toContain(REDACTED_ABSOLUTE_INPUT);
    expect(json).not.toContain('C:\\\\Users');
    expect(markdown).not.toContain('alice');
    expect(markdown).toContain('## Blocked negations');
    expect(markdown).toContain('## Unmatched rules');
    expect(markdown).toContain('## Broad rules');
  });

  it('copies through the browser clipboard API', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    try {
      await copyText('local report');
      expect(writeText).toHaveBeenCalledWith('local report');
    } finally {
      if (original === undefined) {
        Reflect.deleteProperty(navigator, 'clipboard');
      } else {
        Object.defineProperty(navigator, 'clipboard', original);
      }
    }
  });

  it('removes path segments and invalid filename characters', () => {
    expect(sanitizeDownloadName('C:\\private\\report?.json')).toBe('report-.json');
  });
});
