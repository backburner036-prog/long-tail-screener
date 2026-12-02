/**
 * Definisi tab shell "Ekor Panjang" (T5b).
 *
 * Tab WAJIB didefinisikan di array konfigurasi ini (id, label) — penambahan
 * tab baru (mis. "Sizing & Risiko" di R1, setelah T4 merge) tinggal satu
 * baris di `TABS`, bukan if/else berantai di App.tsx.
 */
export type TabId = 'screener' | 'backtester';

export interface TabDefinition {
  id: TabId;
  label: string;
}

export const TABS: readonly TabDefinition[] = [
  { id: 'screener', label: 'Screener' },
  { id: 'backtester', label: 'Backtester' },
] as const;

/** Tab yang dibuka saat app pertama dimuat. */
export const DEFAULT_TAB_ID: TabId = 'screener';

/**
 * Cari definisi tab berdasarkan id.
 * Id tak dikenal (atau kosong) → `undefined`; pemanggil wajib fallback ke
 * `DEFAULT_TAB_ID` — jangan crash, jangan render tab kosong.
 */
export function getTabById(id: string | undefined | null): TabDefinition | undefined {
  if (!id) return undefined;
  return TABS.find((tab) => tab.id === id);
}
