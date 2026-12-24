import { computed, inject, provide, unref, type App, type InjectionKey } from 'vue';

/** Group fields are MaybeRefs. Preserve unrelated context fields supplied by parent components. */
export function provideDefaultsGroup<T extends object>(
  app: App | undefined,
  key: InjectionKey<T>,
  defaults: T | undefined,
) {
  if (defaults === undefined) return;
  if (app) {
    app.provide(key, defaults);
    return;
  }

  const inherited = inject(key, undefined);
  const context = { ...inherited };
  for (const field of Object.keys(defaults) as Array<keyof T>) {
    if (defaults[field] === undefined) continue;
    Object.assign(context, { [field]: computed(() => unref(defaults[field]) ?? unref(inherited?.[field])) });
  }

  provide(key, context as T);
}
