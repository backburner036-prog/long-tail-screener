/**
 * Panel watchlist lokal (T2): daftar token yang disimpan, harga terakhir
 * dari data cache, alert threshold (di atas / di bawah) + badge saat
 * tercapai. Tanpa akun, tanpa notifikasi browser.
 */
import { useState } from 'react';
import type { IssuerQuote } from '../../lib/coingecko/index.ts';
import type { TriggeredAlert, WatchlistEntry } from '../../app/screener/watchlist.ts';
import { BatikBand } from './BatikBand.tsx';
import { formatUsd } from './format.ts';

interface WatchlistPanelProps {
  entries: WatchlistEntry[];
  quotesById: ReadonlyMap<string, IssuerQuote>;
  triggered: TriggeredAlert[];
  onRemove: (coinId: string) => void;
  onAddAlert: (coinId: string, direction: 'above' | 'below', price: number) => void;
  onRemoveAlert: (coinId: string, alertId: string) => void;
}

export function WatchlistPanel({
  entries,
  quotesById,
  triggered,
  onRemove,
  onAddAlert,
  onRemoveAlert,
}: WatchlistPanelProps) {
  const [direction, setDirection] = useState<'above' | 'below'>('above');
  const [price, setPrice] = useState('');
  const [targetCoinId, setTargetCoinId] = useState<string | null>(null);

  const triggeredByCoin = new Map<string, TriggeredAlert[]>();
  for (const t of triggered) {
    const list = triggeredByCoin.get(t.entry.coinId) ?? [];
    list.push(t);
    triggeredByCoin.set(t.entry.coinId, list);
  }

  return (
    <section aria-label="Watchlist">
      <BatikBand />
      {entries.length === 0 ? (
        <p style={{ padding: 16, color: '#5c5344' }}>
          Watchlist masih kosong. Tambahkan token dari tabel screener (tombol
          bintang) — tersimpan lokal di browser ini, tanpa akun.
        </p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: '12px 0', display: 'grid', gap: 12 }}>
          {entries.map((entry) => {
            const quote = quotesById.get(entry.coinId);
            const hits = triggeredByCoin.get(entry.coinId) ?? [];
            return (
              <li
                key={entry.coinId}
                style={{
                  border: '1px solid #c9bda6',
                  borderLeft: '6px solid #d9a441',
                  borderRadius: 10,
                  padding: 12,
                  background: '#fffdf7',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'baseline' }}>
                  <strong style={{ fontSize: 16 }}>{entry.symbol}</strong>
                  <span style={{ fontSize: 13, color: '#5c5344' }}>{entry.name}</span>
                  <span style={{ fontSize: 14 }}>
                    {quote ? formatUsd(quote.currentPrice) : 'harga belum dimuat'}
                  </span>
                  {hits.map((h) => (
                    <span
                      key={h.alert.id}
                      style={{
                        fontSize: 12,
                        background: '#c1552b',
                        color: '#fff',
                        borderRadius: 4,
                        padding: '2px 6px',
                        fontWeight: 700,
                      }}
                    >
                      Alert tercapai: {h.alert.direction === 'above' ? '≥' : '≤'}{' '}
                      {formatUsd(h.alert.price)}
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => onRemove(entry.coinId)}
                    style={{
                      marginLeft: 'auto',
                      background: 'none',
                      border: '1px solid #b3261e',
                      color: '#b3261e',
                      borderRadius: 6,
                      padding: '4px 8px',
                      cursor: 'pointer',
                      fontSize: 12,
                    }}
                  >
                    Hapus
                  </button>
                </div>

                {entry.alerts.length > 0 ? (
                  <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0', display: 'grid', gap: 4 }}>
                    {entry.alerts.map((a) => (
                      <li key={a.id} style={{ fontSize: 13 }}>
                        Alert harga {a.direction === 'above' ? 'di atas' : 'di bawah'}{' '}
                        {formatUsd(a.price)}
                        <button
                          type="button"
                          onClick={() => onRemoveAlert(entry.coinId, a.id)}
                          aria-label={`Hapus alert ${a.direction} ${a.price} untuk ${entry.symbol}`}
                          style={{
                            marginLeft: 8,
                            background: 'none',
                            border: 'none',
                            color: '#b3261e',
                            cursor: 'pointer',
                            fontSize: 12,
                          }}
                        >
                          hapus
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const n = Number(price);
                    if (targetCoinId === entry.coinId && Number.isFinite(n) && n > 0) {
                      onAddAlert(entry.coinId, direction, n);
                      setPrice('');
                    }
                  }}
                  style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}
                >
                  <label style={{ fontSize: 13 }}>
                    Alert harga{' '}
                    <select
                      value={targetCoinId === entry.coinId ? direction : 'above'}
                      onChange={(e) => {
                        setTargetCoinId(entry.coinId);
                        setDirection(e.target.value as 'above' | 'below');
                      }}
                      style={{ padding: '4px 6px', borderRadius: 6, border: '1px solid #c9bda6' }}
                    >
                      <option value="above">di atas</option>
                      <option value="below">di bawah</option>
                    </select>
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={targetCoinId === entry.coinId ? price : ''}
                    onChange={(e) => {
                      setTargetCoinId(entry.coinId);
                      setPrice(e.target.value);
                    }}
                    placeholder="harga USD"
                    aria-label={`Harga threshold alert untuk ${entry.symbol}`}
                    style={{
                      padding: '5px 8px',
                      border: '1px solid #c9bda6',
                      borderRadius: 6,
                      width: 120,
                      fontSize: 13,
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      padding: '5px 10px',
                      borderRadius: 6,
                      border: '1px solid #1f3a5f',
                      background: '#1f3a5f',
                      color: '#f7f1e5',
                      cursor: 'pointer',
                      fontSize: 13,
                    }}
                  >
                    Tambah alert
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
      <p style={{ fontSize: 12, color: '#5c5344', marginTop: 12 }}>
        Data by Coingecko API
      </p>
    </section>
  );
}
