import { beforeEach, vi } from 'vitest';
import * as stub from './stubs/wasm';

globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
globalThis.URL.revokeObjectURL = vi.fn();

beforeEach(() => {
  Object.values(stub).forEach((value) => {
    if (vi.isMockFunction(value)) value.mockReset();
  });
});
