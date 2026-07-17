import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useAnalysis } from '../../src/hooks';
import { sampleProject } from '../../src/samples';

describe('useAnalysis worker fallback', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('completes with the synchronous fallback when Worker is unavailable', async () => {
    vi.stubGlobal('Worker', undefined);
    const input = { sources: sampleProject.sources, paths: sampleProject.paths };
    const { result } = renderHook(() => useAnalysis(input));

    await waitFor(() => {
      expect(result.current.status).toBe('complete');
    });

    expect(result.current.progress).toBe(100);
    expect(result.current.error).toBeNull();
    expect(result.current.fallbackUsed).toBe(true);
    const report = result.current.report;
    if (report === null) {
      throw new Error('Expected the fallback to produce a report.');
    }
    const statusOf = (path: string): boolean | undefined =>
      report.paths.find((entry) => entry.path === path)?.ignored;

    expect(statusOf('node_modules/example/index.js')).toBe(true);
    expect(statusOf('.env.local')).toBe(true);
    expect(statusOf('.env.example')).toBe(false);
    expect(statusOf('debug.log')).toBe(true);
    expect(statusOf('important.log')).toBe(false);
    expect(statusOf('src/generated/keep.ts')).toBe(true);
    expect(
      report.paths
        .find((path) => path.path === sampleProject.selectedPath)
        ?.warnings.some((warning) => warning.code === 'blocked-negation'),
    ).toBe(true);
    expect(report.rules.find((rule) => rule.raw === 'old-cache/')?.statuses).toContain('Unmatched');
    expect(report.rules.find((rule) => rule.raw === '*')?.statuses).toContain('Broad rule');
  });

  it('surfaces fallback errors and preserves the ability to rerun', async () => {
    vi.stubGlobal('Worker', undefined);
    const input = {
      sources: sampleProject.sources,
      paths: sampleProject.paths,
      now: 'not-a-date',
    };
    const { result } = renderHook(() => useAnalysis(input));

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });

    expect(result.current.error).toContain('valid date');
    expect(result.current.errorCode).toBe('analysis-failed');
    expect(result.current.rerun).toEqual(expect.any(Function));
  });

  it('does not synchronously analyze a large input when Worker is unavailable', async () => {
    vi.stubGlobal('Worker', undefined);
    const input = {
      sources: sampleProject.sources,
      paths: Array.from({ length: 5_001 }, (_, index) => `generated/file-${String(index)}.ts`),
    };
    const { result } = renderHook(() => useAnalysis(input));

    await waitFor(() => {
      expect(result.current.status).toBe('error');
    });

    expect(result.current.report).toBeNull();
    expect(result.current.fallbackUsed).toBe(true);
    expect(result.current.errorCode).toBe('worker-unavailable-large-input');
  });
});
