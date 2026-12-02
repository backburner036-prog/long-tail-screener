/**
 * Filter bar screener (T2): market cap min, volume 24j min,
 * perubahan 24j min/maks, filter issuer, pencarian teks.
 */
import type { IssuerName } from '../../lib/coingecko/index.ts';
import type { ScreenerFilters } from '../../app/screener/filters.ts';

export const ALL_ISSUERS: IssuerName[] = [
  'xStocks',
  'Ondo',
  'bStocks',
  'Dinari',
  'Coinbase',
  'Robinhood',
  'Other',
];

interface FilterBarProps {
  filters: ScreenerFilters;
  onChange: (next: ScreenerFilters) => void;
  resultCount: number;
}

const inputStyle: React.CSSProperties = {
  padding: '6px 8px',
  border: '1px solid #c9bda6',
  borderRadius: 6,
  background: '#fffdf7',
  fontSize: 13,
  width: 130,
};

function numOrNull(value: string): number | null {
  if (value.trim() === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function FilterBar({ filters, onChange, resultCount }: FilterBarProps) {
  const set = (patch: Partial<ScreenerFilters>) => onChange({ ...filters, ...patch });

  const toggleIssuer = (issuer: IssuerName) => {
    const next = filters.issuers.includes(issuer)
      ? filters.issuers.filter((i) => i !== issuer)
      : [...filters.issuers, issuer];
    set({ issuers: next });
  };

  return (
    <section
      aria-label="Filter screener"
      style={{
        border: '1px solid #c9bda6',
        borderRadius: 10,
        padding: 12,
        background: '#f7f1e5',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'end' }}>
        <label style={{ fontSize: 13, display: 'grid', gap: 4 }}>
          Cari token / underlying
          <input
            type="search"
            value={filters.query}
            onChange={(e) => set({ query: e.target.value })}
            placeholder="mis. NVDA, Apple…"
            style={{ ...inputStyle, width: 180 }}
          />
        </label>
        <label style={{ fontSize: 13, display: 'grid', gap: 4 }}>
          Market cap min (USD)
          <input
            type="number"
            min={0}
            value={filters.minMarketCap ?? ''}
            onChange={(e) => set({ minMarketCap: numOrNull(e.target.value) })}
            placeholder="0"
            style={inputStyle}
          />
        </label>
        <label style={{ fontSize: 13, display: 'grid', gap: 4 }}>
          Volume 24j min (USD)
          <input
            type="number"
            min={0}
            value={filters.minVolume24h ?? ''}
            onChange={(e) => set({ minVolume24h: numOrNull(e.target.value) })}
            placeholder="0"
            style={inputStyle}
          />
        </label>
        <label style={{ fontSize: 13, display: 'grid', gap: 4 }}>
          Perubahan 24j min (%)
          <input
            type="number"
            value={filters.minChange24h ?? ''}
            onChange={(e) => set({ minChange24h: numOrNull(e.target.value) })}
            placeholder="-100"
            style={{ ...inputStyle, width: 100 }}
          />
        </label>
        <label style={{ fontSize: 13, display: 'grid', gap: 4 }}>
          Perubahan 24j maks (%)
          <input
            type="number"
            value={filters.maxChange24h ?? ''}
            onChange={(e) => set({ maxChange24h: numOrNull(e.target.value) })}
            placeholder="100"
            style={{ ...inputStyle, width: 100 }}
          />
        </label>
        <button
          type="button"
          onClick={() =>
            onChange({
              minMarketCap: null,
              minVolume24h: null,
              minChange24h: null,
              maxChange24h: null,
              issuers: [],
              query: '',
            })
          }
          style={{
            padding: '7px 12px',
            borderRadius: 6,
            border: '1px solid #1f3a5f',
            background: '#fff',
            color: '#1f3a5f',
            cursor: 'pointer',
            fontSize: 13,
          }}
        >
          Reset filter
        </button>
      </div>
      <fieldset style={{ border: 'none', padding: '10px 0 0', margin: 0 }}>
        <legend style={{ fontSize: 13, padding: 0 }}>Issuer</legend>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 4 }}>
          {ALL_ISSUERS.map((issuer) => (
            <label key={issuer} style={{ fontSize: 13, display: 'flex', gap: 4, alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={filters.issuers.includes(issuer)}
                onChange={() => toggleIssuer(issuer)}
              />
              {issuer}
            </label>
          ))}
        </div>
      </fieldset>
      <p style={{ fontSize: 12, color: '#5c5344', margin: '8px 0 0' }}>
        {resultCount} token cocok dengan filter.
      </p>
    </section>
  );
}
