/**
 * ScreenerPage (T2) — halaman screener saham tokenisasi + banding issuer
 * + watchlist lokal untuk produk "Ekor Panjang".
 *
 * Data HANYA lewat export beku `src/lib/coingecko/index.ts`
 * (`fetchTokenizedStocks`). Free tier tanpa API key: `perPage` kecil.
 * State: loading / error (pesan ramah + retry) / kosong.
 * Setiap layar yang menampilkan data membawa "Data by Coingecko API".
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CoinGeckoError,
  fetchTokenizedStocks,
  type IssuerQuote,
} from '../../lib/coingecko/index.ts';
import {
  applyScreenerFilters,
  DEFAULT_FILTERS,
  sortQuotes,
  type ScreenerFilters,
  type SortDirection,
  type SortKey,
} from './filters.ts';
import { groupByUnderlying } from './issuerCompare.ts';
import {
  checkAlerts,
  WatchlistStore,
  type WatchlistEntry,
} from './watchlist.ts';
import { BatikBand } from '../../components/screener/BatikBand.tsx';
import { FilterBar } from '../../components/screener/FilterBar.tsx';
import { ScreenerTable } from '../../components/screener/ScreenerTable.tsx';
import { IssuerCompare } from '../../components/screener/IssuerCompare.tsx';
import { WatchlistPanel } from '../../components/screener/WatchlistPanel.tsx';

type View = 'screener' | 'compare' | 'watchlist';

/** Pesan ramah untuk error CoinGecko bertipe. */
export function friendlyErrorMessage(error: unknown): string {
  if (error instanceof CoinGeckoError) {
    switch (error.code) {
      case 'RATE_LIMITED':
        return 'Batas permintaan CoinGecko tercapai. Tunggu sebentar lalu coba lagi.';
      case 'NETWORK_ERROR':
        return 'Tidak bisa terhubung ke CoinGecko. Periksa koneksi lalu coba lagi.';
      case 'NOT_FOUND':
        return 'Data saham tokenisasi tidak ditemukan di CoinGecko.';
      case 'SERVER_ERROR':
        return 'CoinGecko sedang bermasalah. Coba lagi sebentar lagi.';
      default:
        // Pesan mentah dari client T1 bisa berisi detail teknis (URL/
        // parameter) — jangan ditampilkan ke pengguna (F-T2-5). Detail
        // tetap dicatat ke console untuk debugging.
        console.warn('[screener] CoinGeckoError tak dikenal:', error.code, error.message);
        return 'Gagal memuat data. Coba lagi.';
    }
  }
  return 'Gagal memuat data. Coba lagi.';
}

function getLocalStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

const tabStyle = (active: boolean): React.CSSProperties => ({
  padding: '8px 16px',
  borderRadius: '8px 8px 0 0',
  border: '1px solid #c9bda6',
  borderBottom: active ? '2px solid #c1552b' : '1px solid #c9bda6',
  background: active ? '#fffdf7' : '#e8dfca',
  color: '#1f3a5f',
  fontWeight: active ? 700 : 400,
  cursor: 'pointer',
  fontSize: 14,
});

export function ScreenerPage() {
  const [view, setView] = useState<View>('screener');
  const [quotes, setQuotes] = useState<IssuerQuote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ScreenerFilters>(DEFAULT_FILTERS);
  const [sortKey, setSortKey] = useState<SortKey>('marketCap');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const [store] = useState(() => {
    const storage = getLocalStorage();
    return storage ? new WatchlistStore(storage) : null;
  });
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>(() =>
    store ? store.load() : [],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // perPage kecil: free tier tanpa API key, hormati rate limit.
      const data = await fetchTokenizedStocks({ perPage: 50 });
      setQuotes(data);
    } catch (e) {
      setError(friendlyErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(
    () => sortQuotes(applyScreenerFilters(quotes, filters), sortKey, sortDirection),
    [quotes, filters, sortKey, sortDirection],
  );
  const groups = useMemo(() => groupByUnderlying(quotes), [quotes]);
  const quotesById = useMemo(
    () => new Map(quotes.map((q) => [q.coinId, q])),
    [quotes],
  );
  const triggered = useMemo(
    () => checkAlerts(watchlist, quotes),
    [watchlist, quotes],
  );
  const watchlistIds = useMemo(
    () => new Set(watchlist.map((e) => e.coinId)),
    [watchlist],
  );

  const toggleWatchlist = (quote: IssuerQuote) => {
    if (!store) return;
    setWatchlist((prev) =>
      store.has(prev, quote.coinId)
        ? store.remove(prev, quote.coinId)
        : store.add(prev, quote),
    );
  };

  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        color: '#2b2620',
        maxWidth: 1100,
        margin: '0 auto',
        padding: 16,
      }}
    >
      <BatikBand height={30} />{/* Q-FINAL-4: samakan pita header Screener dengan AppShell (30px) — putusan koordinator atas follow-up R1-visual */}
      <header style={{ padding: '12px 0 4px' }}>
        <h1 style={{ margin: 0, fontSize: 26, color: '#1f3a5f' }}>
          Ekor Panjang — Screener Saham Tokenisasi
        </h1>
        <p style={{ margin: '4px 0 0', color: '#5c5344', fontSize: 14 }}>
          Saring saham tokenisasi semua issuer, bandingkan harga antar-issuer
          per underlying, dan pantau watchlist lokal.
        </p>
      </header>

      <nav
        aria-label="Tampilan screener"
        style={{ display: 'flex', gap: 4, marginTop: 16, borderBottom: '1px solid #c9bda6' }}
      >
        <button type="button" style={tabStyle(view === 'screener')} onClick={() => setView('screener')}>
          Screener
        </button>
        <button type="button" style={tabStyle(view === 'compare')} onClick={() => setView('compare')}>
          Banding Issuer
        </button>
        <button type="button" style={tabStyle(view === 'watchlist')} onClick={() => setView('watchlist')}>
          Watchlist ({watchlist.length})
          {triggered.length > 0 ? ` · ${triggered.length} alert` : ''}
        </button>
      </nav>

      {loading ? (
        <p role="status" style={{ padding: 24, textAlign: 'center', color: '#5c5344' }}>
          Memuat data saham tokenisasi dari CoinGecko…
        </p>
      ) : error ? (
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
          <p style={{ margin: '0 0 12px' }}>{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            style={{
              padding: '8px 14px',
              borderRadius: 6,
              border: '1px solid #1f3a5f',
              background: '#1f3a5f',
              color: '#f7f1e5',
              cursor: 'pointer',
            }}
          >
            Coba lagi
          </button>
        </div>
      ) : view === 'screener' ? (
        <div style={{ marginTop: 16, display: 'grid', gap: 16 }}>
          <FilterBar filters={filters} onChange={setFilters} resultCount={filtered.length} />
          <ScreenerTable
            quotes={filtered}
            sortKey={sortKey}
            sortDirection={sortDirection}
            onSortChange={(key, dir) => {
              setSortKey(key);
              setSortDirection(dir);
            }}
            watchlistIds={watchlistIds}
            onToggleWatchlist={toggleWatchlist}
            emptyMessage={
              quotes.length === 0
                ? 'CoinGecko tidak mengembalikan data saham tokenisasi saat ini.'
                : undefined
            }
          />
          <p style={{ fontSize: 12, color: '#5c5344', margin: 0 }}>
            Data by Coingecko API
          </p>
        </div>
      ) : view === 'compare' ? (
        <div style={{ marginTop: 16 }}>
          <IssuerCompare groups={groups} />
        </div>
      ) : (
        <div style={{ marginTop: 16 }}>
          <WatchlistPanel
            entries={watchlist}
            quotesById={quotesById}
            triggered={triggered}
            onRemove={(coinId) => {
              if (store) setWatchlist((prev) => store.remove(prev, coinId));
            }}
            onAddAlert={(coinId, direction, price) => {
              if (store) setWatchlist((prev) => store.addAlert(prev, coinId, direction, price));
            }}
            onRemoveAlert={(coinId, alertId) => {
              if (store) setWatchlist((prev) => store.removeAlert(prev, coinId, alertId));
            }}
          />
        </div>
      )}
      <BatikBand height={10} />
    </main>
  );
}
