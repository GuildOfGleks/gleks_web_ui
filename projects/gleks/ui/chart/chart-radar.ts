/*
 * The arithmetic of a radar: a side for each row, from twelve o'clock clockwise, and a shape for each series, whose
 * corners stand on the sides as far from the middle as their values are along the scale.
 */
import { type ChartSpot, spot } from './chart-round';

/** Of the square of `SIDE`: what is left around it is for the names. */
const REACH = 40;

const text = ({ x, y }: ChartSpot): string => `${x} ${y}`;

/** `place` is along the scale, from 0 in the middle to 1. */
export function cornerOf(row: number, rows: number, place: number): ChartSpot {
  return spot(row / rows, REACH * place);
}

export interface RadarShape {
  /** Closed where every value is there, and otherwise in pieces: a missing value is not a zero in the middle. */
  readonly line: string;
  readonly area: string;
  /** Values with a gap on both sides, as lines of no length. */
  readonly alone: string;
}

export function shapeOf(places: readonly (number | null)[]): RadarShape {
  const rows = places.length;
  const at = (row: number): string => text(cornerOf(row % rows, rows, places[row % rows]!));
  const gap = places.indexOf(null);
  if (gap < 0) {
    const line = `M${places.map((_, row) => at(row)).join('L')}Z`;
    return { line, area: line, alone: '' };
  }
  let [line, alone] = ['', ''];
  // Once around from the gap, so that no piece is cut in two at twelve o'clock.
  for (let step = 1; step < rows; step++) {
    const piece: string[] = [];
    while (step < rows && places[(gap + step) % rows] !== null) piece.push(at(gap + step++));
    if (piece.length === 1) alone += `M${piece[0]}h0`;
    if (piece.length > 1) line += `M${piece.join('L')}`;
  }
  return { line, area: '', alone };
}

/** The scale's lines: straight from side to side, as the shapes are. */
export function ringOf(rows: number, place: number): string {
  return `M${Array.from({ length: rows }, (_, row) => text(cornerOf(row, rows, place))).join('L')}Z`;
}

export function sidesOf(rows: number): string {
  return Array.from({ length: rows }, (_, row) => `M50 50L${text(cornerOf(row, rows, 1))}`).join(
    '',
  );
}

export interface RadarName {
  readonly row: number;
  readonly text: string;
  /** From the middle, in hundredths of the square. */
  readonly x: number;
  readonly y: number;
  /** How far the text goes back over that place, in percent of itself, for it to stand outside. */
  readonly backX: number;
  readonly backY: number;
  /** The distance to the side, and the part of the text that goes there: how wide it may be. */
  readonly away: number;
  readonly lean: number;
}

const round = (value: number): number => +value.toFixed(3);

export function nameAt(row: number, rows: number, name: string): RadarName {
  const angle = (row / rows) * 2 * Math.PI;
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const { x, y } = spot(row / rows, REACH + 3);
  return {
    row,
    text: name,
    x: round(x - 50),
    y: round(y - 50),
    backX: round(-50 * (1 - sin)),
    backY: round(-50 * (1 + cos)),
    away: round(Math.abs(x - 50)),
    lean: round((1 + Math.abs(sin)) / 2),
  };
}
