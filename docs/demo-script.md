# Skrip Video Demo — Ekor Panjang (FINAL, 2 Desember 2026)

> **Total durasi: 78 detik** (target 60–90 detik — TERPENUHI).
> **TANPA narasi suara** — hanya teks overlay di layar + musik latar.
> Suara presenter TIDAK PERNAH dipakai (larangan berdiri).
> Teks overlay dalam **Bahasa Inggris** (juri internasional).

## Ringkasan durasi

| Scene | Isi | Durasi |
|-------|-----|--------|
| 1 | Judul + identitas batik | 6 dtk |
| 2 | Screener — saring token | 12 dtk |
| 3 | Banding issuer — premium/diskon vs median | 12 dtk |
| 4 | Backtester — pilih NVDAX, jalankan strategi, hasil + kurva ekuitas | 21 dtk |
| 5 | Sizing & Risiko — ukuran posisi + Kelly-lite | 14 dtk |
| 6 | Penutup — repo + atribusi | 13 dtk |
| **Total** | | **78 dtk** |

## Scene 1 — Judul (0:00–0:06, 6 dtk)

- **Yang tampil di layar:** Halaman utama app, tab Screener terbuka,
  header dengan motif batik parang terlihat jelas.
- **Teks overlay:**
  - Baris 1 (besar): `Ekor Panjang`
  - Baris 2 (kecil): `Tokenized Stocks, Explored`
- **Aksi:** Tidak ada klik — kamera layar diam di halaman utama.
- **Transisi:** Fade in dari hitam (0,5 dtk) → fade ke scene 2.

## Scene 2 — Screener (0:06–0:18, 12 dtk)

- **Yang tampil di layar:** Tab Screener. Kursor mengetik `NVDA` di kolom
  pencarian; tabel menyaring ke token NVIDIA (NVDAX). Lalu kursor
  mengaktifkan satu filter (mis. volume 24j minimum) dan tabel menyempit.
- **Teks overlay:**
  - `Screen tokenized stocks` (0:06–0:12)
  - `Filter by price, volume & market cap — live from CoinGecko` (0:12–0:18)
- **Aksi:** Ketik `NVDA` → tabel tersaring → klik tombol bintang di
  baris NVDAX untuk masuk watchlist (klik tambah ke watchlist pada
  satu baris — baris tabel sendiri tidak bisa diklik).
- **Transisi:** Cut langsung ke panel banding issuer (scene 3).

## Scene 3 — Banding issuer (0:18–0:30, 12 dtk)

- **Yang tampil di layar:** Panel banding issuer untuk saham yang sama:
  harga per issuer (xStocks, Ondo, bStocks, …), spread antar-issuer,
  dan kolom premium/diskon. Kursor mengarahkan ke baris issuer dengan
  premium/diskon terbesar.
- **Teks overlay:**
  - `Compare issuers side by side` (0:18–0:24)
  - `Premium / discount vs the median price across issuers` (0:24–0:30)
- **Catatan penting (untuk editor, BUKAN overlay):** JANGAN tulis overlay
  apa pun yang membandingkan harga token dengan harga saham bursa
  (ruling W2 — harga bursa tidak tersedia di CoinGecko free tier).
- **Transisi:** Slide ke kanan → tab Backtester (scene 4).

## Scene 4 — Backtester (0:30–0:51, 21 dtk)

- **Yang tampil di layar:** Tab Backtester. Pilih **NVDAX** di dropdown
  coin — coin awal BUKAN default NVDAX (coin pertama mengikuti urutan
  market-cap dari API, jadi harus dipilih manual, ~3 dtk). Strategi
  **Momentum Breakout** terpilih, parameter default (modal 10.000,
  lookback 20, fee 10 bps). Kursor klik jalankan → hasil muncul:
  total return, win rate, profit factor, max drawdown (in-sample vs
  out-of-sample) + kurva ekuitas. Lalu ganti strategi ke **EMA Cross**,
  hasil berubah.
- **Teks overlay:**
  - `Backtest 3 strategies on 365 days of real prices` (0:30–0:40)
  - `In-sample vs out-of-sample — no overfitting` (0:40–0:51)
- **Aksi:** Pilih NVDAX di dropdown coin → klik jalankan → tunggu
  hasil → ganti strategi → hasil baru.
- **Transisi:** Fade cepat → tab Sizing & Risiko (scene 5).

## Scene 5 — Sizing & Risiko (0:51–1:05, 14 dtk)

- **Yang tampil di layar:** Tab Sizing & Risiko. Input sudah terisi
  (ekuitas, risiko 1% per trade, harga entry, stop-loss). **Sebelum
  menyorot hasil, isi dulu: entry = harga NVDAX saat ini, stop = 90%
  entry** — entry default (100) bukan harga token, jadi quantity /
  notional tidak berhubungan dengan NVDAX bila tidak diubah. Hasil
  fixed-fractional tampil: risk amount, quantity, notional. Di bawahnya
  saran **Kelly-lite** dari hasil backtest scene 4 (persentase ekuitas
  per trade, win rate, payoff ratio).
- **Teks overlay:**
  - `Size every position by risk, not by feeling` (0:51–0:58)
  - `Kelly-lite suggestion, powered by your last backtest` (0:58–1:05)
- **Aksi:** Isi entry = harga NVDAX saat ini, stop = 90% entry →
  sorot hasil perhitungan dengan kursor (tidak ada klik lain).
- **Transisi:** Fade ke scene penutup.

## Scene 6 — Penutup (1:05–1:18, 13 dtk)

- **Yang tampil di layar:** Kembali ke halaman utama (tab Screener),
  header batik terlihat. Layar diam.
- **Teks overlay:**
  - `Ekor Panjang` (1:05–1:18)
  - `github.com/backburner036-prog/long-tail-screener` (1:08–1:18)
  - `Data by Coingecko API` (1:11–1:18, kecil, di bawah)
- **Aksi:** Tidak ada.
- **Transisi:** Fade out ke hitam (1 dtk terakhir).

## Catatan produksi

- **Musik:** Musik latar instrumental saja, volume rendah, tanpa lirik
  yang menutupi overlay. Tanpa suara manusia sama sekali.
- **Rekaman layar:** Rekam app yang sedang berjalan (`npm run dev`),
  resolusi minimal 1280×720, kursor terlihat jelas. Pastikan data sudah
  termuat SEBELUM mulai merekam (hindari loading / error rate limit di
  video — muat dulu Screener + jalankan satu backtest pemanasan).
- **Jebakan saat rekam:** rate limit CoinGecko free tier (~5–15
  call/menit) — jangan rekam berulang-ulang dalam waktu singkat; bila
  tabel kosong / error, tunggu 1–2 menit lalu rekam ulang. Jangan pakai
  token di luar daftar kurasi (NVDAX / TSLAX / AAPLX aman).
- **Ruling W2 (wajib):** Tidak ada satu frame pun yang mengklaim banding
  harga token terhadap harga saham bursa. Premium/diskon hanya relatif
  terhadap median antar-issuer.
- **Atribusi:** "Data by Coingecko API" tampil di scene penutup dan sudah
  ada di footer app sepanjang video.
