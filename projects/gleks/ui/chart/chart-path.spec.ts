import { type ChartPlace, areaPath, linePath } from './chart-path';

const at = (...ys: number[]): ChartPlace[] => ys.map((y, i) => ({ x: i / 4, y }));

/** Every height the path goes through, sampled along its curves; 0 to 1 from the bottom. */
function heights(path: string): number[] {
  const numbers = path.match(/-?[\d.]+/g)!.map(Number);
  const [, start, ...rest] = numbers;
  const found = [start];
  for (let i = 0; i < rest.length; i += 6) {
    const [a, b, c, d] = [found[found.length - 1], rest[i + 1], rest[i + 3], rest[i + 5]];
    for (let t = 0.1; t <= 1.001; t += 0.1) {
      const u = 1 - t;
      found.push(u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d);
    }
  }
  return found.map((y) => 1 - y / 1000);
}

describe('linePath', () => {
  it('joins the places with straight lines', () => {
    expect(linePath(at(0, 1, 0.5), false)).toBe('M0 1000L250 0L500 500');
  });

  it('curves, and never past the values it joins', () => {
    const path = linePath(at(0.2, 0.9, 0.9, 0.1, 0.4), true);
    expect(path.match(/C/g)).toHaveLength(4);
    const ys = heights(path);
    expect(Math.max(...ys)).toBeLessThanOrEqual(0.901);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0.099);
  });

  it('is a straight line between two places, curved or not', () => {
    expect(linePath(at(0, 1), true)).toBe('M0 1000L250 0');
  });
});

describe('areaPath', () => {
  it('goes along the values and back along what they stand on', () => {
    expect(areaPath(at(1, 0.5), at(0, 0.2), false)).toBe('M0 0L250 500L250 800L0 1000Z');
  });
});
