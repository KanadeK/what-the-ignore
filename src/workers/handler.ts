import { analyzeProject } from '../core/analysis';
import type { AnalysisReport, AnalyzeProjectInput } from '../types';
import {
  ANALYSIS_WORKER_PROTOCOL_VERSION,
  isAnalyzeWorkerRequest,
  requestIdFromUnknown,
  serializeAnalysisError,
  type AnalysisWorkerResponse,
} from './protocol';

export type AnalysisFunction = (input: AnalyzeProjectInput) => AnalysisReport;
export type AnalysisWorkerEmitter = (message: AnalysisWorkerResponse) => void;

/** Pure worker boundary, with dependency injection for deterministic unit tests. */
export function handleAnalysisWorkerRequest(
  value: unknown,
  emit: AnalysisWorkerEmitter,
  analyze: AnalysisFunction = analyzeProject,
): void {
  if (!isAnalyzeWorkerRequest(value)) {
    emit({
      protocolVersion: ANALYSIS_WORKER_PROTOCOL_VERSION,
      type: 'error',
      requestId: requestIdFromUnknown(value),
      error: serializeAnalysisError(
        new TypeError('The worker received an invalid analysis request.'),
        'invalid-request',
      ),
    });
    return;
  }

  const total = value.input.paths.length;
  emit({
    protocolVersion: ANALYSIS_WORKER_PROTOCOL_VERSION,
    type: 'progress',
    requestId: value.requestId,
    progress: { phase: 'queued', completed: 0, total },
  });
  emit({
    protocolVersion: ANALYSIS_WORKER_PROTOCOL_VERSION,
    type: 'progress',
    requestId: value.requestId,
    progress: { phase: 'analyzing', completed: 0, total },
  });

  try {
    const report = analyze(value.input);
    emit({
      protocolVersion: ANALYSIS_WORKER_PROTOCOL_VERSION,
      type: 'progress',
      requestId: value.requestId,
      progress: { phase: 'complete', completed: total, total },
    });
    emit({
      protocolVersion: ANALYSIS_WORKER_PROTOCOL_VERSION,
      type: 'success',
      requestId: value.requestId,
      report,
    });
  } catch (error: unknown) {
    emit({
      protocolVersion: ANALYSIS_WORKER_PROTOCOL_VERSION,
      type: 'error',
      requestId: value.requestId,
      error: serializeAnalysisError(error, 'analysis-failed'),
    });
  }
}
