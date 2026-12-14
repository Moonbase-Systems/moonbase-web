/**
 * Splits a sequence into loading stages, from coarse to fine: every 8th frame, then every 4th, then the rest
 * for the steps `[8, 4, 1]`. Each frame is in one stage only.
 */
export function frameStages(count: number, steps: readonly number[]): number[][] {
  return steps.map((step, stage) =>
    Array.from({ length: Math.ceil(count / step) }, (_, index) => index * step).filter((index) =>
      steps.slice(0, stage).every((coarser) => index % coarser !== 0),
    ),
  );
}

/** Index of the available frame closest to `target`, or `undefined` when there is none yet. */
export function nearestFrame(target: number, count: number, isAvailable: (index: number) => boolean) {
  for (let distance = 0; distance < count; distance++) {
    const candidate = [target - distance, target + distance].find(
      (index) => index >= 0 && index < count && isAvailable(index),
    );

    if (candidate !== undefined) {
      return candidate;
    }
  }

  return undefined;
}

/** Runs `load` for every item, at most `limit` at a time, until `signal` is aborted. */
export async function loadInBatches<T>(
  items: readonly T[],
  limit: number,
  load: (item: T) => Promise<void>,
  signal: AbortSignal,
) {
  const queue = [...items];
  const worker = async () => {
    for (let item = queue.shift(); item !== undefined && !signal.aborted; item = queue.shift()) {
      await load(item);
    }
  };

  await Promise.all(Array.from({ length: limit }, worker));
}
