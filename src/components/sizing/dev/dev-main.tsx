/**
 * Dev harness T4 — HANYA untuk verifikasi visual builder.
 * Jalan dengan: `npx vite src/components/sizing/dev --port 3209`
 * Bukan bagian dari App; wiring ke App.tsx dikerjakan koordinator (T5b).
 *
 * BacktestResult di sini BUKAN objek karangan: hasil `runBacktest` nyata
 * (kontrak beku T3) di atas candle sintetis naik-turun, strategi
 * momentum-breakout, modal 10.000.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { OHLCVCandle } from '../../../lib/coingecko/index.ts';
import { runBacktest } from '../../../lib/backtest/index.ts';
import { SizingPanel } from '../SizingPanel.tsx';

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

const riseFall = makeCandles([
  ...Array.from({ length: 30 }, (_, i) => 100 + i * 1.5),
  ...Array.from({ length: 30 }, (_, i) => 143.5 - (i + 1) * 1.5),
]);

const result = runBacktest({
  candles: riseFall,
  strategy: 'momentum-breakout',
  initialCapital: 10000,
});

const root = document.getElementById('root');
if (!root) {
  throw new Error('dev harness: #root tidak ditemukan');
}
createRoot(root).render(
  <StrictMode>
    <main>
      <h1>Ekor Panjang — Sizing (dev T4)</h1>
      <p>
        Backtest nyata: {result.trades.length} trade, final equity{' '}
        {result.finalEquity.toFixed(2)}
      </p>
      <SizingPanel backtestResult={result} defaultEquity={10000} defaultEntryPrice={100} />
      <h2>Tanpa backtest</h2>
      <SizingPanel backtestResult={null} />
    </main>
  </StrictMode>,
);
