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
const riseFall = makeCandles([
  ...Array.from({ length: 30 }, (_, i) => 100 + i * 1.5),
  ...Array.from({ length: 30 }, (_, i) => 143.5 - (i + 1) * 1.5),
]);
// Datar 100 (30 bar) -> jatuh ke 80 (5 bar) -> pulih bertahap ke 100 (20 bar).
const dipRecovery = makeCandles([
  ...Array.from({ length: 30 }, () => 100),
  ...Array.from({ length: 5 }, () => 80),
  ...Array.from({ length: 20 }, (_, i) => 82 + i * 1),
  ...Array.from({ length: 5 }, () => 101),
]);
const falling = makeCandles(Array.from({ length: 60 }, (_, i) => 190 - i * 1.5));

describe('backtest tambahan (T3-A)', () => {
  it('mean-reversion di seri turun-naik (reversal) menghasilkan trade (beli saat jatuh)', () => {
    const r = runBacktest({ candles: dipRecovery, strategy: 'mean-reversion', initialCapital: 1000 });
    expect(r.trades.length).toBeGreaterThanOrEqual(1);
    // Trade pertama masuk saat harga jatuh di bawah SMA - stddev (beli di dip).
    expect(r.trades[0].entryPrice).toBeLessThan(90);
    expect(r.finalEquity).toBeGreaterThan(0);
  });

  it('mean-reversion di seri datar: 0 trade (close == SMA, stddev 0)', () => {
    const r = runBacktest({ candles: flat, strategy: 'mean-reversion', initialCapital: 1000 });
    expect(r.trades.length).toBe(0);
    expect(r.finalEquity).toBe(1000);
  });

  it('feeBps memotong PnL: fee > 0 -> finalEquity lebih kecil', () => {
    const noFee = runBacktest({ candles: rising, strategy: 'momentum-breakout', initialCapital: 1000 });
    const withFee = runBacktest({
      candles: rising,
      strategy: 'momentum-breakout',
      initialCapital: 1000,
      feeBps: 100,
    });
    expect(withFee.trades.length).toBe(noFee.trades.length);
    expect(withFee.finalEquity).toBeLessThan(noFee.finalEquity);
    expect(withFee.trades[0].pnl).toBeLessThan(noFee.trades[0].pnl);
  });

  it('inSampleRatio 0.5 vs 0.9 mengubah pembagian trade in/out-sample', () => {
    const half = runBacktest({
      candles: riseFall,
      strategy: 'momentum-breakout',
      initialCapital: 1000,
      inSampleRatio: 0.5,
    });
    const mostly = runBacktest({
      candles: riseFall,
      strategy: 'momentum-breakout',
      initialCapital: 1000,
      inSampleRatio: 0.9,
    });
    expect(half.trades.length).toBeGreaterThanOrEqual(1);
    expect(half.inSample.trades).toBe(0);
    expect(half.outOfSample.trades).toBe(half.trades.length);
    expect(mostly.inSample.trades).toBe(mostly.trades.length);
    expect(mostly.outOfSample.trades).toBe(0);
  });

  it('drawdown pada seri naik-turun tajam > 0', () => {
    const r = runBacktest({ candles: riseFall, strategy: 'momentum-breakout', initialCapital: 1000 });
    expect(r.inSample.maxDrawdown).toBeGreaterThan(0.05);
    expect(r.inSample.maxDrawdown).toBeLessThanOrEqual(1);
  });

  it('all-in: quantity x entryPrice == equity saat entry; trade naik ditutup end-of-data', () => {
    const r = runBacktest({ candles: rising, strategy: 'momentum-breakout', initialCapital: 1000 });
    expect(r.trades.length).toBe(1);
    expect(r.trades[0].quantity * r.trades[0].entryPrice).toBeCloseTo(1000, 9);
    expect(r.trades[0].reason).toBe('end-of-data');
    expect(r.trades[0].exitPrice).toBe(rising[rising.length - 1].close);
    expect(r.finalEquity).toBeCloseTo(1000 + r.trades[0].pnl, 9);
  });

  it('ema-cross di tren turun mengembalikan metrik valid', () => {
    const r = runBacktest({ candles: falling, strategy: 'ema-cross', initialCapital: 1000 });
    expect(Number.isFinite(r.finalEquity)).toBe(true);
    expect(r.equityCurve.length).toBe(falling.length);
    expect(r.inSample.maxDrawdown).toBeGreaterThanOrEqual(0);
    expect(r.inSample.maxDrawdown).toBeLessThanOrEqual(1);
  });

  it('inSampleRatio 1 -> semua trade in-sample; 0 -> semua out-of-sample', () => {
    const all = runBacktest({
      candles: riseFall,
      strategy: 'momentum-breakout',
      initialCapital: 1000,
      inSampleRatio: 1,
    });
    const none = runBacktest({
      candles: riseFall,
      strategy: 'momentum-breakout',
      initialCapital: 1000,
      inSampleRatio: 0,
    });
    expect(all.inSample.trades).toBe(all.trades.length);
    expect(all.outOfSample.trades).toBe(0);
    expect(none.inSample.trades).toBe(0);
    expect(none.outOfSample.trades).toBe(none.trades.length);
  });

  it('validasi tambahan: capital negatif dan feeBps negatif melempar Error', () => {
    expect(() => runBacktest({ candles: rising, strategy: 'ema-cross', initialCapital: -5 })).toThrow();
    expect(() => runBacktest({ candles: rising, strategy: 'ema-cross', initialCapital: 1000, feeBps: -1 })).toThrow();
  });

  it('profitFactor ternormalisasi: tanpa trade rugi tapi ada profit -> == gross profit', () => {
    const r = runBacktest({ candles: rising, strategy: 'momentum-breakout', initialCapital: 1000 });
    // Satu trade untung, tanpa trade rugi: profitFactor == gross profit (pnl).
    expect(r.inSample.trades + r.outOfSample.trades).toBe(1);
    const pf = r.inSample.trades > 0 ? r.inSample.profitFactor : r.outOfSample.profitFactor;
    expect(pf).toBeCloseTo(r.trades[0].pnl, 9);
  });
});
