/** @file `comlink` cannot restart a dead worker, give up a batch or fall back to the main thread, which is what this does. */

import type { BatchResult } from './batch';
import { answerHere, type Answer, type WorkerReply, type WorkerRequest } from './workerProtocol';
import type { EnginePair } from '../../engine/enginePair';
import type { LoadedFile } from '../../setup/files';
import type { Advised, ChannelScope, EngineId, LoadMidiremap, MissingDrums, Overrides, Unrecognized } from '../../engine/midiremap';

/** Converts a batch of files, and advises on their source, off the main thread where it can. */
export interface Converter {
  /** Rejects with `signal.reason` when `signal` aborts before the batch is delivered. */
  convert(
    files: LoadedFile[],
    pair: EnginePair,
    ov: Overrides | undefined,
    channel: ChannelScope,
    missing: MissingDrums,
    unrecognized: Unrecognized,
    signal?: AbortSignal,
  ): Promise<BatchResult>;
  /** The advice for the hits of `files` a conversion with `channel` reads, converted from `source` to `target`. */
  advice(files: LoadedFile[], channel: ChannelScope, source: EngineId, target: EngineId | null): Promise<Advised>;
}

type MakeWorker = () => Worker;

type WorkerState
  = | { kind: 'unstarted' }
    | { kind: 'running'; worker: Worker; answered: boolean }
    | { kind: 'unavailable' };

interface Pending {
  request: WorkerRequest;
  resolve: (answer: Answer) => void;
  reject: (error: unknown) => void;
}

type AnswerTo<K extends WorkerRequest['kind']> = Extract<Answer, { kind: K }>;

function moduleWorker(): Worker {
  return new Worker(new URL('./convertWorker.ts', import.meta.url), { type: 'module' });
}

/**
 * Converts batches in a Web Worker so the page stays responsive, on the module `load`
 * yields when it has to use the main thread. Advice goes the same way, as batches that are
 * never stopped.
 *
 * A worker that dies after it has answered a batch is replaced, and the batches it left
 * go to the new worker. One that dies before answering anything, or cannot be created,
 * ends the use of workers: those batches and all later ones run on the main thread. A
 * batch the worker could not convert is rejected, since the main thread would fail the
 * same way.
 *
 * Aborting a batch ends the worker converting it, the only way to stop a conversion
 * that is running; the other pending batches move to a new worker.
 */
export function createConverter(load: LoadMidiremap, makeWorker: MakeWorker = moduleWorker): Converter {
  let state: WorkerState = { kind: 'unstarted' };
  let nextId = 0;
  const pending = new Map<number, Pending>();

  const retire = (next: WorkerState) => {
    if (state.kind === 'running') state.worker.terminate();
    state = next;
    const left = [...pending.values()];
    pending.clear();
    left.forEach(submit);
  };

  const connect = (): Worker | null => {
    if (state.kind === 'running') return state.worker;
    if (state.kind === 'unavailable') return null;
    let worker: Worker;
    try {
      worker = makeWorker();
    } catch {
      state = { kind: 'unavailable' };
      return null;
    }
    const running: WorkerState = { kind: 'running', worker, answered: false };
    const died = () => {
      if (state === running) retire(running.answered ? { kind: 'unstarted' } : { kind: 'unavailable' });
    };
    worker.onmessage = (e: MessageEvent<WorkerReply>) => {
      running.answered = true;
      const reply = e.data;
      const p = pending.get(reply.id);
      pending.delete(reply.id);
      if (!p) return;
      if ('error' in reply) p.reject(reply.error);
      else p.resolve(reply.answer);
    };
    worker.onerror = died;
    worker.onmessageerror = died;
    state = running;
    return worker;
  };

  function submit(p: Pending) {
    const worker = connect();
    if (!worker) {
      void answerHere(load, p.request).then(p.resolve, p.reject);
      return;
    }
    pending.set(p.request.id, p);
    worker.postMessage(p.request);
  }

  function ask<K extends WorkerRequest['kind']>(
    request: Extract<WorkerRequest, { kind: K }>,
    signal?: AbortSignal,
  ): Promise<AnswerTo<K>> {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(signal.reason);
        return;
      }
      signal?.addEventListener(
        'abort',
        () => {
          reject(signal.reason);
          if (pending.delete(request.id)) retire({ kind: 'unstarted' });
        },
        { once: true },
      );
      const answered = (answer: Answer) => {
        if (answer.kind === request.kind) resolve(answer as AnswerTo<K>);
        else reject(new Error(`request ${request.kind} was answered as ${answer.kind}`));
      };
      submit({ request, resolve: answered, reject });
    });
  }

  return {
    async convert(files, pair, ov, channel, missing, unrecognized, signal) {
      const answer = await ask({ kind: 'convert', id: nextId++, files, pair, ov, channel, missing, unrecognized }, signal);
      return answer.result;
    },
    async advice(files, channel, source, target) {
      const answer = await ask({ kind: 'advice', id: nextId++, files, channel, source, target });
      return answer.advised;
    },
  };
}
