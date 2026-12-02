/**
 * Motif batik SVG (T2, diperkaya R1-visual Q-FINAL-4) — unsur Nusantara
 * VISUAL, bukan label teks.
 *
 * Pita dekoratif parang + kawung + mega mendung: garis diagonal berulang
 * (parang) diselingi bunga kawung empat kelopak dan busur konsentris
 * (mega mendung Cirebon), palet indigo / sogan / terakota / emas.
 * Dipakai sebagai aksen header di tiap layar screener.
 * `aria-hidden`: murni dekorasi, tidak membawa informasi.
 */
import { useId } from 'react';

const INDIGO = '#1f3a5f';
const SOGAN = '#8a5a2b';
const TERAKOTA = '#c1552b';
const EMAS = '#d9a441';

export function BatikBand({ height = 14 }: { height?: number }) {
  const id = useId();
  const patternId = `batik-parang-${id}`;
  return (
    <svg
      aria-hidden="true"
      width="100%"
      height={height}
      preserveAspectRatio="none"
      style={{ display: 'block' }}
    >
      <defs>
        <pattern
          id={patternId}
          width="84"
          height="30"
          patternUnits="userSpaceOnUse"
        >
          {/* latar indigo */}
          <rect width="84" height="30" fill={INDIGO} />
          {/* parang: garis diagonal sogan + emas */}
          <path d="M-8 32 L24 -2 M40 32 L72 -2" stroke={SOGAN} strokeWidth="4" fill="none" />
          <path d="M16 32 L48 -2 M64 32 L96 -2" stroke={EMAS} strokeWidth="2" fill="none" />
          {/* kawung: bunga empat kelopak di tengah ubin */}
          <g stroke={EMAS} strokeWidth="1.5" fill="none">
            <ellipse cx="42" cy="7" rx="5" ry="7" />
            <ellipse cx="42" cy="23" rx="5" ry="7" />
            <ellipse cx="34" cy="15" rx="7" ry="5" />
            <ellipse cx="50" cy="15" rx="7" ry="5" />
          </g>
          <circle cx="42" cy="15" r="2" fill={TERAKOTA} />
          {/* mega mendung: busur konsentris terakota di tepi bawah */}
          <path d="M74 30 A7 7 0 0 1 88 30" stroke={TERAKOTA} strokeWidth="2" fill="none" />
          <path d="M77 30 A4 4 0 0 1 85 30" stroke={EMAS} strokeWidth="1.2" fill="none" />
          {/* titik mlinti */}
          <circle cx="10" cy="15" r="1.6" fill={EMAS} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
