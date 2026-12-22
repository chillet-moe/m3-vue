// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, onMounted, ref } from 'vue';
import Slider from './Slider.vue';

function createRect(rect: Partial<DOMRect> = {}): DOMRect {
  return {
    x: rect.x ?? 0,
    y: rect.y ?? 0,
    width: rect.width ?? 0,
    height: rect.height ?? 0,
    top: rect.top ?? 0,
    right: rect.right ?? 0,
    bottom: rect.bottom ?? 0,
    left: rect.left ?? 0,
    toJSON: () => ({}),
  } as DOMRect;
}

function createPointerEvent(
  type: string,
  init: EventInit & { clientX?: number; clientY?: number; pointerId?: number } = {},
): Event {
  const event = new Event(type, init);
  Object.defineProperties(event, {
    clientX: { configurable: true, value: init.clientX ?? 0 },
    clientY: { configurable: true, value: init.clientY ?? 0 },
    pointerId: { configurable: true, value: init.pointerId ?? 1 },
  });
  return event;
}

function setSliderClientSize(slider: HTMLDivElement, { width, height }: { width: number; height: number }) {
  Object.defineProperties(slider, {
    clientWidth: { configurable: true, value: width },
    clientHeight: { configurable: true, value: height },
  });
}

function getDisplayedPercent(slider: Element): string {
  const handle = slider.querySelector('[data-part="handle"]') as HTMLElement | null;
  expect(handle).not.toBeNull();
  return handle!.style.getPropertyValue('--percent');
}

async function setSliderInputValue(input: HTMLInputElement, value: number) {
  input.value = `${value}`;
  Object.defineProperty(input, 'valueAsNumber', {
    configurable: true,
    value,
  });
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await nextTick();
}

async function pressSliderKey(input: HTMLInputElement, key: string) {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key });
  input.dispatchEvent(event);
  await nextTick();
  return event;
}

function mockAnimationFrame(view: Window = window) {
  let requestId = 0;
  const callbacks = new Map<number, FrameRequestCallback>();

  vi.spyOn(view, 'requestAnimationFrame').mockImplementation((callback) => {
    requestId += 1;
    callbacks.set(requestId, callback);
    return requestId;
  });

  vi.spyOn(view, 'cancelAnimationFrame').mockImplementation((id) => {
    callbacks.delete(id);
  });

  return {
    flush(timestamp: number) {
      const pendingCallbacks = [...callbacks.values()];
      callbacks.clear();
      for (const callback of pendingCallbacks) {
        callback(timestamp);
      }
    },
  };
}

describe('Slider', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('continues a value animation on the destination window after adoption', async () => {
    const sourceRaf = mockAnimationFrame();
    const frame = document.createElement('iframe');
    const container = document.createElement('div');
    document.body.append(frame, container);
    const destination = frame.contentDocument!;
    const destinationRaf = mockAnimationFrame(destination.defaultView!);
    const value = ref(0);
    const app = createApp(() => h(Slider, { value: value.value, min: 0, max: 10, step: 1 }));
    app.mount(container);

    try {
      value.value = 10;
      await nextTick();
      sourceRaf.flush(16);
      const beforeMove = Number(getDisplayedPercent(container));
      expect(beforeMove).toBeGreaterThan(0);
      expect(beforeMove).toBeLessThan(1);

      destination.body.append(container);
      await Promise.resolve();
      sourceRaf.flush(32);
      expect(Number(getDisplayedPercent(container))).toBe(beforeMove);

      destinationRaf.flush(16);
      const afterMove = Number(getDisplayedPercent(container));
      expect(afterMove).toBeGreaterThan(beforeMove);
      expect(afterMove).toBeLessThan(1);
    } finally {
      app.unmount();
      frame.remove();
    }
  });

  it('keeps both stop layers aligned when the stops and range change', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const stops = ref([-1, 0, 3, 3, 10, 15]);
    const maximum = ref(10);
    const app = createApp(() =>
      h(Slider, { value: 5, min: 0, max: maximum.value, step: 1, stopIndicators: stops.value }),
    );
    app.mount(container);

    const positions = () =>
      Array.from(container.querySelectorAll('.m3-slider-stop-indicator-container'), (layer) =>
        Array.from(layer.querySelectorAll<HTMLElement>('.m3-slider-stop-indicator'), (stop) =>
          stop.style.getPropertyValue('--percent'),
        ),
      );

    try {
      expect(positions()).toEqual([
        ['0', '0.3', '0.3', '1'],
        ['0', '0.3', '0.3', '1'],
      ]);

      stops.value[2] = 4;
      maximum.value = 8;
      await nextTick();
      expect(positions()).toEqual([
        ['0', '0.5', '0.375'],
        ['0', '0.5', '0.375'],
      ]);

      stops.value = [];
      await nextTick();
      expect(positions()).toEqual([]);
    } finally {
      app.unmount();
    }
  });

  it('starts restored stop layers at the current animated position', async () => {
    const raf = mockAnimationFrame();
    const container = document.createElement('div');
    document.body.append(container);
    const value = ref(0);
    const stops = ref([2, 8]);
    const app = createApp(() =>
      h(Slider, { value: value.value, min: 0, max: 10, step: 1, stopIndicators: stops.value }),
    );
    app.mount(container);

    const layerPositions = () =>
      Array.from(container.querySelectorAll<HTMLElement>('.m3-slider-stop-indicator-container'), (layer) =>
        layer.style.getPropertyValue('--percent'),
      );

    try {
      stops.value = [];
      value.value = 8;
      await nextTick();
      raf.flush(16);
      const position = getDisplayedPercent(container);
      expect(Number(position)).toBeGreaterThan(0);
      expect(Number(position)).toBeLessThan(0.8);
      expect(layerPositions()).toEqual([]);

      stops.value = [1, 4, 7];
      await nextTick();
      await nextTick();
      expect(layerPositions()).toEqual([position, position]);

      raf.flush(32);
      const nextPosition = getDisplayedPercent(container);
      expect(Number(nextPosition)).toBeGreaterThan(Number(position));
      expect(layerPositions()).toEqual([nextPosition, nextPosition]);
    } finally {
      app.unmount();
    }
  });

  it('keeps the displayed percent bounded during delayed animation frames', async () => {
    const raf = mockAnimationFrame();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const currentValue = ref(0);
    const app = createApp({
      setup() {
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const slider = container.firstElementChild as HTMLDivElement | null;
    expect(slider).not.toBeNull();

    currentValue.value = 10;
    await nextTick();

    for (let index = 1; index <= 80; index += 1) {
      raf.flush(index * 50);
      await nextTick();

      const percent = Number(getDisplayedPercent(slider!));
      expect(Number.isFinite(percent)).toBe(true);
      expect(percent).toBeGreaterThanOrEqual(0);
      expect(percent).toBeLessThanOrEqual(1);
    }

    expect(Number(getDisplayedPercent(slider!))).toBeCloseTo(1, 3);

    app.unmount();
  });

  it('animates direct input changes when pointer dragging has not started', async () => {
    const raf = mockAnimationFrame();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const currentValue = ref(0);
    const app = createApp({
      setup() {
        return () =>
          h(Slider, {
            min: 0,
            max: 5000,
            step: 1,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const slider = container.firstElementChild as HTMLDivElement | null;
    const input = container.querySelector('input') as HTMLInputElement | null;
    expect(slider).not.toBeNull();
    expect(input).not.toBeNull();

    await setSliderInputValue(input!, 2500);

    expect(getDisplayedPercent(slider!)).toBe('0');

    raf.flush(16);
    await nextTick();

    const percentAfterFirstFrame = Number(getDisplayedPercent(slider!));
    expect(percentAfterFirstFrame).toBeGreaterThan(0);
    expect(percentAfterFirstFrame).toBeLessThan(0.5);

    for (let index = 2; index <= 80; index += 1) {
      raf.flush(index * 16);
      await nextTick();
    }

    expect(Number(getDisplayedPercent(slider!))).toBeCloseTo(0.5, 3);

    app.unmount();
  });

  it.each([undefined, 'input'] as const)('tracks the drag immediately with updateOn=%s', async (updateOn) => {
    const raf = mockAnimationFrame();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const updates: number[] = [];
    const app = createApp(() =>
      h(Slider, {
        min: 0,
        max: 100,
        step: 10,
        updateOn,
        value: 0,
        'onUpdate:value': (next: number) => updates.push(next),
      }),
    );
    app.mount(container);
    await nextTick();

    const slider = container.firstElementChild!;
    const input = container.querySelector('input')!;
    input.dispatchEvent(createPointerEvent('pointerdown', { bubbles: true, clientX: 100 }));
    window.dispatchEvent(createPointerEvent('pointermove', { clientX: 110 }));
    await setSliderInputValue(input, 48);
    await setSliderInputValue(input, 51);

    expect(getDisplayedPercent(slider)).toBe('0.5');
    expect(input.getAttribute('aria-valuenow')).toBe('50');
    expect(slider.querySelector('[data-part="value-indicator-text"]')?.textContent).toBe('50');
    expect(updates).toEqual(updateOn === 'input' ? [50] : []);

    raf.flush(16);
    await nextTick();
    expect(getDisplayedPercent(slider)).toBe('0.5');

    await setSliderInputValue(input, 62);
    window.dispatchEvent(createPointerEvent('pointerup'));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(updates).toEqual(updateOn === 'input' ? [50, 60] : [60]);

    app.unmount();
  });

  it('only consumes wheel events when explicitly enabled and not disabled', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const wheel = ref<boolean | undefined>(undefined);
    const disabled = ref(false);
    const currentValue = ref(50);
    const update = vi.fn((nextValue: number) => {
      currentValue.value = nextValue;
    });
    const app = createApp(() =>
      h(Slider, {
        min: 0,
        max: 100,
        step: 1,
        wheelStep: 10,
        wheel: wheel.value,
        disabled: disabled.value,
        value: currentValue.value,
        'onUpdate:value': update,
      }),
    );
    app.mount(container);
    await nextTick();
    const input = container.querySelector('input')!;
    const dispatchWheel = (deltaY = -1) => {
      const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY });
      input.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(dispatchWheel()).toBe(false);
    expect(update).not.toHaveBeenCalled();
    wheel.value = true;
    await nextTick();
    expect(dispatchWheel()).toBe(true);
    expect(currentValue.value).toBe(60);
    await nextTick();
    expect(dispatchWheel(0)).toBe(false);
    disabled.value = true;
    await nextTick();
    expect(dispatchWheel()).toBe(false);
    disabled.value = false;
    wheel.value = false;
    await nextTick();
    expect(dispatchWheel()).toBe(false);
    expect(update).toHaveBeenCalledTimes(1);
    app.unmount();
  });

  it('animates wheel-triggered value changes when pointer dragging has not started', async () => {
    const raf = mockAnimationFrame();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const currentValue = ref(0);
    const app = createApp({
      setup() {
        return () =>
          h(Slider, {
            wheel: true,
            min: 0,
            max: 10,
            step: 1,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const slider = container.firstElementChild as HTMLDivElement | null;
    const input = container.querySelector('input') as HTMLInputElement | null;
    expect(slider).not.toBeNull();
    expect(input).not.toBeNull();

    input!.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -100 }));
    await nextTick();

    expect(getDisplayedPercent(slider!)).toBe('0');

    raf.flush(16);
    await nextTick();

    const percentAfterFirstFrame = Number(getDisplayedPercent(slider!));
    expect(percentAfterFirstFrame).toBeGreaterThan(0);
    expect(percentAfterFirstFrame).toBeLessThan(0.1);

    for (let index = 2; index <= 80; index += 1) {
      raf.flush(index * 16);
      await nextTick();
    }

    expect(Number(getDisplayedPercent(slider!))).toBeCloseTo(0.1, 3);

    app.unmount();
  });

  it('makes constrained endpoints reachable through input, keyboard, and wheel interaction', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const currentValue = ref(1750);
    const app = createApp({
      setup() {
        return () =>
          h(Slider, {
            wheel: true,
            min: 5,
            max: 1800,
            step: 50,
            lowerLimit: 300,
            upperLimit: 4000,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const input = container.querySelector('input') as HTMLInputElement | null;
    const valueIndicatorText = container.querySelector('[data-part="value-indicator-text"]');
    expect(input).not.toBeNull();
    expect(valueIndicatorText).not.toBeNull();
    expect(input!.step).toBe('any');
    expect(input!.getAttribute('aria-valuemin')).toBe('300');
    expect(input!.getAttribute('aria-valuemax')).toBe('1800');

    await setSliderInputValue(input!, 1799);
    expect(valueIndicatorText!.textContent).toBe('1800');
    input!.dispatchEvent(new Event('change', { bubbles: true }));
    await nextTick();
    expect(currentValue.value).toBe(1800);

    currentValue.value = 1750;
    await nextTick();
    const endEvent = await pressSliderKey(input!, 'End');
    expect(endEvent.defaultPrevented).toBe(true);
    expect(currentValue.value).toBe(1800);

    await pressSliderKey(input!, 'ArrowLeft');
    expect(currentValue.value).toBe(1750);
    await pressSliderKey(input!, 'ArrowRight');
    expect(currentValue.value).toBe(1800);

    currentValue.value = 1750;
    await nextTick();
    input!.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -100 }));
    await nextTick();
    expect(currentValue.value).toBe(1800);

    const homeEvent = await pressSliderKey(input!, 'Home');
    expect(homeEvent.defaultPrevented).toBe(true);
    expect(currentValue.value).toBe(300);

    app.unmount();
  });

  it('preserves external off-step values until the slider is operated', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const currentValue = ref(333);
    const app = createApp({
      setup() {
        return () =>
          h(Slider, {
            wheel: true,
            min: 5,
            max: 1800,
            step: 50,
            wheelStep: 10,
            lowerLimit: 300,
            upperLimit: 4000,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const input = container.querySelector('input') as HTMLInputElement | null;
    const valueIndicatorText = container.querySelector('[data-part="value-indicator-text"]');
    expect(input).not.toBeNull();
    expect(valueIndicatorText).not.toBeNull();
    expect(input!.value).toBe('333');
    expect(valueIndicatorText!.textContent).toBe('333');

    currentValue.value = 337;
    await nextTick();
    expect(input!.value).toBe('337');
    expect(valueIndicatorText!.textContent).toBe('337');

    input!.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -100 }));
    await nextTick();
    expect(currentValue.value).toBe(340);

    currentValue.value = 333;
    await nextTick();
    await pressSliderKey(input!, 'ArrowRight');
    expect(currentValue.value).toBe(350);

    await setSliderInputValue(input!, 326);
    expect(input!.value).toBe('350');

    app.unmount();
  });

  it('uses the wheel event modifier instead of global keyboard listeners', async () => {
    const addDocumentEventListener = vi.spyOn(document, 'addEventListener');
    const container = document.createElement('div');
    document.body.appendChild(container);
    const currentValue = ref(0);
    const app = createApp({
      setup() {
        return () =>
          h(Slider, {
            wheel: true,
            min: 0,
            max: 100,
            step: 1,
            wheelStep: 10,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();
    const input = container.querySelector('input')!;

    input.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -1 }));
    await nextTick();
    expect(currentValue.value).toBe(10);

    input.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -1, altKey: true }));
    await nextTick();
    expect(currentValue.value).toBe(11);
    expect(
      addDocumentEventListener.mock.calls.filter(([type]) =>
        ['mousedown', 'mouseup', 'keydown', 'keyup'].includes(type),
      ),
    ).toHaveLength(0);

    app.unmount();
  });

  it.each([
    { vertical: false, direction: 'ltr' as const, key: 'ArrowRight', expected: 550 },
    { vertical: false, direction: 'rtl' as const, key: 'ArrowRight', expected: 450 },
    { vertical: true, direction: 'ltr' as const, key: 'ArrowUp', expected: 450 },
    { vertical: true, direction: 'rtl' as const, key: 'ArrowUp', expected: 550 },
  ])('preserves native arrow direction for $direction/$vertical with $key', async (testCase) => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const currentValue = ref(500);
    const app = createApp({
      setup() {
        return () =>
          h(Slider, {
            wheel: true,
            min: 300,
            max: 1800,
            step: 50,
            vertical: testCase.vertical,
            direction: testCase.direction,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const input = container.querySelector('input') as HTMLInputElement | null;
    expect(input).not.toBeNull();

    const keyEvent = await pressSliderKey(input!, testCase.key);
    expect(keyEvent.defaultPrevented).toBe(true);
    expect(currentValue.value).toBe(testCase.expected);

    app.unmount();
  });

  it('treats a shortened final interval as an adjacent step', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const currentValue = ref(90);
    const app = createApp({
      setup() {
        return () =>
          h(Slider, {
            min: 0,
            max: 100,
            step: 30,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const input = container.querySelector('input') as HTMLInputElement | null;
    expect(input).not.toBeNull();

    await pressSliderKey(input!, 'ArrowRight');
    expect(currentValue.value).toBe(100);
    await pressSliderKey(input!, 'ArrowLeft');
    expect(currentValue.value).toBe(90);

    await setSliderInputValue(input!, 96);
    expect(input!.value).toBe('100');

    app.unmount();
  });

  it('publishes the slider padding-box inline size for transform-based animation', async () => {
    let resizeCallback: ResizeObserverCallback | null = null;
    const observe = vi.fn();
    const disconnect = vi.fn();

    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          resizeCallback = callback;
        }

        observe = observe;
        disconnect = disconnect;
      },
    );

    const container = document.createElement('div');
    document.body.appendChild(container);

    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(256);
    const vertical = ref(false);
    let mountMeasurements: { size: string; percent: string } | undefined;
    const app = createApp({
      setup() {
        onMounted(() => {
          const slider = container.firstElementChild as HTMLDivElement;
          mountMeasurements = {
            size: slider.style.getPropertyValue('--slider-inline-size'),
            percent: getDisplayedPercent(slider),
          };
        });
        return () =>
          h(Slider, {
            vertical: vertical.value,
            min: 0,
            max: 10,
            step: 1,
            value: 3,
          });
      },
    });

    app.mount(container);
    await nextTick();

    const slider = container.firstElementChild as HTMLDivElement | null;
    expect(slider).not.toBeNull();
    expect(resizeCallback).not.toBeNull();
    expect(mountMeasurements).toEqual({ size: '256px', percent: '0.3' });

    setSliderClientSize(slider!, { width: 256, height: 96 });
    resizeCallback!(
      [{ contentRect: createRect({ width: 240, height: 80 }) } as ResizeObserverEntry],
      {} as ResizeObserver,
    );
    expect(slider!.style.getPropertyValue('--slider-inline-size')).toBe('256px');

    vertical.value = true;
    await nextTick();

    setSliderClientSize(slider!, { width: 256, height: 96 });
    resizeCallback!(
      [{ contentRect: createRect({ width: 240, height: 80 }) } as ResizeObserverEntry],
      {} as ResizeObserver,
    );
    expect(slider!.style.getPropertyValue('--slider-inline-size')).toBe('96px');
    expect(observe.mock.calls).toEqual([[slider]]);

    app.unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('removes an open value indicator when the prop is disabled', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const currentValue = ref(2);
    const valueIndicator = ref(true);
    const app = createApp({
      setup() {
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            valueIndicator: valueIndicator.value,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const input = container.querySelector('input');
    const handle = container.querySelector('[data-value-indicator-anchor="true"]');
    const indicator = container.querySelector('[data-value-indicator="true"]') as HTMLDivElement | null;

    expect(input).not.toBeNull();
    expect(handle).not.toBeNull();
    expect(indicator).not.toBeNull();

    Object.defineProperty(handle!, 'getBoundingClientRect', {
      configurable: true,
      value: () => createRect({ top: 120, bottom: 152, left: 220, right: 224, width: 4, height: 32 }),
    });
    Object.defineProperty(indicator!, 'getBoundingClientRect', {
      configurable: true,
      value: () => createRect({ width: 48, height: 32 }),
    });

    input!.dispatchEvent(new Event('pointerenter', { bubbles: true }));
    await nextTick();
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

    expect(indicator!.dataset.vttOpen).toBe('1');

    valueIndicator.value = false;
    await nextTick();

    expect(container.querySelector('[data-value-indicator="true"]')).toBeNull();
    expect(input!.getAttribute('aria-expanded')).toBeNull();

    app.unmount();
  });

  it('uses a manual popover for the value indicator without anchor positioning', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const app = createApp({
      setup() {
        const currentValue = ref(2);
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const input = container.querySelector('input');
    const handle = container.querySelector('[data-value-indicator-anchor="true"]');
    const indicator = container.querySelector('[data-value-indicator="true"]') as HTMLDivElement | null;

    expect(input).not.toBeNull();
    expect(handle).not.toBeNull();
    expect(indicator).not.toBeNull();
    expect(indicator?.getAttribute('role')).toBe('tooltip');
    expect(input?.getAttribute('aria-controls')).toBe(indicator?.id ?? null);
    expect(input?.getAttribute('aria-expanded')).toBe('false');
    expect(input?.getAttribute('aria-haspopup')).toBe('true');
    expect(indicator!.getAttribute('popover')).toBe('manual');
    expect(indicator!.classList.contains('vtt-popover')).toBe(true);
    expect(indicator!.dataset.valueIndicatorPlacement).toBe('top');

    Object.defineProperty(handle!, 'getBoundingClientRect', {
      configurable: true,
      value: () => createRect({ top: 120, bottom: 152, left: 220, right: 224, width: 4, height: 32 }),
    });
    Object.defineProperty(indicator!, 'getBoundingClientRect', {
      configurable: true,
      value: () => createRect({ width: 48, height: 32 }),
    });

    const slider = container.querySelector<HTMLElement>('[data-scope="slider"][data-part="root"]')!;
    vi.spyOn(slider, 'getBoundingClientRect').mockReturnValue(
      createRect({ left: 200, top: 120, width: 160, height: 32 }),
    );
    input!.dispatchEvent(new Event('pointerenter', { bubbles: true }));
    await nextTick();
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

    expect(indicator!.dataset.vttOpen).toBe('1');
    expect(input?.getAttribute('aria-expanded')).toBe('true');
    expect(slider.style.getPropertyValue('--_slider-viewport-left')).toBe('200px');
    expect(slider.style.getPropertyValue('--_slider-viewport-top')).toBe('120px');

    input!.dispatchEvent(new Event('pointerleave', { bubbles: true }));
    await nextTick();

    expect(indicator!.dataset.vttOpen).toBe('0');
    expect(input?.getAttribute('aria-expanded')).toBe('false');

    app.unmount();
  });

  it('does not read value indicator layout on animated frames', async () => {
    const raf = mockAnimationFrame();
    const container = document.createElement('div');
    document.body.appendChild(container);

    const currentValue = ref(0);
    const app = createApp({
      setup() {
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const input = container.querySelector('input');
    const handle = container.querySelector('[data-value-indicator-anchor="true"]');
    const indicator = container.querySelector('[data-value-indicator="true"]') as HTMLDivElement | null;

    expect(input).not.toBeNull();
    expect(handle).not.toBeNull();
    expect(indicator).not.toBeNull();

    const handleRect = vi.fn(() => createRect({ top: 120, bottom: 152, left: 220, right: 224, width: 4, height: 32 }));
    const indicatorRect = vi.fn(() =>
      createRect({ top: 78, bottom: 110, left: 198, right: 246, width: 48, height: 32 }),
    );

    Object.defineProperty(handle!, 'getBoundingClientRect', {
      configurable: true,
      value: handleRect,
    });
    Object.defineProperty(indicator!, 'getBoundingClientRect', {
      configurable: true,
      value: indicatorRect,
    });

    input!.dispatchEvent(new Event('pointerenter', { bubbles: true }));
    await nextTick();
    raf.flush(16);
    await nextTick();

    expect(handleRect).not.toHaveBeenCalled();
    expect(indicatorRect).not.toHaveBeenCalled();

    currentValue.value = 10;
    await nextTick();

    raf.flush(32);
    await nextTick();

    expect(handleRect).not.toHaveBeenCalled();
    expect(indicatorRect).not.toHaveBeenCalled();

    app.unmount();
  });

  it('hides the value indicator after dragging ends outside the slider', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const app = createApp({
      setup() {
        const currentValue = ref(2);
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const input = container.querySelector('input');
    const handle = container.querySelector('[data-value-indicator-anchor="true"]');
    const indicator = container.querySelector('[data-value-indicator="true"]') as HTMLDivElement | null;

    expect(input).not.toBeNull();
    expect(handle).not.toBeNull();
    expect(indicator).not.toBeNull();

    Object.defineProperty(input!, 'getBoundingClientRect', {
      configurable: true,
      value: () => createRect({ top: 100, right: 260, bottom: 140, left: 100, width: 160, height: 40 }),
    });
    Object.defineProperty(handle!, 'getBoundingClientRect', {
      configurable: true,
      value: () => createRect({ top: 104, bottom: 136, left: 176, right: 180, width: 4, height: 32 }),
    });
    Object.defineProperty(indicator!, 'getBoundingClientRect', {
      configurable: true,
      value: () => createRect({ width: 48, height: 32 }),
    });

    input!.dispatchEvent(new Event('pointerenter', { bubbles: true }));
    input!.dispatchEvent(createPointerEvent('pointerdown', { bubbles: true, clientX: 180, clientY: 120 }));
    await nextTick();
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

    expect(indicator!.dataset.vttOpen).toBe('1');

    window.dispatchEvent(createPointerEvent('pointerup', { clientX: 320, clientY: 220 }));
    await nextTick();

    expect(indicator!.dataset.vttOpen).toBe('0');

    app.unmount();
  });

  it('hides the value indicator after dragging ends and the pointer leaves the slider', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const app = createApp({
      setup() {
        const currentValue = ref(2);
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const input = container.querySelector('input');
    const handle = container.querySelector('[data-value-indicator-anchor="true"]');
    const indicator = container.querySelector('[data-value-indicator="true"]') as HTMLDivElement | null;

    expect(input).not.toBeNull();
    expect(handle).not.toBeNull();
    expect(indicator).not.toBeNull();

    Object.defineProperty(input!, 'getBoundingClientRect', {
      configurable: true,
      value: () => createRect({ top: 100, right: 260, bottom: 140, left: 100, width: 160, height: 40 }),
    });
    Object.defineProperty(handle!, 'getBoundingClientRect', {
      configurable: true,
      value: () => createRect({ top: 104, bottom: 136, left: 176, right: 180, width: 4, height: 32 }),
    });
    Object.defineProperty(indicator!, 'getBoundingClientRect', {
      configurable: true,
      value: () => createRect({ width: 48, height: 32 }),
    });

    input!.dispatchEvent(new Event('pointerenter', { bubbles: true }));
    input!.dispatchEvent(createPointerEvent('pointerdown', { bubbles: true, clientX: 180, clientY: 120 }));
    await nextTick();
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

    expect(indicator!.dataset.vttOpen).toBe('1');

    window.dispatchEvent(createPointerEvent('pointerup', { clientX: 180, clientY: 120 }));
    await nextTick();

    expect(indicator!.dataset.vttOpen).toBe('1');

    window.dispatchEvent(createPointerEvent('pointermove', { clientX: 320, clientY: 220 }));
    await nextTick();

    expect(indicator!.dataset.vttOpen).toBe('0');

    app.unmount();
  });

  it('only listens for window pointer movement while hover or drag tracking is active', async () => {
    const addEventListener = vi.spyOn(window, 'addEventListener');
    const removeEventListener = vi.spyOn(window, 'removeEventListener');
    const container = document.createElement('div');
    document.body.appendChild(container);

    const app = createApp({
      setup() {
        const currentValue = ref(2);
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const input = container.querySelector('input');
    expect(input).not.toBeNull();
    expect(addEventListener.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(0);

    input!.dispatchEvent(new Event('pointerenter', { bubbles: true }));
    expect(addEventListener.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(1);

    input!.dispatchEvent(new Event('pointerleave', { bubbles: true }));
    expect(removeEventListener.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(1);

    input!.dispatchEvent(
      createPointerEvent('pointerdown', { bubbles: true, clientX: 180, clientY: 120, pointerId: 7 }),
    );
    expect(addEventListener.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(2);
    expect(addEventListener.mock.calls.filter(([type]) => type === 'pointerup')).toHaveLength(1);
    expect(addEventListener.mock.calls.filter(([type]) => type === 'pointercancel')).toHaveLength(1);

    window.dispatchEvent(createPointerEvent('pointerup', { clientX: 180, clientY: 120, pointerId: 7 }));
    expect(removeEventListener.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(2);
    expect(removeEventListener.mock.calls.filter(([type]) => type === 'pointerup')).toHaveLength(1);
    expect(removeEventListener.mock.calls.filter(([type]) => type === 'pointercancel')).toHaveLength(1);

    app.unmount();
  });

  it('only listens for viewport changes while the value indicator is visible', async () => {
    const addEventListener = vi.spyOn(window, 'addEventListener');
    const removeEventListener = vi.spyOn(window, 'removeEventListener');
    const container = document.createElement('div');
    document.body.appendChild(container);
    const app = createApp({
      setup: () => () => h(Slider, { min: 0, max: 10, step: 1, value: 2 }),
    });

    app.mount(container);
    await nextTick();
    const input = container.querySelector('input')!;

    expect(addEventListener.mock.calls.filter(([type]) => type === 'scroll' || type === 'resize')).toHaveLength(0);

    input.dispatchEvent(new Event('pointerenter', { bubbles: true }));
    await nextTick();
    expect(addEventListener.mock.calls.filter(([type]) => type === 'scroll' || type === 'resize')).toHaveLength(2);

    input.dispatchEvent(new Event('pointerleave', { bubbles: true }));
    await nextTick();
    expect(removeEventListener.mock.calls.filter(([type]) => type === 'scroll' || type === 'resize')).toHaveLength(2);

    app.unmount();
  });

  it('does not keep the value indicator open from pointer-induced focus after dragging', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const app = createApp({
      setup() {
        const currentValue = ref(2);
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const input = container.querySelector('input');
    const handle = container.querySelector('[data-value-indicator-anchor="true"]');
    const indicator = container.querySelector('[data-value-indicator="true"]') as HTMLDivElement | null;

    expect(input).not.toBeNull();
    expect(handle).not.toBeNull();
    expect(indicator).not.toBeNull();

    let focusVisible = true;
    const originalMatches = input!.matches.bind(input!);
    Object.defineProperty(input!, 'matches', {
      configurable: true,
      value: (selector: string) => {
        if (selector === ':focus-visible') {
          return focusVisible;
        }
        return originalMatches(selector);
      },
    });

    Object.defineProperty(input!, 'getBoundingClientRect', {
      configurable: true,
      value: () => createRect({ top: 100, right: 260, bottom: 140, left: 100, width: 160, height: 40 }),
    });
    Object.defineProperty(handle!, 'getBoundingClientRect', {
      configurable: true,
      value: () => createRect({ top: 104, bottom: 136, left: 176, right: 180, width: 4, height: 32 }),
    });
    Object.defineProperty(indicator!, 'getBoundingClientRect', {
      configurable: true,
      value: () => createRect({ width: 48, height: 32 }),
    });

    input!.dispatchEvent(new Event('focus', { bubbles: true }));
    await nextTick();
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

    expect(indicator!.dataset.vttOpen).toBe('1');

    focusVisible = false;
    input!.dispatchEvent(new Event('pointerenter', { bubbles: true }));
    input!.dispatchEvent(createPointerEvent('pointerdown', { bubbles: true, clientX: 180, clientY: 120 }));
    await nextTick();
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));

    window.dispatchEvent(createPointerEvent('pointerup', { clientX: 180, clientY: 120 }));
    window.dispatchEvent(createPointerEvent('pointermove', { clientX: 320, clientY: 220 }));
    await nextTick();

    expect(indicator!.dataset.vttOpen).toBe('0');

    app.unmount();
  });

  it('defaults the vertical value indicator placement to end even in rtl', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const app = createApp({
      setup() {
        const currentValue = ref(2);
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            vertical: true,
            direction: 'rtl',
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();
    await new Promise<void>((resolve) => window.setTimeout(resolve, 0));

    const indicator = container.querySelector('[data-value-indicator="true"]') as HTMLDivElement | null;

    expect(indicator).not.toBeNull();
    expect(indicator!.dataset.valueIndicatorPlacement).toBe('end');
    app.unmount();
  });

  it('marks the slider as value dragging only after pointer dragging starts', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const app = createApp({
      setup() {
        const currentValue = ref(2);
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    const slider = container.firstElementChild as HTMLDivElement | null;
    const input = container.querySelector('input');

    expect(slider).not.toBeNull();
    expect(input).not.toBeNull();

    input!.dispatchEvent(
      createPointerEvent('pointerdown', { bubbles: true, clientX: 180, clientY: 120, pointerId: 7 }),
    );
    await nextTick();

    expect(slider!.classList.contains('m3-slider-value-dragging')).toBe(false);

    window.dispatchEvent(createPointerEvent('pointermove', { clientX: 186, clientY: 120, pointerId: 7 }));
    await nextTick();

    expect(slider!.classList.contains('m3-slider-value-dragging')).toBe(true);

    window.dispatchEvent(createPointerEvent('pointerup', { clientX: 186, clientY: 120, pointerId: 7 }));
    await nextTick();

    expect(slider!.classList.contains('m3-slider-value-dragging')).toBe(false);

    app.unmount();
  });

  it('offsets vertical start placement toward inline start', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const app = createApp({
      setup() {
        const currentValue = ref(2);
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            vertical: true,
            valueIndicatorPlacement: 'start',
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();
    await new Promise<void>((resolve) => window.setTimeout(resolve, 0));

    const indicator = container.querySelector('[data-value-indicator="true"]') as HTMLDivElement | null;

    expect(indicator).not.toBeNull();
    expect(indicator!.dataset.valueIndicatorPlacement).toBe('start');

    app.unmount();
  });

  it('only renders inset icons for medium and larger sliders', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const app = createApp({
      setup() {
        const currentValue = ref(2);
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            size: 'small',
            appearance: 'expressive',
            startIcon: 'radio_button_unchecked',
            endIcon: 'square',
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);
    await nextTick();

    expect(container.querySelector('[data-inset-icon="start"]')).toBeNull();
    expect(container.querySelector('[data-inset-icon="end"]')).toBeNull();

    app.unmount();
  });

  it('moves the start inset icon to the opposite side when the active segment is too short', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const app = createApp({
      setup() {
        const currentValue = ref(2);
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            appearance: 'expressive',
            startIcon: 'radio_button_unchecked',
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);

    const slider = container.firstElementChild as HTMLDivElement | null;
    const input = container.querySelector('input') as HTMLInputElement | null;

    expect(slider).not.toBeNull();
    expect(input).not.toBeNull();

    setSliderClientSize(slider!, { width: 120, height: 52 });
    await setSliderInputValue(input!, 3);

    const startInsetIcon = container.querySelector('[data-inset-icon="start"]') as HTMLElement | null;
    expect(startInsetIcon).not.toBeNull();
    expect(startInsetIcon!.classList.contains('m3-slider-inset-icon-flipped')).toBe(true);
    expect(startInsetIcon!.classList.contains('m3-slider-inset-icon-on-inactive')).toBe(true);

    app.unmount();
  });

  it('moves the end inset icon to the active side when the inactive segment is too short', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const app = createApp({
      setup() {
        const currentValue = ref(6);
        return () =>
          h(Slider, {
            min: 0,
            max: 10,
            step: 1,
            appearance: 'expressive',
            endIcon: 'square',
            value: currentValue.value,
            'onUpdate:value': (nextValue: number) => {
              currentValue.value = nextValue;
            },
          });
      },
    });

    app.mount(container);

    const slider = container.firstElementChild as HTMLDivElement | null;
    const input = container.querySelector('input') as HTMLInputElement | null;

    expect(slider).not.toBeNull();
    expect(input).not.toBeNull();

    setSliderClientSize(slider!, { width: 120, height: 52 });
    await setSliderInputValue(input!, 7);

    const endInsetIcon = container.querySelector('[data-inset-icon="end"]') as HTMLElement | null;
    expect(endInsetIcon).not.toBeNull();
    expect(endInsetIcon!.classList.contains('m3-slider-inset-icon-flipped')).toBe(true);
    expect(endInsetIcon!.classList.contains('m3-slider-inset-icon-on-active')).toBe(true);

    app.unmount();
  });
});
