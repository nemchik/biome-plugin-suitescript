/**
 * A worker pool: returns a function that runs jobs, no more than `size` at once and in
 * the order they were given. Each call settles as its own job does, so
 * `Promise.all(jobs.map(inTurn))` returns results in the jobs' order, whichever ends
 * first.
 */
export function pool(size: number): <T>(job: () => Promise<T>) => Promise<T> {
  let free = size;
  const waiting: (() => void)[] = [];
  return async (job) => {
    if (free > 0) free--;
    else await new Promise<void>((resolve) => waiting.push(resolve));
    try {
      return await job();
    } finally {
      // Hand the place to the next job, or give it back when none is waiting.
      const next = waiting.shift();
      if (next) next();
      else free++;
    }
  };
}
