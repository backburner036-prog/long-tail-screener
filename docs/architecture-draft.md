# Arsitektur — DRAFT (W1)

> **Status: DRAFT.** Dokumen rencana, bukan arsitektur yang sudah jadi.
> Interface dan port di bawah adalah **freeze rencana** — berubah hanya lewat
> keputusan koordinator (Soekarno) dan dicatat di sini.

## Gambaran besar

Alur data satu arah, tanpa jalan pintas:

```text
CoinGecko API (free tier, tanpa API key)
        │
        ▼
Data layer (fetch + cache + normalisasi)
        │
        ▼
Screener (saring token saham tokenisasi)
        │
        ├──────► Banding issuer (per token hasil screener)
        │
        ▼
Backtester (uji strategi pada data historis)
        │
        ▼
Position sizing (ukuran posisi dari hasil backtest + input risiko)
        │
        ▼
Shell (layout + navigasi + identitas visual)
```

Aturan alur:

- **Screener tidak memanggil CoinGecko langsung** — semua lewat data layer.
- **Backtester tidak memanggil screener** — ia menerima daftar token +
  parameter strategi sebagai input murni (fungsi deterministik, gampang dites).
- **Position sizing tidak membaca harga live** — ia menerima harga entry,
  stop-loss, modal, dan risiko per trade sebagai input.
- **Shell tidak berisi logika bisnis** — hanya layout, navigasi, dan visual.

## DAG + gelombang W1–W4

Gelombang = urutan kerja, bukan tanggal kaku. Tiap gelombang selesai hanya
bila deliverable-nya ada + test hijau.

| Gelombang | Isi | Bergantung pada |
|-----------|-----|----------------|
| **W1 — Fondasi** | Scaffold (sudah ada, T5a) + data layer CoinGecko + interface freeze + dokumen ini | — |
| **W2 — Screener + banding issuer** | Screener (filter + tabel) + tampilan banding issuer | W1 (data layer) |
| **W3 — Backtester + sizing + shell** | Backtester + position sizing + shell/visual | W2 (screener) |
| **W4 — Finalisasi submit** | QC + demo + checklist submit (lihat `docs/roadmap-draft.md`) | W3 |

Tidak ada gelombang yang boleh loncat: W3 tidak mulai sebelum interface W1
freeze dan W2 punya data screener yang bisa di-backtest.

## Interface freeze (rencana — jangan diubah sepihak)

Dua modul ini adalah kontrak antar-lapisan. Nama file dan bentuk export-nya
dibekukan di W1; perubahan butuh keputusan koordinator.

### 1. `src/lib/coingecko/index.ts` — data layer

Satu-satunya pintu ke CoinGecko. Tanggung jawabnya:

- fetch ke endpoint CoinGecko (lihat `docs/coingecko-notes-draft.md`),
- cache hasil (kebijakan cache masih DRAFT — finalisasi di T6-final
  setelah T1 selesai),
- normalisasi respons mentah menjadi tipe internal aplikasi,
- menangani rate limit free tier (jangan spam request; hormati batas).

Yang **dilarang** di modul ini: logika screener, logika backtest, dan API key
apa pun (free tier tanpa key).

### 2. `src/lib/backtest/index.ts` — backtester

Fungsi murni (pure): input data historis + parameter strategi → output hasil
backtest (return, drawdown, jumlah trade, dan metrik dasar lain). Tanggung
jawabnya:

- tidak melakukan fetch/network apa pun,
- tidak membaca state UI,
- deterministik: input sama → output sama (ini yang membuat test-nya
  bisa diandalkan).

## Port 3206–3210 (rencana)

Alokasi port dev untuk lane-lane produk ini (rencana — disepakati koordinator,
bukan hasil deteksi otomatis):

| Port | Peruntukan (rencana) |
|------|----------------------|
| 3206 | Dev server utama (Vite, `npm run dev`) — lane T1 (data layer CoinGecko) |
| 3207 | Lane T2 — screener + banding issuer |
| 3208 | Lane T3 — backtester |
| 3209 | Lane T4 — sizing + risk |
| 3210 | Lane T5b — integrasi shell |

Catatan: port default Vite adalah 5173 — port 3206 dipakai bila dev server
dijalankan dengan flag `--port 3206`. Setiap lane mengikat portnya sendiri
sesuai tabel di atas (bukan cadangan bergilir) — samakan dengan DAG di
`long-tail-brief.md`. Sebelum bind, cek `ss -ltn`; kalau port lane sudah
dipakai, koordinasikan dengan koordinator (Soekarno), jangan ambil port
lane lain.

## Aturan kepemilikan file

- **T6-draft (tugas ini):** hanya `README.md` + `docs/`. Jangan sentuh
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

## Arah identitas visual (arahan untuk lapisan shell/visual, W3)

> **Ini arahan, bukan pekerjaan T6-draft.** T6-draft tidak mengerjakan visual
> apa pun — bagian ini dititipkan untuk lane shell/visual (W3).

- **Unsur Nusantara WAJIB kelihatan di visual produk** — motif, warna, atau
  bentuk khas Nusantara harus tampak langsung pada tampilan (hero, latar,
  aksen, atau ilustrasi), **bukan** sekadar label teks bertuliskan
  "Nusantara".
- Visual harus terasa Indonesia tanpa mengorbankan keterbacaan data: tabel
  dan angka tetap bersih dan mudah dibaca; unsur Nusantara hadir sebagai
  identitas, bukan gangguan.
- Keputusan visual akhir (motif apa, di mana) ada di lane W3 + QC visual
  (Megawati) — dokumen ini hanya menetapkan arah wajibnya.
