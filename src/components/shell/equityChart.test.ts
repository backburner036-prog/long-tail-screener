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
});
