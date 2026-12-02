# Panduan Demo — Ekor Panjang (FINAL, 2 Desember 2026)

Panduan ini untuk **presenter** yang mendemokan app di depan juri / reviewer.
Demo jalan end-to-end: Screener → Banding issuer → Backtester → Sizing &
Risiko. Total waktu demo live yang disarankan: **5–8 menit**.

## 1. Menjalankan demo

```bash
cd long-tail-screener
npm install   # sekali saja, bila belum
npm run dev   # server dev Vite, default http://localhost:5173
```

- Buka browser ke URL yang dicetak Vite (default `http://localhost:5173`).
- Bila port 5173 sudah dipakai, jalankan `npm run dev -- --port 3211`
  (atau port lane 3206–3210 — lihat `docs/architecture.md`).
- **Tidak perlu API key.** App memakai CoinGecko free tier keyless.
- Tab yang terbuka pertama kali: **Screener** (default).
- Pastikan koneksi internet aktif — data diambil live dari
  `https://api.coingecko.com/api/v3`.

### Cek cepat sebelum demo (2 menit)

1. Halaman memuat: header dengan motif batik + 3 tab
   (Screener / Backtester / Sizing & Risiko) terlihat.
2. Tab Screener menampilkan tabel token (bukan layar kosong / error).
3. Footer menampilkan **"Data by Coingecko API"**.
4. Bila tabel kosong atau muncul error rate limit, lihat bagian
   "Jebakan" di bawah — jangan lanjutkan demo dalam keadaan error.

## 2. Alur demo per tab

### Langkah 1 — Screener (tab "Screener", ~2 menit)

**Yang ditunjukkan:**

- Tabel saham tokenisasi (harga, market cap, volume 24j, perubahan 24j).
- Filter: ketik `NVDA` di kolom pencarian → tabel menyaring ke token
  NVIDIA. Atau atur market cap minimum / volume 24j minimum.
- Contoh yang dipakai: **NVDAX (NVIDIA xStock)** — token headline yang
  pasti ada di daftar kurasi (19 ID terverifikasi live).
- Watchlist: klik tambah ke watchlist pada satu baris → panel watchlist
  menampilkan token itu (tersimpan lokal di browser, tanpa akun).
  Opsional: tambah alert harga (di atas / di bawah harga tertentu).

**Kalimat kunci presenter:**
"Screener ini menyaring saham tokenisasi Solana dari data CoinGecko —
bukan daftar statis. Filter-nya live: market cap, volume, perubahan
harga 24 jam."

### Langkah 2 — Banding issuer (~1,5 menit)

**Yang ditunjukkan:**

- Di tab Screener yang sama, panel **banding issuer**: untuk satu saham
  underlying (mis. NVDA), tampil harga per issuer (xStocks, Ondo,
  bStocks, dst.), spread antar-issuer, dan premium/diskon tiap issuer.
- Contoh: pilih saham yang punya ≥ 2 issuer supaya spread dan
  premium/diskon terlihat (bukan 0).

**Kalimat kunci presenter (WAJIB sesuai ruling W2):**
"Premium/diskon di sini relatif terhadap **median harga antar-issuer**
untuk saham yang sama — bukan terhadap harga saham di bursa, karena
harga bursa tidak tersedia di CoinGecko free tier."

**JANGAN PERNAH katakan** (larangan keras):
- "Token ini lebih murah X% dari saham NVDA di NASDAQ" — klaim ini
  SALAH, app tidak punya data harga bursa.
- "Diskon terhadap harga bursa" — tidak ada data bursa di app.

### Langkah 3 — Backtester (tab "Backtester", ~2 menit)

**Yang ditunjukkan:**

- Pilih coin: **NVDAX** (atau token lain dari daftar).
- Pilih strategi: **Momentum Breakout** (default).
- Parameter default sudah terisi: modal awal 10.000, lookback 20,
  fee 10 bps. Data harga: **365 hari terakhir** (diambil live dari
  CoinGecko `market_chart`).
- Klik jalankan → tampil hasil: total return, win rate, profit factor,
  max drawdown — **in-sample vs out-of-sample** — plus daftar trade dan
  kurva ekuitas.
- Coba ganti strategi ke **EMA Cross** atau **Mean Reversion** untuk
  menunjukkan perbandingan (satu klik, hasil langsung berubah).

**Kalimat kunci presenter:**
"Backtester menguji strategi pada 365 hari data harga nyata, lalu
memisahkan hasil in-sample dan out-of-sample — supaya kita tidak
tertipu strategi yang cuma bagus di data latih."

### Langkah 4 — Sizing & Risiko (tab "Sizing & Risiko", ~1,5 menit)

**Yang ditunjukkan:**

- Panel menghitung ukuran posisi dari: ekuitas, risiko % per trade,
  harga entry, harga stop (default stop = 90% dari entry).
- **Isi dulu sebelum menyorot hasil: entry = harga NVDAX saat ini,
  stop = 90% entry.** Entry default (100) bukan harga token — bila
  tidak diubah, quantity / notional yang tampil tidak berhubungan
  dengan NVDAX dari langkah 3.
- Hasil: risk amount, quantity, dan notional.
- **Saran Kelly-lite** muncul otomatis bila backtest sudah dijalankan di
  langkah 3 (tab ini memakai hasil backtest terakhir): persentase
  ekuitas per trade yang disarankan, win rate, dan payoff ratio dari
  trade-trade backtest.

**Kalimat kunci presenter:**
"Setelah strategi teruji, sizing menghitung berapa banyak yang boleh
dibeli — dari modal dan risiko per trade, bukan dari feeling. Saran
Kelly-nya diambil dari hasil backtest barusan, bukan angka karangan."

**Catatan:** bila langkah 3 dilewati (belum ada backtest), panel Kelly
tidak tampil — itu perilaku yang benar, bukan bug. Jalankan backtest
dulu bila mau menunjukkan Kelly.

## 3. Data / contoh yang dipakai

| Langkah | Contoh utama | Cadangan bila contoh utama bermasalah |
|---------|-------------|----------------------------------------|
| Screener | NVDAX (NVIDIA xStock) | TSLAX, AAPLX, MSFTX |
| Banding issuer | Saham dengan ≥ 2 issuer (cek spread ≠ 0) | Saham lain di tabel banding issuer |
| Backtester | NVDAX, Momentum Breakout, modal 10.000 | TSLAX, EMA Cross |
| Sizing | Hasil backtest langkah 3; entry = harga NVDAX saat ini, stop = 90% entry (langkah utama — lihat langkah 4) | Token lain (mis. TSLAX): entry = harga token itu saat ini, stop = 90% entry |

## 4. Jebakan yang harus dihindari

1. **Rate limit free tier CoinGecko (~5–15 call/menit).**
   Gejala: tabel kosong / error `RATE_LIMITED` / loading lama.
   Penanganan: **tunggu 1–2 menit lalu refresh** — jangan spam refresh
   (memperparah limit). Cache app (60 dtk untuk markets, 300 dtk untuk
   chart) membantu, tapi refresh berulang tetap menghabiskan kuota.
   Bila demo live di depan juri dan limit kena, tunjukkan tab Backtester
   / Sizing yang datanya sudah ter-cache, sambil menunggu kuota pulih.
2. **Jangan klaim banding ke bursa.** (Lihat langkah 2 — ruling W2.)
   Premium/diskon = relatif terhadap median antar-issuer. Titik.
3. **Jangan demo dengan token yang tidak ada di daftar.** Pakai contoh
   di tabel di atas (19 ID kurasi terverifikasi). Token di luar daftar
   kurasi bisa tidak ada di CoinGecko atau tidak punya data chart 365 hari.
4. **Backtest butuh data chart 365 hari.** Bila fetch chart gagal
   (network / rate limit), backtest tidak jalan — cek koneksi dan tunggu
   kuota, jangan mengubah parameter berkali-kali.
5. **Kelly tidak muncul bila belum backtest.** Bukan bug — jalankan
   backtest dulu (langkah 3 sebelum langkah 4).
6. **Watchlist tersimpan di localStorage browser presenter.** Bila demo
   di browser / laptop lain, watchlist kosong — itu normal, tambahkan
   ulang saat demo.
7. **Jangan buka banyak tab browser ke app yang sama bersamaan.**
   Tiap tab memakan kuota rate limit yang sama.
8. **Jangan menjanjikan return.** Backtest adalah pengujian historis,
   bukan janji profit. Sampaikan sebagai riset, bukan rekomendasi
   investasi.
