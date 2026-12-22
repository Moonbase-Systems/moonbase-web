/**
 * Whether a part of the page is near enough to be prepared, and whether anybody can see it now: on the screen and in the
 * tab in front.
 */
export const usePresence = (target: Readonly<Ref<HTMLElement | null>>, { margin = '75%' } = {}) => {
  const isNear = ref(false);
  const isOnScreen = ref(false);

  // Once near, always near: what is loaded stays loaded
  const { stop } = useIntersectionObserver(
    target,
    (entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
      isNear.value = true;
      stop();
    },
    { rootMargin: `${margin} 0px` },
  );
  useIntersectionObserver(target, (entries) => {
    isOnScreen.value = entries.at(-1)?.isIntersecting ?? false;
  });
  const visibility = useDocumentVisibility();

  return { isNear, isVisible: computed(() => isOnScreen.value && visibility.value === 'visible') };
};
