/**
 * Client CoinGecko API publik KEYLESS (free tier, tanpa key).
 *
 * - Base URL: https://api.coingecko.com/api/v3
 * - API key OPSIONAL via env var `VITE_COINGECKO_API_KEY` saat runtime saja
 *   (dikirim sebagai header `x-cg-demo-api-key`). JANGAN PERNAH tulis key
 *   apa pun ke repo — key hanya dibaca dari environment.
 * - Cache in-memory bertTTL per endpoint + dedupe request in-flight.
 * - Backoff eksponensial + hormati header `Retry-After` saat 429.
 *
 * Kebijakan cache / rate-limit lengkap ada di laporan T1
 * (goals/.../hidden_files/report-t1-coingecko.md).
 */
import {
  CoinGeckoError,
  type CoinDetail,
  type FetchMarketChartParams,
  type FetchMarketsParams,
  type FetchTokenizedStocksParams,
  type IssuerName,
  type IssuerQuote,
  type MarketChart,
  type OHLCVCandle,
  type SearchResultCoin,
  type TokenMarket,
} from './types.ts';

export const COINGECKO_BASE_URL = 'https://api.coingecko.com/api/v3';

/** TTL cache default per scope (ms). */
export const DEFAULT_TTLS = {
  /** /coins/markets — harga bergerak cepat. */
  markets: 60_000,
  /** /coins/{id}/market_chart — seri historis, jarang berubah. */
  marketChart: 300_000,
  /** /search — hasil pencarian stabil dalam hitungan menit. */
  search: 300_000,
  /** /coins/{id} — detail/metadata stabil. */
  coinDetail: 600_000,
} as const;

export type CacheScope = keyof typeof DEFAULT_TTLS;

export interface CoinGeckoClientOptions {
  /** Base URL API (default public keyless). */
  baseUrl?: string;
  /**
   * API key opsional (Demo). Bila tidak diisi, dibaca dari
   * `import.meta.env.VITE_COINGECKO_API_KEY` saat runtime — TIDAK PERNAH
   * dari string yang di-hardcode di repo.
   */
  apiKey?: string;
  /** Implementasi fetch (untuk test: inject mock). Default: global fetch. */
  fetchImpl?: typeof fetch;
  /** Override TTL per scope (dipakai test untuk TTL pendek). */
  ttlOverrides?: Partial<Record<CacheScope, number>>;
  /** Jumlah retry saat 429/5xx (default 3). */
  maxRetries?: number;
  /** Delay awal backoff (ms, default 1000). Dikalikan 2 tiap retry + jitter. */
  backoffBaseMs?: number;
}

export interface CoinGeckoClient {
  readonly baseUrl: string;
  readonly hasApiKey: boolean;
  fetchMarkets: (params?: FetchMarketsParams) => Promise<TokenMarket[]>;
  fetchMarketChart: (
    id: string,
    params?: FetchMarketChartParams,
  ) => Promise<MarketChart>;
  searchCoins: (query: string) => Promise<SearchResultCoin[]>;
  fetchCoinDetail: (id: string) => Promise<CoinDetail>;
  fetchTokenizedStocks: (
    params?: FetchTokenizedStocksParams,
  ) => Promise<IssuerQuote[]>;
  /** Kosongkan seluruh cache + batalkan dedupe in-flight. */
  clearCache: () => void;
}

interface CacheEntry {
  expiresAt: number;
  data: unknown;
}

/** Ambil API key dari environment Vite saat runtime (aman di Node test). */
function readApiKeyFromEnv(): string | undefined {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    const key = env?.['VITE_COINGECKO_API_KEY'];
    return key && key.trim() !== '' ? key : undefined;
  } catch {
    return undefined;
  }
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Deteksi issuer dari ID / nama CoinGecko. */
export function detectIssuer(coinId: string, name: string): IssuerName {
  const id = coinId.toLowerCase();
  const nm = name.toLowerCase();
  if (id.endsWith('-xstock') || id.endsWith('-xstocks') || nm.includes('xstock')) return 'xStocks';
  if (id.includes('-ondo-tokenized') || nm.includes('(ondo tokenized')) return 'Ondo';
  if (id.includes('-bstock') || nm.includes('bstock')) return 'bStocks';
  if (id.includes('-dinari-tokenized') || nm.includes('dinari')) return 'Dinari';
  if (id.includes('-coinbase-tokenized') || nm.includes('coinbase tokenized')) return 'Coinbase';
  if (id.includes('-robinhood-tokenized') || nm.includes('robinhood token')) return 'Robinhood';
  return 'Other';
}

/** Turunkan ticker underlying dari nama, mis. "NVIDIA xStock" -> "NVDA". */
export function underlyingFromName(name: string, symbol: string): string | null {
  // Simbol token biasanya underlying + suffix X (NVDAX) atau mirip.
  // Pakai nama: hapus suffix issuer, lalu cari ticker dari simbol.
  const cleaned = name
    .replace(/\s*xStocks?\s*$/i, '')
    .replace(/\s*\(.*Tokenized.*\)\s*$/i, '')
    .trim();
  if (cleaned.length === 0) return null;
  // Ticker underlying = simbol token tanpa trailing 'X' bila panjang > 1.
  const sym = symbol.toUpperCase();
  if (/^[A-Z.]{1,5}X$/.test(sym)) return sym.slice(0, -1);
  return sym.length > 0 ? sym : null;
}

function toTokenMarket(raw: Record<string, unknown>): TokenMarket {
  const num = (v: unknown): number | null =>
    typeof v === 'number' && Number.isFinite(v) ? v : null;
  const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);
  return {
    id: String(raw['id'] ?? ''),
    symbol: String(raw['symbol'] ?? '').toUpperCase(),
    name: String(raw['name'] ?? ''),
    image: str(raw['image']),
    currentPrice: num(raw['current_price']) ?? 0,
    marketCap: num(raw['market_cap']),
    marketCapRank: num(raw['market_cap_rank']),
    fullyDilutedValuation: num(raw['fully_diluted_valuation']),
    totalVolume: num(raw['total_volume']),
    high24h: num(raw['high_24h']),
    low24h: num(raw['low_24h']),
    priceChange24h: num(raw['price_change_24h']),
    priceChangePercentage24h: num(raw['price_change_percentage_24h']),
    marketCapChange24h: num(raw['market_cap_change_24h']),
    marketCapChangePercentage24h: num(raw['market_cap_change_percentage_24h']),
    circulatingSupply: num(raw['circulating_supply']),
    totalSupply: num(raw['total_supply']),
    maxSupply: num(raw['max_supply']),
    ath: num(raw['ath']),
    athChangePercentage: num(raw['ath_change_percentage']),
    athDate: str(raw['ath_date']),
    atl: num(raw['atl']),
    atlChangePercentage: num(raw['atl_change_percentage']),
    atlDate: str(raw['atl_date']),
    lastUpdated: str(raw['last_updated']),
  };
}

function toMarketChart(
  id: string,
  vsCurrency: string,
  days: string | number,
  raw: Record<string, unknown>,
): MarketChart {
  const pairs = (v: unknown): Array<[number, number]> =>
    Array.isArray(v)
      ? (v as Array<unknown>)
          .filter(
            (p): p is [number, number] =>
              Array.isArray(p) &&
              typeof p[0] === 'number' &&
              typeof p[1] === 'number',
          )
          .map(([t, val]) => [t, val] as [number, number])
      : [];
  const prices = pairs(raw['prices']);
  const marketCaps = pairs(raw['market_caps']);
  const totalVolumes = pairs(raw['total_volumes']);

  // Bangun candle OHLCV: satu bucket per titik harga; volume diambil dari
  // total_volumes pada timestamp yang sama (atau 0 bila tidak ada).
  const volumeByTs = new Map<number, number>(totalVolumes);
  const candles: OHLCVCandle[] = prices.map(([t, close], i) => {
    const prev = i > 0 ? prices[i - 1]![1] : close;
    return {
      timestamp: t,
      open: prev,
      high: Math.max(prev, close),
      low: Math.min(prev, close),
      close,
      volume: volumeByTs.get(t) ?? 0,
    };
  });

  return { id, vsCurrency, days, prices, marketCaps, totalVolumes, candles };
}

function toCoinDetail(raw: Record<string, unknown>): CoinDetail {
  const market = (raw['market_data'] ?? null) as Record<string, unknown> | null;
  const priceObj = (market?.['current_price'] ?? null) as Record<string, number> | null;
  const capObj = (market?.['market_cap'] ?? null) as Record<string, number> | null;
  const volObj = (market?.['total_volume'] ?? null) as Record<string, number> | null;
  const num = (v: unknown): number | null =>
    typeof v === 'number' && Number.isFinite(v) ? v : null;
  const desc = raw['description'] as Record<string, unknown> | undefined;
  const img = (raw['image'] ?? {}) as Record<string, unknown>;
  const links = (raw['links'] ?? {}) as Record<string, unknown>;
  return {
    id: String(raw['id'] ?? ''),
    symbol: String(raw['symbol'] ?? '').toUpperCase(),
    name: String(raw['name'] ?? ''),
    description:
      typeof desc?.['en'] === 'string' ? (desc['en'] as string) : '',
    image: {
      thumb: typeof img['thumb'] === 'string' ? img['thumb'] : null,
      small: typeof img['small'] === 'string' ? img['small'] : null,
      large: typeof img['large'] === 'string' ? img['large'] : null,
    },
    categories: Array.isArray(raw['categories'])
      ? (raw['categories'] as unknown[]).filter((c): c is string => typeof c === 'string')
      : [],
    platforms:
      raw['platforms'] && typeof raw['platforms'] === 'object'
        ? (raw['platforms'] as Record<string, string>)
        : {},
    marketData: market
      ? {
          currentPriceUsd: priceObj ? num(priceObj['usd']) : null,
          marketCapUsd: capObj ? num(capObj['usd']) : null,
          totalVolumeUsd: volObj ? num(volObj['usd']) : null,
          priceChangePercentage24h: num(market['price_change_percentage_24h']),
          circulatingSupply: num(market['circulating_supply']),
          totalSupply: num(market['total_supply']),
          maxSupply: num(market['max_supply']),
        }
      : null,
    links: {
      homepage: Array.isArray(links['homepage'])
        ? (links['homepage'] as unknown[]).filter((x): x is string => typeof x === 'string')
        : [],
      whitepaper:
        typeof links['whitepaper'] === 'string' ? links['whitepaper'] : null,
      blockchainSite: Array.isArray(links['blockchain_site'])
        ? (links['blockchain_site'] as unknown[]).filter((x): x is string => typeof x === 'string')
        : [],
    },
    lastUpdated: typeof raw['last_updated'] === 'string' ? raw['last_updated'] : null,
  };
}

export function createCoinGeckoClient(
  options: CoinGeckoClientOptions = {},
): CoinGeckoClient {
  const baseUrl = (options.baseUrl ?? COINGECKO_BASE_URL).replace(/\/$/, '');
  const apiKey = options.apiKey ?? readApiKeyFromEnv();
  const fetchImpl: typeof fetch =
    options.fetchImpl ??
    ((...args: Parameters<typeof fetch>) => fetch(...args));
  const ttls: Record<CacheScope, number> = {
    ...DEFAULT_TTLS,
    ...(options.ttlOverrides ?? {}),
  };
  const maxRetries = options.maxRetries ?? 3;
  const backoffBaseMs = options.backoffBaseMs ?? 1000;

  const cache = new Map<string, CacheEntry>();
  const inflight = new Map<string, Promise<unknown>>();

  function headers(): Record<string, string> {
    const h: Record<string, string> = { Accept: 'application/json' };
    if (apiKey) h['x-cg-demo-api-key'] = apiKey;
    return h;
  }

  function parseRetryAfter(res: Response): number | undefined {
    const raw = res.headers.get('Retry-After');
    if (!raw) return undefined;
    const value = raw.trim();
    if (value === '') return undefined;
    // Bentuk 1: jumlah detik (yang umum dikirim CoinGecko).
    const secs = Number(value);
    if (Number.isFinite(secs) && secs > 0) return secs * 1000;
    // Bentuk 2: HTTP-date (RFC 7231 §7.1.3), mis. "Wed, 21 Oct 2015 07:28:00 GMT".
    // Bila tanggal sudah lewat / tidak bisa di-parse -> undefined (caller
    // jatuh ke backoff eksponensial default).
    const dateMs = Date.parse(value);
    if (Number.isFinite(dateMs)) {
      const delta = dateMs - Date.now();
      return delta > 0 ? delta : undefined;
    }
    return undefined;
  }

  async function request<T>(path: string, scope: CacheScope): Promise<T> {
    const url = `${baseUrl}${path}`;
    const now = Date.now();

    // 1. Cache hit (belum kadaluarsa).
    const hit = cache.get(url);
    if (hit && hit.expiresAt > now) return hit.data as T;
    if (hit) cache.delete(url);

    // 2. Dedupe: request identik yang masih jalan dipakai bersama.
    const pending = inflight.get(url);
    if (pending) return pending as Promise<T>;

    const task = (async (): Promise<T> => {
      let attempt = 0;
      for (;;) {
        let res: Response;
        try {
          res = await fetchImpl(url, { headers: headers() });
        } catch (cause) {
          throw new CoinGeckoError(
            'NETWORK_ERROR',
            `CoinGecko request gagal (network): ${path}`,
            { cause },
          );
        }

        if (res.ok) {
          const data = (await res.json()) as T;
          cache.set(url, { expiresAt: Date.now() + ttls[scope], data });
          return data;
        }

        const retryAfterMs = parseRetryAfter(res);
        if (res.status === 429) {
          if (attempt < maxRetries) {
            const backoff =
              (retryAfterMs ?? backoffBaseMs * 2 ** attempt) +
              Math.floor(Math.random() * 250);
            attempt += 1;
            await sleep(backoff);
            continue;
          }
          throw new CoinGeckoError(
            'RATE_LIMITED',
            `CoinGecko rate limit (429) setelah ${maxRetries} retry: ${path}. ` +
              'Free tier keyless ~5–15 call/menit. Tunggu dan coba lagi.',
            { status: 429, retryAfterMs },
          );
        }
        if (res.status === 404) {
          throw new CoinGeckoError('NOT_FOUND', `CoinGecko 404: ${path}`, {
            status: 404,
          });
        }
        if (res.status === 400) {
          throw new CoinGeckoError('BAD_REQUEST', `CoinGecko 400: ${path}`, {
            status: 400,
          });
        }
        if (res.status === 401) {
          throw new CoinGeckoError(
            'UNAUTHORIZED',
            `CoinGecko 401: API key tidak valid: ${path}`,
            { status: 401 },
          );
        }
        if (res.status >= 500) {
          if (attempt < maxRetries) {
            // Urutan sama seperti 429 (F-T1-2): hitung delay dulu dari
            // `attempt` saat ini, baru naikkan attempt — retry pertama
            // = backoffBaseMs (bukan 2x).
            const backoff =
              backoffBaseMs * 2 ** attempt + Math.floor(Math.random() * 250);
            attempt += 1;
            await sleep(backoff);
            continue;
          }
          throw new CoinGeckoError('SERVER_ERROR', `CoinGecko ${res.status}: ${path}`, {
            status: res.status,
          });
        }
        throw new CoinGeckoError(
          'UNKNOWN',
          `CoinGecko ${res.status}: ${path}`,
          { status: res.status },
        );
      }
    })();

    inflight.set(url, task);
    try {
      return await task;
    } finally {
      inflight.delete(url);
    }
  }

  function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) q.set(k, String(v));
    }
    const s = q.toString();
    return s ? `?${s}` : '';
  }

  const fetchMarkets = async (params: FetchMarketsParams = {}): Promise<TokenMarket[]> => {
    const ids = Array.isArray(params.ids) ? params.ids.join(',') : params.ids;
    const query = buildQuery({
      vs_currency: params.vsCurrency ?? 'usd',
      ids,
      category: params.category,
      order: params.order ?? 'market_cap_desc',
      per_page: params.perPage ?? 100,
      page: params.page ?? 1,
      sparkline: params.sparkline ?? false,
      price_change_percentage: params.priceChangePercentage ?? '24h',
    });
    const raw = await request<Array<Record<string, unknown>>>(
      `/coins/markets${query}`,
      'markets',
    );
    let rows = raw.map(toTokenMarket);
    // Filter sisi klien — API /coins/markets tidak menyediakan param min.
    if (params.minMarketCap !== undefined) {
      rows = rows.filter((r) => (r.marketCap ?? 0) >= params.minMarketCap!);
    }
    if (params.minVolume24h !== undefined) {
      rows = rows.filter((r) => (r.totalVolume ?? 0) >= params.minVolume24h!);
    }
    if (params.minChange24h !== undefined) {
      rows = rows.filter(
        (r) => (r.priceChangePercentage24h ?? Number.NEGATIVE_INFINITY) >= params.minChange24h!,
      );
    }
    if (params.maxChange24h !== undefined) {
      rows = rows.filter(
        (r) => (r.priceChangePercentage24h ?? Number.POSITIVE_INFINITY) <= params.maxChange24h!,
      );
    }
    return rows;
  };

  const fetchMarketChart = async (
    id: string,
    params: FetchMarketChartParams = {},
  ): Promise<MarketChart> => {
    const vsCurrency = params.vsCurrency ?? 'usd';
    const days = params.days ?? 30;
    const query = buildQuery({
      vs_currency: vsCurrency,
      days,
      interval: params.interval,
      precision: params.precision,
    });
    const raw = await request<Record<string, unknown>>(
      `/coins/${encodeURIComponent(id)}/market_chart${query}`,
      'marketChart',
    );
    return toMarketChart(id, vsCurrency, days, raw);
  };

  const searchCoins = async (query: string): Promise<SearchResultCoin[]> => {
    const q = buildQuery({ query });
    const raw = await request<{ coins?: Array<Record<string, unknown>> }>(
      `/search${q}`,
      'search',
    );
    return (raw.coins ?? []).map((c) => ({
      id: String(c['id'] ?? ''),
      name: String(c['name'] ?? ''),
      symbol: String(c['symbol'] ?? ''),
      marketCapRank:
        typeof c['market_cap_rank'] === 'number' ? c['market_cap_rank'] : null,
      thumb: typeof c['thumb'] === 'string' ? c['thumb'] : null,
      large: typeof c['large'] === 'string' ? c['large'] : null,
    }));
  };

  const fetchCoinDetail = async (id: string): Promise<CoinDetail> => {
    const query = buildQuery({
      localization: false,
      tickers: false,
      market_data: true,
      community_data: false,
      developer_data: false,
      sparkline: false,
    });
    const raw = await request<Record<string, unknown>>(
      `/coins/${encodeURIComponent(id)}${query}`,
      'coinDetail',
    );
    return toCoinDetail(raw);
  };

  const fetchTokenizedStocks = async (
    params: FetchTokenizedStocksParams = {},
  ): Promise<IssuerQuote[]> => {
    const rows = await fetchMarkets({
      vsCurrency: params.vsCurrency ?? 'usd',
      category: 'tokenized-stock',
      order: 'market_cap_desc',
      perPage: params.perPage ?? 100,
      page: params.page ?? 1,
      priceChangePercentage: '24h',
    });
    const quotes: IssuerQuote[] = rows.map((r) => ({
      issuer: detectIssuer(r.id, r.name),
      coinId: r.id,
      symbol: r.symbol,
      name: r.name,
      underlyingTicker: underlyingFromName(r.name, r.symbol),
      currentPrice: r.currentPrice,
      marketCap: r.marketCap,
      priceChangePercentage24h: r.priceChangePercentage24h,
      totalVolume: r.totalVolume,
      // Mint Solana tidak ada di payload /coins/markets; diisi T2 via
      // fetchCoinDetail / daftar kurasi TOKENIZED_STOCK_IDS bila perlu.
      solanaMint: null,
      lastUpdated: r.lastUpdated,
    }));
    return params.issuer
      ? quotes.filter((q) => q.issuer === params.issuer)
      : quotes;
  };

  const clearCache = (): void => {
    cache.clear();
    inflight.clear();
  };

  return {
    baseUrl,
    hasApiKey: Boolean(apiKey),
    fetchMarkets,
    fetchMarketChart,
    searchCoins,
    fetchCoinDetail,
    fetchTokenizedStocks,
    clearCache,
  };
}

/** Client default (singleton) — dipakai fungsi standalone di index.ts. */
let defaultClient: CoinGeckoClient | undefined;

export function getDefaultClient(): CoinGeckoClient {
  if (!defaultClient) defaultClient = createCoinGeckoClient();
  return defaultClient;
}

/** Kosongkan cache client default. */
export function clearDefaultCache(): void {
  getDefaultClient().clearCache();
}
