// What Stage 3's IDE windows type (src/level/ideScreens.js): data analysis in
// Python, queries in SQL, algorithms in Java. Lines that start with "> " are
// the program's output, printed rather than typed. Keep lines to 30
// characters: that's what fits in a window. No Phaser here: unit-tested.

export const SNIPPETS = Object.freeze({
  python: [
    [
      'import pandas as pd',
      'import numpy as np',
      '',
      'df = pd.read_csv("sales.csv")',
      'df = df.dropna()',
      'df["month"] = df.date.dt.month',
      'by_m = df.groupby("month")',
      'rev = by_m["revenue"].sum()',
      'print(rev.tail(3))',
      '> 10    182340.5',
      '> 11    201977.0',
      '> 12    243105.8',
    ],
    [
      '# churn model',
      'from sklearn.linear_model \\',
      '    import LogisticRegression',
      'X = df[["tenure", "spend"]]',
      'y = df["churned"]',
      'clf = LogisticRegression()',
      'clf.fit(X_tr, y_tr)',
      'acc = clf.score(X_te, y_te)',
      'print(f"accuracy: {acc:.2f}")',
      '> accuracy: 0.87',
    ],
    [
      'def top_k(items, k=3):',
      '    c = {}',
      '    for x in items:',
      '        c[x] = c.get(x, 0) + 1',
      '    return sorted(c,',
      '        key=c.get)[-k:]',
      '',
      'print(top_k(df.city))',
      "> ['Cork', 'Galway', 'Dublin']",
    ],
  ],
  sql: [
    [
      'SELECT region,',
      '       COUNT(*) AS orders,',
      '       AVG(total) AS avg_ticket',
      'FROM orders o',
      'JOIN customers c',
      '  ON c.id = o.customer_id',
      "WHERE o.year = 2026",
      'GROUP BY region',
      'ORDER BY orders DESC',
      'LIMIT 3;',
      '> region | orders | avg',
      '> Dublin |   4120 | 58.2',
      '> Cork   |   2311 | 51.9',
      '> Galway |   1874 | 49.4',
    ],
    [
      '-- monthly active users',
      'WITH active AS (',
      '  SELECT user_id,',
      "    DATE_TRUNC('month', ts) m",
      '  FROM events',
      ')',
      'SELECT m, COUNT(DISTINCT',
      '  user_id) AS mau',
      'FROM active',
      'GROUP BY m ORDER BY m;',
      '> 2026-10 | 8203',
      '> 2026-11 | 8431',
    ],
  ],
  java: [
    [
      'class Solution {',
      '  int[] twoSum(int[] a,int t){',
      '    Map<Integer, Integer> seen',
      '        = new HashMap<>();',
      '    for (int i = 0;',
      '         i < a.length; i++) {',
      '      int n = t - a[i];',
      '      if (seen.containsKey(n))',
      '        return new int[] {',
      '          seen.get(n), i };',
      '      seen.put(a[i], i);',
      '    }',
      '    return new int[0];',
      '  }',
      '}',
      '> [0, 1]  All tests passed',
    ],
    [
      '// O(log n)',
      'int search(int[] a, int x) {',
      '  int lo = 0;',
      '  int hi = a.length - 1;',
      '  while (lo <= hi) {',
      '    int mid = (lo + hi) >>> 1;',
      '    if (a[mid] == x)',
      '      return mid;',
      '    if (a[mid] < x)',
      '      lo = mid + 1;',
      '    else',
      '      hi = mid - 1;',
      '  }',
      '  return -1;',
      '}',
      '> 42 found at index 7',
    ],
  ],
});

// VS Code's dark theme, more or less.
export const COLORS = Object.freeze({
  keyword: '#569cd6', control: '#c586c0', string: '#ce9178', number: '#b5cea8',
  comment: '#6a9955', fn: '#dcdcaa', type: '#4ec9b0', name: '#9cdcfe', punct: '#d4d4d4',
});

const words = (s) => new Set(s.split(' '));
const LANG = {
  python: {
    comment: '#',
    keyword: words('def class import from as in not and or is None True False lambda with'),
    control: words('for if else elif return while try except yield'),
    types: words('int str float list dict set'),
  },
  sql: {
    comment: '--',
    keyword: words('SELECT FROM JOIN ON WHERE GROUP BY ORDER DESC ASC LIMIT AS WITH DISTINCT AND OR IN'),
    control: words(''),
    types: words(''),
  },
  java: {
    comment: '//',
    keyword: words('class public private static new int void boolean final'),
    control: words('for if else while return break continue'),
    types: words(''),
  },
};

const TOKEN = /("[^"]*"?|'[^']*'?)|(\d+(?:\.\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|(\s+)|(.)/g;

/** Splits a line of `lang` into coloured runs: [{ text, color }]. */
export function highlight(line, lang) {
  const L = LANG[lang];
  const out = [];
  const push = (text, kind) => {
    const color = COLORS[kind];
    const last = out[out.length - 1];
    if (last && last.color === color) last.text += text;
    else out.push({ text, color });
  };
  const at = line.indexOf(L.comment);
  const code = at >= 0 && !inString(line, at) ? line.slice(0, at) : line;
  const comment = code === line ? '' : line.slice(at);
  for (const m of code.matchAll(TOKEN)) {
    const [text, str, num, word, space] = m;
    if (str) push(text, 'string');
    else if (num) push(text, 'number');
    else if (word) {
      const next = code.slice(m.index + text.length).trimStart()[0];
      if (L.keyword.has(word) || (lang === 'sql' && L.keyword.has(word.toUpperCase()) && word === word.toUpperCase())) push(text, 'keyword');
      else if (L.control.has(word)) push(text, 'control');
      else if (next === '(') push(text, 'fn');
      else if (L.types.has(word) || /^[A-Z][a-z]/.test(word)) push(text, 'type');
      else push(text, 'name');
    } else if (space) push(text, 'punct');
    else push(text, 'punct');
  }
  if (comment) push(comment, 'comment');
  return out;
}

/** True if position `i` of `line` is inside a quoted string. */
function inString(line, i) {
  let q = null;
  for (let k = 0; k < i; k++) {
    const c = line[k];
    if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c;
  }
  return q !== null;
}
