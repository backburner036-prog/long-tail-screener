/**
 * AppShell (T5b) — layout app "Ekor Panjang": header + navigasi tab +
 * footer. Unsur Nusantara VISUAL: BatikBand (parang + mega mendung) di
 * header dan footer, plus palet indigo / sogan / terakota / emas.
 * Footer WAJIB memuat "Data by Coingecko API".
 */
import type { ReactNode } from 'react';
import { BatikBand } from '../screener/BatikBand.tsx';
import { TABS, type TabId } from './tabs.tsx';

const INDIGO = '#1f3a5f';
const TERAKOTA = '#c1552b';
const EMAS = '#d9a441';

export interface AppShellProps {
  activeTab: TabId;
  onTabChange: (id: TabId) => void;
  children: ReactNode;
}

export function AppShell({ activeTab, onTabChange, children }: AppShellProps) {
  return (
    <div
      style={{
        fontFamily: "system-ui, 'Segoe UI', Roboto, sans-serif",
        color: '#1f2937',
        background: '#fffdf7',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <header>
        {/* Q-FINAL-4: pita header ditebalkan 16 → 30px + motif kawung */}
        <BatikBand height={30} />
        <div style={{ padding: '20px 24px 8px' }}>
          <h1 style={{ margin: 0, color: INDIGO, fontSize: 32, lineHeight: 1.2 }}>
            Ekor Panjang
          </h1>
          <p style={{ margin: '4px 0 0', color: '#6b6375' }}>
            Screener saham tokenisasi + backtester — ekor panjang, peluang panjang.
          </p>
          {/* Q-FINAL-4: aksen motif kecil di sekitar judul utama */}
          {/* Q-R1-1 (putusan koordinator): pusatkan strip — rata kiri terbaca seperti fragmen terpotong */}
          <div style={{ width: 160, margin: '10px auto 0' }}>
            <BatikBand height={10} />
          </div>
        </div>
        <nav
          role="tablist"
          aria-label="Bagian utama"
          style={{
            display: 'flex',
            gap: 8,
            padding: '12px 24px 0',
            borderBottom: `3px solid ${EMAS}`,
          }}
        >
          {TABS.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(tab.id)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px 8px 0 0',
                  border: '1px solid #c9bda6',
                  borderBottom: active ? `2px solid ${TERAKOTA}` : '1px solid #c9bda6',
                  background: active ? '#ffffff' : '#e8dfca',
                  color: INDIGO,
                  fontWeight: active ? 700 : 400,
                  cursor: 'pointer',
                  fontSize: 14,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main style={{ flex: 1, padding: '20px 24px' }}>{children}</main>

      <footer style={{ marginTop: 24 }}>
        <BatikBand height={10} />
        <div
          style={{
            padding: '12px 24px 20px',
            fontSize: 13,
            color: '#6b6375',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '4px 16px',
            justifyContent: 'space-between',
          }}
        >
          <span>Data by Coingecko API</span>
          <span>Ekor Panjang — bukan nasihat investasi.</span>
        </div>
      </footer>
    </div>
  );
}
