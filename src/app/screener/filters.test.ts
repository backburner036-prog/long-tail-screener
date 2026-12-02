import { describe, expect, it } from 'vitest';
import {
  applyScreenerFilters,
  DEFAULT_FILTERS,
  sortQuotes,
} from './filters.ts';
import { makeQuote, sampleQuotes } from './fixtures.ts';

describe('applyScreenerFilters', () => {
  it('filter market cap minimum', () => {
    const out = applyScreenerFilters(sampleQuotes(), {
      ...DEFAULT_FILTERS,
      minMarketCap: 10_000_000,
    });
    expect(out.map((q) => q.coinId).sort()).toEqual([
      'apple-xstock',
      'nvidia-ondo',
      'nvidia-xstock',
    ]);
  });

  it('filter market cap minimum menyaring null marketCap', () => {
    const out = applyScreenerFilters(sampleQuotes(), {
      ...DEFAULT_FILTERS,
      minMarketCap: 1,
    });
    expect(out.some((q) => q.coinId === 'mystery-coin')).toBe(false);
  });

  it('filter volume 24j minimum', () => {
    const out = applyScreenerFilters(sampleQuotes(), {
      ...DEFAULT_FILTERS,
      minVolume24h: 1_000_000,
    });
    expect(out.map((q) => q.coinId).sort()).toEqual([
      'apple-xstock',
      'nvidia-xstock',
    ]);
  });

  it('filter perubahan 24j min dan maks', () => {
    const out = applyScreenerFilters(sampleQuotes(), {
      ...DEFAULT_FILTERS,
      minChange24h: 0,
      maxChange24h: 2.2,
    });
    expect(out.map((q) => q.coinId).sort()).toEqual([
      'apple-xstock',
      'nvidia-xstock',
    ]);
  });

  it('filter perubahan menyaring null change', () => {
    const out = applyScreenerFilters(sampleQuotes(), {
      ...DEFAULT_FILTERS,
      minChange24h: -100,
    });
    expect(out.some((q) => q.coinId === 'mystery-coin')).toBe(false);
  });

  it('filter issuer (satu issuer saja)', () => {
    const out = applyScreenerFilters(sampleQuotes(), {
      ...DEFAULT_FILTERS,
      issuers: ['Ondo'],
    });
    expect(out.map((q) => q.coinId).sort()).toEqual(['apple-ondo', 'nvidia-ondo']);
  });

  it('filter issuer kosong = semua issuer', () => {
    expect(applyScreenerFilters(sampleQuotes(), DEFAULT_FILTERS)).toHaveLength(6);
  });

  it('pencarian query cocok symbol / nama / underlying', () => {
    expect(
      applyScreenerFilters(sampleQuotes(), { ...DEFAULT_FILTERS, query: 'nvda' }).map(
        (q) => q.coinId,
      ),
    ).toEqual(['nvidia-xstock', 'nvidia-ondo', 'nvidia-bstock']);
    expect(
      applyScreenerFilters(sampleQuotes(), { ...DEFAULT_FILTERS, query: 'apple' }),
    ).toHaveLength(2);
    expect(
      applyScreenerFilters(sampleQuotes(), { ...DEFAULT_FILTERS, query: 'MYST' }),
    ).toHaveLength(1);
  });

  it('kombinasi filter: issuer + min market cap + query', () => {
    const out = applyScreenerFilters(sampleQuotes(), {
      ...DEFAULT_FILTERS,
      issuers: ['xStocks'],
      minMarketCap: 45_000_000,
      query: 'nvda',
    });
    expect(out.map((q) => q.coinId)).toEqual(['nvidia-xstock']);
  });
});

describe('sortQuotes', () => {
  it('sort harga naik dan turun', () => {
    const asc = sortQuotes(sampleQuotes(), 'currentPrice', 'asc');
    expect(asc.map((q) => q.currentPrice)).toEqual([10, 175, 180, 185, 250, 260]);
    const desc = sortQuotes(sampleQuotes(), 'currentPrice', 'desc');
    expect(desc.map((q) => q.currentPrice)).toEqual([260, 250, 185, 180, 175, 10]);
  });

  it('sort market cap: null selalu paling akhir', () => {
    const asc = sortQuotes(sampleQuotes(), 'marketCap', 'asc');
    expect(asc.at(-1)?.coinId).toBe('mystery-coin');
    const desc = sortQuotes(sampleQuotes(), 'marketCap', 'desc');
    expect(desc.at(-1)?.coinId).toBe('mystery-coin');
    expect(desc[0].coinId).toBe('nvidia-xstock');
  });

  it('sort symbol alfabetis', () => {
    const out = sortQuotes(sampleQuotes(), 'symbol', 'asc');
    expect(out.map((q) => q.symbol)).toEqual([
      'AAPL',
      'AAPLX',
      'MYST',
      'NVDA',
      'NVDA',
      'NVDAX',
    ]);
  });

  it('tidak mengubah array asal', () => {
    const quotes = sampleQuotes();
    const before = quotes.map((q) => q.coinId);
    sortQuotes(quotes, 'currentPrice', 'desc');
    expect(quotes.map((q) => q.coinId)).toEqual(before);
    expect(makeQuote({ coinId: 'x' }).currentPrice).toBe(100);
  });
});
