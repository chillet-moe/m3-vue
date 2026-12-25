import { computed, inject, isRef, provide, unref, type App, type InjectionKey } from 'vue';

/** Preserve composition state and resolve reactive overrides before the local preset and parent. */
export function provideDefaultsGroup<T extends object>(
  app: App | undefined,
  key: InjectionKey<T>,
  defaults: T | undefined,
  preset?: T,
) {
  if (!defaults && !preset) return;

  const parent = app ? undefined : inject(key, undefined);
  const context = { ...parent };
  for (const field of Object.keys({ ...preset, ...defaults }) as Array<keyof T>) {
    const value = defaults?.[field] ?? preset?.[field];
    if (value === undefined) continue;

    const resolved = isRef(value)
      ? computed(() => unref(defaults?.[field]) ?? unref(preset?.[field]) ?? unref(parent?.[field]))
      : value;
    Object.assign(context, { [field]: resolved });
  }

  if (app) app.provide(key, context as T);
  else provide(key, context as T);
}
