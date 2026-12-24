import { readFile } from 'node:fs/promises';

function median(values) {
  if (!values.length) return '—';
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return ((sorted[middle] + sorted[sorted.length - 1 - middle]) / 2).toFixed(1);
}

for (const suite of ['all', 'scroll', 'pair']) {
  const { env, results } = JSON.parse(await readFile('.tmp/select-rendering/' + suite + '/results.json', 'utf8'));
  console.log(env.chrome, env.renderer, env.bytes);
  const errors = results.filter((row) => row.error);
  if (errors.length) throw Error(JSON.stringify(errors));
  const groups = Map.groupBy(results, (row) => row.count + ' ' + row.scenario + ' ' + row.name);
  const table = [];
  for (const [group, rows] of groups) {
    const gaps = rows.flatMap((row) => row.gaps).sort((a, b) => a - b);
    const timed =
      suite === 'all'
        ? ['open', 'reopen', 'edge', 'filter', 'directFilter']
        : ['TaskDuration', 'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration'];
    const metrics = Object.fromEntries(
      timed.map((name) => [
        name,
        median(
          rows.map((row) => (suite === 'all' ? row[name]?.frame : row.tasks[name])).filter((x) => x !== undefined),
        ),
      ]),
    );
    table.push({
      group,
      n: rows.length,
      ...metrics,
      p95: gaps.length ? gaps[Math.ceil(0.95 * gaps.length) - 1].toFixed(1) : '—',
      'over 25ms': gaps.length ? ((100 * gaps.filter((v) => v > 25).length) / gaps.length).toFixed(1) + '%' : '—',
      mounted: median(rows.map((row) => row.afterScroll).filter((x) => x !== undefined)),
      reused: median(rows.map((row) => row.reused).filter((x) => x !== undefined)),
    });
  }
  console.table(table);
}
