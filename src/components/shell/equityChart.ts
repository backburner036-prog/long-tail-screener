/**
 * Fungsi murni kurva ekuitas → koordinat SVG (T5b).
 *
 * Tanpa library chart: BacktestPanel menggambar polyline dari titik-titik
 * ini. Sumbu-x = urutan bar (0..width), sumbu-y = ekuitas (nilai besar di
 * atas, nilai kecil di bawah). Kurva datar digambar di tengah (height/2),
 * kurva kosong / satu titik tidak pernah crash.
 */
export interface EquityPoint {
  x: number;
  y: number;
}

export interface EquityCurvePoint {
  timestamp: number;
  equity: number;
}

export function equityCurvePoints(
  curve: ReadonlyArray<EquityCurvePoint>,
  width: number,
  height: number,
): EquityPoint[] {
  if (curve.length === 0 || width <= 0 || height <= 0) return [];
  if (curve.length === 1) {
    return [{ x: width / 2, y: height / 2 }];
  }
  let min = Infinity;
  let max = -Infinity;
  for (const p of curve) {
    if (p.equity < min) min = p.equity;
    if (p.equity > max) max = p.equity;
  }
  const range = max - min;
  return curve.map((p, i) => ({
    x: (i / (curve.length - 1)) * width,
    y: range === 0 ? height / 2 : height - ((p.equity - min) / range) * height,
  }));
}

/** Ubah titik-titik menjadi atribut `d` path SVG (`M x y L x y ...`). */
export function equityCurvePath(points: ReadonlyArray<EquityPoint>): string {
  if (points.length === 0) return '';
  const fmt = (n: number): string => String(Math.round(n * 100) / 100);
  return points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${fmt(p.x)} ${fmt(p.y)}`)
    .join(' ');
}
