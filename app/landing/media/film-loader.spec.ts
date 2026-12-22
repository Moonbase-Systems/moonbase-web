import { describe, expect, it } from 'vitest';

import { createFilmLoader, type FilmDownload } from './film-loader';

const settled = () => new Promise((done) => setTimeout(done, 0));

const film = (name: string, passes: number[][], distance: number, log: string[]): FilmDownload => ({
  passes,
  distance: () => distance,
  fetch: (index) => {
    log.push(`${name}${index}`);
    return Promise.resolve();
  },
});

describe('createFilmLoader', () => {
  it('takes the sparse grids first, the nearest film before the others', async () => {
    const log: string[] = [];
    let isOpen = false;
    // Holds the queue until both films are in it
    const loader = createFilmLoader(() => (isOpen ? 5 : -1));
    loader.add(film('b', [[0, 4], [2]], 2, log));
    loader.add(film('a', [[0, 4], [2]], 0, log));
    isOpen = true;
    loader.pump();
    await settled();
    expect(log).toEqual(['a0', 'a4', 'b0', 'b4', 'a2', 'b2']);
  });

  it('forgets a film that has left', async () => {
    const log: string[] = [];
    let isOpen = false;
    const loader = createFilmLoader(() => (isOpen ? 5 : -1));
    const gone = film('gone', [[0]], 0, log);
    loader.add(gone);
    loader.remove(gone);
    isOpen = true;
    loader.pump();
    await settled();
    expect(log).toEqual([]);
  });

  it('leaves films out of reach alone', async () => {
    const log: string[] = [];
    const loader = createFilmLoader(() => 5);
    loader.add(film('far', [[0]], 9, log));
    loader.pump();
    await settled();
    expect(log).toEqual([]);
  });

  it('starts nothing once disposed', async () => {
    const log: string[] = [];
    const loader = createFilmLoader(() => 5);
    loader.dispose();
    loader.add(film('a', [[0]], 0, log));
    loader.pump();
    await settled();
    expect(log).toEqual([]);
  });
});
