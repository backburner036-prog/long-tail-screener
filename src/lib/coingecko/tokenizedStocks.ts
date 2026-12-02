/**
 * Daftar kurasi saham tokenisasi — ID CoinGecko yang terverifikasi live.
 *
 * Riset live 2 Des 2026 (API publik keyless):
 * - `/search?query=xStock` + `/coins/list?include_platform=true`
 * - 843 coin `*-xstock` punya mint di Solana; 481 coin Ondo tokenized
 *   di Solana (semuanya bermint Solana). Angka dicek ulang live ronde
 *   fix R1 2 Des 2026 ~12:32 WIB: 21.104 coin total, 905 `*-xstock(s)`,
 *   843 di antaranya bermint Solana (sebelumnya tercatat 842 — selisih
 *   1 coin, kemungkinan listing baru); Ondo tetap 481/481.
 * - Kategori CoinGecko yang benar: `tokenized-stock` (bukan `tokenized-stocks`).
 * - `/coins/markets?category=tokenized-stock` terverifikasi mengembalikan
 *   baris xStocks/bStocks/dll. diurutkan market cap.
 * - 19/19 ID kurasi di bawah terverifikasi live via `/coins/{id}` ronde
 *   fix R1 (ID ada + nama/simbol + mint Solana cocok; SpaceX sebelumnya
 *   null, kini terisi dari `/coins/spacex-xstocks`).
 *
 * Daftar ini HANYA shortcut kurasi (ticker headline) — sumber kebenaran
 * runtime tetap `fetchTokenizedStocks()` (kategori `tokenized-stock`).
 * Mint Solana dicantumkan bila ada di `/coins/list`; null bila tidak ada
 * di data list (coin tetap valid di CoinGecko).
 */

export interface CuratedTokenizedStock {
  /** ID CoinGecko. */
  coinId: string;
  /** Ticker token. */
  symbol: string;
  /** Ticker saham underlying. */
  underlyingTicker: string;
  name: string;
  issuer: 'xStocks' | 'Ondo' | 'bStocks' | 'Dinari' | 'Coinbase' | 'Robinhood' | 'Other';
  /** Mint address Solana (null bila tidak tercatat di /coins/list). */
  solanaMint: string | null;
}

/** Ticker headline xStocks di Solana — 19/19 ID + mint terverifikasi live 2 Des 2026 (ronde fix R1). */
export const TOKENIZED_STOCK_IDS: CuratedTokenizedStock[] = [
  { coinId: 'nvidia-xstock', symbol: 'NVDAX', underlyingTicker: 'NVDA', name: 'NVIDIA xStock', issuer: 'xStocks', solanaMint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh' },
  { coinId: 'tesla-xstock', symbol: 'TSLAX', underlyingTicker: 'TSLA', name: 'Tesla xStock', issuer: 'xStocks', solanaMint: 'XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB' },
  { coinId: 'apple-xstock', symbol: 'AAPLX', underlyingTicker: 'AAPL', name: 'Apple xStock', issuer: 'xStocks', solanaMint: 'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp' },
  { coinId: 'microsoft-xstock', symbol: 'MSFTX', underlyingTicker: 'MSFT', name: 'Microsoft xStock', issuer: 'xStocks', solanaMint: 'XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX' },
  { coinId: 'amazon-xstock', symbol: 'AMZNX', underlyingTicker: 'AMZN', name: 'Amazon xStock', issuer: 'xStocks', solanaMint: 'Xs3eBt7uRfJX8QUs4suhyU8p2M6DoUDrJyWBa8LLZsg' },
  { coinId: 'alphabet-xstock', symbol: 'GOOGLX', underlyingTicker: 'GOOGL', name: 'Alphabet xStock', issuer: 'xStocks', solanaMint: 'XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN' },
  { coinId: 'meta-xstock', symbol: 'METAX', underlyingTicker: 'META', name: 'Meta xStock', issuer: 'xStocks', solanaMint: 'Xsa62P5mvPszXL1krVUnU5ar38bBSVcWAB6fmPCo5Zu' },
  { coinId: 'amd-xstock', symbol: 'AMDX', underlyingTicker: 'AMD', name: 'AMD xStock', issuer: 'xStocks', solanaMint: 'XsXcJ6GZ9kVnjqGsjBnktRcuwMBmvKWh8S93RefZ1rF' },
  { coinId: 'netflix-xstock', symbol: 'NFLXX', underlyingTicker: 'NFLX', name: 'Netflix xStock', issuer: 'xStocks', solanaMint: 'XsEH7wWfJJu2ZT3UCFeVfALnVA6CP5ur7Ee11KmzVpL' },
  { coinId: 'sp500-xstock', symbol: 'SPYX', underlyingTicker: 'SPX', name: 'SP500 xStock', issuer: 'xStocks', solanaMint: 'XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W' },
  { coinId: 'nasdaq-xstock', symbol: 'QQQX', underlyingTicker: 'QQQ', name: 'Nasdaq xStock', issuer: 'xStocks', solanaMint: 'Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ' },
  { coinId: 'circle-xstock', symbol: 'CRCLX', underlyingTicker: 'CRCL', name: 'Circle xStock', issuer: 'xStocks', solanaMint: 'XsueG8BtpquVJX9LVLLEGuViXUungE6WmK5YZ3p3bd1' },
  { coinId: 'microstrategy-xstock', symbol: 'MSTRX', underlyingTicker: 'MSTR', name: 'MicroStrategy xStock', issuer: 'xStocks', solanaMint: 'XsP7xzNPvEHS1m6qfanPUGjNmdnmsLKEoNAnHjdxxyZ' },
  { coinId: 'spacex-xstocks', symbol: 'SPCXX', underlyingTicker: 'SPCX', name: 'SpaceX xStock', issuer: 'xStocks', solanaMint: 'Xs3oZwbHvqis4NYcf4YKWmEia2eC84wSiVrcYcTqpH8' },
  { coinId: 'goldman-sachs-xstock', symbol: 'GSX', underlyingTicker: 'GS', name: 'Goldman Sachs xStock', issuer: 'xStocks', solanaMint: 'XsgaUyp4jd1fNBCxgtTKkW64xnnhQcvgaxzsbAq5ZD1' },
  { coinId: 'coinbase-xstock', symbol: 'COINX', underlyingTicker: 'COIN', name: 'Coinbase xStock', issuer: 'xStocks', solanaMint: 'Xs7ZdzSHLU9ftNJsii5fCeJhoRWSC32SQGzGQtePxNu' },
  { coinId: 'palantir-xstock', symbol: 'PLTRX', underlyingTicker: 'PLTR', name: 'Palantir xStock', issuer: 'xStocks', solanaMint: 'XsoBhf2ufR8fTyNSjqfU71DYGaE6Z3SUGAidpzriAA4' },
  { coinId: 'broadcom-xstock', symbol: 'AVGOX', underlyingTicker: 'AVGO', name: 'Broadcom xStock', issuer: 'xStocks', solanaMint: 'XsgSaSvNSqLTtFuyWPBhK9196Xb9Bbdyjj4fH3cPJGo' },
  { coinId: 'berkshire-hathaway-xstock', symbol: 'BRK.BX', underlyingTicker: 'BRK.B', name: 'Berkshire Hathaway xStock', issuer: 'xStocks', solanaMint: 'Xs6B6zawENwAbWVi7w92rjazLuAr5Az59qgWKcNb45x' },
];

/** Kategori CoinGecko untuk saham tokenisasi (terverifikasi live). */
export const TOKENIZED_STOCK_CATEGORY = 'tokenized-stock';

/** Kategori ekosistem issuer (untuk filter lanjutan di T2). */
export const ISSUER_CATEGORIES = {
  xStocks: 'xstocks-ecosystem',
  Ondo: 'ondo-tokenized-assets',
  bStocks: 'bstocks-ecosystem',
} as const;
