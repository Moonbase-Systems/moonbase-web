/* Decides which frame of which film to fetch next, so the films do not compete for the connection. */

/** One film in the queue. `passes` are lists of frames, the sparse grid first. */
export type FilmDownload = {
  passes: number[][];
  /** Heights of the window from the visitor to the film; 0 while it is on the screen. */
  distance: () => number;
  /** Never rejects: a film that cannot be fetched empties its own passes. */
  fetch: (index: number) => Promise<void>;
  /** How much of the connection one fetch takes, when it is more than a small file. */
  cost?: number;
};

const CONCURRENT = 8;

export const createFilmLoader = (lookahead: () => number) => {
  const downloads = new Set<FilmDownload>();
  let running = 0;
  let disposed = false;

  /* The sparse grid of every film in reach goes before the details of any of them. */
  const next = (): { download: FilmDownload; index: number } | null => {
    const reach = lookahead();
    const near = [...downloads]
      .map((download) => ({ download, distance: download.distance() }))
      .filter(({ distance }) => distance <= reach)
      .sort((a, b) => a.distance - b.distance)
      .map(({ download }) => download);
    const passes = Math.max(0, ...near.map((download) => download.passes.length));

    for (let pass = 0; pass < passes; pass += 1) {
      for (const download of near) {
        const index = download.passes.at(pass)?.shift();
        if (index !== undefined) return { download, index };
      }
    }
    return null;
  };

  const pump = () => {
    while (!disposed && running < CONCURRENT) {
      const job = next();
      if (!job) return;
      const { cost = 1 } = job.download;
      running += cost;
      void job.download.fetch(job.index).finally(() => {
        running -= cost;
        pump();
      });
    }
  };

  return {
    add: (download: FilmDownload) => {
      downloads.add(download);
      pump();
    },
    remove: (download: FilmDownload) => void downloads.delete(download),
    pump,
    dispose: () => {
      disposed = true;
      downloads.clear();
    },
  };
};

export type FilmLoader = ReturnType<typeof createFilmLoader>;

/** One queue for the whole page. Films join it only when the visitor comes near. */
export const filmLoader = createFilmLoader(() => Infinity);
