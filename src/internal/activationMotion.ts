import type { ObjectDirective } from 'vue';

type Activation = readonly [active: boolean, identity: unknown];

// An already active item can mount or replace a recycled row without being activated.
export const vActivationMotion: ObjectDirective<HTMLElement, Activation> = {
  updated(el, { arg: animationName, value: [active, id], oldValue }) {
    if (!oldValue) return;
    const [wasActive, previousId] = oldValue;
    if (!active || id !== previousId) {
      if (wasActive) el.removeAttribute('data-activating');
      return;
    }
    if (wasActive) return;

    el.setAttribute('data-activating', '');
    // Resolve styles after all rows update. Don't replay motion when a hidden item reappears.
    queueMicrotask(async () => {
      // Subtree queries include ::before. Ignore transitions and animations owned by children.
      const motion = el
        .getAnimations?.({ subtree: true })
        .find(
          (animation) =>
            'animationName' in animation &&
            animation.animationName === animationName &&
            (animation.effect as KeyframeEffect).target === el,
        );
      if (motion) await Promise.allSettled([motion.finished]);
      el.removeAttribute('data-activating');
    });
  },
};
