import { whenIdle, whenStill } from '../utils/idle.utils';

type Connection = { saveData?: boolean; effectiveType?: string };

/** A visitor who pays for every megabyte, or waits for it, gets only what is about to be seen. */
export const savesData = (): boolean => {
  const { connection } = navigator as Navigator & { connection?: Connection };
  return (connection?.saveData ?? false) || /2g|3g/.test(connection?.effectiveType ?? '');
};

let quiet: Promise<void> | null = null;

/** The page itself is there and the browser has nothing else to do. */
const whenQuiet = () =>
  (quiet ??= (
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise<void>((resolve) => window.addEventListener('load', () => resolve(), { once: true }))
  ).then(whenIdle));

/** Turns true once the page is quiet: time to prepare what lies further down, before the visitor gets there. */
export const useEarly = (): Readonly<Ref<boolean>> => {
  const isEarly = ref(false);
  onMounted(async () => {
    if (savesData()) return;
    await whenQuiet();
    isEarly.value = true;
  });
  return isEarly;
};

let last: Promise<unknown> = Promise.resolve();

/** One heavy thing after another, never while the visitor scrolls. */
export const inTurn = (work: () => Promise<unknown>): void => {
  last = last.then(whenStill).then(whenIdle).then(work, work);
};
