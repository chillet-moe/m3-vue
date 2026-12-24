import '@/styles/themes/default.css';
import '@/styles/theme.css';
import { createApp, h, nextTick } from 'vue';
import { Combobox } from '@/components/Combobox';
import { Select, type SelectListSlot, type SelectOption } from '@/components/Select';
import Renderer from 'benchmark-renderer';

const frame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const root = document.querySelector('main')!;
const countMounted = () => root.querySelectorAll('[role=option]').length;
const leading = ({ option }: { option: SelectOption }) =>
  h('span', {
    style: {
      backgroundColor: (option.value as number) % 2 ? '#2069af' : '#db6a23',
      display: 'block',
      width: '16px',
      height: '16px',
      borderRadius: '50%',
    },
  });

async function sample(
  count: number,
  scenario: 'mixed' | 'custom' | 'last' | 'plain',
  scrollFrames: number,
  scrollOnly = false,
  capture = false,
) {
  const options = Array.from({ length: count }, (_, value) => ({
    label: (value % 4 === 0 ? 'Signal ' : 'Net ') + value,
    value,
    supportingText:
      scenario !== 'plain' && scenario !== 'custom' && value % 5 === 0 ? 'Board connection ' + value : undefined,
  }));
  const parts = scenario === 'custom' ? { optionLeading: leading } : {};
  const slots = Renderer
    ? {
        ...parts,
        list: (list: SelectListSlot) => (list.entries.length ? h(Renderer!, { list }, parts) : h('div', 'No options')),
      }
    : parts;
  const props = { label: 'Network', options, modelValue: scenario === 'last' ? count - 1 : undefined };
  const app = createApp({ render: () => (scenario === 'last' ? h(Select, props, slots) : h(Combobox, props, slots)) });
  app.mount(root);
  try {
    await nextTick();
    const field = root.querySelector<HTMLInputElement>('[role=combobox]')!;
    const port = root.querySelector<HTMLElement>('[data-part=scrollport]')!;
    const key = (key: string) =>
      field.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    const type = (text: string) => {
      field.value = text;
      field.dispatchEvent(new InputEvent('input', { bubbles: true, data: text }));
    };
    const visible = (pos: number, total: number) => {
      const id = field.getAttribute('aria-activedescendant');
      const row = id && document.getElementById(id);
      if (
        !row ||
        Number(row.getAttribute('aria-posinset')) !== pos ||
        Number(row.getAttribute('aria-setsize')) !== total
      )
        return false;
      const a = row.getBoundingClientRect(),
        b = port.getBoundingClientRect();
      return a.height > 0 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
    };
    // Start in a fresh task after paint. Check the rendered target after each subsequent frame.
    async function time(action: () => void, pos: number, total = count) {
      await frame();
      await delay(0);
      const start = performance.now();
      action();
      await nextTick();
      const flush = performance.now() - start;
      do {
        await frame();
        await delay(0);
        if (visible(pos, total)) return { flush, frame: performance.now() - start };
      } while (performance.now() - start < 5000);
      throw Error(
        JSON.stringify({
          count,
          scenario,
          pos,
          total,
          top: port.scrollTop,
          height: port.scrollHeight,
          rows: countMounted(),
          id: field.getAttribute('aria-activedescendant'),
          value: field.value,
          first: root.querySelector('[role=option]')?.outerHTML.slice(0, 230),
        }),
      );
    }
    const open = await time(() => field.click(), scenario === 'last' ? count : 1);
    await delay(320);
    const rows = countMounted();
    const focused = document.activeElement === field;
    if (!visible(scenario === 'last' ? count : 1, count) || !focused) throw Error('Unstable opening or focus');
    const gaps: number[] = [];
    if (!Renderer && count > 1000) return { count, scenario, open, rows, gaps };
    const initial = new Map(Array.from(root.querySelectorAll('[role=option]'), (el) => [el, el.id]));
    if (scrollOnly) await window.measureTasks();
    if (scrollFrames) {
      const distance = Math.min(144, (port.scrollHeight - port.clientHeight) / scrollFrames);
      let last = await frame();
      for (let i = 1; i <= scrollFrames; i++) {
        port.scrollTop = distance * i;
        const now = await frame();
        gaps.push(now - last);
        last = now;
      }
      await delay(120);
    }
    const tasks = scrollOnly ? await window.measureTasks() : undefined;
    const afterScroll = countMounted();
    const reused = [...initial].filter(([el, id]) => el.isConnected && el.id !== id).length;
    const active = field.getAttribute('aria-activedescendant');
    if (active && !document.getElementById(active)) throw Error('Off-screen active option still referenced');
    if (scrollOnly) {
      if (capture) await window.capture(scenario);
      // Press before a large jump. A recycled button must not transfer the press to another value.
      const pressed = new Map(Array.from(root.querySelectorAll<HTMLElement>('[role=option]'), (el) => [el, el.id]));
      for (const el of pressed.keys()) el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
      if (!root.querySelector('.ripple')) throw Error('No live ripple');
      port.scrollTop = 0;
      for (let i = 0; i < 12; i++) {
        await frame();
        if (visible(1, count)) break;
      }
      let rebound = 0;
      for (const [el, id] of pressed) {
        if (!el.isConnected || el.id === id) continue;
        rebound++;
        if (el.querySelector('.ripple') || el.hasAttribute('data-activating'))
          throw Error('Recycled press or animation');
      }
      if (!visible(1, count)) throw Error('First option not restored');
      return { count, scenario, rows, afterScroll, gaps, reused, rebound, tasks };
    }
    if (scenario === 'last') {
      const selected = root.querySelector('[role=option][aria-selected=true]');
      if (!selected || selected.id !== active) throw Error('Initial selection mismatch');
    }
    const edge = await time(() => key(scenario === 'last' ? 'Home' : 'End'), scenario === 'last' ? 1 : count);
    await delay(120);
    if (!visible(scenario === 'last' ? 1 : count, count)) throw Error('Unstable keyboard jump');
    if (scenario === 'last' && root.querySelector('[role=option][aria-selected=true]:not([aria-posinset="10000"])'))
      throw Error('Selection leaked');
    const filter =
      (!Renderer && count > 200) || scenario === 'last'
        ? undefined
        : await time(() => type('Signal'), 1, Math.ceil(count / 4));
    if (filter) {
      await delay(260);
      if (!visible(1, Math.ceil(count / 4))) throw Error('Unstable filter');
    }
    key('Escape');
    await delay(320);
    if (countMounted()) throw Error('Rows retained after close');
    const reopen = await time(() => field.click(), scenario === 'last' ? count : 1);
    let directFilter;
    if (scenario === 'custom') {
      await delay(320);
      directFilter = await time(() => type('Signal'), 1, Math.ceil(count / 4));
      await delay(300);
    }
    return { count, scenario, open, rows, afterScroll, reused, gaps, edge, filter, reopen, directFilter };
  } finally {
    app.unmount();
  }
}
declare global {
  interface Window {
    sample: typeof sample;
    capture: (tag: string) => Promise<void>;
    measureTasks: () => Promise<Record<string, number>>;
  }
}
window.sample = sample;
