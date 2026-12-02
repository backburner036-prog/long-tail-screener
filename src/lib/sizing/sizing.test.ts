import { describe, expect, it } from 'vitest';
import type { BacktestResult, Trade } from '../backtest/index.ts';
import {
  fixedFractionalSize,
  kellyFraction,
  kellyFromBacktest,
  kellyLiteFraction,
  riskAmount,
} from './index.ts';

function makeTrade(pnl: number): Trade {
  return {
    entryTimestamp: 1_700_000_000_000,
    exitTimestamp: 1_700_086_400_000,
    entryPrice: 100,
    exitPrice: 100 + pnl / 10,
    side: 'long',
    quantity: 10,
    pnl,
    returnPct: pnl / 1000,
    reason: 'signal',
  };
}

function makeResult(pnls: number[]): BacktestResult {
  return {
    strategy: 'momentum-breakout',
    initialCapital: 10000,
    finalEquity: 10000 + pnls.reduce((s, p) => s + p, 0),
    totalReturn: pnls.reduce((s, p) => s + p, 0) / 10000,
    inSample: { trades: pnls.length, winRate: 0, profitFactor: 0, maxDrawdown: 0, totalReturn: 0 },
    outOfSample: { trades: 0, winRate: 0, profitFactor: 0, maxDrawdown: 0, totalReturn: 0 },
    trades: pnls.map(makeTrade),
    equityCurve: [],
  };
}

describe('fixedFractionalSize', () => {
  it('matematika eksak: equity 10000, risk 1%, entry 100, stop 90 -> risk 100, qty 10, notional 1000', () => {
    const r = fixedFractionalSize({ equity: 10000, riskPct: 1, entryPrice: 100, stopPrice: 90 });
    expect(r.riskAmount).toBe(100);
    expect(r.quantity).toBe(10);
    expect(r.notional).toBe(1000);
  });

  it('stop di atas entry (short-side jarak): jarak absolut dipakai', () => {
    const r = fixedFractionalSize({ equity: 10000, riskPct: 1, entryPrice: 100, stopPrice: 110 });
    expect(r.riskAmount).toBe(100);
    expect(r.quantity).toBe(10);
    expect(r.notional).toBe(1000);
  });

  it('riskPct 2% dari 5000 dengan jarak stop 5 -> risk 100, qty 20', () => {
    const r = fixedFractionalSize({ equity: 5000, riskPct: 2, entryPrice: 50, stopPrice: 45 });
    expect(r.riskAmount).toBe(100);
    expect(r.quantity).toBe(20);
    expect(r.notional).toBe(1000);
  });

  it('riskPct 0 -> throw', () => {
    expect(() =>
      fixedFractionalSize({ equity: 10000, riskPct: 0, entryPrice: 100, stopPrice: 90 }),
    ).toThrow();
  });

  it('riskPct negatif -> throw', () => {
    expect(() =>
      fixedFractionalSize({ equity: 10000, riskPct: -1, entryPrice: 100, stopPrice: 90 }),
    ).toThrow();
  });

  it('riskPct NaN -> throw', () => {
    expect(() =>
      fixedFractionalSize({ equity: 10000, riskPct: Number.NaN, entryPrice: 100, stopPrice: 90 }),
    ).toThrow();
  });

  it('riskPct > 100 -> throw (tidak di-clamp diam-diam)', () => {
    expect(() =>
      fixedFractionalSize({ equity: 10000, riskPct: 101, entryPrice: 100, stopPrice: 90 }),
    ).toThrow();
  });

  it('entryPrice === stopPrice -> throw', () => {
    expect(() =>
      fixedFractionalSize({ equity: 10000, riskPct: 1, entryPrice: 100, stopPrice: 100 }),
    ).toThrow();
  });

  it('harga <= 0 -> throw (entry 0, stop negatif)', () => {
    expect(() =>
      fixedFractionalSize({ equity: 10000, riskPct: 1, entryPrice: 0, stopPrice: 90 }),
    ).toThrow();
    expect(() =>
      fixedFractionalSize({ equity: 10000, riskPct: 1, entryPrice: 100, stopPrice: -5 }),
    ).toThrow();
  });

  it('equity <= 0 / NaN -> throw', () => {
    expect(() =>
      fixedFractionalSize({ equity: 0, riskPct: 1, entryPrice: 100, stopPrice: 90 }),
    ).toThrow();
    expect(() =>
      fixedFractionalSize({ equity: Number.NaN, riskPct: 1, entryPrice: 100, stopPrice: 90 }),
    ).toThrow();
  });
});

describe('riskAmount', () => {
  it('10000 x 1% = 100; 5000 x 2,5% = 125', () => {
    expect(riskAmount(10000, 1)).toBe(100);
    expect(riskAmount(5000, 2.5)).toBe(125);
  });

  it('riskPct 0 / > 100 -> throw', () => {
    expect(() => riskAmount(10000, 0)).toThrow();
    expect(() => riskAmount(10000, 101)).toThrow();
  });
});

describe('kellyFraction', () => {
  it('p=0.6, b=1 -> 0.2', () => {
    expect(kellyFraction(0.6, 100, 100)).toBeCloseTo(0.2, 10);
  });

  it('p=0.5, b=2 -> 0.25', () => {
    expect(kellyFraction(0.5, 200, 100)).toBeCloseTo(0.25, 10);
  });

  it('p=0.4, b=1 -> 0 (clamp bawah, tidak negatif)', () => {
    expect(kellyFraction(0.4, 100, 100)).toBe(0);
  });

  it('p=1 -> 1', () => {
    expect(kellyFraction(1, 100, 100)).toBe(1);
  });

  it('tanpa loss (avgLoss 0, avgWin > 0) -> winRate', () => {
    expect(kellyFraction(0.6, 100, 0)).toBe(0.6);
  });

  it('tanpa edge (avgWin 0) -> 0; winRate 0 -> 0', () => {
    expect(kellyFraction(0.6, 0, 100)).toBe(0);
    expect(kellyFraction(0, 100, 100)).toBe(0);
  });

  it('input tidak valid -> throw (winRate > 1, NaN, avgWin/avgLoss negatif)', () => {
    expect(() => kellyFraction(1.5, 100, 100)).toThrow();
    expect(() => kellyFraction(Number.NaN, 100, 100)).toThrow();
    expect(() => kellyFraction(0.5, -10, 100)).toThrow();
    expect(() => kellyFraction(0.5, 100, -10)).toThrow();
  });
});

describe('kellyLiteFraction', () => {
  it('= setengah Kelly (p=0.6,b=1 -> 0.1; p=0.5,b=2 -> 0.125)', () => {
    expect(kellyLiteFraction(0.6, 100, 100)).toBeCloseTo(0.1, 10);
    expect(kellyLiteFraction(0.5, 200, 100)).toBeCloseTo(0.125, 10);
    expect(kellyLiteFraction(0.6, 100, 100)).toBeCloseTo(
      0.5 * kellyFraction(0.6, 100, 100),
      10,
    );
  });
});

describe('kellyFromBacktest', () => {
  it('0 trade -> semua 0', () => {
    expect(kellyFromBacktest(makeResult([]))).toEqual({
      winRate: 0,
      payoffRatio: 0,
      kelly: 0,
      kellyLite: 0,
      trades: 0,
    });
  });

  it('semua menang -> winRate 1, payoff Infinity, kelly 1, lite 0.5', () => {
    const r = kellyFromBacktest(makeResult([100, 200]));
    expect(r.trades).toBe(2);
    expect(r.winRate).toBe(1);
    expect(r.payoffRatio).toBe(Infinity);
    expect(r.kelly).toBe(1);
    expect(r.kellyLite).toBe(0.5);
  });

  it('campuran menang/kalah [100,100,-50,-50] -> winRate 0.5, payoff 2, kelly 0.25, lite 0.125', () => {
    const r = kellyFromBacktest(makeResult([100, 100, -50, -50]));
    expect(r.trades).toBe(4);
    expect(r.winRate).toBe(0.5);
    expect(r.payoffRatio).toBe(2);
    expect(r.kelly).toBeCloseTo(0.25, 10);
    expect(r.kellyLite).toBeCloseTo(0.125, 10);
  });

  it('semua kalah -> winRate 0, kelly 0 (peringatan tidak ada edge)', () => {
    const r = kellyFromBacktest(makeResult([-50, -100]));
    expect(r.winRate).toBe(0);
    expect(r.payoffRatio).toBe(0);
    expect(r.kelly).toBe(0);
    expect(r.kellyLite).toBe(0);
  });

  it('trade pnl 0 dihitung di total tapi bukan menang/kalah', () => {
    const r = kellyFromBacktest(makeResult([100, 0]));
    expect(r.trades).toBe(2);
    expect(r.winRate).toBe(0.5);
    expect(r.payoffRatio).toBe(Infinity);
    expect(r.kelly).toBe(0.5);
  });
});
