/**
 * Dev harness T5b — HANYA untuk verifikasi visual builder.
 * Jalan dengan: `npx vite src/components/shell/dev --port 3210`
 * Me-render `App` utuh (shell + Screener + Backtester).
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from '../../../App.tsx';

const root = document.getElementById('root');
if (!root) {
  throw new Error('dev harness: #root tidak ditemukan');
}
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
