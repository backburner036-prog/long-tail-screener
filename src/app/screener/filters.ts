/**
 * Logika filter + sorting screener (T2).
 *
 * Murni (tanpa React / tanpa fetch) supaya bisa diuji unit langsung.
 * Data masuk HANYA dari `fetchTokenizedStocks` (interface freeze T1).
 */
import type { IssuerName, IssuerQuote } from '../../lib/coingecko/index.ts';

/** Semua filter screener. `null` = filter tidak aktif. */
export interface ScreenerFilters {
  /** Market cap minimum (USD). */
  minMarketCap: number | null;
  /** Volume 24j minimum (USD). */
  minVolume24h: number | null;
  /** Perubahan 24j minimum (%). */
  minChange24h: number | null;
  /** Perubahan 24j maksimum (%). */
  maxChange24h: number | null;
  /** Issuer yang ditampilkan; array kosong = semua issuer. */
  issuers: IssuerName[];
  /** Cari di symbol / nama / underlying ticker (case-insensitive). */
  query: string;
}

export const DEFAULT_FILTERS: ScreenerFilters = {
  minMarketCap: null,
  minVolume24h: null,
  minChange24h: null,
  maxChange24h: null,
  issuers: [],
  query: '',
};

/**
 * Terapkan semua filter ke daftar kuotasi.
 * Nilai `null` di data (marketCap / volume / perubahan tidak diketahui)
 * TIDAK lolos filter minimum/maksimum yang aktif — kuotasi tanpa angka
 * tidak bisa dibuktikan memenuhi batas, jadi disaring keluar.
 */
export function applyScreenerFilters(
  quotes: IssuerQuote[],
  filters: ScreenerFilters,
): IssuerQuote[] {
  const query = filters.query.trim().toLowerCase();
  return quotes.filter((q) => {
    if (filters.minMarketCap !== null) {
      if (q.marketCap === null || q.marketCap < filters.minMarketCap) return false;
    }
    if (filters.minVolume24h !== null) {
      if (q.totalVolume === null || q.totalVolume < filters.minVolume24h) return false;
    }
    if (filters.minChange24h !== null) {
      if (q.priceChangePercentage24h === null || q.priceChangePercentage24h < filters.minChange24h) return false;
    }
    if (filters.maxChange24h !== null) {
      if (q.priceChangePercentage24h === null || q.priceChangePercentage24h > filters.maxChange24h) return false;
    }
    if (filters.issuers.length > 0 && !filters.issuers.includes(q.issuer)) return false;
    if (query !== '') {
      const haystack = `${q.symbol} ${q.name} ${q.underlyingTicker ?? ''}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

/** Kolom yang bisa di-sort di tabel screener. */
export type SortKey =
  | 'symbol'
  | 'issuer'
  | 'currentPrice'
  | 'marketCap'
  | 'totalVolume'
  | 'priceChangePercentage24h';

export type SortDirection = 'asc' | 'desc';

/**
 * Sort kuotasi per kolom. Nilai `null` selalu ditaruh paling akhir,
 * apa pun arah sort-nya (data tak diketahui tidak boleh mengacaukan urutan).
 */
export function sortQuotes(
  quotes: IssuerQuote[],
  key: SortKey,
  direction: SortDirection,
): IssuerQuote[] {
  const dir = direction === 'asc' ? 1 : -1;
  return [...quotes].sort((a, b) => {
    const av = quoteSortValue(a, key);
    const bv = quoteSortValue(b, key);
    if (av === null && bv === null) return 0;
    if (av === null) return 1;
    if (bv === null) return -1;
    if (typeof av === 'string' && typeof bv === 'string') {
      return av.localeCompare(bv) * dir;
    }
    return (Number(av) - Number(bv)) * dir;
  });
}

function quoteSortValue(
  q: IssuerQuote,
  key: SortKey,
): string | number | null {
  switch (key) {
    case 'symbol':
      return q.symbol;
    case 'issuer':
      return q.issuer;
    case 'currentPrice':
      return q.currentPrice;
    case 'marketCap':
      return q.marketCap;
    case 'totalVolume':
      return q.totalVolume;
    case 'priceChangePercentage24h':
      return q.priceChangePercentage24h;
  }
}
