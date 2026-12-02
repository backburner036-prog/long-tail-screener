/**
 * App "Ekor Panjang" (T5b, R1) — shell utuh: Screener (T2) + Backtester
 * (T3) + Sizing & Risiko (T4).
 *
 * Konten tab dirender dari konfigurasi `TABS` (tabs.tsx): App hanya
 * mencari definisi tab aktif lalu merender `tab.komponen` — tambah tab
 * baru tinggal satu baris di `TABS` (perbaikan F-T5B-1 dari review
 * Pattimura; tidak ada lagi ternary hard-coded di sini).
 * Hasil backtest terakhir disimpan di state App dan diteruskan ke semua
 * tab via `TabProps`, sehingga tab Sizing selalu memakai hasil terbaru.
 */
import { useState } from 'react';
import { AppShell } from './components/shell/AppShell.tsx';
import {
  DEFAULT_TAB_ID,
  TABS,
  getTabById,
  type TabId,
} from './components/shell/tabs.tsx';
import type { BacktestResult } from './lib/backtest/index.ts';

function App() {
  const [activeTab, setActiveTab] = useState<TabId>(DEFAULT_TAB_ID);
  const [lastBacktestResult, setLastBacktestResult] =
    useState<BacktestResult | null>(null);

  function handleTabChange(id: TabId) {
    setActiveTab(getTabById(id)?.id ?? DEFAULT_TAB_ID);
  }

  const tab = getTabById(activeTab) ?? TABS[0];
  const ActiveTab = tab.komponen;

  return (
    <AppShell activeTab={activeTab} onTabChange={handleTabChange}>
      <ActiveTab
        backtestResult={lastBacktestResult}
        onBacktestResult={setLastBacktestResult}
      />
    </AppShell>
  );
}

export default App;
