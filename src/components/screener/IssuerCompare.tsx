/**
 * Banding issuer (T2): tampilan berdampingan per underlying.
 *
 * Per kelompok: harga tiap issuer, selisih harga antar-issuer (spread),
 * volume/likuiditas, dan premium/diskon relatif terhadap median harga
 * antar-issuer. Perbandingan ini HANYA antar-issuer — harga saham
 * underlying di bursa TIDAK tersedia dari CoinGecko free tier, jadi
 * komponen ini tidak mengklaim membandingkan ke harga bursa.
 */
import type { IssuerComparisonGroup } from '../../app/screener/issuerCompare.ts';
import { BatikBand } from './BatikBand.tsx';
import { formatCompactUsd, formatPct, formatUsd } from './format.ts';

interface IssuerCompareProps {
  groups: IssuerComparisonGroup[];
}

export function IssuerCompare({ groups }: IssuerCompareProps) {
  return (
    <section aria-label="Banding issuer">
      <BatikBand />
      <p style={{ fontSize: 13, color: '#5c5344', margin: '10px 0' }}>
        Premium/diskon dihitung terhadap median harga antar-issuer dalam satu
        underlying. Ini perbandingan antar-issuer saja — bukan terhadap harga
        saham di bursa (harga bursa tidak tersedia dari CoinGecko free tier).
      </p>
      {groups.length === 0 ? (
        <p style={{ padding: 16, color: '#5c5344' }}>
          Belum ada data untuk dibandingkan. Muat screener dulu.
        </p>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {groups.map((g) => (
            <article
              key={g.key}
              style={{
                border: '1px solid #c9bda6',
                borderLeft: '6px solid #c1552b',
                borderRadius: 10,
                padding: 12,
                background: '#fffdf7',
              }}
            >
              <header style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'baseline' }}>
                <h3 style={{ margin: 0, fontSize: 17, color: '#1f3a5f' }}>{g.displayKey}</h3>
                <span style={{ fontSize: 13, color: '#5c5344' }}>
                  {g.rows.length} issuer · median {formatUsd(g.medianPrice)}
                </span>
                <span style={{ fontSize: 13, color: '#5c5344' }}>
                  selisih harga {formatUsd(g.spread)} ({formatPct(g.spreadPct)})
                </span>
              </header>
              <div style={{ overflowX: 'auto', marginTop: 8 }}>
                <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 14 }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #1f3a5f', textAlign: 'left' }}>
                      <th style={{ padding: '6px 10px' }}>Issuer</th>
                      <th style={{ padding: '6px 10px' }}>Token</th>
                      <th style={{ padding: '6px 10px', textAlign: 'right' }}>Harga</th>
                      <th style={{ padding: '6px 10px', textAlign: 'right' }}>
                        Premium/diskon vs median
                      </th>
                      <th style={{ padding: '6px 10px', textAlign: 'right' }}>Volume 24j</th>
                      <th style={{ padding: '6px 10px', textAlign: 'right' }}>Market cap</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.rows.map((r) => (
                      <tr key={r.quote.coinId} style={{ borderBottom: '1px solid #e8dfca' }}>
                        <td style={{ padding: '6px 10px' }}>
                          {r.quote.issuer}
                          {r.isCheapest ? (
                            <span
                              style={{
                                marginLeft: 6,
                                fontSize: 11,
                                background: '#1d7a3d',
                                color: '#fff',
                                borderRadius: 4,
                                padding: '1px 5px',
                              }}
                            >
                              termurah
                            </span>
                          ) : null}
                          {r.isMostExpensive && !r.isCheapest ? (
                            <span
                              style={{
                                marginLeft: 6,
                                fontSize: 11,
                                background: '#c1552b',
                                color: '#fff',
                                borderRadius: 4,
                                padding: '1px 5px',
                              }}
                            >
                              termahal
                            </span>
                          ) : null}
                        </td>
                        <td style={{ padding: '6px 10px' }}>{r.quote.symbol}</td>
                        <td style={{ padding: '6px 10px', textAlign: 'right' }}>
                          {formatUsd(r.quote.currentPrice)}
                        </td>
                        <td
                          style={{
                            padding: '6px 10px',
                            textAlign: 'right',
                            color:
                              r.premiumDiscountPct > 0
                                ? '#b3261e'
                                : r.premiumDiscountPct < 0
                                  ? '#1d7a3d'
                                  : 'inherit',
                            fontWeight: 600,
                          }}
                        >
                          {formatPct(r.premiumDiscountPct)}
                        </td>
                        <td style={{ padding: '6px 10px', textAlign: 'right' }}>
                          {formatCompactUsd(r.quote.totalVolume)}
                        </td>
                        <td style={{ padding: '6px 10px', textAlign: 'right' }}>
                          {formatCompactUsd(r.quote.marketCap)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          ))}
        </div>
      )}
      <p style={{ fontSize: 12, color: '#5c5344', marginTop: 12 }}>
        Data by Coingecko API
      </p>
    </section>
  );
}
