/**
 * Watchlist lokal (T2) — localStorage, tanpa akun.
 *
 * Penyimpanan di-inject lewat interface `StorageLike` supaya logika bisa
 * diuji tanpa DOM (Vitest jalan di environment node). Di browser, teruskan
 * `window.localStorage`.
 *
 * Alert lokal: threshold harga per token watchlist (di atas / di bawah).
 * Badge "tercapai" dihitung dari data cache terakhir (kuotasi yang sudah
 * diambil screener) — TANPA notifikasi browser.
 */
import type { IssuerQuote } from '../../lib/coingecko/index.ts';

export const WATCHLIST_STORAGE_KEY = 'ekor-panjang:watchlist:v1';

/** Subset API Storage yang dipakai store ini. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface PriceAlert {
  id: string;
  direction: 'above' | 'below';
  /** Harga threshold (USD). */
  price: number;
}

export interface WatchlistEntry {
  coinId: string;
  symbol: string;
  name: string;
  alerts: PriceAlert[];
}

/** Satu alert yang kondisinya terpenuhi oleh data cache terakhir. */
export interface TriggeredAlert {
  entry: WatchlistEntry;
  alert: PriceAlert;
  currentPrice: number;
}

function newAlertId(): string {
  return `al_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Cek alert mana yang tercapai dari kuotasi cache terakhir.
 * `above` tercapai bila harga >= threshold; `below` bila harga <= threshold.
 */
export function checkAlerts(
  entries: WatchlistEntry[],
  quotes: IssuerQuote[],
): TriggeredAlert[] {
  const byId = new Map(quotes.map((q) => [q.coinId, q]));
  const out: TriggeredAlert[] = [];
  for (const entry of entries) {
    const quote = byId.get(entry.coinId);
    if (!quote) continue;
    for (const alert of entry.alerts) {
      const hit =
        alert.direction === 'above'
          ? quote.currentPrice >= alert.price
          : quote.currentPrice <= alert.price;
      if (hit) {
        out.push({ entry, alert, currentPrice: quote.currentPrice });
      }
    }
  }
  return out;
}

/** Store watchlist di atas satu kunci localStorage. */
export class WatchlistStore {
  private readonly storage: StorageLike;

  constructor(storage: StorageLike) {
    this.storage = storage;
  }

  load(): WatchlistEntry[] {
    const raw = this.storage.getItem(WATCHLIST_STORAGE_KEY);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const entries: WatchlistEntry[] = [];
      for (const e of parsed) {
        if (
          typeof e !== 'object' ||
          e === null ||
          typeof (e as WatchlistEntry).coinId !== 'string' ||
          typeof (e as WatchlistEntry).symbol !== 'string' ||
          // entri tanpa nama string dibuang utuh (F-T2-3)
          typeof (e as WatchlistEntry).name !== 'string' ||
          !Array.isArray((e as WatchlistEntry).alerts)
        ) {
          continue;
        }
        // Validasi bentuk tiap alert: alert rusak (direction bukan
        // above/below, price bukan number finite, id bukan string) dibuang,
        // entrinya tetap dimuat (F-T2-3). Tanpa ini, alert hasil edit
        // localStorage tangan bisa lolos dan memicu badge keliru.
        const entry = e as WatchlistEntry;
        entries.push({
          coinId: entry.coinId,
          symbol: entry.symbol,
          name: entry.name,
          alerts: entry.alerts.filter(
            (a): a is PriceAlert =>
              typeof a === 'object' &&
              a !== null &&
              typeof a.id === 'string' &&
              (a.direction === 'above' || a.direction === 'below') &&
              typeof a.price === 'number' &&
              Number.isFinite(a.price),
          ),
        });
      }
      return entries;
    } catch {
      return [];
    }
  }

  save(entries: WatchlistEntry[]): void {
    this.storage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(entries));
  }

  /** Tambah token; bila sudah ada, kembalikan daftar apa adanya. */
  add(entries: WatchlistEntry[], quote: IssuerQuote): WatchlistEntry[] {
    if (entries.some((e) => e.coinId === quote.coinId)) return entries;
    const next = [
      ...entries,
      { coinId: quote.coinId, symbol: quote.symbol, name: quote.name, alerts: [] },
    ];
    this.save(next);
    return next;
  }

  remove(entries: WatchlistEntry[], coinId: string): WatchlistEntry[] {
    const next = entries.filter((e) => e.coinId !== coinId);
    this.save(next);
    return next;
  }

  has(entries: WatchlistEntry[], coinId: string): boolean {
    return entries.some((e) => e.coinId === coinId);
  }

  addAlert(
    entries: WatchlistEntry[],
    coinId: string,
    direction: 'above' | 'below',
    price: number,
  ): WatchlistEntry[] {
    const next = entries.map((e) =>
      e.coinId === coinId
        ? { ...e, alerts: [...e.alerts, { id: newAlertId(), direction, price }] }
        : e,
    );
    this.save(next);
    return next;
  }

  removeAlert(entries: WatchlistEntry[], coinId: string, alertId: string): WatchlistEntry[] {
    const next = entries.map((e) =>
      e.coinId === coinId
        ? { ...e, alerts: e.alerts.filter((a) => a.id !== alertId) }
        : e,
    );
    this.save(next);
    return next;
  }
}
