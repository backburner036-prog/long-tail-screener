import { describe, expect, it } from 'vitest';
import { groupByUnderlying, groupKey, median } from './issuerCompare.ts';
import { sampleQuotes } from './fixtures.ts';

describe('median', () => {
  it('ganjil: nilai tengah', () => {
    expect(median([175, 180, 185])).toBe(180);
  });

  it('genap: rata-rata dua nilai tengah', () => {
    expect(median([250, 260])).toBe(255);
  });

  it('satu nilai', () => {
    expect(median([42])).toBe(42);
  });

  it('tidak peduli urutan masuk', () => {
    expect(median([185, 175, 180])).toBe(180);
  });
});

describe('groupKey', () => {
  it('pakai underlying bila ada, fallback symbol bila null', () => {
    const [nvda] = sampleQuotes();
    expect(groupKey(nvda)).toBe('NVDA');
    const mystery = sampleQuotes().find((q) => q.coinId === 'mystery-coin');
    expect(mystery).toBeDefined();
    // fallback ber-namespace SYM: (F-T2-4)
    expect(groupKey(mystery!)).toBe('SYM:MYST');
  });

  it('fallback SYM: tidak bertabrakan dengan underlying yang sama (F-T2-4)', () => {
    const [nvda] = sampleQuotes();
    const impostor = {
      ...nvda,
      coinId: 'nvda-tanpa-underlying',
      symbol: 'NVDA',
      underlyingTicker: null,
    };
    expect(groupKey(nvda)).toBe('NVDA');
    expect(groupKey(impostor)).toBe('SYM:NVDA');
    expect(groupKey(nvda)).not.toBe(groupKey(impostor));
  });
});

describe('groupByUnderlying', () => {
  it('mengelompokkan per underlying + fallback symbol', () => {
    const groups = groupByUnderlying(sampleQuotes());
    expect(groups.map((g) => g.key)).toEqual(['AAPL', 'NVDA', 'SYM:MYST']);
    expect(groups.find((g) => g.key === 'NVDA')?.rows).toHaveLength(3);
    expect(groups.find((g) => g.key === 'AAPL')?.rows).toHaveLength(2);
    expect(groups.find((g) => g.key === 'SYM:MYST')?.rows).toHaveLength(1);
    // underlyingTicker null dipertahankan di kelompok fallback
    expect(groups.find((g) => g.key === 'SYM:MYST')?.underlyingTicker).toBeNull();
    // displayKey tanpa prefix SYM: (F-T2-4)
    expect(groups.find((g) => g.key === 'SYM:MYST')?.displayKey).toBe('MYST');
    expect(groups.find((g) => g.key === 'NVDA')?.displayKey).toBe('NVDA');
  });

  it('token fallback-symbol tidak bergabung ke kelompok underlying yang sama (F-T2-4)', () => {
    const [nvda] = sampleQuotes();
    const impostor = {
      ...nvda,
      coinId: 'nvda-tanpa-underlying',
      issuer: 'Other' as const,
      symbol: 'NVDA',
      underlyingTicker: null,
      currentPrice: 190,
    };
    const groups = groupByUnderlying([nvda, impostor]);
    expect(groups).toHaveLength(2);
    expect(groups.map((g) => g.key).sort()).toEqual(['NVDA', 'SYM:NVDA']);
    expect(groups.find((g) => g.key === 'NVDA')?.rows).toHaveLength(1);
    expect(groups.find((g) => g.key === 'SYM:NVDA')?.rows).toHaveLength(1);
    expect(groups.find((g) => g.key === 'SYM:NVDA')?.displayKey).toBe('NVDA');
  });

  it('premium/diskon relatif terhadap median (NVDA: harga 175/180/185, median 180)', () => {
    const nvda = groupByUnderlying(sampleQuotes()).find((g) => g.key === 'NVDA');
    expect(nvda).toBeDefined();
    expect(nvda!.medianPrice).toBe(180);
    expect(nvda!.minPrice).toBe(175);
    expect(nvda!.maxPrice).toBe(185);
    expect(nvda!.spread).toBe(10);
    expect(nvda!.spreadPct).toBeCloseTo((10 / 180) * 100, 6);
    const byIssuer = new Map(nvda!.rows.map((r) => [r.quote.issuer, r]));
    // (175-180)/180 = -2.777...%
    expect(byIssuer.get('bStocks')!.premiumDiscountPct).toBeCloseTo(-2.777777, 4);
    expect(byIssuer.get('xStocks')!.premiumDiscountPct).toBe(0);
    // (185-180)/180 = +2.777...%
    expect(byIssuer.get('Ondo')!.premiumDiscountPct).toBeCloseTo(2.777777, 4);
    // penanda termurah / termahal
    expect(byIssuer.get('bStocks')!.isCheapest).toBe(true);
    expect(byIssuer.get('Ondo')!.isMostExpensive).toBe(true);
    expect(byIssuer.get('xStocks')!.isCheapest).toBe(false);
  });

  it('premium/diskon median genap (AAPL: 250/260, median 255)', () => {
    const aapl = groupByUnderlying(sampleQuotes()).find((g) => g.key === 'AAPL');
    expect(aapl!.medianPrice).toBe(255);
    const byIssuer = new Map(aapl!.rows.map((r) => [r.quote.issuer, r]));
    expect(byIssuer.get('xStocks')!.premiumDiscountPct).toBeCloseTo(-1.960784, 4);
    expect(byIssuer.get('Ondo')!.premiumDiscountPct).toBeCloseTo(1.960784, 4);
  });

  it('kelompok 1 issuer: spread 0, premium/diskon 0', () => {
    const myst = groupByUnderlying(sampleQuotes()).find((g) => g.key === 'SYM:MYST');
    expect(myst!.spread).toBe(0);
    expect(myst!.spreadPct).toBe(0);
    expect(myst!.rows[0].premiumDiscountPct).toBe(0);
  });

  it('baris diurutkan harga naik', () => {
    const nvda = groupByUnderlying(sampleQuotes()).find((g) => g.key === 'NVDA');
    expect(nvda!.rows.map((r) => r.quote.currentPrice)).toEqual([175, 180, 185]);
  });
});
