import type { InjectionKey, MaybeRef } from 'vue';
import type { ListItemProps } from './ListItem.vue';

export interface ListItemContext {
  size?: MaybeRef<ListItemProps['size']>;
  shape?: MaybeRef<ListItemProps['shape']>;
  appearance?: MaybeRef<ListItemProps['appearance']>;
}

export const listItemContextKey: InjectionKey<ListItemContext> = Symbol('ListItemContext');
