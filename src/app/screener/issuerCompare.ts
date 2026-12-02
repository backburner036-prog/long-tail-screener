/**
 * Banding issuer (T2).
 *
 * Kelompokkan kuotasi per underlying ticker; yang `underlyingTicker`-nya
 * null dikelompokkan per `symbol`. Premium/diskon relatif dihitung
 * terhadap MEDIAN harga antar-issuer dalam satu kelompok:
 *
 *   premium/diskon = (harga - medianHargaAntarIssuer) / medianHargaAntarIssuer
 *
 * Harga saham underlying di bursa TIDAK tersedia dari CoinGecko free tier,
 * jadi perbandingan ini HANYA antar-issuer — jangan pernah diklaim sebagai
 * perbandingan terhadap harga saham bursa.
 */
import type { IssuerQuote } from '../../lib/coingecko/index.ts';

/** Median dari daftar angka (rata-rata dua nilai tengah bila genap). */
export function median(values: number[]): number {
  if (values.length === 0) {
    throw new Error('median: daftar kosong');
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Kunci kelompok: underlying ticker, fallback ke symbol (uppercase).
 *
 * Namespace dibedakan (F-T2-4): kunci underlying polos (`NVDA`), kunci
 * fallback berprefix `SYM:` (`SYM:NVDA`). Tanpa prefix, token dengan
 * `underlyingTicker: null` dan `symbol: 'NVDA'` akan masuk ke kelompok
 * yang sama dengan token-token NVDA yang underlying-nya `NVDA`,
 * padahal itu aset berbeda. UI menampilkan kunci tanpa prefix — lihat
 * field `displayKey` di `IssuerComparisonGroup`.
 */
export function groupKey(q: IssuerQuote): string {
  return q.underlyingTicker !== null
    ? q.underlyingTicker.toUpperCase()
    : `SYM:${q.symbol.toUpperCase()}`;
}

/** Satu baris issuer dalam satu kelompok underlying. */
export interface IssuerComparisonRow {
  quote: IssuerQuote;
  /** Premium (+)/diskon (-) relatif terhadap median, dalam persen. */
  premiumDiscountPct: number;
  /** True bila ini harga termurah di kelompoknya. */
  isCheapest: boolean;
  /** True bila ini harga termahal di kelompoknya. */
  isMostExpensive: boolean;
}

/** Satu kelompok underlying dengan semua issuer-nya berdampingan. */
export interface IssuerComparisonGroup {
  /**
   * Kunci internal grup: underlying ticker polos, atau `SYM:<symbol>`
   * untuk kelompok fallback (F-T2-4). Dipakai sebagai React key dan
   * pencocokan — JANGAN ditampilkan langsung ke pengguna.
   */
  key: string;
  /** Kunci untuk tampilan: underlying ticker, atau symbol (tanpa prefix `SYM:`). */
  displayKey: string;
  underlyingTicker: string | null;
  /** Baris issuer, diurutkan harga naik. */
  rows: IssuerComparisonRow[];
  medianPrice: number;
  minPrice: number;
  maxPrice: number;
  /** Selisih harga maks - min (USD). */
  spread: number;
  /** Selisih harga relatif terhadap median (%). 0 bila cuma 1 issuer. */
  spreadPct: number;
}

/**
 * Kelompokkan kuotasi per underlying. Kelompok diurutkan menurut harga
 * median tertinggi dulu; kelompok 1 issuer tetap ditampilkan (spread 0,
 * premium/diskon 0 — tidak ada pembanding, bukan berarti "murah").
 */
export function groupByUnderlying(quotes: IssuerQuote[]): IssuerComparisonGroup[] {
  const byKey = new Map<string, IssuerQuote[]>();
  for (const q of quotes) {
    const key = groupKey(q);
    const list = byKey.get(key);
    if (list) {
      list.push(q);
    } else {
      byKey.set(key, [q]);
    }
  }

  const groups: IssuerComparisonGroup[] = [];
  for (const [key, list] of byKey) {
    const prices = list.map((q) => q.currentPrice);
    const medianPrice = median(prices);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const spread = maxPrice - minPrice;
    const sorted = [...list].sort((a, b) => a.currentPrice - b.currentPrice);
    const rows: IssuerComparisonRow[] = sorted.map((q) => ({
      quote: q,
      premiumDiscountPct:
        medianPrice === 0 ? 0 : ((q.currentPrice - medianPrice) / medianPrice) * 100,
      isCheapest: q.currentPrice === minPrice,
      isMostExpensive: q.currentPrice === maxPrice,
    }));
    // underlyingTicker dari item pertama yang non-null (F-T2-4): dengan
    // namespace SYM: satu grup tidak pernah mencampur underlying dan
    // fallback, tapi ini tetap lebih aman daripada list[0] mentah.
    const underlyingTicker =
      list.find((q) => q.underlyingTicker !== null)?.underlyingTicker ?? null;
    groups.push({
      key,
      displayKey: underlyingTicker ?? list[0].symbol.toUpperCase(),
      underlyingTicker,
      rows,
      medianPrice,
      minPrice,
      maxPrice,
      spread,
      spreadPct: medianPrice === 0 ? 0 : (spread / medianPrice) * 100,
    });
  }

  groups.sort((a, b) => b.medianPrice - a.medianPrice);
  return groups;
}
