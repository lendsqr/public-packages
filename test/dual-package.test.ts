import { describe, expect, it, vi } from 'vitest';

// The ESM and CommonJS builds each have their own copy of the error classes. Two module
// instances of src/errors stand in for the two builds.
const loadErrorsCopy = async () => {
  vi.resetModules();
  return import('../src/errors');
};

describe('instanceof across two copies of the SDK', () => {
  it('matches the class chain of an error from the other copy', async () => {
    const first = await loadErrorsCopy();
    const second = await loadErrorsCopy();
    expect(first.AdjutorError).not.toBe(second.AdjutorError);

    const error = new first.AdjutorConfigError('bad option');

    expect(error).toBeInstanceOf(second.AdjutorConfigError);
    expect(error).toBeInstanceOf(second.AdjutorError);
    expect(error).not.toBeInstanceOf(second.AdjutorApiError);
    expect(error).not.toBeInstanceOf(second.AdjutorTransportError);
  });
});
