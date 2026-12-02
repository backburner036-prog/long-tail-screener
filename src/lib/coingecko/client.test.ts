/**
 * Unit test data layer CoinGecko — SEMUA fetch di-MOCK (deterministik,
 * tanpa network live). Dijalankan: `npm test`.
 */
import { describe, expect, it, vi } from 'vitest';
import { createCoinGeckoClient } from './client.ts';
import { CoinGeckoError } from './types.ts';

function firstCallArgs(fetchMock: { mock: { calls: unknown[][] } }): unknown[] {
  const calls = fetchMock.mock.calls as unknown[][];
  return calls[0] ?? [];
}

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...(headers ?? {}) },
  });
}

const MARKETS_FIXTURE = [
  {
    id: 'nvidia-xstock',
    symbol: 'nvdax',
    name: 'NVIDIA xStock',
    image: 'https://example.com/nvda.png',
    current_price: 156.53,
    market_cap: 120000000,
    market_cap_rank: 189,
    fully_diluted_valuation: 120000000,
    total_volume: 5000000,
    high_24h: 158.0,
    low_24h: 150.0,
    price_change_24h: 2.1,
    price_change_percentage_24h: 1.36,
    market_cap_change_24h: 1600000,
    market_cap_change_percentage_24h: 1.35,
    circulating_supply: 766000,
    total_supply: 766000,
    max_supply: null,
    ath: 200.0,
    ath_change_percentage: -21.7,
    ath_date: '2025-01-01T00:00:00.000Z',
    atl: 50.0,
    atl_change_percentage: 213.0,
    atl_date: '2024-01-01T00:00:00.000Z',
    last_updated: '2026-12-02T00:00:00.000Z',
  },
  {
    id: 'tesla-xstock',
    symbol: 'tslax',
    name: 'Tesla xStock',
    image: null,
    current_price: 300.0,
    market_cap: 50000000,
    market_cap_rank: 310,
    fully_diluted_valuation: null,
    total_volume: 1000000,
    high_24h: 305.0,
    low_24h: 295.0,
    price_change_24h: -3.0,
    price_change_percentage_24h: -0.99,
    market_cap_change_24h: -500000,
    market_cap_change_percentage_24h: -0.99,
    circulating_supply: 166000,
    total_supply: 166000,
    max_supply: null,
    ath: 400.0,
    ath_change_percentage: -25.0,
    ath_date: '2025-06-01T00:00:00.000Z',
    atl: 100.0,
    atl_change_percentage: 200.0,
    atl_date: '2024-06-01T00:00:00.000Z',
    last_updated: '2026-12-02T00:00:00.000Z',
  },
];

const CHART_FIXTURE = {
  prices: [
    [1700000000000, 100],
    [1700003600000, 110],
    [1700007200000, 105],
  ],
  market_caps: [
    [1700000000000, 1000000],
    [1700003600000, 1100000],
    [1700007200000, 1050000],
  ],
  total_volumes: [
    [1700000000000, 5000],
    [1700003600000, 7000],
    [1700007200000, 6000],
  ],
};

describe('fetchMarkets — parsing', () => {
  it('mem-parse baris markets ke TokenMarket', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(MARKETS_FIXTURE));
    const client = createCoinGeckoClient({ fetchImpl: fetchMock as unknown as typeof fetch });
    const rows = await client.fetchMarkets({ vsCurrency: 'usd' });
    expect(rows).toHaveLength(2);
    expect(rows[0]!.id).toBe('nvidia-xstock');
    expect(rows[0]!.symbol).toBe('NVDAX'); // simbol di-uppercase
    expect(rows[0]!.currentPrice).toBe(156.53);
    expect(rows[0]!.marketCapRank).toBe(189);
    expect(rows[0]!.priceChangePercentage24h).toBe(1.36);
    expect(rows[1]!.maxSupply).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(firstCallArgs(fetchMock)[0])).toContain('/coins/markets');
    expect(String(firstCallArgs(fetchMock)[0])).toContain('vs_currency=usd');
  });

  it('filter sisi klien: minMarketCap + minChange24h', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(MARKETS_FIXTURE));
    const client = createCoinGeckoClient({ fetchImpl: fetchMock as unknown as typeof fetch });
    const rows = await client.fetchMarkets({ minMarketCap: 100_000_000, minChange24h: 0 });
    expect(rows).toHaveLength(1);
    expect(rows[0]!.id).toBe('nvidia-xstock');
  });
});

describe('fetchMarketChart — parsing', () => {
  it('mem-parse chart + turunkan candle OHLCV', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(CHART_FIXTURE));
    const client = createCoinGeckoClient({ fetchImpl: fetchMock as unknown as typeof fetch });
    const chart = await client.fetchMarketChart('nvidia-xstock', { days: 1 });
    expect(chart.id).toBe('nvidia-xstock');
    expect(chart.prices).toHaveLength(3);
    expect(chart.candles).toHaveLength(3);
    expect(chart.candles[1]).toEqual({
      timestamp: 1700003600000,
      open: 100,
      high: 110,
      low: 100,
      close: 110,
      volume: 7000,
    });
    expect(String(firstCallArgs(fetchMock)[0])).toContain('/coins/nvidia-xstock/market_chart');
  });
});

describe('cache + dedupe', () => {
  it('cache hit: panggilan kedua tidak fetch ulang', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(MARKETS_FIXTURE));
    const client = createCoinGeckoClient({ fetchImpl: fetchMock as unknown as typeof fetch });
    await client.fetchMarkets();
    await client.fetchMarkets();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('cache kadaluarsa setelah TTL: fetch ulang', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(MARKETS_FIXTURE));
    const client = createCoinGeckoClient({
      fetchImpl: fetchMock as unknown as typeof fetch,
      ttlOverrides: { markets: 10 },
    });
    await client.fetchMarkets();
    await new Promise((r) => setTimeout(r, 25));
    await client.fetchMarkets();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('dedupe: dua panggilan bersamaan hanya 1 fetch', async () => {
    let resolve!: (v: Response) => void;
    const gate = new Promise<Response>((r) => {
      resolve = r;
    });
    const fetchMock = vi.fn(() => gate);
    const client = createCoinGeckoClient({ fetchImpl: fetchMock as unknown as typeof fetch });
    const p1 = client.fetchMarkets();
    const p2 = client.fetchMarkets();
    resolve(jsonResponse(MARKETS_FIXTURE));
    await Promise.all([p1, p2]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('clearCache memaksa fetch ulang', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(MARKETS_FIXTURE));
    const client = createCoinGeckoClient({ fetchImpl: fetchMock as unknown as typeof fetch });
    await client.fetchMarkets();
    client.clearCache();
    await client.fetchMarkets();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('error handling', () => {
  it('429 tanpa retry tersisa -> CoinGeckoError RATE_LIMITED', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ status: { error_code: 429, error_message: 'rate limit' } }, 429, {
        'Retry-After': '60',
      }),
    );
    const client = createCoinGeckoClient({
      fetchImpl: fetchMock as unknown as typeof fetch,
      maxRetries: 0,
    });
    await expect(client.fetchMarkets()).rejects.toMatchObject({
      code: 'RATE_LIMITED',
      status: 429,
    });
    try {
      await client.fetchMarkets();
    } catch (e) {
      expect(e).toBeInstanceOf(CoinGeckoError);
      expect((e as CoinGeckoError).retryAfterMs).toBe(60_000);
    }
  });

  it('429 lalu sukses: backoff + retry berhasil', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: 'slow down' }, 429))
      .mockResolvedValueOnce(jsonResponse(MARKETS_FIXTURE));
    const client = createCoinGeckoClient({
      fetchImpl: fetchMock as unknown as typeof fetch,
      maxRetries: 3,
      backoffBaseMs: 1,
    });
    const rows = await client.fetchMarkets();
    expect(rows).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('429 dengan Retry-After bentuk HTTP-date -> retryAfterMs = selisih tanggal (F-T1-3)', async () => {
    const httpDate = new Date(Date.now() + 60_000).toUTCString();
    const fetchMock = vi.fn(async () =>
      jsonResponse({ status: { error_code: 429, error_message: 'rate limit' } }, 429, {
        'Retry-After': httpDate,
      }),
    );
    const client = createCoinGeckoClient({
      fetchImpl: fetchMock as unknown as typeof fetch,
      maxRetries: 0,
    });
    try {
      await client.fetchMarkets();
      expect.unreachable('seharusnya throw RATE_LIMITED');
    } catch (e) {
      expect(e).toBeInstanceOf(CoinGeckoError);
      const ms = (e as CoinGeckoError).retryAfterMs;
      expect(ms).toBeDefined();
      expect(ms!).toBeGreaterThan(55_000);
      expect(ms!).toBeLessThanOrEqual(60_000);
    }
  });

  it('429 dengan Retry-After tidak dikenal -> retryAfterMs undefined (fallback backoff)', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ error: 'slow down' }, 429, { 'Retry-After': 'bukan-tanggal' }),
    );
    const client = createCoinGeckoClient({
      fetchImpl: fetchMock as unknown as typeof fetch,
      maxRetries: 0,
    });
    try {
      await client.fetchMarkets();
      expect.unreachable('seharusnya throw RATE_LIMITED');
    } catch (e) {
      expect(e).toBeInstanceOf(CoinGeckoError);
      expect((e as CoinGeckoError).retryAfterMs).toBeUndefined();
    }
  });

  it('500 retry pertama menunggu ~backoffBaseMs, sama seperti 429 (F-T1-2)', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: 'boom' }, 500))
      .mockResolvedValueOnce(jsonResponse(MARKETS_FIXTURE));
    const client = createCoinGeckoClient({
      fetchImpl: fetchMock as unknown as typeof fetch,
      maxRetries: 3,
      backoffBaseMs: 1000,
    });
    const start = Date.now();
    const rows = await client.fetchMarkets();
    const elapsed = Date.now() - start;
    expect(rows).toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    // Sebelum fix: retry pertama 5xx menunggu ~2000ms (attempt naik dulu).
    // Sesudah fix: ~1000ms + jitter <=250ms, sama seperti 429.
    expect(elapsed).toBeGreaterThanOrEqual(950);
    expect(elapsed).toBeLessThan(1750);
  });

  it('404 -> NOT_FOUND', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ error: 'coin not found' }, 404));
    const client = createCoinGeckoClient({ fetchImpl: fetchMock as unknown as typeof fetch });
    await expect(client.fetchCoinDetail('tidak-ada')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });
  });

  it('500 berulang -> SERVER_ERROR setelah retry habis', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ error: 'boom' }, 500));
    const client = createCoinGeckoClient({
      fetchImpl: fetchMock as unknown as typeof fetch,
      maxRetries: 1,
      backoffBaseMs: 1,
    });
    await expect(client.fetchMarkets()).rejects.toMatchObject({
      code: 'SERVER_ERROR',
      status: 500,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2); // 1 awal + 1 retry
  });

  it('fetch throw (offline) -> NETWORK_ERROR', async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError('fetch failed');
    });
    const client = createCoinGeckoClient({ fetchImpl: fetchMock as unknown as typeof fetch });
    await expect(client.fetchMarkets()).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });
});

describe('searchCoins + fetchTokenizedStocks', () => {
  it('searchCoins mem-parse hasil /search', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        coins: [
          { id: 'nvidia-xstock', name: 'NVIDIA xStock', symbol: 'NVDAX', market_cap_rank: 189, thumb: 't', large: 'l' },
        ],
      }),
    );
    const client = createCoinGeckoClient({ fetchImpl: fetchMock as unknown as typeof fetch });
    const results = await client.searchCoins('xStock');
    expect(results).toHaveLength(1);
    expect(results[0]!.id).toBe('nvidia-xstock');
    expect(String(firstCallArgs(fetchMock)[0])).toContain('/search?query=xStock');
  });

  it('fetchTokenizedStocks mendeteksi issuer + underlying ticker', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(MARKETS_FIXTURE));
    const client = createCoinGeckoClient({ fetchImpl: fetchMock as unknown as typeof fetch });
    const quotes = await client.fetchTokenizedStocks();
    expect(quotes).toHaveLength(2);
    expect(quotes[0]!.issuer).toBe('xStocks');
    expect(quotes[0]!.underlyingTicker).toBe('NVDA');
    expect(quotes[0]!.coinId).toBe('nvidia-xstock');
    expect(String(firstCallArgs(fetchMock)[0])).toContain('category=tokenized-stock');
    const onlyX = await client.fetchTokenizedStocks({ issuer: 'xStocks' });
    expect(onlyX).toHaveLength(2);
  });

  it('API key opsional dikirim sebagai header x-cg-demo-api-key', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(MARKETS_FIXTURE));
    const client = createCoinGeckoClient({
      fetchImpl: fetchMock as unknown as typeof fetch,
      apiKey: 'TEST-KEY-TIDAK-ASLI',
    });
    await client.fetchMarkets();
    const opts = firstCallArgs(fetchMock)[1] as unknown as { headers: Record<string, string> };
    expect(opts.headers['x-cg-demo-api-key']).toBe('TEST-KEY-TIDAK-ASLI');
    expect(client.hasApiKey).toBe(true);
  });

  it('tanpa key: tidak ada header api key (keyless)', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(MARKETS_FIXTURE));
    const client = createCoinGeckoClient({ fetchImpl: fetchMock as unknown as typeof fetch });
    await client.fetchMarkets();
    const opts = firstCallArgs(fetchMock)[1] as unknown as { headers: Record<string, string> };
    expect(opts.headers['x-cg-demo-api-key']).toBeUndefined();
    expect(client.hasApiKey).toBe(false);
  });
});
