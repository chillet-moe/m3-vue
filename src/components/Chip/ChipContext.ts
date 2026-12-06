import type { InjectionKey, MaybeRef } from 'vue';
import type { TextFieldSize } from '../TextField';

export const chipSizeContextKey: InjectionKey<MaybeRef<TextFieldSize | undefined>> = Symbol('ChipSize');
