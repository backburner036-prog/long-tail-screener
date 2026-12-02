# Catatan CoinGecko — DRAFT (W1)

> **Status: DRAFT — menunggu T1.** Bagian bertanda "DRAFT — menunggu T1"
> belum pasti dan **finalisasi di T6-final setelah T1 selesai**. Jangan
> jadikan bagian itu sebagai spesifikasi final.

## Endpoint yang dipakai (rencana)

Semua akses CoinGecko lewat satu modul: `src/lib/coingecko/index.ts`
(satu-satunya pintu ke CoinGecko — lihat `docs/architecture-draft.md`).
Tanpa API key — free tier.

| Endpoint (rencana) | Kegunaan |
|--------------------|----------|
| **markets** (`/coins/markets`) | Daftar token saham tokenisasi + harga, volume, market cap, perubahan harga — bahan utama screener |
| **market_chart** (`/coins/{id}/market_chart`) | Data harga historis per token — bahan backtester |
| **search** (`/search`) | Cari token / id CoinGecko dari nama atau simbol |
| **detail** (`/coins/{id}`) | Detail satu token (deskripsi, link, info penerbit) — bahan banding issuer |

> DRAFT — menunggu T1: daftar endpoint di atas adalah rencana. Endpoint
> final, parameter query (mis. `vs_currency`, `days`, `interval`), dan
> bentuk respons yang dipakai dipastikan setelah T1 menguji langsung ke
> CoinGecko API.

## Rate limit free tier

> DRAFT — menunggu T1: angka pasti rate limit free tier CoinGecko
> (request per menit) dan perilaku saat limit terlampaui (mis. HTTP 429)
> belum diverifikasi langsung di T1. Yang sudah menjadi kebijakan:
>
> - hormati batas — jangan spam request;
> - satu request gagal karena rate limit bukan alasan untuk retry membabi
>   buta — tunggu lalu coba lagi secukupnya;
> - angka final + strategi retry ditulis di sini pada T6-final.

## Kebijakan cache (draft)

> DRAFT — menunggu T1: kebijakan cache belum final. Arah yang direncanakan:
>
> - hasil `markets` di-cache singkat (menitan) supaya screener tidak
>   memanggil API di setiap render;
> - `market_chart` di-cache lebih lama (data historis jarang berubah);
> - `search` dan `detail` di-cache per id;
> - durasi pasti (TTL) + tempat penyimpanan cache (memory / localStorage)
>   diputuskan setelah T1 mengukur pola pemakaian nyata — finalisasi di
>   T6-final.

## Aturan yang sudah pasti (tidak menunggu T1)

- **Tanpa API key di repo** — free tier, key tidak dibutuhkan dan tidak
  boleh ada di repo dalam bentuk apa pun.
- **Atribusi "Data by Coingecko API"** wajib tampil di tiap layar yang
  menampilkan data pasar.
- Semua fetch CoinGecko hanya dari `src/lib/coingecko/index.ts` — modul
  lain dilarang fetch langsung.
