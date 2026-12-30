import { readChoice, writeChoice } from '../../src/locale/languageChoice';

describe('the raw stored language choice', () => {
  it('reads nothing before a choice is written', () => {
    expect(readChoice()).toBeNull();
  });

  it('reads back the code that was written', () => {
    writeChoice('pl');
    expect(readChoice()).toBe('pl');
  });

  it('returns a stored code as it is, without checking it against any locale', () => {
    writeChoice('xx');
    expect(readChoice()).toBe('xx');
  });
});
