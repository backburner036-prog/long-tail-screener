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

      {/* Q-FINAL-1: pola sama dengan Backtester — label di atas input,
          4 kolom grid dengan gap yang sama. */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: 16,
        }}
      >
        <label style={fieldStyle}>
          Ekuitas
          <input
            type="number"
            value={equity}
            onChange={(e) => setEquity(e.target.value)}
            style={inputStyle}
          />
        </label>
        <label style={fieldStyle}>
          Risk %
          <input
            type="number"
            step="0.1"
            value={riskPct}
            onChange={(e) => setRiskPct(e.target.value)}
            style={inputStyle}
          />
        </label>
        <label style={fieldStyle}>
          Harga entry
          <input
            type="number"
            value={entryPrice}
            onChange={(e) => setEntryPrice(e.target.value)}
            style={inputStyle}
          />
        </label>
        <label style={fieldStyle}>
          Harga stop
          <input
            type="number"
            value={stopPrice}
            onChange={(e) => setStopPrice(e.target.value)}
            style={inputStyle}
          />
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

      {/* Q-FINAL-2: panel penjelasan/rumus supaya tab tidak kosong
          secara struktural. */}
      <div
        style={{
          marginTop: 24,
          border: '1px solid #c9bda6',
          borderRadius: 10,
          background: '#ffffff',
          padding: '16px 20px',
        }}
      >
        <h3 style={{ margin: '0 0 8px', color: '#1f3a5f', fontSize: 16 }}>
          Cara menghitungnya
        </h3>
        <p style={{ margin: '0 0 8px', fontSize: 14 }}>
          <strong>Fixed-fractional:</strong> risk amount = ekuitas × risk % ÷
          100; quantity = risk amount ÷ |harga entry − harga stop|; notional =
          quantity × harga entry. Jadi berapa pun harga coin-nya, kerugian
          maksimal per trade tetap sebesar risk % dari ekuitas.
        </p>
        <p style={{ margin: '0 0 8px', fontSize: 14 }}>
          <strong>Kelly-lite:</strong> f* = win rate − (1 − win rate) ÷ payoff
          ratio, dengan payoff ratio = rata-rata menang ÷ rata-rata kalah dari
          hasil backtest. Kelly-lite memakai setengah Kelly penuh (½ × f*)
          supaya ukuran posisi lebih aman dari varians.
        </p>
        <p style={{ margin: 0, fontSize: 14 }}>
          <strong>Cara pakai singkat:</strong> isi ekuitas dan risk % (umumnya
          1%), masukkan harga entry dan harga stop dari rencana trademu, lalu
          pakai quantity hasil hitungan. Jalankan backtest dulu agar saran
          Kelly muncul — kalau Kelly = 0, berarti tidak ada edge, jangan
          pakai ukuran Kelly.
        </p>
      </div>

      <BatikStrip />
    </section>
  );
}
