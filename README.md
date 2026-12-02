# Ekor Panjang

> **Status: DRAFT — Minggu 1 (W1).** Repo ini baru berisi scaffold (Vite + React +
> TypeScript + Vitest). Keempat fitur inti di bawah masih **in progress (W1)** —
> belum ada yang selesai. Dokumen ini jujur soal status itu dan tidak mengklaim
> fitur yang belum jadi.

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

## Fitur inti (4)

| # | Fitur | Status |
|---|-------|--------|
| 1 | **Screener saham tokenisasi** — saring token saham berdasarkan harga, volume, kapitalisasi pasar, dan perubahan harga dari data CoinGecko | in progress (W1) |
| 2 | **Banding issuer** — bandingkan penerbit (issuer) saham tokenisasi: token yang diterbitkan, cadangan/keterbukaan data, dan jejak pasarnya | in progress (W1) |
| 3 | **Backtester** — uji strategi sederhana pada data historis (mis. beli saat sinyal X, jual saat Y) dan lihat hasilnya sebelum memakai uang sungguhan | in progress (W1) |
| 4 | **Position sizing** — hitung ukuran posisi dari modal, risiko per trade, dan jarak stop-loss, supaya satu trade tidak menghabiskan akun | in progress (W1) |

> Catatan jujur: pada W1, keempat fitur di atas masih berupa rencana +
> interface (lihat `docs/architecture-draft.md`). Yang sudah jalan hari ini
> hanyalah scaffold aplikasi dan 1 smoke test.

## Stack

- **Vite** 8 + **React** 19 + **TypeScript** ~7
- **Vitest** 5 untuk test (`npm test`)
- **Oxlint** untuk lint (`npm run lint`)
- Data pasar: **CoinGecko API** (free tier, tanpa API key di repo)

## Cara jalan

```bash
npm install   # pasang dependensi
npm run dev   # server dev (Vite)
npm test      # jalankan test (Vitest)
npm run build # build produksi (tsc + vite build)
npm run lint  # lint dengan oxlint
```

Tidak ada API key yang dibutuhkan untuk menjalankan app — data diambil dari
CoinGecko API free tier. **Jangan pernah menaruh API key apa pun di repo ini.**

## Atribusi data

**Data by Coingecko API.** Atribusi yang sama wajib tampil di setiap layar
yang menampilkan data pasar (bukan cuma di README ini).

## Konteks hackathon

- **Acara:** Superteam Long Tail Hackathon — **Track 4**
- **Deadline submit:** sebelum **16 Desember 2026, 06:59 WIB**
- **Pengumuman hasil:** **22 Desember 2026**
- **Rencana kerja:** W1–W4 — lihat `docs/roadmap-draft.md`
- **Arsitektur rencana:** `docs/architecture-draft.md`
- **Catatan CoinGecko (draft):** `docs/coingecko-notes-draft.md`

## Dokumen

- `docs/architecture-draft.md` — arsitektur rencana, DAG + gelombang W1–W4,
  interface freeze, port 3206–3210, aturan kepemilikan file, arah identitas
  visual (unsur Nusantara).
- `docs/roadmap-draft.md` — rencana W1–W4 + checklist submit.
- `docs/coingecko-notes-draft.md` — endpoint CoinGecko rencana, rate limit
  free tier, kebijakan cache (DRAFT — menunggu T1).
