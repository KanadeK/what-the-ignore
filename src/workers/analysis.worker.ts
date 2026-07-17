/// <reference lib="webworker" />

import { handleAnalysisWorkerRequest } from './handler';

const workerScope = self as unknown as DedicatedWorkerGlobalScope;

workerScope.addEventListener('message', (event: MessageEvent<unknown>) => {
  handleAnalysisWorkerRequest(event.data, (message) => {
    workerScope.postMessage(message);
  });
});

export {};
