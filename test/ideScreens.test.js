import { describe, expect, it } from 'vitest';
import { COLORS, highlight, SNIPPETS } from '../src/level/codeSnippets.js';

describe("Stage 3's IDE windows", () => {
  it('every line fits in a window', () => {
    for (const files of Object.values(SNIPPETS)) {
      for (const file of files) for (const line of file) expect(line.length, line).toBeLessThanOrEqual(31);
    }
  });

  it('highlighting keeps the line exactly as written', () => {
    for (const [lang, files] of Object.entries(SNIPPETS)) {
      for (const file of files) {
        for (const line of file.filter((l) => !l.startsWith('> '))) {
          expect(highlight(line, lang).map((t) => t.text).join('')).toBe(line);
        }
      }
    }
  });

  it('colours keywords, strings, calls and comments', () => {
    const py = highlight('df = pd.read_csv("x.csv")  # load', 'python');
    const color = (text) => py.find((t) => t.text.includes(text))?.color;
    expect(color('read_csv')).toBe(COLORS.fn);
    expect(color('"x.csv"')).toBe(COLORS.string);
    expect(color('# load')).toBe(COLORS.comment);
    expect(highlight('SELECT region', 'sql')[0]).toEqual({ text: 'SELECT', color: COLORS.keyword });
    expect(highlight('return -1;', 'java')[0].color).toBe(COLORS.control);
  });
});
