import { describe, expect, it } from 'vitest';
import { withoutMidExtension } from '../../src/setup/files';

describe('withoutMidExtension', () => {
  it('drops .mid in any case', () => {
    expect(withoutMidExtension('Groove.MID')).toBe('Groove');
  });

  it('drops .midi', () => {
    expect(withoutMidExtension('groove.midi')).toBe('groove');
  });

  it('leaves another name alone', () => {
    expect(withoutMidExtension('groove.txt')).toBe('groove.txt');
  });
});
