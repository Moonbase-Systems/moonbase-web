<script setup lang="ts">
import { useScrollScene } from '../../composables/useScrollScene';
import { LAUNCH, launchAt } from '../../motion/launch';
import LandingContainer from '../landing-container/LandingContainer.vue';
import LandingFilm from '../landing-film/LandingFilm.vue';
import type { LandingLaunchProps } from '.';

const props = defineProps<LandingLaunchProps>();

const root = useTemplateRef<HTMLElement>('root');
const heading = useTemplateRef<HTMLElement>('heading');
const key = useTemplateRef<InstanceType<typeof LandingFilm>>('key');
const launch = useTemplateRef<InstanceType<typeof LandingFilm>>('launch');

/* Before the first step of the scroll the styles below show the key. */
const isLaunched = ref<boolean>();

useScrollScene(root, {
  start: 'top top',
  end: 'bottom top',
  length: LAUNCH.length,
  stops: [LAUNCH.pressed, LAUNCH.flying],
  onMove: (time) => {
    const view = launchAt(time);
    isLaunched.value = view.isLaunched;
    if (view.isLaunched) launch.value?.seek(view.launch);
    else key.value?.seek(view.key);
    if (!heading.value) return;
    heading.value.style.opacity = String(view.heading.opacity);
    heading.value.style.transform = `translateY(${view.heading.shift}rem)`;
  },
  onEnd: () => {
    isLaunched.value = undefined;
    heading.value?.removeAttribute('style');
  },
});
</script>

<template>
  <!-- The section is taller than the window by the scroll of the scene, and its stage sticks. -->
  <section
    ref="root"
    class="launch border-line relative border-t"
    :style="{ '--launch-length': LAUNCH.length }"
  >
    <div class="launch-stage overflow-hidden">
      <div
        class="launch-key"
        :class="{ 'launch-off': isLaunched }"
      >
        <LandingFilm
          ref="key"
          film="commander"
          alt=""
        />
      </div>
      <div
        class="launch-rocket"
        :class="{ 'launch-on': isLaunched }"
      >
        <LandingFilm
          ref="launch"
          film="launch"
          :alt="props.alt"
          :wait="0.5"
        />
      </div>
      <LandingContainer class="relative pt-landing-wide">
        <div ref="heading">
          <slot />
        </div>
      </LandingContainer>
    </div>
  </section>
</template>

<style scoped>
.launch-stage {
  position: relative;
  height: clamp(60rem, 48vw, 86rem);
  container-type: size;
}

.launch-key,
.launch-rocket {
  position: absolute;
}

/* A little wider than the window, so the tower stands to the right of the heading */
.launch-rocket {
  top: 0;
  left: 0;
  width: max(108cqw, 177.78cqh);
}

.launch-key {
  display: none;
}

/* The same condition as MOTION_QUERY. */
@media (width >= 1024px) and (height >= 600px) and (prefers-reduced-motion: no-preference) and (scripting: enabled) {
  .launch {
    height: calc(var(--launch-length) * 100svh);
  }

  .launch-stage {
    position: sticky;
    top: 0;
    height: 100svh;
  }

  .launch-key {
    top: 50%;
    left: 50%;
    display: block;
    width: max(100cqw, 177.78cqh);
    transform: translate(-50%, -50%);
  }

  .launch-rocket {
    visibility: hidden;
  }

  .launch-rocket.launch-on {
    visibility: visible;
  }

  .launch-key.launch-off {
    visibility: hidden;
  }
}
</style>
