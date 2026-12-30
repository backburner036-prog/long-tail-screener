# Ekor Panjang

**Docs:** [FAQ](FAQ.md) · [AGENTS.md](AGENTS.md) · [CHANGELOG](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

> **Status: FINAL — W1–W4 selesai, 2 Desember 2026.** Semua fitur inti
> selesai dan teruji (111 test, 0 gagal). Dokumen ini final untuk submit
> Superteam Long Tail Hackathon Track 4. Tidak ada klaim di sini yang tidak
> bisa dicek ke kode di repo ini.

## Apa itu Ekor Panjang?

**Ekor Panjang** adalah web app untuk menemukan dan menguji saham tokenisasi
(tokenized stocks) di Solana yang jarang dilirik — "ekor panjang" (long tail)
pasar. Bukan sekadar daftar harga: app ini menyaring token, membandingkan
penerbit (issuer) di baliknya, menguji strategi secara historis (backtest),
lalu menghitung ukuran posisi yang masuk akal sebelum pengguna memutuskan.

## Untuk siapa?

- **Trader / investor ritel Solana** yang mau eksplorasi saham tokenisasi di
  luar nama-nama besar, dengan data dan pengujian — bukan sekadar ikut tren.
- **Peneliti / builder** yang butuh screener + backtester ringan berbasis data
  pasar publik (CoinGecko) untuk saham tokenisasi.
- **Juri & reviewer hackathon** yang menilai Track 4 — semua klaim di README
  ini bisa dicek ke kode dan dokumen di `docs/`.

## Fitur inti (4) — semua selesai

| # | Fitur | Status | Bukti |
|---|-------|--------|-------|
| 1 | **Screener saham tokenisasi** — saring token saham berdasarkan pencarian teks, market cap minimum, volume 24j minimum, dan perubahan harga 24j (min/maks) dari data CoinGecko; watchlist lokal (localStorage) + alert harga | Selesai (W2) | `src/app/screener/filters.ts`, `src/app/screener/ScreenerPage.tsx`, `src/components/screener/` — 13 test filter + 6 test watchlist |
| 2 | **Banding issuer** — bandingkan penerbit (xStocks, Ondo, bStocks, Dinari, Coinbase, Robinhood) untuk saham yang sama: harga per issuer, spread, dan premium/diskon **relatif terhadap median harga antar-issuer** (bukan terhadap harga bursa — lihat ruling di `docs/coingecko-notes.md`) | Selesai (W2) | `src/app/screener/issuerCompare.ts`, `src/components/screener/IssuerCompare.tsx` — 12 test |
| 3 | **Backtester** — uji 3 strategi (Momentum Breakout, Mean Reversion, EMA Cross) pada data harga 365 hari; hasil in-sample vs out-of-sample (win rate, profit factor, max drawdown, total return) + kurva ekuitas | Selesai (W3) | `src/lib/backtest/index.ts` (`runBacktest`), `src/components/shell/BacktestPanel.tsx` — 8 test fixture + 13 test backtest |
| 4 | **Position sizing & risiko** — fixed-fractional (modal, risiko % per trade, harga entry, stop-loss) + saran Kelly-lite dari hasil backtest terakhir | Selesai (W3) | `src/lib/sizing/index.ts`, `src/components/sizing/SizingPanel.tsx` — 25 test |

Total test: **111 passed / 0 failed** (`npm test`, Vitest 5). Per-file:
`client.test.ts` 19, `sizing.test.ts` 25, `filters.test.ts` 13,
`backtest.test.ts` 13, `issuerCompare.test.ts` 12, `equityChart.test.ts` 9,
`backtest.fixture.test.ts` 8, `watchlist.test.ts` 6, `tabs.test.ts` 5,
`smoke.test.ts` 1.

## Stack

- **Vite** 8 + **React** 19 + **TypeScript** ~7
- **Vitest** 5 untuk test (`npm test`)
- **Oxlint** untuk lint (`npm run lint`)
- Data pasar: **CoinGecko API** (free tier, tanpa API key di repo)

## Cara jalan

```bash
npm install   # pasang dependensi
npm run dev   # server dev (Vite, default port 5173; pakai --port bila perlu)
npm test      # jalankan test (Vitest)
npm run build # build produksi (tsc + vite build)
npm run lint  # lint dengan oxlint
```

Tidak ada API key yang dibutuhkan untuk menjalankan app — data diambil dari
CoinGecko API free tier. **Jangan pernah menaruh API key apa pun di repo ini.**
Satu-satunya jalur key adalah variabel environment `VITE_COINGECKO_API_KEY`
saat runtime (opsional, dibaca dari environment — bukan dari file di repo).

## Struktur repo (singkat)

```text
src/
  App.tsx                    # shell: tab Screener / Backtester / Sizing & Risiko
  main.tsx
  lib/
    coingecko/               # data layer: client, tipe, daftar kurasi (interface freeze)
    backtest/                # backtester murni: runBacktest (interface freeze)
    sizing/                  # position sizing: fixed-fractional + Kelly
  app/screener/              # logika screener: filter, banding issuer, watchlist
  components/
    screener/                # tabel screener, banding issuer, watchlist, BatikBand
    shell/                   # AppShell, tab, BacktestPanel, grafik kurva ekuitas
    sizing/                  # SizingPanel
docs/
  architecture.md            # arsitektur final
  coingecko-notes.md         # endpoint + cache + ruling premium/diskon
  demo-guide.md              # panduan demo untuk presenter
  demo-script.md             # skrip video demo 60–90 detik (tanpa narasi suara)
  roadmap.md                 # status W1–W4 + checklist submit
```

Detail arsitektur: `docs/architecture.md`.

## Atribusi data

**Data by Coingecko API.** Atribusi yang sama tampil di setiap layar yang
menampilkan data pasar: footer shell, tab Screener, panel banding issuer,
panel watchlist, panel Backtester, dan panel Sizing & Risiko.

## Konteks hackathon

- **Acara:** Superteam Long Tail Hackathon — **Track 4**
- **Repo publik:** https://github.com/backburner036-prog/long-tail-screener
- **Deadline submit:** **16 Desember 2026, 06:59 WIB**
- **Pengumuman hasil:** **22 Desember 2026**
- **Rencana kerja:** W1–W4, semua selesai 2 Desember 2026 — lihat
  `docs/roadmap.md`
- **Arsitektur final:** `docs/architecture.md`
- **Catatan CoinGecko (final):** `docs/coingecko-notes.md`
- **Panduan demo:** `docs/demo-guide.md`
- **Skrip video demo:** `docs/demo-script.md`

## Dokumen

- `docs/architecture.md` — arsitektur final: alur data satu arah, modul,
  interface freeze, port dev 3206–3210, keputusan desain.
- `docs/roadmap.md` — status W1–W4 + checklist submit.
- `docs/coingecko-notes.md` — endpoint CoinGecko yang dipakai, rate limit
  free tier, kebijakan cache, ruling premium/diskon.
- `docs/demo-guide.md` — panduan demo end-to-end untuk presenter.
- `docs/demo-script.md` — skrip video demo 60–90 detik, teks overlay saja.

**Docs:** [Development guide](docs/DEVELOPMENT.md)

**Docs:** [Troubleshooting](docs/TROUBLESHOOTING.md)
