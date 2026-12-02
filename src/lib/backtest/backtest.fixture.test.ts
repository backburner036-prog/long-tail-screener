import { describe, expect, it } from 'vitest';
import type { OHLCVCandle } from '../coingecko/index.ts';
import { runBacktest } from './index.ts';

function makeCandles(closes: number[]): OHLCVCandle[] {
  const start = 1_700_000_000_000;
  const step = 86_400_000;
  let prev = closes[0];
  return closes.map((close, i) => {
    const open = prev;
    prev = close;
    return {
      timestamp: start + i * step,
      open,
      high: Math.max(open, close) * 1.001,
      low: Math.min(open, close) * 0.999,
      close,
      volume: 1000,
    };
  });
}

const rising = makeCandles(Array.from({ length: 60 }, (_, i) => 100 + i * 1.5));
const flat = makeCandles(Array.from({ length: 60 }, () => 100));
// Naik 30 bar lalu turun 30 bar — ada exit by signal di tengah seri.
const riseFall = makeCandles([
  ...Array.from({ length: 30 }, (_, i) => 100 + i * 1.5),
  ...Array.from({ length: 30 }, (_, i) => 143.5 - (i + 1) * 1.5),
]);

describe('backtest fixture (A/B sama)', () => {
  it('momentum-breakout di tren naik menghasilkan >= 1 trade + metrik valid', () => {
    const r = runBacktest({ candles: rising, strategy: 'momentum-breakout', initialCapital: 1000 });
    expect(r.trades.length).toBeGreaterThanOrEqual(1);
    expect(r.finalEquity).toBeGreaterThan(0);
    expect(r.equityCurve.length).toBe(rising.length);
    expect(r.equityCurve[0].equity).toBe(1000);
    expect(r.inSample.winRate).toBeGreaterThanOrEqual(0);
    expect(r.inSample.winRate).toBeLessThanOrEqual(1);
    expect(r.inSample.maxDrawdown).toBeGreaterThanOrEqual(0);
    expect(r.inSample.maxDrawdown).toBeLessThanOrEqual(1);
    expect(r.inSample.profitFactor).toBeGreaterThanOrEqual(0);
  });

  it('ema-cross di tren naik menghasilkan >= 1 trade', () => {
    const r = runBacktest({ candles: rising, strategy: 'ema-cross', initialCapital: 1000 });
    expect(r.trades.length).toBeGreaterThanOrEqual(1);
  });

  it('mean-reversion mengembalikan metrik valid (boleh 0 trade di tren naik)', () => {
    const r = runBacktest({ candles: rising, strategy: 'mean-reversion', initialCapital: 1000 });
    expect(Number.isFinite(r.finalEquity)).toBe(true);
    expect(r.inSample.winRate).toBeGreaterThanOrEqual(0);
    expect(r.outOfSample.maxDrawdown).toBeGreaterThanOrEqual(0);
  });

  it('deterministik: input sama -> output sama persis', () => {
    const a = runBacktest({ candles: rising, strategy: 'momentum-breakout', initialCapital: 1000 });
    const b = runBacktest({ candles: rising, strategy: 'momentum-breakout', initialCapital: 1000 });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('tidak mutasi input', () => {
    const before = JSON.stringify(rising);
    runBacktest({ candles: rising, strategy: 'ema-cross', initialCapital: 1000 });
    expect(JSON.stringify(rising)).toBe(before);
  });

  it('tanpa lookahead: trade yang sudah close by signal tidak berubah saat data diperpanjang', () => {
    // riseFall: exit by signal terjadi di tengah seri (sebelum bar 40),
    // jadi closed1 tidak kosong — tes ini tidak vakum.
    const short = riseFall.slice(0, 40);
    const long = riseFall.slice(0, 41);
    const r1 = runBacktest({ candles: short, strategy: 'momentum-breakout', initialCapital: 1000 });
    const r2 = runBacktest({ candles: long, strategy: 'momentum-breakout', initialCapital: 1000 });
    const closed1 = r1.trades.filter((t) => t.reason === 'signal');
    expect(closed1.length).toBeGreaterThanOrEqual(1);
    for (const t of closed1) {
      expect(r2.trades).toContainEqual(t);
    }
  });

  it('seri datar: 0 trade, equity tetap', () => {
    const r = runBacktest({ candles: flat, strategy: 'momentum-breakout', initialCapital: 1000 });
    expect(r.trades.length).toBe(0);
    expect(r.finalEquity).toBe(1000);
  });

  it('input tidak valid melempar Error', () => {
    expect(() => runBacktest({ candles: [], strategy: 'momentum-breakout', initialCapital: 1000 })).toThrow();
    expect(() => runBacktest({ candles: rising.slice(0, 1), strategy: 'ema-cross', initialCapital: 1000 })).toThrow();
    expect(() => runBacktest({ candles: rising, strategy: 'momentum-breakout', initialCapital: 0 })).toThrow();
    expect(() => runBacktest({ candles: rising, strategy: 'bukan-strategi' as never, initialCapital: 1000 })).toThrow();
  });
});
