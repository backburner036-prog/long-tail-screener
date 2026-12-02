/**
 * Tipe publik untuk data layer CoinGecko — produk "Ekor Panjang"
 * (Superteam Long Tail Hackathon, Track 4).
 *
 * Semua tipe di sini bagian dari INTERFACE FREEZE (lihat index.ts):
 * jangan ubah nama/field tanpa koordinasi dengan track T2/T3.
 */

/** Satu baris pasar dari `GET /coins/markets`. */
export interface TokenMarket {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  currentPrice: number;
  marketCap: number | null;
  marketCapRank: number | null;
  fullyDilutedValuation: number | null;
  totalVolume: number | null;
  high24h: number | null;
  low24h: number | null;
  priceChange24h: number | null;
  priceChangePercentage24h: number | null;
  marketCapChange24h: number | null;
  marketCapChangePercentage24h: number | null;
  circulatingSupply: number | null;
  totalSupply: number | null;
  maxSupply: number | null;
  ath: number | null;
  athChangePercentage: number | null;
  athDate: string | null;
  atl: number | null;
  atlChangePercentage: number | null;
  atlDate: string | null;
  lastUpdated: string | null;
}

/** Satu candle OHLCV (dibangun dari `prices` + `total_volumes` market_chart). */
export interface OHLCVCandle {
  /** Epoch ms (batas awal bucket). */
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  /** Volume pada bucket ini (mata uang vs_currency). */
  volume: number;
}

/** Hasil `GET /coins/{id}/market_chart`, siap dipakai backtester. */
export interface MarketChart {
  id: string;
  vsCurrency: string;
  /** Parameter `days` yang diminta (string atau angka). */
  days: string | number;
  /** [timestamp, harga] mentah dari API. */
  prices: Array<[number, number]>;
  /** [timestamp, market cap] mentah dari API. */
  marketCaps: Array<[number, number]>;
  /** [timestamp, volume] mentah dari API. */
  totalVolumes: Array<[number, number]>;
  /** Candle OHLCV yang diturunkan dari prices + totalVolumes. */
  candles: OHLCVCandle[];
}

/** Penerbit saham tokenisasi. */
export type IssuerName =
  | 'xStocks'
  | 'Ondo'
  | 'bStocks'
  | 'Dinari'
  | 'Coinbase'
  | 'Robinhood'
  | 'Other';

/**
 * Satu kuotasi saham tokenisasi dari satu issuer — dipakai screener untuk
 * membandingkan issuer yang sama underlying-nya (mis. NVDAX vs NVDA dari Ondo).
 */
export interface IssuerQuote {
  /** Nama issuer (lihat IssuerName). */
  issuer: IssuerName;
  /** ID CoinGecko coin ini. */
  coinId: string;
  /** Ticker token, mis. `NVDAX`. */
  symbol: string;
  /** Nama lengkap, mis. `NVIDIA xStock`. */
  name: string;
  /** Ticker saham underlying, mis. `NVDA` (null bila tak bisa diturunkan). */
  underlyingTicker: string | null;
  currentPrice: number;
  marketCap: number | null;
  priceChangePercentage24h: number | null;
  totalVolume: number | null;
  /** Mint address Solana bila token ini ada di Solana (null bila tidak ada). */
  solanaMint: string | null;
  lastUpdated: string | null;
}

/** Satu hasil dari `GET /search`. */
export interface SearchResultCoin {
  id: string;
  name: string;
  symbol: string;
  marketCapRank: number | null;
  thumb: string | null;
  large: string | null;
}

/** Detail coin dari `GET /coins/{id}` (subset yang dipakai produk). */
export interface CoinDetail {
  id: string;
  symbol: string;
  name: string;
  description: string;
  image: { thumb: string | null; small: string | null; large: string | null };
  categories: string[];
  /** Mint per platform, mis. `{ solana: "Xs..." }`. */
  platforms: Record<string, string>;
  marketData: {
    currentPriceUsd: number | null;
    marketCapUsd: number | null;
    totalVolumeUsd: number | null;
    priceChangePercentage24h: number | null;
    circulatingSupply: number | null;
    totalSupply: number | null;
    maxSupply: number | null;
  } | null;
  links: { homepage: string[]; whitepaper: string | null; blockchainSite: string[] };
  lastUpdated: string | null;
}

/** Kode error bertipe untuk semua kegagalan client. */
export type CoinGeckoErrorCode =
  | 'RATE_LIMITED' // 429 — free tier habis, wajib backoff
  | 'NOT_FOUND' // 404 — id coin tidak dikenal
  | 'BAD_REQUEST' // 400 — parameter tidak valid
  | 'UNAUTHORIZED' // 401 — key tidak valid (bila key dipakai)
  | 'SERVER_ERROR' // 5xx
  | 'NETWORK_ERROR' // fetch gagal (offline/DNS/dll)
  | 'UNKNOWN';

/** Error bertipe yang dilempar client CoinGecko. */
export class CoinGeckoError extends Error {
  readonly code: CoinGeckoErrorCode;
  /** Status HTTP bila ada (undefined untuk NETWORK_ERROR). */
  readonly status: number | undefined;
  /** Nilai header `Retry-After` (ms) bila server mengirimnya. */
  readonly retryAfterMs: number | undefined;

  constructor(
    code: CoinGeckoErrorCode,
    message: string,
    opts?: { status?: number; retryAfterMs?: number; cause?: unknown },
  ) {
    super(message);
    this.name = 'CoinGeckoError';
    this.code = code;
    this.status = opts?.status;
    this.retryAfterMs = opts?.retryAfterMs;
    if (opts?.cause !== undefined) {
      this.cause = opts.cause;
    }
  }
}

/** Parameter `GET /coins/markets`. */
export interface FetchMarketsParams {
  vsCurrency?: string;
  /** ID coin, dipisah koma atau array. */
  ids?: string | string[];
  /** ID kategori CoinGecko, mis. `tokenized-stock`. */
  category?: string;
  order?: string;
  perPage?: number;
  page?: number;
  sparkline?: boolean;
  /** Mis. `24h` — mengisi price_change_percentage_24h_in_currency. */
  priceChangePercentage?: string;
  /** Filter sisi klien (API tidak menyediakan param ini): market cap minimum. */
  minMarketCap?: number;
  /** Filter sisi klien: volume 24j minimum. */
  minVolume24h?: number;
  /** Filter sisi klien: perubahan 24j minimum (%). */
  minChange24h?: number;
  /** Filter sisi klien: perubahan 24j maksimum (%). */
  maxChange24h?: number;
}

/** Parameter `GET /coins/{id}/market_chart`. */
export interface FetchMarketChartParams {
  vsCurrency?: string;
  /** Jumlah hari: angka, atau string `max`. */
  days?: number | string;
  /** Interval: `daily` atau `hourly` (terbatas di free tier). */
  interval?: string;
  /** Sertakan precision desimal (free tier: abaikan bila ditolak). */
  precision?: string;
}

/** Parameter `fetchTokenizedStocks`. */
export interface FetchTokenizedStocksParams {
  vsCurrency?: string;
  /** Batasi ke satu issuer saja. */
  issuer?: IssuerName;
  /** Jumlah baris per halaman (default 100, maks 250). */
  perPage?: number;
  page?: number;
}
