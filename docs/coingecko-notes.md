# Catatan CoinGecko — FINAL (W1–W4 selesai, 2 Desember 2026)

> **Status: FINAL.** Endpoint, TTL cache, dan perilaku rate limit di bawah
> ini adalah yang BENAR-BENAR dipakai kode di `src/lib/coingecko/`
> (main commit `a0df55f`), terverifikasi live di T1 (2 Des 2026).

## Endpoint yang dipakai

Semua akses CoinGecko lewat satu modul: `src/lib/coingecko/index.ts`
(satu-satunya pintu ke CoinGecko — lihat `docs/architecture.md`).
Base URL: `https://api.coingecko.com/api/v3`. Tanpa API key — free tier.

| Endpoint | Fungsi di kode | Kegunaan |
|----------|---------------|----------|
| `GET /coins/markets` | `fetchMarkets` | Daftar token + harga, volume, market cap, perubahan harga — bahan screener. Param: `vs_currency=usd`, `order=market_cap_desc`, `per_page` (default 100), `page`, `sparkline=false`, `price_change_percentage=24h`. Filter min market cap / volume / perubahan 24j dilakukan **sisi klien** (API tidak menyediakan param min). |
| `GET /coins/markets?category=tokenized-stock` | `fetchTokenizedStocks` | Kuotasi saham tokenisasi dari semua issuer — bahan screener + banding issuer. Kategori yang benar adalah `tokenized-stock` (bukan `tokenized-stocks`). Per token, issuer dideteksi dari ID/nama (`detectIssuer`: xStocks, Ondo, bStocks, Dinari, Coinbase, Robinhood, Other). |
| `GET /coins/{id}/market_chart` | `fetchMarketChart` | Data harga historis per token — bahan backtester. Param: `vs_currency=usd`, `days` (backtester memakai 365), `interval`, `precision`. Respons diubah jadi candle OHLCV (open = close sebelumnya, high/low = min/max keduanya, volume dari `total_volumes` pada timestamp yang sama). |
| `GET /search` | `searchCoins` | Cari token / id CoinGecko dari nama atau simbol. |
| `GET /coins/{id}` | `fetchCoinDetail` | Detail satu token (deskripsi, link, info penerbit, market data) — bahan banding issuer. Param: `localization=false`, `tickers=false`, `market_data=true`, `community_data=false`, `developer_data=false`, `sparkline=false`. |

Endpoint yang DIPAKAI HANYA yang di atas. Tidak ada endpoint lain yang
dipanggil kode. `/coins/list` dipakai sekali saat riset kurasi T1 (bukan
oleh app saat runtime) untuk memverifikasi mint Solana pada daftar
`TOKENIZED_STOCK_IDS` (19/19 ID + mint terverifikasi live 2 Des 2026).

## Free tier tanpa API key

- App berjalan penuh **tanpa API key** (free tier keyless).
- API key OPSIONAL via env var `VITE_COINGECKO_API_KEY` saat runtime saja,
  dikirim sebagai header `x-cg-demo-api-key`. Key dibaca dari environment —
  **TIDAK PERNAH dari string yang di-hardcode di repo**.
- **Tanpa API key di repo** — tidak ada key/token/kredensial di file mana
  pun, termasuk history commit. Key di repo = diskualifikasi.

## Rate limit free tier

- Free tier keyless CoinGecko: **~5–15 call/menit** (angka yang dipakai
  pesan error client; batas persisnya di sisi server dan bisa berubah).
- Perilaku saat limit terlampaui: HTTP **429**. Client menangani 429 dan
  5xx dengan **retry maksimal 3x, backoff eksponensial** (delay awal
  1000 ms, dikali 2 tiap retry, + jitter acak ≤ 250 ms) dan **menghormati
  header `Retry-After`** (bentuk detik maupun HTTP-date) bila ada.
- 429 yang tetap gagal setelah 3 retry → error `RATE_LIMITED` dengan pesan
  "tunggu dan coba lagi". 404 → `NOT_FOUND`, 400 → `BAD_REQUEST`,
  401 → `UNAUTHORIZED`, 5xx → `SERVER_ERROR`, gagal network →
  `NETWORK_ERROR` (tipe `CoinGeckoError`, kode di `types.ts`).
- Kebijakan: hormati batas — jangan spam request; satu request gagal karena
  rate limit bukan alasan retry membabi buta.

## Kebijakan cache

Cache **in-memory** di client (`client.ts`), per URL lengkap, dengan TTL
per scope (`DEFAULT_TTLS`):

| Scope | Endpoint | TTL |
|-------|----------|-----|
| `markets` | `/coins/markets` | 60 detik (harga bergerak cepat) |
| `marketChart` | `/coins/{id}/market_chart` | 300 detik (data historis jarang berubah) |
| `search` | `/search` | 300 detik |
| `coinDetail` | `/coins/{id}` | 600 detik (metadata stabil) |

Tambahan:

- **Dedupe in-flight**: request identik yang masih berjalan dipakai
  bersama — tidak ada dua fetch bersamaan ke URL yang sama.
- Cache bisa dikosongkan lewat `clearCache()` (juga `clearDefaultCache()`).
- TTL bisa di-override per client lewat `ttlOverrides` (dipakai test).

## RULING W2 — premium/diskon relatif terhadap MEDIAN antar-issuer (WAJIB)

Ruling ini mengikat semua tampilan, dokumen, dan demo. Pelanggarannya
adalah klaim yang keliru dan bisa mendiskualifikasi.

- **Rumus** (`src/app/screener/issuerCompare.ts`):
  `premiumDiscountPct = (harga − medianHargaAntarIssuer) /
  medianHargaAntarIssuer × 100`.
  Median dihitung dari harga semua issuer untuk saham underlying yang sama.
- **Premium/diskon dihitung relatif terhadap MEDIAN harga antar-issuer,
  BUKAN terhadap harga bursa.**
- **Harga saham bursa asli TIDAK tersedia di CoinGecko free tier.**
  CoinGecko hanya memberi harga TOKEN-nya (harga pasar tokenisasi di
  Solana), bukan harga saham di NYSE/NASDAQ. Karena itu app ini
  **JANGAN PERNAH mengklaim banding ke bursa** — tidak ada tampilan, teks,
  dokumen, atau demo yang membandingkan harga token dengan harga saham
  bursa.
- Kelompok dengan 1 issuer: spread 0, premium/diskon 0 — artinya **tidak
  ada pembanding, bukan berarti "murah"**.
- Yang BOLEH diklaim: "token X dari issuer A harganya sekian % di atas /
  di bawah median harga token yang sama dari issuer lain".

## Atribusi

- **"Data by Coingecko API"** wajib tampil di tiap layar yang menampilkan
  data pasar: footer shell (`AppShell.tsx`), tab Screener
  (`ScreenerPage.tsx`), panel banding issuer (`IssuerCompare.tsx`), panel
  watchlist (`WatchlistPanel.tsx`), panel Backtester
  (`BacktestPanel.tsx`), dan panel Sizing & Risiko (`SizingPanel.tsx`).
- Atribusi yang sama ada di README.

## Aturan yang sudah pasti

- **Tanpa API key di repo** — free tier, key tidak dibutuhkan dan tidak
  boleh ada di repo dalam bentuk apa pun.
- Semua fetch CoinGecko hanya dari `src/lib/coingecko/index.ts` — modul
  lain dilarang fetch langsung.
- Semua klaim harga di app adalah harga TOKEN dari CoinGecko, bukan harga
  saham bursa.
