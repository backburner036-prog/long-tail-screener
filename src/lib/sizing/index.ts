/**
 * T4 — Position sizing + risiko ("Ekor Panjang").
 *
 * Fungsi murni. Konvensi yang dipin brief (jangan diduga):
 * - `riskPct` adalah PERSEN (1 = 1% dari ekuitas).
 * - Validasi ala F-T3A-1 (T3): input non-finite / <= 0 / `riskPct` > 100 /
 *   harga <= 0 / `entryPrice === stopPrice` -> throw Error. Jangan degradasi
 *   diam-diam, jangan clamp diam-diam.
 * - Kelly: `b = avgWin / avgLoss` (payoff ratio);
 *   `f* = winRate - (1 - winRate) / b`, clamp [0, 1].
 * - `kellyFromBacktest`: dari SEMUA trade `result.trades` (in + out sample).
 *   `wins` = trade dengan `pnl > 0`; `avgWin` = rata-rata pnl menang;
 *   `avgLoss` = rata-rata |pnl| kalah (`pnl < 0`); `winRate` = wins / total;
 *   `payoffRatio = avgLoss > 0 ? avgWin / avgLoss
 *     : (avgWin > 0 ? Infinity : 0)`.
 *   Trade `pnl === 0` bukan menang bukan kalah, tapi tetap dihitung di total
 *   untuk `winRate`. `trades === 0` -> semua 0.
 */
import type { BacktestResult } from '../backtest/index.ts';

export interface PositionSizeInput {
  equity: number;
  riskPct: number;
  entryPrice: number;
  stopPrice: number;
}

export interface PositionSizeResult {
  riskAmount: number;
  quantity: number;
  notional: number;
}

function requireFinite(name: string, value: number): void {
  if (!Number.isFinite(value)) {
    throw new Error(`sizing: ${name} harus finite, didapat ${String(value)}`);
  }
}

function requirePositive(name: string, value: number): void {
  requireFinite(name, value);
  if (value <= 0) {
    throw new Error(`sizing: ${name} harus > 0, didapat ${value}`);
  }
}

function requireRiskPct(riskPct: number): void {
  requireFinite('riskPct', riskPct);
  if (riskPct <= 0 || riskPct > 100) {
    throw new Error(`sizing: riskPct harus > 0 dan <= 100, didapat ${riskPct}`);
  }
}

/** Jumlah uang yang dipertaruhkan per trade: `equity * riskPct / 100`. */
export function riskAmount(equity: number, riskPct: number): number {
  requirePositive('equity', equity);
  requireRiskPct(riskPct);
  return (equity * riskPct) / 100;
}

/**
 * Fixed-fractional: `riskAmount = equity * riskPct / 100`;
 * `quantity = riskAmount / |entryPrice - stopPrice|`;
 * `notional = quantity * entryPrice`.
 */
export function fixedFractionalSize(input: PositionSizeInput): PositionSizeResult {
  const { equity, riskPct, entryPrice, stopPrice } = input;
  requirePositive('equity', equity);
  requireRiskPct(riskPct);
  requirePositive('entryPrice', entryPrice);
  requirePositive('stopPrice', stopPrice);
  if (entryPrice === stopPrice) {
    throw new Error('sizing: entryPrice tidak boleh sama dengan stopPrice');
  }
  const amount = riskAmount(equity, riskPct);
  const quantity = amount / Math.abs(entryPrice - stopPrice);
  return { riskAmount: amount, quantity, notional: quantity * entryPrice };
}

/**
 * Kelly penuh, clamp [0, 1].
 * Kasus tepi: `avgWin <= 0` -> 0 (tidak ada edge); `avgLoss === 0` dan
 * `avgWin > 0` -> `winRate` (b -> tak hingga, f* -> winRate — konsisten
 * matematis, bukan 1); `winRate === 0` -> 0.
 */
export function kellyFraction(winRate: number, avgWin: number, avgLoss: number): number {
  requireFinite('winRate', winRate);
  if (winRate < 0 || winRate > 1) {
    throw new Error(`sizing: winRate harus 0..1, didapat ${winRate}`);
  }
  requireFinite('avgWin', avgWin);
  requireFinite('avgLoss', avgLoss);
  if (avgWin < 0) {
    throw new Error(`sizing: avgWin harus >= 0, didapat ${avgWin}`);
  }
  if (avgLoss < 0) {
    throw new Error(`sizing: avgLoss harus >= 0, didapat ${avgLoss}`);
  }
  if (avgWin <= 0) return 0;
  if (avgLoss === 0) return winRate;
  const b = avgWin / avgLoss;
  const f = winRate - (1 - winRate) / b;
  return Math.min(1, Math.max(0, f));
}

/** Setengah Kelly. */
export function kellyLiteFraction(winRate: number, avgWin: number, avgLoss: number): number {
  return 0.5 * kellyFraction(winRate, avgWin, avgLoss);
}

export interface KellyFromBacktest {
  winRate: number;
  payoffRatio: number;
  kelly: number;
  kellyLite: number;
  trades: number;
}

/** Kelly dari SEMUA trade `result.trades` (in + out sample). */
export function kellyFromBacktest(result: BacktestResult): KellyFromBacktest {
  if (!result || !Array.isArray(result.trades)) {
    throw new Error('sizing: kellyFromBacktest butuh BacktestResult dengan trades[]');
  }
  const trades = result.trades;
  if (trades.length === 0) {
    return { winRate: 0, payoffRatio: 0, kelly: 0, kellyLite: 0, trades: 0 };
  }
  let wins = 0;
  let winSum = 0;
  let lossCount = 0;
  let lossSum = 0;
  for (const t of trades) {
    if (t.pnl > 0) {
      wins += 1;
      winSum += t.pnl;
    } else if (t.pnl < 0) {
      lossCount += 1;
      lossSum += -t.pnl;
    }
  }
  const winRate = wins / trades.length;
  const avgWin = wins > 0 ? winSum / wins : 0;
  const avgLoss = lossCount > 0 ? lossSum / lossCount : 0;
  const payoffRatio = avgLoss > 0 ? avgWin / avgLoss : avgWin > 0 ? Infinity : 0;
  const kelly = kellyFraction(winRate, avgWin, avgLoss);
  return {
    winRate,
    payoffRatio,
    kelly,
    kellyLite: 0.5 * kelly,
    trades: trades.length,
  };
}
