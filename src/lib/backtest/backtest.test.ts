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

describe('backtest fix ronde 1 (F-T3A-1, F-T3A-2)', () => {
  it('F-T3A-1: parameter NaN/Infinity melempar Error (bukan 0 trade diam-diam)', () => {
    const base = { candles: rising, strategy: 'momentum-breakout' as const, initialCapital: 1000 };
    expect(() => runBacktest({ ...base, lookback: NaN })).toThrow();
    expect(() => runBacktest({ ...base, lookback: Infinity })).toThrow();
    expect(() => runBacktest({ ...base, strategy: 'ema-cross', emaFast: NaN })).toThrow();
    expect(() => runBacktest({ ...base, strategy: 'ema-cross', emaSlow: Infinity })).toThrow();
    expect(() => runBacktest({ ...base, inSampleRatio: NaN })).toThrow();
    expect(() => runBacktest({ ...base, inSampleRatio: Infinity })).toThrow();
    expect(() => runBacktest({ ...base, feeBps: NaN })).toThrow();
    expect(() => runBacktest({ ...base, feeBps: Infinity })).toThrow();
  });

  it('F-T3A-1: harga candle non-finite atau <= 0 melempar Error', () => {
    const base = { candles: rising, strategy: 'momentum-breakout' as const, initialCapital: 1000 };
    const withBadClose = makeCandles([...Array.from({ length: 30 }, (_, i) => 100 + i * 1.5), NaN]);
    expect(() => runBacktest({ ...base, candles: withBadClose })).toThrow();
    const zeroClose = rising.map((c) => ({ ...c }));
    zeroClose[10] = { ...zeroClose[10], close: 0 };
    expect(() => runBacktest({ ...base, candles: zeroClose })).toThrow();
    const negClose = rising.map((c) => ({ ...c }));
    negClose[10] = { ...negClose[10], close: -5 };
    expect(() => runBacktest({ ...base, candles: negClose })).toThrow();
    const nanOpen = rising.map((c) => ({ ...c }));
    nanOpen[10] = { ...nanOpen[10], open: NaN };
    expect(() => runBacktest({ ...base, candles: nanOpen })).toThrow();
    const infHigh = rising.map((c) => ({ ...c }));
    infHigh[10] = { ...infHigh[10], high: Infinity };
    expect(() => runBacktest({ ...base, candles: infHigh })).toThrow();
  });

  it('F-T3A-2: gap-down ekstrem -> kas <= 0 setelah trade 1, trading berhenti (tanpa quantity negatif)', () => {
    // Seri probe Pattimura: naik 30 bar (entry 130 di open bar 21), lalu
    // satu bar gap-down ke 0.1 (exit by signal di open bar 31), lalu pulih
    // bertahap 105 -> 148.5 — cukup lama untuk memicu sinyal entry ke-2
    // (bar 51) bila trading tidak dihentikan.
    const gapDown = makeCandles([
      ...Array.from({ length: 30 }, (_, i) => 100 + i * 1.5),
      0.1,
      ...Array.from({ length: 30 }, (_, i) => 105 + i * 1.5),
    ]);
    const r = runBacktest({
      candles: gapDown,
      strategy: 'momentum-breakout',
      initialCapital: 1000,
      feeBps: 100,
    });
    // Trade 1: masuk 130, keluar 0.1, pnl ~ -1009.24 -> kas ~ -9.24.
    expect(r.trades.length).toBe(1);
    expect(r.trades[0].entryPrice).toBe(130);
    expect(r.trades[0].exitPrice).toBe(0.1);
    expect(r.trades[0].quantity).toBeGreaterThan(0);
    expect(r.trades[0].pnl).toBeCloseTo(-1009.24, 2);
    // Tidak ada trade ke-2 (short tak disengaja dengan quantity negatif).
    expect(r.trades.every((t) => t.quantity > 0)).toBe(true);
    expect(r.finalEquity).toBeCloseTo(-9.24, 2);
  });
});
