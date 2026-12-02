/**
 * T4 — SizingPanel: kalkulator position sizing + saran Kelly dari backtest.
 *
 * Input yang bisa diedit (ekuitas, risk %, harga entry, harga stop) +
 * hasil fixed-fractional (risk amount, quantity, notional) + saran Kelly
 * dari `backtestResult` bila tidak null. Input tidak valid tidak melempar
 * ke layar — ditampilkan sebagai pesan kesalahan (validasi throw tetap
 * berlaku di fungsi murni `src/lib/sizing/`).
 *
 * Unsur Nusantara VISUAL: pita batik parang + mega mendung (SVG inline,
 * palet indigo/sogan/terakota/emas — pola yang sama dipakai T2), bukan
 * label teks. Setiap layar yang menampilkan angka turunan data WAJIB
 * menampilkan "Data by Coingecko API".
 */
import { useId, useState } from 'react';
import type { ReactElement } from 'react';
import type { BacktestResult } from '../../lib/backtest/index.ts';
import { fixedFractionalSize, kellyFromBacktest } from '../../lib/sizing/index.ts';

export interface SizingPanelProps {
  backtestResult: BacktestResult | null;
  defaultEquity?: number;
  defaultEntryPrice?: number;
}

function fmt(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return '—';
  return n.toFixed(digits);
}

/** Pita batik parang + mega mendung (dekorasi, aria-hidden). */
function BatikStrip(): ReactElement {
  const id = useId();
  const patternId = `batik-parang-sizing-${id}`;
  return (
    <svg aria-hidden="true" width="100%" height="12" preserveAspectRatio="none" style={{ display: 'block' }}>
      <defs>
        <pattern id={patternId} width="56" height="28" patternUnits="userSpaceOnUse">
          <rect width="56" height="28" fill="#1f3a5f" />
          <path d="M-6 30 L22 -2 M6 30 L34 -2" stroke="#8a5a2b" strokeWidth="4" fill="none" />
          <path d="M18 30 L46 -2" stroke="#d9a441" strokeWidth="2" fill="none" />
          <path d="M40 26 A8 8 0 0 1 56 26" stroke="#c1552b" strokeWidth="2.5" fill="none" />
          <path d="M43 26 A5 5 0 0 1 53 26" stroke="#d9a441" strokeWidth="1.5" fill="none" />
          <circle cx="28" cy="14" r="1.6" fill="#d9a441" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}

export function SizingPanel(props: SizingPanelProps): ReactElement {
  const { backtestResult, defaultEquity = 10000, defaultEntryPrice = 100 } = props;
  const [equity, setEquity] = useState(String(defaultEquity));
  const [riskPct, setRiskPct] = useState('1');
  const [entryPrice, setEntryPrice] = useState(String(defaultEntryPrice));
  const [stopPrice, setStopPrice] = useState(String(defaultEntryPrice * 0.9));

  let size: { riskAmount: number; quantity: number; notional: number } | null = null;
  let sizeError: string | null = null;
  try {
    size = fixedFractionalSize({
      equity: Number(equity),
      riskPct: Number(riskPct),
      entryPrice: Number(entryPrice),
      stopPrice: Number(stopPrice),
    });
  } catch (e) {
    sizeError = e instanceof Error ? e.message : 'Input tidak valid';
  }

  const kelly = backtestResult ? kellyFromBacktest(backtestResult) : null;

  return (
    <section aria-label="Position sizing">
      <BatikStrip />
      <h2>Position Sizing &amp; Risiko</h2>

      <div>
        <label>
          Ekuitas
          <input type="number" value={equity} onChange={(e) => setEquity(e.target.value)} />
        </label>
        <label>
          Risk %
          <input type="number" step="0.1" value={riskPct} onChange={(e) => setRiskPct(e.target.value)} />
        </label>
        <label>
          Harga entry
          <input type="number" value={entryPrice} onChange={(e) => setEntryPrice(e.target.value)} />
        </label>
        <label>
          Harga stop
          <input type="number" value={stopPrice} onChange={(e) => setStopPrice(e.target.value)} />
        </label>
      </div>

      {sizeError ? (
        <p role="alert">{sizeError}</p>
      ) : size ? (
        <dl>
          <div>
            <dt>Risk amount</dt>
            <dd>{fmt(size.riskAmount)}</dd>
          </div>
          <div>
            <dt>Quantity</dt>
            <dd>{fmt(size.quantity, 4)}</dd>
          </div>
          <div>
            <dt>Notional</dt>
            <dd>{fmt(size.notional)}</dd>
          </div>
        </dl>
      ) : null}

      {kelly ? (
        <div>
          <p>
            Kelly-lite menyarankan {(kelly.kellyLite * 100).toFixed(1)}% ekuitas per trade, dari{' '}
            {kelly.trades} trade backtest
          </p>
          <p>
            Win rate {(kelly.winRate * 100).toFixed(1)}% · payoff ratio{' '}
            {Number.isFinite(kelly.payoffRatio) ? kelly.payoffRatio.toFixed(2) : '∞'} · Kelly penuh{' '}
            {(kelly.kelly * 100).toFixed(1)}%
          </p>
          {kelly.kelly === 0 ? (
            <p role="alert">
              Peringatan: Kelly = 0 — tidak ada edge, jangan pakai ukuran Kelly.
            </p>
          ) : null}
        </div>
      ) : (
        <p>Jalankan backtest dulu untuk melihat saran Kelly.</p>
      )}

      <p>Data by Coingecko API</p>
      <BatikStrip />
    </section>
  );
}
