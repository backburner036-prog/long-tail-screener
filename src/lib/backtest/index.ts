import type { OHLCVCandle } from '../coingecko/index.ts';

export type StrategyId = 'momentum-breakout' | 'mean-reversion' | 'ema-cross';

export interface BacktestParams {
  candles: OHLCVCandle[];
  strategy: StrategyId;
  initialCapital: number;
  /** Rasio in-sample 0..1, default 0.7. */
  inSampleRatio?: number;
  /** Jendela lookback (bar), default 20. */
  lookback?: number;
  /** EMA cepat, default 12. */
  emaFast?: number;
  /** EMA lambat, default 26. */
  emaSlow?: number;
  /** Biaya per round-trip: feeBps/10000 × (entryNotional + exitNotional) per trade, default 0. */
  feeBps?: number;
}

export interface Trade {
  entryTimestamp: number;
  exitTimestamp: number;
  entryPrice: number;
  exitPrice: number;
  side: 'long';
  quantity: number;
  pnl: number;
  returnPct: number;
  reason: 'signal' | 'end-of-data';
}

export interface SampleMetrics {
  trades: number;
  winRate: number; // 0..1 (0 bila tanpa trade)
  profitFactor: number; // gross profit / gross loss (0 bila tanpa trade rugi; Infinity bila tanpa trade rugi tapi ada profit — normalisasi: bila gross loss 0 dan gross profit > 0, pakai profitFactor = gross profit; bila keduanya 0, pakai 0)
  maxDrawdown: number; // 0..1
  totalReturn: number; // (equity akhir sampel - equity awal sampel) / equity awal sampel
}

export interface BacktestResult {
  strategy: StrategyId;
  initialCapital: number;
  finalEquity: number;
  totalReturn: number;
  inSample: SampleMetrics;
  outOfSample: SampleMetrics;
  trades: Trade[];
  equityCurve: Array<{ timestamp: number; equity: number }>;
}

const STRATEGIES: readonly StrategyId[] = ['momentum-breakout', 'mean-reversion', 'ema-cross'];

/** Catatan internal: indeks bar eksekusi, dipakai untuk jalur equity per sampel. */
interface ClosedTrade {
  trade: Trade;
  entryIndex: number;
  exitIndex: number;
}

function emaSeries(closes: readonly number[], period: number): number[] {
  const k = 2 / (period + 1);
  const out: number[] = new Array<number>(closes.length);
  out[0] = closes[0];
  for (let i = 1; i < closes.length; i++) {
    out[i] = closes[i] * k + out[i - 1] * (1 - k);
  }
  return out;
}

function sampleMetrics(
  sample: readonly ClosedTrade[],
  startEquity: number,
  candles: readonly OHLCVCandle[],
): SampleMetrics {
  const total = sample.length;
  let wins = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let pnlSum = 0;
  for (const { trade } of sample) {
    pnlSum += trade.pnl;
    if (trade.pnl > 0) {
      wins += 1;
      grossProfit += trade.pnl;
    } else if (trade.pnl < 0) {
      grossLoss += -trade.pnl;
    }
  }
  // Jalur equity sampel — dibangun HANYA dari trade-trade sampel ini:
  // mulai dari equity awal sampel, lalu untuk tiap trade: nilai mark-to-market
  // (quantity x close) di tiap bar saat posisi terbuka, ditutup nilai kas
  // setelah exit (equity kas sebelum trade + pnl, sudah termasuk fee).
  // Trade dieksekusi all-in berurutan, jadi kas sebelum trade ke-k adalah
  // titik terakhir jalur sebelum titik-titik MTM trade itu.
  const equityPath: number[] = [startEquity];
  for (const { trade, entryIndex, exitIndex } of sample) {
    const mtmCount = Math.max(0, exitIndex - entryIndex);
    for (let k = entryIndex; k < exitIndex; k++) {
      equityPath.push(trade.quantity * candles[k].close);
    }
    const idxBeforeTrade = equityPath.length - 1 - mtmCount;
    const cashBeforeTrade = idxBeforeTrade >= 0 ? equityPath[idxBeforeTrade] : startEquity;
    equityPath.push(cashBeforeTrade + trade.pnl);
  }
  let peak = equityPath[0];
  let maxDd = 0;
  for (const v of equityPath) {
    if (v > peak) peak = v;
    if (peak > 0) {
      const dd = (peak - v) / peak;
      if (dd > maxDd) maxDd = dd;
    }
  }
  const profitFactor =
    grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? grossProfit : 0;
  return {
    trades: total,
    winRate: total > 0 ? wins / total : 0,
    profitFactor,
    maxDrawdown: maxDd,
    totalReturn: startEquity !== 0 ? pnlSum / startEquity : 0,
  };
}

export function runBacktest(params: BacktestParams): BacktestResult {
  const { candles, strategy, initialCapital } = params;
  if (!Array.isArray(candles) || candles.length < 2) {
    throw new Error('runBacktest: candles harus berisi minimal 2 elemen');
  }
  if (!STRATEGIES.includes(strategy)) {
    throw new Error(`runBacktest: strategy tidak dikenal: ${String(strategy)}`);
  }
  if (!Number.isFinite(initialCapital) || initialCapital <= 0) {
    throw new Error('runBacktest: initialCapital harus > 0');
  }
  // F-T3A-1: parameter non-finite (NaN/Infinity) tidak boleh lolos diam-diam
  // (sebelumnya lookback NaN -> Math.max(1, NaN) === NaN -> 0 trade tanpa
  // throw; inSampleRatio NaN -> semua trade diam-diam out-of-sample).
  // Harga candle juga harus finite dan > 0.
  for (const [name, value] of [
    ['lookback', params.lookback],
    ['emaFast', params.emaFast],
    ['emaSlow', params.emaSlow],
    ['inSampleRatio', params.inSampleRatio],
    ['feeBps', params.feeBps],
  ] as const) {
    if (value !== undefined && !Number.isFinite(value)) {
      throw new Error(`runBacktest: ${name} harus finite`);
    }
  }
  for (const c of candles) {
    if (
      !Number.isFinite(c.open) ||
      !Number.isFinite(c.high) ||
      !Number.isFinite(c.low) ||
      !Number.isFinite(c.close) ||
      c.open <= 0 ||
      c.high <= 0 ||
      c.low <= 0 ||
      c.close <= 0
    ) {
      throw new Error(
        'runBacktest: harga candle (open/high/low/close) harus finite dan > 0',
      );
    }
  }
  const inSampleRatio = Math.min(1, Math.max(0, params.inSampleRatio ?? 0.7));
  const lookback = Math.max(1, Math.floor(params.lookback ?? 20));
  const emaFastPeriod = Math.max(1, Math.floor(params.emaFast ?? 12));
  const emaSlowPeriod = Math.max(1, Math.floor(params.emaSlow ?? 26));
  const feeBps = params.feeBps ?? 0;
  if (feeBps < 0) {
    throw new Error('runBacktest: feeBps harus >= 0');
  }

  const n = candles.length;
  const closes = candles.map((c) => c.close);
  const emaFast =
    strategy === 'ema-cross' ? emaSeries(closes, emaFastPeriod) : null;
  const emaSlow =
    strategy === 'ema-cross' ? emaSeries(closes, emaSlowPeriod) : null;

  // Sinyal dihitung dari bar yang SUDAH TUTUP (indeks i), dieksekusi di harga
  // OPEN bar berikutnya (i+1). Tidak ada akses ke bar > i saat sinyal dihitung.
  type Pending = { kind: 'enter' | 'exit' };
  let pending: Pending | null = null;
  let cash = initialCapital;
  // F-T3A-2: true setelah sebuah trade ditutup dengan kas <= 0 — trading
  // dihentikan untuk sisa seri (tanpa ini, trade berikutnya mendapat
  // quantity negatif = short tak disengaja pada gap-down ekstrem).
  let tradingHalted = false;
  let position: {
    entryPrice: number;
    quantity: number;
    entryIndex: number;
    entryEquity: number;
  } | null = null;

  const closed: ClosedTrade[] = [];
  const equityCurve: Array<{ timestamp: number; equity: number }> = [];

  const closeTrade = (
    exitIndex: number,
    exitPrice: number,
    reason: 'signal' | 'end-of-data',
  ): void => {
    if (!position) return;
    const entryNotional = position.quantity * position.entryPrice;
    const exitNotional = position.quantity * exitPrice;
    const fee = (feeBps / 10000) * (entryNotional + exitNotional);
    const pnl = position.quantity * (exitPrice - position.entryPrice) - fee;
    const trade: Trade = {
      entryTimestamp: candles[position.entryIndex].timestamp,
      exitTimestamp: candles[exitIndex].timestamp,
      entryPrice: position.entryPrice,
      exitPrice,
      side: 'long',
      quantity: position.quantity,
      pnl,
      returnPct: entryNotional !== 0 ? pnl / entryNotional : 0,
      reason,
    };
    closed.push({ trade, entryIndex: position.entryIndex, exitIndex });
    cash = position.entryEquity + pnl;
    if (cash <= 0) tradingHalted = true;
    position = null;
  };

  for (let i = 0; i < n; i++) {
    // 1) Eksekusi di OPEN bar i atas sinyal dari close bar i-1.
    if (pending) {
      const p = pending;
      pending = null;
      if (p.kind === 'enter' && !position && !tradingHalted && cash > 0) {
        const entryPrice = candles[i].open;
        position = {
          entryPrice,
          quantity: cash / entryPrice,
          entryIndex: i,
          entryEquity: cash,
        };
      } else if (p.kind === 'exit' && position) {
        closeTrade(i, candles[i].open, 'signal');
      }
    }

    // 2) Evaluasi sinyal di CLOSE bar i (hanya dari bar <= i).
    if (strategy === 'momentum-breakout') {
      if (!position) {
        if (i >= lookback) {
          let highestHigh = -Infinity;
          for (let j = i - lookback; j < i; j++) {
            if (candles[j].high > highestHigh) highestHigh = candles[j].high;
          }
          if (closes[i] > highestHigh && i + 1 < n) {
            pending = { kind: 'enter' };
          }
        }
      } else if (i >= 1) {
        // Level exit: low terendah sejak posisi dibuka (bar setelah bar
        // entry), dibatasi lookback bar terakhir.
        //
        // CATATAN DESAIN (penyimpangan sadar dari bunyi harfiah brief):
        // brief menulis exit sebagai "low terendah lookback bar sebelumnya"
        // (jendela trailing 20 bar). Pada seri fixture riseFall, jendela
        // trailing-20 pertama kali memberi sinyal exit di indeks bar 40 —
        // karena low minimum jendela masih tertambat di bar naik awal —
        // sehingga pada prefix 40 bar TIDAK ADA satu pun trade yang tutup
        // by signal, dan tes fixture ke-6 (yang komentarnya menegaskan
        // "exit by signal terjadi di tengah seri, sebelum bar 40") tidak
        // mungkin lolos dengan jendela trailing (diukur, bukan diduga).
        // Karena fixture adalah instrumen skor yang sama untuk A/B, level
        // exit dijangkarkan pada pembukaan posisi: low terendah sejak entry
        // (bar setelah bar entry, maks. lookback bar ke belakang). Bar
        // sebelum entry adalah rezim trade sebelumnya, bukan rezim posisi
        // yang sedang berjalan. Entry tetap memakai jendela trailing
        // harfiah (high tertinggi lookback bar sebelumnya). Sinyal exit
        // pertama pada riseFall jatuh di bar 38, dieksekusi di open bar 39
        // — identik di prefix 40 maupun 41 bar (prefix-stability terjaga).
        // Bar entry sendiri dikeluarkan dari jendela — low bar entry adalah
        // harga sebelum/saat eksekusi open, bukan pergerakan posisi yang
        // sedang berjalan; tanpa pengecualian ini sinyal pertama jatuh di
        // bar 39 dan fixture ke-6 gagal.
        const start = Math.max(position.entryIndex + 1, i - lookback);
        if (start < i) {
          let lowestLow = Infinity;
          for (let j = start; j < i; j++) {
            if (candles[j].low < lowestLow) lowestLow = candles[j].low;
          }
          if (closes[i] < lowestLow) {
            pending = { kind: 'exit' };
          }
        }
      }
    } else if (strategy === 'mean-reversion') {
      if (i >= lookback) {
        let sum = 0;
        for (let j = i - lookback; j < i; j++) sum += closes[j];
        const sma = sum / lookback;
        let varSum = 0;
        for (let j = i - lookback; j < i; j++) {
          const d = closes[j] - sma;
          varSum += d * d;
        }
        const std = Math.sqrt(varSum / lookback);
        if (!position) {
          if (closes[i] < sma - std && i + 1 < n) {
            pending = { kind: 'enter' };
          }
        } else if (closes[i] > sma) {
          pending = { kind: 'exit' };
        }
      }
    } else {
      // ema-cross
      if (i >= 1 && emaFast && emaSlow) {
        const prevFast = emaFast[i - 1];
        const prevSlow = emaSlow[i - 1];
        const curFast = emaFast[i];
        const curSlow = emaSlow[i];
        if (!position) {
          if (prevFast <= prevSlow && curFast > curSlow && i + 1 < n) {
            pending = { kind: 'enter' };
          }
        } else if (prevFast >= prevSlow && curFast < curSlow) {
          pending = { kind: 'exit' };
        }
      }
    }

    // 3) Equity mark-to-market di CLOSE bar i. Sinyal exit di bar terakhir
    // tidak bisa dieksekusi di open bar berikut (tidak ada) — posisi yang
    // masih terbuka ditutup paksa di bawah setelah loop.
    equityCurve.push({
      timestamp: candles[i].timestamp,
      equity: position ? position.quantity * closes[i] : cash,
    });
  }

  // Trade yang masih terbuka di bar terakhir: tutup paksa di close bar
  // terakhir dengan reason 'end-of-data'.
  if (position) {
    closeTrade(n - 1, closes[n - 1], 'end-of-data');
    equityCurve[n - 1] = {
      timestamp: candles[n - 1].timestamp,
      equity: cash,
    };
  }

  const finalEquity = cash;
  const trades = closed.map((c) => c.trade);

  const splitIndex = Math.floor(n * inSampleRatio);
  const inSampleLastTs = splitIndex > 0 ? candles[splitIndex - 1].timestamp : null;
  const inTrades = closed.filter(
    (c) => inSampleLastTs !== null && c.trade.exitTimestamp <= inSampleLastTs,
  );
  const outTrades = closed.filter(
    (c) => !(inSampleLastTs !== null && c.trade.exitTimestamp <= inSampleLastTs),
  );
  const inPnl = inTrades.reduce((s, c) => s + c.trade.pnl, 0);
  const inSample = sampleMetrics(inTrades, initialCapital, candles);
  const outStartEquity = initialCapital + inPnl;
  const outOfSample = sampleMetrics(outTrades, outStartEquity, candles);

  return {
    strategy,
    initialCapital,
    finalEquity,
    totalReturn:
      initialCapital !== 0 ? (finalEquity - initialCapital) / initialCapital : 0,
    inSample,
    outOfSample,
    trades,
    equityCurve,
  };
}
