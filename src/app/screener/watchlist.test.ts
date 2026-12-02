import { describe, expect, it } from 'vitest';
import {
  checkAlerts,
  WATCHLIST_STORAGE_KEY,
  WatchlistStore,
  type StorageLike,
} from './watchlist.ts';
import { sampleQuotes } from './fixtures.ts';

/** Storage in-memory pengganti localStorage (Vitest jalan di node). */
function memoryStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      data.set(k, v);
    },
  };
}

describe('WatchlistStore', () => {
  it('tambah / hapus / persist (baca ulang dari storage yang sama)', () => {
    const storage = memoryStorage();
    const store = new WatchlistStore(storage);
    expect(store.load()).toEqual([]);

    const [nvda] = sampleQuotes();
    let entries = store.add(store.load(), nvda);
    expect(entries).toHaveLength(1);
    expect(entries[0].coinId).toBe('nvidia-xstock');
    expect(store.has(entries, 'nvidia-xstock')).toBe(true);

    // tambah yang sama dua kali: tidak dobel
    entries = store.add(entries, nvda);
    expect(entries).toHaveLength(1);

    // persist: store baru di atas storage yang sama membaca entri lama
    const store2 = new WatchlistStore(storage);
    const reloaded = store2.load();
    expect(reloaded).toHaveLength(1);
    expect(reloaded[0].symbol).toBe('NVDAX');
    expect(JSON.parse(storage.data.get(WATCHLIST_STORAGE_KEY)!)).toHaveLength(1);

    // hapus
    entries = store2.remove(reloaded, 'nvidia-xstock');
    expect(entries).toEqual([]);
    expect(store2.load()).toEqual([]);
  });

  it('tambah/hapus alert harga per token', () => {
    const storage = memoryStorage();
    const store = new WatchlistStore(storage);
    const [nvda] = sampleQuotes();
    let entries = store.add([], nvda);
    entries = store.addAlert(entries, 'nvidia-xstock', 'above', 200);
    entries = store.addAlert(entries, 'nvidia-xstock', 'below', 150);
    expect(entries[0].alerts).toHaveLength(2);
    expect(entries[0].alerts[0].direction).toBe('above');
    expect(entries[0].alerts[0].price).toBe(200);

    const alertId = entries[0].alerts[0].id;
    entries = store.removeAlert(entries, 'nvidia-xstock', alertId);
    expect(entries[0].alerts).toHaveLength(1);
    expect(entries[0].alerts[0].direction).toBe('below');

    // persist alert ikut tersimpan
    expect(store.load()[0].alerts).toHaveLength(1);
  });

  it('load tahan terhadap JSON rusak / bentuk salah', () => {
    const storage = memoryStorage();
    storage.setItem(WATCHLIST_STORAGE_KEY, '{bukan json');
    expect(new WatchlistStore(storage).load()).toEqual([]);
    storage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify({ bukan: 'array' }));
    expect(new WatchlistStore(storage).load()).toEqual([]);
  });

  it('load: alert rusak dibuang, entri tetap dimuat (F-T2-3)', () => {
    const storage = memoryStorage();
    const store = new WatchlistStore(storage);
    storage.setItem(
      WATCHLIST_STORAGE_KEY,
      JSON.stringify([
        {
          coinId: 'nvidia-xstock',
          symbol: 'NVDAX',
          name: 'NVIDIA xStock',
          alerts: [
            { id: 'ok', direction: 'above', price: 200 },
            // direction tidak dikenal
            { id: 'x1', direction: 'aneh', price: 200 },
            // price string, bukan number
            { id: 'x2', direction: 'below', price: '200' },
            // price NaN (lolos JSON sebagai null) / bukan finite
            { id: 'x3', direction: 'above', price: null },
            // tanpa id
            { direction: 'above', price: 200 },
          ],
        },
        // name bukan string: seluruh entri dibuang
        {
          coinId: 'apple-xstock',
          symbol: 'AAPLX',
          name: 123,
          alerts: [],
        },
      ]),
    );
    const loaded = store.load();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].coinId).toBe('nvidia-xstock');
    expect(loaded[0].alerts).toEqual([
      { id: 'ok', direction: 'above', price: 200 },
    ]);
  });
});

describe('checkAlerts', () => {
  it('above tercapai bila harga >= threshold; below bila harga <= threshold', () => {
    const storage = memoryStorage();
    const store = new WatchlistStore(storage);
    const quotes = sampleQuotes(); // NVDA xStocks = 180
    let entries = store.add([], quotes[0]);
    entries = store.addAlert(entries, 'nvidia-xstock', 'above', 180); // tepat kena
    entries = store.addAlert(entries, 'nvidia-xstock', 'above', 200); // belum
    entries = store.addAlert(entries, 'nvidia-xstock', 'below', 180); // tepat kena
    entries = store.addAlert(entries, 'nvidia-xstock', 'below', 100); // belum

    const hit = checkAlerts(entries, quotes);
    expect(hit).toHaveLength(2);
    expect(hit.map((h) => `${h.alert.direction}@${h.alert.price}`).sort()).toEqual([
      'above@180',
      'below@180',
    ]);
    expect(hit[0].currentPrice).toBe(180);
  });

  it('token tanpa kuotasi di cache tidak memicu alert', () => {
    const storage = memoryStorage();
    const store = new WatchlistStore(storage);
    let entries = store.add([], sampleQuotes()[0]);
    entries = store.addAlert(entries, 'nvidia-xstock', 'above', 1);
    expect(checkAlerts(entries, [])).toEqual([]);
  });
});
