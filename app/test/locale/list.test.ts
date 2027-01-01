import { describe, expect, it } from 'vitest';
import { listed, listedFiles } from '../../src/locale/list';

describe('listed', () => {
  it('lists items in English as a comma list', () => {
    expect(listed('en', ['a.mid', 'b.mid', 'c.mid'])).toBe('a.mid, b.mid, c.mid');
  });

  it('lists items in the words of the locale', () => {
    expect(listed('ja', ['a', 'b'])).toBe(new Intl.ListFormat('ja', { style: 'short', type: 'unit' }).format(['a', 'b']));
  });
});

describe('listedFiles', () => {
  const names = (count: number) => Array.from({ length: count }, (_, i) => `${i + 1}.mid`);

  it('names ten files', () => {
    expect(listedFiles('en', names(10))).toBe('1.mid, 2.mid, 3.mid, 4.mid, 5.mid, 6.mid, 7.mid, 8.mid, 9.mid, 10.mid');
  });

  it('names the first ten of more files and says how many more there are', () => {
    expect(listedFiles('en', names(50))).toBe('1.mid, 2.mid, 3.mid, 4.mid, 5.mid, 6.mid, 7.mid, 8.mid, 9.mid, 10.mid, +40');
  });
});
