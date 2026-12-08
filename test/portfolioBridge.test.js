import { describe, expect, it } from 'vitest';
import { portfolioOrigin, PORTFOLIO_ORIGINS } from '../src/systems/portfolioBridge.js';

// A fake window: `embedded` decides whether parent !== self.
const fakeWin = ({ embedded = true, ancestor, referrer = '' } = {}) => {
  const win = { location: { ancestorOrigins: ancestor ? [ancestor] : undefined }, document: { referrer } };
  win.parent = embedded ? {} : win;
  return win;
};

describe('portfolioOrigin', () => {
  it('is null when the game is not in an iframe', () => {
    expect(portfolioOrigin(fakeWin({ embedded: false, ancestor: 'https://jessicalopes.eu' }))).toBeNull();
  });

  it('accepts the portfolio (ancestorOrigins or referrer)', () => {
    expect(portfolioOrigin(fakeWin({ ancestor: 'https://jessicalopes.eu' }))).toBe('https://jessicalopes.eu');
    expect(portfolioOrigin(fakeWin({ referrer: 'https://jessicalopes.eu/#game' }))).toBe('https://jessicalopes.eu');
  });

  it('ignores any other site embedding the game', () => {
    expect(portfolioOrigin(fakeWin({ ancestor: 'https://evil.example' }))).toBeNull();
    expect(portfolioOrigin(fakeWin({ referrer: 'not a url' }))).toBeNull();
    expect(portfolioOrigin(fakeWin({}))).toBeNull();
  });

  it('lists only https origins besides localhost', () => {
    for (const o of PORTFOLIO_ORIGINS) expect(o.startsWith('https://') || o.startsWith('http://localhost:')).toBe(true);
  });
});
