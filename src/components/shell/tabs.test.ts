import { describe, expect, it } from 'vitest';
import { DEFAULT_TAB_ID, TABS, getTabById } from './tabs.tsx';

describe('tabs', () => {
  it('id tab unik', () => {
    const ids = TABS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('tab awal = Screener, dan ada tab Backtester + Sizing & Risiko (R1)', () => {
    expect(DEFAULT_TAB_ID).toBe('screener');
    expect(TABS.map((t) => t.id)).toEqual([
      'screener',
      'backtester',
      'sizing',
    ]);
    expect(TABS.every((t) => t.label.length > 0)).toBe(true);
    expect(getTabById('sizing')?.label).toBe('Sizing & Risiko');
  });

  it('setiap tab punya komponen (F-T5B-1: render konten dari konfigurasi)', () => {
    expect(TABS.every((t) => typeof t.komponen === 'function')).toBe(true);
  });

  it('getTabById mengembalikan definisi untuk id yang dikenal', () => {
    expect(getTabById('backtester')?.label).toBe('Backtester');
    expect(getTabById('screener')?.id).toBe('screener');
    expect(getTabById('sizing')?.id).toBe('sizing');
  });

  it('getTabById untuk id tak dikenal / kosong → undefined (pemanggil fallback ke default)', () => {
    expect(getTabById('tak-ada')).toBeUndefined();
    expect(getTabById('')).toBeUndefined();
    expect(getTabById(undefined)).toBeUndefined();
    expect(getTabById(null)).toBeUndefined();
  });
});
