import { describe, expect, it } from 'vitest';
import { equityCurvePath, equityCurvePoints } from './equityChart.ts';

const W = 100;
const H = 50;

function curve(equities: number[]) {
  return equities.map((equity, i) => ({ timestamp: i * 1000, equity }));
}

describe('equityCurvePoints', () => {
  it('kurva naik: titik terakhir di atas (y lebih kecil) dari titik pertama', () => {
    const pts = equityCurvePoints(curve([100, 120, 150]), W, H);
    expect(pts).toHaveLength(3);
    expect(pts[0].x).toBe(0);
    expect(pts[2].x).toBe(W);
    expect(pts[2].y).toBeLessThan(pts[0].y);
    expect(pts[0].y).toBe(H);
    expect(pts[2].y).toBe(0);
  });

  it('kurva turun: titik terakhir di bawah (y lebih besar) dari titik pertama', () => {
    const pts = equityCurvePoints(curve([150, 120, 100]), W, H);
    expect(pts[0].y).toBe(0);
    expect(pts[2].y).toBe(H);
    expect(pts[2].y).toBeGreaterThan(pts[0].y);
  });

  it('kurva datar: semua titik di tengah (height/2)', () => {
    const pts = equityCurvePoints(curve([100, 100, 100]), W, H);
    expect(pts.map((p) => p.y)).toEqual([H / 2, H / 2, H / 2]);
  });

  it('kurva kosong → [] (jangan crash)', () => {
    expect(equityCurvePoints([], W, H)).toEqual([]);
  });

  it('width/height tidak valid → [] (F-T5B-3: cabang defensif)', () => {
    const c = curve([100, 150]);
    expect(equityCurvePoints(c, 0, H)).toEqual([]);
    expect(equityCurvePoints(c, -10, H)).toEqual([]);
    expect(equityCurvePoints(c, W, 0)).toEqual([]);
    expect(equityCurvePoints(c, W, -5)).toEqual([]);
    expect(equityCurvePoints(c, 0, 0)).toEqual([]);
  });

  it('satu titik → satu titik di tengah canvas', () => {
    expect(equityCurvePoints(curve([100]), W, H)).toEqual([
      { x: W / 2, y: H / 2 },
    ]);
  });
});

describe('equityCurvePath', () => {
  it('titik kosong → path kosong', () => {
    expect(equityCurvePath([])).toBe('');
  });

  it('path diawali M lalu L untuk titik berikutnya', () => {
    const pts = equityCurvePoints(curve([100, 150]), W, H);
    expect(equityCurvePath(pts)).toBe('M0 50 L100 0');
  });

  it('path >2 titik: satu L per titik tambahan, dibulatkan 2 desimal (F-T5B-3)', () => {
    const pts = equityCurvePoints(curve([100, 120, 150]), W, H);
    expect(equityCurvePath(pts)).toBe('M0 50 L50 30 L100 0');
    // x 1/3 dan 2/3 dari lebar 100 → pembulatan 2 desimal (33.33 / 66.67).
    const pts4 = equityCurvePoints(curve([100, 110, 120, 150]), W, H);
    expect(equityCurvePath(pts4)).toBe('M0 50 L33.33 40 L66.67 30 L100 0');
  });
});
