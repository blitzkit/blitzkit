import type { HangingSegment, SuspensionPoint } from "./types";

export function segmentLength(
  chain: SuspensionPoint[],
  { start, end }: HangingSegment,
) {
  return Math.hypot(
    chain[end].position - chain[start].position,
    chain[end].height - chain[start].height,
  );
}

// Spreads a segment's points evenly between its ends, then sags them as a
// parabola, whose middle drops by a quarter of the sag
export function hangSegment(
  chain: SuspensionPoint[],
  segment: HangingSegment,
  sag: number,
) {
  const { points } = segment;
  const start = chain[segment.start];
  const end = chain[segment.end];
  const length = segmentLength(chain, segment);
  const run = end.position - start.position;
  const rise = end.height - start.height;
  const downward = run > 0 ? -1 : 1;
  const normalPosition = (-rise / length) * downward;
  const normalHeight = (run / length) * downward;

  points.forEach((point, index) => {
    const t = (index + 1) / (points.length + 1);
    const drop = sag * (t - t ** 2);

    chain[point].position = start.position + t * run + normalPosition * drop;
    chain[point].height = start.height + t * rise + normalHeight * drop;
  });
}
