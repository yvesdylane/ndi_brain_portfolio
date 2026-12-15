import { multiLine, oneLine } from './sanitize.js';

describe('sanitize', () => {
  it('turns a value into one clean line', () => {
    expect(oneLine('  Ada\r\nBcc: evil@example.com\u0000 ', 100)).toBe('Ada Bcc: evil@example.com');
    expect(oneLine('a b\tc', 100)).toBe('a b c');
    expect(oneLine(42, 10)).toBe('');
    expect(oneLine('éèêë', 2)).toBe('éè');
    expect(oneLine('👍🏾👩‍💻x', 2)).toBe('👍🏾👩‍💻');
  });

  it('keeps paragraphs in long text but nothing else invisible', () => {
    expect(multiLine('Hello\r\n\r\nWorld\u0007\u001b[31m', 100)).toBe('Hello\n\nWorld[31m');
    expect(multiLine('x'.repeat(50), 10)).toHaveLength(10);
  });
});
