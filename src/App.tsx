/**
 * App "Ekor Panjang" (T5b) — shell utuh: Screener (T2) + Backtester (T3).
 *
 * Tab dirender dari konfigurasi `TABS` (tabs.ts), bukan if/else berantai.
 * Tab "Sizing & Risiko" BELUM ada di pengiriman ini — itu R1, setelah T4
 * merge ke main (lihat brief § R1). State hasil backtest terakhir sudah
 * disiapkan dari sekarang: `BacktestPanel` meneruskannya via prop
 * `onResult`, dan R1 tinggal membaca state itu di tab Sizing.
 */
import { useState } from 'react';
import { ScreenerPage } from './app/screener/index.ts';
import { AppShell } from './components/shell/AppShell.tsx';
import { BacktestPanel } from './components/shell/BacktestPanel.tsx';
import { DEFAULT_TAB_ID, getTabById, type TabId } from './components/shell/tabs.ts';
import type { BacktestResult } from './lib/backtest/index.ts';

function App() {
  const [activeTab, setActiveTab] = useState<TabId>(DEFAULT_TAB_ID);
  // R1: hasil backtest terakhir, untuk tab "Sizing & Risiko" (SizingPanel
  // butuh `backtestResult`). Nilai dibaca di R1; saat ini hanya disimpan.
  const [, setLastBacktestResult] = useState<BacktestResult | null>(null);

  function handleTabChange(id: TabId) {
    setActiveTab(getTabById(id)?.id ?? DEFAULT_TAB_ID);
  }

  return (
    <AppShell activeTab={activeTab} onTabChange={handleTabChange}>
      {activeTab === 'screener' ? (
        <ScreenerPage />
      ) : (
        <BacktestPanel onResult={setLastBacktestResult} />
      )}
    </AppShell>
  );
}

export default App;
