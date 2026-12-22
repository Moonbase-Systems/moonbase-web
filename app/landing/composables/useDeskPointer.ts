import type { DeskScene } from '../three/desk-scene';
import { faderValue, isDeskClick, isDeskDrag } from '../utils/desk.utils';

type Press = {
  id: number;
  type: string;
  /** Where and when it began, and where it was last, in pixels of the window and in milliseconds. */
  from: readonly [number, number];
  at: number;
  last: readonly [number, number];
  key: number | null;
  fader: number | null;
  /** Between the hand and the middle of the cap, in the values of the fader. */
  grip: number;
  isTurning: boolean;
};

type UseDeskPointerOptions = {
  /** A key was clicked. */
  onKey: (index: number) => void;
  /** A hand has caught a fader. */
  onFader: (index: number) => void;
  /** It moves the fader. */
  onLevel: (index: number, value: number) => void;
};

/**
 * One hand on the 3D desk. A press on the cap of a fader moves the fader, a short press on a key is a click, and
 * everything else turns the desk, also when it began on a key.
 */
export const useDeskPointer = (
  host: Readonly<Ref<HTMLElement | null>>,
  scene: Readonly<Ref<DeskScene | null>>,
  { onKey, onFader, onLevel }: UseDeskPointerOptions,
) => {
  let press: Press | null = null;
  const cursor = ref('');

  /** A place in percent of the picture. */
  const placeOf = ({ clientX, clientY }: { clientX: number; clientY: number }) => {
    const box = host.value!.getBoundingClientRect();
    return [((clientX - box.left) / box.width) * 100, ((clientY - box.top) / box.height) * 100] as const;
  };
  const readFader = (event: PointerEvent, index: number): number => {
    const line = scene.value?.faderLine(index);
    if (!line || !host.value) return 0;
    const { clientWidth, clientHeight } = host.value;
    const toPixels = ([x, y]: readonly [number, number]) => [x * clientWidth, y * clientHeight] as const;
    return faderValue(toPixels(placeOf(event)), [toPixels(line[0]), toPixels(line[1])]);
  };

  const look = (event: PointerEvent) => {
    if (!scene.value || event.pointerType === 'touch') return;
    const target = scene.value.hit(placeOf(event));
    cursor.value = target ? (target.kind === 'key' ? 'cursor-pointer' : 'cursor-ns-resize') : 'cursor-grab';
    scene.value.attend(target ? 'near' : 'none');
  };

  const down = (event: PointerEvent) => {
    if (press || event.button !== 0 || !scene.value || !host.value) return;
    const target = scene.value.hit(placeOf(event));
    const at = [event.clientX, event.clientY] as const;
    press = {
      id: event.pointerId,
      type: event.pointerType,
      from: at,
      last: at,
      at: performance.now(),
      key: target?.kind === 'key' ? target.index : null,
      fader: target?.kind === 'fader' ? target.index : null,
      grip: 0,
      isTurning: false,
    };
    host.value.setPointerCapture(event.pointerId);
    scene.value.attend('hand');
    if (press.key !== null) scene.value.hold(press.key);
    if (press.fader !== null) {
      // The cap stays under the hand, wherever it was caught, also when it was on its way
      const value = scene.value.faderValue(press.fader);
      press.grip = value - readFader(event, press.fader);
      cursor.value = 'cursor-ns-resize';
      onFader(press.fader);
      onLevel(press.fader, Math.round(value));
    }
  };

  const move = (event: PointerEvent) => {
    if (!press) return look(event);
    if (event.pointerId !== press.id || !scene.value || !host.value) return;
    if (press.fader !== null) {
      const value = Math.round(readFader(event, press.fader) + press.grip);
      onLevel(press.fader, Math.min(Math.max(value, 0), 100));
      return;
    }
    const at = [event.clientX, event.clientY] as const;
    if (!press.isTurning) {
      if (!isDeskDrag([at[0] - press.from[0], at[1] - press.from[1]], press.type)) return;
      press.isTurning = true;
      // From here on: the few pixels before would make it jump
      press.last = at;
      cursor.value = 'cursor-grabbing';
      scene.value.hold(null);
      scene.value.grab();
      return;
    }
    const { clientWidth } = host.value;
    scene.value.turn((at[0] - press.last[0]) / clientWidth, (at[1] - press.last[1]) / clientWidth);
    press.last = at;
  };

  const finish = (event: PointerEvent, isDone: boolean) => {
    if (!press || event.pointerId !== press.id) return;
    const { key, at, isTurning } = press;
    press = null;
    scene.value?.hold(null);
    scene.value?.letGo();
    scene.value?.attend('none');
    if (isDone && key !== null && isDeskClick(isTurning, performance.now() - at)) onKey(key);
    if (isDone) look(event);
  };

  useEventListener(host, 'pointerdown', down);
  useEventListener(host, 'pointermove', move);
  useEventListener(host, 'pointerup', (event: PointerEvent) => finish(event, true));
  // The browser took the finger over to scroll the page
  useEventListener(host, 'pointercancel', (event: PointerEvent) => finish(event, false));
  useEventListener(host, 'lostpointercapture', (event: PointerEvent) => finish(event, false));
  useEventListener(host, 'pointerleave', () => {
    if (!press) scene.value?.attend('none');
  });
  // The page keeps its focus, so its arrow keys go on scrolling, and no text gets selected
  useEventListener(host, 'mousedown', (event: MouseEvent) => event.preventDefault());
  // A finger scrolls the page up and down, but not from the cap of a fader
  useEventListener(
    host,
    'touchstart',
    (event: TouchEvent) => {
      const [touch] = event.changedTouches;
      if (touch && event.cancelable && scene.value?.hit(placeOf(touch))?.kind === 'fader') event.preventDefault();
    },
    { passive: false },
  );
  watch(scene, () => {
    press = null;
    cursor.value = '';
  });

  return { cursor };
};
