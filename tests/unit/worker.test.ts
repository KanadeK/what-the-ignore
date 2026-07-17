import { describe, expect, it, vi } from 'vitest';

import { analyzeProject } from '../../src/core';
import {
  ANALYSIS_WORKER_PROTOCOL_VERSION,
  createAnalyzeWorkerRequest,
  handleAnalysisWorkerRequest,
  isAnalysisWorkerResponse,
  type AnalysisWorkerResponse,
} from '../../src/workers';

const input = {
  sources: [{ path: '.gitignore', content: '*.log\n' }],
  paths: ['debug.log', 'src/index.ts'],
  now: '2026-07-15T00:00:00.000Z',
} as const;

describe('analysis worker protocol', () => {
  it('emits typed progress followed by a successful report', () => {
    const messages: AnalysisWorkerResponse[] = [];
    const request = createAnalyzeWorkerRequest('request-1', input);

    handleAnalysisWorkerRequest(request, (message) => messages.push(message), analyzeProject);

    expect(messages.map((message) => message.type)).toEqual([
      'progress',
      'progress',
      'progress',
      'success',
    ]);
    expect(messages.every(isAnalysisWorkerResponse)).toBe(true);
    expect(messages.at(-1)).toMatchObject({
      protocolVersion: ANALYSIS_WORKER_PROTOCOL_VERSION,
      type: 'success',
      requestId: 'request-1',
    });
  });

  it('serializes analyzer failures without throwing across the worker boundary', () => {
    const emit = vi.fn<(message: AnalysisWorkerResponse) => void>();

    handleAnalysisWorkerRequest(createAnalyzeWorkerRequest('request-2', input), emit, () => {
      throw new RangeError('bad clock');
    });

    const message = emit.mock.calls.at(-1)?.[0];
    expect(message?.type).toBe('error');
    if (message?.type !== 'error') {
      throw new Error('Expected an error response.');
    }
    expect(message.requestId).toBe('request-2');
    expect(message.error).toMatchObject({
      code: 'analysis-failed',
      name: 'RangeError',
      message: 'bad clock',
    });
  });

  it('rejects malformed requests deterministically', () => {
    const emit = vi.fn<(message: AnalysisWorkerResponse) => void>();

    handleAnalysisWorkerRequest({ type: 'analyze', requestId: 'broken' }, emit);

    expect(emit).toHaveBeenCalledOnce();
    const message = emit.mock.calls[0]?.[0];
    expect(message?.type).toBe('error');
    if (message?.type !== 'error') {
      throw new Error('Expected an invalid-request response.');
    }
    expect(message.requestId).toBe('broken');
    expect(message.error.code).toBe('invalid-request');
  });
});
