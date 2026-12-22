import type { InjectionKey } from 'vue';

import { JOURNEY_QUERY } from '../constants/motion';
import { createFilmLoader, type FilmLoader } from '../media/film-loader';
import type { FilmHandle, JourneyChapter } from '../models/journey.domain';
import type { Journey } from '../motion/journey';

/**
 * Heights of the window ahead of the visitor in which films are fetched. Before the first scroll only the film of the
 * first view, because some visitors go no further.
 */
const LOOKAHEAD = 5;
const LOOKAHEAD_AT_REST = 0;

type JourneyRegistry = {
  chapters: Set<JourneyChapter>;
  /** Films start to load only once the journey is on. */
  isOn: Readonly<Ref<boolean>>;
  loader: Readonly<ShallowRef<FilmLoader | null>>;
};

export const JOURNEY_KEY: InjectionKey<JourneyRegistry> = Symbol('landing journey');
export const CHAPTER_FILMS_KEY: InjectionKey<Set<FilmHandle>> = Symbol('films of a landing chapter');

/**
 * Drives the whole page from one smoothed scroll position. GSAP is not downloaded until the journey runs. When anything
 * fails, `data-journey-off` turns the page back into the plain one with still pictures.
 */
export const useJourney = (root: Readonly<Ref<HTMLElement | null>>): void => {
  const chapters = new Set<JourneyChapter>();
  const isOn = ref(false);
  const loader = shallowRef<FilmLoader | null>(null);
  provide(JOURNEY_KEY, { chapters, isOn, loader });

  let query: MediaQueryList | null = null;
  let journey: Journey | null = null;
  let attempt = 0;

  const stop = () => {
    attempt += 1;
    journey?.dispose();
    journey = null;
    isOn.value = false;
    loader.value?.dispose();
    loader.value = null;
  };

  const start = async () => {
    const own = ++attempt;
    try {
      loader.value = createFilmLoader(() => (window.scrollY > 0 ? LOOKAHEAD : LOOKAHEAD_AT_REST));
      isOn.value = true;
      const [{ gsap }, { createJourney }] = await Promise.all([import('../motion/gsap'), import('../motion/journey')]);
      await nextTick();
      if (own !== attempt || !root.value) return;
      journey = createJourney({
        gsap,
        root: root.value,
        chapters: [...chapters],
        onMove: () => loader.value?.pump(),
      });
    } catch (error) {
      if (own !== attempt) return;
      console.warn('The journey of the front page did not start', error);
      stop();
      root.value?.closest('[data-landing-page]')?.setAttribute('data-journey-off', '');
    }
  };

  const onChange = () => {
    if (query?.matches) void start();
    else stop();
  };

  onMounted(() => {
    query = window.matchMedia(JOURNEY_QUERY);
    query.addEventListener('change', onChange);
    onChange();
  });

  onBeforeUnmount(() => {
    query?.removeEventListener('change', onChange);
    stop();
  });
};
