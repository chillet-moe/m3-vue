import '@/styles/themes/default.css';
import '@/styles/theme.css';
import { createApp, h, nextTick } from 'vue';
import { Combobox } from '@/components/Combobox';
import type { SelectOption } from '@/components/Select';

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

async function sample(count: number, virtual: boolean | undefined) {
  const options = Array.from({ length: count }, (_, value) => ({
    label: (value % 4 === 0 ? 'Signal ' : 'Net ') + value,
    value,
    supportingText: count > 102 && value % 5 === 0 ? 'Board connection ' + value : undefined,
  }));
  const slots = count === 102 ? { optionLeading: leading } : {};
  const app = createApp({ render: () => h(Combobox, { label: 'Network', options, virtual }, slots) });
  app.mount(root);
  try {
    await nextTick();
    const field = root.querySelector<HTMLInputElement>('[role=combobox]')!;
    const port = root.querySelector<HTMLElement>('[data-part=scrollport]')!;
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
          virtual,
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
    const open = await time(() => field.click(), 1);
    await delay(320);
    const rows = countMounted();
    if (!visible(1, count) || document.activeElement !== field) throw Error('Unstable opening or focus');
    const filter = await time(() => type('Signal'), 1, Math.ceil(count / 4));
    await delay(200);
    return { open, filter, rows };
  } finally {
    app.unmount();
  }
}
declare global {
  interface Window {
    sample: typeof sample;
  }
}
window.sample = sample;
