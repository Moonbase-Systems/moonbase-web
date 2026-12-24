/** Waits until the browser has nothing else to do: the page itself comes first. */
export const whenIdle = () =>
  new Promise<void>((resolve) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 2500 });
    else setTimeout(resolve, 400);
  });

/** The page has not moved for this long, in milliseconds. */
const REST = 400;

/** Waits until the visitor does not scroll. */
export const whenStill = () =>
  new Promise<void>((resolve) => {
    let timer = 0;
    const wait = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        window.removeEventListener('scroll', wait);
        resolve();
      }, REST);
    };
    window.addEventListener('scroll', wait, { passive: true });
    wait();
  });
