export default `
:host {
  /* Always at night, whatever the page's color scheme */
  color-scheme: dark;
  --fg: #eef2f4;
  --bg: #101c2b;
  --line: #34465a;
  --key: #2c3f55;
}

/* As wide as its height leaves room for. The game sets --shape to the maze's width over its height. */
.page { width: min(100%, max(calc(200 * var(--px)), (100cqh - calc(92 * var(--px))) * var(--shape))); min-height: 100%; margin: 0 auto; padding: calc(10 * var(--px)) 0; touch-action: none; user-select: none; -webkit-user-select: none; }
header { padding: 0 calc(10 * var(--px)); }

.start {
  --bg: #0b1826;
  --key: rgb(42 68 66 / .9);
  --go: #c9d64f;
  --on-go: #1a2108;
  --veil: rgb(8 20 24 / .85);
}
.start h1 { color: #f2ecd0; }
.start h1 svg { width: min(82cqw, 88cqh); filter: drop-shadow(0 .8cqh 0 #6b4a2c); }
.start a { color: inherit; }
.status { font-size: calc(16 * var(--px)); margin: calc(6 * var(--px)) calc(10 * var(--px)); font-weight: 600; font-variant-numeric: tabular-nums; }
.page canvas { display: block; width: 100%; }

/* The maze stood on end, as large as the box allows */
.turned.page { width: min(100%, max(calc(200 * var(--px)), (100cqh - calc(76 * var(--px))) * var(--shape))); padding: calc(6 * var(--px)) 0 0; }
.turned .status { margin-block: calc(4 * var(--px)); line-height: 1.2; }

/* In a wide box the name, buttons and status go beside the maze, which gets the whole height */
@container (min-aspect-ratio: 16/10) {
  .page { width: min(100cqh * var(--shape), 100cqw - calc(232 * var(--px))); height: 100%; min-height: 0; display: grid; align-content: center; padding: 0; }
  header {
    position: absolute;
    inset: calc(12 * var(--px)) calc(8 * var(--px)) auto;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: start;
    padding: 0;
    pointer-events: none;
  }
  header h1 { grid-row: 1 / 9; width: calc(100 * var(--px)); font-size: calc(20 * var(--px)); line-height: 1.2; }
  header button { grid-column: 2; padding: 0 calc(8 * var(--px)); pointer-events: auto; }
  .status { position: absolute; top: calc(92 * var(--px)); left: calc(8 * var(--px)); width: calc(100 * var(--px)); margin: 0; font-size: calc(14 * var(--px)); }
}
`;
