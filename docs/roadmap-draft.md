# Roadmap — DRAFT (W1)

> **Status: DRAFT.** Rencana kerja W1–W4 untuk Ekor Panjang, Superteam Long
> Tail Hackathon Track 4. Deadline submit: **16 Desember 2026, 06:59 WIB**.
> Hasil diumumkan **22 Desember 2026**.

## Rencana W1–W4

### W1 — Fondasi (berjalan sekarang)

- [x] Scaffold Vite + React + TypeScript + Vitest (T5a, commit `dbf5af3`)
- [ ] Data layer CoinGecko — fetch + normalisasi (T1)
- [x] Dokumentasi draft + README (T6-draft, tugas ini)
- [ ] Interface freeze: `src/lib/coingecko/index.ts`,
      `src/lib/backtest/index.ts` (ditetapkan di
      `docs/architecture-draft.md`, implementasi menyusul)

### W2 — Screener + banding issuer

- [ ] Screener saham tokenisasi: filter (harga, volume, market cap,
      perubahan harga) + tabel hasil
- [ ] Banding issuer: tampilan perbandingan antar penerbit untuk token
      hasil screener
- [ ] Test untuk logika filter + perbandingan (Vitest, hijau)

### W3 — Backtester + sizing + shell

- [ ] Backtester: fungsi murni di `src/lib/backtest/index.ts` + UI
      parameter strategi + tampilan hasil (return, drawdown, jumlah trade)
- [ ] Position sizing: kalkulator ukuran posisi (modal, risiko per trade,
      stop-loss)
- [ ] Shell: layout + navigasi + identitas visual — unsur Nusantara WAJIB
      kelihatan di visual produk (bukan label teks)

### W4 — Finalisasi submit

- [ ] Demo jalan end-to-end (screener → banding → backtest → sizing)
- [ ] Perbaiki temuan QC
- [ ] Checklist submit di bawah — semua centang sebelum submit

## Checklist submit

Semua item wajib centang sebelum submit dikirim. Satu item belum centang =
submit DITAHAN.

- [ ] **Pattimura GO final** — verifier independen menyatakan GO (bukan
      builder sendiri)
- [ ] **Megawati QC** — QC visual lolos, termasuk unsur Nusantara yang
      kelihatan di visual produk
- [ ] **Atribusi "Data by Coingecko API"** tampil di **tiap layar data**
      (bukan cuma README)
- [ ] **Tanpa API key di repo** — tidak ada key/token/kredensial di file
      mana pun, termasuk history commit
- [ ] **Demo jalan** — alur end-to-end bisa didemokan tanpa error
- [ ] **IDR cek isi dan bilang gas** — IDR sudah melihat hasil akhir dan
      menyetujui submit

## Risiko / tanda tanya (terbuka)

- Kebijakan cache + detail rate limit CoinGecko masih DRAFT — finalisasi di
  T6-final setelah T1 selesai (lihat `docs/coingecko-notes-draft.md`).
- Port 3206–3210 masih rencana — konfirmasi pemakaian nyata saat dev server
  lane berjalan.
- Jadwal W2–W4 adalah rencana; tanggal pasti per gelombang diputuskan
  koordinator (Soekarno) seiring progres W1.
