/**
 * Definisi tab shell "Ekor Panjang" (T5b, R1).
 *
 * Tab WAJIB didefinisikan di array konfigurasi ini (id, label, komponen) —
 * penambahan tab baru tinggal satu baris di `TABS`: App merender konten
 * tab dari `tab.komponen`, bukan dari if/else atau ternary di App.tsx
 * (perbaikan F-T5B-1 dari review Pattimura).
 *
 * `komponen` menerima `TabProps`: App meneruskan hasil backtest terakhir
 * dan setter-nya ke SEMUA tab; tiap panel hanya memakai yang dibutuhkannya
 * (ScreenerPage mengabaikan keduanya, BacktestPanel memakai
 * `onBacktestResult`, SizingPanel memakai `backtestResult`).
 */
import type { ComponentType } from 'react';
import { ScreenerPage } from '../../app/screener/index.ts';
import { SizingPanel } from '../../components/sizing/SizingPanel.tsx';
import type { BacktestResult } from '../../lib/backtest/index.ts';
import { BacktestPanel } from './BacktestPanel.tsx';

export type TabId = 'screener' | 'backtester' | 'sizing';

/** Props yang App teruskan ke komponen konten tiap tab. */
export interface TabProps {
  /** Hasil backtest terakhir (null bila belum pernah jalan) — untuk tab Sizing. */
  backtestResult: BacktestResult | null;
  /** Dipanggil BacktestPanel setiap kali backtest berhasil jalan. */
  onBacktestResult: (result: BacktestResult) => void;
}

export interface TabDefinition {
  id: TabId;
  label: string;
  /** Komponen konten tab — dirender App dari konfigurasi ini. */
  komponen: ComponentType<TabProps>;
}

function ScreenerTab(): React.JSX.Element {
  return <ScreenerPage />;
}

function BacktesterTab({ onBacktestResult }: TabProps): React.JSX.Element {
  return <BacktestPanel onResult={onBacktestResult} />;
}

function SizingTab({ backtestResult }: TabProps): React.JSX.Element {
  return <SizingPanel backtestResult={backtestResult} />;
}

export const TABS: readonly TabDefinition[] = [
  { id: 'screener', label: 'Screener', komponen: ScreenerTab },
  { id: 'backtester', label: 'Backtester', komponen: BacktesterTab },
  { id: 'sizing', label: 'Sizing & Risiko', komponen: SizingTab },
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
