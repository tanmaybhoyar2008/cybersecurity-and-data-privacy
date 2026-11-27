import { detectPII } from '../engine/detector';
import { DetectionRuleConfig, ScanResult } from '../types';

export interface WorkerScanRequest {
  requestId: number;
  text: string;
  config: DetectionRuleConfig;
}

export type WorkerScanResponse =
  | {
      type: 'progress';
      requestId: number;
      percent: number;
    }
  | {
      type: 'result';
      requestId: number;
      result: ScanResult;
    }
  | {
      type: 'error';
      requestId: number;
      error: string;
    };

self.onmessage = (event: MessageEvent<WorkerScanRequest>) => {
  const { requestId, text, config } = event.data;

  try {
    const result = detectPII(text, config, {
      onProgress: (percent) => {
        const msg: WorkerScanResponse = {
          type: 'progress',
          requestId,
          percent,
        };
        self.postMessage(msg);
      },
    });

    const response: WorkerScanResponse = {
      type: 'result',
      requestId,
      result,
    };
    self.postMessage(response);
  } catch (err) {
    const response: WorkerScanResponse = {
      type: 'error',
      requestId,
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected Web Worker scanning failure.',
    };
    self.postMessage(response);
  }
};
