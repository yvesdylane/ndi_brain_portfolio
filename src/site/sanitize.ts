/** True for ASCII control characters (line breaks, tabs, NUL, DEL…) and Unicode line/paragraph separators. */
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/** The first `max` user-perceived characters (an emoji or accented letter is never split). */
function clip(s: string, max: number): string {
  if (max === Infinity) return s;
  let n = 0;
  let end = 0;
  for (const { segment, index } of graphemes.segment(s)) {
    if (n++ === max) break;
    end = index + segment.length;
  }
  return s.slice(0, end);
}

const isControl = (c: number) => c < 0x20 || c === 0x7f || c === 0x2028 || c === 0x2029;

/**
 * A single-line value from a form: control characters and line breaks become
 * spaces, runs of spaces collapse, ends are trimmed, and the length is bounded.
 * Stops header injection in emails and junk in titles.
 */
export function oneLine(value: unknown, max = Infinity): string {
  const s = typeof value === 'string' ? value : '';
  let out = '';
  for (const ch of s) out += isControl(ch.codePointAt(0)!) ? ' ' : ch;
  return clip(out.replace(/\s+/g, ' ').trim(), max);
}

/** A multi-line value: keeps line breaks and tabs, drops other control characters, bounds the length. */
export function multiLine(value: unknown, max = Infinity): string {
  const s = typeof value === 'string' ? value.replace(/\r\n?/g, '\n') : '';
  let out = '';
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (ch === '\n' || ch === '\t' || !isControl(c)) out += ch;
  }
  return clip(out.trim(), max);
}
