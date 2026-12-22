/** Work of others that is visible on the site. Source: `credits` in the CAD export, `cad/web/export/scene.json`. */
export const CREDITS = [
  {
    id: 'fader-cap',
    title: 'Fader cap for slide potentiometer (4x1 mm)',
    author: 'omriharel',
    source: 'https://www.thingiverse.com/thing:4557896',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
] as const;

/** Models and maps of NASA behind the films of the front page. They have no licence: NASA asks to be named. */
export const NASA_CREDITS = [
  {
    id: 'saturn-v',
    title: 'Saturn V',
    author: 'NASA 3D Resources',
    source: 'https://github.com/nasa/NASA-3D-Resources',
  },
  {
    id: 'spacesuit',
    title: 'Extravehicular Mobility Unit',
    author: 'NASA 3D Resources',
    source: 'https://science.nasa.gov/3d-resources/extravehicular-mobility-unit/',
  },
  {
    id: 'moon',
    title: 'CGI Moon Kit',
    author: 'NASA SVS / Ernie Wright, LRO LROC WAC, LRO LOLA',
    source: 'https://science.nasa.gov/svs/cgi-moon-kit/',
  },
  {
    id: 'earth-day',
    title: 'Blue Marble Next Generation',
    author: 'NASA Earth Observatory',
    source: 'https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/',
  },
  {
    id: 'earth-night',
    title: 'Earth at Night',
    author: 'NASA Earth Observatory',
    source: 'https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/',
  },
] as const;

export const NASA_TERMS_URL = 'https://www.nasa.gov/nasa-brand-center/images-and-media/';
