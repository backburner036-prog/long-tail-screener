import { describe, expect, it } from 'vitest';
import { DEFAULT_TAB_ID, TABS, getTabById } from './tabs.ts';

describe('tabs', () => {
  it('id tab unik', () => {
    const ids = TABS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('tab awal = Screener, dan ada tab Backtester', () => {
    expect(DEFAULT_TAB_ID).toBe('screener');
    expect(TABS.map((t) => t.id)).toEqual(['screener', 'backtester']);
    expect(TABS.every((t) => t.label.length > 0)).toBe(true);
  });

  it('getTabById mengembalikan definisi untuk id yang dikenal', () => {
    expect(getTabById('backtester')?.label).toBe('Backtester');
    expect(getTabById('screener')?.id).toBe('screener');
  });

  it('getTabById untuk id tak dikenal / kosong → undefined (pemanggil fallback ke default)', () => {
    expect(getTabById('sizing')).toBeUndefined();
    expect(getTabById('')).toBeUndefined();
    expect(getTabById(undefined)).toBeUndefined();
    expect(getTabById(null)).toBeUndefined();
  });
});
