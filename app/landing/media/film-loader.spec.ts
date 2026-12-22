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
    const loader = createFilmLoader(() => 5);
    loader.add(film('b', [[0, 4], [2]], 2, log));
    loader.add(film('a', [[0, 4], [2]], 0, log));
    loader.pump();
    await settled();
    expect(log).toEqual(['a0', 'a4', 'b0', 'b4', 'a2', 'b2']);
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
    loader.add(film('a', [[0]], 0, log));
    loader.dispose();
    loader.pump();
    await settled();
    expect(log).toEqual([]);
  });
});
