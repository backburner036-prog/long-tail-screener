/**
 * Dev harness T2 — HANYA untuk verifikasi visual builder.
 * Jalan dengan: `npx vite --port 3207 --root src/app/screener/dev`
 * Bukan bagian dari App; wiring ke App.tsx dikerjakan koordinator (T5b).
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ScreenerPage } from '../ScreenerPage.tsx';

const root = document.getElementById('root');
if (!root) {
  throw new Error('dev harness: #root tidak ditemukan');
}
createRoot(root).render(
  <StrictMode>
    <ScreenerPage />
  </StrictMode>,
);
