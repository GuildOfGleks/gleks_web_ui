/*
 * The shape of a line and of the area under it, as SVG paths in a square of `SIDE` by `SIDE`, which is stretched over
 * the plot. Nothing is measured, so a server draws the same.
 */

export const SIDE = 1000;

/** Fractions of the plot: `x` along the rows, `y` along the scale from its low end. */
export interface ChartPlace {
  readonly x: number;
  readonly y: number;
}

const text = ({ x, y }: ChartPlace): string =>
  `${+(x * SIDE).toFixed(2)} ${+((1 - y) * SIDE).toFixed(2)}`;

/**
 * How steep a curve is at each place. After Steffen (1990): the curve never goes above or below the two values it is
 * between, so it does not show a peak or a dip that nobody measured.
 */
function slopesOf(places: readonly ChartPlace[]): number[] {
  const steep = places
    .slice(1)
    .map((place, i) => (place.y - places[i].y) / (place.x - places[i].x || 1));
  const inner = steep.slice(1).map((after, i) => {
    const before = steep[i];
    if (before * after <= 0) return 0;
    const [near, far] = [places[i + 1].x - places[i].x, places[i + 2].x - places[i + 1].x];
    const mean = (before * far + after * near) / (near + far);
    const least = Math.min(Math.abs(before), Math.abs(after), Math.abs(mean) / 2);
    return 2 * Math.sign(before) * least;
  });
  if (steep.length < 2) return places.map(() => steep[0] ?? 0);
  const last = steep.length - 1;
  return [(3 * steep[0] - inner[0]) / 2, ...inner, (3 * steep[last] - inner[inner.length - 1]) / 2];
}

/** On from the first place, which the path is already at. */
function onwards(places: readonly ChartPlace[], smooth: boolean): string {
  if (!smooth || places.length < 3) {
    return places
      .slice(1)
      .map((place) => `L${text(place)}`)
      .join('');
  }
  const slopes = slopesOf(places);
  return places
    .slice(1)
    .map((to, i) => {
      const from = places[i];
      const third = (to.x - from.x) / 3;
      const leave = { x: from.x + third, y: from.y + slopes[i] * third };
      const arrive = { x: to.x - third, y: to.y - slopes[i + 1] * third };
      return `C${text(leave)} ${text(arrive)} ${text(to)}`;
    })
    .join('');
}

export function linePath(places: readonly ChartPlace[], smooth: boolean): string {
  return `M${text(places[0])}${onwards(places, smooth)}`;
}

/** Between the line and what it stands on: zero, or the line below it in a stack. */
export function areaPath(
  places: readonly ChartPlace[],
  floor: readonly ChartPlace[],
  smooth: boolean,
): string {
  const back = [...floor].reverse();
  return `${linePath(places, smooth)}L${text(back[0])}${onwards(back, smooth)}Z`;
}
