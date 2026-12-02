/**
 * INTERFACE FREEZE — export publik data layer CoinGecko (T1).
 *
 * Daftar export di bawah ini DIKUNCI sebelum W2. Track T2/T3 akan memakai
 * export ini apa adanya. JANGAN ubah nama atau signature-nya setelah commit
 * tanpa koordinasi dengan koordinator (Soekarno).
 *
 * Export beku:
 * - createCoinGeckoClient
 * - fetchMarkets
 * - fetchMarketChart
 * - fetchTokenizedStocks
 * - searchCoins
 * - fetchCoinDetail
 * - clearCache
 * - Semua tipe dari ./types.ts
 *   (TokenMarket, OHLCVCandle, MarketChart, IssuerQuote, IssuerName,
 *    SearchResultCoin, CoinDetail, CoinGeckoError, CoinGeckoErrorCode,
 *    FetchMarketsParams, FetchMarketChartParams, FetchTokenizedStocksParams)
 * - Daftar kurasi dari ./tokenizedStocks.ts
 *   (TOKENIZED_STOCK_IDS, CuratedTokenizedStock, TOKENIZED_STOCK_CATEGORY,
 *    ISSUER_CATEGORIES)
 */
import { getDefaultClient } from './client.ts';
import type {
  FetchMarketChartParams,
  FetchMarketsParams,
  FetchTokenizedStocksParams,
  IssuerQuote,
  MarketChart,
  SearchResultCoin,
  TokenMarket,
} from './types.ts';
import type { CoinDetail } from './types.ts';

export { createCoinGeckoClient, COINGECKO_BASE_URL, DEFAULT_TTLS } from './client.ts';
export type { CoinGeckoClient, CoinGeckoClientOptions, CacheScope } from './client.ts';
export {
  CoinGeckoError,
  type CoinGeckoErrorCode,
  type TokenMarket,
  type OHLCVCandle,
  type MarketChart,
  type IssuerQuote,
  type IssuerName,
  type SearchResultCoin,
  type CoinDetail,
  type FetchMarketsParams,
  type FetchMarketChartParams,
  type FetchTokenizedStocksParams,
} from './types.ts';
export {
  TOKENIZED_STOCK_IDS,
  TOKENIZED_STOCK_CATEGORY,
  ISSUER_CATEGORIES,
  type CuratedTokenizedStock,
} from './tokenizedStocks.ts';

/**
 * Ambil pasar coin (`GET /coins/markets`) via client default.
 * Filter market cap / volume / perubahan 24j dilakukan sisi klien
 * (lihat FetchMarketsParams).
 */
export function fetchMarkets(params?: FetchMarketsParams): Promise<TokenMarket[]> {
  return getDefaultClient().fetchMarkets(params);
}

/**
 * Ambil chart pasar (`GET /coins/{id}/market_chart`) via client default.
 * Mengembalikan harga mentah + candle OHLCV untuk backtester.
 */
export function fetchMarketChart(
  id: string,
  params?: FetchMarketChartParams,
): Promise<MarketChart> {
  return getDefaultClient().fetchMarketChart(id, params);
}

/**
 * Ambil kuotasi saham tokenisasi dari semua issuer
 * (`GET /coins/markets?category=tokenized-stock`) via client default.
 */
export function fetchTokenizedStocks(
  params?: FetchTokenizedStocksParams,
): Promise<IssuerQuote[]> {
  return getDefaultClient().fetchTokenizedStocks(params);
}

/** Cari coin (`GET /search`) via client default. */
export function searchCoins(query: string): Promise<SearchResultCoin[]> {
  return getDefaultClient().searchCoins(query);
}

/** Detail coin (`GET /coins/{id}`) via client default. */
export function fetchCoinDetail(id: string): Promise<CoinDetail> {
  return getDefaultClient().fetchCoinDetail(id);
}

/** Kosongkan cache client default (semua scope). */
export function clearCache(): void {
  getDefaultClient().clearCache();
}
