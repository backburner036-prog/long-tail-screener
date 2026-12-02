/** Fixture kuotasi buat test screener (bukan data live). */
import type { IssuerQuote } from '../../lib/coingecko/index.ts';

export function makeQuote(partial: Partial<IssuerQuote> & { coinId: string }): IssuerQuote {
  return {
    issuer: 'xStocks',
    symbol: 'NVDAX',
    name: 'NVIDIA xStock',
    underlyingTicker: 'NVDA',
    currentPrice: 100,
    marketCap: 1_000_000,
    priceChangePercentage24h: 1.5,
    totalVolume: 500_000,
    solanaMint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
    lastUpdated: '2026-12-02T00:00:00.000Z',
    ...partial,
  };
}

/** 6 kuotasi: NVDA 3 issuer, AAPL 2 issuer, 1 tanpa underlying. */
export function sampleQuotes(): IssuerQuote[] {
  return [
    makeQuote({ coinId: 'nvidia-xstock', issuer: 'xStocks', symbol: 'NVDAX', name: 'NVIDIA xStock', underlyingTicker: 'NVDA', currentPrice: 180, marketCap: 50_000_000, priceChangePercentage24h: 2.0, totalVolume: 2_000_000 }),
    makeQuote({ coinId: 'nvidia-ondo', issuer: 'Ondo', symbol: 'NVDA', name: 'NVIDIA Ondo', underlyingTicker: 'NVDA', currentPrice: 185, marketCap: 10_000_000, priceChangePercentage24h: 2.5, totalVolume: 800_000 }),
    makeQuote({ coinId: 'nvidia-bstock', issuer: 'bStocks', symbol: 'NVDA', name: 'NVIDIA bStock', underlyingTicker: 'NVDA', currentPrice: 175, marketCap: 5_000_000, priceChangePercentage24h: -1.0, totalVolume: 300_000 }),
    makeQuote({ coinId: 'apple-xstock', issuer: 'xStocks', symbol: 'AAPLX', name: 'Apple xStock', underlyingTicker: 'AAPL', currentPrice: 250, marketCap: 40_000_000, priceChangePercentage24h: 0.5, totalVolume: 1_500_000 }),
    makeQuote({ coinId: 'apple-ondo', issuer: 'Ondo', symbol: 'AAPL', name: 'Apple Ondo', underlyingTicker: 'AAPL', currentPrice: 260, marketCap: 8_000_000, priceChangePercentage24h: -3.0, totalVolume: 600_000 }),
    makeQuote({ coinId: 'mystery-coin', issuer: 'Other', symbol: 'MYST', name: 'Mystery Token', underlyingTicker: null, currentPrice: 10, marketCap: null, priceChangePercentage24h: null, totalVolume: null }),
  ];
}
