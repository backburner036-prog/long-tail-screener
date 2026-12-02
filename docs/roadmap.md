# Roadmap — FINAL (W1–W4 selesai, 2 Desember 2026)

> **Status: FINAL — semua gelombang selesai.** Deadline submit:
> **16 Desember 2026, 06:59 WIB**. Hasil diumumkan **22 Desember 2026**.
> Semua kerja W1–W4 selesai **2 Desember 2026** — dimajukan dari rencana
> awal, jauh sebelum deadline.

## Status W1–W4

### W1 — Fondasi (selesai 2 Desember 2026)

- [x] Scaffold Vite + React + TypeScript + Vitest (T5a, commit `dbf5af3`)
- [x] Data layer CoinGecko — fetch + normalisasi + cache + backoff (T1,
      commit `e9d4910`, merge `873fed8`; review R1 `566bd28`, merge
      `8079079` — Pattimura GO W1)
- [x] Dokumentasi draft + README (T6-draft, commit `4245566`, merge
      `caef570` — Pattimura GO W1)
- [x] Interface freeze: `src/lib/coingecko/index.ts`,
      `src/lib/backtest/index.ts` (ditetapkan di `docs/architecture.md`,
      dipakai W2–W4 apa adanya)

### W2 — Screener + banding issuer (selesai 2 Desember 2026)

- [x] Screener saham tokenisasi: filter (pencarian teks, market cap
      minimum, volume 24j minimum, perubahan 24j min/maks) + tabel hasil
      (T2, commit `040e098`)
- [x] Banding issuer: tampilan perbandingan antar penerbit untuk token
      hasil screener — premium/diskon relatif terhadap **median harga
      antar-issuer** (ruling W2, lihat `docs/coingecko-notes.md`)
- [x] Watchlist lokal (localStorage) + alert harga
- [x] Test untuk logika filter + perbandingan (Vitest, hijau) —
      review R1 `7482dbb` (fix F-T2-1..F-T2-5, Pattimura GO)

### W3 — Backtester + sizing + shell (selesai 2 Desember 2026)

- [x] Backtester: fungsi murni `runBacktest` di
      `src/lib/backtest/index.ts` + UI parameter strategi + tampilan
      hasil (return, drawdown, jumlah trade, in-sample vs out-of-sample)
      + kurva ekuitas (T3-A, commit `4040775`; review R1 `cd9476a`,
      merge `ac023a9` — Pattimura GO)
- [x] Position sizing: kalkulator ukuran posisi fixed-fractional
      (modal, risiko per trade, stop-loss) + saran Kelly-lite dari hasil
      backtest (T4, commit `d5c0d36`, merge `70683e0` — Pattimura GO,
      0 kritis)
- [x] Shell: layout + navigasi 3 tab (Screener / Backtester /
      Sizing & Risiko) + identitas visual — motif batik parang SVG
      kelihatan di header (T5b, commit `685ed26`; review R1 `74f305b`,
      merge `a0df55f` — Pattimura GO R1, 0 kritis)
- [x] Atribusi "Data by Coingecko API" di tiap layar data

### W4 — Finalisasi submit (selesai 2 Desember 2026)

- [x] Docs final + README final (T6-final, branch `t6-final`)
- [x] Panduan demo (`docs/demo-guide.md`) + skrip video demo 60–90
      detik tanpa narasi suara (`docs/demo-script.md`)
- [x] Demo jalan end-to-end (screener → banding → backtest → sizing) —
      diverifikasi di dev server port 3211 (lihat laporan T6-final)
- [x] `npm test` hijau (111 passed / 0 failed), `tsc -b` bersih,
      `npm run build` lolos
- [x] Tanpa API key di repo (grep verifikasi nihil — lihat laporan
      T6-final)
- [ ] Checklist submit di bawah — item yang tersisa menunggu koordinator
      + IDR (bukan kerja T6-final)

## Checklist submit

Semua item wajib centang sebelum submit dikirim. Satu item belum centang =
submit DITAHAN.

- [ ] **Pattimura GO final** — verifier independen menyatakan GO untuk
      T1, T2, T3-A, T4, T5b (masing-masing 0 kritis); GO final untuk
      T6-final (docs) menunggu review Pattimura oleh koordinator
- [x] **Megawati QC** — QC visual lolos, termasuk unsur Nusantara yang
      kelihatan di visual produk (motif batik di header)
- [x] **Atribusi "Data by Coingecko API"** tampil di **tiap layar data**
      (footer shell + Screener + IssuerCompare + Watchlist + BacktestPanel
      + SizingPanel — grep terverifikasi)
- [x] **Tanpa API key di repo** — tidak ada key/token/kredensial di file
      mana pun, termasuk history commit (grep terverifikasi nihil)
- [x] **Demo jalan** — alur end-to-end bisa didemokan tanpa error
      (terverifikasi di dev server port 3211)
- [ ] **IDR cek isi dan bilang gas** — IDR sudah melihat hasil akhir dan
      menyetujui submit (menunggu koordinator + IDR)

## Risiko / tanda tanya (tertutup)

- ~~Kebijakan cache + detail rate limit CoinGecko masih DRAFT~~ →
  FINAL di `docs/coingecko-notes.md` (TTL per scope + backoff + 429).
- ~~Port 3206–3210 masih rencana~~ → FINAL di `docs/architecture.md`
  (alokasi lane + verifikasi T6-final di port 3211).
- ~~Jadwal W2–W4 adalah rencana~~ → semua gelombang selesai 2 Des 2026,
  dimajukan dari rencana awal; tanggal pasti per gelombang tercatat di
  atas.
- Sisa risiko operasional saat demo: rate limit free tier CoinGecko
  (~5–15 call/menit) — mitigasi ada di `docs/demo-guide.md` bagian
  "Jebakan".
- `npm run lint` (oxlint): **0 error, 7 warnings — DITERIMA (accepted),
  bukan blocker** (F-FINAL-4, review final Pattimura 2 Des 2026).
  Lokasi: `src/components/shell/tabs.tsx:37,41,45`
  (`react/only-export-components`), `src/app/screener/ScreenerPage.tsx:39`
  (`only-export-components`) dan `:116` (`set-state-in-effect`),
  `src/components/screener/FilterBar.tsx:8`
  (`only-export-components`),
  `src/components/shell/BacktestPanel.tsx:99`
  (`set-state-in-effect`). Alasan diterima: warisan track-track
  sebelumnya yang sudah GO (T6-final hanya menyentuh README + docs),
  0 error, non-blocking, mayoritas hint React Compiler / Fast Refresh —
  bukan cacat fungsional. Perbaikan diserahkan ke jalur fix lain bila
  perlu; juri menjalankan lint tidak akan menemukan error.
