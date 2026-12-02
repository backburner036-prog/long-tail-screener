/**
 * Tabel screener (T2): token, issuer, harga, market cap, volume 24j,
 * perubahan 24j. Sorting per kolom via header. Kolom bintang = watchlist.
 */
import type { IssuerQuote } from '../../lib/coingecko/index.ts';
import type { SortDirection, SortKey } from '../../app/screener/filters.ts';
import { formatCompactUsd, formatPct, formatUsd } from './format.ts';

interface ScreenerTableProps {
  quotes: IssuerQuote[];
  sortKey: SortKey;
  sortDirection: SortDirection;
  onSortChange: (key: SortKey, direction: SortDirection) => void;
  watchlistIds: ReadonlySet<string>;
  onToggleWatchlist: (quote: IssuerQuote) => void;
  /**
   * Pesan saat `quotes` kosong. Default: hasil filter kosong.
   * Pemanggil wajib mengisi pesan berbeda bila 0 baris datang dari API
   (bukan karena filter) — lihat F-T2-2.
   */
  emptyMessage?: string;
}

const COLUMNS: Array<{ key: SortKey; label: string; numeric?: boolean }> = [
  { key: 'symbol', label: 'Token' },
  { key: 'issuer', label: 'Issuer' },
  { key: 'currentPrice', label: 'Harga', numeric: true },
  { key: 'marketCap', label: 'Market cap', numeric: true },
  { key: 'totalVolume', label: 'Volume 24j', numeric: true },
  { key: 'priceChangePercentage24h', label: 'Perubahan 24j', numeric: true },
];

export function ScreenerTable({
  quotes,
  sortKey,
  sortDirection,
  onSortChange,
  watchlistIds,
  onToggleWatchlist,
  emptyMessage = 'Tidak ada token yang cocok dengan filter. Longgarkan filter atau reset.',
}: ScreenerTableProps) {
  if (quotes.length === 0) {
    return (
      <p style={{ padding: 16, color: '#5c5344' }}>
        {emptyMessage}
      </p>
    );
  }

  const onHeaderClick = (key: SortKey) => {
    if (key === sortKey) {
      onSortChange(key, sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      onSortChange(key, key === 'symbol' || key === 'issuer' ? 'asc' : 'desc');
    }
  };

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 14 }}>
        <thead>
          <tr style={{ background: '#1f3a5f', color: '#f7f1e5' }}>
            <th style={{ padding: '8px 10px', textAlign: 'left', width: 36 }}>
              <span aria-hidden="true">★</span>
              <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                Watchlist
              </span>
            </th>
            {COLUMNS.map((col) => (
              <th
                key={col.key}
                style={{ padding: '8px 10px', textAlign: col.numeric ? 'right' : 'left' }}
              >
                <button
                  type="button"
                  onClick={() => onHeaderClick(col.key)}
                  aria-sort={
                    sortKey === col.key
                      ? sortDirection === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'inherit',
                    cursor: 'pointer',
                    font: 'inherit',
                    fontWeight: 700,
                    padding: 0,
                  }}
                >
                  {col.label}
                  {sortKey === col.key ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : ''}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {quotes.map((q, i) => {
            const inWatchlist = watchlistIds.has(q.coinId);
            const change = q.priceChangePercentage24h;
            return (
              <tr
                key={q.coinId}
                style={{ background: i % 2 === 0 ? '#fffdf7' : '#f3ecdc' }}
              >
                <td style={{ padding: '8px 10px' }}>
                  <button
                    type="button"
                    onClick={() => onToggleWatchlist(q)}
                    aria-pressed={inWatchlist}
                    aria-label={`${inWatchlist ? 'Hapus' : 'Tambah'} ${q.symbol} ${inWatchlist ? 'dari' : 'ke'} watchlist`}
                    title={inWatchlist ? 'Hapus dari watchlist' : 'Tambah ke watchlist'}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: 16,
                      color: inWatchlist ? '#c1552b' : '#9a8f78',
                      padding: 0,
                    }}
                  >
                    {inWatchlist ? '★' : '☆'}
                  </button>
                </td>
                <td style={{ padding: '8px 10px' }}>
                  <strong>{q.symbol}</strong>
                  <br />
                  <span style={{ fontSize: 12, color: '#5c5344' }}>{q.name}</span>
                  {q.underlyingTicker ? (
                    <span style={{ fontSize: 12, color: '#5c5344' }}>
                      {' '}
                      · {q.underlyingTicker}
                    </span>
                  ) : null}
                </td>
                <td style={{ padding: '8px 10px' }}>{q.issuer}</td>
                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                  {formatUsd(q.currentPrice)}
                </td>
                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                  {formatCompactUsd(q.marketCap)}
                </td>
                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                  {formatCompactUsd(q.totalVolume)}
                </td>
                <td
                  style={{
                    padding: '8px 10px',
                    textAlign: 'right',
                    color:
                      change === null ? 'inherit' : change >= 0 ? '#1d7a3d' : '#b3261e',
                    fontWeight: 600,
                  }}
                >
                  {formatPct(change)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
