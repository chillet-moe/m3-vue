import { useElementEnvironment } from '@/internal/elementEnvironment';
import { onUnmounted, toRef, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue';
import { lockPageScroll } from '@/internal/scrollLock/scrollLock';
import { useExitMotionCompletion } from './useExitMotionCompletion';

type DialogRef = Readonly<Ref<HTMLDialogElement | null | undefined>>;

export type UseNativeDialogOptions = {
  dialogRef: DialogRef;
  surfaceRef?: Readonly<Ref<HTMLElement | null | undefined>>;
  open: Ref<boolean>;
  exitElements?: () => readonly (HTMLElement | null | undefined)[];
  closeOnBackdrop?: MaybeRefOrGetter<boolean | undefined>;
  lockScroll?: MaybeRefOrGetter<boolean | undefined>;
  onCancel?: (event: Event) => void;
  onClose?: (returnValue: string, event: Event) => void;
  onClosed?: (returnValue: string) => void;
};

export function useNativeDialog(options: UseNativeDialogOptions) {
  let releaseScrollLock: (() => void) | undefined;

  const unlockScroll = () => {
    releaseScrollLock?.();
    releaseScrollLock = undefined;
  };

  const exitCompletion = useExitMotionCompletion<string, HTMLDialogElement>({
    rootRef: options.dialogRef,
    open: toRef(() => options.dialogRef.value?.open ?? false),
    ownedElements: () => [options.surfaceRef?.value, ...(options.exitElements?.() ?? [])],
    onComplete(returnValue) {
      unlockScroll();
      options.onClosed?.(returnValue);
    },
  });

  const showDialogElement = (dialog = options.dialogRef.value) => {
    if (!dialog?.isConnected || dialog.ownerDocument.defaultView?.closed) {
      return;
    }

    if (!dialog.open) {
      exitCompletion.cancel();
      dialog.showModal();
    }

    if (toValue(options.lockScroll) === false) {
      unlockScroll();
    } else {
      releaseScrollLock ??= lockPageScroll(dialog.ownerDocument);
    }
  };

  const closeDialogElement = (returnValue?: string) => {
    const dialog = options.dialogRef.value;

    if (!dialog || !dialog.open) {
      return;
    }

    dialog.close(returnValue);
  };

  let boundDocument: Document | undefined;
  useElementEnvironment(options.dialogRef, (document, dialog) => {
    if (boundDocument && boundDocument !== document && options.open.value && dialog.isConnected) {
      // Adoption removes native modal/top-layer membership, even if open remains set.
      dialog.removeAttribute('open');
      showDialogElement(dialog);
    }
    boundDocument = document;
    return unlockScroll;
  });

  watch(
    [options.dialogRef, options.open, () => toValue(options.lockScroll)],
    () => {
      if (options.open.value) {
        showDialogElement();
      } else {
        closeDialogElement();
      }
    },
    {
      immediate: true,
      flush: 'post',
    },
  );

  const onBeforeToggle = (event: ToggleEvent) => {
    const surface = options.surfaceRef ? options.surfaceRef.value : options.dialogRef.value;
    if (surface) {
      // Native focus restoration runs while the surface can still be painted for its exit.
      surface.inert = event.newState === 'closed';
    }
  };

  const onCancel = (event: Event) => {
    options.onCancel?.(event);
  };

  const onClose = (event: Event) => {
    const dialog = event.currentTarget as HTMLDialogElement;
    // A native close event can arrive after the dialog has already reopened.
    if (dialog.open || dialog !== options.dialogRef.value) return;

    const returnValue = dialog.returnValue;
    if (options.open.value) {
      options.open.value = false;
    }

    try {
      options.onClose?.(returnValue, event);
    } finally {
      if (!dialog.open) exitCompletion.begin(returnValue, dialog);
    }
  };

  const onBackdropClick = (event: MouseEvent) => {
    const dialog = options.dialogRef.value;
    if (!dialog || event.target !== dialog || toValue(options.closeOnBackdrop) === false) {
      return;
    }

    if (!options.surfaceRef) {
      // When the dialog is also the surface, clicks inside its padding target the dialog too.
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      if (event.clientX >= left && event.clientX < right && event.clientY >= top && event.clientY < bottom) {
        return;
      }
    }

    closeDialogElement();
  };

  const showModal = () => {
    options.open.value = true;
    showDialogElement();
  };

  const close = (returnValue?: string) => {
    options.open.value = false;
    closeDialogElement(returnValue);
  };

  onUnmounted(unlockScroll);

  return {
    showModal,
    close,
    onBeforeToggle,
    onCancel,
    onClose,
    onBackdropClick,
  };
}

export type UseNativeDialogReturn = ReturnType<typeof useNativeDialog>;
