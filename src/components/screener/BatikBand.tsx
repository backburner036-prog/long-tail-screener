/**
 * Motif batik SVG (T2) — unsur Nusantara VISUAL, bukan label teks.
 *
 * Pita dekoratif parang + mega mendung: garis diagonal berulang (parang)
 * diselingi busur konsentris (mega mendung Cirebon), palet indigo / sogan /
 * terakota / emas. Dipakai sebagai aksen header di tiap layar screener.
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
          width="56"
          height="28"
          patternUnits="userSpaceOnUse"
        >
          {/* latar indigo */}
          <rect width="56" height="28" fill={INDIGO} />
          {/* parang: dua garis diagonal sogan */}
          <path d="M-6 30 L22 -2 M6 30 L34 -2" stroke={SOGAN} strokeWidth="4" fill="none" />
          <path d="M18 30 L46 -2" stroke={EMAS} strokeWidth="2" fill="none" />
          {/* mega mendung: busur konsentris terakota */}
          <path d="M40 26 A8 8 0 0 1 56 26" stroke={TERAKOTA} strokeWidth="2.5" fill="none" />
          <path d="M43 26 A5 5 0 0 1 53 26" stroke={EMAS} strokeWidth="1.5" fill="none" />
          {/* titik mlinti */}
          <circle cx="28" cy="14" r="1.6" fill={EMAS} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
