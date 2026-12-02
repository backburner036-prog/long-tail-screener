# Arsitektur — FINAL (W1–W4 selesai, 2 Desember 2026)

> **Status: FINAL.** Dokumen ini menggambarkan arsitektur yang ADA di main
> commit `a0df55f` (merge T5b). Interface dan port di bawah sudah dibekukan
> sejak W1 dan dipakai apa adanya oleh W2–W4 — berubah hanya lewat keputusan
> koordinator (Soekarno) dan dicatat di sini.

## Gambaran besar

Alur data satu arah, tanpa jalan pintas:

```text
CoinGecko API (free tier, tanpa API key)
        │
        ▼
src/lib/coingecko/  (fetch + cache + normalisasi + dedupe + backoff)
        │
        ▼
src/app/screener/   (filter + banding issuer + watchlist — logika murni)
        │
        ├──────► Banding issuer (per token hasil screener)
        │
        ▼
src/lib/backtest/   (runBacktest: fungsi murni, tanpa network)
        │
        ▼
src/lib/sizing/     (fixed-fractional + Kelly — fungsi murni)
        │
        ▼
src/App.tsx + src/components/shell/  (layout + navigasi + identitas visual)
```

Aturan alur (semuanya dipatuhi di kode):

- **Screener tidak memanggil CoinGecko langsung** — semua lewat
  `src/lib/coingecko/` (`ScreenerPage.tsx` memanggil
  `fetchTokenizedStocks`; `BacktestPanel.tsx` memanggil
  `fetchMarketChart` + `fetchTokenizedStocks`).
- **Backtester tidak memanggil screener dan tidak melakukan fetch** — ia
  menerima candle + parameter strategi sebagai input murni (fungsi
  deterministik, input sama → output sama).
- **Position sizing tidak membaca harga live** — ia menerima harga entry,
  stop-loss, modal, dan risiko per trade sebagai input; saran Kelly
  dibaca dari hasil backtest terakhir yang diteruskan `App.tsx` lewat
  state, bukan dari fetch.
- **Shell tidak berisi logika bisnis** — hanya layout, navigasi tab, dan
  visual (termasuk motif batik Nusantara).

## Modul

### Data layer — `src/lib/coingecko/`

Satu-satunya pintu ke CoinGecko.

| File | Isi |
|------|-----|
| `client.ts` | `createCoinGeckoClient`, `getDefaultClient`, `clearDefaultCache`, `detectIssuer`, `underlyingFromName`; cache in-memory per scope + dedupe in-flight + backoff eksponensial + hormat `Retry-After` saat 429 |
| `index.ts` | **Interface freeze**: export publik (`fetchMarkets`, `fetchMarketChart`, `fetchTokenizedStocks`, `searchCoins`, `fetchCoinDetail`, `clearCache`, semua tipe, konstanta) |
| `types.ts` | `TokenMarket`, `OHLCVCandle`, `MarketChart`, `IssuerQuote`, `IssuerName`, `SearchResultCoin`, `CoinDetail`, `CoinGeckoError`, `CoinGeckoErrorCode`, tipe parameter fetch |
| `tokenizedStocks.ts` | Daftar kurasi `TOKENIZED_STOCK_IDS` (19 ID terverifikasi live 2 Des 2026), `TOKENIZED_STOCK_CATEGORY = 'tokenized-stock'`, `ISSUER_CATEGORIES` |

Yang **dilarang** di modul ini: logika screener, logika backtest, dan API key
apa pun yang di-hardcode (key opsional hanya dari env
`VITE_COINGECKO_API_KEY` saat runtime, dikirim sebagai header
`x-cg-demo-api-key`).

### Backtester — `src/lib/backtest/`

| File | Isi |
|------|-----|
| `index.ts` | **Interface freeze**: `StrategyId` (`'momentum-breakout' \| 'mean-reversion' \| 'ema-cross'`), `BacktestParams`, `Trade`, `SampleMetrics`, `BacktestResult`, `runBacktest(params)` |

`runBacktest` murni: candle OHLCV + strategi + modal awal + parameter
(`inSampleRatio` default 0,7; `lookback` default 20; `emaFast` 12;
`emaSlow` 26; `feeBps` default 0) → hasil in-sample vs out-of-sample
(trades, win rate, profit factor, max drawdown, total return) + daftar
trade + kurva ekuitas. Minimal 2 candle, kalau tidak melempar Error.
Tidak ada fetch, tidak ada state UI.

### Position sizing — `src/lib/sizing/`

| File | Isi |
|------|-----|
| `index.ts` | `PositionSizeInput` / `PositionSizeResult`, `riskAmount`, `fixedFractionalSize`, `kellyFraction`, `kellyLiteFraction`, `kellyFromBacktest` |

Konvensi: `riskPct` adalah PERSEN (1 = 1% dari ekuitas). Input
non-finite / ≤ 0 / `riskPct` > 100 / harga ≤ 0 / `entryPrice ===
stopPrice` → throw Error (tidak di-clamp diam-diam). Kelly:
`b = avgWin / avgLoss`, `f* = winRate − (1 − winRate) / b`, clamp [0, 1].
`kellyFromBacktest` memakai SEMUA trade hasil backtest (in + out sample).

### Screener — `src/app/screener/` + `src/components/screener/`

| File | Isi |
|------|-----|
| `app/screener/filters.ts` | `ScreenerFilters` (query teks, minMarketCap, minVolume24h, minChange24h, maxChange24h — `null` = tidak aktif), `DEFAULT_FILTERS`, penerapan filter + sorting |
| `app/screener/issuerCompare.ts` | `median`, pengelompokan kuotasi per underlying, premium/diskon relatif terhadap median antar-issuer, spread |
| `app/screener/watchlist.ts` | Watchlist lokal di `localStorage` (`ekor-panjang:watchlist:v1`) + alert harga per token, tanpa akun |
| `app/screener/fixtures.ts` | Fixture kuotasi untuk test |
| `app/screener/ScreenerPage.tsx` | Halaman screener: ambil data via `fetchTokenizedStocks({ perPage: 50 })`, filter, tabel, banding issuer, watchlist |
| `components/screener/ScreenerTable.tsx` | Tabel hasil screener |
| `components/screener/FilterBar.tsx` | Kontrol filter |
| `components/screener/IssuerCompare.tsx` | Tampilan banding issuer |
| `components/screener/WatchlistPanel.tsx` | Panel watchlist + alert |
| `components/screener/BatikBand.tsx` | Motif batik SVG (parang) — unsur Nusantara visual |
| `components/screener/format.ts` | Format angka/harga untuk tampilan |

### Shell — `src/App.tsx` + `src/components/shell/`

| File | Isi |
|------|-----|
| `src/App.tsx` | State tab aktif + hasil backtest terakhir; meneruskan `backtestResult` / `onBacktestResult` ke semua tab via `TabProps` |
| `components/shell/tabs.tsx` | **Konfigurasi tab**: `TABS` (`screener` → "Screener", `backtester` → "Backtester", `sizing` → "Sizing & Risiko"), `DEFAULT_TAB_ID = 'screener'`, `getTabById` |
| `components/shell/AppShell.tsx` | Layout + navigasi tab + footer (wajib memuat "Data by Coingecko API") |
| `components/shell/BacktestPanel.tsx` | UI backtester: pilih coin (dari `fetchTokenizedStocks`), strategi, modal awal (default 10.000), lookback (default 20), fee (default 10 bps); ambil `fetchMarketChart` 365 hari; tampilkan hasil + kurva ekuitas |
| `components/shell/equityChart.ts` | Hitung titik kurva ekuitas untuk grafik |
| `components/shell/index.ts` | Export shell |

### Sizing UI — `src/components/sizing/`

| File | Isi |
|------|-----|
| `SizingPanel.tsx` | Input ekuitas, risk %, harga entry, harga stop (default stop = 90% entry); hasil fixed-fractional (risk amount, quantity, notional) + saran Kelly-lite dari hasil backtest terakhir bila ada |

## Interface freeze (sudah jadi — jangan diubah sepihak)

Dua modul ini adalah kontrak antar-lapisan; W2–W4 memakainya apa adanya.

### 1. `src/lib/coingecko/index.ts` — data layer

Export beku: `createCoinGeckoClient`, `COINGECKO_BASE_URL`, `DEFAULT_TTLS`,
`fetchMarkets`, `fetchMarketChart`, `fetchTokenizedStocks`, `searchCoins`,
`fetchCoinDetail`, `clearCache`, `getDefaultClient` (via client), semua tipe
dari `./types.ts`, dan daftar kurasi dari `./tokenizedStocks.ts`
(`TOKENIZED_STOCK_IDS`, `TOKENIZED_STOCK_CATEGORY`, `ISSUER_CATEGORIES`).

### 2. `src/lib/backtest/index.ts` — backtester

Export beku: `StrategyId`, `BacktestParams`, `Trade`, `SampleMetrics`,
`BacktestResult`, `runBacktest`.

Perubahan pada export di atas butuh keputusan koordinator (Soekarno).

## Port 3206–3210

Alokasi port dev untuk lane-lane produk ini (disepakati koordinator):

| Port | Peruntukan |
|------|-----------|
| 3206 | Dev server utama (Vite, `npm run dev -- --port 3206`) — lane T1 (data layer CoinGecko) |
| 3207 | Lane T2 — screener + banding issuer |
| 3208 | Lane T3 — backtester |
| 3209 | Lane T4 — sizing + risk |
| 3210 | Lane T5b — integrasi shell |

Catatan: port default Vite adalah 5173 — port di atas dipakai bila dev
server dijalankan dengan flag `--port <n>`. Sebelum bind, cek `ss -ltn`;
kalau port lane sudah dipakai, koordinasikan dengan koordinator (Soekarno),
jangan ambil port lane lain. Verifikasi T6-final memakai port 3211
(di luar alokasi lane, khusus verifikasi).

## Keputusan desain + ruling penting

1. **Alur satu arah, tanpa jalan pintas** — UI hanya memanggil data layer;
   logika inti (backtest, sizing) adalah fungsi murni yang mudah dites
   (111 test).
2. **Cache in-memory + dedupe di client CoinGecko** — satu URL yang sama
   tidak di-fetch dua kali bersamaan; TTL per scope (lihat
   `docs/coingecko-notes.md`).
3. **Backoff eksponensial + hormat `Retry-After`** — 429 dan 5xx di-retry
   maksimal 3x dengan delay naik (base 1000 ms, ×2 tiap retry + jitter
   ≤ 250 ms); 429 yang tetap gagal setelah retry → error `RATE_LIMITED`.
4. **RULING W2 — premium/diskon relatif terhadap MEDIAN antar-issuer,
   BUKAN terhadap harga bursa** (`src/app/screener/issuerCompare.ts`):
   `premiumDiscountPct = (harga − medianHargaAntarIssuer) /
   medianHargaAntarIssuer × 100`. Harga saham bursa asli TIDAK tersedia di
   CoinGecko free tier, jadi app TIDAK PERNAH mengklaim banding ke bursa.
   Kelompok 1 issuer: spread 0, premium/diskon 0 — artinya tidak ada
   pembanding, bukan berarti "murah". Detail + larangan klaim:
   `docs/coingecko-notes.md`.
5. **Validasi keras, bukan clamp diam-diam** — input sizing/backtest yang
   tidak valid melempar Error (temuan review Pattimura F-T3A-1, F-T1-2).
6. **Hasil backtest mengalir antar-tab lewat state App** — tab Sizing
   selalu memakai hasil backtest terakhir; sebelum ada backtest, panel
   Kelly tidak tampil.
7. **Unsur Nusantara WAJIB kelihatan di visual** — motif batik parang SVG
   (`BatikBand.tsx`) di header, bukan sekadar label teks "Nusantara".
   Lolos QC visual Megawati (W3).
8. **Atribusi "Data by Coingecko API"** tampil di footer shell dan di tiap
   layar data (Screener, IssuerCompare, Watchlist, BacktestPanel,
   SizingPanel).
9. **Tanpa API key di repo** — key opsional hanya dari environment saat
   runtime; tidak ada key/token/kredensial di file mana pun, termasuk
   history commit.

## Aturan kepemilikan file (berlaku sampai submit)

- **T6-final (tugas ini):** hanya `README.md` + `docs/`. Jangan sentuh
  `src/`, `package.json`, atau config apa pun.
- **Data layer:** `src/lib/coingecko/` — pemiliknya lane data (T1).
- **Backtester:** `src/lib/backtest/` — pemiliknya lane backtest.
- **Screener / issuer / sizing / shell:** masing-masing di modulnya sendiri;
  tidak ada modul yang menulis ke file modul lain tanpa koordinasi.
- **Umum:** satu file, satu pemilik per gelombang. Kalau dua lane butuh file
  yang sama, koordinasi lewat Soekarno dulu — jangan saling timpa.
- **Larangan keras:** tidak ada API key, token, atau kredensial apa pun di
  repo (di file mana pun, termasuk `.env` yang ter-commit — `.env` tidak
  boleh masuk git).
