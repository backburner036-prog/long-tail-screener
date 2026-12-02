/**
 * BacktestPanel (T5b) — panel backtester mandiri.
 *
 * Alur: pilih coin (dari `fetchTokenizedStocks`, default saham tokenisasi
 * pertama; bila daftar kosong/error → pesan ramah + input id manual) →
 * pilih strategi + parameter → `fetchMarketChart` (365 hari) →
 * `runBacktest` (kontrak beku T3) → kurva ekuitas (SVG digambar tangan),
 * metrik in-sample DAN out-of-sample, tabel trade, catatan metodologi.
 * Error API tampil sebagai pesan ramah, bukan crash. Panel ini WAJIB
 * menampilkan "Data by Coingecko API".
 *
 * R1: hasil terakhir diteruskan ke App via prop `onResult` agar tab
 * "Sizing & Risiko" (T4) bisa memakainya — App menyimpan, panel tidak
 * perlu tahu tab itu.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  fetchMarketChart,
  fetchTokenizedStocks,
  type IssuerQuote,
} from '../../lib/coingecko/index.ts';
import {
  runBacktest,
  type BacktestResult,
  type StrategyId,
} from '../../lib/backtest/index.ts';
import { friendlyErrorMessage } from '../../app/screener/index.ts';
import { equityCurvePath, equityCurvePoints } from './equityChart.ts';

const STRATEGIES: readonly { id: StrategyId; label: string }[] = [
  { id: 'momentum-breakout', label: 'Momentum Breakout' },
  { id: 'mean-reversion', label: 'Mean Reversion' },
  { id: 'ema-cross', label: 'EMA Cross' },
];

const CHART_DAYS = 365;
const CHART_WIDTH = 640;
const CHART_HEIGHT = 220;

const fieldStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  fontSize: 14,
  minWidth: 140,
};

const inputStyle: React.CSSProperties = {
  padding: '8px 10px',
  borderRadius: 8,
  border: '1px solid #c9bda6',
  fontSize: 14,
  background: '#ffffff',
  color: '#1f2937',
};

function formatUsd(n: number): string {
  return `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

function formatPct(n: number): string {
  return `${(n * 100).toFixed(2)}%`;
}

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatProfitFactor(pf: number): string {
  if (!Number.isFinite(pf)) return '—';
  return pf.toFixed(2);
}

export interface BacktestPanelProps {
  /** Dipanggil dengan hasil terakhir setiap kali backtest berhasil jalan. */
  onResult?: (result: BacktestResult) => void;
}

export function BacktestPanel({ onResult }: BacktestPanelProps) {
  const [quotes, setQuotes] = useState<IssuerQuote[]>([]);
  const [quotesLoading, setQuotesLoading] = useState(true);
  const [quotesError, setQuotesError] = useState<string | null>(null);
  const [coinId, setCoinId] = useState('');
  const [manualId, setManualId] = useState('');
  const [strategy, setStrategy] = useState<StrategyId>('momentum-breakout');
  const [initialCapital, setInitialCapital] = useState(10_000);
  const [lookback, setLookback] = useState(20);
  const [feeBps, setFeeBps] = useState(10);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BacktestResult | null>(null);

  // Q-FINAL-5: pemuatan daftar coin diekstrak jadi fungsi sendiri supaya
  // tombol "Coba lagi" di error box bisa memicu ulang fetch yang gagal.
  const loadQuotes = useCallback(() => {
    let cancelled = false;
    setQuotesLoading(true);
    setQuotesError(null);
    fetchTokenizedStocks({ perPage: 100 })
      .then((list) => {
        if (cancelled) return;
        setQuotes(list);
        setQuotesError(null);
        if (list.length > 0) setCoinId(list[0].coinId);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setQuotes([]);
        setQuotesError(friendlyErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setQuotesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => loadQuotes(), [loadQuotes]);

  const effectiveCoinId = quotes.length > 0 ? coinId : manualId.trim();

  async function handleRun() {
    if (!effectiveCoinId) {
      setError('Pilih coin dulu, atau isi ID coin manual.');
      return;
    }
    if (!Number.isFinite(initialCapital) || initialCapital <= 0) {
      setError('Modal awal harus angka lebih dari 0.');
      return;
    }
    if (!Number.isFinite(lookback) || lookback < 1) {
      setError('Lookback harus angka minimal 1.');
      return;
    }
    if (!Number.isFinite(feeBps) || feeBps < 0) {
      setError('Fee harus angka minimal 0.');
      return;
    }
    setRunning(true);
    setError(null);
    // F-T5B-2 (review Pattimura): hasil lama dibersihkan saat run baru
    // dimulai, supaya tidak dibaca sebagai hasil parameter yang baru.
    setResult(null);
    try {
      const chart = await fetchMarketChart(effectiveCoinId, {
        vsCurrency: 'usd',
        days: CHART_DAYS,
      });
      const backtestResult = runBacktest({
        candles: chart.candles,
        strategy,
        initialCapital,
        lookback,
        feeBps,
      });
      setResult(backtestResult);
      onResult?.(backtestResult);
    } catch (err: unknown) {
      setError(friendlyErrorMessage(err));
    } finally {
      setRunning(false);
    }
  }

  const points = result
    ? equityCurvePoints(result.equityCurve, CHART_WIDTH, CHART_HEIGHT)
    : [];
  const path = equityCurvePath(points);
  const selectedQuote = quotes.find((q) => q.coinId === coinId);
  const shownTrades = result ? result.trades.slice(0, 100) : [];

  return (
    <section aria-label="Backtester">
      <h2 style={{ margin: '0 0 4px', color: '#1f3a5f' }}>Backtester</h2>
      <p style={{ margin: '0 0 16px', fontSize: 14, color: '#6b6375' }}>
        Uji strategi pada data harga {CHART_DAYS} hari terakhir. Data by Coingecko API.
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end' }}>
        {quotesLoading ? (
          <p style={{ fontSize: 14 }}>Memuat daftar saham tokenisasi…</p>
        ) : quotes.length > 0 ? (
          <label style={fieldStyle}>
            Coin
            <select
              value={coinId}
              onChange={(e) => setCoinId(e.target.value)}
              style={inputStyle}
            >
              {quotes.map((q) => (
                <option key={`${q.issuer}-${q.coinId}`} value={q.coinId}>
                  {q.name} ({q.symbol}) — {q.issuer}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label style={fieldStyle}>
            ID coin (manual)
            <input
              value={manualId}
              onChange={(e) => setManualId(e.target.value)}
              placeholder="mis. nvidia-xstock"
              style={inputStyle}
            />
          </label>
        )}

        <label style={fieldStyle}>
          Strategi
          <select
            value={strategy}
            onChange={(e) => setStrategy(e.target.value as StrategyId)}
            style={inputStyle}
          >
            {STRATEGIES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label style={fieldStyle}>
          Modal awal (USD)
          <input
            type="number"
            min={1}
            value={initialCapital}
            onChange={(e) => setInitialCapital(Number(e.target.value))}
            style={inputStyle}
          />
        </label>

        <label style={fieldStyle}>
          Lookback (bar)
          <input
            type="number"
            min={1}
            value={lookback}
            onChange={(e) => setLookback(Number(e.target.value))}
            style={inputStyle}
          />
        </label>

        <label style={fieldStyle}>
          Fee (bps, dua kaki)
          <input
            type="number"
            min={0}
            value={feeBps}
            onChange={(e) => setFeeBps(Number(e.target.value))}
            style={inputStyle}
          />
        </label>

        <button
          type="button"
          onClick={() => void handleRun()}
          disabled={running || quotesLoading}
          style={{
            padding: '10px 20px',
            borderRadius: 8,
            border: 'none',
            background: '#c1552b',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: 14,
            cursor: running || quotesLoading ? 'wait' : 'pointer',
          }}
        >
          {running ? 'Menjalankan…' : 'Jalankan Backtest'}
        </button>
      </div>

      {/* Q-FINAL-5: gaya error-state disamakan dengan Screener — kotak pink
          ber-border merah + tombol "Coba lagi" yang memuat ulang daftar
          coin (memanggil loadQuotes yang sama dengan mount awal). */}
      {quotesError && (
        <div
          role="alert"
          style={{
            marginTop: 16,
            border: '1px solid #b3261e',
            background: '#fdecea',
            borderRadius: 10,
            padding: 16,
          }}
        >
          <p style={{ margin: '0 0 12px', fontSize: 14 }}>
            {quotesError} Kamu tetap bisa isi ID coin manual di atas — daftar
            coin gagal dimuat, bukan aplikasinya.
          </p>
          <button
            type="button"
            onClick={() => void loadQuotes()}
            disabled={quotesLoading}
            style={{
              padding: '8px 14px',
              borderRadius: 6,
              border: '1px solid #1f3a5f',
              background: '#1f3a5f',
              color: '#f7f1e5',
              cursor: quotesLoading ? 'wait' : 'pointer',
            }}
          >
            Coba lagi
          </button>
        </div>
      )}
      {quotes.length === 0 && !quotesLoading && !quotesError && (
        <p style={{ fontSize: 14 }}>
          Daftar saham tokenisasi kosong saat ini. Isi ID coin manual untuk
          menjalankan backtest.
        </p>
      )}
      {error && (
        <div
          role="alert"
          style={{
            marginTop: 16,
            border: '1px solid #b3261e',
            background: '#fdecea',
            borderRadius: 10,
            padding: 16,
          }}
        >
          <p style={{ margin: 0, fontSize: 14 }}>{error}</p>
        </div>
      )}

      {running && !result && (
        <p role="status" style={{ fontSize: 14 }}>
          Menjalankan backtest baru…
        </p>
      )}

      {result && (
        <div style={{ marginTop: 24 }}>
          <h3 style={{ margin: '0 0 8px', color: '#1f3a5f' }}>
            Hasil — {selectedQuote?.name ?? effectiveCoinId} ·{' '}
            {STRATEGIES.find((s) => s.id === result.strategy)?.label ?? result.strategy}
          </h3>
          <p style={{ margin: '0 0 12px', fontSize: 14 }}>
            Modal awal {formatUsd(result.initialCapital)} → ekuitas akhir{' '}
            {formatUsd(result.finalEquity)} ({formatPct(result.totalReturn)}).
          </p>

          <svg
            role="img"
            aria-label="Kurva ekuitas hasil backtest"
            width={CHART_WIDTH}
            height={CHART_HEIGHT}
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            style={{
              display: 'block',
              maxWidth: '100%',
              height: 'auto',
              background: '#ffffff',
              border: '1px solid #c9bda6',
              borderRadius: 8,
            }}
          >
            <path d={path} fill="none" stroke="#1f3a5f" strokeWidth="2" />
          </svg>

          <h4 style={{ margin: '20px 0 8px', color: '#1f3a5f' }}>Metrik</h4>
          <table style={{ borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '6px 12px 6px 0' }}>Metrik</th>
                <th style={{ textAlign: 'right', padding: '6px 12px' }}>In-sample (70%)</th>
                <th style={{ textAlign: 'right', padding: '6px 12px' }}>Out-of-sample (30%)</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ['Trade', String(result.inSample.trades), String(result.outOfSample.trades)],
                  ['Win rate', formatPct(result.inSample.winRate), formatPct(result.outOfSample.winRate)],
                  ['Profit factor', formatProfitFactor(result.inSample.profitFactor), formatProfitFactor(result.outOfSample.profitFactor)],
                  ['Max drawdown', formatPct(result.inSample.maxDrawdown), formatPct(result.outOfSample.maxDrawdown)],
                  ['Total return', formatPct(result.inSample.totalReturn), formatPct(result.outOfSample.totalReturn)],
                ] as const
              ).map(([label, inVal, outVal]) => (
                <tr key={label} style={{ borderTop: '1px solid #e5e4e7' }}>
                  <td style={{ padding: '6px 12px 6px 0' }}>{label}</td>
                  <td style={{ textAlign: 'right', padding: '6px 12px' }}>{inVal}</td>
                  <td style={{ textAlign: 'right', padding: '6px 12px' }}>{outVal}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h4 style={{ margin: '20px 0 8px', color: '#1f3a5f' }}>
            Trade ({result.trades.length}
            {result.trades.length > shownTrades.length
              ? ` — menampilkan ${shownTrades.length} pertama`
              : ''}
            )
          </h4>
          {result.trades.length === 0 ? (
            <p style={{ fontSize: 14 }}>Tidak ada trade pada periode ini.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ borderCollapse: 'collapse', fontSize: 13, minWidth: 640 }}>
                <thead>
                  <tr>
                    {['Masuk', 'Keluar', 'Harga masuk', 'Harga keluar', 'PnL', 'Return', 'Alasan'].map(
                      (h) => (
                        <th key={h} style={{ textAlign: 'left', padding: '6px 12px 6px 0' }}>
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {shownTrades.map((t) => (
                    <tr key={`${t.entryTimestamp}-${t.exitTimestamp}`} style={{ borderTop: '1px solid #e5e4e7' }}>
                      <td style={{ padding: '6px 12px 6px 0' }}>{formatDate(t.entryTimestamp)}</td>
                      <td style={{ padding: '6px 12px 6px 0' }}>{formatDate(t.exitTimestamp)}</td>
                      <td style={{ padding: '6px 12px 6px 0' }}>{formatUsd(t.entryPrice)}</td>
                      <td style={{ padding: '6px 12px 6px 0' }}>{formatUsd(t.exitPrice)}</td>
                      <td style={{ padding: '6px 12px 6px 0', color: t.pnl >= 0 ? '#166534' : '#991b1b' }}>
                        {formatUsd(t.pnl)}
                      </td>
                      <td style={{ padding: '6px 12px 6px 0' }}>{formatPct(t.returnPct)}</td>
                      <td style={{ padding: '6px 12px 6px 0' }}>
                        {t.reason === 'signal' ? 'Sinyal' : 'Akhir data'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h4 style={{ margin: '20px 0 8px', color: '#1f3a5f' }}>Catatan metodologi</h4>
          <ul style={{ fontSize: 13, color: '#6b6375', margin: 0, paddingLeft: 20 }}>
            <li>
              Split in-sample / out-of-sample 70% / 30% berdasarkan waktu keluar
              trade (exitTimestamp) — metrik out-of-sample mengukur performa di
              data yang tidak dipakai untuk membentuk sinyal.
            </li>
            <li>
              Tanpa lookahead: sinyal dihitung dari bar yang sudah tutup,
              dieksekusi di harga open bar berikutnya.
            </li>
            <li>
              All-in long-only; fee dua kaki (masuk + keluar) sebesar feeBps
              yang diisi di atas, dipotong dari tiap trade.
            </li>
            <li>Data by Coingecko API.</li>
          </ul>
        </div>
      )}
    </section>
  );
}
